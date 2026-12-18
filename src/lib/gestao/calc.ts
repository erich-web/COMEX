/* eslint-disable @typescript-eslint/no-explicit-any */
// Gestão 2027: DRE e caixa por empresa e do grupo, em quatro cenários
// (orçado, meta, realizado e forecast). Cálculo puro, sem acesso a dados.

type R = Record<string, any>;
export type Serie = (number | null)[];
export type Cen = "orc" | "meta" | "real" | "fc";
export type Linha = { k: string; cat: string; nome: string; sub: boolean; orc: number[]; meta: number[]; real: Serie; fc: number[]; v26: number[] | null };
export type Empresa = {
  ent: string; nome: string; tipo: string; dono: string;
  caixa_ini: number; caixa_min: number;
  fechado: boolean[]; // mês com realizado lançado
  cats: Record<string, Linha>; subs: Linha[];
  der: Record<string, Record<Cen, Serie>>; // linhas calculadas (margem, lucro, caixa...)
  notas: Record<string, string>; // `${cat}_${mes}` -> comentário do dono
  faltando: Record<number, string[]>; // categorias sem realizado num mês fechado
};

export const BONUS_PCT = 0.15; // Erich: 15% do lucro acima do orçamento
export const ORDEM = ["campos", "amauri", "mamma", "nami", "bambam", "casa_amauri", "catering", "properties", "empreendimentos", "holding"];
export const UNIDADES = ORDEM.slice(0, 7);
export const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export const ALUGUEL_PROP = "fixas_aluguel_rpe_properties"; // Campos paga aluguel à Properties
const RECEITA_PROP = "receita_alugueis_e_receitas";

/** Linhas lançáveis do DRE e do caixa, na ordem em que aparecem. */
export const CATS: { k: string; nome: string; dono?: string; custo?: boolean }[] = [
  { k: "receita", nome: "Receita bruta", dono: "dono_receita" },
  { k: "cmv", nome: "CMV", dono: "dono_cmv", custo: true },
  { k: "cmo", nome: "CMO (mão de obra)", dono: "dono_cmo", custo: true },
  { k: "impostos", nome: "Impostos sobre vendas", dono: "dono_impostos", custo: true },
  { k: "mkt", nome: "Marketing", dono: "dono_despesas", custo: true },
  { k: "estrutura", nome: "Estrutura", dono: "dono_despesas", custo: true },
  { k: "fixas", nome: "Despesas fixas", dono: "dono_despesas", custo: true },
  { k: "fin", nome: "Despesas financeiras", dono: "dono_despesas", custo: true },
  { k: "deprec", nome: "Depreciação e juros de financiamento", custo: true },
  { k: "ir", nome: "IR e CSLL", custo: true },
  { k: "inic", nome: "Novas receitas e economias" },
  { k: "capex", nome: "CAPEX", custo: true },
  { k: "emprest", nome: "Empréstimos tomados" },
  { k: "amort", nome: "Amortizações", custo: true },
  { k: "transf", nome: "Mútuos e distribuições" },
];
export const CAT_NOME: Record<string, string> = Object.fromEntries(CATS.map((c) => [c.k, c.nome]));
export const CUSTO = new Set(CATS.filter((c) => c.custo).map((c) => c.k));

/** Estrutura do DRE: linhas lançáveis (cat) e totais calculados (der). */
export const DRE: { k: string; nome: string; tipo: "cat" | "der"; forte?: boolean }[] = [
  { k: "receita", nome: "Receita bruta", tipo: "cat", forte: true },
  { k: "cmv", nome: "CMV", tipo: "cat" },
  { k: "cmo", nome: "CMO (mão de obra)", tipo: "cat" },
  { k: "impostos", nome: "Impostos sobre vendas", tipo: "cat" },
  { k: "mb", nome: "Margem bruta", tipo: "der", forte: true },
  { k: "mkt", nome: "Marketing", tipo: "cat" },
  { k: "estrutura", nome: "Estrutura", tipo: "cat" },
  { k: "fixas", nome: "Despesas fixas", tipo: "cat" },
  { k: "fin", nome: "Despesas financeiras", tipo: "cat" },
  { k: "ebitda", nome: "Resultado operacional", tipo: "der", forte: true },
  { k: "deprec", nome: "Depreciação e juros de financiamento", tipo: "cat" },
  { k: "ir", nome: "IR e CSLL", tipo: "cat" },
  { k: "inic", nome: "Novas receitas e economias", tipo: "cat" },
  { k: "ll", nome: "Lucro líquido", tipo: "der", forte: true },
  { k: "capex", nome: "CAPEX", tipo: "cat" },
  { k: "emprest", nome: "Empréstimos tomados", tipo: "cat" },
  { k: "amort", nome: "Amortizações", tipo: "cat" },
  { k: "fcl", nome: "Fluxo de caixa livre", tipo: "der", forte: true },
  { k: "transf", nome: "Mútuos e distribuições", tipo: "cat" },
  { k: "caixa", nome: "Caixa no fim do mês", tipo: "der", forte: true },
];

