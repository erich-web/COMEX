"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireMember, requireAdmin } from "@/lib/auth";
import type { ActionResult, TaskStatus } from "@/lib/types";
import { fmtDate } from "@/lib/format";
import { fail, fromZod, msg, optionalDate, optionalText, optionalUuid } from "./_helpers";

const statusEnum = z.enum(["not_started", "in_progress", "waiting", "blocked", "done", "cancelled"]);

const taskSchema = z.object({
  title: z.string().trim().min(3, "Título muito curto.").max(300),
  description: optionalText(4000),
  owner_id: optionalUuid,
  unit_id: optionalUuid,
  due_date: optionalDate,
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  meeting_id: optionalUuid,
  agenda_item_id: optionalUuid,
  decision_id: optionalUuid,
  checkin_id: optionalUuid,
  assignees: z.array(z.string().uuid()).optional().default([]),
});

function revalidateTasks(id?: string) {
  revalidatePath("/tarefas");
  revalidatePath("/");
  revalidatePath("/admin/tarefas");
  revalidatePath("/admin");
  if (id) revalidatePath(`/tarefas/${id}`);
}

export async function createTask(input: z.input<typeof taskSchema>): Promise<ActionResult<{ id: string }>> {
  const s = await requireMember();
  const parsed = taskSchema.safeParse(input);
  if (!parsed.success) return fromZod(parsed.error);
  const { assignees, ...rest } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .insert({ ...rest, owner_id: rest.owner_id ?? s.profile.id, created_by: s.profile.id })
    .select("id")
    .single();
  if (error || !data) return fail(msg(error));
  if (assignees.length) await supabase.from("task_assignees").insert(assignees.map((p) => ({ task_id: data.id, profile_id: p })));
  if (rest.owner_id && rest.owner_id !== s.profile.id) {
    await supabase.from("notifications").insert({ profile_id: rest.owner_id, kind: "task_assigned", title: "Nova tarefa atribuída a você", body: rest.title, link: `/tarefas/${data.id}` });
  }
  revalidateTasks(data.id);
  return { ok: true, data: { id: data.id } };
}

export async function updateTask(id: string, input: Partial<z.input<typeof taskSchema>>): Promise<ActionResult> {
  await requireMember();
  const parsed = taskSchema.partial().safeParse(input);
  if (!parsed.success) return fromZod(parsed.error);
  const { assignees, ...rest } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").update(rest).eq("id", id);
  if (error) return fail(msg(error));
  if (assignees) {
    await supabase.from("task_assignees").delete().eq("task_id", id);
    if (assignees.length) await supabase.from("task_assignees").insert(assignees.map((p) => ({ task_id: id, profile_id: p })));
  }
  revalidateTasks(id);
  return { ok: true, message: "Tarefa atualizada." };
}

/** Atualização rápida de status (1 toque no celular). */
export async function setTaskStatus(id: string, status: TaskStatus, note?: string): Promise<ActionResult> {
  const s = await requireMember();
  const st = statusEnum.safeParse(status);
  if (!st.success) return fail("Status inválido.");
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").update({ status: st.data }).eq("id", id);
  if (error) return fail(msg(error));
  if (note?.trim()) await supabase.from("task_comments").insert({ task_id: id, author_id: s.profile.id, body: note.trim() });
  revalidateTasks(id);
  return { ok: true, message: st.data === "done" ? "Tarefa concluída." : "Status atualizado." };
}

const reviewSchema = z.object({
  task_id: z.string().uuid(),
  meeting_id: z.string().uuid(),
  status: statusEnum.optional(),
  /** omitido = não mexe; null = remove o prazo; 'YYYY-MM-DD' = novo prazo */
  due_date: z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida."), z.null()]).optional(),
  note: optionalText(600),
});

/**
 * Revisão de um compromisso durante o COMEX (rodada de cobrança): concluir, adiar, bloquear ou cancelar,
 * com o motivo registrado no histórico da tarefa ("Revisado no COMEX de dd/mm: …").
 */
export async function reviewTaskInMeeting(input: z.input<typeof reviewSchema>): Promise<ActionResult<{ status: TaskStatus; due_date: string | null }>> {
  const s = await requireAdmin();
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return fromZod(parsed.error);
  const d = parsed.data;
  if (!d.status && d.due_date === undefined) return fail("Nada para alterar.");
  const supabase = await createClient();
  const [{ data: task }, { data: meeting }] = await Promise.all([
    supabase.from("tasks").select("id,title,status,due_date").eq("id", d.task_id).maybeSingle(),
    supabase.from("meetings").select("series_date").eq("id", d.meeting_id).maybeSingle(),
  ]);
  if (!task) return fail("Compromisso não encontrado.");
  const patch: { status?: TaskStatus; due_date?: string | null } = {};
  if (d.status && d.status !== task.status) patch.status = d.status;
  if (d.due_date !== undefined && d.due_date !== task.due_date) patch.due_date = d.due_date;
  // adiar um compromisso concluído/cancelado não faz sentido; reabrir é explícito
  if (patch.due_date !== undefined && !patch.status && ["done", "cancelled"].includes(task.status)) patch.status = "in_progress";
  if (Object.keys(patch).length) {
    const { error } = await supabase.from("tasks").update(patch).eq("id", d.task_id);
    if (error) return fail(msg(error));
  }
  const when = meeting ? fmtDate(meeting.series_date, { day: "2-digit", month: "2-digit" }) : "hoje";
  const what: string[] = [];
  if (patch.status === "done") what.push("concluído");
  else if (patch.status === "cancelled") what.push("cancelado");
  else if (patch.status === "blocked") what.push("bloqueado");
  else if (patch.status === "waiting") what.push("aguardando terceiros");
  else if (patch.status === "in_progress") what.push("em andamento");
  else if (patch.status === "not_started") what.push("não iniciado");
  if (patch.due_date !== undefined) what.push(patch.due_date ? `novo prazo ${fmtDate(patch.due_date, { day: "2-digit", month: "2-digit" })}` : "sem prazo");
  const body = `Revisado no COMEX de ${when}: ${what.length ? what.join(", ") : "sem alteração"}${d.note ? ` — ${d.note}` : ""}`;
  await supabase.from("task_comments").insert({ task_id: d.task_id, author_id: s.profile.id, body });
  revalidateTasks(d.task_id);
  return { ok: true, data: { status: patch.status ?? (task.status as TaskStatus), due_date: patch.due_date !== undefined ? patch.due_date : task.due_date } };
}

