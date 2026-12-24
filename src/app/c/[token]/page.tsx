import type { Metadata } from "next";
import { fichaDoToken } from "@/lib/gestao/calibragem-server";
import { Calibragem } from "./calibragem";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Metas 2027 · Grupo RPE", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Link individual da calibragem: sem login, só os dados da própria pessoa. */
export default async function CalibragemPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const r = await fichaDoToken(token);
  if ("erro" in r) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[#f5f5f7] p-6 text-center text-[#1d1d1f]">
        <div><div className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#86868b]">Grupo RPE · Metas 2027</div><p className="mt-3 text-[19px]">{r.erro}</p></div>
      </main>
    );
  }
  return <Calibragem ficha={r.ficha} token={token} />;
}