const Z = () => Array(12).fill(0) as number[];
function num(v: any): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}
const n0 = (v: any) => num(v) ?? 0;
const sum = (a: Serie) => a.reduce((s: number, x) => s + (x ?? 0), 0);

type Base = { ents: Record<string, { tipo: string; cats: { k: string; v: number[]; v26: number[] | null }[]; subs: { k: string; cat: string; nome: string; v: number[]; v26: number[] | null }[] }> };

/** Iniciativas por empresa e mês (novas receitas e economias entram só na meta). */
function inicMes(inic: R[], ent: string, soContratado = false): number[] {
  const out = Z();
  for (const i of inic || []) {
    if (i.ent !== ent || i.tipo === "transferencia") continue;
    if (soContratado && i.status !== "Contratado") continue;
    const v = num(i.valor_mes);
    if (v === null) continue;
    for (let m = 1; m <= 12; m++) if (m >= n0(i.inicio || 1) && m <= n0(i.fim || 12)) out[m - 1] += v;
  }
  return out;
}
/** Mútuos e distribuições planejados: sai da origem (ent) e entra no destino. */
function transfMes(inic: R[], ent: string): number[] {
  const out = Z();
  for (const i of inic || []) {
    if (i.tipo !== "transferencia") continue;
    const v = num(i.valor_mes);
    if (v === null) continue;
    for (let m = 1; m <= 12; m++) {
      if (m < n0(i.inicio || 1) || m > n0(i.fim || 12)) continue;
      if (i.ent === ent) out[m - 1] -= v;
      if (i.destino === ent) out[m - 1] += v;
    }
  }
  return out;
}

/** Totais do DRE a partir das linhas lançáveis de um cenário. */
function derivar(get: (k: string) => number[], caixaIni: number, caixaFinal?: Serie): Record<string, number[]> {
  const c = (k: string) => get(k);
  const mb = Z(), ebitda = Z(), ll = Z(), fcl = Z(), caixa = Z();
  let cx = caixaIni;
  for (let m = 0; m < 12; m++) {
    mb[m] = c("receita")[m] + c("cmv")[m] + c("cmo")[m] + c("impostos")[m];
    ebitda[m] = mb[m] + c("mkt")[m] + c("estrutura")[m] + c("fixas")[m] + c("fin")[m];
    ll[m] = ebitda[m] + c("deprec")[m] + c("ir")[m] + c("inic")[m];
    fcl[m] = ll[m] + c("capex")[m] + c("emprest")[m] + c("amort")[m];
    cx += fcl[m] + c("transf")[m];
    if (caixaFinal && caixaFinal[m] != null) cx = caixaFinal[m] as number;
    caixa[m] = cx;
  }
  return { mb, ebitda, ll, fcl, caixa };
}

