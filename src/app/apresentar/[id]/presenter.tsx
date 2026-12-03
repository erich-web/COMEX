"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Gavel, Play, Pause, RotateCcw, X, Plus, Link2, Maximize2, FileText, ExternalLink, CheckCircle2, AlertTriangle, Pencil, Trash2, Copy, Send, CalendarClock, Ban, OctagonAlert } from "lucide-react";
import { createDecision, setMeetingStatus } from "@/actions/meetings";
import { createTask, deleteTask, reviewTaskInMeeting, updateTask } from "@/actions/tasks";
import type { Schedule } from "@/lib/agenda";
import type { TaskStatus } from "@/lib/types";
import { addDays } from "@/lib/dates";
import { buildMeetingCommitmentsText, waShareLink } from "@/lib/charge";
import { TASK_STATUS_LABELS } from "@/lib/constants";
import { Input, Label, Select, Textarea } from "@/components/ui/primitives";
import { toast } from "@/components/ui/toast";
import { fmtBRL, fmtBRLShort, fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";

type Item = { id: string; title: string; description: string; key_question: string | null; attachments: { id: string; name: string }[]; category: string; block_id: string | null; minutes: number; presenter: string; presenter_id: string | null; unit: string | null; unit_id: string | null; requires_decision: boolean; expected_outcome: string | null; proposed_solution: string | null; links: { label?: string; url: string }[] };
export type OpenTask = { id: string; title: string; due_date: string | null; status: TaskStatus; owner_id: string | null; owner: string; unit: string | null; origin: string | null; fromLast: boolean };
export type TodayTask = { id: string; title: string; due_date: string | null; status: TaskStatus; owner_id: string | null; owner: string; unit: string | null; is_decision: boolean };
export type PreviousMinutes = {
  id: string;
  series_date: string;
  title: string;
  summary: string | null;
  hasContent: boolean;
  excerpt: string | null;
  fileName: string | null;
  hasFile: boolean;
  driveUrl: string | null;
  decisions: { title: string; owner: string | null; due_date: string | null; done: boolean | null }[];
  openTasks: { title: string; owner: string; due_date: string | null; late: boolean }[];
};
type Slide = { kind: "block"; blockId: string } | { kind: "item"; item: Item; blockId: string } | { kind: "previous"; blockId: string } | { kind: "person"; personId: string; blockId: string };

/** Resultado da revisão feita na rodada (mantido em memória para o placar e o encerramento). */
type Reviewed = { outcome: "done" | "postponed" | "blocked" | "cancelled" | "waiting"; due_date: string | null };

const PREVIOUS_MINUTES_MIN = 10;
const PERSON_KEY = (ownerId: string | null) => ownerId ?? "none";

export function Presenter(props: {
  meeting: { id: string; title: string; series_date: string; status: string; startClock: string; endClock: string; endMin: number; prompt: string | null };
  goal: number;
  schedule: Schedule;
  items: Item[];
  openTasks: OpenTask[];
  todayTasks: TodayTask[];
  recentlyDone: { id: string; title: string; owner_id: string | null; owner: string }[];
  reviewUnits: { id: string; name: string; revenue: number | null; budget: number | null; prev: number | null; prior: number | null; week: string | null }[];
  profiles: { id: string; name: string }[];
  units: { id: string; name: string }[];
  previous: PreviousMinutes | null;
  today: string;
  nextMeetingDate: string;
  appUrl: string;
}) {
  const { meeting, schedule, items, previous, today } = props;
  const router = useRouter();

  // compromissos abertos (rodada de cobrança) e compromissos criados hoje — estado local para resposta imediata
  const [tasks, setTasks] = useState(props.openTasks);
  const [reviewed, setReviewed] = useState<Record<string, Reviewed>>({});
  const [todays, setTodays] = useState(props.todayTasks);

  /** Pessoas da rodada, fixadas na abertura (a ordem não muda enquanto se revisa). */
  const people = useMemo(() => {
    const map = new Map<string, { id: string; owner_id: string | null; name: string; open: number; late: number }>();
    for (const t of props.openTasks) {
      const k = PERSON_KEY(t.owner_id);
      const e = map.get(k) ?? { id: k, owner_id: t.owner_id, name: t.owner, open: 0, late: 0 };
      e.open++;
      if (t.due_date && t.due_date < today) e.late++;
      map.set(k, e);
    }
    return [...map.values()].sort((a, b) => b.late - a.late || b.open - a.open || a.name.localeCompare(b.name));
  }, [props.openTasks, today]);

  /** Slides + minuto planejado de início de cada um (para medir o atraso em relação à agenda). */
  const slides = useMemo<{ slide: Slide; plannedStartMin: number; budgetMin: number }[]>(() => {
    const out: { slide: Slide; plannedStartMin: number; budgetMin: number }[] = [];
    const hasAccountability = schedule.blocks.some((b) => b.kind === "accountability");
    schedule.blocks.forEach((b, bi) => {
      let cursor = b.startMin;
      const blockItems = b.itemIds.map((id) => items.find((i) => i.id === id)).filter((x): x is Item => !!x);
      const itemsMin = blockItems.reduce((a, i) => a + i.minutes, 0);
      let introMin = Math.max(1, b.duration_minutes - itemsMin);
      // leitura da ata anterior abre o bloco de accountability (ou vem logo após a abertura, se não houver esse bloco)
      const hostsPrevious = !!previous && (b.kind === "accountability" || (!hasAccountability && bi === 0));
      if (hostsPrevious) {
        const prevMin = Math.min(PREVIOUS_MINUTES_MIN, Math.max(3, Math.floor(introMin / 2)));
        out.push({ slide: { kind: "previous", blockId: b.id }, plannedStartMin: cursor, budgetMin: prevMin });
        cursor += prevMin;
        introMin = Math.max(1, introMin - prevMin);
      }
      // rodada de cobrança: placar + um slide por pessoa, dentro do tempo do bloco
      const roundPeople = b.kind === "accountability" ? people : [];
      const perPerson = roundPeople.length ? Math.max(1, Math.floor((introMin - 1) / roundPeople.length)) : 0;
      const placarMin = Math.max(1, introMin - perPerson * roundPeople.length);
      out.push({ slide: { kind: "block", blockId: b.id }, plannedStartMin: cursor, budgetMin: roundPeople.length ? placarMin : introMin });
      cursor += roundPeople.length ? placarMin : introMin;
      for (const p of roundPeople) {
        out.push({ slide: { kind: "person", personId: p.id, blockId: b.id }, plannedStartMin: cursor, budgetMin: perPerson });
        cursor += perPerson;
      }
      for (const it of blockItems) {
        out.push({ slide: { kind: "item", item: it, blockId: b.id }, plannedStartMin: cursor, budgetMin: it.minutes });
        cursor += it.minutes;
      }
    });
    return out;
  }, [schedule, items, previous, people]);

  const [idx, setIdx] = useState(0);
  const [dialog, setDialog] = useState<null | { mode: "new"; asDecision: boolean } | { mode: "edit"; task: TodayTask }>(null);
  const [review, setReview] = useState<null | { task: OpenTask; action: "postpone" | "blocked" | "cancelled" | "waiting" }>(null);
  const cur = slides[idx];
  const slide = cur?.slide;
  const block = schedule.blocks.find((b) => b.id === slide?.blockId);
  const next = slides[idx + 1]?.slide;

  // relógio + cronômetro regressivo
  const [now, setNow] = useState(() => new Date());
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(true);
  const tick = useRef<number | null>(null);
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);
  useEffect(() => {
    if (!running) return;
    tick.current = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => {
      if (tick.current) window.clearInterval(tick.current);
    };
  }, [running]);
  const go = useCallback(
    (d: number) => {
      setIdx((i) => Math.max(0, Math.min(slides.length - 1, i + d)));
      setElapsed(0);
      setRunning(true);
    },
    [slides.length],
  );
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      if (dialog || review) return;
      if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") go(1);
      if (e.key === "ArrowLeft" || e.key === "PageUp") go(-1);
      if (e.key === "d" || e.key === "t") {
        e.preventDefault(); // a tecla não pode "vazar" para o campo que recebe o foco no diálogo
        setDialog({ mode: "new", asDecision: e.key === "d" });
      }
      if (e.key === "p") setRunning((r) => !r);
      if (e.key === "f") document.documentElement.requestFullscreen?.();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [go, dialog, review]);

  const budgetSec = (cur?.budgetMin ?? 0) * 60;
  const remaining = budgetSec - elapsed;
  const over = budgetSec > 0 && remaining < 0;
  const warn = budgetSec > 0 && !over && remaining <= Math.max(60, budgetSec * 0.2);
  const progress = budgetSec > 0 ? Math.min(1, elapsed / budgetSec) : 0;
  const mmss = (s: number) => {
    const a = Math.abs(s);
    return `${String(Math.floor(a / 60)).padStart(2, "0")}:${String(a % 60).padStart(2, "0")}`;
  };

  // atraso em relação à agenda planejada
  const spParts = new Intl.DateTimeFormat("en-GB", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).formatToParts(now);
  const nowSec = Number(spParts.find((p) => p.type === "hour")?.value ?? 0) * 3600 + Number(spParts.find((p) => p.type === "minute")?.value ?? 0) * 60 + Number(spParts.find((p) => p.type === "second")?.value ?? 0);
  const plannedNowSec = (cur?.plannedStartMin ?? 0) * 60 + elapsed;
  const driftMin = Math.round((nowSec - plannedNowSec) / 60);
  const forecastMin = meeting.endMin + driftMin;
  const forecastClock = `${String(Math.floor(((forecastMin % 1440) + 1440) % 1440 / 60)).padStart(2, "0")}:${String(((forecastMin % 60) + 60) % 60).padStart(2, "0")}`;
  const clock = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(now);

  const [pending, start] = useTransition();

  useEffect(() => {
    if (meeting.status === "published") setMeetingStatus(meeting.id, "in_progress");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Ação imediata da rodada (concluído) ou confirmada no diálogo (adiar/bloquear/cancelar/aguardando). */
  function applyReview(task: OpenTask, input: { status?: TaskStatus; due_date?: string | null; note?: string }, outcome: Reviewed["outcome"]) {
    start(async () => {
      const r = await reviewTaskInMeeting({ task_id: task.id, meeting_id: meeting.id, ...input });
      if (!r.ok) return toast.error(r.error);
      setTasks((xs) => xs.map((t) => (t.id === task.id ? { ...t, status: r.data!.status, due_date: r.data!.due_date } : t)));
      setReviewed((m) => ({ ...m, [task.id]: { outcome, due_date: r.data!.due_date } }));
      toast(
        outcome === "done" ? "Concluído ✓" : outcome === "postponed" ? `Adiado para ${r.data!.due_date ? fmtDate(r.data!.due_date, { day: "2-digit", month: "short" }) : "sem prazo"}` : outcome === "blocked" ? "Marcado como bloqueado" : outcome === "waiting" ? "Aguardando terceiros" : "Cancelado",
        { description: task.title },
      );
      setReview(null);
    });
  }

  const personName = (id: string) => people.find((p) => p.id === id)?.name ?? "";

  /** Encerra a reunião direto do slide final (pautas de hoje viram "discutidas") e vai para a ata. */
  function closeMeeting() {
    start(async () => {
      const r = await setMeetingStatus(meeting.id, "closed");
      if (!r.ok) return toast.error(r.error);
      toast("Reunião encerrada", { description: "Importe a ata do Wesley assim que chegar." });
      router.push(`/admin/reunioes/${meeting.id}/ata`);
    });
  }

  if (!slide || !block) {
    return (
      <Shell clock={clock} goal={props.goal} meeting={meeting} drift={null}>
        <div className="flex flex-1 items-center justify-center p-10 text-center">
          <div>
            <div className="t-display text-4xl">Agenda vazia</div>
            <p className="mt-2 text-white/60">Organize as pautas e publique a agenda antes de apresentar.</p>
            <Link href={`/admin/pautas?reuniao=${meeting.id}`} className="mt-6 inline-block rounded-[10px] bg-green px-6 py-3 text-[12px] font-bold text-white">
              Organizar pautas
            </Link>
          </div>
        </div>
      </Shell>
    );
  }

  const plannedClock = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
  const currentItem = slide.kind === "item" ? slide.item : null;
  const nextLabel = !next ? "Fim da agenda" : next.kind === "item" ? `${next.item.title} · ${next.item.minutes}′` : next.kind === "previous" ? "Leitura da ata anterior" : next.kind === "person" ? `Cobrança: ${personName(next.personId)}` : schedule.blocks.find((b) => b.id === next.blockId)?.title;

  return (
    <Shell clock={clock} goal={props.goal} meeting={meeting} drift={{ min: driftMin, forecast: forecastClock }}>
      <div className="grid flex-1 grid-cols-1 gap-0 lg:grid-cols-[1fr_380px]">
        {/* Palco */}
        <section className="flex min-h-0 flex-col px-6 py-5 lg:px-12 lg:py-8">
          <div className="flex items-center justify-between gap-4">
            <div className="section-label !text-green">
              {block.startClock}–{block.endClock} · {block.title}
              <span className="font-medium normal-case tracking-normal text-white/50">· previsto {plannedClock(cur.plannedStartMin)}</span>
            </div>
            {/* Cronômetro regressivo */}
            <div className={cn("flex items-center gap-3 rounded-[12px] border px-4 py-2 tabular transition-colors", over ? "border-[#f06a55] bg-[#f06a55]/15 text-[#ff8a75] animate-pulse" : warn ? "border-amber bg-amber/15 text-amber" : "border-white/20 text-white")}>
              <div className="text-right">
                <div className="t-display text-4xl leading-none lg:text-5xl">{over ? `+${mmss(remaining)}` : mmss(remaining)}</div>
                <div className="mt-1 text-[11px] uppercase tracking-[0.08em] text-white/50">{over ? "tempo estourado" : warn ? "finalizando" : `de ${cur.budgetMin} min`}</div>
              </div>
              <div className="flex flex-col gap-1">
                <button onClick={() => setRunning((r) => !r)} className="rounded-md p-1 hover:bg-white/10" aria-label={running ? "Pausar" : "Retomar"}>
                  {running ? <Pause className="size-4" /> : <Play className="size-4" />}
                </button>
                <button onClick={() => setElapsed(0)} className="rounded-md p-1 hover:bg-white/10" aria-label="Zerar">
                  <RotateCcw className="size-4" />
                </button>
              </div>
            </div>
          </div>
          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/10">
            <div className={cn("h-full transition-[width] duration-1000 ease-linear", over ? "bg-[#f06a55]" : warn ? "bg-amber" : "bg-green")} style={{ width: `${progress * 100}%` }} />
          </div>

          <div className="mt-6 min-h-0 flex-1 overflow-y-auto fade-up" key={idx}>
            {slide.kind === "block" ? (
              <BlockSlide block={block} blockItems={items.filter((i) => i.block_id === block.id)} meeting={meeting} goal={props.goal} people={people} tasks={tasks} reviewed={reviewed} recentlyDone={props.recentlyDone} reviewUnits={props.reviewUnits} today={today} todays={todays} appUrl={props.appUrl} onCloseMeeting={closeMeeting} closing={pending} />
            ) : slide.kind === "previous" ? (
              <PreviousSlide prev={previous!} />
            ) : slide.kind === "person" ? (
              <PersonSlide
                person={people.find((p) => p.id === slide.personId)!}
                tasks={tasks.filter((t) => PERSON_KEY(t.owner_id) === slide.personId)}
                reviewed={reviewed}
                recentlyDone={props.recentlyDone.filter((t) => PERSON_KEY(t.owner_id) === slide.personId)}
                today={today}
                pending={pending}
                onDone={(t) => applyReview(t, { status: "done" }, "done")}
                onOpen={(t, action) => setReview({ task: t, action })}
              />
            ) : (
              <ItemSlide item={slide.item} />
            )}
          </div>

          <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/15 pt-4">
            <button onClick={() => go(-1)} disabled={idx === 0} className="flex items-center gap-2 text-[11px] font-bold text-white/60 hover:text-white disabled:opacity-30">
              <ChevronLeft className="size-5" /> Anterior
            </button>
            <div className="min-w-0 flex-1 truncate text-center text-xs text-white/50">
              {next ? (
                <>
                  <span className="t-label text-white/40">A seguir: </span>
                  {nextLabel}
                </>
              ) : (
                "Fim da agenda"
              )}
            </div>
            <button onClick={() => go(1)} disabled={idx === slides.length - 1} className="flex items-center gap-2 rounded-[10px] bg-green px-4 py-2.5 text-[11px] font-bold text-white hover:bg-green-dark disabled:opacity-30">
              Avançar <ChevronRight className="size-5" />
            </button>
          </div>
        </section>

        {/* Painel lateral: compromissos de hoje */}
        <aside className="flex min-h-0 flex-col border-t border-white/15 bg-ink lg:border-l lg:border-t-0">
          <div className="flex items-center justify-between gap-2 border-b border-white/15 px-4 py-3">
            <div className="section-label !text-green">Compromissos de hoje · {todays.length}</div>
            <div className="flex gap-1.5">
              <button onClick={() => setDialog({ mode: "new", asDecision: true })} className="flex items-center gap-1 rounded-[8px] border border-green/60 px-2.5 py-1.5 text-[10px] font-bold text-green hover:bg-green/10" title="Registrar decisão (D)">
                <Gavel className="size-3.5" /> Decisão
              </button>
              <button onClick={() => setDialog({ mode: "new", asDecision: false })} className="flex items-center gap-1 rounded-[8px] bg-green px-2.5 py-1.5 text-[10px] font-bold text-white" title="Novo compromisso (T)">
                <Plus className="size-3.5" /> Compromisso
              </button>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
            {todays.length === 0 ? (
              <p className="text-xs text-white/50">Nenhum compromisso registrado ainda. Pressione “T” para um compromisso ou “D” para uma decisão com responsável e prazo.</p>
            ) : (
              <div className="space-y-4">
                {groupByOwner(todays).map((g) => (
                  <div key={g.key}>
                    <div className="mb-1 flex items-baseline justify-between">
                      <span className="text-sm font-semibold">{g.name}</span>
                      <span className="text-[11px] text-white/50">{g.tasks.length}</span>
                    </div>
                    <ul className="space-y-1.5">
                      {g.tasks.map((t) => (
                        <li key={t.id} className="group flex items-start gap-2 border-l-2 border-green pl-3">
                          <div className="min-w-0 flex-1">
                            <div className="text-sm leading-snug">
                              {t.is_decision ? <Gavel className="mr-1 inline size-3.5 text-green" /> : null}
                              {t.title}
                            </div>
                            <div className={cn("text-[11px]", t.due_date ? "text-white/50" : "text-amber")}>{t.due_date ? `até ${fmtDate(t.due_date, { weekday: "short", day: "2-digit", month: "short" })}` : "sem prazo — defina um"}</div>
                          </div>
                          <button onClick={() => setDialog({ mode: "edit", task: t })} className="rounded p-1 text-white/40 hover:bg-white/10 hover:text-white" aria-label="Editar">
                            <Pencil className="size-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="border-t border-white/15 px-4 py-3">
            <div className="scroll-x flex gap-1">
              {slides.map((s, i) => (
                <button key={i} onClick={() => (setIdx(i), setElapsed(0))} className={cn("h-1.5 shrink-0 rounded-full", s.slide.kind === "block" ? "w-4" : s.slide.kind === "person" ? "w-1.5" : "w-2", i === idx ? "bg-green" : i < idx ? "bg-white/40" : "bg-white/15")} aria-label={`Slide ${i + 1}`} />
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between text-[10px] text-white/40">
              <span>
                {idx + 1}/{slides.length}
              </span>
              <span>← → navegar · T compromisso · D decisão · P pausar · F tela cheia</span>
            </div>
          </div>
        </aside>
      </div>

      {dialog ? (
        <CommitmentDialog
          key={dialog.mode === "edit" ? dialog.task.id : "new"}
          meetingId={meeting.id}
          item={currentItem}
          initial={dialog.mode === "edit" ? dialog.task : null}
          asDecision={dialog.mode === "new" ? dialog.asDecision || !!currentItem?.requires_decision : false}
          profiles={props.profiles}
          units={props.units}
          today={today}
          nextMeetingDate={props.nextMeetingDate}
          onClose={() => setDialog(null)}
          onSaved={(t) => {
            setTodays((xs) => (xs.some((x) => x.id === t.id) ? xs.map((x) => (x.id === t.id ? t : x)) : [...xs, t]));
            setDialog(null);
            router.refresh();
          }}
          onDeleted={(id) => {
            setTodays((xs) => xs.filter((x) => x.id !== id));
            setDialog(null);
            router.refresh();
          }}
        />
      ) : null}

      {review ? (
        <ReviewDialog
          task={review.task}
          action={review.action}
          today={today}
          nextMeetingDate={props.nextMeetingDate}
          pending={pending}
          onClose={() => setReview(null)}
          onConfirm={(input, outcome) => applyReview(review.task, input, outcome)}
        />
      ) : null}
    </Shell>
  );
}

function groupByOwner<T extends { owner_id: string | null; owner: string }>(list: T[]) {
  const map = new Map<string, { key: string; name: string; tasks: T[] }>();
  for (const t of list) {
    const k = PERSON_KEY(t.owner_id);
    const g = map.get(k) ?? { key: k, name: t.owner, tasks: [] };
    g.tasks.push(t);
    map.set(k, g);
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}

function Shell({ children, clock, goal, meeting, drift }: { children: React.ReactNode; clock: string; goal: number; meeting: { id: string; title: string; series_date: string; endClock: string }; drift: { min: number; forecast: string } | null }) {
  const late = drift && drift.min >= 3;
  const early = drift && drift.min <= -3;
  return (
    <div className="flex min-h-dvh flex-col bg-primary text-white">
      <header className="flex items-center justify-between gap-4 border-b border-white/15 px-6 py-3 lg:px-12">
        <div className="flex items-center gap-4">
          <span className="text-xl font-semibold tracking-[-0.03em]">RPE</span>
          <span className="t-label text-white/50">COMEX · {fmtDate(meeting.series_date, { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}</span>
        </div>
        <div className="t-display hidden text-lg md:block">
          RPE 2030 — <span className="text-green">{fmtBRLShort(goal)}</span>
        </div>
        <div className="flex items-center gap-4">
          {drift ? (
            <div className={cn("hidden rounded-[10px] border px-3 py-1 text-right lg:block", late ? "border-[#f06a55]/60 text-[#ff8a75]" : early ? "border-green/60 text-green" : "border-white/20 text-white/70")}>
              <div className="text-[13px] font-bold leading-tight">{late ? `${drift.min} min atrasados` : early ? `${Math.abs(drift.min)} min adiantados` : "No horário"}</div>
              <div className="text-[10px] uppercase tracking-[0.08em] text-white/50">término previsto {drift.forecast} · agenda {meeting.endClock}</div>
            </div>
          ) : null}
          <span className="t-display text-2xl tabular">{clock}</span>
          <button onClick={() => document.documentElement.requestFullscreen?.()} className="hidden p-1 text-white/50 hover:text-white lg:block" aria-label="Tela cheia">
            <Maximize2 className="size-4" />
          </button>
          <Link href={`/admin/reunioes/${meeting.id}/ata`} className="p-1 text-white/50 hover:text-white" aria-label="Sair do modo reunião">
            <X className="size-5" />
          </Link>
        </div>
      </header>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Rodada de cobrança                                                  */
/* ------------------------------------------------------------------ */

const dueLabel = (due: string | null, today: string) => {
  if (!due) return { text: "sem prazo", late: false };
  if (due < today) return { text: `venceu ${fmtDate(due, { day: "2-digit", month: "short" })}`, late: true };
  if (due === today) return { text: "vence hoje", late: false };
  return { text: `até ${fmtDate(due, { weekday: "short", day: "2-digit", month: "short" })}`, late: false };
};

function PersonSlide({ person, tasks, reviewed, recentlyDone, today, pending, onDone, onOpen }: { person: { id: string; name: string; open: number; late: number }; tasks: OpenTask[]; reviewed: Record<string, Reviewed>; recentlyDone: { id: string; title: string }[]; today: string; pending: boolean; onDone: (t: OpenTask) => void; onOpen: (t: OpenTask, action: "postpone" | "blocked" | "cancelled" | "waiting") => void }) {
  const stillOpen = tasks.filter((t) => !["done", "cancelled"].includes(t.status));
  const late = stillOpen.filter((t) => t.due_date && t.due_date < today);
  const resolvedNow = Object.entries(reviewed).filter(([id, r]) => tasks.some((t) => t.id === id) && (r.outcome === "done" || r.outcome === "cancelled")).length;
  const ordered = [...tasks].sort((a, b) => {
    const ra = reviewed[a.id] ? 1 : 0, rb = reviewed[b.id] ? 1 : 0;
    if (ra !== rb) return ra - rb; // revisados vão para o fim
    const la = a.due_date && a.due_date < today ? 0 : 1, lb = b.due_date && b.due_date < today ? 0 : 1;
    return la - lb || (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999");
  });
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="section-label !text-green">Rodada de cobrança</div>
          <h2 className="t-display mt-1 text-5xl lg:text-6xl">{person.name}</h2>
        </div>
        <div className="flex gap-6 text-right">
          <Stat value={stillOpen.length} label="em aberto" />
          <Stat value={late.length} label={late.length === 1 ? "atrasado" : "atrasados"} tone={late.length ? "alert" : "mute"} />
          <Stat value={recentlyDone.length} label="entregues desde o último COMEX" tone="green" />
          {resolvedNow ? <Stat value={resolvedNow} label="resolvidos agora" tone="green" /> : null}
        </div>
      </div>
      <ul className="mt-6 divide-y divide-white/10">
        {ordered.map((t) => {
          const r = reviewed[t.id];
          const due = dueLabel(t.due_date, today);
          const closed = ["done", "cancelled"].includes(t.status);
          return (
            <li key={t.id} className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 py-3", closed && "opacity-50")}>
              <div className="min-w-0 flex-1">
                <div className={cn("text-xl leading-snug lg:text-2xl", closed && "line-through")}>{t.title}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-white/55">
                  {t.origin ? <span>COMEX {fmtDate(t.origin, { day: "2-digit", month: "2-digit" })}</span> : null}
                  {t.unit ? <span>{t.unit}</span> : null}
                  <span className={cn(due.late && !closed && "font-bold text-[#ff8a75]")}>{due.text}</span>
                  {!closed && t.status !== "not_started" && t.status !== "in_progress" ? <span className={cn("rounded px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.05em]", t.status === "blocked" ? "bg-[#f06a55]/20 text-[#ff8a75]" : "bg-amber/20 text-amber")}>{TASK_STATUS_LABELS[t.status]}</span> : null}
                  {r ? (
                    <span className="inline-flex items-center gap-1 rounded bg-green/20 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.05em] text-green">
                      <CheckCircle2 className="size-3" />
                      {r.outcome === "done" ? "concluído agora" : r.outcome === "postponed" ? "adiado agora" : r.outcome === "blocked" ? "bloqueio registrado" : r.outcome === "waiting" ? "aguardando terceiros" : "cancelado agora"}
                    </span>
                  ) : null}
                </div>
              </div>
              {!closed ? (
                <div className="flex shrink-0 flex-wrap gap-1.5">
                  <RoundButton tone="green" disabled={pending} onClick={() => onDone(t)} icon={<CheckCircle2 className="size-4" />} label="Concluído" />
                  <RoundButton disabled={pending} onClick={() => onOpen(t, "postpone")} icon={<CalendarClock className="size-4" />} label="Adiar" />
                  <RoundButton tone="amber" disabled={pending} onClick={() => onOpen(t, "blocked")} icon={<OctagonAlert className="size-4" />} label="Bloqueado" />
                  <RoundButton tone="ghost" disabled={pending} onClick={() => onOpen(t, "cancelled")} icon={<Ban className="size-4" />} label="Cancelar" />
                </div>
              ) : null}
            </li>
          );
        })}
        {tasks.length === 0 ? <li className="py-6 text-white/50">Nenhum compromisso em aberto.</li> : null}
      </ul>
      {recentlyDone.length ? (
        <div className="mt-auto pt-6 text-sm text-white/50">
          <span className="text-green">✓</span> Entregou desde o último COMEX: {recentlyDone.slice(0, 4).map((t) => t.title).join(" · ")}
          {recentlyDone.length > 4 ? ` · +${recentlyDone.length - 4}` : ""}
        </div>
      ) : null}
    </div>
  );
}

function Stat({ value, label, tone = "default" }: { value: number; label: string; tone?: "default" | "alert" | "green" | "mute" }) {
  return (
    <div>
      <div className={cn("t-display text-4xl tabular leading-none", tone === "alert" ? "text-[#ff8a75]" : tone === "green" ? "text-green" : tone === "mute" ? "text-white/40" : "text-white")}>{value}</div>
      <div className="mt-1 max-w-[12ch] text-[11px] uppercase leading-tight tracking-[0.06em] text-white/50">{label}</div>
    </div>
  );
}

function RoundButton({ tone = "default", onClick, icon, label, disabled }: { tone?: "default" | "green" | "amber" | "ghost"; onClick: () => void; icon: React.ReactNode; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex h-10 items-center gap-1.5 rounded-[10px] border px-3 text-[12px] font-bold transition-colors disabled:opacity-50",
        tone === "green" ? "border-green bg-green text-white hover:bg-green-dark" : tone === "amber" ? "border-amber/60 text-amber hover:bg-amber/15" : tone === "ghost" ? "border-white/15 text-white/60 hover:border-[#f06a55]/60 hover:text-[#ff8a75]" : "border-white/30 text-white hover:bg-white/10",
      )}
    >
      {icon} {label}
    </button>
  );
}

/** Confirmação da revisão com motivo (adiar com novo prazo, bloquear, cancelar, aguardando terceiros). */
function ReviewDialog({ task, action, today, nextMeetingDate, pending, onClose, onConfirm }: { task: OpenTask; action: "postpone" | "blocked" | "cancelled" | "waiting"; today: string; nextMeetingDate: string; pending: boolean; onClose: () => void; onConfirm: (input: { status?: TaskStatus; due_date?: string | null; note?: string }, outcome: Reviewed["outcome"]) => void }) {
  const [due, setDue] = useState<string>(nextMeetingDate);
  const [note, setNote] = useState("");
  const [kind, setKind] = useState(action);
  const titles = { postpone: "Adiar compromisso", blocked: "Registrar bloqueio", cancelled: "Cancelar compromisso", waiting: "Aguardando terceiros" } as const;
  const presets = datePresets(today, nextMeetingDate);
  function confirm() {
    if (kind === "postpone") onConfirm({ due_date: due || null, note: note || undefined, status: task.status === "blocked" || task.status === "waiting" ? "in_progress" : undefined }, "postponed");
    else if (kind === "blocked") onConfirm({ status: "blocked", note: note || undefined }, "blocked");
    else if (kind === "waiting") onConfirm({ status: "waiting", note: note || undefined }, "waiting");
    else onConfirm({ status: "cancelled", note: note || undefined }, "cancelled");
  }
  return (
    <Overlay onClose={onClose} title={titles[kind]} subtitle={task.title}>
      <div className="mt-4 flex gap-1.5">
        {(["postpone", "blocked", "waiting", "cancelled"] as const).map((k) => (
          <button key={k} type="button" onClick={() => setKind(k)} className={cn("rounded-full border px-3 py-1 text-[11px] font-bold", kind === k ? "border-green bg-green text-white" : "border-white/20 text-white/70 hover:bg-white/10")}>
            {k === "postpone" ? "Adiar" : k === "blocked" ? "Bloqueado" : k === "waiting" ? "Aguardando" : "Cancelar"}
          </button>
        ))}
      </div>
      {kind === "postpone" ? (
        <div className="mt-4">
          <Label className="text-white/60">Novo prazo</Label>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {presets.map((p) => (
              <button key={p.date} type="button" onClick={() => setDue(p.date)} className={cn("rounded-full border px-3 py-1 text-[11px] font-bold", due === p.date ? "border-green bg-green text-white" : "border-white/20 text-white/70 hover:bg-white/10")}>
                {p.label}
              </button>
            ))}
          </div>
          <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} className="border-white/20 bg-primary text-white" />
        </div>
      ) : null}
      <div className="mt-4">
        <Label className="text-white/60">{kind === "postpone" ? "Motivo (opcional)" : kind === "cancelled" ? "Por que não será feito" : "O que trava / de quem depende"}</Label>
        <Textarea autoFocus value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="min-h-[60px] border-white/20 bg-primary text-white" />
      </div>
      <button disabled={pending || (kind === "postpone" && !due)} onClick={confirm} className="mt-4 w-full rounded-[10px] bg-green py-3 text-[12px] font-bold text-white disabled:opacity-50">
        {pending ? "Salvando…" : kind === "postpone" ? `Adiar para ${due ? fmtDate(due, { weekday: "short", day: "2-digit", month: "short" }) : "…"}` : kind === "blocked" ? "Registrar bloqueio" : kind === "waiting" ? "Registrar" : "Cancelar compromisso"}
      </button>
    </Overlay>
  );
}

function datePresets(today: string, nextMeetingDate: string) {
  const endOfMonth = (() => {
    const d = new Date(today + "T12:00:00Z");
    const e = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
    return e.toISOString().slice(0, 10);
  })();
  const list = [
    { label: `Próximo COMEX · ${fmtDate(nextMeetingDate, { weekday: "short", day: "2-digit", month: "short" })}`, date: nextMeetingDate },
    { label: "+7 dias", date: addDays(today, 7) },
    { label: "+14 dias", date: addDays(today, 14) },
    { label: `Fim do mês · ${fmtDate(endOfMonth, { day: "2-digit", month: "short" })}`, date: endOfMonth },
  ];
  // sem duplicatas de data
  return list.filter((p, i) => list.findIndex((q) => q.date === p.date) === i && p.date > today);
}

function Overlay({ children, onClose, title, subtitle }: { children: React.ReactNode; onClose: () => void; title: string; subtitle?: string | null }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/70 p-4 lg:items-center" onClick={onClose}>
      <div className="w-full max-w-lg rounded-[14px] border border-white/15 bg-ink p-5 text-white fade-up" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <div className="t-display text-2xl">{title}</div>
          <button onClick={onClose} aria-label="Fechar">
            <X className="size-5" />
          </button>
        </div>
        {subtitle ? <div className="mt-1 text-xs text-white/50">{subtitle}</div> : null}
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Slides de bloco                                                     */
/* ------------------------------------------------------------------ */

function PreviousSlide({ prev }: { prev: PreviousMinutes }) {
  const pendingDecisions = prev.decisions.filter((d) => d.done !== true);
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-3 text-sm text-white/60">
        <span className="rounded-md border border-white/20 px-2 py-1 text-[12px] font-bold uppercase tracking-[0.05em]">Leitura da ata anterior</span>
        <span>{fmtDate(prev.series_date, { weekday: "long", day: "2-digit", month: "long" })}</span>
        {prev.hasFile ? (
          <a href={`/anexos/ata/${prev.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-green underline">
            <FileText className="size-4" /> {prev.fileName ?? "Abrir PDF"}
          </a>
        ) : prev.driveUrl ? (
          <a href={prev.driveUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-green underline">
            <ExternalLink className="size-4" /> Documento original
          </a>
        ) : null}
      </div>
      <h2 className="t-display mt-3 text-3xl lg:text-5xl">{prev.title}</h2>
      {prev.summary ? (
        <p className="mt-4 max-w-[70ch] text-xl leading-relaxed text-white/90 lg:text-2xl">{prev.summary}</p>
      ) : prev.excerpt ? (
        <p className="mt-4 max-w-[80ch] whitespace-pre-wrap text-base leading-relaxed text-white/80 line-clamp-[12]">{prev.excerpt}</p>
      ) : (
        <p className="mt-4 flex items-center gap-2 text-lg text-amber">
          <AlertTriangle className="size-5" /> A ata desta reunião ainda não foi registrada no app — importe o PDF em Organização → Ata.
        </p>
      )}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div>
          <div className="t-label text-green">Decisões registradas · {prev.decisions.length}</div>
          {prev.decisions.length ? (
            <ul className="mt-2 space-y-2">
              {prev.decisions.slice(0, 8).map((d, i) => (
                <li key={i} className="flex items-start gap-2 text-[15px] leading-snug">
                  {d.done ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-green" /> : <Gavel className="mt-0.5 size-4 shrink-0 text-white/50" />}
                  <span>
                    {d.title}
                    <span className="text-white/50"> — {d.owner ?? "sem responsável"}{d.due_date ? ` · ${fmtDate(d.due_date, { day: "2-digit", month: "short" })}` : ""}{d.done ? " · executada" : d.done === false ? " · em execução" : ""}</span>
                  </span>
                </li>
              ))}
              {prev.decisions.length > 8 ? <li className="text-sm text-white/50">+ {prev.decisions.length - 8} decisões — ver no app</li> : null}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-white/50">Nenhuma decisão registrada no app para esta ata.</p>
          )}
        </div>
        <div>
          <div className="t-label text-green">Compromissos ainda abertos · {prev.openTasks.length}</div>
          {prev.openTasks.length ? (
            <ul className="mt-2 space-y-2">
              {prev.openTasks.slice(0, 8).map((t, i) => (
                <li key={i} className="flex items-start gap-2 text-[15px] leading-snug">
                  <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", t.late ? "bg-[#f06a55]" : "bg-white/40")} />
                  <span>
                    {t.title}
                    <span className={cn("text-white/50", t.late && "text-[#ff8a75]")}> — {t.owner}{t.due_date ? ` · ${fmtDate(t.due_date, { day: "2-digit", month: "short" })}` : ""}{t.late ? " · atrasado" : ""}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-white/50">{pendingDecisions.length ? "Nenhum compromisso em aberto desta reunião." : "Tudo o que foi assumido já foi concluído."}</p>
          )}
        </div>
      </div>
      <p className="mt-auto pt-4 text-sm text-white/40">A seguir: placar e rodada de cobrança, pessoa por pessoa.</p>
    </div>
  );
}

function BlockSlide({ block, blockItems: items, ...p }: { block: Schedule["blocks"][number]; blockItems: Item[]; meeting: { prompt: string | null; series_date: string }; goal: number; people: { id: string; owner_id: string | null; name: string; open: number; late: number }[]; tasks: OpenTask[]; reviewed: Record<string, Reviewed>; recentlyDone: { id: string; title: string; owner_id: string | null; owner: string }[]; reviewUnits: { id: string; name: string; revenue: number | null; budget: number | null; prev: number | null; prior: number | null; week: string | null }[]; today: string; todays: TodayTask[]; appUrl: string; onCloseMeeting: () => void; closing: boolean }) {
  if (block.kind === "opening") {
    return (
      <div className="flex h-full flex-col justify-center">
        <div className="section-label !text-green">Compromisso permanente</div>
        <h1 className="t-display mt-4 text-6xl lg:text-8xl">
          RPE 2030
          <br />
          <span className="text-green">{fmtBRLShort(p.goal)}</span>
        </h1>
        {p.meeting.prompt ? <p className="mt-8 max-w-[36ch] text-2xl italic text-white/80 lg:text-3xl">“{p.meeting.prompt}”</p> : null}
      </div>
    );
  }
  if (block.kind === "accountability") {
    const rows = p.people.map((person) => {
      const mine = p.tasks.filter((t) => PERSON_KEY(t.owner_id) === person.id);
      const open = mine.filter((t) => !["done", "cancelled"].includes(t.status));
      const late = open.filter((t) => t.due_date && t.due_date < p.today);
      const delivered = p.recentlyDone.filter((t) => PERSON_KEY(t.owner_id) === person.id).length;
      const resolved = mine.filter((t) => p.reviewed[t.id]).length;
      return { person, open: open.length, late: late.length, delivered, resolved };
    });
    const totals = rows.reduce((a, r) => ({ open: a.open + r.open, late: a.late + r.late, delivered: a.delivered + r.delivered }), { open: 0, late: 0, delivered: 0 });
    return (
      <div className="flex h-full flex-col">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="section-label !text-green">Placar</div>
            <h2 className="t-display mt-1 text-4xl lg:text-5xl">Compromissos assumidos</h2>
          </div>
          <div className="flex gap-6">
            <Stat value={totals.delivered} label="entregues desde o último COMEX" tone="green" />
            <Stat value={totals.open} label="em aberto" />
            <Stat value={totals.late} label="atrasados" tone={totals.late ? "alert" : "mute"} />
          </div>
        </div>
        <div className="mt-5 overflow-hidden rounded-[14px] border border-white/15">
          <table className="w-full text-left">
            <thead className="bg-white/5 text-[11px] uppercase tracking-[0.08em] text-white/50">
              <tr>
                <th className="px-4 py-2 font-semibold">Pessoa</th>
                <th className="px-4 py-2 text-right font-semibold">Entregues</th>
                <th className="px-4 py-2 text-right font-semibold">Em aberto</th>
                <th className="px-4 py-2 text-right font-semibold">Atrasados</th>
                <th className="px-4 py-2 text-right font-semibold">Revisados hoje</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {rows.map((r) => (
                <tr key={r.person.id}>
                  <td className="px-4 py-2.5 text-xl font-semibold">{r.person.name}</td>
                  <td className="px-4 py-2.5 text-right text-xl tabular text-green">{r.delivered}</td>
                  <td className="px-4 py-2.5 text-right text-xl tabular">{r.open}</td>
                  <td className={cn("px-4 py-2.5 text-right text-xl tabular", r.late ? "font-bold text-[#ff8a75]" : "text-white/40")}>{r.late}</td>
                  <td className="px-4 py-2.5 text-right text-xl tabular text-white/70">{r.resolved || "—"}</td>
                </tr>
              ))}
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-white/50">
                    Nenhum compromisso em aberto. 👏
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <p className="mt-auto pt-4 text-sm text-white/40">Avance para cobrar pessoa por pessoa — cada compromisso sai daqui concluído, adiado com novo prazo, bloqueado ou cancelado.</p>
      </div>
    );
  }
  if (block.kind === "business_review") {
    return (
      <div className="flex h-full flex-col">
        <h2 className="t-display text-4xl lg:text-5xl">Business Review</h2>
        <div className="mt-6 grid flex-1 gap-4 lg:grid-cols-2">
          {p.reviewUnits.length === 0 ? <p className="text-white/50">Defina as unidades em revisão nas configurações da reunião.</p> : null}
          {p.reviewUnits.map((u) => {
            const vsB = u.revenue != null && u.budget ? ((u.revenue - u.budget) / u.budget) * 100 : null;
            const vsP = u.revenue != null && u.prev ? ((u.revenue - u.prev) / u.prev) * 100 : null;
            const vsY = u.revenue != null && u.prior ? ((u.revenue - u.prior) / u.prior) * 100 : null;
            const D = ({ l, v }: { l: string; v: number | null }) => (
              <div>
                <div className="t-label text-white/40">{l}</div>
                <div className={cn("t-display text-3xl tabular", v == null ? "text-white/40" : v >= 0 ? "text-green" : "text-[#ff8a75]")}>{v == null ? "—" : `${v >= 0 ? "+" : ""}${v.toFixed(1)}%`}</div>
              </div>
            );
            return (
              <div key={u.id} className="rounded-[14px] border border-white/15 bg-ink p-6">
                <div className="t-display text-3xl">{u.name}</div>
                <div className="text-xs text-white/50">{u.week ? `Semana de ${fmtDate(u.week, { day: "2-digit", month: "short" })}` : "Sem dados informados"}</div>
                <div className="t-display mt-4 text-5xl tabular">{u.revenue != null ? fmtBRL(u.revenue) : "Não informado"}</div>
                <div className="mt-4 grid grid-cols-3 gap-4">
                  <D l="vs orçado" v={vsB} />
                  <D l="vs semana ant." v={vsP} />
                  <D l="vs ano ant." v={vsY} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  if (block.kind === "closing") {
    return <ClosingSlide title={block.title} todays={p.todays} reviewed={p.reviewed} meetingDate={p.meeting.series_date} appUrl={p.appUrl} onCloseMeeting={p.onCloseMeeting} closing={p.closing} />;
  }
  return (
    <div className="flex h-full flex-col justify-center">
      <h2 className="t-display text-5xl lg:text-7xl">{block.title}</h2>
      <div className="mt-6 text-xl text-white/60">
        {block.duration_minutes} minutos · {items.length} pauta{items.length === 1 ? "" : "s"}
      </div>
      {items.length ? (
        <ol className="mt-8 space-y-3">
          {items.map((it, i) => (
            <li key={it.id} className="flex items-baseline gap-4 text-2xl">
              <span className="t-display text-3xl text-green">{i + 1}</span>
              <span>
                {it.requires_decision ? <Gavel className="mr-2 inline size-5 text-green" /> : null}
                {it.title}
                <span className="ml-3 text-base text-white/50">
                  {it.presenter} · {it.minutes}′
                </span>
              </span>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}

function ClosingSlide({ title, todays, reviewed, meetingDate, appUrl, onCloseMeeting, closing }: { title: string; todays: TodayTask[]; reviewed: Record<string, Reviewed>; meetingDate: string; appUrl: string; onCloseMeeting: () => void; closing: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const groups = groupByOwner(todays);
  const counts = Object.values(reviewed).reduce(
    (a, r) => ({ ...a, [r.outcome]: (a[r.outcome] ?? 0) + 1 }),
    {} as Record<Reviewed["outcome"], number>,
  );
  const roundSummary = [counts.done ? `${counts.done} concluído${counts.done > 1 ? "s" : ""}` : null, counts.postponed ? `${counts.postponed} adiado${counts.postponed > 1 ? "s" : ""}` : null, counts.blocked ? `${counts.blocked} bloqueado${counts.blocked > 1 ? "s" : ""}` : null, counts.waiting ? `${counts.waiting} aguardando` : null, counts.cancelled ? `${counts.cancelled} cancelado${counts.cancelled > 1 ? "s" : ""}` : null].filter(Boolean).join(" · ");
  const text = buildMeetingCommitmentsText({ meetingLabel: fmtDate(meetingDate, { day: "2-digit", month: "2-digit" }), groups: groups.map((g) => ({ name: g.name, tasks: g.tasks.map((t) => ({ title: t.title, due_date: t.due_date })) })), appUrl });
  const noDue = todays.filter((t) => !t.due_date).length;
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast("Resumo copiado", { description: "Cole no grupo do COMEX." });
    } catch {
      toast.error("Não consegui copiar — abra no WhatsApp pelo outro botão.");
    }
  }
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="t-display text-4xl lg:text-6xl">{title}</h2>
          <div className="mt-2 text-lg text-white/60">
            {todays.length} compromisso{todays.length === 1 ? "" : "s"} assumido{todays.length === 1 ? "" : "s"} hoje
            {roundSummary ? ` · rodada: ${roundSummary}` : ""}
          </div>
        </div>
        {todays.length ? (
          <div className="flex gap-2">
            <button onClick={copy} className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-white/30 px-3 text-[12px] font-bold hover:bg-white/10">
              <Copy className="size-4" /> Copiar resumo
            </button>
            <a href={waShareLink(text)} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-green px-3 text-[12px] font-bold text-white hover:bg-green-dark">
              <Send className="size-4" /> Enviar ao grupo
            </a>
          </div>
        ) : null}
      </div>
      {noDue ? (
        <p className="mt-3 flex items-center gap-2 text-amber">
          <AlertTriangle className="size-4" /> {noDue} compromisso{noDue > 1 ? "s" : ""} sem prazo — defina antes de encerrar (lápis no painel ao lado).
        </p>
      ) : null}
      {groups.length ? (
        <div className="mt-6 grid gap-x-10 gap-y-5 lg:grid-cols-2">
          {groups.map((g) => (
            <div key={g.key}>
              <div className="t-display text-2xl text-green">{g.name}</div>
              <ul className="mt-1.5 space-y-1.5">
                {g.tasks.map((t) => (
                  <li key={t.id} className="flex items-baseline gap-3 text-xl leading-snug">
                    <span className="mt-2 size-2 shrink-0 rounded-full bg-green" />
                    <span>
                      {t.title}
                      <span className={cn("ml-2 text-base", t.due_date ? "text-white/50" : "text-amber")}>{t.due_date ? `até ${fmtDate(t.due_date, { weekday: "short", day: "2-digit", month: "short" })}` : "sem prazo"}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-6 text-lg text-amber">Nenhum compromisso registrado — uma reunião deve produzir resultados, não só discussões. Pressione “T” ou “D”.</p>
      )}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
        <p className="text-sm text-white/50">Leia os compromissos em voz alta para confirmação. O próximo COMEX abre cobrando esta lista.</p>
        {confirming ? (
          <div className="flex items-center gap-2">
            <span className="text-sm text-white/70">Encerrar agora? As pautas de hoje ficam como discutidas.</span>
            <button onClick={onCloseMeeting} disabled={closing} className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#f06a55] px-3 text-[12px] font-bold text-white disabled:opacity-50">
              {closing ? "Encerrando…" : "Confirmar encerramento"}
            </button>
            <button onClick={() => setConfirming(false)} className="h-10 rounded-[10px] border border-white/20 px-3 text-[12px] font-bold text-white/70">
              Voltar
            </button>
          </div>
        ) : (
          <button onClick={() => setConfirming(true)} className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-white/30 px-3 text-[12px] font-bold hover:bg-white/10">
            <CheckCircle2 className="size-4" /> Encerrar reunião
          </button>
        )}
      </div>
    </div>
  );
}

function ItemSlide({ item }: { item: Item }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-3 text-sm text-white/60">
        <span className="rounded-md border border-white/20 px-2 py-1 text-[12px] font-bold">{item.category}</span>
        {item.unit ? <span>{item.unit}</span> : null}
        <span>· apresenta {item.presenter}</span>
        <span>· {item.minutes} min</span>
        {item.requires_decision ? (
          <span className="flex items-center gap-1 text-green">
            <Gavel className="size-4" /> exige decisão
          </span>
        ) : null}
      </div>
      <h2 className="t-display mt-4 text-4xl lg:text-6xl">{item.title}</h2>
      {item.key_question ? (
        <div className="mt-6 border-l-4 border-green pl-5">
          <div className="t-label text-green">O que precisamos responder</div>
          <p className="mt-1 text-2xl font-semibold leading-snug lg:text-3xl">{item.key_question}</p>
        </div>
      ) : null}
      <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
        {item.description ? <p className="whitespace-pre-wrap text-xl leading-relaxed text-white/85">{item.description}</p> : <div />}
        <div className="space-y-4">
          {item.expected_outcome && !item.key_question ? (
            <div className="border-l-2 border-green pl-4">
              <div className="t-label text-green">Resultado esperado</div>
              <div className="mt-1 text-lg">{item.expected_outcome}</div>
            </div>
          ) : null}
          {item.proposed_solution ? (
            <div className="border-l-2 border-white/20 pl-4">
              <div className="t-label text-white/40">Proposta</div>
              <div className="mt-1 text-lg">{item.proposed_solution}</div>
            </div>
          ) : null}
          {item.links.length || item.attachments.length ? (
            <div>
              <div className="t-label text-white/40">Materiais</div>
              <ul className="mt-1 space-y-1">
                {item.attachments.map((a) => (
                  <li key={a.id}>
                    <a href={`/anexos/${a.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-green underline">
                      <FileText className="size-4" /> {a.name}
                    </a>
                  </li>
                ))}
                {item.links.map((l, i) => (
                  <li key={i}>
                    <a href={l.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-green underline">
                      <Link2 className="size-4" /> {l.label || l.url.replace(/^https?:\/\//, "").slice(0, 50)}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Compromisso / decisão (criar e editar)                              */
/* ------------------------------------------------------------------ */

function CommitmentDialog({ meetingId, item, initial, asDecision, profiles, units, today, nextMeetingDate, onClose, onSaved, onDeleted }: { meetingId: string; item: Item | null; initial: TodayTask | null; asDecision: boolean; profiles: { id: string; name: string }[]; units: { id: string; name: string }[]; today: string; nextMeetingDate: string; onClose: () => void; onSaved: (t: TodayTask) => void; onDeleted: (id: string) => void }) {
  const editing = !!initial;
  const [f, setF] = useState({
    title: initial?.title ?? (asDecision && item ? `${item.title}: ` : ""),
    owner_id: initial?.owner_id ?? item?.presenter_id ?? "",
    unit_id: initial ? (units.find((u) => u.name === initial.unit)?.id ?? "") : (item?.unit_id ?? ""),
    due_date: initial?.due_date ?? nextMeetingDate,
    decision: editing ? initial!.is_decision : asDecision,
  });
  const [pending, start] = useTransition();
  const presets = datePresets(today, nextMeetingDate);
  const ownerName = (id: string) => profiles.find((p) => p.id === id)?.name ?? "Sem responsável";
  const unitName = (id: string) => units.find((u) => u.id === id)?.name ?? null;

  function save() {
    start(async () => {
      if (editing && initial) {
        const r = await updateTask(initial.id, { title: f.title, owner_id: f.owner_id || null, unit_id: f.unit_id || null, due_date: f.due_date || null });
        if (!r.ok) return toast.error(r.error);
        toast("Compromisso atualizado");
        onSaved({ ...initial, title: f.title.trim(), owner_id: f.owner_id || null, owner: ownerName(f.owner_id), unit: unitName(f.unit_id), due_date: f.due_date || null });
        return;
      }
      if (f.decision) {
        // toda decisão vira compromisso (gatilho no banco); task_id volta para o painel "compromissos de hoje"
        const r = await createDecision({ meeting_id: meetingId, title: f.title, owner_id: f.owner_id || null, unit_id: f.unit_id || null, due_date: f.due_date || null, agenda_item_id: item?.id ?? null });
        if (!r.ok) return toast.error(r.error);
        toast(r.message ?? "Decisão registrada");
        if (r.data?.task_id) onSaved({ id: r.data.task_id, title: f.title.trim(), owner_id: f.owner_id || null, owner: ownerName(f.owner_id), unit: unitName(f.unit_id), due_date: f.due_date || null, status: "not_started", is_decision: true });
        else onClose();
        return;
      }
      const r = await createTask({ title: f.title, owner_id: f.owner_id || null, unit_id: f.unit_id || null, due_date: f.due_date || null, meeting_id: meetingId, agenda_item_id: item?.id ?? null, priority: "medium" });
      if (!r.ok) return toast.error(r.error);
      toast("Compromisso registrado", { description: `${ownerName(f.owner_id)}${f.due_date ? ` · até ${fmtDate(f.due_date, { day: "2-digit", month: "short" })}` : ""}` });
      onSaved({ id: r.data!.id, title: f.title.trim(), owner_id: f.owner_id || null, owner: ownerName(f.owner_id), unit: unitName(f.unit_id), due_date: f.due_date || null, status: "not_started", is_decision: false });
    });
  }

  function remove() {
    if (!initial) return;
    if (!window.confirm(initial.is_decision ? "Remover esta decisão e seu compromisso?" : "Remover este compromisso?")) return;
    start(async () => {
      const r = await deleteTask(initial.id);
      if (!r.ok) return toast.error(r.error);
      toast(r.message ?? "Compromisso removido");
      onDeleted(initial.id);
    });
  }

  return (
    <Overlay onClose={onClose} title={editing ? "Editar compromisso" : f.decision ? "Registrar decisão" : "Novo compromisso"} subtitle={item ? `Pauta: ${item.title}` : null}>
      <div className="mt-4 space-y-3">
        <div>
          <Label className="text-white/60">{f.decision ? "Decisão / o que será feito *" : "O que será feito *"}</Label>
          <Input autoFocus value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className="border-white/20 bg-primary text-white" placeholder="Verbo + entrega: ex. Enviar proposta da Heineken revisada" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-white/60">Responsável</Label>
            <Select value={f.owner_id} onChange={(e) => setF({ ...f, owner_id: e.target.value })} className="border-white/20 bg-primary text-white">
              <option value="">—</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label className="text-white/60">Unidade</Label>
            <Select value={f.unit_id} onChange={(e) => setF({ ...f, unit_id: e.target.value })} className="border-white/20 bg-primary text-white">
              <option value="">Grupo</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div>
          <Label className="text-white/60">Prazo</Label>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {presets.map((p) => (
              <button key={p.date} type="button" onClick={() => setF({ ...f, due_date: p.date })} className={cn("rounded-full border px-3 py-1 text-[11px] font-bold", f.due_date === p.date ? "border-green bg-green text-white" : "border-white/20 text-white/70 hover:bg-white/10")}>
                {p.label}
              </button>
            ))}
          </div>
          <Input type="date" value={f.due_date} onChange={(e) => setF({ ...f, due_date: e.target.value })} className="border-white/20 bg-primary text-white" />
        </div>
        {!editing ? (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-[#2563eb]" checked={f.decision} onChange={(e) => setF({ ...f, decision: e.target.checked })} /> Registrar também como decisão do COMEX
          </label>
        ) : null}
        <div className="flex gap-2">
          {editing ? (
            <button type="button" onClick={remove} disabled={pending} className="inline-flex h-11 items-center gap-1 rounded-[10px] border border-white/15 px-3 text-[12px] font-bold text-white/60 hover:border-[#f06a55]/60 hover:text-[#ff8a75] disabled:opacity-50" aria-label="Remover">
              <Trash2 className="size-4" />
            </button>
          ) : null}
          <button disabled={pending || f.title.trim().length < 3} className="h-11 flex-1 rounded-[10px] bg-green text-[12px] font-bold text-white disabled:opacity-50" onClick={save}>
            {pending ? "Salvando…" : editing ? "Salvar" : f.decision ? "Registrar decisão e compromisso" : "Registrar compromisso"}
          </button>
        </div>
        {!f.owner_id ? <p className="text-[11px] text-amber">Sem responsável, ninguém será cobrado — escolha alguém.</p> : null}
      </div>
    </Overlay>
  );
}
