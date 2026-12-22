// Gestão 2027: planning poker das metas. Rodada 1 decide quem é dono de cada meta; rodada 2, quanto ela pesa no bônus de cada dono.
// Funções puras, usadas pela tela do facilitador (admin) e pela votação no celular (pública, sem valores).

import { KPI, LIDERES, type Lider } from "./metas";
export { kpisParaTexto, textoParaKpis } from "./metas";

export type Etapa = "dono" | "peso" | "fim";
export type Sessao = {
  codigo: string;
  casa: string;
  kpis: string[];
  cands: string[];
  etapa: Etapa;
  idx: number;
  rodada: number;
  revelado: boolean;
  donos: Record<string, string[]>;
  pesos: Record<string, number>;
  ativa: boolean;
  aplicado?: boolean;
};
export type Item = { etapa: "dono"; k: string } | { etapa: "peso"; k: string; pessoa: string };
export type Participante = { pid: string; nome: string; votos: Record<string, string> };

export const CARTAS_PESO = [0, 5, 10, 15, 20, 25, 30, 40, 50];
export const NOME_CASA: Record<string, string> = { campos: "Mercearia Campos", mamma: "Mamma Gorda", bambam: "Bam Bam Café", amauri: "Mercearia Amauri", nami: "NAMI" };
const L: Record<string, Lider> = Object.fromEntries(LIDERES.map((l) => [l.id, l]));
export const nomeDe = (id: string) => L[id]?.nome ?? id;
export const papelDe = (id: string) => (L[id]?.time === "socio" ? "Sócio" : L[id]?.papel ?? "");
export const nomeKpi = (k: string) => KPI[k]?.nome ?? k;

/** Quem pode ser dono das metas de uma casa (líderes da casa e sócios) e quais metas entram, a partir do mapa atual. */
export function novaSessao(codigo: string, casa: string, lideres: Lider[]): Sessao {
  const cands = lideres.filter((l) => l.time !== "corp" && l.casas.includes(casa));
  const kpis = Object.keys(KPI).filter((k) => cands.some((l) => l.kpis.some(([x, p]) => x === k && p > 0)));
  const donos = Object.fromEntries(kpis.map((k) => [k, cands.filter((l) => l.kpis.some(([x, p]) => x === k && p > 0)).map((l) => l.id)]));
  return { codigo, casa, kpis, cands: cands.map((l) => l.id), etapa: "dono", idx: 0, rodada: 1, revelado: false, donos, pesos: {}, ativa: true };
}

export function itensFn(s: Sessao): Item[] {
  if (s.etapa === "dono") return s.kpis.map((k) => ({ etapa: "dono", k }));
  return s.kpis.flatMap((k) => (s.donos[k] ?? []).map((pessoa) => ({ etapa: "peso" as const, k, pessoa })));
}
export const itemAtual = (s: Sessao): Item | null => (s.etapa === "fim" ? null : itensFn(s)[s.idx] ?? null);
export const chaveVoto = (s: Sessao) => `${s.etapa}_${s.idx}_${s.rodada}`;
export const chavePeso = (k: string, pessoa: string) => `${k}__${pessoa}`;

/** Votos do item atual. Na rodada 1 o voto é uma lista de ids separada por vírgula; na 2, um número. */
export function votosAtuais(s: Sessao, ps: Participante[]) {
  const ch = chaveVoto(s);
  return ps.filter((p) => p.votos[ch] != null && p.votos[ch] !== "").map((p) => ({ pid: p.pid, nome: p.nome, v: p.votos[ch] }));
}

export function resumoDono(s: Sessao, votos: { nome: string; v: string }[]) {
  const n = votos.length;
  const linhas = s.cands
    .map((id) => {
      const quem = votos.filter((x) => x.v.split(",").includes(id)).map((x) => x.nome);
      return { id, nome: nomeDe(id), quem, pct: n ? quem.length / n : 0 };
    })
    .sort((a, b) => b.quem.length - a.quem.length);
  const nenhum = votos.filter((x) => x.v === "ninguem").map((x) => x.nome);
  const top = linhas[0]?.quem.length ?? 0;
  // sugestão: quem teve metade dos votos ou mais; se ninguém, o mais votado
  const sugeridos = n ? linhas.filter((l) => l.pct >= 0.5 || (top > 0 && l.quem.length === top && linhas.every((x) => x.pct < 0.5))).map((l) => l.id) : [];
  const consenso = n > 0 && linhas.every((l) => l.quem.length === 0 || l.quem.length === n);
  return { linhas, nenhum, sugeridos, consenso };
}

export function resumoPeso(votos: { nome: string; v: string }[]) {
  const vs = votos.map((x) => ({ nome: x.nome, v: Number(x.v) })).filter((x) => Number.isFinite(x.v)).sort((a, b) => a.v - b.v);
  if (!vs.length) return { vs, mediana: null, min: null, max: null, consenso: false, divergente: false };
  const m = vs.length % 2 ? vs[(vs.length - 1) / 2].v : (vs[vs.length / 2 - 1].v + vs[vs.length / 2].v) / 2;
  const mediana = Math.round(m / 5) * 5;
  const min = vs[0].v, max = vs[vs.length - 1].v;
  return { vs, mediana, min, max, consenso: min === max, divergente: max - min >= 15 };
}

/** Converte os pesos votados em pesos que somam 100 para cada pessoa (múltiplos de 5). */
export function normalizar(ws: [string, number][]): [string, number][] {
  const pos = ws.filter(([, w]) => w > 0);
  const s = pos.reduce((a, [, w]) => a + w, 0);
  if (!s) return [];
  const r = pos.map(([k, w]) => [k, Math.max(5, Math.round((w / s) * 20) * 5)] as [string, number]);
  let dif = 100 - r.reduce((a, [, w]) => a + w, 0);
  r.sort((a, b) => b[1] - a[1]);
  for (let i = 0; dif !== 0 && i < 200; i++) {
    const j = i % r.length;
    if (dif > 0) { r[j][1] += 5; dif -= 5; } else if (r[j][1] > 5) { r[j][1] -= 5; dif += 5; }
  }
  return r;
}

/** Resultado por pessoa: pesos novos (somam 100) ao lado dos atuais. Só entra quem é dono de pelo menos uma meta. */
export function resultadoFn(s: Sessao, lideres: Lider[]) {
  const by: Record<string, Lider> = Object.fromEntries(lideres.map((l) => [l.id, l]));
  return s.cands.map((id) => {
    const brutos = s.kpis.filter((k) => (s.donos[k] ?? []).includes(id)).map((k) => [k, s.pesos[chavePeso(k, id)] ?? 0] as [string, number]);
    const novos = normalizar(brutos);
    const atuais = (by[id]?.kpis ?? []).filter(([, p]) => p > 0);
    // metas que a pessoa tem fora desta casa (ex.: Rosilene em três casas) continuam como estavam
    return { id, nome: nomeDe(id), papel: papelDe(id), novos, atuais, semDono: brutos.length === 0, faltaPeso: brutos.some(([, w]) => w === 0) };
  });
}
