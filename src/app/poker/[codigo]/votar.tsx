"use client";

import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { pokerEntrar, pokerEstado, pokerVotar, type EstadoPublico } from "@/actions/poker";

const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

function meuId() {
  let p = localStorage.getItem("poker_pid");
  if (!p) {
    p = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
    localStorage.setItem("poker_pid", p);
  }
  return p;
}

const nada = () => () => {};
/** Só desenha no navegador: nome e identificador ficam guardados no próprio celular. */
export function Votar({ codigo }: { codigo: string }) {
  const noNavegador = useSyncExternalStore(nada, () => true, () => false);
  if (!noNavegador) return <main className="min-h-dvh bg-[#f5f5f7]" />;
  return <Sala codigo={codigo} />;
}

function Sala({ codigo }: { codigo: string }) {
  const [pid] = useState(meuId);
  const [nome, setNome] = useState(() => localStorage.getItem("poker_nome") ?? "");
  const [dentro, setDentro] = useState(false);
  const [e, setE] = useState<EstadoPublico | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [sel, setSel] = useState<{ chave: string; v: string } | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!dentro || !pid) return;
    let vivo = true;
    const tick = async () => {
      const r = await pokerEstado(codigo, pid);
      if (!vivo) return;
      if (r.ok && r.data) { setE(r.data); setErro(null); } else if (!r.ok) setErro(r.error);
    };
    tick();
    const t = setInterval(tick, 1500);
    return () => { vivo = false; clearInterval(t); };
  }, [dentro, codigo, pid]);

  const entrar = () => start(async () => {
    const r = await pokerEntrar(codigo, pid, nome);
    if (r.ok) { localStorage.setItem("poker_nome", nome.trim()); setDentro(true); } else setErro(r.error);
  });

  if (!dentro) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[#f5f5f7] p-6 text-[#1d1d1f]">
        <div className="w-full max-w-sm rounded-[24px] bg-white p-7 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
          <div className="text-[13px] font-medium text-[#86868b]">Planning poker das metas</div>
          <h1 className="mt-1 text-[28px] font-semibold tracking-[-0.02em]">Como você se chama?</h1>
          <input autoFocus value={nome} onChange={(x) => setNome(x.target.value)} onKeyDown={(x) => x.key === "Enter" && nome.trim() && entrar()} placeholder="Seu nome" maxLength={40}
            className="mt-5 h-12 w-full rounded-[12px] border border-[#d2d2d7] px-4 text-[17px] outline-none focus:border-[#0071e3]" />
          <button disabled={!nome.trim() || pending} onClick={entrar} className="mt-4 h-12 w-full rounded-full bg-[#0071e3] text-[17px] font-medium text-white disabled:opacity-40">Entrar</button>
          {erro ? <p className="mt-3 text-[14px] text-[#d70015]">{erro}</p> : null}
        </div>
      </main>
    );
  }

  if (!e) return <main className="flex min-h-dvh items-center justify-center bg-[#f5f5f7] text-[#86868b]">{erro ?? "Conectando…"}</main>;

  const local = sel && sel.chave === e.chave ? sel.v : e.meuVoto ?? "";
  const votar = (v: string) => {
    setSel({ chave: e.chave, v });
    start(async () => { const r = await pokerVotar(codigo, pid, e.chave, v); if (!r.ok) setErro(r.error); });
  };
  const toggle = (id: string) => {
    const atual = local && local !== "ninguem" ? local.split(",") : [];
    votar((atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id]).join(","));
  };

  return (
    <main className="min-h-dvh bg-[#f5f5f7] px-5 pb-10 pt-6 text-[#1d1d1f]">
      <div className="mx-auto max-w-md">
        <div className="flex items-center justify-between text-[13px] text-[#86868b]">
          <span>{e.casa}</span>
          <span>{e.etapa === "fim" ? "Encerrado" : `${e.passo} de ${e.total}`}</span>
        </div>
        {!e.ativa || e.etapa === "fim" || !e.meta ? (
          <div className="mt-16 text-center">
            <div className="text-[28px] font-semibold">Obrigado, {nome.split(" ")[0]}!</div>
            <p className="mt-2 text-[17px] text-[#6e6e73]">{e.ativa ? "As votações terminaram. Acompanhe a tela da sala." : "A dinâmica foi encerrada."}</p>
          </div>
        ) : (
          <>
            <div className="mt-4 text-[13px] font-semibold uppercase tracking-[0.06em] text-[#0071e3]">{e.etapa === "dono" ? "Rodada 1 · Quem é o dono?" : "Rodada 2 · Quanto pesa?"}</div>
            <h1 className="mt-1 text-[30px] font-semibold leading-tight tracking-[-0.02em]">{e.meta}</h1>
            <p className="mt-1 text-[17px] text-[#6e6e73]">
              {e.etapa === "dono" ? "Quem deve responder por esta meta? Pode marcar mais de uma pessoa." : <>Quanto esta meta deve pesar no bônus de <b className="text-[#1d1d1f]">{e.pessoa}</b>?</>}
            </p>

            {e.revelado ? (
              <div className="mt-6 rounded-[20px] bg-white p-5">
                <div className="text-[15px] font-semibold">Votos revelados</div>
                {e.resultado?.dono ? (
                  <ul className="mt-3 space-y-3">
                    {e.resultado.dono.map((l) => (
                      <li key={l.nome}><div className="flex justify-between text-[16px]"><span className="font-medium">{l.nome}</span><span className="tabular-nums">{l.quem.length}</span></div><div className="text-[13px] text-[#86868b]">{l.quem.join(", ")}</div></li>
                    ))}
                    {e.resultado.nenhum?.length ? <li className="text-[14px] text-[#86868b]">Ninguém da casa: {e.resultado.nenhum.join(", ")}</li> : null}
                  </ul>
                ) : (
                  <>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {e.resultado?.peso?.map((x) => <div key={x.nome} className="rounded-[12px] bg-[#f5f5f7] px-3 py-2 text-center"><div className="text-[22px] font-semibold tabular-nums">{x.v}</div><div className="text-[12px] text-[#86868b]">{x.nome}</div></div>)}
                    </div>
                    {e.resultado?.mediana != null ? <p className="mt-3 text-[15px] text-[#6e6e73]">Meio do grupo: <b className="text-[#1d1d1f]">{e.resultado.mediana}</b></p> : null}
                  </>
                )}
                <p className="mt-4 text-[14px] text-[#86868b]">Conversem sobre as diferenças. O facilitador decide se vota de novo.</p>
              </div>
            ) : e.etapa === "dono" ? (
              <div className="mt-6 grid grid-cols-2 gap-3">
                {e.candidatos.map((c) => {
                  const on = local.split(",").includes(c.id);
                  return (
                    <button key={c.id} onClick={() => toggle(c.id)} className={cn("min-h-[76px] rounded-[18px] p-3 text-left transition", on ? "bg-[#0071e3] text-white" : "bg-white")}>
                      <div className="text-[18px] font-semibold">{c.nome}</div>
                      <div className={cn("text-[13px]", on ? "text-white/80" : "text-[#86868b]")}>{c.papel}</div>
                    </button>
                  );
                })}
                <button onClick={() => votar(local === "ninguem" ? "" : "ninguem")} className={cn("col-span-2 h-12 rounded-[14px] text-[15px]", local === "ninguem" ? "bg-[#1d1d1f] text-white" : "bg-white text-[#6e6e73]")}>Ninguém desta casa</button>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-3 gap-3">
                {e.cartas.map((v) => (
                  <button key={v} onClick={() => votar(local === String(v) ? "" : String(v))}
                    className={cn("aspect-[3/4] rounded-[18px] text-[34px] font-semibold tabular-nums shadow-[0_1px_3px_rgba(0,0,0,0.06)] transition", local === String(v) ? "-translate-y-1 bg-[#0071e3] text-white" : "bg-white")}>{v}</button>
                ))}
              </div>
            )}

            <div className="mt-6 text-center text-[14px] text-[#86868b]">
              {e.revelado ? null : local ? "Voto registrado. Dá para trocar até o facilitador revelar." : "Escolha e aguarde a revelação."}
              <div className="mt-1">{e.votaram} de {e.presentes} já votaram</div>
            </div>
          </>
        )}
        {erro ? <p className="mt-4 text-center text-[14px] text-[#d70015]">{erro}</p> : null}
      </div>
    </main>
  );
}
