-- Notificações criadas pelo app (tarefa atribuída, cobrança do COMEX) eram barradas pela RLS: não havia política de INSERT.
-- Membros podem notificar outros membros; a leitura continua restrita ao próprio destinatário.
drop policy if exists "notifications: criar" on public.notifications;
create policy "notifications: criar" on public.notifications
  for insert to authenticated
  with check (public.is_member());
