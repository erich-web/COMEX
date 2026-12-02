"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, Mail, MessageCircle, Send } from "lucide-react";
import { logCharge, sendChargeEmail } from "@/actions/charge";
import { waLink, waShareLink } from "@/lib/charge";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/primitives";
import { toast } from "@/components/ui/toast";
import { fmtDateTime } from "@/lib/format";

export type ChargeTarget = {
  id: string;
  name: string;
  phone: string | null;
  /** texto pronto da cobrança (WhatsApp) */
  text: string;
  open: number;
  late: number;
  lastChargedAt: string | null;
};

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Botão "Cobrar" por pessoa: abre a conversa no WhatsApp com a mensagem pronta, copia o texto ou envia por e-mail. */
export function ChargeButton({ target, canEmail, label = "Cobrar", variant = "outline", size = "sm" }: { target: ChargeTarget; canEmail: boolean; label?: string; variant?: "outline" | "primary" | "soft" | "ghost"; size?: "sm" | "md" }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(target.text);
  const [pending, start] = useTransition();
  const counts = { open: target.open, late: target.late };
  const direct = waLink(target.phone, text);

  function openWhatsApp() {
    const url = direct ?? waShareLink(text);
    window.open(url, "_blank", "noopener");
    start(async () => {
      const r = await logCharge(target.id, "whatsapp", counts);
      toast(direct ? `WhatsApp aberto para ${target.name}` : "WhatsApp aberto — escolha a conversa", { description: r.ok ? "Cobrança registrada no app." : `Não consegui registrar a cobrança: ${r.error}` });
      setOpen(false);
      router.refresh();
    });
  }

  function copy() {
    start(async () => {
      const ok = await copyText(text);
      if (!ok) return toast.error("Não consegui copiar — selecione o texto e copie manualmente.");
      const r = await logCharge(target.id, "copy", counts);
      toast("Texto copiado", { description: r.ok ? "Cole no WhatsApp. Cobrança registrada no app." : `Cole no WhatsApp. Não consegui registrar a cobrança: ${r.error}` });
      setOpen(false);
      router.refresh();
    });
  }

  function email() {
    start(async () => {
      const r = await sendChargeEmail(target.id, counts);
      if (!r.ok) return toast.error(r.error);
      toast(r.message ?? "Enviado", { description: target.name });
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        onClick={() => {
          setText(target.text);
          setOpen(true);
        }}
      >
        <MessageCircle /> {label}
      </Button>
      <Sheet open={open} onOpenChange={setOpen} title={`Cobrar ${target.name}`} description={`${target.open} pendente${target.open === 1 ? "" : "s"}${target.late ? ` · ${target.late} atrasado${target.late === 1 ? "" : "s"}` : ""}${target.lastChargedAt ? ` · última cobrança ${fmtDateTime(target.lastChargedAt)}` : ""}`}>
        <div className="space-y-3">
          <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={10} className="min-h-[200px] text-[13px] leading-relaxed" />
          <Button variant="green" size="lg" block onClick={openWhatsApp} disabled={pending}>
            <Send /> {direct ? "Abrir no WhatsApp" : "Abrir no WhatsApp e escolher a conversa"}
          </Button>
          {!direct ? (
            <p className="text-[12px] text-mute">
              Sem telefone cadastrado para {target.name}. Cadastre em{" "}
              <Link href="/admin/usuarios" className="font-semibold text-primary underline">
                Usuários
              </Link>{" "}
              para abrir a conversa direto.
            </p>
          ) : null}
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={copy} disabled={pending}>
              <Copy /> Copiar texto
            </Button>
            <Button variant="outline" onClick={email} disabled={pending || !canEmail} title={canEmail ? "" : "E-mail ainda não configurado no servidor"}>
              <Mail /> Por e-mail
            </Button>
          </div>
          {!canEmail ? <p className="text-[11px] text-mute">E-mail automático desativado até configurar RESEND_API_KEY no Vercel (Administração → IA e e-mails).</p> : null}
        </div>
      </Sheet>
    </>
  );
}

/** Mensagem única com todos os pendentes, por pessoa — para colar no grupo do COMEX. */
export function GroupChargeButton({ text, label = "Mensagem para o grupo" }: { text: string; label?: string }) {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState(text);
  return (
    <>
      <Button type="button" variant="soft" size="sm" onClick={() => (setBody(text), setOpen(true))}>
        <MessageCircle /> {label}
      </Button>
      <Sheet open={open} onOpenChange={setOpen} title="Cobrança para o grupo" description="Revise e cole no grupo do COMEX no WhatsApp.">
        <div className="space-y-3">
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={14} className="min-h-[260px] text-[13px] leading-relaxed" />
          <Button variant="green" size="lg" block onClick={() => window.open(waShareLink(body), "_blank", "noopener")}>
            <Send /> Abrir no WhatsApp e escolher o grupo
          </Button>
          <Button
            variant="outline"
            block
            onClick={async () => {
              const ok = await copyText(body);
              if (ok) toast("Texto copiado", { description: "Cole no grupo do COMEX." });
              else toast.error("Não consegui copiar — selecione o texto e copie manualmente.");
            }}
          >
            <Copy /> Copiar texto
          </Button>
        </div>
      </Sheet>
    </>
  );
}
