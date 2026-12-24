"use client";

import { useState, useTransition } from "react";
import { enviarCalibragem } from "@/actions/calibragem";
import type { Ficha } from "@/lib/gestao/ficha";

const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function Calibragem({ ficha, token }: { ficha: Ficha; token: string }) {
  const [passo, setPasso] = useState(0);
  const inicial = ficha.proposta?.pesos ?? Object.fromEntries(ficha.metas.map((m) => [m.k, m.peso]));
  const [pesos, setPesos] = useState<Record<string, number>>(() => Object.fromEntries(ficha.metas.map((m) => [m.k, inicial[m.k] ?? 0])));
  const [obs, setObs] = useState(ficha.proposta?.obs ?? "");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(ficha.proposta ? { ok: true, t: `Você já enviou uma proposta${ficha.proposta.em ? ` em ${ficha.proposta.em}` : ""}. Pode mudar e enviar de novo.` } : null);
  const [pending, start] = useTransition();
  const soma = Object.values(pesos).reduce((a, v) => a + v, 0);
  const passos = ["Boas-vindas", "Sua liderança", "Seu desafio", "Suas metas", "Calibragem", "Ações"];
  const enviar = () => start(async () => {
    const r = await enviarCalibragem(token, pesos, obs);
    setMsg(r.ok ? { ok: true, t: "Recebido. Obrigado! O Erich vai olhar a sua proposta junto com os pesos sugeridos." } : { ok: false, t: r.error });
  });
  return (
    <main className="min-h-dvh bg-[#f5f5f7] text-[#1d1d1f]">
      <header className="sticky top-0 z-10 border-b border-[#e8e8ed] bg-white/90 px-5 py-3 backdrop-blur">
        <div className="mx-auto max-w-2xl">
          <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#86868b]">Grupo RPE · Metas 2027</div>
          <div className="text-[16px] font-semibold">{ficha.nome} · {ficha.papel}{ficha.casas.length ? ` · ${ficha.casas.join(", ")}` : ""}</div>
          <nav className="mt-2 flex gap-1.5 overflow-x-auto">
            {passos.map((t, i) => <button key={t} onClick={() => setPasso(i)} className={cn("shrink-0 rounded-full px-3 py-1 text-[13px]", passo === i ? "bg-[#1d1d1f] !text-white" : "bg-[#f5f5f7] text-[#6e6e73]")}>{i + 1}. {t}</button>)}
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-2xl px-5 py-8">
        {passo === 0 ? (
          <section>
            <div className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">Grupo RPE · Hospitalidade genuína</div>
            <h1 className="mt-3 text-[32px] font-semibold leading-tight tracking-[-0.02em]">{ficha.abertura.titulo}</h1>
            <div className="mt-5 space-y-4 text-[18px] leading-relaxed text-[#1d1d1f]">{ficha.abertura.paragrafos.map((t) => <p key={t}>{t}</p>)}</div>
            <h2 className="mt-10 text-[13px] font-semibold uppercase tracking-[0.08em] text-[#86868b]">A nossa cultura</h2>
            <div className="mt-3 space-y-2">{ficha.abertura.cultura.map(([t, d]) => <div key={t} className="rounded-[18px] bg-white p-4"><div className="text-[17px] font-semibold">{t}</div><div className="mt-0.5 text-[15px] text-[#6e6e73]">{d}</div></div>)}</div>
            <p className="mt-8 text-[17px] font-semibold">Resultados. Pessoas. Experiências.</p>
            <p className="mt-1 text-[15px] text-[#6e6e73]">{ficha.abertura.assinatura}</p>
          </section>
        ) : null}
        {passo === 1 ? (
          <section>
            <div className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">O que esperamos de você como líder</div>
            <h1 className="mt-3 text-[28px] font-semibold leading-tight tracking-[-0.02em]">{ficha.papel}</h1>
            <p className="mt-4 text-[20px] leading-relaxed">{ficha.lideranca.intro}</p>
            <ul className="mt-6 space-y-3">{ficha.lideranca.itens.map((t) => <li key={t} className="rounded-[18px] bg-white p-4 text-[17px] leading-relaxed">{t}</li>)}</ul>
          </section>
        ) : null}
        {passo === 2 ? (
          <section>
            <div className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">O que vamos te desafiar em 2027</div>
            <h1 className="mt-3 text-[32px] font-semibold leading-tight tracking-[-0.02em]">{ficha.nome}, este é o seu ano.</h1>
            <p className="mt-5 text-[20px] leading-relaxed">{ficha.desafio}</p>
            <h2 className="mt-8 text-[15px] font-semibold">No dia a dia, esperamos que você:</h2>
            <ul className="mt-2 list-disc space-y-2 pl-5 text-[16px] text-[#424245]">{ficha.diaADia.map((t) => <li key={t}>{t}</li>)}</ul>
          </section>
        ) : null}
        {passo === 3 ? (
          <section>
            <div className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">Suas metas sugeridas</div>
            <p className="mt-3 text-[16px] text-[#424245]">Cada meta tem um piso, que vale 0 ponto, e um alvo, que vale 100. A sua nota é a média das metas, pelo peso de cada uma. Quanto mais perto do alvo, maior a sua nota.</p>
            <div className="mt-5 space-y-3">
              {ficha.metas.map((m) => (
                <div key={m.k} className="rounded-[18px] bg-white p-5">
                  <div className="flex items-baseline justify-between gap-3"><div className="text-[18px] font-semibold">{m.nome}</div><div className="shrink-0 text-[13px] text-[#86868b]">peso sugerido <b className="text-[#1d1d1f]">{m.peso}</b></div></div>
                  {m.explica ? <p className="mt-1 text-[15px] text-[#6e6e73]">{m.explica}</p> : null}
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[15px] tabular-nums"><span>Piso: {m.piso}</span><span>Alvo: <b>{m.alvo}</b></span><span className="text-[#86868b]">{m.frequencia}</span></div>
                </div>
              ))}
            </div>
          </section>
        ) : null}
        {passo === 4 ? (
          <section>
            <div className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">Calibragem</div>
            <h1 className="mt-3 text-[28px] font-semibold leading-tight tracking-[-0.02em]">Onde você acha que contribui mais?</h1>
            <p className="mt-3 text-[16px] text-[#424245]">Distribua 100 pontos entre as suas metas: mais pontos onde você mais faz diferença. É uma proposta, que o Erich avalia antes de valer.</p>
            <div className="mt-5 space-y-3">
              {ficha.metas.map((m) => (
                <label key={m.k} className="block rounded-[18px] bg-white p-4">
                  <div className="flex items-baseline justify-between gap-3 text-[16px]"><span className="font-medium">{m.nome}</span><span className="shrink-0 tabular-nums"><span className="text-[13px] text-[#86868b]">sugerido {m.peso} · </span><b className="text-[20px]">{pesos[m.k] ?? 0}</b></span></div>
                  <input type="range" min={0} max={60} step={5} value={pesos[m.k] ?? 0} aria-label={`Peso de ${m.nome}`} onChange={(e) => { setMsg(null); setPesos((o) => ({ ...o, [m.k]: Number(e.target.value) })); }} className="mt-2 w-full accent-[#0071e3]" />
                </label>
              ))}
            </div>
            <div className={cn("mt-4 text-[18px] font-semibold", soma === 100 ? "text-[#248a3d]" : "text-[#c93400]")}>{soma === 100 ? "Soma 100. Pronto para enviar." : `Soma ${soma}: ${soma > 100 ? "tire" : "faltam"} ${Math.abs(100 - soma)} pontos.`}</div>
            <textarea aria-label="Comentário" maxLength={400} value={obs} onChange={(e) => { setMsg(null); setObs(e.target.value); }} rows={3} placeholder="Por que esses pesos? (opcional)" className="mt-4 w-full rounded-[14px] bg-white p-3 text-[16px] outline-none ring-[#0071e3] focus:ring-2" />
            <button disabled={pending || soma !== 100} onClick={enviar} className="mt-3 h-11 w-full rounded-full bg-[#0071e3] text-[16px] font-medium !text-white disabled:opacity-40 sm:w-auto sm:px-8">{pending ? "Enviando…" : "Enviar minha proposta"}</button>
            {msg ? <p role="status" className={cn("mt-3 text-[15px]", msg.ok ? "text-[#248a3d]" : "text-[#c93400]")}>{msg.t}</p> : null}
          </section>
        ) : null}
        {passo === 5 ? (
          <section>
            <div className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">Ações desejáveis</div>
            <p className="mt-3 text-[16px] text-[#424245]">Não entram na nota. São ideias que esperamos ver você buscar no ano.</p>
            <ul className="mt-5 list-disc space-y-3 pl-5 text-[18px] leading-relaxed">{ficha.acoes.map((t) => <li key={t}>{t}</li>)}</ul>
          </section>
        ) : null}
        <div className="mt-10 flex justify-between">
          <button disabled={passo === 0} onClick={() => { setPasso((p) => p - 1); window.scrollTo(0, 0); }} className="h-10 rounded-full bg-white px-5 text-[15px] disabled:opacity-40">Anterior</button>
          <button disabled={passo === passos.length - 1} onClick={() => { setPasso((p) => p + 1); window.scrollTo(0, 0); }} className="h-10 rounded-full bg-[#1d1d1f] px-5 text-[15px] !text-white disabled:opacity-40">Próximo</button>
        </div>
      </div>
    </main>
  );
}