/** Monta as empresas com orçado, meta, realizado e forecast por linha e mês. */
export function modeloFn(base: Base, prem: R[], inic: R[], real: R[], restoPor: "orc" | "meta" = "orc"): Empresa[] {
  const P: R = Object.fromEntries((prem || []).map((p) => [p.id, p]));
  const RM: R = {};
  for (const r of real || []) RM[`${r.ent}_${Number(r.mes)}`] = r;
  const out: Empresa[] = [];

  for (const ent of ORDEM) {
    const p = P[ent];
    if (!p) continue;
    const b = base.ents[ent];
    const tipo = p.tipo || b?.tipo || "holding";
    const unidade = tipo === "rest" || tipo === "evento";
    const baseCat = (k: string) => b?.cats.find((c) => c.k === k);
    const recBase = sum(baseCat("receita")?.v ?? []);
    const f = unidade && recBase ? n0(p.orc_receita) / recBase : 1;
    const g = 1 + n0(p.meta_rec_pct) / 100;
    const escala = (k: string) => (unidade && !["capex", "emprest", "amort"].includes(k) ? f : 1);

    // orçado por categoria
    const orc: Record<string, number[]> = {};
    for (const c of CATS) orc[c.k] = (baseCat(c.k)?.v ?? Z()).map((v) => v * escala(c.k));
    orc.inic = inicMes(inic, ent, true); // contratado entra também no orçado
    orc.transf = transfMes(inic, ent);

    // meta por categoria
    const meta: Record<string, number[]> = {};
    for (const c of CATS) meta[c.k] = orc[c.k].slice();
    meta.inic = inicMes(inic, ent);
    if (unidade) {
      const despK = ["mkt", "estrutura", "fixas", "fin"];
      for (let m = 0; m < 12; m++) {
        const rO = orc.receita[m], rM = rO * g;
        meta.receita[m] = rM;
        for (const [k, pp] of [["cmv", "cmv_pp"], ["cmo", "cmo_pp"], ["impostos", "imp_pp"]] as const) meta[k][m] = rO ? rM * (orc[k][m] / rO + n0(p[pp]) / 100) : 0;
        const dO = despK.reduce((s, k) => s + orc[k][m], 0);
        const dM = rO ? rM * (dO / rO + n0(p.desp_pp) / 100) : 0;
        for (const k of despK) meta[k][m] = dO ? (dM * orc[k][m]) / dO : 0;
        meta.deprec[m] = orc.deprec[m] * g;
        meta.ir[m] = orc.ir[m] * g;
      }
    }

    // realizado
    const subsBase = b?.subs ?? [];
    const fechado: boolean[] = [], faltando: Record<number, string[]> = {}, notas: Record<string, string> = {};
    const real: Record<string, Serie> = {};
    for (const c of CATS) real[c.k] = Array(12).fill(null);
    const caixaFinal: Serie = Array(12).fill(null);
    const realSub: Record<string, Serie> = {};
    for (let m = 1; m <= 12; m++) {
      const x = RM[`${ent}_${m}`];
      const temLinha = !!x && Object.keys(x).some((k) => k !== "mes" && k !== "ent" && k !== "id" && !k.startsWith("nota_") && num(x[k]) !== null);
      fechado.push(temLinha);
      if (!x) continue;
      for (const [k, v] of Object.entries(x)) if (k.startsWith("nota_") && v) notas[`${k.slice(5)}_${m}`] = String(v);
      if (!temLinha) continue;
      if (num(x.caixa_final) !== null) caixaFinal[m - 1] = num(x.caixa_final);
      for (const c of CATS) {
        let v = num(x[c.k]);
        if (v === null) {
          const subs = Object.keys(x).filter((k) => k.startsWith(c.k + "_") && num(x[k]) !== null);
          if (subs.length) v = subs.reduce((s, k) => s + n0(x[k]), 0);
        }
        real[c.k][m - 1] = v;
      }
      for (const k of Object.keys(x)) {
        const v = num(x[k]);
        if (v === null || !k.includes("_") || k.startsWith("nota_") || k === "caixa_final") continue;
        (realSub[k] ??= Array(12).fill(null))[m - 1] = v;
      }
      const relevantes = unidade ? ["receita", "cmv", "cmo", "impostos", "mkt", "estrutura", "fixas", "fin", "ir"] : ["receita"];
      const f2 = relevantes.filter((k) => real[k][m - 1] === null);
      if (f2.length) faltando[m] = f2;
    }

    // forecast: meses fechados pelo realizado (o que faltar, pelo orçado); demais pelo orçado ou pela meta
    const fcCat: Record<string, number[]> = {};
    for (const c of CATS) fcCat[c.k] = Z().map((_, i) => (fechado[i] ? (real[c.k][i] ?? (c.k === "transf" ? orc.transf[i] : orc[c.k][i])) : restoPor === "meta" ? meta[c.k][i] : orc[c.k][i]));

    const cats: Record<string, Linha> = {};
    for (const c of CATS) cats[c.k] = { k: c.k, cat: c.k, nome: c.nome, sub: false, orc: orc[c.k], meta: meta[c.k], real: real[c.k], fc: fcCat[c.k], v26: baseCat(c.k)?.v26 ?? null };

    const subs: Linha[] = subsBase.map((s) => {
      const e = escala(s.cat);
      const o = s.v.map((v) => v * e);
      const share = (cen: number[], i: number) => (orc[s.cat][i] ? (o[i] * cen[i]) / orc[s.cat][i] : 0);
      const mt = o.map((_, i) => share(meta[s.cat], i));
      const rs = realSub[s.k] ?? Array(12).fill(null);
      const fc = o.map((_, i) => (fechado[i] ? (rs[i] ?? share(fcCat[s.cat], i)) : share(fcCat[s.cat], i)));
      return { k: s.k, cat: s.cat, nome: s.nome, sub: true, orc: o, meta: mt, real: rs, fc, v26: s.v26 };
    });

    const caixa_ini = n0(p.caixa_inicial);
    const get = (cen: "orc" | "meta" | "fc") => (k: string) => cats[k][cen];
    const dO = derivar(get("orc"), caixa_ini), dM = derivar(get("meta"), caixa_ini), dF = derivar(get("fc"), caixa_ini, caixaFinal);
    const der: Empresa["der"] = {};
    for (const k of ["mb", "ebitda", "ll", "fcl", "caixa"]) der[k] = { orc: dO[k], meta: dM[k], fc: dF[k], real: dF[k].map((v, i) => (fechado[i] ? v : null)) };

    out.push({ ent, nome: p.nome || ent, tipo, dono: p.dono || "", caixa_ini, caixa_min: n0(p.caixa_min), fechado, cats, subs, der, notas, faltando });
  }
  return out;
}

