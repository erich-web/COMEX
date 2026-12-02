import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getProfiles, getSettings, getUnits, getUnitsRevenueSnapshot } from "@/lib/queries";
import { computeSchedule } from "@/lib/agenda";
import { addDays, clockMinutesSP, todaySP } from "@/lib/dates";
import { CATEGORY_LABELS } from "@/lib/constants";
import { appUrl } from "@/lib/jobs";
import { Presenter, type OpenTask, type PreviousMinutes, type TodayTask } from "./presenter";

export const metadata = { title: "Modo reunião" };

export default async function ApresentarPage({ params }: PageProps<"/apresentar/[id]">) {
  const { id } = await params;
  await requireAdmin();
  const supabase = await createClient();
  const { data: m } = await supabase.from("meetings").select("*, prompt:weekly_prompts(text)").eq("id", id).maybeSingle();
  if (!m) notFound();
  const today = todaySP();
  const [{ data: blocks }, { data: items }, { data: last }, { data: nextMeeting }, settings, profiles, units] = await Promise.all([
    supabase.from("meeting_blocks").select("*").eq("meeting_id", id).order("sort_order"),
    supabase
      .from("agenda_items")
      .select("id,title,description,key_question,category,attachments:agenda_attachments(id,name),block_id,allotted_minutes,suggested_minutes,sort_order,requires_decision,expected_outcome,proposed_solution,unit_id,unit:business_units(name,slug),presenter:profiles!agenda_items_presenter_id_fkey(id,short_name),author:profiles!agenda_items_submitted_by_fkey(id,short_name),links")
      .eq("meeting_id", id)
      .eq("status", "scheduled")
      .is("deleted_at", null)
      .order("sort_order"),
    // última reunião realizada (encerrada ou esquecida "em andamento"), com a ata
    supabase.from("meetings").select("id,series_date,title,minutes:meeting_minutes(title,summary,content,status,file_name,file_path,drive_url)").in("status", ["closed", "in_progress"]).lt("series_date", m.series_date).order("series_date", { ascending: false }).limit(1).maybeSingle(),
    // próxima reunião (para "adiar para o próximo COMEX" e prazos em um toque)
    supabase.from("meetings").select("series_date").neq("status", "cancelled").gt("series_date", m.series_date).order("series_date").limit(1).maybeSingle(),
    getSettings(),
    getProfiles(),
    getUnits(),
  ]);
  // accountability: todos os compromissos abertos, por pessoa
  const [{ data: openRows }, { data: todayRows }] = await Promise.all([
    supabase
      .from("tasks")
      .select("id,title,due_date,status,owner_id,meeting_id,owner:profiles!tasks_owner_id_fkey(short_name),legacy_owner_text,unit:business_units(name),origin:meetings(series_date)")
      .is("deleted_at", null)
      .not("status", "in", '("done","cancelled")')
      .or(`meeting_id.is.null,meeting_id.neq.${m.id}`)
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(400),
    supabase
      .from("tasks")
      .select("id,title,due_date,status,owner_id,decision_id,owner:profiles!tasks_owner_id_fkey(short_name),unit:business_units(name),created_at")
      .eq("meeting_id", id)
      .is("deleted_at", null)
      .order("created_at"),
  ]);
  const [{ data: doneSince }, { data: lastDecisions }] = last
    ? await Promise.all([
        supabase.from("tasks").select("id,title,owner_id,owner:profiles!tasks_owner_id_fkey(short_name)").eq("status", "done").gte("completed_at", last.series_date).is("deleted_at", null).order("completed_at", { ascending: false }).limit(60),
        supabase.from("meeting_decisions").select("title,due_date,owner:profiles!meeting_decisions_owner_id_fkey(short_name),task:tasks(status)").eq("meeting_id", last.id).order("created_at"),
      ])
    : [{ data: [] }, { data: [] }];

  const reviewUnits = units.filter((u) => m.review_unit_ids.includes(u.id));
  const snapshot = await getUnitsRevenueSnapshot(reviewUnits.map((u) => u.id));
  const schedule = computeSchedule(clockMinutesSP(m.scheduled_at), m.duration_minutes, blocks ?? [], (items ?? []).map((i) => ({ id: i.id, block_id: i.block_id, allotted_minutes: i.allotted_minutes, suggested_minutes: i.suggested_minutes, sort_order: i.sort_order })));

  const openTasks: OpenTask[] = (openRows ?? []).map((t) => ({
    id: t.id,
    title: t.title,
    due_date: t.due_date,
    status: t.status,
    owner_id: t.owner_id,
    owner: t.owner?.short_name ?? t.legacy_owner_text ?? "Sem responsável",
    unit: t.unit?.name ?? null,
    origin: t.origin?.series_date ?? null,
    fromLast: !!last && t.meeting_id === last.id,
  }));
  const todayTasks: TodayTask[] = (todayRows ?? []).map((t) => ({
    id: t.id,
    title: t.title,
    due_date: t.due_date,
    status: t.status,
    owner_id: t.owner_id,
    owner: t.owner?.short_name ?? "Sem responsável",
    unit: t.unit?.name ?? null,
    is_decision: !!t.decision_id,
  }));

  const previous: PreviousMinutes | null = last
    ? {
        id: last.id,
        series_date: last.series_date,
        title: last.minutes?.title || last.title,
        summary: last.minutes?.summary ?? null,
        hasContent: !!last.minutes?.content?.trim(),
        excerpt: last.minutes?.content?.trim() ? last.minutes.content.slice(0, 1200) : null,
        fileName: last.minutes?.file_name ?? null,
        hasFile: !!last.minutes?.file_path,
        driveUrl: last.minutes?.drive_url ?? null,
        decisions: (lastDecisions ?? []).map((d) => ({ title: d.title, owner: d.owner?.short_name ?? null, due_date: d.due_date, done: d.task?.[0] ? d.task[0].status === "done" : null })),
        openTasks: openTasks.filter((t) => t.fromLast).map((t) => ({ title: t.title, owner: t.owner, due_date: t.due_date, late: !!t.due_date && t.due_date < today })),
      }
    : null;

  return (
    <Presenter
      meeting={{ id: m.id, title: m.title, series_date: m.series_date, status: m.status, startClock: schedule.blocks[0]?.startClock ?? "09:00", endClock: schedule.endClock, endMin: schedule.endMin, prompt: m.prompt?.text ?? null }}
      goal={settings.goal2030.revenue_target}
      schedule={schedule}
      items={(items ?? []).map((i) => ({
        id: i.id,
        title: i.title,
        description: i.description,
        key_question: i.key_question,
        attachments: (i.attachments ?? []).map((a) => ({ id: a.id, name: a.name })),
        category: CATEGORY_LABELS[i.category],
        block_id: i.block_id,
        minutes: i.allotted_minutes ?? i.suggested_minutes ?? 10,
        presenter: i.presenter?.short_name ?? i.author?.short_name ?? "",
        presenter_id: i.presenter?.id ?? i.author?.id ?? null,
        unit: i.unit?.name ?? null,
        unit_id: i.unit_id,
        requires_decision: i.requires_decision,
        expected_outcome: i.expected_outcome,
        proposed_solution: i.proposed_solution,
        links: (i.links as { label?: string; url: string }[]) ?? [],
      }))}
      openTasks={openTasks}
      todayTasks={todayTasks}
      recentlyDone={(doneSince ?? []).map((t) => ({ id: t.id, title: t.title, owner_id: t.owner_id, owner: t.owner?.short_name ?? "" }))}
      reviewUnits={reviewUnits.map((u) => {
        const r = snapshot.find((x) => x.unit_id === u.id);
        return { id: u.id, name: u.name, revenue: r?.value ?? null, budget: r?.budget_value ?? null, prev: r?.prev ?? null, prior: r?.prior_year_value ?? null, week: r?.period_start ?? null };
      })}
      profiles={profiles.filter((p) => p.role !== "guest").map((p) => ({ id: p.id, name: p.short_name ?? p.full_name }))}
      units={units.map((u) => ({ id: u.id, name: u.name }))}
      previous={previous}
      today={today}
      nextMeetingDate={nextMeeting?.series_date ?? addDays(m.series_date, 7)}
      appUrl={appUrl()}
    />
  );
}
