"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { deleteGestaoDoc, saveGestaoDoc } from "@/actions/gestao";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { MESES, entsFn, grupoFn, iso, kpiFn, mondayOf, planoFn, semanasFn } from "@/lib/gestao/calc";

type Row = Record<string, any>;
export type Docs = { premissas: Row[]; iniciativas: Row[]; real_mes: Row[]; real_sem: Row[] };
type Tab = "geral" | "unidades" | "lancar" | "ajustes";

const UNIDADES: [string, string][] = [
  ["campos", "Campos"], ["amauri", "Amauri"], ["mamma", "Mamma Gorda"], ["nami", "NAMI"], ["bambam", "Bam Bam"], ["casa_amauri", "Casa Amauri e Quintal"], ["catering", "Catering"],
];
const EMPRESAS: [string, string][] = [...UNIDADES, ["properties", "Properties"], ["empreendimentos", "Empreendimentos"], ["holding", "Holding"]];
const NOME = Object.fromEntries(EMPRESAS) as Record<string, string>;
const MES_LONGO = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/* ---------- formatação ---------- */
const nf = (d: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: d, minimumFractionDigits: d });
function brl(v: number | null | undefined) {
  if (v == null || !Number.isFinite(v)) return "—";
  const a = Math.abs(v);
  if (a >= 1e6) return `R$ ${nf(1).format(v / 1e6)} mi`;
  if (a >= 1e3) return `R$ ${nf(0).format(v / 1e3)} mil`;
  return `R$ ${nf(0).format(v)}`;
}
const pct = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "—" : `${nf(1).format(v * 100)}%`);
function toNum(s: string): number | null {
  let t = String(s ?? "").trim().replace(/\s|R\$/g, "");
  if (!t) return null;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
const show = (v: unknown) => (v == null || v === "" ? "" : typeof v === "number" ? nf(Number.isInteger(v) ? 0 : 2).format(v) : String(v));

/* ---------- peças visuais ---------- */
function Card({ title, action, children, className }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-[20px] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-6", className)}>
      {title ? (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1d1d1f]">{title}</h2>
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
      <div className={cn("mt-1 text-[28px] font-semibold tracking-[-0.02em] tabular-nums sm:text-[32px]", tone === "bad" ? "text-[#ff3b30]" : "text-[#1d1d1f]")}>{value}</div>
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
            small ? "px-3 py-1.5 text-[13px]" : "px-4 py-2 text-[14px] sm:px-5",
            value === v ? "bg-white text-[#1d1d1f] shadow-[0_1px_3px_rgba(0,0,0,0.12)]" : "text-[#6e6e73] hover:text-[#1d1d1f]",
          )}
        >
          {l}
        </button>
      ))}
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