/** Soma empresas. Com elim, tira do consolidado o aluguel que a Campos paga à Properties. */
export function somarFn(ents: Empresa[], nome: string, elim: boolean): Empresa {
  const cats: Record<string, Linha> = {};
  const add = (a: Serie, b: Serie, nullable: boolean): Serie => a.map((x, i) => (nullable && x === null && b[i] === null ? null : (x ?? 0) + (b[i] ?? 0)));
  const fechado = Z().map((_, i) => ents.length > 0 && ents.every((e) => e.tipo === "holding" || e.fechado[i]));
  for (const c of CATS) {
    const l: Linha = { k: c.k, cat: c.k, nome: c.nome, sub: false, orc: Z(), meta: Z(), real: Array(12).fill(null), fc: Z(), v26: ents.some((e) => e.cats[c.k].v26) ? Z() : null };
    for (const e of ents) {
      const x = e.cats[c.k];
      l.orc = add(l.orc, x.orc, false) as number[];
      l.meta = add(l.meta, x.meta, false) as number[];
      l.fc = add(l.fc, x.fc, false) as number[];
      l.real = add(l.real, x.real, true);
      if (l.v26 && x.v26) l.v26 = add(l.v26, x.v26, false) as number[];
    }
    l.real = l.real.map((v, i) => (fechado[i] ? v : null));
    cats[c.k] = l;
  }
  const sm: Record<string, Linha> = {};
  for (const e of ents)
    for (const s of e.subs) {
      const t = (sm[s.k] ??= { ...s, orc: Z(), meta: Z(), real: Array(12).fill(null), fc: Z(), v26: s.v26 ? Z() : null });
      t.orc = add(t.orc, s.orc, false) as number[];
      t.meta = add(t.meta, s.meta, false) as number[];
      t.fc = add(t.fc, s.fc, false) as number[];
      t.real = add(t.real, s.real, true);
      if (t.v26 && s.v26) t.v26 = add(t.v26, s.v26, false) as number[];
    }
  const subs = Object.values(sm);

  const campos = ents.find((e) => e.ent === "campos"), prop = ents.find((e) => e.ent === "properties");
  if (elim && campos && prop) {
    const al = campos.subs.find((s) => s.k === ALUGUEL_PROP);
    if (al) {
      for (const cen of ["orc", "meta", "fc", "real"] as const) {
        const a = (al[cen] as Serie).map((v, i) => (cen === "real" ? (fechado[i] ? -(v ?? al.orc[i]) : null) : -(v ?? 0)));
        const ajusta = (l: Linha | undefined, sinal: number) => {
          if (!l) return;
          (l as any)[cen] = (l[cen] as Serie).map((v, i) => (v === null || a[i] === null ? v : v + sinal * (a[i] as number)));
        };
        ajusta(cats.receita, -1);
        ajusta(cats.fixas, +1);
        ajusta(sm[ALUGUEL_PROP], +1);
        ajusta(sm[RECEITA_PROP], -1);
      }
    }
  }

  const caixa_ini = ents.reduce((s, e) => s + e.caixa_ini, 0);
  const get = (cen: "orc" | "meta" | "fc") => (k: string) => cats[k][cen];
  const dO = derivar(get("orc"), caixa_ini), dM = derivar(get("meta"), caixa_ini);
  const cxFc = Z().map((_, i) => ents.reduce((s, e) => s + (e.der.caixa.fc[i] ?? 0), 0));
  const dF = derivar(get("fc"), caixa_ini, cxFc);
  const der: Empresa["der"] = {};
  for (const k of ["mb", "ebitda", "ll", "fcl", "caixa"]) der[k] = { orc: dO[k], meta: dM[k], fc: dF[k], real: dF[k].map((v, i) => (fechado[i] ? v : null)) };
  const faltando: Record<number, string[]> = {};
  return { ent: "grupo", nome, tipo: "grupo", dono: "", caixa_ini, caixa_min: ents.reduce((s, e) => s + e.caixa_min, 0), fechado, cats, subs, der, notas: {}, faltando };
}

