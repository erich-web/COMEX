"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { setTaskStatus } from "@/actions/tasks";
import { toast } from "@/components/ui/toast";
import type { TaskStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Caixa de "check" na própria lista: um toque conclui, outro toque reabre. */
export function TaskCheck({ taskId, status, title, late }: { taskId: string; status: TaskStatus; title: string; late?: boolean }) {
  const router = useRouter();
  // otimista: vale enquanto o status vindo do servidor for o mesmo de quando o toque aconteceu
  const [optimistic, setOptimistic] = useState<{ base: TaskStatus; value: TaskStatus } | null>(null);
  const [pending, start] = useTransition();
  const current = optimistic && optimistic.base === status ? optimistic.value : status;
  const done = current === "done";

  function toggle() {
    const next: TaskStatus = done ? "in_progress" : "done";
    setOptimistic({ base: status, value: next });
    start(async () => {
      const r = await setTaskStatus(taskId, next);
      if (!r.ok) {
        setOptimistic(null);
        return toast.error(r.error);
      }
      toast(next === "done" ? "Concluída ✓" : "Reaberta — em andamento", { description: title });
      router.refresh();
    });
  }

  return (
    <button type="button" onClick={toggle} disabled={pending} aria-pressed={done} aria-label={done ? `Reabrir: ${title}` : `Concluir: ${title}`} title={done ? "Reabrir" : "Marcar como concluída"} className="flex size-11 shrink-0 items-center justify-center disabled:opacity-60">
      <span className={cn("flex size-6 items-center justify-center rounded-full border-2 transition-colors", done ? "border-green bg-green text-white" : late ? "border-alert hover:bg-alert-soft" : "border-line-2 hover:border-primary hover:bg-primary-soft/60")}>
        {done ? <Check className="size-4" strokeWidth={3} /> : null}
      </span>
    </button>
  );
}