const bulkSchema = z.object({
  ids: z.array(z.string().uuid()).min(1, "Selecione ao menos um compromisso.").max(200),
  status: statusEnum.optional(),
  /** omitido = não mexe; null = remove o prazo; 'YYYY-MM-DD' = novo prazo */
  due_date: z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida."), z.null()]).optional(),
});

/**
 * Ação em massa na lista (concluir, cancelar, adiar). A RLS decide linha a linha o que o usuário pode
 * alterar (suas tarefas, as que criou, as que lhe foram atribuídas; admin altera todas) — o retorno
 * informa quantas de fato mudaram.
 */
export async function bulkUpdateTasks(input: z.input<typeof bulkSchema>): Promise<ActionResult<{ updated: number; skipped: number }>> {
  await requireMember();
  const parsed = bulkSchema.safeParse(input);
  if (!parsed.success) return fromZod(parsed.error);
  const { ids, status, due_date } = parsed.data;
  const patch: { status?: TaskStatus; due_date?: string | null } = {};
  if (status) patch.status = status;
  if (due_date !== undefined) patch.due_date = due_date;
  if (!Object.keys(patch).length) return fail("Nada para alterar.");
  const supabase = await createClient();
  const { data, error } = await supabase.from("tasks").update(patch).in("id", ids).is("deleted_at", null).select("id");
  if (error) return fail(msg(error));
  const updated = data?.length ?? 0;
  revalidateTasks();
  for (const id of data ?? []) revalidatePath(`/tarefas/${id.id}`);
  return { ok: true, data: { updated, skipped: ids.length - updated } };
}

export async function completeTaskWithEvidence(id: string, input: { note?: string; evidence_url?: string; evidence_path?: string }): Promise<ActionResult> {
  const s = await requireMember();
  const supabase = await createClient();
  const url = input.evidence_url?.trim() || null;
  if (url && !/^https?:\/\//i.test(url)) return fail("Informe um link válido (http/https).", { evidence_url: ["Link inválido"] });
  const { error } = await supabase
    .from("tasks")
    .update({ status: "done", evidence_url: input.evidence_path ? `storage:${input.evidence_path}` : url, evidence_note: input.note?.trim() || null })
    .eq("id", id);
  if (error) return fail(msg(error));
  if (input.note?.trim()) await supabase.from("task_comments").insert({ task_id: id, author_id: s.profile.id, body: `Concluída: ${input.note.trim()}` });
  revalidateTasks(id);
  return { ok: true, message: "Tarefa concluída com evidência." };
}

export async function addTaskComment(id: string, body: string): Promise<ActionResult> {
  const s = await requireMember();
  const text = body.trim();
  if (text.length < 2) return fail("Escreva um comentário.");
  const supabase = await createClient();
  const { error } = await supabase.from("task_comments").insert({ task_id: id, author_id: s.profile.id, body: text });
  if (error) return fail(msg(error));
  revalidateTasks(id);
  return { ok: true };
}

/**
 * Remove (exclusão lógica) um compromisso. Se ele nasceu de uma decisão do COMEX e era o único compromisso
 * dela, a decisão sai junto — decisão sem compromisso não existe.
 */
export async function deleteTask(id: string): Promise<ActionResult<{ decision_removed: boolean }>> {
  await requireAdmin();
  const supabase = await createClient();
  const { data: task } = await supabase.from("tasks").select("decision_id,meeting_id").eq("id", id).maybeSingle();
  const { error } = await supabase.from("tasks").update({ deleted_at: new Date().toISOString() }).eq("id", id);
  if (error) return fail(msg(error));
  let decisionRemoved = false;
  if (task?.decision_id) {
    const { count } = await supabase.from("tasks").select("id", { count: "exact", head: true }).eq("decision_id", task.decision_id).is("deleted_at", null);
    if (!count) {
      const { error: dErr } = await supabase.from("meeting_decisions").delete().eq("id", task.decision_id);
      decisionRemoved = !dErr;
      if (task.meeting_id) {
        revalidatePath(`/admin/reunioes/${task.meeting_id}/ata`);
        revalidatePath(`/atas/${task.meeting_id}`);
      }
    }
  }
  revalidateTasks();
  return { ok: true, data: { decision_removed: decisionRemoved }, message: decisionRemoved ? "Compromisso e decisão vinculada removidos." : "Tarefa removida." };
}

/** Vincula responsáveis de tarefas importadas aos perfis pelo nome. */
export async function linkLegacyOwners(): Promise<ActionResult<{ linked: number }>> {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("link_legacy_task_owners");
  if (error) return fail(msg(error));
  revalidateTasks();
  return { ok: true, data: { linked: (data as number) ?? 0 } };
}