/** Valor de uma linha (lançável ou calculada) num cenário. */
export function serie(e: Empresa, k: string, cen: Cen): Serie {
  if (e.der[k]) return e.der[k][cen];
  const l = e.cats[k] ?? e.subs.find((s) => s.k === k);
  return l ? l[cen] : Array(12).fill(null);
}
export const total = (s: Serie, k?: string) => (k === "caixa" ? (s[11] ?? null) : s.every((v) => v === null) ? null : sum(s));

/** Último mês com realizado (1–12), ou 0. */
export function ultimoFechado(e: Empresa): number {
  for (let m = 12; m >= 1; m--) if (e.fechado[m - 1]) return m;
  return 0;
}

export type Desvio = { ent: string; nome: string; cat: string; mes: number; real: number; orc: number; desvio: number; dono: string; nota: string };

/** Desvios do realizado contra o orçado, por empresa e linha. Positivo é bom para o lucro. */
export function desviosFn(ents: Empresa[], prem: R[]): Desvio[] {
  const P: R = Object.fromEntries((prem || []).map((p) => [p.id, p]));
  const out: Desvio[] = [];
  for (const e of ents) {
    if (e.tipo === "holding") continue;
    for (let m = 1; m <= 12; m++) {
      if (!e.fechado[m - 1]) continue;
      for (const c of CATS) {
        if (["transf", "emprest", "inic"].includes(c.k)) continue;
        const r = e.cats[c.k].real[m - 1];
        if (r === null) continue;
        const o = e.cats[c.k].orc[m - 1];
        const dk = CATS.find((x) => x.k === c.k)?.dono;
        out.push({ ent: e.ent, nome: e.nome, cat: c.k, mes: m, real: r, orc: o, desvio: r - o, dono: (dk && P[e.ent]?.[dk]) || P[e.ent]?.dono || "", nota: e.notas[`${c.k}_${m}`] ?? "" });
      }
    }
  }
  return out;
}
/** Desvio que pede comentário do dono: perde mais de R$ 20 mil ou mais de 1% da receita no mês. */
export function pedeComentario(d: Desvio, receitaMes: number): boolean {
  return d.desvio < 0 && Math.abs(d.desvio) >= Math.max(20000, Math.abs(receitaMes) * 0.01);
}

