// Gestão 2027: ficha individual da calibragem. Só os dados da própria pessoa, sem caixa, sem bônus em reais e sem lucro da casa (Erich, 23/12).

import { modeloFn } from "./calc";
import { KPI, lideresFn, notasFn, textoParaKpis } from "./metas";
import { DESAFIO, EXPLICA, acoesDe, aberturaDe, diaADia, frequencia, liderancaDe, type Abertura, type Lideranca } from "./material";
import metasBi from "./metas_bi.json";

type R = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export type Docs = { premissas: R[]; iniciativas: R[]; real_mes: R[] };

export const NOMES_CASA: Record<string, string> = { campos: "Mercearia Campos", amauri: "Mercearia Amauri", mamma: "Mamma Gorda", nami: "NAMI", bambam: "Bam Bam Café", casa_amauri: "Eventos SP", catering: "Eventos Campos" };

export type FichaMeta = { k: string; nome: string; explica: string; peso: number; piso: string; alvo: string; frequencia: string };
export type Ficha = { id: string; nome: string; papel: string; casas: string[]; abertura: Abertura; lideranca: Lideranca; desafio: string; diaADia: string[]; acoes: string[]; metas: FichaMeta[]; proposta: { pesos: Record<string, number>; obs: string; em: string } | null };

const nf = (d: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: d, minimumFractionDigits: d });
const reais = (v: number) => (Math.abs(v) >= 1e6 ? `R$ ${nf(1).format(v / 1e6)} mi` : Math.abs(v) >= 1e3 ? `R$ ${nf(0).format(v / 1e3)} mil` : `R$ ${nf(0).format(v)}`);
const escondido = (k: string) => k === "lucro" || k === "margem";
function fmt(k: string, v: number | null, alvo: boolean): string {
  if (escondido(k)) return alvo ? "acima do orçado" : "o orçado da casa";
  const d = KPI[k];
  if (v == null || !d) return "a definir";
  return d.unid === "rs" ? reais(v) : d.unid === "pct" ? `${nf(1).format(v * 100)}%` : nf(0).format(v);
}

export function fichaFn(base: unknown, docs: Docs, id: string): Ficha | null {
  const lideres = lideresFn(docs.premissas);
  const l = lideres.find((x) => x.id === id);
  if (!l) return null;
  const ents = modeloFn(base as never, docs.premissas, docs.iniciativas, docs.real_mes, "orc");
  const views = Object.fromEntries(ents.map((e) => [e.ent, e]));
  const kpiReal = docs.real_mes.filter((r) => r.tipo === "kpi");
  const n = notasFn([l], views, metasBi, kpiReal)[0];
  const nomeMeta = (k: string) => { const esc = l.kpis.find(([x]) => x === k)?.[2]; return esc ? `${KPI[k].nome} (${esc.map((c) => NOMES_CASA[c] ?? c).join(", ")})` : KPI[k].nome; };
  const metas = [...n.linhas].sort((a, b) => b.peso - a.peso).map((x) => ({ k: x.k, nome: nomeMeta(x.k), explica: EXPLICA[x.k] ?? "", peso: x.peso, piso: fmt(x.k, x.piso, false), alvo: fmt(x.k, x.meta, true), frequencia: frequencia(x.k) }));
  const o = docs.premissas.find((p) => p.id === `lider_${id}`);
  const prop = typeof o?.proposta === "string" && o.proposta ? textoParaKpis(o.proposta) : null;
  return {
    id, nome: l.nome, papel: l.papel.replace(/^Metria/i, "Maître"), casas: l.casas.map((c) => NOMES_CASA[c]).filter(Boolean),
    abertura: aberturaDe(l), lideranca: liderancaDe(l), desafio: DESAFIO[l.id] ?? "", diaADia: diaADia(l),
    acoes: acoesDe(l, docs.premissas).itens.map((t) => t.replace(/ · (COMEX 22\/12|sugestão)$/, "")),
    metas,
    proposta: prop ? { pesos: Object.fromEntries(prop.map((t) => [t[0], t[1]])), obs: String(o?.proposta_obs ?? ""), em: String(o?.proposta_em ?? "") } : null,
  };
}

/** Lista de pesos validada contra as metas da pessoa: só as metas dela, inteiros de 0 a 100, soma 100. */
export function validarPesos(f: Ficha, pesos: Record<string, unknown>): string | null {
  const ks = f.metas.map((m) => m.k);
  if (Object.keys(pesos).some((k) => !ks.includes(k))) return "Meta desconhecida.";
  let soma = 0;
  for (const k of ks) { const v = Number(pesos[k] ?? 0); if (!Number.isInteger(v) || v < 0 || v > 100) return "Peso inválido."; soma += v; }
  return soma === 100 ? null : "Os pesos precisam somar 100.";
}
