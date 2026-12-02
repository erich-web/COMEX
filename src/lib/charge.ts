import type { TaskLite } from "@/lib/email-templates";
import { fmtDate } from "@/lib/format";

/**
 * Cobrança de compromissos por WhatsApp — texto pronto para colar (ou abrir direto no wa.me).
 * Puro: sem acesso a banco, testável.
 */

export type ChargePerson = { id: string; name: string; phone: string | null; tasks: TaskLite[] };

export function firstNameOf(name: string | null | undefined, fallback = "você") {
  const n = (name ?? "").trim().split(/\s+/)[0] ?? "";
  if (!n) return fallback;
  return n.charAt(0).toUpperCase() + n.slice(1);
}

const dm = (iso: string) => fmtDate(iso, { day: "2-digit", month: "2-digit" });

function splitByDue(tasks: TaskLite[], today: string) {
  const late = tasks.filter((t) => t.due_date && t.due_date < today);
  const dueSoon = tasks.filter((t) => !late.includes(t));
  return { late, dueSoon };
}

function line(t: TaskLite, today: string) {
  const unit = t.unit ? ` (${t.unit})` : "";
  if (!t.due_date) return `• ${t.title}${unit} — sem prazo`;
  if (t.due_date < today) return `• ${t.title}${unit} — venceu ${dm(t.due_date)}`;
  if (t.due_date === today) return `• ${t.title}${unit} — vence hoje`;
  return `• ${t.title}${unit} — até ${dm(t.due_date)}`;
}

/** Mensagem individual (WhatsApp). */
export function buildChargeText(p: { firstName: string; tasks: TaskLite[]; today: string; appUrl: string; nextMeetingLabel: string | null }) {
  const { late, dueSoon } = splitByDue(p.tasks, p.today);
  const parts: string[] = [];
  parts.push(`${p.firstName}, tudo bem? Seus compromissos do COMEX:`);
  if (late.length) parts.push(`\n🔴 *Atrasados (${late.length})*\n${late.map((t) => line(t, p.today)).join("\n")}`);
  if (dueSoon.length) parts.push(`\n🟡 *A vencer (${dueSoon.length})*\n${dueSoon.map((t) => line(t, p.today)).join("\n")}`);
  parts.push(`\nAtualize o status (concluído, em andamento, bloqueado) aqui: ${p.appUrl}/tarefas`);
  if (p.nextMeetingLabel) parts.push(`Próximo COMEX: ${p.nextMeetingLabel} — abrimos cobrando os compromissos.`);
  return parts.join("\n");
}

/** Mensagem para o grupo (WhatsApp): todos os pendentes, por pessoa. */
export function buildGroupChargeText(p: { people: { firstName: string; tasks: TaskLite[] }[]; today: string; appUrl: string; nextMeetingLabel: string | null; maxPerPerson?: number }) {
  const max = p.maxPerPerson ?? 5;
  const people = p.people.filter((x) => x.tasks.length);
  const parts: string[] = [`*COMEX — compromissos pendentes* (${dm(p.today)})`];
  for (const person of people) {
    const { late } = splitByDue(person.tasks, p.today);
    const head = `\n*${person.firstName}* — ${person.tasks.length} pendente${person.tasks.length > 1 ? "s" : ""}${late.length ? ` (${late.length} atrasado${late.length > 1 ? "s" : ""})` : ""}`;
    const shown = [...late, ...person.tasks.filter((t) => !late.includes(t))].slice(0, max);
    const rest = person.tasks.length - shown.length;
    parts.push([head, ...shown.map((t) => line(t, p.today)), rest > 0 ? `• … e mais ${rest}` : null].filter(Boolean).join("\n"));
  }
  if (!people.length) parts.push("\nNenhum compromisso pendente. 👏");
  parts.push(`\nAtualizem o status no app: ${p.appUrl}/tarefas`);
  if (p.nextMeetingLabel) parts.push(`Próximo COMEX: ${p.nextMeetingLabel} — abrimos cobrando os compromissos.`);
  return parts.join("\n");
}

/** Resumo dos compromissos assumidos em uma reunião, por responsável (para o grupo, logo após o COMEX). */
export function buildMeetingCommitmentsText(p: { meetingLabel: string; groups: { name: string; tasks: { title: string; due_date: string | null }[] }[]; appUrl: string }) {
  const parts: string[] = [`*COMEX ${p.meetingLabel} — compromissos assumidos*`];
  for (const g of p.groups) {
    parts.push(`\n*${g.name}*\n${g.tasks.map((t) => `• ${t.title}${t.due_date ? ` — até ${dm(t.due_date)}` : ""}`).join("\n")}`);
  }
  if (!p.groups.length) parts.push("\nNenhum compromisso registrado.");
  parts.push(`\nAcompanhe e atualize no app: ${p.appUrl}/tarefas`);
  return parts.join("\n");
}

/** Normaliza telefone brasileiro para o formato do wa.me (só dígitos, com DDI). */
export function normalizePhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if ((d.length === 11 || d.length === 12) && d.startsWith("0")) d = d.slice(1); // 0 + DDD + número
  if (d.length === 10 || d.length === 11) d = `55${d}`; // DDD + número (fixo ou celular)
  if (d.length < 12 || d.length > 15) return null;
  return d;
}

export function waLink(phone: string | null | undefined, text: string): string | null {
  const d = normalizePhone(phone);
  if (!d) return null;
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`;
}

/** Link "sem destinatário" — abre o WhatsApp para escolher a conversa (grupo, por exemplo). */
export function waShareLink(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
