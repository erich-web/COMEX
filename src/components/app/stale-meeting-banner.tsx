"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock } from "lucide-react";
import { rescheduleMeeting, setMeetingStatus } from "@/actions/meetings";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

export type StaleMeetingView = {
  id: string;
  /** "terça, 03 nov" */
  label: string;
  /** "09:00" — horário original, mantido ao mover */
  time: string;
  status: string;
  items: number;
};

/**
 * Aviso de reunião aberta com data passada. O time só enxerga reuniões "de hoje em diante"; uma reunião adiada
 * sem reagendar some do Início, do Próximo COMEX e do modo apresentação. Aqui o admin resolve em um toque.
 */
export function StaleMeetingBanner({ meetings, today, todayLabel }: { meetings: StaleMeetingView[]; today: string; todayLabel: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  if (!meetings.length) return null;

  function move(m: StaleMeetingView) {
    setBusy(`move:${m.id}`);
    start(async () => {
      const r = await rescheduleMeeting(m.id, today, m.time);
      setBusy(null);
      if (!r.ok) return toast.error(r.error);
      toast(`COMEX movido para hoje, ${m.time}`, { description: "Início, Próximo COMEX e modo apresentação já apontam para esta reunião." });
      router.refresh();
    });
  }

  function close(m: StaleMeetingView) {
    setBusy(`close:${m.id}`);
    start(async () => {
      const r = await setMeetingStatus(m.id, "closed");
      setBusy(null);
      if (!r.ok) return toast.error(r.error);
      toast("Reunião encerrada", { description: "As pautas agendadas foram marcadas como discutidas." });
      router.refresh();
    });
  }

  return (
    <div className="space-y-2 rounded-[14px] border border-amber/40 bg-amber-soft/60 px-4 py-3">
      <div className="flex items-center gap-2 text-[13px] font-semibold text-ink">
        <CalendarClock className="size-4 text-amber" />
        {meetings.length === 1 ? "Reunião aberta com data passada" : `${meetings.length} reuniões abertas com data passada`}
      </div>
      <p className="text-[13px] text-ink-2">
        O time só vê reuniões de hoje em diante — uma reunião adiada sem reagendar some do Início, do Próximo COMEX e do modo apresentação. Se o COMEX foi adiado, mova para hoje; se já aconteceu, encerre.
      </p>
      <ul className="divide-y divide-amber/20">
        {meetings.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2">
            <div className="min-w-0 flex-1 text-sm">
              <span className="font-semibold">COMEX {m.label}</span>
              <span className="text-mute">
                {" "}
                · {m.time} · {m.items === 1 ? "1 pauta" : `${m.items} pautas`}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" onClick={() => move(m)} loading={busy === `move:${m.id}`} disabled={pending}>
                Mover para hoje ({todayLabel})
              </Button>
              <Button size="sm" variant="outline" onClick={() => close(m)} loading={busy === `close:${m.id}`} disabled={pending}>
                Encerrar
              </Button>
              <Button size="sm" variant="ghost" asChild>
                <Link href={`/admin?reuniao=${m.id}`}>Abrir pautas</Link>
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