/* ---------- gráficos ---------- */
function LineChart({ data, series }: { data: Row[]; series: { k: string; n: string; c: string; dash?: boolean }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 720, H = 240, l = 56, r = 12, t = 12, b = 26;
  const vals = data.flatMap((d) => series.map((s) => d[s.k]).filter((v) => v != null)).concat([0]);
  const min = Math.min(...vals), max = Math.max(...vals);
  const span = max - min || 1;
  const x = (i: number) => l + (i * (W - l - r)) / Math.max(1, data.length - 1);
  const y = (v: number) => t + ((max - v) * (H - t - b)) / span;
  const ticks = [min, min + span / 2, max];
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Caixa do grupo por mês">
        {ticks.map((v, i) => (
          <g key={i}>
            <line x1={l} x2={W - r} y1={y(v)} y2={y(v)} stroke="#e8e8ed" />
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
            <text x={x(i)} y={H - 6} textAnchor="middle" fontSize="11" fill="#86868b">{d.mes_nome}</text>
            <rect x={x(i) - (W - l - r) / data.length / 2} width={(W - l - r) / data.length} y={t} height={H - t - b} fill="transparent" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onTouchStart={() => setHover(i)} />
          </g>
        ))}
        {hover != null ? <line x1={x(hover)} x2={x(hover)} y1={t} y2={H - b} stroke="#d2d2d7" /> : null}
      </svg>
      {hover != null ? (
        <div className="pointer-events-none absolute top-2 rounded-[12px] bg-white/95 px-3 py-2 text-[13px] shadow-[0_4px_16px_rgba(0,0,0,0.12)] backdrop-blur" style={{ left: `min(calc(${(x(hover) / W) * 100}% + 8px), calc(100% - 170px))` }}>
          <div className="font-semibold">{MES_LONGO[hover]}</div>
          {series.map((s) => (
            <div key={s.k} className="flex justify-between gap-4 tabular-nums"><span style={{ color: s.c }}>{s.n}</span><span>{brl(data[hover][s.k])}</span></div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Bars({ data, series }: { data: Row[]; series: { k: string; n: string; c: string }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 720, H = 220, l = 8, r = 8, t = 8, b = 24;
  const max = Math.max(1, ...data.flatMap((d) => series.map((s) => d[s.k] ?? 0)));
  const band = (W - l - r) / data.length, bw = (band * 0.72) / series.length;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Receita por mês">
        {data.map((d, i) => (
          <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onTouchStart={() => setHover(i)}>
            <rect x={l + i * band} y={t} width={band} height={H - t - b} fill={hover === i ? "#f5f5f7" : "transparent"} rx={8} />
            {series.map((s, j) =>
              d[s.k] == null ? null : (
                <rect key={s.k} x={l + i * band + band * 0.14 + j * bw} width={bw - 2} y={t + (1 - d[s.k] / max) * (H - t - b)} height={(d[s.k] / max) * (H - t - b)} rx={3} fill={s.c} />
              ),
            )}
            <text x={l + i * band + band / 2} y={H - 6} textAnchor="middle" fontSize="11" fill="#86868b">{d.mes_nome}</text>
          </g>
        ))}
      </svg>
      {hover != null ? (
        <div className="pointer-events-none absolute top-2 rounded-[12px] bg-white/95 px-3 py-2 text-[13px] shadow-[0_4px_16px_rgba(0,0,0,0.12)] backdrop-blur" style={{ left: `min(calc(${((l + hover * band + band) / W) * 100}% + 4px), calc(100% - 170px))` }}>
          <div className="font-semibold">{MES_LONGO[hover]}</div>
          {series.map((s) => (
            <div key={s.k} className="flex justify-between gap-4 tabular-nums"><span>{s.n}</span><span>{brl(data[hover][s.k])}</span></div>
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

/* ---------- status ---------- */
function status(r: Row): ["ok" | "warn" | "bad", string] {
  const cx = Math.min(r.orc_caixa_min, r.meta_caixa_min);
  if (r.n_real > 0 && r.real_ll != null) {
    if (r.real_ll < r.orc_ll_ytd) return ["bad", "Abaixo do orçado"];
    if (r.real_ll < r.meta_ll_ytd) return ["warn", "Entre orçado e meta"];
    return ["ok", "Na meta"];
  }
  if (r.orc_caixa_dez < 0) return ["bad", "Caixa negativo no ano"];
  if (cx < 0) return ["warn", `Caixa negativo em ${r.orc_caixa_min_mes}`];
  return ["ok", "Sem aperto de caixa"];
}

/* ================================================================ */
export function GestaoApp({ base, outras, docs, loadError }: { base: Row[]; outras: Row[]; docs: Docs; loadError: string | null }) {
  const [tab, setTab] = useState<Tab>("geral");
  const [unid, setUnid] = useState("campos");
  const calc = useMemo(() => {
    const plano = planoFn(base, docs.premissas, outras, docs.iniciativas, docs.real_mes);
    const ents = entsFn(plano, docs.premissas);
    const grupo = grupoFn(plano);
    const kpi = kpiFn(ents, grupo)[0] ?? {};
    const semanas = semanasFn(plano, docs.real_sem);
    return { plano, ents, grupo, kpi, semanas };
  }, [base, outras, docs]);

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f] antialiased" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", Helvetica, Arial, sans-serif' }}>
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
        <Link href="/admin" className="inline-flex items-center gap-0.5 text-[15px] text-[#0071e3] hover:underline">
          <ChevronLeft className="size-4" /> COMEX
        </Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-[34px] font-semibold tracking-[-0.025em] sm:text-[44px]">Gestão 2027</h1>
          <Segmented value={tab} onChange={setTab} options={[["geral", "Visão geral"], ["unidades", "Unidades"], ["lancar", "Lançar"], ["ajustes", "Ajustes"]]} />
        </div>
        {loadError ? <p className="mt-4 rounded-[14px] bg-[#fff2f2] px-4 py-3 text-[15px] text-[#d70015]">{loadError}</p> : null}
        <div className="mt-6 space-y-4 sm:mt-8">
          {tab === "geral" && <Geral c={calc} abrir={(e) => { setUnid(e); setTab("unidades"); }} />}
          {tab === "unidades" && <Unidades c={calc} unid={unid} setUnid={setUnid} prem={docs.premissas} />}
          {tab === "lancar" && <Lancar docs={docs} />}
          {tab === "ajustes" && <Ajustes docs={docs} />}
        </div>
      </div>
    </div>
  );
}

/* ---------- Visão geral ---------- */
function Geral({ c, abrir }: { c: any; abrir: (e: string) => void }) {
  const k = c.kpi;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Lucro dos restaurantes" value={brl(k.meta_ll_rest)} sub={`Meta · orçado ${brl(k.orc_ll_rest)}`} />
        <Stat label="Receita dos restaurantes" value={brl(k.meta_rec_rest)} sub={`Meta · orçado ${brl(k.orc_rec_rest)}`} />
        <Stat label="Caixa do grupo em dezembro" value={brl(k.meta_caixa_dez)} sub={`Meta · orçado ${brl(k.orc_caixa_dez)}`} tone={k.meta_caixa_dez < 0 ? "bad" : undefined} />
        <Stat label="Menor caixa do grupo" value={brl(k.orc_caixa_min)} sub={`Orçado, em ${MES_LONGO[MESES.indexOf(k.orc_caixa_min_mes)] ?? "—"}`} tone={k.orc_caixa_min < 0 ? "bad" : undefined} />
      </div>
      {k.meta_ll_rest < k.ll_26 ? (
        <p className="px-1 text-[14px] text-[#86868b]">A meta de lucro ainda fica abaixo de 2026 ({brl(k.ll_26)}).</p>
      ) : null}
      <Card title="Caixa do grupo">
        <Legend items={[["Orçado", "#aeaeb2", true], ["Meta", "#0071e3"], ["Realizado", "#1d1d1f"]]} />
        <LineChart data={c.grupo} series={[{ k: "orc_caixa", n: "Orçado", c: "#aeaeb2", dash: true }, { k: "meta_caixa", n: "Meta", c: "#0071e3" }, { k: "real_caixa", n: "Realizado", c: "#1d1d1f" }]} />
      </Card>
      <Card title="Empresas" action={<span className="text-[13px] text-[#86868b]">Bônus na meta {brl(k.bonus_meta)}</span>}>
        <ul className="-mx-2 divide-y divide-[#f0f0f2]">
          {c.ents.map((r: Row) => {
            const [s, txt] = status(r);
            const rest = r.tipo === "rest" || r.tipo === "evento";
            const inner = (
              <>
                <Dot s={s} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[16px] font-medium">{NOME[r.ent] ?? r.nome}</div>
                  <div className="truncate text-[13px] text-[#86868b]">{txt}{r.dono ? ` · ${r.dono}` : ""}</div>
                </div>
                <div className="text-right tabular-nums">
                  <div className={cn("text-[15px] font-medium", r.meta_ll < 0 && "text-[#ff3b30]")}>{brl(r.meta_ll)}</div>
                  <div className="text-[12px] text-[#86868b]">{rest ? "lucro meta" : "caixa no ano"}</div>
                </div>
                {rest ? <ChevronRight className="size-4 text-[#c7c7cc]" /> : <span className="w-4" />}
              </>
            );
            return (
              <li key={r.ent}>
                {rest ? (
                  <button onClick={() => abrir(r.ent)} className="flex w-full items-center gap-3 rounded-[12px] px-2 py-3 text-left hover:bg-[#f5f5f7]">{inner}</button>
                ) : (
                  <div className="flex items-center gap-3 px-2 py-3">{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      </Card>
    </>
  );
}

/* ---------- Unidades ---------- */
function Unidades({ c, unid, setUnid, prem }: { c: any; unid: string; setUnid: (e: string) => void; prem: Row[] }) {
  const [mes, setMes] = useState(String(Math.min(12, Math.max(1, new Date().getFullYear() === 2027 ? new Date().getMonth() + 1 : 1))));
  const r: Row = c.ents.find((e: Row) => e.ent === unid) ?? {};
  const p: Row = prem.find((x) => x.id === unid) ?? {};
  const meses: Row[] = c.plano.filter((x: Row) => x.ent === unid);
  const sem: Row[] = c.semanas.filter((s: Row) => s.ent === unid && s.mes === Number(mes));
  const alav: [string, number, string][] = [
    [`Receita +${show(p.meta_rec_pct) || 0}%`, r.lv_volume, p.dono_receita],
    [`CMV −${show(p.cmv_pp) || 0} p.p.`, r.lv_cmv, p.dono_cmv],
    [`CMO −${show(p.cmo_pp) || 0} p.p.`, r.lv_cmo, p.dono_cmo],
    [`Impostos −${show(p.imp_pp) || 0} p.p.`, r.lv_imp, p.dono_impostos],
    [`Despesas −${show(p.desp_pp) || 0} p.p.`, r.lv_desp, p.dono_despesas],
  ];
  return (
    <>
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <Segmented value={unid} onChange={setUnid} options={UNIDADES} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Lucro" value={brl(r.meta_ll)} sub={`Meta ${pct(r.meta_mll)} · orçado ${brl(r.orc_ll)}`} />
        <Stat label="Receita" value={brl(r.meta_rec)} sub={`Meta · orçado ${brl(r.orc_rec)}`} />
        <Stat label="Realizado" value={r.n_real ? pct(r.ating_rec) : "—"} sub={r.n_real ? `da meta em ${r.n_real} ${r.n_real === 1 ? "mês" : "meses"}` : "Nenhum mês lançado"} tone={r.n_real && r.ating_rec < 1 ? "bad" : undefined} />
        <Stat label="Caixa em dezembro" value={brl(r.meta_caixa_dez)} sub={`Menor: ${brl(r.orc_caixa_min)} em ${r.orc_caixa_min_mes ?? "—"}`} tone={r.orc_caixa_min < 0 ? "bad" : undefined} />
      </div>
      <Card title="Receita por mês">
        <Legend items={[["Orçado", "#d2d2d7"], ["Meta", "#0071e3"], ["Realizado", "#1d1d1f"]]} />
        <Bars data={meses} series={[{ k: "orc_rec", n: "Orçado", c: "#d2d2d7" }, { k: "meta_rec", n: "Meta", c: "#0071e3" }, { k: "real_rec", n: "Realizado", c: "#1d1d1f" }]} />
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Semana a semana">
          <div className="-mx-1 mb-3 overflow-x-auto px-1">
            <Segmented small value={mes} onChange={setMes} options={MESES.map((m, i) => [String(i + 1), m] as [string, string])} />
          </div>
          <ul className="divide-y divide-[#f0f0f2]">
            {sem.map((s) => {
              const pr = s.real_rec == null ? null : s.real_rec / s.meta_rec;
              return (
                <li key={s.semana} className="flex items-center gap-3 py-2.5 tabular-nums">
                  <div className="flex-1 text-[15px]">{s.rotulo}</div>
                  <div className="text-right text-[13px] text-[#86868b]">meta {brl(s.meta_rec)}</div>
                  <div className={cn("w-20 text-right text-[15px] font-medium", pr == null ? "text-[#c7c7cc]" : pr >= 1 ? "text-[#248a3d]" : "text-[#ff3b30]")}>{pr == null ? "—" : pct(pr)}</div>
                </li>
              );
            })}
          </ul>
        </Card>
        <Card title="Do orçado à meta">
          <ul className="divide-y divide-[#f0f0f2]">
            {alav.filter(([, v]) => Math.abs(v ?? 0) >= 1).map(([n, v, who]) => (
              <li key={n} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="text-[15px]">{n}</div>
                  <div className="text-[13px] text-[#86868b]">{who || "Sem dono"}</div>
                </div>
                <div className="text-[15px] font-medium tabular-nums text-[#248a3d]">+{brl(v)}</div>
              </li>
            ))}
            <li className="flex items-center justify-between py-2.5 text-[15px] font-semibold">
              <span>Lucro na meta</span>
              <span className="tabular-nums">{brl(r.meta_ll)}</span>
            </li>
          </ul>
        </Card>
      </div>
    </>
  );
}

/* ---------- Lançar ---------- */
function useSave() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const save = (c: string, id: string, d: Row, ok?: () => void) =>
    start(async () => {
      const r = await saveGestaoDoc(c, id, d);
      if (r.ok) { toast(r.message ?? "Salvo"); ok?.(); router.refresh(); } else toast.error(r.error);
    });
  const remove = (c: string, id: string, ok?: () => void) =>
    start(async () => {
      const r = await deleteGestaoDoc(c, id);
      if (r.ok) { toast(r.message ?? "Removido"); ok?.(); router.refresh(); } else toast.error(r.error);
    });
  return { pending, save, remove };
}

const REAL_F: [string, string][] = [["receita", "Receita"], ["cmv", "CMV"], ["cmo", "CMO (folha)"], ["impostos", "Impostos"], ["despesas", "Despesas"], ["ir", "IR e CSLL"], ["invest", "Capex e amortização"], ["caixa_final", "Caixa no fim do mês"]];

function Lancar({ docs }: { docs: Docs }) {
  const { pending, save } = useSave();
  const [sEnt, setSEnt] = useState("campos");
  const [dia, setDia] = useState("");
  const [sVal, setSVal] = useState("");
  const semana = dia && /^\d{4}-\d{2}-\d{2}$/.test(dia) && dia >= "2026-12-28" && dia <= "2027-12-31" ? iso(mondayOf(new Date(dia + "T00:00:00Z"))) : null;
  const jaSem = semana ? docs.real_sem.find((x) => x.ent === sEnt && x.semana === semana) : null;

  const [mEnt, setMEnt] = useState("campos");
  const [mMes, setMMes] = useState("1");
  const atual = docs.real_mes.find((x) => x.ent === mEnt && Number(x.mes) === Number(mMes));
  const [vals, setVals] = useState<Record<string, string>>({});
  const [key, setKey] = useState("");
  const k = `${mEnt}_${mMes}`;
  if (key !== k) { setKey(k); setVals(Object.fromEntries(REAL_F.map(([f]) => [f, show(atual?.[f])]))); }
  const naoRest = ["properties", "empreendimentos", "holding"].includes(mEnt);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Venda da semana">
        <div className="space-y-3">
          <Field label="Unidade">
            <select className={inputCls} value={sEnt} onChange={(e) => setSEnt(e.target.value)}>{UNIDADES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Qualquer dia da semana"><input type="date" min="2026-12-28" max="2027-12-31" className={inputCls} value={dia} onChange={(e) => setDia(e.target.value)} /></Field>
            <Field label="Receita (R$)"><input inputMode="decimal" className={inputCls} value={sVal} onChange={(e) => setSVal(e.target.value)} placeholder="0" /></Field>
          </div>
          <p className="text-[13px] text-[#86868b]">
            {semana ? `Semana de ${semana.split("-").reverse().join("/")}` + (jaSem ? ` · já lançada com ${brl(Number(jaSem.receita))}` : "") : "Escolha um dia."}
          </p>
          <button className={btnCls} disabled={pending || !semana || toNum(sVal) == null} onClick={() => save("real_sem", `${sEnt}_${semana}`, { ent: sEnt, semana, receita: toNum(sVal) }, () => setSVal(""))}>
            Salvar
          </button>
        </div>
      </Card>
      <Card title="Fechamento do mês">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Empresa">
              <select className={inputCls} value={mEnt} onChange={(e) => setMEnt(e.target.value)}>{EMPRESAS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </Field>
            <Field label="Mês">
              <select className={inputCls} value={mMes} onChange={(e) => setMMes(e.target.value)}>{MES_LONGO.map((m, i) => <option key={m} value={String(i + 1)}>{m}</option>)}</select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {(naoRest ? [["receita", "Entradas"], ["resultado", "Resultado de caixa"], ["caixa_final", "Caixa no fim do mês"]] : REAL_F).map(([f, l]) => (
              <Field key={f} label={l}><input inputMode="decimal" className={inputCls} value={vals[f] ?? ""} onChange={(e) => setVals((v) => ({ ...v, [f]: e.target.value }))} /></Field>
            ))}
          </div>
          <p className="text-[13px] text-[#86868b]">{atual ? "Mês já lançado: edite e salve para corrigir." : "Mês ainda não lançado."}</p>
          <button
            className={btnCls}
            disabled={pending || toNum(vals.receita ?? "") == null}
            onClick={() => {
              const d: Row = { ent: mEnt, mes: Number(mMes) };
              for (const [f, v] of Object.entries(vals)) { const n = toNum(v); if (n != null) d[f] = n; }
              save("real_mes", `${mEnt}_${mMes.padStart(2, "0")}`, d);
            }}
          >
            Salvar
          </button>
        </div>
      </Card>
    </div>
  );
}

/* ---------- Ajustes ---------- */
const PREM_N: [string, string][] = [["caixa_inicial", "Caixa em 1º de janeiro"], ["orc_receita", "Receita orçada no ano"], ["meta_rec_pct", "Meta de receita (% acima)"], ["cmv_pp", "CMV (p.p. a menos)"], ["cmo_pp", "CMO (p.p. a menos)"], ["imp_pp", "Impostos (p.p. a menos)"], ["desp_pp", "Despesas (p.p. a menos)"]];
const PREM_T: [string, string][] = [["dono", "Dono do resultado"], ["dono_receita", "Dono da receita"], ["dono_cmv", "Dono do CMV"], ["dono_cmo", "Dono do CMO"], ["dono_impostos", "Dono dos impostos"], ["dono_despesas", "Dono das despesas"]];

function Ajustes({ docs }: { docs: Docs }) {
  const { pending, save, remove } = useSave();
  const [ent, setEnt] = useState("campos");
  const p = docs.premissas.find((x) => x.id === ent) ?? {};
  const unidade = p.tipo === "rest" || p.tipo === "evento";
  const [vals, setVals] = useState<Record<string, string>>({});
  const [key, setKey] = useState("");
  const pk = `${ent}:${JSON.stringify(p)}`;
  if (key !== pk) { setKey(pk); setVals(Object.fromEntries([...PREM_N, ...PREM_T].map(([f]) => [f, show(p[f])]))); }

  const [ini, setIni] = useState<Row | null>(null);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Metas, caixa e donos">
        <div className="space-y-3">
          <Field label="Empresa">
            <select className={inputCls} value={ent} onChange={(e) => setEnt(e.target.value)}>{EMPRESAS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            {(unidade ? PREM_N : PREM_N.slice(0, 1)).map(([f, l]) => (
              <Field key={f} label={l}><input inputMode="decimal" className={inputCls} value={vals[f] ?? ""} onChange={(e) => setVals((v) => ({ ...v, [f]: e.target.value }))} /></Field>
            ))}
            {(unidade ? PREM_T : PREM_T.slice(0, 1)).map(([f, l]) => (
              <Field key={f} label={l}><input className={inputCls} value={vals[f] ?? ""} onChange={(e) => setVals((v) => ({ ...v, [f]: e.target.value }))} placeholder="Nome" /></Field>
            ))}
          </div>
          <button
            className={btnCls}
            disabled={pending}
            onClick={() => {
              const d: Row = { ...p };
              delete d.id;
              for (const [f] of unidade ? PREM_N : PREM_N.slice(0, 1)) d[f] = toNum(vals[f] ?? "") ?? 0;
              for (const [f] of unidade ? PREM_T : PREM_T.slice(0, 1)) d[f] = (vals[f] ?? "").trim();
              d.nome = p.nome ?? NOME[ent];
              d.tipo = p.tipo ?? "rest";
              save("premissas", ent, d);
            }}
          >
            Salvar
          </button>
        </div>
      </Card>
      <Card title="Novas receitas e economias" action={<button className="inline-flex items-center gap-1 text-[15px] text-[#0071e3]" onClick={() => setIni({ id: "", nome: "", ent: "holding", tipo: "receita", valor_mes: "", inicio: "1", fim: "12", dono: "" })}><Plus className="size-4" /> Nova</button>}>
        {ini ? (
          <div className="space-y-3">
            <Field label="Nome"><input className={inputCls} value={ini.nome} onChange={(e) => setIni({ ...ini, nome: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Empresa"><select className={inputCls} value={ini.ent} onChange={(e) => setIni({ ...ini, ent: e.target.value })}>{EMPRESAS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
              <Field label="Tipo"><select className={inputCls} value={ini.tipo} onChange={(e) => setIni({ ...ini, tipo: e.target.value })}><option value="receita">Nova receita</option><option value="economia">Economia</option></select></Field>
              <Field label="R$ por mês"><input inputMode="decimal" className={inputCls} value={ini.valor_mes} onChange={(e) => setIni({ ...ini, valor_mes: e.target.value })} /></Field>
              <Field label="Dono"><input className={inputCls} value={ini.dono} onChange={(e) => setIni({ ...ini, dono: e.target.value })} placeholder="Nome" /></Field>
              <Field label="De"><select className={inputCls} value={ini.inicio} onChange={(e) => setIni({ ...ini, inicio: e.target.value })}>{MES_LONGO.map((m, i) => <option key={m} value={String(i + 1)}>{m}</option>)}</select></Field>
              <Field label="Até"><select className={inputCls} value={ini.fim} onChange={(e) => setIni({ ...ini, fim: e.target.value })}>{MES_LONGO.map((m, i) => <option key={m} value={String(i + 1)}>{m}</option>)}</select></Field>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                className={btnCls}
                disabled={pending || !String(ini.nome).trim() || toNum(String(ini.valor_mes)) == null}
                onClick={() => {
                  const id = ini.id || (String(ini.nome).toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || "item") + "_" + Date.now().toString(36);
                  const inicio = Number(ini.inicio), fim = Math.max(inicio, Number(ini.fim));
                  save("iniciativas", id, { nome: String(ini.nome).trim(), ent: ini.ent, tipo: ini.tipo, valor_mes: toNum(String(ini.valor_mes)), inicio, fim, dono: String(ini.dono ?? "").trim(), status: ini.status ?? "", obs: ini.obs ?? "" }, () => setIni(null));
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
          <ul className="-mx-2 divide-y divide-[#f0f0f2]">
            {docs.iniciativas.filter((x) => x.ent).map((x) => {
              const n = Math.max(0, Number(x.fim ?? 12) - Number(x.inicio ?? 1) + 1);
              return (
                <li key={x.id}>
                  <button className="flex w-full items-center gap-3 rounded-[12px] px-2 py-3 text-left hover:bg-[#f5f5f7]" onClick={() => setIni({ ...x, valor_mes: show(x.valor_mes), inicio: String(x.inicio ?? 1), fim: String(x.fim ?? 12) })}>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px]">{x.nome}</div>
                      <div className="truncate text-[13px] text-[#86868b]">{NOME[x.ent] ?? x.ent} · {x.dono || "Sem dono"}</div>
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
    </div>
  );
}
