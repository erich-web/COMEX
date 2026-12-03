-- Toda decisão registrada no COMEX vira um compromisso (tarefa) — garantido no banco, venha de onde vier
-- (modo reunião, editor de ata, estruturação por IA ou inserção direta). Antes, a tarefa dependia do
-- parâmetro p_create_task da RPC e, na estruturação por IA, de haver responsável identificado.
-- Aplicada em produção em 02/12/2026 por partes (sem DROP), daí "create or replace trigger".

-- 1) Ao inserir uma decisão, cria o compromisso vinculado (se ainda não existir) e avisa o responsável.
create or replace function public.decision_ensure_task() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  tid uuid;
  actor uuid := coalesce(new.created_by, auth.uid());
begin
  if exists (select 1 from tasks t where t.decision_id = new.id and t.deleted_at is null) then
    return new;
  end if;
  insert into tasks(title, description, owner_id, unit_id, meeting_id, agenda_item_id, decision_id, due_date, created_by)
  values (new.title, new.description, new.owner_id, new.unit_id, new.meeting_id, new.agenda_item_id, new.id, new.due_date, actor)
  returning id into tid;
  if new.owner_id is not null and new.owner_id is distinct from actor then
    insert into notifications(profile_id, kind, title, body, link)
    values (new.owner_id, 'task_assigned', 'Nova decisão do COMEX sob sua responsabilidade', new.title, '/tarefas/' || tid);
  end if;
  return new;
end $$;

create or replace trigger meeting_decisions_task
  after insert on public.meeting_decisions
  for each row execute function public.decision_ensure_task();

-- 2) Ao excluir uma decisão, o compromisso que nasceu dela e ainda está em aberto sai junto (exclusão lógica).
--    Compromissos já concluídos/cancelados ficam como histórico.
create or replace function public.decision_before_delete() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update tasks
     set deleted_at = now()
   where decision_id = old.id
     and deleted_at is null
     and status not in ('done', 'cancelled');
  return old;
end $$;

create or replace trigger meeting_decisions_delete
  before delete on public.meeting_decisions
  for each row execute function public.decision_before_delete();

-- 3) A RPC só registra a decisão; o compromisso vem do gatilho. p_create_task fica por compatibilidade
--    com versões anteriores do app e é ignorado: decisão sem compromisso não existe mais.
create or replace function public.create_decision_with_task(
  p_meeting uuid, p_title text, p_description text, p_owner uuid, p_due date, p_unit uuid, p_agenda_item uuid, p_create_task boolean default true
) returns uuid
language plpgsql security definer set search_path = public as $$
declare did uuid;
begin
  if not is_admin() then raise exception 'not allowed'; end if;
  insert into meeting_decisions(meeting_id, agenda_item_id, title, description, owner_id, unit_id, due_date, created_by)
  values (p_meeting, p_agenda_item, p_title, p_description, p_owner, p_unit, p_due, auth.uid()) returning id into did;
  return did;
end $$;

-- 4) Decisões antigas sem compromisso vivo (em 02/12 não havia nenhuma; idempotente).
insert into tasks(title, description, owner_id, unit_id, meeting_id, agenda_item_id, decision_id, due_date, created_by, created_at)
select d.title, d.description, d.owner_id, d.unit_id, d.meeting_id, d.agenda_item_id, d.id, d.due_date, d.created_by, d.created_at
  from meeting_decisions d
 where not exists (select 1 from tasks t where t.decision_id = d.id and t.deleted_at is null);

-- 5) Histórico de tarefas (linha do tempo). A migração 20261201000100 removeu o gatilho AFTER por julgá-lo
--    duplicado, mas o BEFORE `tasks_log` estava desabilitado (um BEFORE INSERT não consegue gravar em
--    task_activity: a tarefa ainda não existe) — desde então nada era registrado. Restaura o registro após
--    gravar, agora anotando status, responsável e prazo de forma independente na mesma alteração.
create or replace function public.log_task_activity() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into task_activity(task_id, actor_id, action, to_value) values (new.id, auth.uid(), 'created', new.status::text);
    return null;
  end if;
  if new.status is distinct from old.status then
    insert into task_activity(task_id, actor_id, action, from_value, to_value) values (new.id, auth.uid(), 'status', old.status::text, new.status::text);
  end if;
  if new.owner_id is distinct from old.owner_id then
    insert into task_activity(task_id, actor_id, action, from_value, to_value) values (new.id, auth.uid(), 'owner', old.owner_id::text, new.owner_id::text);
  end if;
  if new.due_date is distinct from old.due_date then
    insert into task_activity(task_id, actor_id, action, from_value, to_value) values (new.id, auth.uid(), 'due_date', old.due_date::text, new.due_date::text);
  end if;
  return null;
end $$;

create or replace trigger tasks_log_after
  after insert or update on public.tasks
  for each row execute function public.log_task_activity();

-- O BEFORE `tasks_log` (log_task_status) permanece desabilitado em produção; em ambientes novos não deve existir.
drop trigger if exists tasks_log on public.tasks;
drop function if exists public.log_task_status();
