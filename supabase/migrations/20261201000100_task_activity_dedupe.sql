-- Histórico de tarefas registrado em dobro: dois gatilhos (before + after) gravavam a mesma linha em task_activity.
-- Mantém o gatilho BEFORE (tasks_log), que também cuida de completed_at, e remove o duplicado.
drop trigger if exists tasks_log_after on public.tasks;
-- cascade: em ambiente novo o gatilho original `tasks_log` (20261013000100) ainda usa esta função.
-- A migração 20261202000100 recria o registro de histórico (log_task_activity + tasks_log_after).
drop function if exists public.log_task_activity() cascade;

-- Remove as duplicatas já gravadas (mesma tarefa, ação, valores e instante).
delete from public.task_activity a
using public.task_activity b
where a.task_id = b.task_id
  and a.action = b.action
  and coalesce(a.from_value, '') = coalesce(b.from_value, '')
  and coalesce(a.to_value, '') = coalesce(b.to_value, '')
  and a.created_at = b.created_at
  and a.ctid > b.ctid;

-- Cobrança registrada no app (notificação "Cobrança do COMEX"): índice para "última cobrança por pessoa".
create index if not exists notifications_kind_profile_created_idx on public.notifications (kind, profile_id, created_at desc);
