"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Empresa } from "@/lib/gestao/calc";
import { KPI, LIDERES, PARTE_PADRAO, POOL, TETO_SALARIOS, fatiaNaCasa, type KpiPeso, type Nota } from "@/lib/gestao/metas";

const nf = (d: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: d, minimumFractionDigits: d });
function brl(v: number) {
  const a = Math.abs(v);
  if (a >= 1e6) return `R$ ${nf(1).format(v / 1e6)} mi`;
  if (a >= 1e3) return `R$ ${nf(0).format(v / 1e3)} mil`;
  return `R$ ${nf(0).format(v)}`;
}
const pc = (v: number) => `${nf(0).format(v * 100)}%`;
const soma = (s: (number | null)[]) => s.reduce((a: number, v) => a + (v ?? 0), 0);

const CASAS: [string, string][] = [["campos", "Mercearia Campos"], ["mamma", "Mamma Gorda"], ["bambam", "Bam Bam Café"], ["amauri", "Mercearia Amauri"], ["nami", "NAMI"]];
const PAPEIS: { nome: string; quem: string; kpis: KpiPeso[] }[] = [
  { nome: "Metria", quem: "Michel, Daniel, Vinicius, Igor, Marcio, Claudio, Luciano", kpis: LIDERES.find((l) => l.id === "michel")!.kpis },
  { nome: "Cozinha", quem: "Edinho, Mikael, Chico, Ju, Ernani, Claudi, Dani, Mauro", kpis: LIDERES.find((l) => l.id === "edinho")!.kpis },
  { nome: "Compras e estoque", quem: "Rosilene", kpis: LIDERES.find((l) => l.id === "rosilene")!.kpis },
];
const CORP = ["deise", "rosiane", "marilia", "wesley", "isabela"].map((id) => LIDERES.find((l) => l.id === id)!);

