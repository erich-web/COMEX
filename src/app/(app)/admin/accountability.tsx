import Link from "next/link";
import { Link2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { todaySP } from "@/lib/dates";
import { fmtDate, fmtDateTime, fmtTime } from "@/lib/format";
import { buildChargeText, buildGroupChargeText, firstNameOf } from "@/lib/charge";
import { hasEmail } from "@/lib/email";
import { appUrl } from "@/lib/jobs";
import type { TaskLite } from "@/lib/email-templates";
import { ChargeButton, GroupChargeButton, type ChargeTarget } from "@/components/app/charge-sheet";
import { LinkOwnersButton } from "./actions-ui";
import { cn } from "@/lib/utils";

/** Accountability por pessoa — entregas no prazo, pendências, atrasos e cobrança em um toque. */
export async function AccountabilityByPerson() {
  const supabase = await createClient();
  const today = todaySP();
  const [{ data: tasks }, { data: profiles }, { data: next }, { data: charges }] = await Promise.all([
    supabase.from("tasks").select("id,title,status,due_date,owner_id,completed_at,legacy_owner_text,unit:business_units(name)").is("deleted_at", null).order("due_date", { ascending: true, nullsFirst: false }),
    supabase.from("profiles").select("id,short_name,full_name,phone").eq("is_active", true).in("role", ["admin", "executive", "unit_lead"]),
    supabase.from("meetings").select("series_date,scheduled_at").in("status", ["preparing", "published", "in_progress"]).gte("series_date", today).order("series_date").limit(1).maybeSingle(),
    supabase.from("notifications").select("profile_id,created_at").eq("kind", "task_reminder").order("created_at", { ascending: false }).limit(300),
  ]);
  const all = tasks ?? [];
  const url = appUrl();
  const canEmail = hasEmail();
  const nextLabel = next ? `${fmtDate(next.series_date, { weekday: "long", day: "2-digit", month: "long" })} às ${fmtTime(next.scheduled_at)}` : null;
  const lastCharge = new Map<string, string>();
  for (const c of charges ?? []) if (c.profile_id && !lastCharge.has(c.profile_id)) lastCharge.set(c.profile_id, c.created_at);
  const unlinked = all.filter((t) => !t.owner_id && t.legacy_owner_text && !["done", "cancelled"].includes(t.status)).length;
  const isOpen = (s: string) => !["done", "cancelled"].includes(s);
  const byPerson = (profiles ?? [])
    .map((p) => {
      const mine = all.filter((t) => t.owner_id === p.id);
      const o = mine.filter((t) => isOpen(t.status));
      const l = o.filter((t) => t.due_date && t.due_date < today);
      const d = mine.filter((t) => t.status === "done");
      const ot = d.filter((t) => !t.due_date || !t.completed_at || t.completed_at.slice(0, 10) <= t.due_date);
      const name = p.short_name ?? p.full_name;
      const lite: TaskLite[] = [...l, ...o.filter((t) => !l.includes(t))].map((t) => ({ id: t.id, title: t.title, due_date: t.due_date, status: t.status, unit: t.unit?.name ?? null }));
      const target: ChargeTarget = {
        id: p.id,
        name,
        phone: p.phone,
        text: buildChargeText({ firstName: firstNameOf(name), tasks: lite, today, appUrl: url, nextMeetingLabel: nextLabel }),
        open: o.length,
        late: l.length,
        lastChargedAt: lastCharge.get(p.id) ?? null,
      };
      return { p, name, open: o.length, late: l.length, blocked: o.filter((t) => t.status === "blocked").length, done: d.length, rate: d.length ? Math.round((ot.length / d.length) * 100) : null, lite, target };
    })
    .filter((r) => r.open || r.done)
    .sort((a, b) => b.late - a.late || b.open - a.open);
  const groupText = buildGroupChargeText({ people: byPerson.filter((r) => r.open).map((r) => ({ firstName: firstNameOf(r.name), tasks: r.lite })), today, appUrl: url, nextMeetingLabel: nextLabel });

  return (
    <section className="space-y-2">
      {unlinked > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-amber/40 bg-amber-soft px-3 py-2 text-[13px] text-amber">
          <span className="inline-flex items-center gap-2">
            <Link2 className="size-4" /> {unlinked} compromissos importados ainda sem responsável vinculado a um perfil.
          </span>
          <LinkOwnersButton />
        </div>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[13px] font-semibold text-mute">Accountability por pessoa</div>
        {byPerson.some((r) => r.open) ? <GroupChargeButton text={groupText} /> : null}
      </div>
      <div className="overflow-x-auto rounded-[14px] border border-line bg-surface">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-bg text-[11px] font-semibold uppercase tracking-[0.05em] text-mute">
            <tr>
              <th className="px-3 py-2 text-left">Pessoa</th>
              <th className="px-3 py-2 text-right">Abertos</th>
              <th className="px-3 py-2 text-right">Atrasados</th>
              <th className="px-3 py-2 text-right">Bloqueados</th>
              <th className="px-3 py-2 text-right">Concluídos</th>
              <th className="px-3 py-2 text-right">No prazo</th>
              <th className="px-3 py-2 text-right">Cobrança</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-2">
            {byPerson.map(({ p, name, open, late, blocked, done, rate, target }) => (
              <tr key={p.id} className="hover:bg-surface-2">
                <td className="px-3 py-2 font-medium">
                  <Link href={`/admin/tarefas?owner=${p.id}`}>{name}</Link>
                  {target.lastChargedAt ? <div className="text-[11px] font-normal text-mute">cobrado em {fmtDateTime(target.lastChargedAt)}</div> : null}
                </td>
                <td className="px-3 py-2 text-right tabular">{open}</td>
                <td className={cn("px-3 py-2 text-right tabular", late && "font-bold text-alert")}>{late}</td>
                <td className={cn("px-3 py-2 text-right tabular", blocked && "text-amber")}>{blocked}</td>
                <td className="px-3 py-2 text-right tabular">{done}</td>
                <td className="px-3 py-2 text-right tabular">{rate == null ? "—" : `${rate}%`}</td>
                <td className="px-3 py-2 text-right">{open ? <ChargeButton target={target} canEmail={canEmail} /> : <span className="text-[12px] text-mute">em dia</span>}</td>
              </tr>
            ))}
            {byPerson.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-4 text-mute">
                  Nenhum compromisso atribuído ainda.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-mute">“Cobrar” abre o WhatsApp da pessoa com a mensagem pronta (ou copia o texto) e registra a cobrança no app. {canEmail ? "O lembrete automático por e-mail está ativo." : "O lembrete automático por e-mail só começa quando as chaves forem configuradas no Vercel (Administração → IA e e-mails)."}</p>
    </section>
  );
}
