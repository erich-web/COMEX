"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, CheckSquare, CalendarClock, Ban, X } from "lucide-react";
import { bulkUpdateTasks } from "@/actions/tasks";
import type { TaskRow } from "@/lib/queries";
import { TaskListItem } from "./task-item";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Lista de compromissos com modo de seleção: toque em "Selecionar", marque vários e conclua
 * (ou adie / cancele) de uma vez. Fora do modo de seleção, cada linha mantém o check individual.
 */
export function SelectableTaskList({ tasks, today, showOwner, selectable = true, quickFor, nextMeetingDate, countLabel = true }: { tasks: TaskRow[]; today: string; showOwner?: boolean; selectable?: boolean; /** quando informado, o check rápido só aparece nas tarefas da pessoa (ou para admin) */ quickFor?: { profileId: string; isAdmin: boolean }; nextMeetingDate?: string | null; countLabel?: boolean }) {
  const router = useRouter();
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [pending, start] = useTransition();
  const openIds = tasks.filter((t) => !["done", "cancelled"].includes(t.status)).map((t) => t.id);
  const n = selected.size;

  function toggle(id: string) {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function exit() {
    setSelecting(false);
    setSelected(new Set());
    setConfirmCancel(false);
  }
  function run(patch: { status?: "done" | "cancelled" | "in_progress"; due_date?: string | null }, label: (k: number) => string) {
    // adiar só faz sentido para compromissos em aberto — concluídos/cancelados ficam como estão
    const ids = patch.due_date !== undefined ? [...selected].filter((id) => openIds.includes(id)) : [...selected];
    if (!ids.length) return toast.error("Selecione compromissos em aberto para adiar.");
    start(async () => {
      const r = await bulkUpdateTasks({ ids, ...patch });
      if (!r.ok) return toast.error(r.error);
      const { updated, skipped } = r.data!;
      toast(label(updated), { description: skipped ? `${skipped} não alterado${skipped > 1 ? "s" : ""} — sem permissão ou já removido.` : undefined });
      exit();
      router.refresh();
    });
  }

  return (
    <div className={cn(selecting && n > 0 && "pb-24")}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="min-w-0 truncate text-xs text-mute">{countLabel ? `${tasks.length} compromisso${tasks.length === 1 ? "" : "s"}` : ""}</div>
        {selectable && tasks.length > 0 ? (
          selecting ? (
            <div className="flex shrink-0 items-center gap-1 whitespace-nowrap">
              <button type="button" className="h-8 rounded-[8px] px-2 text-[12px] font-semibold text-primary hover:bg-primary-soft/60" onClick={() => setSelected(new Set(openIds))}>
                Todas abertas
              </button>
              <button type="button" className="h-8 rounded-[8px] px-2 text-[12px] font-semibold text-ink-2 hover:bg-surface-2" onClick={() => setSelected(new Set())}>
                Nenhuma
              </button>
              <button type="button" className="flex h-8 items-center gap-1 rounded-[8px] px-2 text-[12px] font-semibold text-ink-2 hover:bg-surface-2" onClick={exit} aria-label="Sair da seleção">
                <X className="size-3.5" /> Sair
              </button>
            </div>
          ) : (
            <button type="button" className="flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-[8px] border border-line-2 bg-surface px-2.5 text-[12px] font-semibold text-ink-2 hover:border-primary hover:text-primary" onClick={() => setSelecting(true)}>
              <CheckSquare className="size-3.5" /> Selecionar
            </button>
          )
        ) : null}
      </div>
      <div className="divide-y divide-surface-2 overflow-hidden rounded-[14px] border border-line bg-surface">
        {tasks.map((t) => (
          <TaskListItem key={t.id} task={t} today={today} showOwner={showOwner} quick={quickFor ? quickFor.isAdmin || t.owner_id === quickFor.profileId : true} selectable={selecting} selected={selected.has(t.id)} onToggle={() => toggle(t.id)} />
        ))}
      </div>

      {selecting && n > 0 ? (
        <div className="fixed inset-x-0 z-[90] flex justify-center px-4" style={{ bottom: "calc(var(--nav-h) + var(--safe-b) + 12px)" }}>
          <div className="flex w-full max-w-md flex-col gap-2 rounded-[14px] border border-line bg-surface p-3 shadow-[0_8px_30px_rgba(15,23,42,0.18)]">
            <div className="flex items-center justify-between text-[13px]">
              <span className="font-semibold">
                {n} selecionado{n > 1 ? "s" : ""}
              </span>
              <button type="button" className="text-[12px] font-semibold text-mute hover:text-ink" onClick={exit}>
                Cancelar seleção
              </button>
            </div>
            {confirmCancel ? (
              <div className="flex items-center gap-2">
                <span className="flex-1 text-[12px] text-ink-2">Cancelar {n} compromisso{n > 1 ? "s" : ""}? Eles saem da cobrança.</span>
                <Button size="sm" variant="danger" loading={pending} onClick={() => run({ status: "cancelled" }, (k) => `${k} cancelado${k === 1 ? "" : "s"}`)}>
                  Confirmar
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirmCancel(false)}>
                  Voltar
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-[1fr_auto_auto] gap-2">
                <Button variant="green" loading={pending} onClick={() => run({ status: "done" }, (k) => `${k} concluído${k === 1 ? "" : "s"} ✓`)}>
                  <CheckCircle2 /> Concluir
                </Button>
                {nextMeetingDate ? (
                  <Button variant="outline" disabled={pending} title={`Adiar para ${fmtDate(nextMeetingDate)}`} onClick={() => run({ due_date: nextMeetingDate }, (k) => `${k} adiado${k === 1 ? "" : "s"} para ${fmtDate(nextMeetingDate, { day: "2-digit", month: "short" })}`)}>
                    <CalendarClock /> <span className="hidden sm:inline">Adiar p/ COMEX</span>
                    <span className="sm:hidden">Adiar</span>
                  </Button>
                ) : null}
                <Button variant="outline" disabled={pending} onClick={() => setConfirmCancel(true)} aria-label="Cancelar compromissos selecionados" title="Cancelar compromissos selecionados">
                  <Ban />
                </Button>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