function Pesos({ kpis, escuro }: { kpis: KpiPeso[]; escuro?: boolean }) {
  return (
    <ul className="space-y-2">
      {kpis.map(([k, p]) => (
        <li key={k} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1">
          <span className={cn("text-[15px]", escuro ? "text-white/90" : "text-[#1d1d1f]")}>{KPI[k]?.nome}</span>
          <span className={cn("text-[15px] font-semibold tabular-nums", escuro ? "text-white" : "text-[#1d1d1f]")}>{p}</span>
          <span className={cn("col-span-2 h-1.5 overflow-hidden rounded-full", escuro ? "bg-white/15" : "bg-[#e8e8ed]")}>
            <span className={cn("block h-full rounded-full", KPI[k]?.fonte === "auto" ? "bg-[#0071e3]" : "bg-[#34c759]")} style={{ width: `${p}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

function Slide({ children, escuro, className }: { children: React.ReactNode; escuro?: boolean; className?: string }) {
  return <div className={cn("flex h-full w-full flex-col justify-center px-8 py-16 sm:px-16 lg:px-24", escuro ? "bg-black text-white" : "bg-[#f5f5f7] text-[#1d1d1f]", className)}>{children}</div>;
}
const Olho = ({ children, escuro }: { children: React.ReactNode; escuro?: boolean }) => <div className={cn("mb-4 text-[15px] font-semibold uppercase tracking-[0.08em]", escuro ? "text-[#2997ff]" : "text-[#0071e3]")}>{children}</div>;
const Titulo = ({ children }: { children: React.ReactNode }) => <h2 className="max-w-4xl text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[56px] lg:text-[64px]">{children}</h2>;

export function Apresentacao({ notas, views, onClose }: { notas: Nota[]; views: Record<string, Empresa>; onClose: () => void }) {
  const [i, setI] = useState(0);
  const exc = (c: string) => { const e = views[c]; return e ? Math.max(0, soma(e.der.ll.meta) - soma(e.der.ll.orc)) : 0; };
  const llOrc = CASAS.reduce((a, [c]) => a + (views[c] ? soma(views[c].der.ll.orc) : 0), 0);
  const llMeta = CASAS.reduce((a, [c]) => a + (views[c] ? soma(views[c].der.ll.meta) : 0), 0);
  const total = notas.reduce((a, n) => a + n.bonus.meta, 0);
  const porTime = (t: string) => notas.filter((n) => n.lider.time === t).reduce((a, n) => a + n.bonus.meta, 0);
  const lids = notas.map((n) => n.lider);
  const L = (id: string) => lids.find((l) => l.id === id) ?? LIDERES.find((l) => l.id === id)!;
  const campos = exc("campos"), poolCampos = POOL * campos, fatiaMichel = fatiaNaCasa(L("michel"), "campos", lids);
  const notaEx = 90;

  const slides: React.ReactNode[] = [
    <Slide key="capa" escuro>
      <Olho escuro>Grupo RPE · Metas 2027</Olho>
      <Titulo>Quando a casa ganha,<br />quem fez ganhar<br /><span className="text-[#2997ff]">ganha junto.</span></Titulo>
      <p className="mt-8 max-w-2xl text-[20px] text-white/70">Como vamos medir, acompanhar e premiar o resultado de cada casa e de cada líder em 2027.</p>
    </Slide>,

    <Slide key="orcado">
      <Olho>1 · O ponto de partida</Olho>
      <Titulo>O orçado é o compromisso.<br />A meta é a ambição.</Titulo>
      <div className="mt-12 grid max-w-4xl gap-6 sm:grid-cols-2">
        <div className="rounded-[24px] bg-white p-7">
          <div className="text-[15px] text-[#86868b]">Lucro das casas no orçado</div>
          <div className="mt-1 text-[44px] font-semibold tracking-[-0.02em] tabular-nums">{brl(llOrc)}</div>
          <p className="mt-2 text-[16px] text-[#6e6e73]">O que prometemos entregar. Paga a operação e os investimentos sem dívida.</p>
        </div>
        <div className="rounded-[24px] bg-[#0071e3] p-7 text-white">
          <div className="text-[15px] text-white/80">Lucro das casas na meta</div>
          <div className="mt-1 text-[44px] font-semibold tracking-[-0.02em] tabular-nums">{brl(llMeta)}</div>
          <p className="mt-2 text-[16px] text-white/85">Vender 8% a mais e gastar melhor em CMV, mão de obra e impostos.</p>
        </div>
      </div>
    </Slide>,

    <Slide key="pool" escuro>
      <Olho escuro>2 · De onde vem o bônus</Olho>
      <Titulo>O bônus sai só do lucro<br />que passa do orçado.</Titulo>
      <div className="mt-12 flex max-w-5xl flex-col gap-4 text-[18px] sm:flex-row sm:items-stretch">
        {[
          ["Lucro da casa", "o que a casa realmente ganhou no ano"],
          ["menos o orçado", "o compromisso que já estava no plano"],
          ["= excedente", "o lucro a mais que o time criou"],
          [`${pc(POOL)} vira bônus`, "dividido entre sócios, líderes e corporativo"],
        ].map(([t, d], k) => (
          <div key={t} className={cn("flex-1 rounded-[20px] p-5", k === 3 ? "bg-[#2997ff] text-white" : "bg-white/10")}>
            <div className="text-[22px] font-semibold">{t}</div>
            <div className={cn("mt-1 text-[15px]", k === 3 ? "text-white/85" : "text-white/60")}>{d}</div>
          </div>
        ))}
      </div>
      <p className="mt-10 max-w-3xl text-[22px] font-medium text-white">Abaixo do orçado, ninguém recebe. Nem o dono.</p>
    </Slide>,

    <Slide key="nota">
      <Olho>3 · A sua nota</Olho>
      <Titulo>Cada meta vale de 0 a 100.</Titulo>
      <div className="mt-14 max-w-4xl">
        <div className="relative h-4 rounded-full bg-gradient-to-r from-[#ff3b30] via-[#ff9f0a] to-[#34c759]">
          <div className="absolute -right-0 top-0 h-4 w-[16%] rounded-r-full bg-[#248a3d]" />
        </div>
        <div className="mt-4 grid grid-cols-[1fr_1fr_16%] text-[16px]">
          <div><div className="text-[28px] font-semibold">0</div><div className="text-[#6e6e73]">no piso: o orçado</div></div>
          <div className="text-right"><div className="text-[28px] font-semibold">100</div><div className="text-[#6e6e73]">na meta</div></div>
          <div className="text-right"><div className="text-[28px] font-semibold">120</div><div className="text-[#6e6e73]">acima, só vendas e lucro</div></div>
        </div>
        <p className="mt-10 text-[20px] text-[#1d1d1f]">Cada líder tem de 4 a 7 metas com pesos que somam 100. A nota final é a média ponderada. Com nota 80, você leva 80% da sua parte do bônus.</p>
      </div>
    </Slide>,

    <Slide key="papeis">
      <Olho>4 · Cada papel, suas metas</Olho>
      <h2 className="text-[36px] font-semibold tracking-[-0.02em] sm:text-[44px]">Você é medido pelo que você controla.</h2>
      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        {PAPEIS.map((p) => (
          <div key={p.nome} className="rounded-[24px] bg-white p-6">
            <div className="text-[22px] font-semibold">{p.nome}</div>
            <div className="mb-4 mt-1 text-[14px] text-[#86868b]">{p.quem}</div>
            <Pesos kpis={p.kpis} />
          </div>
        ))}
      </div>
      <div className="mt-4 flex gap-5 text-[14px] text-[#6e6e73]">
        <span className="inline-flex items-center gap-2"><span className="size-2.5 rounded-full bg-[#0071e3]" /> vem do DRE, automático</span>
        <span className="inline-flex items-center gap-2"><span className="size-2.5 rounded-full bg-[#34c759]" /> lançado todo mês: Risposta, NPS, nutricionista, estoque, ficha, pessoas</span>
      </div>
    </Slide>,

    <Slide key="corp">
      <Olho>5 · O time que sustenta as casas</Olho>
      <h2 className="text-[36px] font-semibold tracking-[-0.02em] sm:text-[44px]">Corporativo: entra no bônus de todas as operações.</h2>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {CORP.map((l) => (
          <div key={l.id} className="rounded-[24px] bg-white p-5">
            <div className="text-[20px] font-semibold">{l.nome}</div>
            <div className="mb-4 text-[14px] text-[#86868b]">{l.papel}</div>
            <Pesos kpis={l.kpis} />
          </div>
        ))}
      </div>
    </Slide>,

    <Slide key="donos" escuro>
      <Olho escuro>6 · Quem é dono de quê</Olho>
      <div className="mt-2 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {CASAS.map(([c, nome]) => (
          <div key={c}>
            <div className="text-[24px] font-semibold">{nome}</div>
            <ul className="mt-2 space-y-1 text-[17px] text-white/75">
              {LIDERES.filter((l) => l.time === "casa" && l.casas[0] === c).map((l) => <li key={l.id}><span className="text-white">{l.nome}</span> · {l.papel}</li>)}
            </ul>
          </div>
        ))}
        <div>
          <div className="text-[24px] font-semibold">Sócios</div>
          <ul className="mt-2 space-y-1 text-[17px] text-white/75">
            <li><span className="text-white">Felipe e Bruno</span> · Campos</li>
            <li><span className="text-white">Luiz</span> · São Paulo</li>
            <li><span className="text-white">João</span> · Búzios</li>
          </ul>
        </div>
      </div>
    </Slide>,

    <Slide key="exemplo">
      <Olho>7 · Na prática</Olho>
      <h2 className="text-[36px] font-semibold tracking-[-0.02em] sm:text-[44px]">Se a Mercearia Campos bater a meta…</h2>
      <div className="mt-10 grid max-w-5xl gap-4 sm:grid-cols-4">
        {[
          ["Excedente da casa", brl(campos), "lucro acima do orçado"],
          [`Bônus da casa (${pc(POOL)})`, brl(poolCampos), "para todos que participam da casa"],
          [`Parte de um maître (${nf(1).format(fatiaMichel * 100)}%)`, brl(poolCampos * fatiaMichel), "pelo peso dele na casa"],
          [`Com nota ${notaEx}`, brl(poolCampos * fatiaMichel * (notaEx / 100)), "o que ele recebe no ano"],
        ].map(([t, v, d], k) => (
          <div key={t} className={cn("rounded-[24px] p-6", k === 3 ? "bg-[#34c759] text-white" : "bg-white")}>
            <div className={cn("text-[14px]", k === 3 ? "text-white/85" : "text-[#86868b]")}>{t}</div>
            <div className="mt-1 text-[32px] font-semibold tracking-[-0.02em] tabular-nums">{v}</div>
            <div className={cn("mt-1 text-[14px]", k === 3 ? "text-white/85" : "text-[#6e6e73]")}>{d}</div>
          </div>
        ))}
      </div>
      <p className="mt-8 max-w-3xl text-[18px] text-[#6e6e73]">Divisão por peso em cada operação: sócio {nf(0).format(PARTE_PADRAO.socio)}, gerente {nf(0).format(PARTE_PADRAO.gerente)}, demais líderes {nf(0).format(PARTE_PADRAO.demais)} e corporativo {nf(1).format(PARTE_PADRAO.corp)}. A parte de cada um é o peso dele dividido pela soma dos pesos da casa.</p>
    </Slide>,

    <Slide key="socios" escuro>
      <Olho escuro>8 · Sócios</Olho>
      <Titulo>Sócio tem o maior peso no bônus<br />da região, com metade adiada.</Titulo>
      <div className="mt-10 grid max-w-5xl gap-4 sm:grid-cols-2">
        <div className="rounded-[24px] bg-white/10 p-6">
          <div className="text-[22px] font-semibold">Felipe e Bruno, cada um dono de casas</div>
          <p className="mt-2 text-[16px] text-white/70">Felipe é dono da Mercearia Campos; Bruno de Mamma Gorda, Bam Bam e Eventos Campos. Os dois têm peso de sócio nas quatro operações de Campos: quando o grupo vai bem, os dois ganham.</p>
          <div className="mt-5 grid grid-cols-2 gap-6">
            <div><div className="mb-2 text-[15px] text-white/60">Felipe · vendas</div><Pesos escuro kpis={L("felipe").kpis} /></div>
            <div><div className="mb-2 text-[15px] text-white/60">Bruno · custos</div><Pesos escuro kpis={L("bruno").kpis} /></div>
          </div>
        </div>
        <div className="rounded-[24px] bg-white/10 p-6">
          <div className="text-[22px] font-semibold">Luiz em São Paulo, João em Búzios</div>
          <p className="mt-2 text-[16px] text-white/70">Lucro 40, faturamento 20, prime cost 15, receitas acessórias 15 e NPS 10. Peso de sócio no bônus de cada operação da região.</p>
          <p className="mt-6 text-[16px] text-white/70">Metade é paga em dezembro. A outra metade vem depois do balanço, se o resultado se confirmar.</p>
        </div>
      </div>
    </Slide>,

    <Slide key="calendario">
      <Olho>9 · O ritmo do ano</Olho>
      <h2 className="text-[36px] font-semibold tracking-[-0.02em] sm:text-[44px]">Todo mês a gente olha. Duas vezes por ano a gente paga.</h2>
      <div className="mt-12 grid max-w-5xl gap-4 sm:grid-cols-4">
        {[
          ["Até o dia 5", "Financeiro fecha o mês no painel. Cada casa lança Risposta, NPS, estoque e pessoas."],
          ["Todo mês", "Reunião de 30 minutos por casa: nota de cada líder e os três maiores desvios, com o comentário do dono."],
          ["Agosto", "Adiantamento de metade do bônus acumulado até julho."],
          ["Dezembro", "Acerto do ano. Sócios: metade agora, metade depois do balanço."],
        ].map(([t, d]) => (
          <div key={t} className="rounded-[24px] bg-white p-6">
            <div className="text-[22px] font-semibold text-[#0071e3]">{t}</div>
            <p className="mt-2 text-[16px] text-[#6e6e73]">{d}</p>
          </div>
        ))}
      </div>
    </Slide>,

    <Slide key="regras">
      <Olho>10 · Regras de ouro</Olho>
      <ul className="mt-2 max-w-4xl space-y-6 text-[24px] font-medium leading-snug sm:text-[28px]">
        <li>Abaixo do orçado, não tem bônus.</li>
        <li>Meta só entra na nota quando é lançada no painel.</li>
        <li>Qualidade pesa: Risposta, NPS e nutricionista estão na nota.</li>
        <li>Teto de {TETO_SALARIOS} salários por pessoa no ano.</li>
        <li>Tudo transparente no painel, todo mês.</li>
      </ul>
    </Slide>,

    <Slide key="fim" escuro>
      <Olho escuro>Se todo mundo bater a meta</Olho>
      <div className="text-[64px] font-semibold leading-none tracking-[-0.03em] tabular-nums sm:text-[96px]">{brl(total)}</div>
      <p className="mt-4 text-[22px] text-white/70">em bônus para {notas.length} líderes e sócios em 2027.</p>
      <div className="mt-10 grid max-w-3xl grid-cols-3 gap-6 text-[17px]">
        <div><div className="text-[28px] font-semibold tabular-nums">{brl(porTime("casa"))}</div><div className="text-white/60">líderes das casas</div></div>
        <div><div className="text-[28px] font-semibold tabular-nums">{brl(porTime("corp"))}</div><div className="text-white/60">corporativo</div></div>
        <div><div className="text-[28px] font-semibold tabular-nums">{brl(porTime("socio"))}</div><div className="text-white/60">sócios</div></div>
      </div>
      <p className="mt-12 text-[28px] font-semibold">Vamos juntos.</p>
    </Slide>,
  ];

  const n = slides.length;
  const ir = useCallback((d: number) => setI((x) => Math.max(0, Math.min(n - 1, x + d))), [n]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") { e.preventDefault(); ir(1); }
      if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); ir(-1); }
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [ir, onClose]);
  const escuro = (slides[i] as React.ReactElement<{ escuro?: boolean }>).props.escuro;

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", Helvetica, Arial, sans-serif' }} role="dialog" aria-label="Apresentação das metas 2027">
      <div className="min-h-full">{slides[i]}</div>
      <div className={cn("fixed right-4 top-4 flex gap-2", escuro ? "text-white" : "text-[#1d1d1f]")}>
        <button aria-label="Tela cheia" className={cn("rounded-full p-2.5", escuro ? "bg-white/10 hover:bg-white/20" : "bg-black/5 hover:bg-black/10")} onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}><Maximize2 className="size-5" /></button>
        <button aria-label="Fechar" className={cn("rounded-full p-2.5", escuro ? "bg-white/10 hover:bg-white/20" : "bg-black/5 hover:bg-black/10")} onClick={() => { if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); onClose(); }}><X className="size-5" /></button>
      </div>
      <div className={cn("fixed inset-x-0 bottom-4 flex items-center justify-center gap-4", escuro ? "text-white" : "text-[#1d1d1f]")}>
        <button aria-label="Anterior" disabled={i === 0} className={cn("rounded-full p-2.5 disabled:opacity-30", escuro ? "bg-white/10" : "bg-black/5")} onClick={() => ir(-1)}><ChevronLeft className="size-5" /></button>
        <div className="flex gap-1.5">
          {slides.map((_, k) => <button key={k} aria-label={`Slide ${k + 1}`} onClick={() => setI(k)} className={cn("h-1.5 rounded-full transition-all", k === i ? "w-6" : "w-1.5", escuro ? (k === i ? "bg-white" : "bg-white/30") : k === i ? "bg-[#1d1d1f]" : "bg-black/20")} />)}
        </div>
        <button aria-label="Próximo" disabled={i === n - 1} className={cn("rounded-full p-2.5 disabled:opacity-30", escuro ? "bg-white/10" : "bg-black/5")} onClick={() => ir(1)}><ChevronRight className="size-5" /></button>
      </div>
    </div>
  );
}
