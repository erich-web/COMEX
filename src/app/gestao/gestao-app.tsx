"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { Fragment, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { deleteGestaoDoc, saveGestaoBatch, saveGestaoDoc } from "@/actions/gestao";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import metasBi from "@/lib/gestao/metas_bi.json";
import { Apresentacao } from "./apresentacao";
import { ACOES_EXTRA, DESAFIO, EXPLICA, acoesDe, diaADia, frequencia, mensagemDe } from "@/lib/gestao/material";
import { CAMPOS_REGIAO, EH_EVENTO, KPI, KPIS, OPCOES_CAMPOS, kpisParaTexto, type KpiPeso, PARTE_PADRAO, POOL, REMOVIDAS, TETO_SALARIOS, fatiaNaCasa, operacoesDe, parteDe, textoParaKpis, travaCfgDe, REGIOES, regiaoDe, kpiValor, lideresFn, notasFn, simularFn, type Lider, type Nota } from "@/lib/gestao/metas";
import {
  BONUS_PCT, CAT_NOME, CATS, CUSTO, DRE, MESES, UNIDADES, bonusFn, desviosFn, importarFn, inicParaMovs, iso, modeloFn, mondayOf, movsParaInic, pedeComentario,
  planoSemDividaFn, ponteSaldo, semanasFn, serie, somarFn, statusFn, total, ultimoFechado, type Cen, type Empresa, type Lacuna, type Movs,
} from "@/lib/gestao/calc";

type Row = Record<string, any>;
export type Docs = { premissas: Row[]; iniciativas: Row[]; real_mes: Row[]; real_sem: Row[] };
type Tab = "geral" | "dre" | "caixa" | "metas" | "semanas" | "lancar" | "ajustes";