/** Semáforo de uma empresa: lucro acumulado no ano contra orçado e meta; sem realizado, olha o caixa. */
export function statusFn(e: Empresa): ["ok" | "warn" | "bad", string] {
  const u = ultimoFechado(e);
  if (u > 0) {
    const ac = (cen: Cen) => e.der.ll[cen].slice(0, u).reduce((s: number, v) => s + (v ?? 0), 0);
    const r = ac("fc"), o = ac("orc"), mt = ac("meta");
    if (r < o) return ["bad", "Lucro abaixo do orçado"];
    if (r < mt) return ["warn", "Lucro entre orçado e meta"];
    return ["ok", "Lucro na meta"];
  }
  const cx = e.der.caixa.fc as number[];
  const min = Math.min(...cx);
  const mes = MESES[cx.indexOf(min)];
  if (min < 0) return ["bad", `Caixa negativo em ${mes}`];
  if (min < e.caixa_min) return ["warn", `Caixa abaixo do mínimo em ${mes}`];
  return ["ok", "Caixa sem aperto"];
}

export const bonusFn = (e: Empresa, cen: Cen) => BONUS_PCT * Math.max(0, (total(e.der.ll[cen]) ?? 0) - (total(e.der.ll.orc) ?? 0));

/* ---------- semanas ---------- */
export function mondayOf(d: Date): Date {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
  return x;
}
export const iso = (d: Date) => d.toISOString().slice(0, 10);

