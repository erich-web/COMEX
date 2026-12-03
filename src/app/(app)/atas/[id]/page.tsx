import { notFound } from "next/navigation";
import Link from "next/link";
import { ExternalLink, Pencil, Gavel, FileText } from "lucide-react";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { todaySP } from "@/lib/dates";
import { PageHeader, Container } from "@/components/app/page-header";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { SelectableTaskList } from "@/components/app/task-list";
import type { TaskRow } from "@/lib/queries";
import { MEETING_STATUS_LABELS, CATEGORY_LABELS } from "@/lib/constants";
import { fmtDate, fmtDateTime, fmtTime } from "@/lib/format";
import { PrintButton } from "./print-button";

/** compromisso vivo de uma decisão (ignora os removidos) */
function liveTask<T extends { deleted_at: string | null }>(tasks: T[] | null | undefined) {
  return tasks?.find((t) => !t.deleted_at) ?? null;
}

export default async function ReuniaoPage({ params }: PageProps<"/atas/[id]">) {
  const { id } = await params;
  const s = await requireMember();
  const supabase = await createClient();
  const { data: m } = await supabase.from("meetings").select("*, minutes:meeting_minutes(*)").eq("id", id).maybeSingle();
  if (!m) notFound();
  const today = todaySP();
  const [{ data: decisions }, { data: tasks }, { data: items }, { data: participants }] = await Promise.all([
    supabase.from("meeting_decisions").select("*, owner:profiles!meeting_decisions_owner_id_fkey(short_name,full_name), unit:business_units(name), task:tasks(id,status,deleted_at)").eq("meeting_id", id).order("created_at"),
    supabase.from("tasks").select("*, owner:profiles!tasks_owner_id_fkey(id,short_name,full_name), unit:business_units(id,name)").eq("meeting_id", id).is("deleted_at", null).order("status").order("due_date", { ascending: true, nullsFirst: false }),
    supabase.from("agenda_items").select("id,title,category,presenter:profiles!agenda_items_presenter_id_fkey(short_name),author:profiles!agenda_items_submitted_by_fkey(short_name)").eq("meeting_id", id).in("status", ["scheduled", "discussed"]).is("deleted_at", null).order("sort_order"),
    supabase.from("meeting_participants").select("profile:profiles(short_name,full_name)").eq("meeting_id", id),
  ]);
  const minutes = m.minutes && (m.minutes.status === "approved" || s.isAdmin) ? m.minutes : null;
  const openTasks = (tasks ?? []).filter((t) => !["done", "cancelled"].includes(t.status));
  const doneTasks = (tasks ?? []).filter((t) => t.status === "done");

  return (
    <div className="fade-in">
      <PageHeader
        title={minutes?.title || m.title}
        label={`${fmtDate(m.series_date, { weekday: "long", day: "2-digit", month: "long", year: "numeric" })} · ${fmtTime(m.scheduled_at)}`}
        back="/atas"
        action={<Badge variant={m.status === "closed" ? "black" : "green"}>{MEETING_STATUS_LABELS[m.status]}</Badge>}
      >
        <div className="no-print mt-3 flex flex-wrap gap-2">
          {minutes?.file_path ? (
            <Button asChild variant="outline" size="sm">
              <a href={`/anexos/ata/${id}`} target="_blank" rel="noreferrer">
                <FileText /> {minutes.file_name ?? "Arquivo da ata"}
              </a>
            </Button>
          ) : null}
          {minutes?.drive_url ? (
            <Button asChild variant="outline" size="sm">
              <a href={minutes.drive_url} target="_blank" rel="noreferrer">
                <ExternalLink /> Documento original
              </a>
            </Button>
          ) : null}
          {minutes ? <PrintButton /> : null}
          {s.isAdmin ? (
            <Button asChild variant="primary" size="sm">
              <Link href={`/admin/reunioes/${id}/ata`}>
                <Pencil /> {minutes ? "Editar ata" : "Criar ata"}
              </Link>
            </Button>
          ) : null}
        </div>
      </PageHeader>
      <Container className="space-y-5 py-4">
        {(participants ?? []).length ? (
          <div className="text-xs text-mute">
            <span className="t-label">Participantes:</span> {(participants ?? []).map((p) => p.profile?.short_name ?? p.profile?.full_name).join(", ")}
          </div>
        ) : null}

        {minutes ? (
          <Card className="print:border-0">
            {minutes.status === "draft" ? <Badge variant="amber">Rascunho — visível só para administradores</Badge> : null}
            {minutes.summary ? <p className="mb-3  text-[15px] font-medium text-ink-2">{minutes.summary}</p> : null}
            {minutes.content ? <div className="whitespace-pre-wrap text-sm leading-relaxed">{minutes.content}</div> : <p className="text-sm text-mute">Conteúdo da ata disponível apenas no documento do Drive.</p>}
            {minutes.approved_at ? <div className="mt-4 text-[11px] text-mute">Aprovada em {fmtDateTime(minutes.approved_at)}</div> : null}
          </Card>
        ) : (
          <EmptyState title="Ata ainda não disponível" description={m.status === "closed" ? "A ata será publicada após aprovação." : "A ata é redigida após a reunião."} />
        )}

        {(decisions ?? []).length ? (
          <section>
            <div className="section-label mb-2">Decisões ({decisions!.length})</div>
            <div className="divide-y divide-surface-2 overflow-hidden rounded-[14px] border border-line bg-surface">
              {decisions!.map((d) => (
                <div key={d.id} className="flex items-start gap-3 px-3 py-3">
                  <Gavel className="mt-0.5 size-4 shrink-0 text-green-dark" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">{d.title}</div>
                    {d.description ? <div className="text-xs text-ink-2">{d.description}</div> : null}
                    <div className="mt-0.5 text-[11px] text-mute">
                      {d.owner?.short_name ?? d.owner?.full_name ?? "sem responsável"}
                      {d.due_date ? ` · até ${fmtDate(d.due_date)}` : ""}
                      {d.unit?.name ? ` · ${d.unit.name}` : ""}
                    </div>
                  </div>
                  {liveTask(d.task) ? (
                    <Link href={`/tarefas/${liveTask(d.task)!.id}`}>
                      <Badge variant={liveTask(d.task)!.status === "done" ? "green" : liveTask(d.task)!.status === "cancelled" ? "outline" : "soft"}>{liveTask(d.task)!.status === "done" ? "Executada" : liveTask(d.task)!.status === "cancelled" ? "Cancelada" : "Em execução"}</Badge>
                    </Link>
                  ) : (
                    <Badge variant="outline">Sem compromisso</Badge>
                  )}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {(items ?? []).length ? (
          <section>
            <div className="section-label mb-2">Pautas discutidas</div>
            <div className="divide-y divide-surface-2 overflow-hidden rounded-[14px] border border-line bg-surface">
              {items!.map((i) => (
                <Link key={i.id} href={`/pautas/${i.id}`} className="block px-3 py-2.5 hover:bg-primary/[0.03]">
                  <div className="text-sm">{i.title}</div>
                  <div className="text-[11px] text-mute">
                    {CATEGORY_LABELS[i.category]} · {i.presenter?.short_name ?? i.author?.short_name}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {(tasks ?? []).length ? (
          <section>
            <div className="section-label mb-2">
              Compromissos · {doneTasks.length}/{tasks!.length} concluídas
            </div>
            <SelectableTaskList tasks={[...openTasks, ...doneTasks] as TaskRow[]} today={today} showOwner selectable={s.isAdmin} quickFor={{ profileId: s.profile.id, isAdmin: s.isAdmin }} countLabel={false} />
          </section>
        ) : null}
      </Container>
    </div>
  );
}