const NOMES: Record<string, string> = {
  grupo: "Grupo consolidado", restaurantes: "Restaurantes e eventos", campos: "Mercearia Campos", amauri: "Mercearia Amauri", mamma: "Mamma Gorda", nami: "NAMI",
  campos_hall: "Eventos Campos (Campos Hall e Catering)", eventos_sp: "Eventos SP (Casa Amauri e Quintal)", acess_sp: "Receitas acessórias SP", acess_campos: "Receitas acessórias Campos", acess_buzios: "Receitas acessórias Búzios", bambam: "Bam Bam Café", casa_amauri: "Casa Amauri e Quintal", catering: "Eventos Campos", properties: "RPE Properties", empreendimentos: "RPE Empreendimentos", holding: "RPE Holding",
};
const EMPRESAS = ["campos", "amauri", "mamma", "nami", "bambam", "casa_amauri", "catering", "properties", "empreendimentos", "holding"];
const VISOES = ["grupo", "restaurantes", ...EMPRESAS];
const MES_LONGO = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/* ---------- formatação ---------- */
const nf = (d: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: d, minimumFractionDigits: d });
function brl(v: number | null | undefined) {
  if (v == null || !Number.isFinite(v)) return "—";
  const a = Math.abs(v), s = v < 0 ? "−" : "";
  if (a >= 1e6) return `${s}R$ ${nf(1).format(a / 1e6)} mi`;
  if (a >= 1e3) return `${s}R$ ${nf(0).format(a / 1e3)} mil`;
  return `${s}R$ ${nf(0).format(a)}`;
}
const mil = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "—" : Math.abs(v) < 500 ? "0" : `${v < 0 ? "−" : ""}${nf(0).format(Math.abs(v) / 1000)}`);
const pct = (v: number | null | undefined, d = 1) => (v == null || !Number.isFinite(v) ? "—" : `${v < 0 ? "−" : ""}${nf(d).format(Math.abs(v) * 100)}%`);
const pp = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "—" : `${v > 0 ? "+" : v < 0 ? "−" : ""}${nf(1).format(Math.abs(v) * 100)}`);
function toNum(s: string): number | null {
  let t = String(s ?? "").trim().replace(/\s|R\$/g, "");
  if (!t) return null;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
const show = (v: unknown) => (v == null || v === "" ? "" : typeof v === "number" ? nf(Number.isInteger(v) ? 0 : 2).format(v) : String(v));

/* ---------- peças visuais ---------- */
function Card({ title, sub, action, children, className, flush }: { title?: string; sub?: string; action?: React.ReactNode; children: React.ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={cn("rounded-[20px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]", flush ? "py-5 sm:py-6" : "p-5 sm:p-6", className)}>
      {title ? (
        <div className={cn("mb-4 flex flex-wrap items-center justify-between gap-3", flush && "px-5 sm:px-6")}>
          <div>
            <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1d1d1f]">{title}</h2>
            {sub ? <p className="mt-0.5 text-[13px] text-[#86868b]">{sub}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "bad" | "ok" }) {
  return (
    <div className="rounded-[20px] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="text-[13px] text-[#86868b]">{label}</div>
      <div className={cn("mt-1 text-[26px] font-semibold tracking-[-0.02em] tabular-nums sm:text-[30px]", tone === "bad" ? "text-[#ff3b30]" : tone === "ok" ? "text-[#248a3d]" : "text-[#1d1d1f]")}>{value}</div>
      {sub ? <div className="mt-0.5 text-[13px] text-[#86868b]">{sub}</div> : null}
    </div>
  );
}

function Segmented<T extends string>({ value, onChange, options, small }: { value: T; onChange: (v: T) => void; options: [T, string][]; small?: boolean }) {
  return (
    <div role="tablist" className={cn("inline-flex max-w-full overflow-x-auto rounded-full bg-[#e8e8ed] p-1", small && "p-0.5")}>
      {options.map(([v, l]) => (
        <button
          key={v}
          role="tab"
          aria-selected={value === v}
          onClick={() => onChange(v)}
          className={cn(
            "shrink-0 rounded-full font-medium transition-all",
            small ? "px-3 py-1.5 text-[13px]" : "px-4 py-2 text-[14px]",
            value === v ? "bg-white text-[#1d1d1f] shadow-[0_1px_3px_rgba(0,0,0,0.12)]" : "text-[#6e6e73] hover:text-[#1d1d1f]",
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function Seletor({ value, onChange, opcoes = VISOES }: { value: string; onChange: (v: string) => void; opcoes?: string[] }) {
  return (
    <div className="relative inline-block">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none rounded-full bg-white py-2 pl-4 pr-9 text-[15px] font-medium text-[#1d1d1f] shadow-[0_1px_3px_rgba(0,0,0,0.1)] outline-none ring-[#0071e3] focus:ring-2"
      >
        {opcoes.map((v, i) => (
          <Fragment key={v}>
            {i === 2 && opcoes === VISOES ? <option disabled>──────────</option> : null}
            <option value={v}>{NOMES[v] ?? v}</option>
          </Fragment>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#86868b]" />
    </div>
  );
}

function Dot({ s }: { s: "ok" | "warn" | "bad" }) {
  return <span className={cn("inline-block size-2.5 shrink-0 rounded-full", s === "ok" ? "bg-[#34c759]" : s === "warn" ? "bg-[#ff9f0a]" : "bg-[#ff3b30]")} />;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] text-[#6e6e73]">{label}</span>
      {children}
    </label>
  );
}
const inputCls = "w-full rounded-[12px] border-0 bg-[#f5f5f7] px-3.5 py-2.5 text-[16px] text-[#1d1d1f] outline-none ring-[#0071e3] transition focus:bg-white focus:ring-2";
const btnCls = "inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0071e3] px-5 py-2.5 text-[15px] font-medium text-white transition hover:bg-[#0077ed] disabled:opacity-50";

function LineChart({ data, series, label }: { data: Row[]; series: { k: string; n: string; c: string; dash?: boolean }[]; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 720, H = 240, l = 60, r = 12, t = 12, b = 26;
  const vals = data.flatMap((d) => series.map((s) => d[s.k]).filter((v) => v != null)).concat([0]);
  const min = Math.min(...vals), max = Math.max(...vals);
  const span = max - min || 1;
  const x = (i: number) => l + (i * (W - l - r)) / Math.max(1, data.length - 1);
  const y = (v: number) => t + ((max - v) * (H - t - b)) / span;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
        {[min, min + span / 2, max].map((v, i) => (
          <g key={i}>
            <line x1={l} x2={W - r} y1={y(v)} y2={y(v)} stroke="#f0f0f2" />
            <text x={l - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#86868b">{brl(v).replace("R$ ", "")}</text>
          </g>
        ))}
        {min < 0 && max > 0 ? <line x1={l} x2={W - r} y1={y(0)} y2={y(0)} stroke="#c7c7cc" /> : null}
        {series.map((s) => {
          const pts = data.map((d, i) => (d[s.k] == null ? null : `${x(i)},${y(d[s.k])}`)).filter(Boolean);
          return pts.length ? <polyline key={s.k} points={pts.join(" ")} fill="none" stroke={s.c} strokeWidth={2.5} strokeDasharray={s.dash ? "5 5" : undefined} strokeLinejoin="round" strokeLinecap="round" /> : null;
        })}
        {data.map((d, i) => (
          <g key={i}>
            <text x={x(i)} y={H - 6} textAnchor="middle" fontSize="11" fill="#86868b">{MESES[i]}</text>
            <rect x={x(i) - (W - l - r) / data.length / 2} width={(W - l - r) / data.length} y={t} height={H - t - b} fill="transparent" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onTouchStart={() => setHover(i)} />
          </g>
        ))}
        {hover != null ? <line x1={x(hover)} x2={x(hover)} y1={t} y2={H - b} stroke="#d2d2d7" /> : null}
      </svg>
      {hover != null ? (
        <div className="pointer-events-none absolute top-2 rounded-[12px] bg-white/95 px-3 py-2 text-[13px] shadow-[0_4px_16px_rgba(0,0,0,0.12)] backdrop-blur" style={{ left: `min(calc(${(x(hover) / W) * 100}% + 8px), calc(100% - 180px))` }}>
          <div className="font-semibold">{MES_LONGO[hover]}</div>
          {series.map((s) => (
            <div key={s.k} className="flex justify-between gap-4 tabular-nums"><span style={{ color: s.c }}>{s.n}</span><span>{brl(data[hover][s.k])}</span></div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Legend({ items }: { items: [string, string, boolean?][] }) {
  return (
    <div className="mb-3 flex flex-wrap gap-4 text-[13px] text-[#6e6e73]">
      {items.map(([n, c, dash]) => (
        <span key={n} className="inline-flex items-center gap-1.5">
          <span className="inline-block h-[3px] w-4 rounded-full" style={{ background: dash ? `repeating-linear-gradient(90deg, ${c} 0 4px, transparent 4px 7px)` : c }} />
          {n}
        </span>
      ))}
    </div>
  );
}

function useSave() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const save = (c: string, id: string, d: Row, ok?: () => void) =>
    start(async () => {
      const r = await saveGestaoDoc(c, id, d);
      if (r.ok) { toast(r.message ?? "Salvo"); ok?.(); router.refresh(); } else toast.error(r.error);
    });
  const saveMany = (items: [string, string, Row][], ok?: () => void) =>
    start(async () => {
      for (const [c, id, d] of items) {
        const r = await saveGestaoDoc(c, id, d);
        if (!r.ok) { toast.error(r.error); router.refresh(); return; }
      }
      toast(items.length === 1 ? "Salvo" : `${items.length} meses salvos`);
      ok?.();
      router.refresh();
    });
  const saveBatch = (upserts: { colecao: string; id: string; data: Row }[], deletes: { colecao: string; id: string }[], ok?: () => void) =>
    start(async () => {
      const r = await saveGestaoBatch({ upserts, deletes });
      if (r.ok) { toast(r.message ?? "Salvo"); ok?.(); router.refresh(); } else toast.error(r.error);
    });
  const remove = (c: string, id: string, ok?: () => void) =>
    start(async () => {
      const r = await deleteGestaoDoc(c, id);
      if (r.ok) { toast(r.message ?? "Removido"); ok?.(); router.refresh(); } else toast.error(r.error);
    });
  return { pending, save, saveMany, saveBatch, remove };
}

/* ================================================================ */
type Calc = { ents: Empresa[]; views: Record<string, Empresa>; desvios: ReturnType<typeof desviosFn>; semanas: Row[]; ultimo: number };

export function GestaoApp({ base, docs, loadError }: { base: any; docs: Docs; loadError: string | null }) {
  const [tab, setTab] = useState<Tab>("caixa");
  const [sel, setSel] = useState("grupo");
  const [resto, setResto] = useState<"orc" | "meta">("orc");
  const [lanc, setLanc] = useState<{ ent: string; mes: number }>({ ent: "campos", mes: 1 });
  const calc: Calc = useMemo(() => {
    const ents = modeloFn(base, docs.premissas, docs.iniciativas, docs.real_mes, resto);
    const views: Record<string, Empresa> = { grupo: somarFn(ents, NOMES.grupo, true), restaurantes: somarFn(ents.filter((e) => UNIDADES.includes(e.ent)), NOMES.restaurantes, false) };
    for (const e of ents) views[e.ent] = e;
    const desvios = desviosFn(ents, docs.premissas);
    const ultimo = Math.max(0, ...ents.filter((e) => e.tipo !== "holding").map(ultimoFechado));
    return { ents, views, desvios, semanas: semanasFn(ents, docs.real_sem), ultimo };
  }, [base, docs, resto]);

  const abrir = (t: Tab, s?: string) => { if (s) setSel(s); setTab(t); window.scrollTo({ top: 0 }); };

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f] antialiased" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", Helvetica, Arial, sans-serif' }}>
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
        <Link href="/admin" className="inline-flex items-center gap-0.5 text-[15px] text-[#0071e3] hover:underline">
          <ChevronLeft className="size-4" /> COMEX
        </Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[34px] font-semibold tracking-[-0.025em] sm:text-[44px]">Gestão 2027</h1>
            <p className="mt-1 text-[15px] text-[#86868b]">
              {calc.ultimo ? `Realizado lançado até ${MES_LONGO[calc.ultimo - 1]}. ` : "Nenhum mês realizado ainda. "}
              Resto do ano pelo{" "}
              <button className="text-[#0071e3] hover:underline" onClick={() => setResto(resto === "orc" ? "meta" : "orc")}>{resto === "orc" ? "orçado" : "meta"}</button>.
            </p>
          </div>
          <Segmented value={tab} onChange={setTab} options={[["caixa", "Caixa"], ["geral", "Resultado"], ["dre", "DRE"], ["metas", "Metas e bônus"], ["semanas", "Semanas"], ["lancar", "Lançar"], ["ajustes", "Ajustes"]]} />
        </div>
        {loadError ? <p className="mt-4 rounded-[14px] bg-[#fff2f2] px-4 py-3 text-[15px] text-[#d70015]">{loadError}</p> : null}
        <div className="mt-6 space-y-4 sm:mt-8">
          {tab === "geral" && <Geral c={calc} abrir={abrir} lancar={(ent, mes) => { setLanc({ ent, mes }); setTab("lancar"); }} />}
          {tab === "dre" && <DreView c={calc} sel={sel} setSel={setSel} />}
          {tab === "caixa" && (
            <>
              <Planejador base={base} docs={docs} resto={resto} abrirDetalhe={(e) => { setSel(e); document.getElementById("detalhe-caixa")?.scrollIntoView({ behavior: "smooth" }); }} />
              <div id="detalhe-caixa" className="space-y-4 pt-6">
                <h2 className="px-1 text-[22px] font-semibold tracking-[-0.01em]">Detalhe por empresa</h2>
                <Caixa c={calc} sel={sel} setSel={setSel} />
              </div>
            </>
          )}
          {tab === "metas" && <Metas c={calc} docs={docs} />}
          {tab === "semanas" && <Semanas c={calc} docs={docs} />}
          {tab === "lancar" && <Lancar c={calc} docs={docs} lanc={lanc} setLanc={setLanc} />}
          {tab === "ajustes" && <Ajustes c={calc} docs={docs} />}
        </div>
      </div>
    </div>
  );
}

/* ---------- Visão geral ---------- */
function Geral({ c, abrir, lancar }: { c: Calc; abrir: (t: Tab, s?: string) => void; lancar: (ent: string, mes: number) => void }) {
  const g = c.views.grupo;
  const llF = total(g.der.ll.fc)!, llO = total(g.der.ll.orc)!, llM = total(g.der.ll.meta)!;
  const cx = g.der.caixa.fc as number[];
  const minCx = Math.min(...cx), minMes = cx.indexOf(minCx);
  const doMes = c.desvios.filter((d) => d.mes === c.ultimo).sort((a, b) => a.desvio - b.desvio);
  const piores = doMes.filter((d) => d.desvio < 0).slice(0, 3);
  const recMes = (ent: string, m: number) => c.views[ent]?.cats.receita.fc[m - 1] ?? 0;
  const semNota = doMes.filter((d) => pedeComentario(d, recMes(d.ent, d.mes)) && !d.nota).length;
  const bonus = c.ents.filter((e) => e.tipo === "rest" || e.tipo === "evento");
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Lucro do grupo no ano" value={brl(llF)} sub={`Orçado ${brl(llO)} · meta ${brl(llM)}`} tone={c.ultimo ? (llF < llO ? "bad" : llF >= llM ? "ok" : undefined) : undefined} />
        <Stat label="Receita do grupo no ano" value={brl(total(g.cats.receita.fc))} sub={`Meta ${brl(total(g.cats.receita.meta))}`} />
        <Stat label="Caixa do grupo em dezembro" value={brl(cx[11])} sub={`Começa em ${brl(g.caixa_ini)}`} tone={cx[11] < 0 ? "bad" : undefined} />
        <Stat label="Menor caixa do grupo" value={brl(minCx)} sub={`Em ${MES_LONGO[minMes]}`} tone={minCx < 0 ? "bad" : undefined} />
      </div>
      <p className="px-1 text-[13px] text-[#86868b]">
        Números do ano: {c.ultimo ? `realizado até ${MES_LONGO[c.ultimo - 1]} e projeção no resto.` : "projeção do ano inteiro, porque ainda não há mês realizado."} Consolidado sem o aluguel que a Campos paga à Properties.
      </p>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card title="Onde o ano fecha" sub="Lucro no ano por empresa" className="lg:col-span-3">
          <ul className="-mx-2 divide-y divide-[#f0f0f2]">
            {c.ents.map((e) => {
              const [s, txt] = statusFn(e);
              const f = total(e.der.ll.fc)!, o = total(e.der.ll.orc)!;
              return (
                <li key={e.ent}>
                  <button onClick={() => abrir("dre", e.ent)} className="flex w-full items-center gap-3 rounded-[12px] px-2 py-3 text-left hover:bg-[#f5f5f7]">
                    <Dot s={s} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[16px] font-medium">{NOMES[e.ent] ?? e.nome}</div>
                      <div className="truncate text-[13px] text-[#86868b]">{txt}{e.dono ? ` · ${e.dono}` : ""}</div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className={cn("text-[15px] font-medium", f < 0 && "text-[#ff3b30]")}>{brl(f)}</div>
                      <div className={cn("text-[12px]", f - o >= 0 ? "text-[#248a3d]" : "text-[#ff3b30]")}>{Math.abs(f - o) < 1000 ? "igual ao orçado" : `${f - o > 0 ? "+" : ""}${brl(f - o)} vs. orçado`}</div>
                    </div>
                    <ChevronRight className="size-4 text-[#c7c7cc]" />
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <Card title={c.ultimo ? `Maiores desvios de ${MES_LONGO[c.ultimo - 1]}` : "Maiores desvios"} sub={c.ultimo ? "Contra o orçado, em lucro" : undefined}>
            {!c.ultimo ? (
              <p className="text-[15px] text-[#86868b]">Aparecem aqui quando o primeiro mês for lançado, com o dono de cada linha e o comentário dele.</p>
            ) : piores.length === 0 ? (
              <p className="text-[15px] text-[#248a3d]">Nenhuma linha abaixo do orçado.</p>
            ) : (
              <ul className="space-y-3">
                {piores.map((d) => {
                  const pede = pedeComentario(d, recMes(d.ent, d.mes));
                  return (
                    <li key={`${d.ent}_${d.cat}`} className="rounded-[14px] bg-[#f5f5f7] p-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-[15px] font-medium">{CAT_NOME[d.cat]} · {NOMES[d.ent]}</div>
                          <div className="text-[13px] text-[#86868b]">{d.dono || "Sem dono"}</div>
                        </div>
                        <div className="shrink-0 text-[15px] font-semibold tabular-nums text-[#ff3b30]">{brl(d.desvio)}</div>
                      </div>
                      {d.nota ? (
                        <p className="mt-2 text-[14px] text-[#1d1d1f]">“{d.nota}”</p>
                      ) : pede ? (
                        <button className="mt-2 text-[14px] text-[#0071e3] hover:underline" onClick={() => lancar(d.ent, d.mes)}>Pedir comentário do dono</button>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
            {semNota > 0 ? <p className="mt-3 text-[13px] text-[#ff9f0a]">{semNota} {semNota === 1 ? "desvio grande está" : "desvios grandes estão"} sem comentário.</p> : null}
          </Card>
          <Card title="Bônus dos líderes" sub={`${pct(BONUS_PCT, 0)} do lucro acima do orçado`}>
            <div className="flex items-baseline justify-between text-[15px]"><span className="text-[#6e6e73]">Se o ano fechar como projetado</span><span className="font-semibold tabular-nums">{brl(bonus.reduce((s, e) => s + bonusFn(e, "fc"), 0))}</span></div>
            <div className="mt-2 flex items-baseline justify-between text-[15px]"><span className="text-[#6e6e73]">Se bater a meta</span><span className="font-semibold tabular-nums">{brl(bonus.reduce((s, e) => s + bonusFn(e, "meta"), 0))}</span></div>
          </Card>
        </div>
      </div>

      <Card title="Caixa do grupo" action={<button className="text-[15px] text-[#0071e3] hover:underline" onClick={() => abrir("caixa", "grupo")}>Ver por empresa</button>}>
        <Legend items={[["Orçado", "#aeaeb2", true], ["Meta", "#0071e3"], ["Projetado", "#1d1d1f"]]} />
        <LineChart label="Caixa do grupo por mês" data={MESES.map((_, i) => ({ orc: g.der.caixa.orc[i], meta: g.der.caixa.meta[i], fc: g.der.caixa.fc[i] }))} series={[{ k: "orc", n: "Orçado", c: "#aeaeb2", dash: true }, { k: "meta", n: "Meta", c: "#0071e3" }, { k: "fc", n: "Projetado", c: "#1d1d1f" }]} />
      </Card>
    </>
  );
}

/* ---------- DRE ---------- */
type Modo = Cen | "dv";
function DreView({ c, sel, setSel }: { c: Calc; sel: string; setSel: (s: string) => void }) {
  const [modo, setModo] = useState<Modo>("fc");
  const [un, setUn] = useState<"rs" | "pct">("rs");
  const [abertos, setAbertos] = useState<Record<string, boolean>>({});
  const e = c.views[sel];
  const cen: Cen = modo === "dv" ? "real" : modo;
  const rec = (cn: Cen) => serie(e, "receita", cn);
  const v26 = (k: string): number | null => {
    const t = (x: string) => (e.cats[x]?.v26 ? total(e.cats[x].v26!) ?? 0 : 0);
    if (!e.cats.receita.v26) return null;
    if (e.cats[k]) return e.cats[k].v26 ? t(k) : null;
    const sub = e.subs.find((s) => s.k === k);
    if (sub) return sub.v26 ? total(sub.v26) : null;
    const mb = t("receita") + t("cmv") + t("cmo") + t("impostos");
    const eb = mb + t("mkt") + t("estrutura") + t("fixas") + t("fin");
    const ll = eb + t("deprec") + t("ir");
    return ({ mb, ebitda: eb, ll, fcl: ll + t("capex") + t("emprest") + t("amort") } as Record<string, number>)[k] ?? null;
  };

  const valor = (k: string, m: number | "t"): number | null => {
    const s = (cn: Cen): number | null => (m === "t" ? total(serie(e, k, cn), k) : serie(e, k, cn)[m]);
    const r = (cn: Cen): number | null => (m === "t" ? total(rec(cn)) : rec(cn)[m]);
    if (modo === "dv") {
      if (m !== "t" && !e.fechado[m]) return null;
      let real: number | null, orc: number | null;
      if (m === "t") {
        const u = e.fechado.map((f, i) => (f ? i : -1)).filter((i) => i >= 0);
        if (!u.length) return null;
        const so = serie(e, k, "orc"), sr = serie(e, k, "fc");
        orc = k === "caixa" ? so[u[u.length - 1]] : u.reduce((a, i) => a + (so[i] ?? 0), 0);
        real = k === "caixa" ? sr[u[u.length - 1]] : u.reduce((a, i) => a + (sr[i] ?? 0), 0);
        if (un === "pct") {
          const ro = u.reduce((a, i) => a + (rec("orc")[i] ?? 0), 0), rr = u.reduce((a, i) => a + (rec("fc")[i] ?? 0), 0);
          return k === "caixa" || !ro || !rr ? null : (real ?? 0) / rr - (orc ?? 0) / ro;
        }
        return (real ?? 0) - (orc ?? 0);
      }
      real = serie(e, k, "fc")[m]; orc = serie(e, k, "orc")[m];
      if (un === "pct") { const ro = rec("orc")[m], rr = rec("fc")[m]; return k === "caixa" || !ro || !rr ? null : (real ?? 0) / rr - (orc ?? 0) / ro; }
      return (real ?? 0) - (orc ?? 0);
    }
    const v = s(cen);
    if (un === "pct") { const rv = r(cen); return k === "caixa" || v == null || !rv ? null : v / rv; }
    return v;
  };

  const fmt = (v: number | null) => (modo === "dv" ? (un === "pct" ? pp(v) : v == null ? "—" : `${v > 0 ? "+" : ""}${mil(v)}`) : un === "pct" ? pct(v) : mil(v));
  const cor = (v: number | null) => (modo !== "dv" || v == null || Math.abs(v) < (un === "pct" ? 0.001 : 1000) ? "" : v > 0 ? "text-[#248a3d]" : "text-[#ff3b30]");
  const linhas = DRE.filter((d) => d.tipo === "der" || e.cats[d.k].orc.some((v) => Math.abs(v) > 0.5) || e.cats[d.k].real.some((v) => v) || e.cats[d.k].meta.some((v) => Math.abs(v) > 0.5));
  const mostra26 = modo !== "dv" && !!e.cats.receita.v26;

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Seletor value={sel} onChange={setSel} />
        <Segmented small value={modo} onChange={setModo} options={[["orc", "Orçado"], ["meta", "Meta"], ["real", "Realizado"], ["fc", "Projetado"], ["dv", "Real − orçado"]]} />
        <Segmented small value={un} onChange={setUn} options={[["rs", "R$"], ["pct", "% receita"]]} />
      </div>
      <Card flush title={`DRE · ${NOMES[sel]}`} sub={`${un === "rs" ? "R$ mil" : modo === "dv" ? "pontos percentuais da receita" : "% da receita"}${modo === "fc" ? " · meses fechados com realizado, o resto projetado" : ""}${modo === "dv" ? " · verde é melhor para o lucro" : ""}. Toque numa linha para ver as contas.`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-separate border-spacing-0 text-[13px] tabular-nums">
            <thead>
              <tr className="text-[#86868b]">
                <th className="sticky left-0 z-10 bg-white py-2 pl-5 pr-3 text-left font-medium sm:pl-6">Linha</th>
                {MESES.map((m, i) => (
                  <th key={m} className={cn("px-2 py-2 text-right font-medium", e.fechado[i] && (modo === "fc" || modo === "real") && "text-[#1d1d1f]")}>
                    {m}
                    {e.fechado[i] ? <span className="ml-0.5 inline-block size-1.5 -translate-y-0.5 rounded-full bg-[#0071e3] align-middle" /> : null}
                  </th>
                ))}
                <th className="px-3 py-2 text-right font-semibold text-[#1d1d1f]">{modo === "dv" ? "No ano" : "Ano"}</th>
                {mostra26 ? <th className="py-2 pl-2 pr-5 text-right font-medium sm:pr-6">2026</th> : null}
              </tr>
            </thead>
            <tbody>
              {linhas.map((d) => {
                const subs = d.tipo === "cat" ? e.subs.filter((s) => s.cat === d.k) : [];
                const aberto = !!abertos[d.k];
                const r26 = v26(d.k), rec26 = v26("receita");
                const row = (k: string, nome: string, nivel: 0 | 1, forte?: boolean, clicavel?: boolean) => {
                  const vt = valor(k, "t");
                  const x26 = nivel ? (e.subs.find((s) => s.k === k)?.v26 ? total(e.subs.find((s) => s.k === k)!.v26!) : null) : r26;
                  return (
                    <tr key={k} className={cn("group", forte ? "font-semibold text-[#1d1d1f]" : nivel ? "text-[#6e6e73]" : "text-[#1d1d1f]", clicavel && "cursor-pointer")} onClick={clicavel ? () => setAbertos((a) => ({ ...a, [k]: !a[k] })) : undefined}>
                      <td className={cn("sticky left-0 z-10 max-w-[260px] truncate border-t border-[#f0f0f2] bg-white py-2 pr-3 group-hover:bg-[#fafafa]", nivel ? "pl-10 sm:pl-11" : "pl-5 sm:pl-6", forte && "bg-[#fbfbfd]")}>
                        {clicavel ? <ChevronRight className={cn("-ml-1 mr-1 inline size-3.5 text-[#86868b] transition-transform", aberto && "rotate-90")} /> : null}
                        {nome}
                      </td>
                      {MESES.map((_, i) => {
                        const v = valor(k, i);
                        return <td key={i} className={cn("border-t border-[#f0f0f2] px-2 py-2 text-right group-hover:bg-[#fafafa]", forte && "bg-[#fbfbfd]", cor(v), (modo === "fc" || modo === "real") && e.fechado[i] && !forte && "bg-[#f5f9ff]")}>{fmt(v)}</td>;
                      })}
                      <td className={cn("border-t border-[#f0f0f2] px-3 py-2 text-right font-semibold group-hover:bg-[#fafafa]", forte && "bg-[#fbfbfd]", cor(vt))}>{fmt(vt)}</td>
                      {mostra26 ? <td className={cn("border-t border-[#f0f0f2] py-2 pl-2 pr-5 text-right text-[#86868b] group-hover:bg-[#fafafa] sm:pr-6", forte && "bg-[#fbfbfd]")}>{k === "caixa" ? "—" : un === "pct" ? pct(x26 != null && rec26 ? x26 / rec26 : null) : mil(x26)}</td> : null}
                    </tr>
                  );
                };
                return (
                  <Fragment key={d.k}>
                    {row(d.k, d.nome, 0, d.forte, subs.length > 0)}
                    {aberto ? subs.map((s) => row(s.k, s.nome, 1)) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      {(modo === "real" || modo === "dv") && !e.fechado.some(Boolean) ? (
        <p className="px-1 text-[13px] text-[#c93400]">Nenhum mês com realizado nesta visão ainda.{e.tipo === "grupo" ? " No grupo e na soma dos restaurantes, o mês conta quando todas as empresas lançaram." : ""}</p>
      ) : null}
      {sel === "grupo" ? <p className="px-1 text-[13px] text-[#86868b]">No consolidado, o aluguel que a Campos paga à Properties sai da receita e da despesa, e os mútuos entre as empresas se anulam. A taxa do escritório RPE continua como despesa, porque a Holding não tem DRE aqui.</p> : null}
    </>
  );
}

/* ---------- Planejador de caixa ---------- */
const ORD_PLAN = ["holding", "campos", "amauri", "mamma", "nami", "bambam", "casa_amauri", "catering", "properties", "empreendimentos"];

function CelulaMil({ valor, onCommit, className, placeholder }: { valor: number | null; onCommit: (v: number | null) => void; className?: string; placeholder?: string }) {
  const txt = valor == null || Math.abs(valor) < 1 ? "" : nf(0).format(Math.round(valor / 1000));
  const [edit, setEdit] = useState<string | null>(null);
  const commit = () => {
    if (edit == null) return;
    const n = toNum(edit.replace("−", "-"));
    setEdit(null);
    onCommit(n == null ? null : n * 1000);
  };
  return (
    <input
      inputMode="decimal"
      value={edit ?? txt}
      placeholder={placeholder}
      onFocus={(ev) => { setEdit(txt); requestAnimationFrame(() => ev.target.select()); }}
      onChange={(ev) => setEdit(ev.target.value)}
      onBlur={commit}
      onKeyDown={(ev) => { if (ev.key === "Enter") (ev.target as HTMLInputElement).blur(); if (ev.key === "Escape") { setEdit(null); (ev.target as HTMLInputElement).blur(); } }}
      className={cn("w-full min-w-0 rounded-[8px] border-0 bg-transparent px-1.5 py-1 text-right tabular-nums outline-none ring-[#0071e3] placeholder:text-[#d2d2d7] hover:bg-[#f0f0f5] focus:bg-white focus:ring-2", className)}
    />
  );
}

function Planejador({ base, docs, resto, abrirDetalhe }: { base: any; docs: Docs; resto: "orc" | "meta"; abrirDetalhe: (ent: string) => void }) {
  const { pending, saveBatch } = useSave();
  const [cen, setCen] = useState<"fc" | "orc" | "meta">("fc");
  const salvos = useMemo(() => inicParaMovs(docs.iniciativas), [docs.iniciativas]);
  const semPlano = useMemo(() => docs.iniciativas.filter((i) => !i.plano), [docs.iniciativas]);
  const [movs, setMovs] = useState<Movs | null>(null);
  const [premD, setPremD] = useState<Record<string, Row>>({});
  const [lacunas, setLacunas] = useState<Lacuna[] | null>(null);
  const mv = movs ?? salvos;
  const prem = useMemo(() => docs.premissas.map((p) => (premD[p.id] ? { ...p, ...premD[p.id] } : p)), [docs.premissas, premD]);
  const ents = useMemo(() => modeloFn(base, prem, [...semPlano, ...movsParaInic(mv)], docs.real_mes, resto), [base, prem, semPlano, mv, docs.real_mes, resto]);
  const grupo = useMemo(() => somarFn(ents, NOMES.grupo, true), [ents]);
  const sujo = movs != null || Object.keys(premD).length > 0;
  const by = Object.fromEntries(ents.map((e) => [e.ent, e]));
  const cx = (e: Empresa) => e.der.caixa[cen] as number[];

  const abaixo: { ent: string; mes: number; falta: number }[] = [];
  for (const e of ents) cx(e).forEach((v, i) => { if (v < e.caixa_min - 1) abaixo.push({ ent: e.ent, mes: i + 1, falta: e.caixa_min - v }); });
  const porMes = MESES.map((_, i) => abaixo.filter((a) => a.mes === i + 1).reduce((s, a) => s + a.falta, 0));
  const pior = porMes.indexOf(Math.max(...porMes));
  const empresasAbaixo = new Set(abaixo.map((a) => a.ent)).size;
  const gcx = grupo.der.caixa[cen] as number[];
  const gmin = Math.min(...gcx);
  const holdNet = (i: number) => -ORD_PLAN.slice(1).reduce((s, e) => s + (mv[`${e}_${i + 1}`] ?? 0), 0) + (mv[`ponte_${i + 1}`] ?? 0);
  const empMov = Object.entries(mv).filter(([k]) => !k.startsWith("ponte_")).map(([, v]) => v);
  const totDist = empMov.filter((v) => v < 0).reduce((s, v) => s - v, 0);
  const totAporte = empMov.filter((v) => v > 0).reduce((s, v) => s + v, 0);
  const ponte = ponteSaldo(mv);
  const pontePico = Math.max(0, ...ponte), ponteMes = ponte.indexOf(pontePico);
  const ponteFim = ponte.findIndex((v, i) => i > ponteMes && v < 1);

  const sugerir = () => {
    const r = planoSemDividaFn(base, prem, semPlano, docs.real_mes, resto, cen);
    setMovs(r.movs);
    setLacunas(r.lacunas);
  };
  const setMov = (ent: string, m: number, v: number | null) => setMovs((x) => { const n = { ...(x ?? salvos) }; if (v == null || Math.abs(v) < 1) delete n[`${ent}_${m}`]; else n[`${ent}_${m}`] = v; return n; });
  const setPrem = (ent: string, f: string, v: number | null) => setPremD((x) => ({ ...x, [ent]: { ...x[ent], [f]: v ?? 0 } }));
  const salvar = () => {
    const novos = movsParaInic(mv);
    const ids = new Set(novos.map((n) => n.id));
    const upserts = [
      ...novos.map((n) => { const d = { ...n }; delete d.id; return { colecao: "iniciativas", id: n.id, data: d }; }),
      ...Object.keys(premD).map((ent) => { const d = { ...docs.premissas.find((p) => p.id === ent), ...premD[ent] }; delete d.id; return { colecao: "premissas", id: ent, data: d }; }),
    ];
    const deletes = docs.iniciativas.filter((i) => i.plano && !ids.has(i.id)).map((i) => ({ colecao: "iniciativas", id: i.id }));
    saveBatch(upserts, deletes, () => { setMovs(null); setPremD({}); setLacunas(null); });
  };

  const titulo = abaixo.length > 0
    ? `Falta caixa em ${empresasAbaixo} ${empresasAbaixo === 1 ? "empresa" : "empresas"}.`
    : pontePico > 1
      ? `Sem dívida, com uma ponte de ${brl(pontePico)}.`
      : "Dá para atravessar 2027 sem dívida.";
  const sub = abaixo.length > 0
    ? `O maior buraco é em ${MES_LONGO[pior]}: ${brl(porMes[pior])}. Toque em “Montar plano sem dívida” e eu distribuo o caixa que sobra entre as empresas, passando pela holding.`
    : pontePico > 1
      ? `Movendo o caixa que sobra entre as empresas, falta pouco: no pico, em ${MES_LONGO[ponteMes]}, ${brl(pontePico)} que podem vir dos sócios ou de um empréstimo curto${ponteFim >= 0 ? `, devolvidos até ${MES_LONGO[ponteFim]}` : ", e não dá para devolver dentro do ano"}.`
      : `Nenhuma empresa fica abaixo do caixa mínimo, nem a holding. O grupo chega a dezembro com ${brl(gcx[11])}.`;
  void lacunas;

  // movimentos em frases, por mês
  const frases = MESES.map((_, i) => {
    const d = ORD_PLAN.slice(1).filter((e) => (mv[`${e}_${i + 1}`] ?? 0) < -1).map((e) => `${NOMES[e]} ${brl(-mv[`${e}_${i + 1}`])}`);
    const a = ORD_PLAN.slice(1).filter((e) => (mv[`${e}_${i + 1}`] ?? 0) > 1).map((e) => `${NOMES[e]} ${brl(mv[`${e}_${i + 1}`])}`);
    const p = mv[`ponte_${i + 1}`] ?? 0;
    return { i, d, a, p };
  }).filter((f) => f.d.length || f.a.length || Math.abs(f.p) >= 1);

  return (
    <>
      <section className={cn("rounded-[24px] p-6 sm:p-8", abaixo.length === 0 ? "bg-[#e9f8ee]" : "bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]")}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className={cn("text-[26px] font-semibold leading-tight tracking-[-0.02em] sm:text-[32px]", abaixo.length === 0 ? "text-[#1d7a3a]" : "text-[#1d1d1f]")}>{titulo}</h2>
            <p className="mt-2 text-[16px] text-[#6e6e73]">{sub}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button className={btnCls} onClick={sugerir}>Montar plano sem dívida</button>
            {Object.keys(mv).length ? <button className="rounded-full px-4 py-2.5 text-[15px] text-[#0071e3] hover:bg-[#f0f0f5]" onClick={() => { setMovs({}); setLacunas(null); }}>Zerar movimentos</button> : null}
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            ["Menor caixa do grupo", brl(gmin), MES_LONGO[gcx.indexOf(gmin)], gmin < 0],
            ["Caixa do grupo em dezembro", brl(gcx[11]), "", gcx[11] < 0],
            ["Distribuído para a holding", brl(totDist), "no ano", false],
            ["Aportado pela holding", brl(totAporte), "no ano", false],
          ].map(([l, v, s, bad]) => (
            <div key={String(l)}>
              <div className="text-[13px] text-[#86868b]">{l}</div>
              <div className={cn("text-[22px] font-semibold tabular-nums tracking-[-0.01em]", bad && "text-[#ff3b30]")}>{v}</div>
              {s ? <div className="text-[12px] text-[#86868b]">{s}</div> : null}
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented small value={cen} onChange={(v) => { setCen(v); setLacunas(null); }} options={[["fc", "Projetado"], ["orc", "Orçado"], ["meta", "Meta"]]} />
        {sujo ? (
          <div className="flex items-center gap-2">
            <span className="text-[13px] text-[#86868b]">Alterações não salvas</span>
            <button className="rounded-full px-4 py-2 text-[15px] text-[#0071e3] hover:bg-white" onClick={() => { setMovs(null); setPremD({}); setLacunas(null); }}>Descartar</button>
            <button className={btnCls} disabled={pending} onClick={salvar}>Salvar plano</button>
          </div>
        ) : null}
      </div>

      <Card flush title="Caixa no fim de cada mês" sub="R$ mil. Digite direto na grade, como no Excel: na linha ↔ holding, número negativo é distribuição para a holding e positivo é aporte da holding. Caixa inicial e mínimo também se editam aqui.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] border-separate border-spacing-0 text-[13px] tabular-nums">
            <thead>
              <tr className="text-[#86868b]">
                <th className="sticky left-0 z-10 w-[190px] bg-white py-2 pl-5 pr-2 text-left font-medium sm:pl-6">Empresa</th>
                <th className="w-[72px] px-1 py-2 text-right font-medium">1º jan</th>
                <th className="w-[72px] px-1 py-2 text-right font-medium">Mínimo</th>
                {MESES.map((m) => <th key={m} className="px-1 py-2 text-right font-medium">{m}</th>)}
              </tr>
            </thead>
            <tbody>
              {ORD_PLAN.map((ent) => {
                const e = by[ent];
                if (!e) return null;
                const c = cx(e);
                const hold = ent === "holding";
                return (
                  <Fragment key={ent}>
                    <tr className={cn(hold && "font-semibold")}>
                      <td className="sticky left-0 z-10 border-t border-[#e8e8ed] bg-white py-1.5 pl-5 pr-2 sm:pl-6">
                        <button className="truncate text-left hover:text-[#0071e3]" onClick={() => abrirDetalhe(ent)}>{NOMES[ent]}</button>
                      </td>
                      <td className="border-t border-[#e8e8ed] px-0.5"><CelulaMil valor={e.caixa_ini} onCommit={(v) => setPrem(ent, "caixa_inicial", v)} placeholder="0" /></td>
                      <td className="border-t border-[#e8e8ed] px-0.5"><CelulaMil valor={e.caixa_min} onCommit={(v) => setPrem(ent, "caixa_min", v)} placeholder="0" /></td>
                      {c.map((v, i) => (
                        <td key={i} className={cn("border-t border-[#e8e8ed] px-1.5 py-1.5 text-right", v < 0 ? "bg-[#fff1f0] text-[#d70015]" : v < e.caixa_min - 1 ? "bg-[#fff8eb] text-[#c93400]" : "")}>{mil(v)}</td>
                      ))}
                    </tr>
                    <tr className="text-[#6e6e73]">
                      <td className="sticky left-0 z-10 bg-white pb-1.5 pl-5 pr-2 text-[12px] sm:pl-6">{hold ? "recebe (+) ou aporta (−)" : "↔ holding"}</td>
                      <td colSpan={2} />
                      {MESES.map((_, i) => (
                        <td key={i} className="px-0.5 pb-1.5">
                          {hold ? (
                            <div className={cn("px-1.5 py-1 text-right", holdNet(i) > 1 ? "text-[#0071e3]" : holdNet(i) < -1 ? "text-[#6e6e73]" : "text-[#d2d2d7]")}>{Math.abs(holdNet(i)) < 1 ? "·" : `${holdNet(i) > 0 ? "+" : ""}${mil(holdNet(i))}`}</div>
                          ) : (
                            <CelulaMil valor={mv[`${ent}_${i + 1}`] ?? null} onCommit={(v) => setMov(ent, i + 1, v)} placeholder="·" className={cn((mv[`${ent}_${i + 1}`] ?? 0) < 0 ? "text-[#0071e3]" : "text-[#248a3d]")} />
                          )}
                        </td>
                      ))}
                    </tr>
                    {hold ? (
                      <tr className="text-[#6e6e73]">
                        <td className="sticky left-0 z-10 bg-white pb-1.5 pl-5 pr-2 text-[12px] sm:pl-6">Ponte: sócios ou empréstimo</td>
                        <td colSpan={2} className="px-1.5 pb-1.5 text-right text-[11px] text-[#86868b]">em aberto →</td>
                        {MESES.map((_, i) => (
                          <td key={i} className="px-0.5 pb-1.5">
                            <CelulaMil valor={mv[`ponte_${i + 1}`] ?? null} onCommit={(v) => setMov("ponte", i + 1, v)} placeholder={ponte[i] > 1 ? mil(ponte[i]) : "·"} className={(mv[`ponte_${i + 1}`] ?? 0) > 0 ? "text-[#c93400]" : "text-[#248a3d]"} />
                          </td>
                        ))}
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
              <tr className="font-semibold">
                <td className="sticky left-0 z-10 border-t-2 border-[#d2d2d7] bg-white py-2 pl-5 pr-2 sm:pl-6">Grupo</td>
                <td className="border-t-2 border-[#d2d2d7] px-1.5 py-2 text-right">{mil(grupo.caixa_ini)}</td>
                <td className="border-t-2 border-[#d2d2d7]" />
                {gcx.map((v, i) => <td key={i} className={cn("border-t-2 border-[#d2d2d7] px-1.5 py-2 text-right", v < 0 && "text-[#d70015]")}>{mil(v)}</td>)}
              </tr>
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap gap-4 px-5 pt-4 text-[12px] text-[#86868b] sm:px-6">
          <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-[3px] bg-[#fff1f0]" /> caixa negativo</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-[3px] bg-[#fff8eb]" /> abaixo do mínimo</span>
          <span className="inline-flex items-center gap-1.5"><span className="text-[#0071e3]">−300</span> distribui para a holding</span>
          <span className="inline-flex items-center gap-1.5"><span className="text-[#248a3d]">300</span> recebe aporte da holding</span>
          <span className="inline-flex items-center gap-1.5"><span className="text-[#c93400]">300</span> ponte que entra; em cinza, o saldo em aberto</span>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="O plano, mês a mês" sub={frases.length ? "Quem manda caixa para a holding e quem recebe" : undefined}>
          {frases.length ? (
            <ul className="space-y-3">
              {frases.map((f) => (
                <li key={f.i} className="text-[15px] leading-snug">
                  <span className="font-semibold">{MES_LONGO[f.i]}.</span>{" "}
                  {f.d.length ? <>Distribuem para a holding: {f.d.join(", ")}. </> : null}
                  {f.a.length ? <>A holding aporta em: {f.a.join(", ")}. </> : null}
                  {f.p > 1 ? <span className="text-[#c93400]">Entram {brl(f.p)} de ponte na holding. </span> : f.p < -1 ? <span className="text-[#248a3d]">A holding devolve {brl(-f.p)} da ponte.</span> : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[15px] text-[#86868b]">Nenhum movimento ainda. Toque em “Montar plano sem dívida” ou digite na grade.</p>
          )}
        </Card>
        <Card title="Caixa do grupo e da holding">
          <Legend items={[["Grupo", "#1d1d1f"], ["Holding", "#0071e3"]]} />
          <LineChart label="Caixa do grupo e da holding" data={MESES.map((_, i) => ({ g: gcx[i], h: by.holding ? cx(by.holding)[i] : null }))} series={[{ k: "g", n: "Grupo", c: "#1d1d1f" }, { k: "h", n: "Holding", c: "#0071e3" }]} />
        </Card>
      </div>
    </>
  );
}

/* ---------- Caixa ---------- */
function Caixa({ c, sel, setSel }: { c: Calc; sel: string; setSel: (s: string) => void }) {
  const [cen, setCen] = useState<"orc" | "meta" | "fc">("fc");
  const e = c.views[sel];
  const cx = e.der.caixa[cen] as number[];
  const min = Math.min(...cx), mMin = cx.indexOf(min);
  const ini = (i: number) => (i === 0 ? e.caixa_ini : cx[i - 1]);
  const ponte: [string, (i: number) => number | null, boolean?][] = [
    ["Caixa no início do mês", ini],
    ["Lucro líquido", (i) => e.der.ll[cen][i]],
    ["CAPEX", (i) => e.cats.capex[cen][i]],
    ["Empréstimos tomados", (i) => e.cats.emprest[cen][i]],
    ["Amortizações", (i) => e.cats.amort[cen][i]],
    ["Mútuos e distribuições", (i) => e.cats.transf[cen][i]],
    ["Ajuste para o saldo do banco", (i) => (cen === "fc" ? cx[i] - (ini(i) + (e.der.fcl.fc[i] ?? 0) + (e.cats.transf.fc[i] ?? 0)) : 0)],
    ["Caixa no fim do mês", (i) => cx[i], true],
  ];
  const linhasPonte = ponte.filter(([n, f, forte]) => forte || n === "Caixa no início do mês" || n === "Lucro líquido" || MESES.some((_, i) => Math.abs(f(i) ?? 0) >= 1));
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Seletor value={sel} onChange={setSel} />
        <Segmented small value={cen} onChange={setCen} options={[["orc", "Orçado"], ["meta", "Meta"], ["fc", "Projetado"]]} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Caixa em 1º de janeiro" value={brl(e.caixa_ini)} sub="Edite na grade acima" />
        <Stat label="Caixa em dezembro" value={brl(cx[11])} tone={cx[11] < 0 ? "bad" : undefined} />
        <Stat label="Menor caixa do ano" value={brl(min)} sub={`Em ${MES_LONGO[mMin]}`} tone={min < 0 ? "bad" : undefined} />
        <Stat label="Caixa mínimo desejado" value={brl(e.caixa_min)} sub={min < e.caixa_min ? `Abaixo em ${cx.filter((v) => v < e.caixa_min).length} ${cx.filter((v) => v < e.caixa_min).length === 1 ? "mês" : "meses"}` : "Respeitado o ano todo"} tone={min < e.caixa_min ? "bad" : undefined} />
      </div>
      <Card title={`Caixa acumulado · ${NOMES[sel]}`}>
        <Legend items={[["Orçado", "#aeaeb2", true], ["Meta", "#0071e3"], ["Projetado", "#1d1d1f"], ["Mínimo", "#ff9f0a", true]]} />
        <LineChart label="Caixa acumulado por mês" data={MESES.map((_, i) => ({ orc: e.der.caixa.orc[i], meta: e.der.caixa.meta[i], fc: e.der.caixa.fc[i], min: e.caixa_min || null }))} series={[{ k: "orc", n: "Orçado", c: "#aeaeb2", dash: true }, { k: "meta", n: "Meta", c: "#0071e3" }, { k: "fc", n: "Projetado", c: "#1d1d1f" }, { k: "min", n: "Mínimo", c: "#ff9f0a", dash: true }]} />
      </Card>
      <Card flush title="Do caixa inicial ao final" sub="R$ mil">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-separate border-spacing-0 text-[13px] tabular-nums">
            <thead>
              <tr className="text-[#86868b]">
                <th className="sticky left-0 z-10 bg-white py-2 pl-5 pr-3 text-left font-medium sm:pl-6">Mês</th>
                {MESES.map((m) => <th key={m} className="px-2 py-2 text-right font-medium">{m}</th>)}
                <th className="py-2 pl-2 pr-5 text-right font-semibold text-[#1d1d1f] sm:pr-6">Ano</th>
              </tr>
            </thead>
            <tbody>
              {linhasPonte.map(([n, f, forte]) => {
                const t = n === "Caixa no início do mês" ? e.caixa_ini : forte ? cx[11] : MESES.reduce((s, _, i) => s + (f(i) ?? 0), 0);
                return (
                  <tr key={n} className={cn(forte && "font-semibold")}>
                    <td className="sticky left-0 z-10 border-t border-[#f0f0f2] bg-white py-2 pl-5 pr-3 sm:pl-6">{n}</td>
                    {MESES.map((_, i) => {
                      const v = f(i);
                      return <td key={i} className={cn("border-t border-[#f0f0f2] px-2 py-2 text-right", forte && v != null && v < 0 && "text-[#ff3b30]")}>{mil(v)}</td>;
                    })}
                    <td className="border-t border-[#f0f0f2] py-2 pl-2 pr-5 text-right font-semibold sm:pr-6">{mil(t)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

/* ---------- Metas por restaurante ---------- */
// metas do documento METAS A&B 2027 do BI (Wesley), na ordem dele
// sem estrutura e fixas, que saíram do quadro (Erich, 23/12)
const METAS_REST = ["fat", "cmv", "cmo", "prime", "margem", "extras", "dobras", "rescisoes", "quadro", "nps", "r_comida", "r_servico", "r_ambiente", "nutri", "acur", "ficha"];
// Eventos SP e Eventos Campos: só receita bruta, NPS, CMO, despesa com estrutura e margem líquida (Erich, 23/12)
const METAS_EV = ["fat", "nps", "cmo", "estrutura", "margem"];
const METAS_DOC: Record<string, string[]> = {
  campos: METAS_REST, amauri: METAS_REST, mamma: METAS_REST, bambam: METAS_REST, nami: METAS_REST,
  casa_amauri: METAS_EV, catering: METAS_EV,
};
const CASAS_METAS: [string, string][] = [["campos", "Mercearia Campos"], ["mamma", "Mamma Gorda"], ["bambam", "Bam Bam Café"], ["amauri", "Mercearia Amauri"], ["nami", "NAMI"], ["casa_amauri", "Eventos SP"], ["catering", "Eventos Campos"]];
const SUB_CASA: Record<string, string> = { casa_amauri: "Casa Amauri e Quintal do Amauri. Margem menor por causa do aluguel", catering: "Campos Hall e RPE Catering. A receita do Campos Hall conta só aqui, fora das casas" };

/* ---------- Metas com dono em aberto para os sócios ---------- */
const SOCIOS_DONOS: [string, string][] = [["", "Em aberto"], ["Luiz", "Luiz"], ["Felipe", "Felipe"], ["Bruno", "Bruno"], ["João", "João"]];
// metas novas que ainda não têm valor: aparecem na lista até alguém salvar a iniciativa
const METAS_ABERTAS: Row[] = [{ id: "delivery_sp", nome: "Receita com delivery em SP", ent: "amauri", tipo: "receita", valor_mes: 0, inicio: 1, fim: 12, status: "A definir", dono: "", obs: "Confirmar se o delivery já está dentro da receita da Mercearia Amauri, para não contar duas vezes" }];

function EscolherDono({ valor, onChange, disabled }: { valor: string; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {SOCIOS_DONOS.map(([v, l]) => (
        <button key={l} disabled={disabled} onClick={() => onChange(v)} className={cn("rounded-full px-3 py-1 text-[13px] transition", valor === v ? (v ? "bg-[#0071e3] text-white" : "bg-[#1d1d1f] text-white") : "bg-[#f5f5f7] text-[#6e6e73] hover:text-[#1d1d1f]")}>{l}</button>
      ))}
    </div>
  );
}

function DonoDaCasa({ casa, docs, sugerido }: { casa: string; docs: Docs; sugerido?: string }) {
  const { save, pending } = useSave();
  const p = docs.premissas.find((x) => x.id === casa);
  if (!p) return null;
  const set = (v: string) => { const d: Row = { ...p, dono: v }; delete d.id; save("premissas", casa, d); };
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><div className="text-[15px] font-semibold">Dono das metas de {CASAS_METAS.find(([k]) => k === casa)?.[1]}</div><div className="text-[13px] text-[#86868b]">{p.dono ? `${p.dono} responde pela receita e pelo lucro.` : sugerido ? `Pelos pesos, ${sugerido} responde pelo lucro. Escolha para fixar.` : "Em aberto: um dos sócios pode assumir."} Os pesos de cada pessoa ficam na tabela abaixo.</div></div>
        <EscolherDono valor={String(p.dono ?? "")} onChange={set} disabled={pending} />
      </div>
    </Card>
  );
}

/* ---------- Receita de novos negócios ---------- */
function NovosNegocios({ c, docs }: { c: Calc; docs: Docs }) {
  const { save, pending } = useSave();
  const base = [...docs.iniciativas, ...METAS_ABERTAS.filter((m) => !docs.iniciativas.some((x) => x.id === m.id))];
  const itens = base
    // a recuperação do processo é entrada única, não negócio novo
    .filter((x) => x.tipo === "receita" && !x.plano && x.id !== "processo_recuperacao")
    .map((x: Row) => {
      const ini = Math.max(1, Number(x.inicio) || 1), fim = Math.min(12, Number(x.fim) || 12);
      return { raw: x, id: String(x.id), nome: String(x.nome ?? ""), ent: String(x.ent ?? ""), status: String(x.status ?? ""), dono: String(x.dono ?? ""), ano: (Number(x.valor_mes) || 0) * Math.max(0, fim - ini + 1), ini, fim };
    })
    .sort((a, b) => b.ano - a.ano);
  const total = itens.reduce((a, x) => a + x.ano, 0);
  const contratado = itens.filter((x) => x.status === "Contratado").reduce((a, x) => a + x.ano, 0);
  void c;
  return (
    <Card flush title="Receita de novos negócios" sub="Receitas fora das casas: aluguéis, luvas, patrocínios e negócios novos. Cada linha é uma meta, com dono em aberto para os sócios assumirem. Valor e mês se editam em Ajustes.">
      <div className="grid grid-cols-2 gap-4 px-5 pb-4 sm:px-6">
        <div><div className="text-[13px] text-[#86868b]">Meta no ano</div><div className="text-[24px] font-semibold tabular-nums">{brl(total)}</div></div>
        <div><div className="text-[13px] text-[#86868b]">Já contratado</div><div className="text-[24px] font-semibold tabular-nums text-[#248a3d]">{brl(contratado)}</div></div>
      </div>
      <ul className="divide-y divide-[#f0f0f2] border-t border-[#f0f0f2]">
        {itens.map((x) => (
          <li key={x.id} className="grid grid-cols-[1fr_auto] items-center gap-3 px-5 py-3 sm:grid-cols-[1fr_150px_130px] sm:px-6">
            <div className="min-w-0"><div className="truncate text-[15px] font-medium">{x.nome}</div><div className="text-[12px] text-[#86868b]">{NOMES[x.ent] ?? x.ent} · {x.ini === x.fim ? MES_LONGO[x.ini - 1] : `${MES_LONGO[x.ini - 1]} a ${MES_LONGO[x.fim - 1]}`}</div></div>
            <div className="text-right text-[15px] font-semibold tabular-nums">{x.ano ? brl(x.ano) : <span className="font-normal text-[#c93400]">valor a definir</span>}</div>
            <div className="hidden text-[13px] sm:block"><span className={cn("rounded-full px-2 py-0.5", x.status === "Contratado" ? "bg-[#e3f5e8] text-[#248a3d]" : "bg-[#f5f5f7] text-[#6e6e73]")}>{x.status || "A definir"}</span></div>
            <div className="col-span-2 sm:col-span-4"><EscolherDono valor={x.dono} disabled={pending} onChange={(v) => { const d: Row = { ...x.raw, dono: v }; delete d.id; save("iniciativas", x.id, d); }} /></div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
const ORDEM_KPI = KPIS.map((k) => k.k).filter((k) => !REMOVIDAS.includes(k));

/* ---------- Links individuais da calibragem (cada pessoa abre o seu, sem login) ---------- */
const novoToken = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
function LinksCalibragem({ docs }: { docs: Docs }) {
  const { saveBatch, pending } = useSave();
  const lideres = useMemo(() => lideresFn(docs.premissas), [docs.premissas]);
  const origem = typeof window !== "undefined" ? window.location.origin : "";
  const doc = (id: string) => docs.premissas.find((p) => p.id === `lider_${id}`);
  const linha = (l: Lider) => { const d = doc(l.id); return { l, token: typeof d?.token === "string" ? d.token : "", proposta: typeof d?.proposta === "string" && d.proposta ? String(d.proposta_em ?? "recebida") : "" }; };
  const itens = lideres.map(linha);
  const gerar = (ls: Lider[]) => saveBatch(ls.map((l) => { const ex: Row = { ...(doc(l.id) ?? {}), tipo: "lider", token: novoToken() }; delete ex.id; return { colecao: "premissas", id: `lider_${l.id}`, data: ex }; }), []);
  const link = (t: string) => `${origem}/c/${t}`;
  const copiar = (t: string) => { void navigator.clipboard?.writeText(t); toast("Copiado"); };
  const semLink = itens.filter((x) => !x.token).map((x) => x.l);
  const recebidas = itens.filter((x) => x.proposta).length;
  return (
    <Card flush title="Links de calibragem" sub="Cada pessoa abre o próprio link, sem login, e vê só o desafio, as metas e as ações dela, sem bônus em reais e sem lucro da casa. Os pesos que ela enviar chegam como proposta no detalhe dela, em “Por líder”. Quem tiver o link consegue abrir: mande só para a pessoa. “Novo link” invalida o anterior.">
      <div className="flex flex-wrap items-center gap-3 px-5 pb-4 sm:px-6">
        {semLink.length ? <button className={btnCls} disabled={pending} onClick={() => gerar(semLink)}>Gerar {semLink.length === itens.length ? "os links" : `${semLink.length} links que faltam`}</button> : null}
        {itens.some((x) => x.token) ? <button className="text-[14px] font-medium text-[#0071e3] hover:underline" onClick={() => copiar(itens.filter((x) => x.token).map((x) => `${x.l.nome}: ${link(x.token)}`).join("\n"))}>Copiar todos os links</button> : null}
        <span className="text-[13px] text-[#86868b]">{recebidas} de {itens.length} propostas recebidas</span>
      </div>
      <ul className="divide-y divide-[#f0f0f2] border-t border-[#f0f0f2]">
        {itens.map((x) => (
          <li key={x.l.id} className="grid grid-cols-[1fr_auto] items-center gap-3 px-5 py-2.5 sm:grid-cols-[180px_1fr_auto] sm:px-6">
            <div className="min-w-0"><div className="truncate text-[15px] font-medium">{x.l.nome}</div><div className="truncate text-[12px] text-[#86868b]">{x.l.papel}</div></div>
            <div className="hidden min-w-0 truncate text-[13px] text-[#6e6e73] sm:block">{x.token ? link(x.token) : "sem link"}</div>
            <div className="flex items-center gap-3 text-[13px]">
              <span className={cn("rounded-full px-2 py-0.5", x.proposta ? "bg-[#e3f5e8] text-[#248a3d]" : "bg-[#f5f5f7] text-[#6e6e73]")}>{x.proposta ? `proposta ${x.proposta}` : "aguardando"}</span>
              {x.token ? <button className="text-[#0071e3] hover:underline" onClick={() => copiar(mensagemDe(x.l, link(x.token)))}>Copiar mensagem</button> : null}
              {x.token ? <button className="text-[#0071e3] hover:underline" onClick={() => copiar(link(x.token))}>Copiar link</button> : null}
              {x.token ? <button className="text-[#86868b] hover:underline" disabled={pending} onClick={() => gerar([x.l])}>Novo link</button> : null}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ---------- Ações desejáveis por pessoa (não pesam no bônus) ---------- */
function AcoesPorPessoa({ docs }: { docs: Docs }) {
  const { save, pending } = useSave();
  const lideres = useMemo(() => lideresFn(docs.premissas), [docs.premissas]);
  const [edit, setEdit] = useState<string | null>(null);
  const [txt, setTxt] = useState("");
  type P = { id: string; nome: string; papel: string; lider?: Lider; padrao?: string[] };
  const comoP = (l: Lider): P => ({ id: l.id, nome: l.nome, papel: l.papel, lider: l });
  const grupos: [string, P[]][] = [
    ["Erich e o grupo", ACOES_EXTRA.map((x) => ({ id: x.id, nome: x.nome, papel: x.papel, padrao: x.itens }))],
    ["Sócios", lideres.filter((l) => l.time === "socio").map(comoP)],
    ...(["campos", "mamma", "bambam", "amauri", "nami"].map((cs) => [NOMES[cs], lideres.filter((l) => l.time === "casa" && l.casas[0] === cs).map(comoP)] as [string, P[]])),
    ["Corporativo", lideres.filter((l) => l.time === "corp").map(comoP)],
  ];
  return (
    <>
      <p className="px-1 text-[14px] text-[#6e6e73]">Recomendações e ideias que cada pessoa deve buscar no ano. Não entram na nota nem no bônus, e aparecem no material individual. Cada ação diz a origem: as ideias do COMEX de 22/12 ou sugestões nossas por cargo. Os textos em cinza ainda não foram editados.</p>
      {grupos.map(([g, ls]) => (
        <Card key={g} title={g}>
          <div className="grid gap-4 sm:grid-cols-2">
            {ls.map((l) => {
              const a = acoesDe(l.lider ?? { id: l.id }, docs.premissas, l.padrao);
              return (
                <div key={l.id} className="rounded-[16px] bg-[#f5f5f7] p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <div><span className="text-[15px] font-semibold">{l.nome}</span> <span className="text-[13px] text-[#86868b]">{l.papel}</span></div>
                    {edit !== l.id ? <button className="text-[13px] text-[#0071e3] hover:underline" onClick={() => { setEdit(l.id); setTxt(a.itens.join("\n")); }}>Editar</button> : null}
                  </div>
                  {edit === l.id ? (
                    <div className="mt-2">
                      <textarea aria-label={`Ações de ${l.nome}`} rows={6} value={txt} onChange={(e) => setTxt(e.target.value)} className="w-full rounded-[10px] bg-white p-2 text-[14px] outline-none ring-[#0071e3] focus:ring-2" />
                      <div className="mt-1 flex items-center gap-3 text-[13px]">
                        <span className="text-[#86868b]">Uma ação por linha.</span>
                        <button className={btnCls} disabled={pending} onClick={() => { const ex: Row = { ...(docs.premissas.find((p) => p.id === a.doc) ?? {}), tipo: l.lider ? "lider" : "acoes", acoes: txt }; delete ex.id; save("premissas", a.doc, ex, () => setEdit(null)); }}>Salvar</button>
                        <button className="text-[#0071e3]" onClick={() => setEdit(null)}>Cancelar</button>
                      </div>
                    </div>
                  ) : (
                    <ul className={cn("mt-2 list-disc space-y-1 pl-5 text-[14px]", !a.salvo && "text-[#6e6e73]")}>{a.itens.map((t) => <li key={t}>{t}</li>)}</ul>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      ))}
    </>
  );
}

function MatrizCasa({ c, docs, casa, setCasa }: { c: Calc; docs: Docs; casa: string; setCasa: (v: string) => void }) {
  const lideres = useMemo(() => lideresFn(docs.premissas), [docs.premissas]);
  const kpiReal = useMemo(() => docs.real_mes.filter((r) => r.tipo === "kpi"), [docs.real_mes]);
  const [comCorp, setComCorp] = useState(false);
  const [editar, setEditar] = useState(false);
  const { save, pending } = useSave();
  const donoEv = String(docs.premissas.find((x) => x.id === casa)?.dono ?? "");
  const daCasa = lideres.filter((l) => l.time === "casa" && l.casas.includes(casa));
  const socios = lideres.filter((l) => l.time === "socio" && l.casas.includes(casa));
  const corp = comCorp ? lideres.filter((l) => l.time === "corp") : [];
  const cols = [...daCasa, ...socios, ...corp];
  const doDoc = METAS_DOC[casa] ?? [];
  // metas de eventos só aparecem nas unidades de eventos; a receita do Campos Hall não entra nas casas
  const cabe = (k: string) => EH_EVENTO(casa) || KPI[k].escopo !== "ch";
  const kpis = [...doDoc, ...ORDEM_KPI.filter((k) => !doDoc.includes(k) && cabe(k) && !REMOVIDAS.includes(k) && cols.some((l) => l.kpis.some(([x]) => x === k)))];
  const peso = (l: Lider, k: string) => { const t = l.kpis.find(([x]) => x === k); return !t || !cabe(k) || (t[2] && !t[2].includes(casa)) ? 0 : t[1]; };
  const somaL = (l: Lider) => l.kpis.reduce((a, t) => a + t[1], 0);
  // grava a lista inteira de pesos da pessoa (0 tira a meta dela)
  const mudarPeso = (l: Lider, k: string, txt: string) => {
    const n = txt.trim() === "" ? 0 : toNum(txt);
    if (n == null || n < 0 || n === peso(l, k)) return;
    let ks: KpiPeso[] = l.kpis.map((t) => [...t] as KpiPeso);
    const i = ks.findIndex(([x]) => x === k);
    const t = i >= 0 ? ks[i] : null;
    if (t && t[2] && !t[2].includes(casa)) {
      // meta com casas definidas: liga ou desliga esta casa, mantendo o peso
      ks[i] = n > 0 ? [k, n, [...t[2], casa]] : t;
    } else if (n === 0) ks = ks.filter(([x]) => x !== k);
    else if (t) ks[i] = t[2] ? [k, n, t[2]] : [k, n];
    else ks.push([k, n]);
    const ex: Row = { ...(docs.premissas.find((x) => x.id === `lider_${l.id}`) ?? {}), tipo: "lider", kpis: kpisParaTexto(ks) };
    for (const key of Object.keys(ex)) if (key.startsWith("peso_")) delete ex[key];
    delete ex.id;
    save("premissas", `lider_${l.id}`, ex);
  };
  const corpDono = (k: string) => lideres.filter((l) => l.time === "corp" && peso(l, k) > 0).sort((a, b) => peso(b, k) - peso(a, k)).map((l) => l.nome)[0];
  const vals = Object.fromEntries(kpis.map((k) => [k, kpiValor(k, k === "lucro_regiao" ? CAMPOS_REGIAO : [casa], c.views, metasBi, kpiReal)]));
  const cor = (p: number) => (p === 0 ? "" : p >= 30 ? "bg-[#0071e3] text-white" : p >= 15 ? "bg-[#7ab8f5] text-white" : "bg-[#dcebfc] text-[#0b4f9c]");
  const grupoNome = (l: Lider) => (l.time === "socio" ? "Sócio" : l.time === "corp" ? "Corporativo" : l.papel);
  const opcoes: [string, string][] = [...CASAS_METAS, ["novos", "Novos negócios"]];
  if (casa === "novos") return (<><div className="flex flex-wrap items-center gap-3"><Segmented value={casa} onChange={setCasa} options={opcoes} /></div><NovosNegocios c={c} docs={docs} /></>);
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Segmented value={casa} onChange={setCasa} options={opcoes} />
      </div>
      <DonoDaCasa casa={casa} docs={docs} sugerido={socios.filter((l) => peso(l, "lucro") > 0).sort((a, b) => peso(b, "lucro") - peso(a, "lucro"))[0]?.nome} />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <label className="inline-flex items-center gap-2 text-[14px] text-[#6e6e73]"><input type="checkbox" checked={comCorp} onChange={(e) => setComCorp(e.target.checked)} className="size-4 accent-[#0071e3]" /> Mostrar o corporativo</label>
        <label className="inline-flex items-center gap-2 text-[14px] text-[#6e6e73]"><input type="checkbox" checked={editar} onChange={(e) => setEditar(e.target.checked)} className="size-4 accent-[#0071e3]" /> Editar pesos</label>
        {editar ? <span className="text-[13px] text-[#86868b]">Digite o peso e saia da célula para salvar. Peso numa célula vazia põe a pessoa na meta; 0 tira. {pending ? "Salvando…" : ""}</span> : null}
      </div>
      <Card flush title={`Quem responde por cada meta · ${CASAS_METAS.find(([k]) => k === casa)?.[1] ?? NOMES[casa]}`} sub={`${SUB_CASA[casa] ? SUB_CASA[casa] + ". " : ""}Cada coluna é uma pessoa e soma 100. Quanto mais forte o azul, maior o peso daquela meta na nota dela. Na direita, o dono principal de cada meta.`}>
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-0 text-[13px] tabular-nums" style={{ minWidth: 520 + cols.length * 76 }}>
            <thead>
              <tr>
                <th className="sticky left-0 z-10 w-[220px] bg-white pb-2 pl-5 pr-3 text-left align-bottom text-[13px] font-medium text-[#86868b] sm:pl-6">Meta</th>
                <th className="w-[84px] px-2 pb-2 text-right align-bottom font-medium text-[#86868b]">Piso</th>
                <th className="w-[84px] px-2 pb-2 text-right align-bottom font-medium text-[#86868b]">Meta</th>
                {cols.map((l) => (
                  <th key={l.id} className="w-[76px] px-1 pb-2 text-center align-bottom">
                    <div className="text-[14px] font-semibold text-[#1d1d1f]">{l.nome}</div>
                    <div className="text-[11px] font-normal leading-tight text-[#86868b]">{grupoNome(l)}</div>
                    {editar ? <div className={cn("text-[11px] font-medium", Math.abs(somaL(l) - 100) > 0.5 ? "text-[#c93400]" : "text-[#248a3d]")}>soma {nf(0).format(somaL(l))}</div> : null}
                  </th>
                ))}
                <th className="min-w-[140px] pb-2 pl-3 pr-5 text-left align-bottom font-medium text-[#86868b] sm:pr-6">Dono principal</th>
              </tr>
            </thead>
            <tbody>
              {kpis.map((k) => {
                const v = vals[k];
                const max = Math.max(...cols.map((l) => peso(l, k)));
                const donos = cols.filter((l) => peso(l, k) === max && max > 0).map((l) => l.nome);
                if (!donos.length) donos.push(corpDono(k) ? `${corpDono(k)} (corporativo)` : "sem dono");
                return (
                  <tr key={k}>
                    <td className="sticky left-0 z-10 border-t border-[#f0f0f2] bg-white py-2 pl-5 pr-3 sm:pl-6">
                      <div className="text-[14px] text-[#1d1d1f]">{KPI[k].nome}</div>
                      <div className="text-[11px] text-[#86868b]">{KPI[k].fonte === "auto" ? "automático, do DRE" : "lançado todo mês"}{doDoc.length && !doDoc.includes(k) ? " · fora do documento do BI" : ""}</div>
                    </td>
                    <td className="border-t border-[#f0f0f2] px-2 py-2 text-right text-[#86868b]">{fmtKpi(k, v.piso)}</td>
                    <td className="border-t border-[#f0f0f2] px-2 py-2 text-right font-medium">{v.meta == null ? <span className="font-normal text-[#c93400]">a definir</span> : fmtKpi(k, v.meta)}</td>
                    {cols.map((l) => {
                      const p = peso(l, k);
                      return (
                        <td key={l.id} className="border-t border-[#f0f0f2] p-1 text-center">
                          {editar ? (
                            <input key={`${l.id}-${k}-${p}`} aria-label={`Peso de ${l.nome} em ${KPI[k].nome}`} inputMode="decimal" defaultValue={p ? String(p) : ""} disabled={pending} onBlur={(e) => mudarPeso(l, k, e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} className={cn("h-8 w-12 rounded-[8px] text-center text-[13px] font-semibold outline-none ring-[#0071e3] focus:ring-2", p ? cor(p) : "bg-[#f5f5f7]")} />
                          ) : p ? <span className={cn("inline-flex h-8 w-12 items-center justify-center rounded-[8px] text-[13px] font-semibold", cor(p))}>{p}</span> : <span className="text-[#d2d2d7]">·</span>}
                        </td>
                      );
                    })}
                    <td className={cn("border-t border-[#f0f0f2] py-2 pl-3 pr-5 text-[14px] font-medium sm:pr-6", SUB_CASA[casa] && !donoEv && !cols.some((l) => peso(l, k) > 0) && "text-[#c93400]")}>{SUB_CASA[casa] && !cols.some((l) => peso(l, k) > 0) ? donoEv || "em aberto" : donos.join(", ")}</td>
                  </tr>
                );
              })}
              <tr>
                <td className="sticky left-0 z-10 border-t-2 border-[#d2d2d7] bg-white py-2 pl-5 pr-3 text-[13px] text-[#6e6e73] sm:pl-6">Parte do bônus da casa ({pct(POOL, 0)} do excedente)</td>
                <td colSpan={2} className="border-t-2 border-[#d2d2d7]" />
                {cols.map((l) => (
                  <td key={l.id} className="border-t-2 border-[#d2d2d7] py-2 text-center text-[13px] font-semibold">{pct(fatiaNaCasa(l, casa, lideres), 1)}</td>
                ))}
                <td className="border-t-2 border-[#d2d2d7]" />
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
      <p className="px-1 text-[13px] text-[#86868b]">Piso é o orçado (vale 0 ponto) e meta é o alvo (vale 100). Todas as metas do documento METAS A&B 2027 do BI aparecem aqui; as financeiras usam os valores definidos por Erich, as demais os do documento. Para mudar um peso, marque “Editar pesos”; a soma de cada pessoa aparece no topo da coluna e o simulador e o material individual acompanham.</p>
    </>
  );
}

/* ---------- Simulador de bônus ---------- */
function Simulador({ c, docs, casa, setCasa }: { c: Calc; docs: Docs; casa: string; setCasa: (v: string) => void }) {
  const lideres = useMemo(() => lideresFn(docs.premissas), [docs.premissas]);
  const [caminho, setCaminho] = useState(1);
  const [pts, setPts] = useState<Record<string, number>>({});
  const cfg = useMemo(() => travaCfgDe(docs.premissas), [docs.premissas]);
  const { save, pending } = useSave();
  const r = useMemo(() => simularFn(casa, caminho, pts, lideres, c.views, cfg), [casa, caminho, pts, lideres, c.views, cfg]);
  const reg = regiaoDe(casa);
  const mudarTrava = (k: "lucro" | "caixa", v: boolean) => { const ex: Row = { ...(docs.premissas.find((p) => p.id === "bonus_trava") ?? {}), tipo: "config", ...cfg, [k]: v }; delete ex.id; save("premissas", "bonus_trava", ex); };
  const casaL = r.linhas.filter((x) => x.lider.time === "casa");
  const kpisCasa = ORDEM_KPI.filter((k) => k !== "lucro" && casaL.some((x) => x.lider.kpis.some(([y]) => y === k)));
  const kpisOutros = ORDEM_KPI.filter((k) => k !== "lucro" && !kpisCasa.includes(k) && r.linhas.some((x) => x.lider.kpis.some(([y]) => y === k)));
  const totCasa = casaL.reduce((a, x) => a + x.bonus, 0);
  const totTodos = r.linhas.reduce((a, x) => a + x.bonus, 0);
  const presets: [string, number, number][] = [["No orçado", 0, 60], ["Meio caminho", 0.5, 80], ["Na meta", 1, 100], ["Acima da meta", 1.5, 110]];
  const aplicar = (cm: number, p: number) => { setCaminho(cm); setPts(Object.fromEntries([...kpisCasa, ...kpisOutros].map((k) => [k, KPI[k].unid === "rs" ? p : Math.min(100, p)]))); };
  const Slider = ({ k }: { k: string }) => {
    const max = KPI[k].unid === "rs" ? 120 : 100;
    const v = pts[k] ?? 100;
    return (
      <label className="block">
        <div className="flex items-baseline justify-between gap-2 text-[14px]">
          <span className="truncate">{KPI[k].nome}</span>
          <span className={cn("font-semibold tabular-nums", v >= 100 ? "text-[#248a3d]" : v >= 50 ? "text-[#c93400]" : "text-[#ff3b30]")}>{v}</span>
        </div>
        <input type="range" min={0} max={max} step={5} value={v} onChange={(e) => setPts((o) => ({ ...o, [k]: Number(e.target.value) }))} className="mt-1 w-full accent-[#0071e3]" />
      </label>
    );
  };
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Segmented value={casa} onChange={setCasa} options={CASAS_METAS} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="space-y-4">
          {r.trava ? (
            <div role="status" className={cn("rounded-[16px] p-4 text-[14px]", r.trava.ok ? "bg-[#f5f5f7] text-[#1d1d1f]" : "bg-[#fff2e5] text-[#a64500]")}>
              <div className="font-semibold">{r.trava.ok ? `Trava de ${REGIOES[reg].nome}: liberada` : `Bônus travado: ${r.trava.motivo}.`}</div>
              <div className="mt-1 text-[13px] opacity-80">Lucro da região {brl(r.trava.lucro)} contra orçado {brl(r.trava.orcado)}. Caixa da região em dezembro, depois do bônus, {brl(r.trava.caixaFim)} (mínimo {brl(r.trava.minimo)}). As outras operações da região ficam no ano projetado.</div>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
                <label className="inline-flex items-center gap-2"><input type="checkbox" disabled={pending} checked={cfg.lucro} onChange={(e) => mudarTrava("lucro", e.target.checked)} className="size-4 accent-[#0071e3]" /> Região acima do orçado</label>
                <label className="inline-flex items-center gap-2"><input type="checkbox" disabled={pending} checked={cfg.caixa} onChange={(e) => mudarTrava("caixa", e.target.checked)} className="size-4 accent-[#0071e3]" /> Caixa acima do mínimo depois do bônus (sugestão)</label>
              </div>
            </div>
          ) : null}
          <Card title="1. Onde o lucro fecha">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[32px] font-semibold tracking-[-0.02em] tabular-nums">{brl(r.lucro)}</span>
              <span className="text-[14px] text-[#86868b]">{caminho === 0 ? "no orçado" : caminho === 1 ? "na meta" : `${nf(0).format(caminho * 100)}% do caminho até a meta`}</span>
            </div>
            <input type="range" min={-0.5} max={2} step={0.05} value={caminho} onChange={(e) => setCaminho(Number(e.target.value))} className="mt-3 w-full accent-[#0071e3]" aria-label="Lucro da casa" />
            <div className="mt-1 flex justify-between text-[12px] text-[#86868b]"><span>abaixo</span><span>orçado {brl(r.orcado)}</span><span>meta {brl(r.meta)}</span><span>acima</span></div>
            <div className="mt-4 flex flex-wrap gap-2">
              {presets.map(([n, cm, p]) => <button key={n} onClick={() => aplicar(cm, p)} className="rounded-full bg-[#f5f5f7] px-3.5 py-1.5 text-[14px] hover:bg-[#e8e8ed]">{n}</button>)}
            </div>
          </Card>
          <Card title="2. Quanto cada meta atingiu" sub="Pontos: 0 no piso, 100 na meta. Vendas podem ir a 120.">
            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {kpisCasa.map((k) => <Slider key={k} k={k} />)}
            </div>
            {kpisOutros.length ? (
              <details className="mt-4">
                <summary className="cursor-pointer text-[14px] text-[#0071e3]">Metas do corporativo e dos sócios</summary>
                <div className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">{kpisOutros.map((k) => <Slider key={k} k={k} />)}</div>
              </details>
            ) : null}
          </Card>
        </div>
        <Card title="3. O bônus de cada um">
          <div className="grid grid-cols-2 gap-4 rounded-[16px] bg-[#f5f5f7] p-4">
            <div><div className="text-[13px] text-[#86868b]">Excedente da casa</div><div className="text-[22px] font-semibold tabular-nums">{brl(r.excedente)}</div></div>
            <div><div className="text-[13px] text-[#86868b]">Bônus dos líderes da casa</div><div className="text-[22px] font-semibold tabular-nums text-[#248a3d]">{brl(totCasa)}</div></div>
          </div>
          {r.excedente <= 0 ? <p className="mt-4 rounded-[12px] bg-[#fff1f0] p-3 text-[14px] text-[#d70015]">Lucro no orçado ou abaixo: ninguém recebe bônus, por melhor que seja a nota.</p> : null}
          {(["casa", "socio", "corp"] as const).map((t) => {
            const ls = r.linhas.filter((x) => x.lider.time === t);
            if (!ls.length) return null;
            return (
              <div key={t} className="mt-5">
                <div className="mb-1 text-[13px] font-medium text-[#86868b]">{t === "casa" ? "Líderes da casa" : t === "socio" ? "Sócios (parte que vem desta casa)" : "Corporativo (parte que vem desta casa)"}</div>
                <ul className="divide-y divide-[#f0f0f2]">
                  {ls.map((x) => (
                    <li key={x.lider.id} className="grid grid-cols-[1fr_110px_90px] items-center gap-3 py-2">
                      <div className="min-w-0"><div className="truncate text-[15px] font-medium">{x.lider.nome}</div><div className="truncate text-[12px] text-[#86868b]">{x.lider.papel} · {pct(fatiaNaCasa(x.lider, casa, lideres), 1)} do pool</div></div>
                      <div className="flex items-center gap-2"><Barra v={x.nota} /><span className="w-8 text-right text-[13px] font-semibold tabular-nums">{nf(0).format(x.nota)}</span></div>
                      <div className="text-right text-[15px] font-semibold tabular-nums">{brl(x.bonus)}</div>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
          <p className="mt-4 text-[13px] text-[#86868b]">Total deste cenário, com sócios e corporativo: {brl(totTodos)}. Bônus = {pct(POOL, 0)} do excedente × parte da pessoa × nota. Metade do bônus dos sócios fica diferida.{r.linhas.some((x) => x.teto != null) ? ` Teto de ${TETO_SALARIOS} salários aplicado.` : " O teto de 3 salários entra quando o salário estiver cadastrado."}</p>
        </Card>
      </div>
    </>
  );
}

/* ---------- Metas e bônus ---------- */
const fmtKpi = (k: string, v: number | null) => {
  const d = KPI[k];
  if (v == null || !d) return "—";
  return d.unid === "rs" ? brl(v) : d.unid === "pct" ? pct(v, 1) : nf(0).format(v);
};
const CURTO: Record<string, string> = { lucro_regiao: "Lucro do grupo", garcom_venda: "Venda por garçom", garcom_nps: "NPS por garçom", ch_margem: "Margem dos eventos", rescisoes: "Rescisões", quadro: "Quadro", nutri: "Nutricionista",  ch_receita: "Receita de eventos", r_servico: "Serviço", r_comida: "Comida", r_ambiente: "Ambiente", prime: "Prime cost", desp: "Estrutura e fixas", fat: "Faturamento", lucro: "Lucro", acur: "Estoque", nps: "NPS" };
const CASAS_KPI: [string, string][] = [["campos", "Mercearia Campos"], ["amauri", "Mercearia Amauri"], ["mamma", "Mamma Gorda"], ["nami", "NAMI"], ["bambam", "Bam Bam Café"], ["campos_hall", "Eventos Campos"], ["eventos_sp", "Eventos SP"], ["acess_sp", "Receitas acessórias SP"], ["acess_campos", "Receitas acessórias Campos"], ["acess_buzios", "Receitas acessórias Búzios"]];
const KPIS_DA: Record<string, string[]> = { campos_hall: ["nps"], eventos_sp: ["nps"], acess_sp: ["acess"], acess_campos: ["acess"], acess_buzios: ["acess"] };
const KPIS_CASA = ["r_comida", "r_servico", "r_ambiente", "nps", "nutri", "acur", "ficha", "quadro", "extras", "dobras", "rescisoes"];
const TIME_NOME = { casa: "Casas", corp: "Corporativo", socio: "Sócios" } as const;

function Barra({ v }: { v: number | null }) {
  const x = v == null ? 0 : Math.min(120, Math.max(0, v));
  return (
    <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[#e8e8ed]">
      <div className={cn("absolute inset-y-0 left-0 rounded-full", v == null ? "" : x >= 100 ? "bg-[#34c759]" : x >= 50 ? "bg-[#ff9f0a]" : "bg-[#ff3b30]")} style={{ width: `${(x / 120) * 100}%` }} />
      <div className="absolute inset-y-0 w-px bg-white" style={{ left: `${(100 / 120) * 100}%` }} />
    </div>
  );
}

function Metas({ c, docs }: { c: Calc; docs: Docs }) {
  const { pending, save } = useSave();
  const [time, setTime] = useState<"casa" | "corp" | "socio">("casa");
  const [vista, setVista] = useState<"casas" | "sim" | "lideres" | "acoes" | "links">("casas");
  const [casaSel, setCasaSel] = useState("campos");
  const [aberto, setAberto] = useState<string | null>(null);
  const [apresentar, setApresentar] = useState(false);
  const kpiReal = useMemo(() => docs.real_mes.filter((r) => r.tipo === "kpi"), [docs.real_mes]);
  const notas = useMemo(() => notasFn(lideresFn(docs.premissas), c.views, metasBi, kpiReal, travaCfgDe(docs.premissas)), [docs.premissas, c.views, kpiReal]);
  const opcAtual = docs.premissas.find((p) => p.id === "socios_campos")?.opcao ?? "C";
  const simOpc = useMemo(
    () =>
      OPCOES_CAMPOS.map((o) => {
        const pr = [...docs.premissas.filter((p) => p.id !== "socios_campos"), { id: "socios_campos", opcao: o.k }];
        const n = notasFn(lideresFn(pr).filter((l) => l.id === "felipe" || l.id === "bruno"), c.views, metasBi, kpiReal);
        return { o, felipe: n.find((x) => x.lider.id === "felipe")!, bruno: n.find((x) => x.lider.id === "bruno")! };
      }),
    [docs.premissas, c.views, kpiReal],
  );
  const totFc = notas.reduce((a, n) => a + n.bonus.fc, 0), totMeta = notas.reduce((a, n) => a + n.bonus.meta, 0);
  const lista = notas.filter((n) => n.lider.time === time);
  const grupos = time === "casa" ? ["campos", "mamma", "bambam", "amauri", "nami"].map((cs) => [NOMES[cs], lista.filter((n) => n.lider.casas[0] === cs)] as const) : [[TIME_NOME[time], lista] as const];

  // lançamento de indicadores
  const [casa, setCasa] = useState("campos");
  const [mes, setMes] = useState(Math.max(1, Math.min(12, c.ultimo || 1)));
  const campos = KPIS_DA[casa] ?? KPIS_CASA;
  const atual = kpiReal.find((r) => r.casa === casa && Number(r.mes) === mes) ?? {};
  const [vals, setVals] = useState<Record<string, string>>({});
  const [key, setKey] = useState("");
  const kk = `${casa}_${mes}_${JSON.stringify(atual)}`;
  if (key !== kk) { setKey(kk); setVals(Object.fromEntries(campos.map((f) => [f, atual[f] == null ? "" : show(KPI[f].unid === "pct" ? Number(atual[f]) * 100 : Number(atual[f]))]))); }

  return (
    <>
      <section className="rounded-[24px] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-8">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <h2 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] sm:text-[32px]">
              {totFc > 0 ? `${brl(totFc)} de bônus no ano projetado.` : "Com o ano no orçado, ninguém recebe bônus."}
            </h2>
            <p className="mt-2 text-[16px] text-[#6e6e73]">Se todas as casas baterem a meta, o bônus do ano é {brl(totMeta)}, para {notas.length} líderes e sócios. Bônus só sai do lucro que passa do orçado.</p>
            <button className={cn(btnCls, "mt-5")} onClick={() => setApresentar(true)}>Apresentar para o time</button>
          </div>
          <ol className="space-y-3 text-[15px]">
            {[
              ["O lucro paga o bônus", `Cada operação separa ${pct(POOL, 0)} do lucro acima do orçado, e esse é o bônus total dela. Ele é dividido pelo peso de cada pessoa: sócio ${PARTE_PADRAO.socio}, gerente ${PARTE_PADRAO.gerente}, demais líderes ${PARTE_PADRAO.demais} e corporativo ${nf(1).format(PARTE_PADRAO.corp)}. Só paga se a região (Campos, São Paulo ou Búzios) fechar acima do orçado e com caixa.`],
              ["A nota decide quanto cada um leva", "Cada líder tem de 4 a 7 metas com pesos. No orçado a meta vale 0, na meta vale 100, e acima dela, até 120 em vendas e lucro."],
              ["Tem teto e tem prazo", `Até ${TETO_SALARIOS} salários por pessoa. Adiantamento em agosto e acerto em dezembro. Sócios recebem metade em dezembro e metade depois do balanço.`],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#0071e3] text-[13px] font-semibold text-white">{i + 1}</span>
                <span><span className="font-semibold">{t}.</span> <span className="text-[#6e6e73]">{d}</span></span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="flex justify-center">
        <Segmented value={vista} onChange={setVista} options={[["casas", "Por restaurante"], ["sim", "Simulador de bônus"], ["lideres", "Por líder"], ["acoes", "Ações por pessoa"], ["links", "Links de calibragem"]]} />
      </div>
      {vista === "casas" ? <MatrizCasa c={c} docs={docs} casa={casaSel} setCasa={setCasaSel} /> : null}
      {vista === "acoes" ? <AcoesPorPessoa docs={docs} /> : null}
      {vista === "links" ? <LinksCalibragem docs={docs} /> : null}
      {vista === "sim" ? <Simulador c={c} docs={docs} casa={casaSel === "novos" ? "campos" : casaSel} setCasa={setCasaSel} /> : null}
      {vista === "lideres" ? (
      <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented value={time} onChange={(v) => { setTime(v); setAberto(null); }} options={[["casa", "Casas"], ["corp", "Corporativo"], ["socio", "Sócios"]]} />
        <span className="text-[13px] text-[#86868b]">Nota e bônus pelo ano projetado. Toque num nome para ver as metas.</span>
      </div>

      {grupos.map(([titulo, ns]) => (
        <Card key={titulo} title={titulo}>
          <ul className="-mx-2 divide-y divide-[#f0f0f2]">
            {ns.map((n) => (
              <li key={n.lider.id}>
                <button className="grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 rounded-[12px] px-2 py-3 text-left hover:bg-[#f5f5f7] sm:grid-cols-[180px_1fr_110px_110px]" onClick={() => setAberto(aberto === n.lider.id ? null : n.lider.id)}>
                  <div className="min-w-0">
                    <div className="truncate text-[16px] font-medium">{n.lider.nome}</div>
                    <div className="truncate text-[13px] text-[#86868b]">{n.lider.papel}{n.lider.time === "casa" && n.lider.casas.length > 1 ? ` · ${n.lider.casas.map((x) => NOMES[x]).join(", ")}` : ""}</div>
                  </div>
                  <div className="order-3 col-span-2 flex items-center gap-3 sm:order-none sm:col-span-1">
                    <Barra v={n.nota} />
                    <span className="w-12 shrink-0 text-right text-[15px] font-semibold tabular-nums">{n.nota == null ? "—" : nf(0).format(n.nota)}</span>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-[15px] font-medium">{brl(n.bonus.fc)}</div>
                    <div className="text-[12px] text-[#86868b]">projetado</div>
                  </div>
                  <div className="hidden text-right tabular-nums sm:block">
                    <div className="text-[15px] text-[#248a3d]">{brl(n.bonus.meta)}</div>
                    <div className="text-[12px] text-[#86868b]">na meta</div>
                  </div>
                </button>
                {aberto === n.lider.id ? <DetalheLider n={n} docs={docs} pending={pending} save={save} /> : null}
              </li>
            ))}
          </ul>
        </Card>
      ))}

      {time === "socio" ? (
        <Card title="Felipe e Bruno: como dividir Campos" sub="Bônus de cada um se Campos bater a meta, em cada formato">
          <div className="grid gap-3 lg:grid-cols-3">
            {simOpc.map(({ o, felipe, bruno }) => (
              <div key={o.k} className={cn("flex flex-col rounded-[16px] p-4", opcAtual === o.k ? "bg-[#e8f1fd] ring-2 ring-[#0071e3]" : "bg-[#f5f5f7]")}>
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[16px] font-semibold">{o.nome}</div>
                  {o.k === "C" ? <span className="rounded-full bg-[#0071e3] px-2 py-0.5 text-[11px] font-medium text-white">recomendo</span> : null}
                </div>
                <p className="mt-1 flex-1 text-[14px] text-[#6e6e73]">{o.resumo}</p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-[13px] tabular-nums">
                  <div><div className="text-[#86868b]">Felipe</div><div className="text-[15px] font-semibold">{brl(felipe.bonus.meta)}</div><div className="text-[#86868b]">{felipe.lider.kpis.map(([k, p]) => `${CURTO[k] ?? KPI[k].nome} ${p}`).join(" · ")}</div></div>
                  <div><div className="text-[#86868b]">Bruno</div><div className="text-[15px] font-semibold">{brl(bruno.bonus.meta)}</div><div className="text-[#86868b]">{bruno.lider.kpis.map(([k, p]) => `${CURTO[k] ?? KPI[k].nome} ${p}`).join(" · ")}</div></div>
                </div>
                {opcAtual === o.k ? (
                  <div className="mt-3 text-[13px] font-medium text-[#0071e3]">Em uso</div>
                ) : (
                  <button className="mt-3 self-start text-[14px] text-[#0071e3] hover:underline" disabled={pending} onClick={() => save("premissas", "socios_campos", { tipo: "config", opcao: o.k })}>Usar este formato</button>
                )}
              </div>
            ))}
          </div>
          <p className="mt-3 text-[13px] text-[#86868b]">Recomendo o formato com pesos: os dois sentem o lucro de Campos inteiro, então ninguém empurra problema para o outro, e o peso em vendas aproveita o que o Felipe faz melhor.</p>
        </Card>
      ) : null}

      </>
      ) : null}

      <Card title="Lançar indicadores do mês" sub="Risposta, NPS, nutricionista, estoque, ficha técnica, pessoas e eventos. Financeiro vem sozinho do DRE.">
        <div className="mb-4 flex flex-wrap gap-3">
          <Seletor value={casa} onChange={setCasa} opcoes={CASAS_KPI.map(([v]) => v)} />
          <div className="relative inline-block">
            <select value={mes} onChange={(ev) => setMes(Number(ev.target.value))} className="appearance-none rounded-full bg-white py-2 pl-4 pr-9 text-[15px] font-medium shadow-[0_1px_3px_rgba(0,0,0,0.1)] outline-none ring-[#0071e3] focus:ring-2">
              {MES_LONGO.map((m, i) => <option key={m} value={i + 1}>{m}{kpiReal.some((r) => r.casa === casa && Number(r.mes) === i + 1) ? " ✓" : ""}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#86868b]" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {campos.map((f) => {
            const d = KPI[f];
            const metaBi = f === "ch_receita" ? (metasBi.casas as any)[casa]?.ch_receita?.m?.[mes - 1] : (metasBi.casas as any)[casa]?.[f]?.m?.[mes - 1];
            return (
              <Field key={f} label={`${d.nome}${d.unid === "pct" ? " (%)" : d.unid === "rs" ? " (R$)" : ""}`}>
                <input inputMode="decimal" className={inputCls} value={vals[f] ?? ""} onChange={(ev) => setVals((v) => ({ ...v, [f]: ev.target.value }))} placeholder={metaBi != null ? `meta ${d.unid === "pct" ? nf(1).format(metaBi * 100) : nf(0).format(metaBi)}` : d.ajuda ?? ""} />
              </Field>
            );
          })}
        </div>
        <button
          className={cn(btnCls, "mt-4")}
          disabled={pending}
          onClick={() => {
            const d: Row = { tipo: "kpi", casa, mes };
            for (const f of campos) { const n = toNum(vals[f] ?? ""); if (n != null) d[f] = KPI[f].unid === "pct" ? n / 100 : n; }
            save("real_mes", `kpi_${casa}_${String(mes).padStart(2, "0")}`, d);
          }}
        >
          Salvar {MES_LONGO[mes - 1]}
        </button>
      </Card>
      {apresentar ? <Apresentacao notas={notas} views={c.views} onClose={() => setApresentar(false)} /> : null}
      <p className="px-1 text-[13px] text-[#86868b]">Metas não financeiras: mapa do BI de 18/12. Metas financeiras: as do painel, com o orçado como piso e a meta como alvo. Meta sem realizado lançado fica fora da nota até ser lançada.</p>
    </>
  );
}

function DetalheLider({ n, docs, pending, save }: { n: Nota; docs: Docs; pending: boolean; save: (c: string, id: string, d: Row, ok?: () => void) => void }) {
  const [edit, setEdit] = useState(false);
  const [material, setMaterial] = useState(false);
  const [conversa, setConversa] = useState(false);
  const prop = docs.premissas.find((p) => p.id === `lider_${n.lider.id}`);
  const proposta = typeof prop?.proposta === "string" && prop.proposta ? textoParaKpis(prop.proposta) : null;
  const decidirProposta = (aceitar: boolean) => {
    const ex: Row = { ...(prop ?? {}), tipo: "lider" };
    if (aceitar && proposta) { ex.kpis = prop!.proposta; for (const key of Object.keys(ex)) if (key.startsWith("peso_")) delete ex[key]; }
    delete ex.proposta; delete ex.proposta_obs; delete ex.proposta_em; delete ex.id;
    save("premissas", `lider_${n.lider.id}`, ex);
  };
  const [v, setV] = useState<Record<string, string>>({});
  const abrirEdicao = () => {
    setV({ parte: show(parteDe(n.lider)), salario: n.lider.salario ? show(n.lider.salario) : "", ...Object.fromEntries(n.linhas.map((x) => [x.k, show(x.peso)])) });
    setEdit(true);
  };
  const somaPesos = n.linhas.reduce((a, x) => a + (toNum(v[x.k] ?? "") ?? 0), 0);
  return (
    <div className="mx-2 mb-3 rounded-[16px] bg-[#f5f5f7] p-4">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-[13px] tabular-nums">
          <thead>
            <tr className="text-[#86868b]">
              <th className="py-1.5 text-left font-medium">Meta</th>
              <th className="px-2 py-1.5 text-right font-medium">Peso</th>
              <th className="px-2 py-1.5 text-right font-medium">Piso (0)</th>
              <th className="px-2 py-1.5 text-right font-medium">Meta (100)</th>
              <th className="px-2 py-1.5 text-right font-medium">Realizado</th>
              <th className="py-1.5 pl-2 text-right font-medium">Pontos</th>
            </tr>
          </thead>
          <tbody>
            {n.linhas.map((x) => (
              <tr key={x.k} className="border-t border-[#e8e8ed]">
                <td className="py-1.5">{nomeMeta(n.lider, x.k)}{KPI[x.k].fonte === "manual" && x.meses ? <span className="text-[#86868b]"> · {x.meses} {x.meses === 1 ? "mês" : "meses"}</span> : null}</td>
                <td className="px-2 py-1.5 text-right">{edit ? <input inputMode="decimal" className="w-14 rounded-[8px] bg-white px-2 py-1 text-right outline-none ring-[#0071e3] focus:ring-2" value={v[x.k] ?? ""} onChange={(e) => setV((o) => ({ ...o, [x.k]: e.target.value }))} /> : x.peso}</td>
                <td className="px-2 py-1.5 text-right text-[#86868b]">{fmtKpi(x.k, x.piso)}</td>
                <td className="px-2 py-1.5 text-right">{fmtKpi(x.k, x.meta)}</td>
                <td className="px-2 py-1.5 text-right">{x.real == null ? <span className="text-[#c7c7cc]">a lançar</span> : fmtKpi(x.k, x.real)}</td>
                <td className={cn("py-1.5 pl-2 text-right font-semibold", x.pts == null ? "text-[#c7c7cc]" : x.pts >= 100 ? "text-[#248a3d]" : x.pts >= 50 ? "text-[#c93400]" : "text-[#ff3b30]")}>{x.pts == null ? "—" : nf(0).format(x.pts)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[#6e6e73]">
        {edit ? (
          <>
            <label className="flex items-center gap-2">Peso no bônus da operação <input inputMode="decimal" className="w-16 rounded-[8px] bg-white px-2 py-1 text-right outline-none ring-[#0071e3] focus:ring-2" value={v.parte ?? ""} onChange={(e) => setV((o) => ({ ...o, parte: e.target.value }))} /></label>
            <label className="flex items-center gap-2">Salário (R$) <input inputMode="decimal" className="w-28 rounded-[8px] bg-white px-2 py-1 text-right outline-none ring-[#0071e3] focus:ring-2" value={v.salario ?? ""} onChange={(e) => setV((o) => ({ ...o, salario: e.target.value }))} /></label>
            <span className={cn(Math.abs(somaPesos - 100) > 0.5 && "text-[#c93400]")}>Pesos somam {nf(0).format(somaPesos)}</span>
            <button
              className={btnCls}
              disabled={pending}
              onClick={() => {
                const d: Row = { tipo: "lider", parte: toNum(v.parte ?? "") ?? parteDe(n.lider), salario: toNum(v.salario ?? "") ?? 0 };
                for (const x of n.linhas) d[`peso_${x.k}`] = toNum(v[x.k] ?? "") ?? x.peso;
                const ex: Row = { ...(docs.premissas.find((p) => p.id === `lider_${n.lider.id}`) ?? {}), ...d };
                delete ex.id;
                save("premissas", `lider_${n.lider.id}`, ex, () => setEdit(false));
              }}
            >
              Salvar
            </button>
            <button className="text-[#0071e3]" onClick={() => setEdit(false)}>Cancelar</button>
          </>
        ) : (
          <>
            <span>Peso no bônus da operação: {nf(1).format(parteDe(n.lider))}</span>
            <span>Pool projetado: {brl(n.pool.fc)} · na meta: {brl(n.pool.meta)}</span>
            <span>{n.teto != null ? `Teto: ${brl(n.teto)}` : "Sem salário informado, sem teto"}</span>
            {n.lider.diferido ? <span>Metade paga depois do balanço</span> : null}
            <button className="text-[#0071e3] hover:underline" onClick={abrirEdicao}>Ajustar pesos, peso no bônus e salário</button>
            <button className="font-medium text-[#0071e3] hover:underline" onClick={() => setMaterial(true)}>Material individual</button>
            <button className="font-medium text-[#0071e3] hover:underline" onClick={() => setConversa(true)}>Conversa e calibragem</button>
          </>
        )}
      </div>
      {proposta ? (
        <div className="mt-3 rounded-[12px] bg-white p-3 text-[13px]">
          <div className="font-semibold">Pesos propostos por {n.lider.nome}{prop?.proposta_em ? ` em ${String(prop.proposta_em)}` : ""}: ainda não valem no bônus</div>
          <div className="mt-1 grid gap-x-6 sm:grid-cols-2">
            {n.linhas.map((x) => { const p = proposta.find(([k]) => k === x.k)?.[1] ?? 0; return <div key={x.k} className="flex justify-between gap-2"><span>{nomeMeta(n.lider, x.k)}</span><span className="tabular-nums">sugerido {x.peso} · proposto <b className={cn(p !== x.peso && "text-[#0071e3]")}>{p}</b></span></div>; })}
          </div>
          {prop?.proposta_obs ? <p className="mt-2 text-[#6e6e73]">“{String(prop.proposta_obs)}”</p> : null}
          <div className="mt-2 flex gap-4"><button className={btnCls} disabled={pending} onClick={() => decidirProposta(true)}>Aceitar os pesos propostos</button><button className="text-[#0071e3]" disabled={pending} onClick={() => decidirProposta(false)}>Manter os sugeridos</button></div>
        </div>
      ) : null}
      {material ? <MaterialLider n={n} docs={docs} onClose={() => setMaterial(false)} /> : null}
      {conversa ? <Conversa n={n} docs={docs} onClose={() => setConversa(false)} /> : null}
    </div>
  );
}

const nomeMeta = (l: Lider, k: string) => { const esc = l.kpis.find(([x]) => x === k)?.[2]; return esc ? `${KPI[k].nome} (${esc.map((c) => NOMES[c] ?? c).join(", ")})` : KPI[k].nome; };

/* ---------- Conversa individual: desafio, metas sugeridas e calibragem dos pesos pela própria pessoa ---------- */
// Feita na tela do Erich (o painel é só de admins). Não mostra caixa nem dados de outras pessoas.
// Bônus em reais e lucro da casa ficam ocultos até o Erich ligar.
function Conversa({ n, docs, onClose }: { n: Nota; docs: Docs; onClose: () => void }) {
  const l = n.lider;
  const { save, pending } = useSave();
  const [passo, setPasso] = useState(0);
  // Erich (23/12): nesta etapa ninguém vê bônus em reais nem lucro da casa; fica para uma segunda etapa
  const verBonus = false, verLucro = false;
  const [pesos, setPesos] = useState<Record<string, number>>(() => Object.fromEntries(n.linhas.map((x) => [x.k, x.peso])));
  const [obs, setObs] = useState("");
  const [salvo, setSalvo] = useState(false);
  const linhas = [...n.linhas].sort((a, b) => b.peso - a.peso);
  const soma = Object.values(pesos).reduce((a, v) => a + v, 0);
  const acoes = acoesDe(l, docs.premissas).itens.map((t) => t.replace(/ · (COMEX 22\/12|sugestão)$/, ""));
  const ehLucro = (k: string) => k === "lucro" || k === "margem";
  const valor = (k: string, v: number | null, alvo?: boolean) => (ehLucro(k) && !verLucro ? (alvo ? "acima do orçado" : "o orçado da casa") : fmtKpi(k, v));
  const salvar = () => {
    const ks: KpiPeso[] = l.kpis.map((t) => (t[2] ? [t[0], pesos[t[0]] ?? 0, t[2]] : [t[0], pesos[t[0]] ?? 0]) as KpiPeso).filter((t) => t[1] > 0);
    const ex: Row = { ...(docs.premissas.find((p) => p.id === `lider_${l.id}`) ?? {}), tipo: "lider", proposta: kpisParaTexto(ks), proposta_obs: obs, proposta_em: new Date().toLocaleDateString("pt-BR") };
    delete ex.id;
    save("premissas", `lider_${l.id}`, ex, () => setSalvo(true));
  };
  const passos = ["Seu desafio", "Suas metas", "Calibragem", "Ações desejáveis"];
  return (
    <div role="dialog" aria-label={`Conversa com ${l.nome}`} className="fixed inset-0 z-50 flex flex-col bg-[#f5f5f7] text-[#1d1d1f]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8e8ed] bg-white px-6 py-3">
        <div className="text-[15px] font-semibold">{l.nome} · {l.papel}{l.casas.length ? ` · ${l.casas.filter((x) => NOMES[x]).map((x) => NOMES[x]).join(", ")}` : ""}</div>
        <div className="flex flex-wrap items-center gap-4 text-[13px] text-[#6e6e73]">
          <span>Sem bônus em reais e sem lucro da casa nesta etapa</span>
          <button onClick={onClose} aria-label="Fechar" className="h-9 rounded-full bg-[#f5f5f7] px-4 text-[14px] text-[#1d1d1f]">Fechar</button>
        </div>
      </div>
      <div className="flex gap-2 px-6 pt-4">
        {passos.map((t, i) => <button key={t} onClick={() => setPasso(i)} className={cn("rounded-full px-3 py-1 text-[13px]", passo === i ? "bg-[#1d1d1f] text-white" : "bg-white text-[#6e6e73]")}>{i + 1}. {t}</button>)}
      </div>
      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="mx-auto max-w-3xl">
          {passo === 0 ? (
            <>
              <div className="text-[14px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">O que vamos te desafiar em 2027</div>
              <h2 className="mt-3 text-[34px] font-semibold leading-tight tracking-[-0.02em] sm:text-[44px]">{l.nome}, este é o seu ano.</h2>
              <p className="mt-6 text-[22px] leading-relaxed">{DESAFIO[l.id] ?? "A definir na calibração."}</p>
              <ul className="mt-8 list-disc space-y-2 pl-5 text-[17px] text-[#424245]">{diaADia(l).map((t) => <li key={t}>{t}</li>)}</ul>
            </>
          ) : null}
          {passo === 1 ? (
            <>
              <div className="text-[14px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">Suas metas sugeridas</div>
              <p className="mt-3 text-[17px] text-[#424245]">Cada meta tem um piso, que vale 0 ponto, e um alvo, que vale 100. A sua nota é a média das metas, pelo peso de cada uma. {verBonus ? `Com tudo no alvo, o seu bônus no ano é de ${brl(n.bonus.meta)}.` : "Quanto mais perto do alvo, maior a sua nota, e é a nota que decide a sua parte quando a casa passa do orçado."}</p>
              <div className="mt-6 space-y-3">
                {linhas.map((x) => (
                  <div key={x.k} className="rounded-[18px] bg-white p-5">
                    <div className="flex items-baseline justify-between gap-3"><div className="text-[19px] font-semibold">{nomeMeta(l, x.k)}</div><div className="text-[14px] text-[#86868b]">peso sugerido <b className="text-[#1d1d1f]">{x.peso}</b></div></div>
                    {EXPLICA[x.k] ? <p className="mt-1 text-[15px] text-[#6e6e73]">{EXPLICA[x.k]}</p> : null}
                    <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[15px] tabular-nums"><span>Piso: {valor(x.k, x.piso)}</span><span>Alvo: <b>{valor(x.k, x.meta, true)}</b></span><span className="text-[#86868b]">{frequencia(x.k)}</span></div>
                  </div>
                ))}
              </div>
            </>
          ) : null}
          {passo === 2 ? (
            <>
              <div className="text-[14px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">Calibragem</div>
              <h2 className="mt-3 text-[30px] font-semibold leading-tight tracking-[-0.02em]">Onde você acha que contribui mais?</h2>
              <p className="mt-3 text-[17px] text-[#424245]">Distribua 100 pontos entre as suas metas. Mais pontos na meta em que você mais faz diferença. É uma proposta: o Erich avalia antes de valer.</p>
              <div className="mt-6 space-y-3">
                {linhas.map((x) => (
                  <label key={x.k} className="block rounded-[18px] bg-white p-4">
                    <div className="flex items-baseline justify-between gap-3 text-[16px]"><span className="font-medium">{nomeMeta(l, x.k)}</span><span className="tabular-nums"><span className="text-[13px] text-[#86868b]">sugerido {x.peso} · </span><b className="text-[20px]">{pesos[x.k] ?? 0}</b></span></div>
                    <input type="range" min={0} max={60} step={5} value={pesos[x.k] ?? 0} aria-label={`Peso de ${KPI[x.k].nome}`} onChange={(e) => { setSalvo(false); setPesos((o) => ({ ...o, [x.k]: Number(e.target.value) })); }} className="mt-2 w-full accent-[#0071e3]" />
                  </label>
                ))}
              </div>
              <div className={cn("mt-4 text-[18px] font-semibold", soma === 100 ? "text-[#248a3d]" : "text-[#c93400]")}>{soma === 100 ? "Soma 100. Pronto." : `Soma ${soma}: ${soma > 100 ? "tire" : "faltam"} ${Math.abs(100 - soma)} pontos.`}</div>
              <textarea aria-label="Comentário" value={obs} onChange={(e) => { setSalvo(false); setObs(e.target.value); }} rows={3} placeholder="Por que esses pesos? (opcional)" className="mt-4 w-full rounded-[14px] bg-white p-3 text-[15px] outline-none ring-[#0071e3] focus:ring-2" />
              <div className="mt-3 flex items-center gap-4">
                <button className={btnCls} disabled={pending || soma !== 100} onClick={salvar}>Salvar a proposta de {l.nome}</button>
                {salvo ? <span className="text-[14px] text-[#248a3d]">Proposta salva. Fica ao lado dos pesos sugeridos até o Erich decidir.</span> : null}
              </div>
            </>
          ) : null}
          {passo === 3 ? (
            <>
              <div className="text-[14px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">Ações desejáveis</div>
              <p className="mt-3 text-[17px] text-[#424245]">Não entram na nota. São ideias que esperamos ver você buscar no ano.</p>
              <ul className="mt-6 list-disc space-y-3 pl-5 text-[19px] leading-relaxed">{acoes.map((t) => <li key={t}>{t}</li>)}</ul>
            </>
          ) : null}
        </div>
      </div>
      <div className="flex justify-between border-t border-[#e8e8ed] bg-white px-6 py-3">
        <button disabled={passo === 0} onClick={() => setPasso((p) => p - 1)} className="h-9 rounded-full bg-[#f5f5f7] px-4 text-[14px] disabled:opacity-40">Anterior</button>
        <button disabled={passo === passos.length - 1} onClick={() => setPasso((p) => p + 1)} aria-label="Próximo passo" className="h-9 rounded-full bg-[#0071e3] px-4 text-[14px] text-white disabled:opacity-40">Próximo</button>
      </div>
    </div>
  );
}

/* ---------- Material individual (uma página por líder, só com os dados dele) ---------- */
function MaterialLider({ n, docs, onClose }: { n: Nota; docs: Docs; onClose: () => void }) {
  const l = n.lider;
  const lids = lideresFn(docs.premissas);
  const ops = operacoesDe(l);
  const fatias = ops.map((c) => [c, fatiaNaCasa(l, c, lids)] as const).filter(([, f]) => f > 0);
  const principal = fatias[0];
  const por100 = principal ? POOL * principal[1] * 100000 : 0;
  const acoes = acoesDe(l, docs.premissas).itens;
  const linhas = [...n.linhas].sort((a, b) => b.peso - a.peso);
  const top = linhas[0];
  const vendas = linhas.find((x) => KPI[x.k].unid === "rs");
  return (
    <div role="dialog" aria-label={`Material de ${l.nome}`} className="fixed inset-0 z-50 overflow-y-auto bg-black/40 p-4 print:static print:bg-white print:p-0">
      <style>{"@media print { body * { visibility: hidden } .material-print, .material-print * { visibility: visible } .material-print { position: absolute; left: 0; top: 0; width: 100% } }"}</style>
      <div className="material-print mx-auto max-w-3xl rounded-[24px] bg-white p-8 text-[#1d1d1f] shadow-xl print:rounded-none print:shadow-none">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#86868b]">Metas e bônus 2027 · rascunho</div>
            <h2 className="mt-1 text-[36px] font-semibold leading-tight tracking-[-0.02em]">{l.nome}</h2>
            <div className="text-[17px] text-[#6e6e73]">{l.papel}{l.casas.length ? ` · ${l.casas.filter((x) => NOMES[x]).map((x) => NOMES[x]).join(", ")}` : ""}</div>
          </div>
          <div className="flex gap-2 print:hidden">
            <button onClick={() => window.print()} className="h-9 rounded-full bg-[#0071e3] px-4 text-[14px] font-medium text-white">Imprimir ou salvar PDF</button>
            <button onClick={onClose} aria-label="Fechar" className="h-9 rounded-full bg-[#f5f5f7] px-4 text-[14px]">Fechar</button>
          </div>
        </div>

        <section className="mt-8">
          <h3 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">Seu maior desafio em 2027</h3>
          <p className="mt-2 text-[19px] leading-relaxed">{DESAFIO[l.id] ?? "A definir na calibração."}</p>
        </section>

        <section className="mt-8">
          <h3 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">Como ganhar mais</h3>
          <ul className="mt-2 space-y-2 text-[16px] leading-relaxed">
            <li>Cada operação separa {pct(POOL, 0)} do lucro acima do orçado para o bônus. Você participa de {l.time === "corp" ? "todas as operações" : fatias.map(([c]) => NOMES[c]).join(", ")}, com peso {nf(1).format(parteDe(l))}. {principal ? <>Na {NOMES[principal[0]]}, sua parte é {pct(principal[1], 1)} do bônus.</> : null}{l.diferido ? " Metade é paga depois do balanço." : ""}</li>
            <li>Cada <b>R$ 100 mil</b> de lucro acima do orçado{principal ? ` na ${NOMES[principal[0]]}` : ""} vale <b>{brl(por100)}</b> para você com nota 100. Se todas as metas forem batidas, seu bônus no ano é de <b>{brl(n.bonus.meta)}</b>.</li>
            <li>A nota multiplica o bônus. {top ? <>A meta que mais pesa é <b>{KPI[top.k].nome}</b> ({top.peso} de 100).</> : null}{vendas ? <> Em {KPI[vendas.k].nome.toLowerCase()}, passar da meta leva a nota até 120, ou seja, até 20% a mais de bônus.</> : null}</li>
            <li>Abaixo do orçado ninguém recebe, por melhor que seja a nota.{n.teto != null ? ` O teto é de ${TETO_SALARIOS} salários (${brl(n.teto)}).` : ` O teto é de ${TETO_SALARIOS} salários.`}</li>
          </ul>
        </section>

        <section className="mt-8">
          <h3 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">Metas que serão cobradas</h3>
          <table className="mt-3 w-full text-[14px] tabular-nums">
            <thead><tr className="text-left text-[12px] text-[#86868b]"><th className="py-1.5 font-medium">Meta</th><th className="px-2 py-1.5 text-right font-medium">Peso</th><th className="px-2 py-1.5 text-right font-medium">Piso (0)</th><th className="px-2 py-1.5 text-right font-medium">Meta (100)</th><th className="py-1.5 pl-3 font-medium">Frequência</th></tr></thead>
            <tbody>
              {linhas.map((x) => (
                <tr key={x.k} className="border-t border-[#f0f0f2]">
                  <td className="py-2 font-medium">{nomeMeta(l, x.k)}</td>
                  <td className="px-2 py-2 text-right">{x.peso}</td>
                  <td className="px-2 py-2 text-right text-[#86868b]">{fmtKpi(x.k, x.piso)}</td>
                  <td className="px-2 py-2 text-right font-semibold">{fmtKpi(x.k, x.meta)}</td>
                  <td className="py-2 pl-3 text-[13px] text-[#6e6e73]">{frequencia(x.k)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[13px] text-[#86868b]">No piso a meta vale 0 ponto, na meta vale 100. A apuração é mensal no painel, e o bônus é fechado no ano.</p>
        </section>

        <section className="mt-8">
          <h3 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">O que se espera de você no dia a dia</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[16px] leading-relaxed">
            {diaADia(l).map((t) => <li key={t}>{t}</li>)}
          </ul>
        </section>

        <section className="mt-8">
          <h3 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#0071e3]">Ações desejáveis</h3>
          <p className="mt-1 text-[13px] text-[#86868b]">Recomendações e ideias para buscar no ano. Não entram na nota.</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[16px] leading-relaxed">
            {acoes.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </section>
      </div>
    </div>
  );
}

/* ---------- Semanas ---------- */
function Semanas({ c, docs }: { c: Calc; docs: Docs }) {
  const { pending, save } = useSave();
  const [unid, setUnid] = useState("campos");
  const [mes, setMes] = useState(String(Math.max(1, c.ultimo + 1 > 12 ? 12 : c.ultimo + 1)));
  const sem = c.semanas.filter((s) => s.ent === unid && s.mes === Number(mes));
  const [dia, setDia] = useState("");
  const [val, setVal] = useState("");
  const semana = dia && /^\d{4}-\d{2}-\d{2}$/.test(dia) && dia >= "2026-12-28" && dia <= "2027-12-31" ? iso(mondayOf(new Date(dia + "T00:00:00Z"))) : null;
  const ja = semana ? docs.real_sem.find((x) => x.ent === unid && x.semana === semana) : null;
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Seletor value={unid} onChange={setUnid} opcoes={UNIDADES} />
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <Card title="Venda semana a semana" sub="Meta da semana pela meta do mês, dividida por dia" className="lg:col-span-3">
          <div className="-mx-1 mb-3 overflow-x-auto px-1">
            <Segmented small value={mes} onChange={setMes} options={MESES.map((m, i) => [String(i + 1), m] as [string, string])} />
          </div>
          <ul className="divide-y divide-[#f0f0f2]">
            {sem.map((s) => {
              const pr = s.real_rec == null ? null : s.real_rec / s.meta_rec;
              return (
                <li key={s.semana} className="flex items-center gap-3 py-2.5 tabular-nums">
                  <div className="flex-1 text-[15px]">{s.rotulo}</div>
                  <div className="hidden text-right text-[13px] text-[#86868b] sm:block">orçado {brl(s.orc_rec)}</div>
                  <div className="text-right text-[13px] text-[#86868b]">meta {brl(s.meta_rec)}</div>
                  <div className="w-24 text-right text-[15px]">{s.real_rec == null ? <span className="text-[#c7c7cc]">—</span> : brl(s.real_rec)}</div>
                  <div className={cn("w-16 text-right text-[15px] font-medium", pr == null ? "text-[#c7c7cc]" : pr >= 1 ? "text-[#248a3d]" : "text-[#ff3b30]")}>{pr == null ? "" : pct(pr, 0)}</div>
                </li>
              );
            })}
          </ul>
        </Card>
        <Card title="Lançar venda da semana" className="lg:col-span-2">
          <div className="space-y-3">
            <Field label="Qualquer dia da semana"><input type="date" min="2026-12-28" max="2027-12-31" className={inputCls} value={dia} onChange={(e) => setDia(e.target.value)} /></Field>
            <Field label={`Receita de ${NOMES[unid]} (R$)`}><input inputMode="decimal" className={inputCls} value={val} onChange={(e) => setVal(e.target.value)} placeholder="0" /></Field>
            <p className="text-[13px] text-[#86868b]">{semana ? `Semana de ${semana.split("-").reverse().join("/")}` + (ja ? ` · já lançada com ${brl(Number(ja.receita))}` : "") : "Escolha um dia."}</p>
            <button className={btnCls} disabled={pending || !semana || toNum(val) == null} onClick={() => save("real_sem", `${unid}_${semana}`, { ent: unid, semana, receita: toNum(val) }, () => setVal(""))}>Salvar</button>
          </div>
        </Card>
      </div>
    </>
  );
}

/* ---------- Lançar ---------- */
function Lancar({ c, docs, lanc, setLanc }: { c: Calc; docs: Docs; lanc: { ent: string; mes: number }; setLanc: (x: { ent: string; mes: number }) => void }) {
  const { pending, save, saveMany } = useSave();
  const { ent, mes } = lanc;
  const e = c.views[ent];
  const atual = docs.real_mes.find((x) => x.ent === ent && Number(x.mes) === mes) ?? {};
  const unidade = e.tipo === "rest" || e.tipo === "evento";
  const cats = CATS.filter((x) => (e.tipo === "holding" ? ["inic", "transf"].includes(x.k) : unidade ? !["emprest"].includes(x.k) || e.cats.emprest.orc.some((v) => v) : true)).filter((x) => x.k !== "inic" || e.cats.inic.meta.some((v) => v));
  const [vals, setVals] = useState<Record<string, string>>({});
  const [abertos, setAbertos] = useState<Record<string, boolean>>({});
  const [key, setKey] = useState("");
  const k = `${ent}_${mes}_${JSON.stringify(atual)}`;
  if (key !== k) {
    setKey(k);
    const v: Record<string, string> = {};
    for (const [f, x] of Object.entries(atual)) if (f !== "ent" && f !== "mes" && f !== "id") v[f] = typeof x === "number" ? show(CUSTO.has(f.split("_")[0]) && f !== "caixa_final" ? Math.abs(x) : x) : String(x ?? "");
    setVals(v);
  }
  const sinal = (f: string, n: number) => (CUSTO.has(CATS.some((x) => x.k === f) ? f : f.split("_")[0]) ? -Math.abs(n) : n);
  const realCat = (cat: string): number | null => {
    const n = toNum(vals[cat] ?? "");
    if (n != null) return sinal(cat, n);
    const subs = e.subs.filter((s) => s.cat === cat).map((s) => toNum(vals[s.k] ?? "")).filter((x): x is number => x != null);
    return subs.length ? subs.reduce((a, b) => a + sinal(cat, b), 0) : null;
  };
  const receitaMes = realCat("receita") ?? e.cats.receita.orc[mes - 1];
  const P = Object.fromEntries(docs.premissas.map((p) => [p.id, p]));

  const salvar = () => {
    const d: Row = { ent, mes };
    for (const [f, v] of Object.entries(vals)) {
      if (f.startsWith("nota_")) { if (v.trim()) d[f] = v.trim().slice(0, 400); continue; }
      const n = toNum(v);
      if (n != null) d[f] = f === "caixa_final" ? n : sinal(f, n);
    }
    save("real_mes", `${ent}_${String(mes).padStart(2, "0")}`, d);
  };

  // importação
  const [texto, setTexto] = useState("");
  const imp = useMemo(() => (texto.trim() ? importarFn(texto, e, mes) : null), [texto, e, mes]);
  const mesesImp = imp ? Object.keys(imp.meses).map(Number).sort((a, b) => a - b) : [];

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Seletor value={ent} onChange={(v) => setLanc({ ent: v, mes })} opcoes={EMPRESAS} />
        <div className="relative inline-block">
          <select value={mes} onChange={(ev) => setLanc({ ent, mes: Number(ev.target.value) })} className="appearance-none rounded-full bg-white py-2 pl-4 pr-9 text-[15px] font-medium shadow-[0_1px_3px_rgba(0,0,0,0.1)] outline-none ring-[#0071e3] focus:ring-2">
            {MES_LONGO.map((m, i) => <option key={m} value={i + 1}>{m}{e.fechado[i] ? " ✓" : ""}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#86868b]" />
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <Card title={`Realizado de ${MES_LONGO[mes - 1]}`} sub="Digite em reais. Custos podem ir positivos: o sinal é ajustado sozinho." className="lg:col-span-3">
          <div className="-mx-2">
            <div className="grid grid-cols-[1fr_96px_120px_80px] items-center gap-2 px-2 pb-2 text-[12px] text-[#86868b]">
              <span>Linha</span><span className="text-right">Orçado</span><span className="text-right">Realizado</span><span className="text-right">Desvio</span>
            </div>
            {cats.map((x) => {
              const subs = e.subs.filter((s) => s.cat === x.k);
              const r = realCat(x.k), o = x.k === "inic" ? e.cats.inic.meta[mes - 1] : e.cats[x.k].orc[mes - 1];
              const dv = r == null ? null : r - o;
              const dono = x.dono ? P[ent]?.[x.dono] : "";
              const pede = dv != null && x.k !== "transf" && pedeComentario({ desvio: dv } as any, receitaMes);
              const somaSubs = toNum(vals[x.k] ?? "") == null && r != null;
              return (
                <div key={x.k} className="border-t border-[#f0f0f2] px-2 py-2">
                  <div className="grid grid-cols-[1fr_96px_120px_80px] items-center gap-2">
                    <button className={cn("min-w-0 truncate text-left text-[15px]", subs.length && "hover:text-[#0071e3]")} onClick={() => subs.length && setAbertos((a) => ({ ...a, [x.k]: !a[x.k] }))}>
                      {subs.length ? <ChevronRight className={cn("-ml-1 mr-0.5 inline size-3.5 text-[#86868b] transition-transform", abertos[x.k] && "rotate-90")} /> : null}
                      {x.k === "inic" ? "Novas receitas e economias (meta)" : x.nome}
                      {dono ? <span className="ml-1.5 text-[12px] text-[#86868b]">{dono}</span> : null}
                    </button>
                    <span className="text-right text-[13px] tabular-nums text-[#86868b]">{mil(o)}</span>
                    <input inputMode="decimal" className={cn(inputCls, "px-2.5 py-1.5 text-right text-[15px]")} value={vals[x.k] ?? ""} placeholder={somaSubs ? show(Math.abs(r!)) : ""} onChange={(ev) => setVals((v) => ({ ...v, [x.k]: ev.target.value }))} />
                    <span className={cn("text-right text-[13px] tabular-nums", dv == null ? "text-[#c7c7cc]" : dv >= 0 ? "text-[#248a3d]" : "text-[#ff3b30]")}>{dv == null ? "—" : `${dv > 0 ? "+" : ""}${mil(dv)}`}</span>
                  </div>
                  {abertos[x.k] ? (
                    <div className="mt-1 space-y-1">
                      {subs.map((s) => (
                        <div key={s.k} className="grid grid-cols-[1fr_96px_120px_80px] items-center gap-2 pl-5">
                          <span className="truncate text-[13px] text-[#6e6e73]">{s.nome}</span>
                          <span className="text-right text-[12px] tabular-nums text-[#86868b]">{mil(s.orc[mes - 1])}</span>
                          <input inputMode="decimal" className={cn(inputCls, "px-2.5 py-1 text-right text-[14px]")} value={vals[s.k] ?? ""} onChange={(ev) => setVals((v) => ({ ...v, [s.k]: ev.target.value }))} />
                          <span />
                        </div>
                      ))}
                    </div>
                  ) : null}
                  {pede || vals[`nota_${x.k}`] ? (
                    <input className={cn(inputCls, "mt-2 py-2 text-[14px]")} placeholder={`Comentário ${dono ? `de ${dono}` : "do dono"}: por que ficou abaixo e o que vai fazer`} value={vals[`nota_${x.k}`] ?? ""} onChange={(ev) => setVals((v) => ({ ...v, [`nota_${x.k}`]: ev.target.value }))} />
                  ) : null}
                </div>
              );
            })}
            <div className="grid grid-cols-[1fr_216px_80px] items-center gap-2 border-t border-[#f0f0f2] px-2 py-2">
              <span className="text-[15px]">Saldo no banco no fim do mês <span className="text-[12px] text-[#86868b]">opcional</span></span>
              <input inputMode="decimal" className={cn(inputCls, "px-2.5 py-1.5 text-right text-[15px]")} value={vals.caixa_final ?? ""} onChange={(ev) => setVals((v) => ({ ...v, caixa_final: ev.target.value }))} />
              <span />
            </div>
          </div>
          {e.faltando[mes]?.length ? <p className="mt-3 text-[13px] text-[#c93400]">Falta lançar: {e.faltando[mes].map((f) => CAT_NOME[f]).join(", ")}. Até lá, essas linhas usam o orçado.</p> : null}
          <div className="mt-4 flex items-center gap-3">
            <button className={btnCls} disabled={pending} onClick={salvar}>Salvar {MES_LONGO[mes - 1]}</button>
            {Object.keys(atual).length ? <span className="text-[13px] text-[#86868b]">Mês já lançado: edite e salve para corrigir.</span> : null}
          </div>
        </Card>

        <Card title="Colar do Excel" sub={`Para ${NOMES[ent]}. Copie as linhas do DRE (nome da conta e valores) e cole aqui.`} className="lg:col-span-2">
          <textarea className={cn(inputCls, "h-44 font-mono text-[12px]")} placeholder={"Conta\tjan\tfev\tmar\nReceita Bruta\t1.731.573\t1.580.000\t…\nCMV\t372.288\t…\n\nSem cabeçalho de meses, os valores vão para " + MES_LONGO[mes - 1] + "."} value={texto} onChange={(ev) => setTexto(ev.target.value)} />
          {imp ? (
            <div className="mt-3 space-y-1 text-[13px]">
              {mesesImp.length ? (
                <p>Encontrei {imp.ok.length} {imp.ok.length === 1 ? "conta" : "contas"} em {mesesImp.map((m) => MESES[m - 1]).join(", ")}.</p>
              ) : (
                <p className="text-[#c93400]">Não encontrei nenhuma conta conhecida.</p>
              )}
              {imp.ignorados.length ? <p className="text-[#86868b]">Ignoradas por não existirem no plano: {imp.ignorados.slice(0, 8).join(", ")}{imp.ignorados.length > 8 ? "…" : ""}</p> : null}
            </div>
          ) : null}
          <button
            className={cn(btnCls, "mt-3")}
            disabled={pending || !mesesImp.length}
            onClick={() =>
              saveMany(
                mesesImp.map((m) => {
                  const ex = docs.real_mes.find((x) => x.ent === ent && Number(x.mes) === m) ?? {};
                  const d: Row = { ...ex, ...imp!.meses[m], ent, mes: m };
                  delete d.id;
                  return ["real_mes", `${ent}_${String(m).padStart(2, "0")}`, d] as [string, string, Row];
                }),
                () => setTexto(""),
              )
            }
          >
            Salvar {mesesImp.length > 1 ? `${mesesImp.length} meses` : "importação"}
          </button>
        </Card>
      </div>
    </>
  );
}

/* ---------- Ajustes ---------- */
const PREM_N: [string, string][] = [["caixa_inicial", "Caixa em 1º de janeiro"], ["caixa_min", "Caixa mínimo desejado"], ["orc_receita", "Receita orçada no ano"], ["meta_rec_pct", "Meta de receita (% acima)"], ["cmv_pp", "CMV (p.p. a menos)"], ["cmo_pp", "CMO (p.p. a menos)"], ["imp_pp", "Impostos (p.p. a menos)"], ["desp_pp", "Despesas (p.p. a menos)"]];
const PREM_T: [string, string][] = [["dono", "Dono do resultado"], ["dono_receita", "Dono da receita"], ["dono_cmv", "Dono do CMV"], ["dono_cmo", "Dono do CMO"], ["dono_impostos", "Dono dos impostos"], ["dono_despesas", "Dono das despesas"]];

function Ajustes({ c, docs }: { c: Calc; docs: Docs }) {
  const { pending, save, remove } = useSave();
  const [ent, setEnt] = useState("campos");
  const p = docs.premissas.find((x) => x.id === ent) ?? {};
  const unidade = p.tipo === "rest" || p.tipo === "evento";
  const campN = unidade ? PREM_N : PREM_N.slice(0, 2), campT = unidade ? PREM_T : PREM_T.slice(0, 1);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [key, setKey] = useState("");
  const pk = `${ent}:${JSON.stringify(p)}`;
  if (key !== pk) { setKey(pk); setVals(Object.fromEntries([...PREM_N, ...PREM_T].map(([f]) => [f, show(p[f])]))); }

  const e = c.views[ent];
  const g = 1 + Number(p.meta_rec_pct ?? 0) / 100;
  const t = (k: string, cen: Cen) => total(e.cats[k][cen]) ?? 0;
  const alav: [string, number, string][] = unidade
    ? [
        [`Receita ${show(p.meta_rec_pct) || 0}% acima`, (g - 1) * (total(e.der.ll.orc) ?? 0), p.dono_receita],
        [`CMV ${show(p.cmv_pp) || 0} p.p. menor`, t("cmv", "meta") - g * t("cmv", "orc"), p.dono_cmv],
        [`CMO ${show(p.cmo_pp) || 0} p.p. menor`, t("cmo", "meta") - g * t("cmo", "orc"), p.dono_cmo],
        [`Impostos ${show(p.imp_pp) || 0} p.p. menor`, t("impostos", "meta") - g * t("impostos", "orc"), p.dono_impostos],
        [`Despesas ${show(p.desp_pp) || 0} p.p. menor`, ["mkt", "estrutura", "fixas", "fin"].reduce((s, k) => s + t(k, "meta") - g * t(k, "orc"), 0), p.dono_despesas],
        ["Novas receitas e economias", t("inic", "meta"), ""],
      ]
    : [["Novas receitas e economias", t("inic", "meta"), ""]];

  const [ini, setIni] = useState<Row | null>(null);
  const ents = EMPRESAS;
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Seletor value={ent} onChange={setEnt} opcoes={EMPRESAS} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Metas, caixa e donos">
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {campN.map(([f, l]) => (
                <Field key={f} label={l}><input inputMode="decimal" className={inputCls} value={vals[f] ?? ""} onChange={(ev) => setVals((v) => ({ ...v, [f]: ev.target.value }))} /></Field>
              ))}
              {campT.map(([f, l]) => (
                <Field key={f} label={l}><input className={inputCls} value={vals[f] ?? ""} onChange={(ev) => setVals((v) => ({ ...v, [f]: ev.target.value }))} placeholder="Nome" /></Field>
              ))}
            </div>
            <button
              className={btnCls}
              disabled={pending}
              onClick={() => {
                const d: Row = { ...p };
                delete d.id;
                for (const [f] of campN) d[f] = toNum(vals[f] ?? "") ?? 0;
                for (const [f] of campT) d[f] = (vals[f] ?? "").trim();
                d.nome = p.nome ?? NOMES[ent];
                d.tipo = p.tipo ?? "rest";
                save("premissas", ent, d);
              }}
            >
              Salvar
            </button>
          </div>
        </Card>
        <Card title="Do orçado à meta" sub={`Lucro de ${NOMES[ent]} no ano`}>
          <ul className="divide-y divide-[#f0f0f2]">
            <li className="flex items-center justify-between py-2.5 text-[15px]"><span>Lucro orçado</span><span className="tabular-nums">{brl(total(e.der.ll.orc))}</span></li>
            {alav.filter(([, v]) => Math.abs(v) >= 1).map(([n, v, who]) => (
              <li key={n} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="text-[15px]">{n}</div>
                  {who !== "" || unidade ? <div className="text-[13px] text-[#86868b]">{who || "Sem dono"}</div> : null}
                </div>
                <div className={cn("text-[15px] font-medium tabular-nums", v >= 0 ? "text-[#248a3d]" : "text-[#ff3b30]")}>{v >= 0 ? "+" : ""}{brl(v)}</div>
              </li>
            ))}
            <li className="flex items-center justify-between py-2.5 text-[15px] font-semibold"><span>Lucro na meta</span><span className="tabular-nums">{brl(total(e.der.ll.meta))}</span></li>
          </ul>
        </Card>
      </div>
      <Card
        title="Novas receitas, economias e mútuos"
        sub="Receitas e economias entram só na meta. Mútuos e distribuições movem caixa entre as empresas e se anulam no consolidado."
        action={<button className="inline-flex items-center gap-1 text-[15px] text-[#0071e3]" onClick={() => setIni({ id: "", nome: "", ent: "holding", destino: "", tipo: "receita", valor_mes: "", inicio: "1", fim: "12", dono: "" })}><Plus className="size-4" /> Nova</button>}
      >
        {ini ? (
          <div className="max-w-2xl space-y-3">
            <Field label="Nome"><input className={inputCls} value={ini.nome} onChange={(ev) => setIni({ ...ini, nome: ev.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tipo"><select className={inputCls} value={ini.tipo} onChange={(ev) => setIni({ ...ini, tipo: ev.target.value })}><option value="receita">Nova receita</option><option value="economia">Economia</option><option value="transferencia">Mútuo ou distribuição</option></select></Field>
              <Field label={ini.tipo === "transferencia" ? "Sai de" : "Empresa"}><select className={inputCls} value={ini.ent} onChange={(ev) => setIni({ ...ini, ent: ev.target.value })}>{ents.map((v) => <option key={v} value={v}>{NOMES[v]}</option>)}</select></Field>
              {ini.tipo === "transferencia" ? (
                <Field label="Vai para"><select className={inputCls} value={ini.destino || ""} onChange={(ev) => setIni({ ...ini, destino: ev.target.value })}><option value="">Escolha</option>{ents.filter((v) => v !== ini.ent).map((v) => <option key={v} value={v}>{NOMES[v]}</option>)}</select></Field>
              ) : null}
              <Field label="R$ por mês"><input inputMode="decimal" className={inputCls} value={ini.valor_mes} onChange={(ev) => setIni({ ...ini, valor_mes: ev.target.value })} /></Field>
              <Field label="Dono"><input className={inputCls} value={ini.dono} onChange={(ev) => setIni({ ...ini, dono: ev.target.value })} placeholder="Nome" /></Field>
              <Field label="De"><select className={inputCls} value={ini.inicio} onChange={(ev) => setIni({ ...ini, inicio: ev.target.value })}>{MES_LONGO.map((m, i) => <option key={m} value={String(i + 1)}>{m}</option>)}</select></Field>
              <Field label="Até"><select className={inputCls} value={ini.fim} onChange={(ev) => setIni({ ...ini, fim: ev.target.value })}>{MES_LONGO.map((m, i) => <option key={m} value={String(i + 1)}>{m}</option>)}</select></Field>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                className={btnCls}
                disabled={pending || !String(ini.nome).trim() || toNum(String(ini.valor_mes)) == null || (ini.tipo === "transferencia" && !ini.destino)}
                onClick={() => {
                  const id = ini.id || (String(ini.nome).toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || "item") + "_" + Date.now().toString(36);
                  const inicio = Number(ini.inicio), fim = Math.max(inicio, Number(ini.fim));
                  save("iniciativas", id, { nome: String(ini.nome).trim(), ent: ini.ent, destino: ini.tipo === "transferencia" ? ini.destino : "", tipo: ini.tipo, valor_mes: toNum(String(ini.valor_mes)), inicio, fim, dono: String(ini.dono ?? "").trim(), status: ini.status ?? "", obs: ini.obs ?? "" }, () => setIni(null));
                }}
              >
                Salvar
              </button>
              <button className="text-[15px] text-[#0071e3]" onClick={() => setIni(null)}>Cancelar</button>
              {ini.id ? (
                <button className="ml-auto inline-flex items-center gap-1 text-[15px] text-[#ff3b30]" disabled={pending} onClick={() => remove("iniciativas", ini.id, () => setIni(null))}>
                  <Trash2 className="size-4" /> Remover
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <ul className="-mx-2 grid gap-x-6 divide-y divide-[#f0f0f2] lg:grid-cols-2 lg:divide-y-0">
            {docs.iniciativas.filter((x) => x.ent && !x.plano).map((x) => {
              const n = Math.max(0, Number(x.fim ?? 12) - Number(x.inicio ?? 1) + 1);
              const tr = x.tipo === "transferencia";
              return (
                <li key={x.id} className="lg:border-b lg:border-[#f0f0f2]">
                  <button className="flex w-full items-center gap-3 rounded-[12px] px-2 py-3 text-left hover:bg-[#f5f5f7]" onClick={() => setIni({ ...x, valor_mes: show(x.valor_mes), inicio: String(x.inicio ?? 1), fim: String(x.fim ?? 12) })}>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px]">{x.nome}</div>
                      <div className="truncate text-[13px] text-[#86868b]">{tr ? `${NOMES[x.ent]} → ${NOMES[x.destino] ?? "?"}` : NOMES[x.ent] ?? x.ent} · {x.dono || "Sem dono"}</div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-[15px] font-medium">{brl(Number(x.valor_mes ?? 0) * n)}</div>
                      <div className="text-[12px] text-[#86868b]">{n === 1 ? MES_LONGO[Number(x.inicio) - 1] : `${n} meses`}</div>
                    </div>
                    <ChevronRight className="size-4 text-[#c7c7cc]" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