export function semanasFn(ents: Empresa[], sem: R[]): R[] {
  const S: R = {};
  for (const s of sem || []) S[`${s.ent}_${s.semana}`] = s;
  const out: R[] = [];
  const start = mondayOf(new Date(Date.UTC(2027, 0, 1)));
  for (const e of ents) {
    if (e.tipo !== "rest" && e.tipo !== "evento") continue;
    for (let w = 0; w < 53; w++) {
      const d0 = new Date(start.getTime() + w * 7 * 864e5);
      if (d0.getUTCFullYear() > 2027) break;
      let o = 0, mt = 0, mes = 0;
      for (let i = 0; i < 7; i++) {
        const d = new Date(d0.getTime() + i * 864e5);
        if (d.getUTCFullYear() !== 2027) continue;
        const m = d.getUTCMonth(), dim = new Date(Date.UTC(2027, m + 1, 0)).getUTCDate();
        o += e.cats.receita.orc[m] / dim;
        mt += e.cats.receita.meta[m] / dim;
        if (!mes || i === 3) mes = m + 1;
      }
      const k = iso(d0), x = S[`${e.ent}_${k}`], dd = new Date(d0.getTime() + 6 * 864e5);
      const dm = (d: Date) => `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
      out.push({ ent: e.ent, semana: k, rotulo: `${dm(d0)}–${dm(dd)}`, mes, orc_rec: o, meta_rec: mt, real_rec: x && num(x.receita) !== null ? num(x.receita) : null });
    }
  }
  return out;
}

/* ---------- importação do realizado (colar do Excel) ---------- */
export function normNome(s: string): string {
  return String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
export function parseNumBR(s: string): number | null {
  let t = String(s ?? "").trim().replace(/\s|R\$/g, "");
  if (!t || t === "-") return null;
  let neg = false;
  if (/^\(.*\)$/.test(t)) { neg = true; t = t.slice(1, -1); }
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  const n = Number(t);
  return Number.isFinite(n) ? (neg ? -n : n) : null;
}
const APELIDOS: Record<string, string> = {
  "receita bruta": "receita", receita: "receita", faturamento: "receita", vendas: "receita", cmv: "cmv", cmo: "cmo", "mao de obra": "cmo", impostos: "impostos",
  "despesas com marketing": "mkt", marketing: "mkt", "despesas com estrutura": "estrutura", estrutura: "estrutura", "despesas fixas outras": "fixas", "despesas fixas": "fixas",
  "despesas financeiras": "fin", depreciacao: "deprec", "ir e csll": "ir", ir: "ir", capex: "capex", emprestimos: "emprest", amortizacao: "amort", amortizacoes: "amort",
  "mutuos e distribuicoes": "transf", "caixa no fim do mes": "caixa_final", "saldo final": "caixa_final",
};

/**
 * Lê o que foi colado do Excel. Aceita uma linha por conta com 12 colunas de meses (com cabeçalho jan…dez)
 * ou "conta; valor" para um mês só. Custos são gravados negativos.
 */
export function importarFn(texto: string, e: Empresa, mesUnico: number): { meses: Record<number, Record<string, number>>; ok: string[]; ignorados: string[] } {
  const linhas = String(texto ?? "").split(/\r?\n/).map((l) => l.split(/\t|;/).map((c) => c.trim())).filter((l) => l.some((c) => c));
  const idx: Record<string, string> = { ...APELIDOS };
  for (const c of CATS) idx[normNome(c.nome)] = c.k;
  for (const s of e.subs) idx[normNome(s.nome)] = s.k;
  const catDe = (k: string) => (CATS.some((c) => c.k === k) ? k : k.split("_")[0]);
  let cols: number[] | null = null; // posição -> mês
  const meses: Record<number, Record<string, number>> = {};
  const ok: string[] = [], ignorados: string[] = [];
  for (const l of linhas) {
    const mesesCab = l.map((c) => MESES.indexOf(normNome(c).slice(0, 3)));
    if (mesesCab.filter((m) => m >= 0).length >= 2) { cols = mesesCab; continue; }
    const k = idx[normNome(l[0])];
    if (!k) { if (l.slice(1).some((c) => parseNumBR(c) !== null)) ignorados.push(l[0]); continue; }
    const guarda = (m: number, v: number) => {
      const cat = catDe(k);
      const val = k === "caixa_final" ? v : CUSTO.has(cat) ? -Math.abs(v) : v;
      (meses[m] ??= {})[k] = val;
    };
    let achou = false;
    if (cols) l.forEach((c, i) => { const m = cols![i]; const v = parseNumBR(c); if (i > 0 && m >= 0 && v !== null) { guarda(m + 1, v); achou = true; } });
    else { const v = l.slice(1).map(parseNumBR).find((x) => x !== null); if (v != null) { guarda(mesUnico, v); achou = true; } }
    if (achou) ok.push(l[0]);
  }
  return { meses, ok, ignorados };
}

/* ---------- planejador de caixa sem dívida ---------- */
/** `${ent}_${mes}` -> + aporte da holding na empresa, − distribuição da empresa para a holding.
 *  `ponte_${mes}` -> + dinheiro de fora entrando na holding (sócios ou empréstimo curto), − devolução. */
export type Movs = Record<string, number>;
export type Lacuna = { ent: string; mes: number; valor: number };
const PONTE = "ponte";

export function movsParaInic(m: Movs): R[] {
  const out: R[] = [];
  for (const [k, v] of Object.entries(m)) {
    if (!v || Math.abs(v) < 1) continue;
    const i = k.lastIndexOf("_"), ent = k.slice(0, i), mes = Number(k.slice(i + 1));
    const val = Math.round(Math.abs(v));
    const base = { id: `mov_${ent}_${mes}`, tipo: "transferencia", valor_mes: val, inicio: mes, fim: mes, plano: 1 };
    if (ent === PONTE) out.push(v > 0 ? { ...base, nome: "Ponte: entrada de sócios ou empréstimo", ent: "socios", destino: "holding" } : { ...base, nome: "Ponte: devolução", ent: "holding", destino: "socios" });
    else out.push(v > 0 ? { ...base, nome: "Aporte da holding", ent: "holding", destino: ent } : { ...base, nome: "Distribuição para a holding", ent, destino: "holding" });
  }
  return out;
}
export function inicParaMovs(inic: R[]): Movs {
  const m: Movs = {};
  const add = (k: string, v: number) => { m[k] = (m[k] ?? 0) + v; };
  for (const i of inic || []) {
    if (!i.plano || i.tipo !== "transferencia") continue;
    const v = n0(i.valor_mes), mes = n0(i.inicio);
    if (i.ent === "socios") add(`${PONTE}_${mes}`, v);
    else if (i.destino === "socios") add(`${PONTE}_${mes}`, -v);
    else if (i.ent === "holding") add(`${i.destino}_${mes}`, v);
    else add(`${i.ent}_${mes}`, -v);
  }
  return m;
}
/** Saldo em aberto da ponte no fim de cada mês. */
export function ponteSaldo(m: Movs): number[] {
  let s = 0;
  return Z().map((_, i) => (s += m[`${PONTE}_${i + 1}`] ?? 0));
}

const D10 = 10000;
const baixo = (v: number) => Math.floor(v / D10) * D10;
const cima = (v: number) => Math.ceil(v / D10) * D10;

/**
 * Plano sem dívida, mês a mês: quem fica abaixo do caixa mínimo recebe aporte da holding; se a holding não tiver,
 * as empresas com sobra até dezembro distribuem para ela. O que nem assim fecha vira ponte (sócios ou empréstimo curto),
 * devolvida assim que sobrar caixa. Valores em múltiplos de R$ 10 mil.
 */
export function planoSemDividaFn(base: any, prem: R[], inicSemPlano: R[], real: R[], restoPor: "orc" | "meta", cen: "orc" | "meta" | "fc"): { movs: Movs; lacunas: Lacuna[] } {
  const movs: Movs = {};
  const P: R = Object.fromEntries((prem || []).map((p) => [p.id, p]));
  const minDe = (ent: string) => n0(P[ent]?.caixa_min);
  const rodar = () => modeloFn(base, prem, [...inicSemPlano, ...movsParaInic(movs)], real, restoPor);
  const cx = (e: Empresa) => e.der.caixa[cen] as number[];
  const folga = (e: Empresa, m: number) => Math.min(...cx(e).slice(m).map((v) => v - minDe(e.ent)));
  const add = (k: string, v: number) => { movs[k] = (movs[k] ?? 0) + v; };
  const puxar = (ents: Empresa[], m: number, quanto: number, exceto: string) => {
    let tirou = 0;
    const doadores = ents.filter((d) => d.tipo !== "holding" && d.ent !== exceto && baixo(folga(d, m)) >= D10).sort((a, b) => folga(b, m) - folga(a, m));
    for (const d of doadores) {
      if (tirou >= quanto) break;
      const v = Math.min(cima(quanto - tirou), baixo(folga(d, m)));
      if (v < D10) continue;
      add(`${d.ent}_${m + 1}`, -v);
      tirou += v;
    }
    return tirou;
  };
  for (let m = 0; m < 12; m++) {
    for (let guard = 0; guard < 15; guard++) {
      const ents = rodar();
      const hold = ents.find((e) => e.ent === "holding");
      const precisa = ents.filter((e) => e.tipo !== "holding" && cx(e)[m] < minDe(e.ent) - 1).sort((a, b) => cx(a)[m] - minDe(a.ent) - (cx(b)[m] - minDe(b.ent)));
      if (!hold) break;
      if (precisa.length) {
        const e = precisa[0];
        const falta = cima(minDe(e.ent) - cx(e)[m]);
        let tem = Math.max(0, baixo(folga(hold, m)));
        if (tem < falta) tem += puxar(ents, m, falta - tem, e.ent);
        if (tem < falta) add(`${PONTE}_${m + 1}`, falta - tem);
        add(`${e.ent}_${m + 1}`, falta);
        continue;
      }
      // holding abaixo do mínimo dela: traz de quem sobra, senão ponte
      if (cx(hold)[m] < minDe("holding") - 1) {
        const falta = cima(minDe("holding") - cx(hold)[m]);
        const t = puxar(ents, m, falta, "");
        if (t < falta) add(`${PONTE}_${m + 1}`, falta - t);
        continue;
      }
      // devolve a ponte com o que sobrar
      const aberto = ponteSaldo(movs)[m];
      if (aberto > 1) {
        let v = Math.min(aberto, Math.max(0, baixo(folga(hold, m))));
        if (v < aberto) v += puxar(ents, m, aberto - v, "");
        v = Math.min(v, aberto);
        if (v >= D10) { add(`${PONTE}_${m + 1}`, -v); continue; }
      }
      break;
    }
  }
  for (const k of Object.keys(movs)) if (Math.abs(movs[k]) < 1) delete movs[k];
  const lacunas = Z().map((_, i) => ({ ent: PONTE, mes: i + 1, valor: movs[`${PONTE}_${i + 1}`] ?? 0 })).filter((l) => l.valor > 0);
  return { movs, lacunas };
}
