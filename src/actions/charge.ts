"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient, hasServiceRole, type DbClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth";
import type { ActionResult } from "@/lib/types";
import { fail } from "./_helpers";
import { hasEmail } from "@/lib/email";
import { runDailyJobs } from "@/lib/jobs";

/**
 * Cobrança de compromissos pelo admin: por WhatsApp (texto pronto, aberto no wa.me ou copiado)
 * ou por e-mail (lembrete individual, quando o Resend estiver configurado). Toda cobrança deixa
 * uma notificação no app para o responsável, que também serve de registro ("cobrado em …").
 */

async function jobClient(): Promise<DbClient> {
  return hasServiceRole() ? createServiceClient() : ((await createClient()) as unknown as DbClient);
}

export type ChargeChannel = "whatsapp" | "copy" | "email";

const UUID = /^[0-9a-f-]{36}$/i;

async function notifyCharge(profileId: string, body: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("notifications").insert({ profile_id: profileId, kind: "task_reminder", title: "Cobrança do COMEX", body, link: "/tarefas" });
  return error;
}

function plural(n: number, s: string, p: string) {
  return `${n} ${n === 1 ? s : p}`;
}

/** Registra que o admin cobrou a pessoa (WhatsApp aberto ou texto copiado). */
export async function logCharge(profileId: string, channel: ChargeChannel, counts: { open: number; late: number }): Promise<ActionResult> {
  const s = await requireAdmin();
  if (!UUID.test(profileId)) return fail("Pessoa inválida.");
  const who = s.profile.short_name ?? s.profile.full_name;
  const via = channel === "email" ? "por e-mail" : "pelo WhatsApp";
  const body = `${who} cobrou ${plural(counts.open, "compromisso pendente", "compromissos pendentes")}${counts.late ? ` (${plural(counts.late, "atrasado", "atrasados")})` : ""} ${via}. Atualize o status.`;
  const error = await notifyCharge(profileId, body);
  if (error) return fail(error.message);
  revalidatePath("/admin/tarefas");
  return { ok: true };
}

/** Envia o lembrete individual por e-mail (mesmo modelo do lembrete automático). */
export async function sendChargeEmail(profileId: string, counts: { open: number; late: number }): Promise<ActionResult> {
  const s = await requireAdmin();
  if (!hasEmail()) return fail("E-mail ainda não configurado no servidor (RESEND_API_KEY). Use o WhatsApp por enquanto.");
  if (!UUID.test(profileId)) return fail("Pessoa inválida.");
  try {
    const report = await runDailyJobs(await jobClient(), { kind: "manual", force: { reminders: true }, onlyProfileId: profileId, actorId: s.profile.id, skipAutoClose: true });
    if (report.reminders.failed) return fail(report.reminders.errors[0] ?? "Falha ao enviar.");
    if (!report.reminders.sent) return fail("Nada enviado — a pessoa não tem compromissos pendentes ou desativou e-mails no perfil.");
    await logCharge(profileId, "email", counts);
    return { ok: true, message: "Lembrete enviado por e-mail." };
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Falha ao enviar o lembrete.");
  }
}
