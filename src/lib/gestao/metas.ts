/* eslint-disable @typescript-eslint/no-explicit-any */
// Gestão 2027: mapa de metas por líder, notas e bônus.
// Metas financeiras vêm do painel (piso = orçado, alvo = meta). As outras vêm do mapa do BI.

import type { Empresa } from "./calc";

type R = Record<string, any>;

export type KpiDef = { k: string; nome: string; unid: "rs" | "pct" | "pts" | "n"; melhor: "maior" | "menor"; fonte: "auto" | "manual"; acum?: boolean; escopo?: "casa" | "grupo" | "ch" | "regiao"; ajuda?: string };
export const KPIS: KpiDef[] = [
  { k: "fat", nome: "Faturamento", unid: "rs", melhor: "maior", fonte: "auto" },
  { k: "lucro", nome: "Lucro líquido", unid: "rs", melhor: "maior", fonte: "auto" },
  { k: "cmv", nome: "CMV", unid: "pct", melhor: "menor", fonte: "auto" },
  { k: "cmo", nome: "CMO", unid: "pct", melhor: "menor", fonte: "auto" },
  { k: "prime", nome: "Prime cost (CMV + CMO)", unid: "pct", melhor: "menor", fonte: "auto" },
  { k: "desp", nome: "Estrutura e fixas", unid: "pct", melhor: "menor", fonte: "auto" },
  { k: "estrutura", nome: "Estrutura", unid: "pct", melhor: "menor", fonte: "auto" },
  { k: "fixas", nome: "Fixas", unid: "pct", melhor: "menor", fonte: "auto" },
  { k: "lucro_regiao", nome: "Lucro do grupo Campos", unid: "rs", melhor: "maior", fonte: "auto" },
  { k: "margem", nome: "Margem líquida", unid: "pct", melhor: "maior", fonte: "auto" },
  { k: "imp", nome: "Alíquota efetiva de imposto", unid: "pct", melhor: "menor", fonte: "auto" },
  { k: "r_comida", nome: "Risposta: comida", unid: "pts", melhor: "maior", fonte: "manual" },
  { k: "r_servico", nome: "Risposta: serviço", unid: "pts", melhor: "maior", fonte: "manual" },
  { k: "r_ambiente", nome: "Risposta: ambiente", unid: "pts", melhor: "maior", fonte: "manual" },
  { k: "nps", nome: "NPS", unid: "pts", melhor: "maior", fonte: "manual" },
  { k: "nutri", nome: "Nota da nutricionista", unid: "pts", melhor: "maior", fonte: "manual" },
  { k: "acur", nome: "Acuracidade de estoque", unid: "pct", melhor: "maior", fonte: "manual" },
  { k: "ficha", nome: "Itens com ficha técnica", unid: "pct", melhor: "maior", fonte: "manual" },
  { k: "quadro", nome: "Quadro real × aprovado", unid: "pct", melhor: "maior", fonte: "manual" },
  { k: "extras", nome: "Extras", unid: "pct", melhor: "menor", fonte: "manual", ajuda: "% do faturamento" },
  { k: "dobras", nome: "Dobras", unid: "pct", melhor: "menor", fonte: "manual", ajuda: "% do faturamento" },
  { k: "rescisoes", nome: "Rescisões", unid: "pct", melhor: "menor", fonte: "manual", ajuda: "% do faturamento" },
  { k: "ch_receita", nome: "Eventos: receita", unid: "rs", melhor: "maior", fonte: "manual", escopo: "ch" },
  { k: "garcom_venda", nome: "Garçons na meta de venda", unid: "pct", melhor: "maior", fonte: "manual", ajuda: "% dos garçons que bateram a meta individual de venda" },
  { k: "garcom_nps", nome: "Garçons na meta de NPS", unid: "pct", melhor: "maior", fonte: "manual", ajuda: "% dos garçons com NPS individual na meta" },
  { k: "acess", nome: "Receitas acessórias", unid: "rs", melhor: "maior", fonte: "manual", escopo: "regiao", ajuda: "novos negócios, patrocínios, eventos fora das casas e parcerias que entraram no mês" },
  { k: "ch_eventos", nome: "Eventos: quantos no ano", unid: "n", melhor: "maior", fonte: "manual", escopo: "ch", acum: true, ajuda: "acumulado no ano" },
  { k: "ch_ocup", nome: "Eventos: ocupação do espaço", unid: "pct", melhor: "maior", fonte: "manual", escopo: "ch", acum: true, ajuda: "dias ocupados no ano ÷ 365, acumulado" },
  { k: "ch_ticket", nome: "Eventos: ticket médio", unid: "rs", melhor: "maior", fonte: "manual", escopo: "ch", acum: true, ajuda: "média do ano" },
  { k: "ch_vazios", nome: "Eventos: meses sem evento", unid: "n", melhor: "menor", fonte: "manual", escopo: "ch", acum: true, ajuda: "acumulado no ano" },
  { k: "ch_energia", nome: "Eventos: energia cobrada", unid: "pct", melhor: "maior", fonte: "manual", escopo: "ch", ajuda: "% da locação" },
  { k: "ch_top3", nome: "Eventos: peso dos 3 maiores eventos", unid: "pct", melhor: "menor", fonte: "manual", escopo: "ch", acum: true, ajuda: "% da receita do ano" },
  { k: "ch_publico", nome: "Eventos: com público estimado", unid: "pct", melhor: "maior", fonte: "manual", escopo: "ch" },
  { k: "ch_merc", nome: "Eventos: dentro do restaurante", unid: "rs", melhor: "maior", fonte: "manual", escopo: "ch", acum: true, ajuda: "R$ acumulado no ano" },
  { k: "ch_margem", nome: "Eventos: margem", unid: "pct", melhor: "maior", fonte: "manual", escopo: "ch" },
  { k: "painel_d5", nome: "Realizado no painel até o dia 5", unid: "pct", melhor: "maior", fonte: "manual", escopo: "grupo", ajuda: "100% se fechou no prazo" },
  { k: "obrig", nome: "Obrigações fiscais em dia", unid: "pct", melhor: "maior", fonte: "manual", escopo: "grupo", ajuda: "% das guias e entregas no prazo" },
];
export const KPI: Record<string, KpiDef> = Object.fromEntries(KPIS.map((k) => [k.k, k]));

/** Meta, peso e, se a meta vale só para parte das casas da pessoa, quais casas. */
export type KpiPeso = [string, number] | [string, number, string[]];
export type Lider = { id: string; nome: string; papel: string; time: "casa" | "corp" | "socio"; casas: string[]; cota: number; kpis: KpiPeso[]; diferido?: number; parte?: number };
/** Casas em que a meta é medida para a pessoa. */
export const escopoDe = (l: Lider, k: string) => (l.kpis.find(([x]) => x === k)?.[2] as string[] | undefined) ?? l.casas;

export const CAMPOS_REGIAO = ["campos", "mamma", "bambam", "catering"];
const METRIA: [string, number][] = [["fat", 30], ["lucro", 20], ["r_servico", 15], ["nps", 10], ["cmo", 10], ["extras", 10], ["r_ambiente", 5]];
const CHEF: [string, number][] = [["cmv", 30], ["r_comida", 20], ["ficha", 15], ["nutri", 15], ["lucro", 10], ["extras", 10]];
const SOCIO: [string, number][] = [["lucro", 40], ["fat", 20], ["prime", 15], ["nps", 10], ["acess", 15]];

/** Receitas acessórias por região (meta especial dos sócios, proposta de 23/12). Campos Hall fica de fora: já é meta própria (ch_receita). */
export const ACESS_REGIAO: Record<string, { nome: string; casa: string; meta: number | null; inclui: string }> = {
  acess_sp: { nome: "São Paulo", casa: "amauri", meta: 1800000, inclui: "Eventos SP (Casa Amauri e Quintal), delivery, patrocínios e parcerias em SP" },
  acess_campos: { nome: "Campos do Jordão", casa: "campos", meta: 2000000, inclui: "RPE Catering, patrocínios (Festival de Inverno, bebidas) e parcerias em Campos" },
  acess_buzios: { nome: "Búzios", casa: "nami", meta: null, inclui: "eventos, patrocínios e parcerias em Búzios (meta a definir)" },
};

export const LIDERES: Lider[] = [
  // Mercearia Campos
  { id: "michel", nome: "Michel", papel: "Metria", time: "casa", casas: ["campos"], cota: 0.225, kpis: METRIA },
  { id: "daniel", nome: "Daniel", papel: "Metria", time: "casa", casas: ["campos"], cota: 0.225, kpis: METRIA },
  { id: "edinho", nome: "Edinho", papel: "Chef", time: "casa", casas: ["campos"], cota: 0.225, kpis: CHEF },
  { id: "mikael", nome: "Mikael", papel: "Chef", time: "casa", casas: ["campos"], cota: 0.225, kpis: CHEF },
  { id: "rosilene", nome: "Rosilene", papel: "Estoque e compras de Campos", time: "casa", casas: ["campos", "mamma", "bambam"], cota: 0.1, kpis: [["cmv", 35], ["acur", 30], ["ficha", 15], ["lucro", 20]] },
  // Mamma Gorda
  { id: "vinicius", nome: "Vinicius", papel: "Metria", time: "casa", casas: ["mamma"], cota: 0.45, kpis: METRIA },
  { id: "chico", nome: "Chico", papel: "Chef", time: "casa", casas: ["mamma"], cota: 0.45, kpis: CHEF },
  // Bam Bam
  { id: "igor", nome: "Igor", papel: "Metria (e cozinha)", time: "casa", casas: ["bambam"], cota: 0.9, kpis: [["fat", 25], ["lucro", 20], ["cmv", 15], ["r_servico", 10], ["r_comida", 10], ["nps", 10], ["extras", 10]] },
  // Mercearia Amauri
  { id: "marcio", nome: "Marcio", papel: "Metria", time: "casa", casas: ["amauri"], cota: 0.25, kpis: METRIA },
  { id: "claudio", nome: "Claudio", papel: "Metria", time: "casa", casas: ["amauri"], cota: 0.25, kpis: METRIA },
  { id: "ju", nome: "Ju", papel: "Chef", time: "casa", casas: ["amauri"], cota: 0.125, kpis: CHEF },
  { id: "ernani", nome: "Ernani", papel: "Chef", time: "casa", casas: ["amauri"], cota: 0.125, kpis: CHEF },
  { id: "claudi", nome: "Claudi", papel: "Chef", time: "casa", casas: ["amauri"], cota: 0.125, kpis: CHEF },
  { id: "dani", nome: "Dani", papel: "Chef", time: "casa", casas: ["amauri"], cota: 0.125, kpis: CHEF },
  // NAMI
  { id: "luciano", nome: "Luciano", papel: "Metria", time: "casa", casas: ["nami"], cota: 0.5, kpis: METRIA },
  { id: "mauro", nome: "Mauro", papel: "Chef", time: "casa", casas: ["nami"], cota: 0.5, kpis: CHEF },
  // Corporativo (pool do grupo)
  { id: "deise", nome: "Deise", papel: "Financeiro", time: "corp", casas: [], cota: 0.25, kpis: [["lucro", 50], ["prime", 25], ["fat", 25]] },
  { id: "rosiane", nome: "Rosiane", papel: "Fiscal", time: "corp", casas: [], cota: 0.25, kpis: [["imp", 70], ["lucro", 30]] },
  { id: "marilia", nome: "Marilia", papel: "RH", time: "corp", casas: [], cota: 0.2, kpis: [["quadro", 25], ["cmo", 25], ["extras", 20], ["dobras", 15], ["rescisoes", 15]] },
  { id: "wesley", nome: "Wesley", papel: "BI e tecnologia", time: "corp", casas: [], cota: 0.15, kpis: [["ficha", 35], ["acur", 35], ["fat", 30]] },
  { id: "isabela", nome: "Isabela", papel: "Marketing", time: "corp", casas: [], cota: 0.15, kpis: [["fat", 45], ["nps", 30], ["r_ambiente", 25]] },
  // Sócios (pool extra da região, metade diferida)
  { id: "luiz", nome: "Luiz", papel: "Sócio, São Paulo", time: "socio", casas: ["amauri", "casa_amauri"], cota: 1, kpis: SOCIO, diferido: 0.5 },
  { id: "joao", nome: "João", papel: "Sócio, Búzios", time: "socio", casas: ["nami"], cota: 1, kpis: SOCIO, diferido: 0.5 },
  { id: "felipe", nome: "Felipe", papel: "Sócio, Campos", time: "socio", casas: CAMPOS_REGIAO, cota: 0.5, kpis: [["lucro", 50], ["fat", 30], ["ch_receita", 10], ["prime", 10]], diferido: 0.5 },
  { id: "bruno", nome: "Bruno", papel: "Sócio, Campos", time: "socio", casas: CAMPOS_REGIAO, cota: 0.5, kpis: [["lucro", 50], ["prime", 25], ["desp", 15], ["fat", 10]], diferido: 0.5 },
];

/** As três formas de dividir Campos entre Felipe e Bruno. */
export const OPCOES_CAMPOS: { k: "A" | "B" | "C" | "D"; nome: string; resumo: string; felipe: Partial<Lider>; bruno: Partial<Lider> }[] = [
  {
    k: "D", nome: "Dono por casa, metas da região", resumo: "Felipe é dono do resultado da Mercearia Campos; Bruno de Mamma, Bam Bam, Campos Hall e Catering. Nas casas todas, Felipe responde por vendas, experiência, rescisões e quadro, e Bruno por qualidade, eficiência e custo. Os dois têm peso de sócio no bônus das quatro operações de Campos, então ganham juntos quando o grupo vai bem.",
    felipe: { casas: CAMPOS_REGIAO, cota: 0.5, kpis: [["lucro", 30, ["campos"]], ["fat", 20], ["nps", 15], ["acess", 10], ["r_servico", 10], ["rescisoes", 10], ["quadro", 5]] },
    bruno: { casas: CAMPOS_REGIAO, cota: 0.5, kpis: [["lucro", 35, ["mamma", "bambam", "catering"]], ["prime", 20], ["fat", 10, ["catering"]], ["r_comida", 10], ["nutri", 10], ["acur", 10], ["cmo", 5]] },
  },
  {
    k: "C", nome: "Donos juntos, com pesos", resumo: "Metade da nota é o lucro de Campos, igual para os dois. A outra metade puxa Felipe para vendas e Bruno para custos. O pool é dividido meio a meio.",
    felipe: { casas: CAMPOS_REGIAO, cota: 0.5, kpis: [["lucro", 45], ["fat", 20], ["acess", 15], ["ch_receita", 10], ["prime", 10]] },
    bruno: { casas: CAMPOS_REGIAO, cota: 0.5, kpis: [["lucro", 45], ["prime", 25], ["desp", 15], ["acess", 10], ["fat", 5]] },
  },
  {
    k: "A", nome: "Cada um dono de casas", resumo: "Felipe fica com a Mercearia Campos e os eventos; Bruno com Mamma Gorda e Bam Bam. Cada um recebe pelo excedente das próprias casas.",
    felipe: { casas: ["campos", "catering"], cota: 1, kpis: [["lucro", 45], ["fat", 20], ["ch_receita", 20], ["acess", 15]] },
    bruno: { casas: ["mamma", "bambam"], cota: 1, kpis: [["lucro", 50], ["fat", 20], ["prime", 20], ["acess", 10]] },
  },
  {
    k: "B", nome: "Divididos por metas", resumo: "Os dois respondem por todas as casas de Campos. Felipe só por receitas e experiência; Bruno só por custos e margem.",
    felipe: { casas: CAMPOS_REGIAO, cota: 0.5, kpis: [["fat", 40], ["acess", 20], ["ch_receita", 15], ["nps", 15], ["r_servico", 10]] },
    bruno: { casas: CAMPOS_REGIAO, cota: 0.5, kpis: [["prime", 40], ["desp", 20], ["lucro", 15], ["acur", 15], ["acess", 10]] },
  },
];

// Erich (23/12): 20% do lucro acima do orçado de cada operação forma o pool total, que paga todos os que participam dela
export const POOL = 0.2;
/** Peso de cada pessoa no pool de cada operação de que participa (sugestão de 23/12, editável). */
export const PARTE_PADRAO = { socio: 3, gerente: 2, demais: 1, corp: 0.5 };
export const parteDe = (l: Lider) => l.parte ?? (l.time === "socio" ? PARTE_PADRAO.socio : l.time === "corp" ? PARTE_PADRAO.corp : /^metria/i.test(l.papel) ? PARTE_PADRAO.gerente : PARTE_PADRAO.demais);
// metas que saíram do quadro (Erich, 23/12)
export const REMOVIDAS = ["estrutura", "fixas", "desp", "lucro_regiao", "garcom_venda", "garcom_nps", "painel_d5", "obrig", "ch_eventos", "ch_ocup", "ch_ticket", "ch_vazios", "ch_energia", "ch_top3", "ch_publico", "ch_merc", "ch_margem", "ch_receita"];
/** Tira as metas que saíram e reescala as que ficam para somarem o mesmo total. */
function semRemovidas(ks: KpiPeso[]): KpiPeso[] {
  const fica = ks.filter(([k]) => !REMOVIDAS.includes(k));
  if (fica.length === ks.length || !fica.length) return fica;
  const tot0 = ks.reduce((a, t) => a + t[1], 0), tot1 = fica.reduce((a, t) => a + t[1], 0);
  const out = fica.map((t) => { const p = Math.round((t[1] * tot0) / tot1 / 5) * 5 || 5; return (t[2] ? [t[0], p, t[2]] : [t[0], p]) as KpiPeso; });
  const dif = tot0 - out.reduce((a, t) => a + t[1], 0);
  out[0] = (out[0][2] ? [out[0][0], out[0][1] + dif, out[0][2]] : [out[0][0], out[0][1] + dif]) as KpiPeso;
  return out;
}
/** Operações de que a pessoa participa no pool: corporativo em todas. */
export const operacoesDe = (l: Lider) => (l.time === "corp" ? RESTAURANTES : l.casas);
export const TETO_SALARIOS = 3;
const RESTAURANTES = ["campos", "amauri", "mamma", "nami", "bambam", "casa_amauri", "catering"];

/** Aplica ajustes salvos (pesos, cota, salário) e a opção escolhida para Felipe e Bruno. */
export function lideresFn(prem: R[]): (Lider & { salario: number })[] {
  const P: R = Object.fromEntries((prem || []).map((p) => [p.id, p]));
  const opc = OPCOES_CAMPOS.find((o) => o.k === P.socios_campos?.opcao) ?? OPCOES_CAMPOS[0];
  return LIDERES.map((l) => {
    let x: Lider = { ...l };
    if (l.id === "felipe") x = { ...x, ...opc.felipe } as Lider;
    if (l.id === "bruno") x = { ...x, ...opc.bruno } as Lider;
    const o = P[`lider_${l.id}`];
    if (o) {
      if (typeof o.kpis === "string" && o.kpis.trim()) x = { ...x, kpis: textoParaKpis(o.kpis) };
      x = { ...x, cota: typeof o.cota === "number" ? o.cota : x.cota, kpis: x.kpis.map((t) => [t[0], typeof o[`peso_${t[0]}`] === "number" ? o[`peso_${t[0]}`] : t[1], ...(t[2] ? [t[2]] : [])] as KpiPeso) };
    }
    return { ...x, kpis: semRemovidas(x.kpis), parte: typeof o?.parte === "number" ? o.parte : x.parte, salario: Number(o?.salario ?? 0) || 0 };
  });
}

/** Lista de pesos salva no painel: "lucro:30@campos,fat:15". */
export function kpisParaTexto(ks: KpiPeso[]): string {
  return ks.map((t) => `${t[0]}:${t[1]}${t[2] ? "@" + t[2].join("|") : ""}`).join(",");
}
export function textoParaKpis(txt: string): KpiPeso[] {
  return txt.split(",").map((p) => p.trim()).filter(Boolean).flatMap((p) => {
    const [kp, esc] = p.split("@");
    const [k, v] = kp.split(":");
    const n = Number(v);
    if (!KPI[k] || !Number.isFinite(n) || n <= 0) return [];
    return [esc ? [k, n, esc.split("|").filter(Boolean)] : [k, n]] as KpiPeso[];
  });
}

type Cen = "fc" | "meta";
const tot = (s: (number | null)[]) => s.reduce((a: number, v) => a + (v ?? 0), 0);

/** Unidades de eventos: a entidade do DRE e a chave das metas lançadas. */
export const UNIDADE_EV: Record<string, string> = { catering: "campos_hall", casa_amauri: "eventos_sp" };
export const EH_EVENTO = (casa: string) => casa in UNIDADE_EV;
const unidadeEv = (casas: string[]) => (casas.includes("casa_amauri") && !casas.includes("catering") ? "eventos_sp" : "campos_hall");

/** Meta, piso e realizado (ano projetado) de um KPI para um conjunto de casas. */
export function kpiValor(k: string, casas: string[], views: Record<string, Empresa>, bi: R, kpiReal: R[]): { meta: number | null; piso: number | null; real: number | null; meses: number } {
  const d = KPI[k];
  if (!d) return { meta: null, piso: null, real: null, meses: 0 };
  const es = (casas.length ? casas : RESTAURANTES).map((c) => views[c]).filter(Boolean);
  if (d.fonte === "auto") {
    const s = (cat: string, cen: "orc" | "meta" | "fc") => es.reduce((a, e) => a + tot(cat === "ll" ? e.der.ll[cen] : e.cats[cat][cen]), 0);
    const rec = (cen: "orc" | "meta" | "fc") => s("receita", cen);
    if (k === "fat") return { meta: rec("meta"), piso: rec("orc"), real: rec("fc"), meses: 12 };
    if (k === "lucro" || k === "lucro_regiao") return { meta: s("ll", "meta"), piso: s("ll", "orc"), real: s("ll", "fc"), meses: 12 };
    if (k === "margem") {
      const m = (cen: "orc" | "meta" | "fc") => (rec(cen) ? s("ll", cen) / rec(cen) : null);
      const meta = m("meta"), orc = m("orc");
      return { meta, piso: meta != null && orc != null ? (meta - orc < 0.002 ? meta - 0.01 : orc) : null, real: m("fc"), meses: 12 };
    }
    const cats = k === "prime" ? ["cmv", "cmo"] : k === "desp" ? ["estrutura", "fixas"] : k === "imp" ? ["impostos"] : [k];
    const p = (cen: "orc" | "meta" | "fc") => (rec(cen) ? -cats.reduce((a, c) => a + s(c, cen), 0) / rec(cen) : null);
    const meta = p("meta"), orc = p("orc");
    const piso = meta != null && orc != null ? (orc - meta < 0.002 ? meta + 0.01 : orc) : null;
    return { meta, piso, real: p("fc"), meses: 12 };
  }
  // manual: metas do BI e realizado lançado no painel
  const u = unidadeEv(casas);
  const escopo = d.escopo === "ch" ? [u] : d.escopo === "grupo" ? ["grupo"] : casas.length ? casas.map((c) => UNIDADE_EV[c] ?? c).filter((c) => bi.casas[c]) : ["grupo"];
  const regs = (kpiReal || []).filter((r) => escopo.includes(r.casa) && r[k] != null && r[k] !== "");
  if (k === "acess") {
    const regs2 = Object.entries(ACESS_REGIAO).filter(([, r]) => (casas.length ? casas : RESTAURANTES).includes(r.casa));
    const metaAno = regs2.reduce((a, [, r]) => a + (r.meta ?? 0), 0);
    if (!metaAno) return { meta: null, piso: null, real: null, meses: 0 };
    const rr = (kpiReal || []).filter((r) => regs2.some(([id]) => id === r.casa) && r.acess != null && r.acess !== "");
    const ms = Array.from(new Set(rr.map((r) => Number(r.mes))));
    const f = ms.length ? ms.length / 12 : 1;
    return { meta: metaAno * f, piso: metaAno * f * 0.7, real: rr.length ? rr.reduce((a, r) => a + Number(r.acess), 0) : null, meses: ms.length };
  }
  if (k === "ch_receita") {
    const b = bi.casas[u]?.ch_receita;
    if (!b) return { meta: null, piso: null, real: null, meses: 0 };
    const ms = Array.from(new Set(regs.map((r) => Number(r.mes))));
    const pisoM = ms.reduce((a, m) => a + b.m[m - 1], 0), f = b.meta_ano / b.ano;
    return ms.length ? { meta: pisoM * f, piso: pisoM, real: regs.reduce((a, r) => a + Number(r[k]), 0), meses: ms.length } : { meta: b.meta_ano, piso: b.ano, real: null, meses: 0 };
  }
  if (d.escopo === "ch" && k !== "ch_receita") {
    const b = bi.casas[u]?.[k];
    if (!b || typeof b.ano !== "number") return { meta: null, piso: null, real: null, meses: 0 };
    const ordenados = [...regs].sort((a, c) => Number(a.mes) - Number(c.mes));
    const real = !ordenados.length ? null : d.acum ? Number(ordenados[ordenados.length - 1][k]) : ordenados.reduce((a, r) => a + Number(r[k]), 0) / ordenados.length;
    return { meta: b.ano, piso: b.piso, real, meses: new Set(regs.map((r) => Number(r.mes))).size };
  }
  let meta: number | null = null;
  if (d.escopo === "grupo") meta = 1;
  else {
    const ms = escopo.map((c) => bi.casas[c]?.[k]?.ano).filter((v: any) => typeof v === "number");
    meta = ms.length ? ms.reduce((a: number, v: number) => a + v, 0) / ms.length : null;
  }
  if (meta == null) return { meta: null, piso: null, real: null, meses: 0 };
  const piso = d.k === "painel_d5" ? 0.5 : d.k === "obrig" ? 0.9 : d.unid === "pts" ? meta - 5 : d.melhor === "maior" ? meta - 0.05 : meta === 0 ? 0.005 : meta * 1.5;
  const real = regs.length ? regs.reduce((a, r) => a + Number(r[k]), 0) / regs.length : null;
  return { meta, piso, real, meses: new Set(regs.map((r) => Number(r.mes))).size };
}

/** Pontos de 0 a 100 (até 120 em faturamento, lucro e Campos Hall acima da meta). */
export function pontos(k: string, v: { meta: number | null; piso: number | null; real: number | null }): number | null {
  const d = KPI[k];
  const { meta, piso, real } = v;
  if (meta == null || piso == null || real == null) return null;
  const sobe = d.melhor === "maior";
  const faixa = Math.abs(meta - piso) || 1e-9;
  const ganho = sobe ? real - meta : meta - real;
  if (ganho >= 0) return d.unid === "rs" ? Math.min(120, 100 + (20 * ganho) / faixa) : 100;
  const falta = sobe ? real - piso : piso - real;
  if (falta <= 0) return 0;
  return Math.max(0, Math.min(100, (100 * falta) / faixa));
}

export type Nota = { lider: Lider & { salario: number }; linhas: { k: string; peso: number; meta: number | null; piso: number | null; real: number | null; pts: number | null; meses: number }[]; nota: number | null; medido: number; pool: Record<Cen, number>; bonus: Record<Cen, number>; teto: number | null };

/** Regiões da trava do bônus (Erich, 23/12): uma operação só paga se a região dela fechar acima do orçado e com caixa. */
export const REGIOES: Record<string, { nome: string; ops: string[] }> = {
  campos: { nome: "Campos do Jordão", ops: ["campos", "mamma", "bambam", "catering"] },
  sp: { nome: "São Paulo", ops: ["amauri", "casa_amauri"] },
  buzios: { nome: "Búzios", ops: ["nami"] },
};
export const regiaoDe = (op: string) => Object.keys(REGIOES).find((r) => REGIOES[r].ops.includes(op)) ?? "";
export type TravaCfg = { lucro: boolean; caixa: boolean };
export const travaCfgDe = (prem: R[]): TravaCfg => { const t = (prem || []).find((p) => p.id === "bonus_trava"); return { lucro: t?.lucro !== false, caixa: t?.caixa !== false }; };
export type Trava = { ok: boolean; motivo: string; lucro: number; orcado: number; caixaFim: number; minimo: number; pool: number };

/**
 * Trava por região. Lucro: a soma do lucro da região passa do orçado somado.
 * Caixa (sugestão): o caixa da região em dezembro, já descontado o bônus dela, fica acima do caixa mínimo somado das empresas.
 * `ajuste` troca o lucro de uma operação (para o simulador).
 */
export function travaFn(regiao: string, views: Record<string, Empresa>, cen: Cen, cfg: TravaCfg, ajuste?: { op: string; lucro: number }): Trava {
  const es = REGIOES[regiao].ops.map((c) => [c, views[c]] as const).filter(([, e]) => e);
  const llDe = (c: string, e: Empresa) => (ajuste && ajuste.op === c ? ajuste.lucro : tot(e.der.ll[cen]));
  const lucro = es.reduce((a, [c, e]) => a + llDe(c, e), 0);
  const orcado = es.reduce((a, [, e]) => a + tot(e.der.ll.orc), 0);
  const pool = es.reduce((a, [c, e]) => a + POOL * Math.max(0, llDe(c, e) - tot(e.der.ll.orc)), 0);
  const delta = ajuste && views[ajuste.op] ? ajuste.lucro - tot(views[ajuste.op].der.ll[cen]) : 0;
  const caixaFim = es.reduce((a, [, e]) => a + (e.der.caixa?.[cen]?.[11] ?? 0), 0) + delta - pool;
  const minimo = es.reduce((a, [, e]) => a + (e.caixa_min || 0), 0);
  const nome = REGIOES[regiao].nome;
  if (cfg.lucro && lucro <= orcado) return { ok: false, motivo: `${nome} fecha abaixo do orçado somado da região`, lucro, orcado, caixaFim, minimo, pool };
  if (cfg.caixa && caixaFim < minimo) return { ok: false, motivo: `o caixa de ${nome} em dezembro, depois do bônus, fica abaixo do mínimo`, lucro, orcado, caixaFim, minimo, pool };
  return { ok: true, motivo: "", lucro, orcado, caixaFim, minimo, pool };
}

/** Parte da pessoa no pool de uma operação: peso dela ÷ soma dos pesos de quem participa. */
export function fatiaNaCasa(l: Lider, casa: string, lideres: Lider[]): number {
  if (!operacoesDe(l).includes(casa)) return 0;
  const soma = lideres.filter((x) => operacoesDe(x).includes(casa)).reduce((a, x) => a + parteDe(x), 0);
  return soma ? parteDe(l) / soma : 0;
}

/** Pool de cada líder (antes da nota): soma, em cada operação dele, de 15% do excedente vezes a fatia dele. */
function poolDe(l: Lider, lideres: Lider[], views: Record<string, Empresa>, cen: Cen, travas: Record<string, Trava>): number {
  return operacoesDe(l).reduce((a, c) => {
    const e = views[c];
    if (!e || travas[regiaoDe(c)]?.ok === false) return a;
    return a + POOL * Math.max(0, tot(e.der.ll[cen]) - tot(e.der.ll.orc)) * fatiaNaCasa(l, c, lideres);
  }, 0);
}
export const travasFn = (views: Record<string, Empresa>, cen: Cen, cfg: TravaCfg): Record<string, Trava> => Object.fromEntries(Object.keys(REGIOES).map((r) => [r, travaFn(r, views, cen, cfg)]));

export function notasFn(lideres: (Lider & { salario: number })[], views: Record<string, Empresa>, bi: R, kpiReal: R[], cfg: TravaCfg = { lucro: true, caixa: true }): Nota[] {
  const tr = { fc: travasFn(views, "fc", cfg), meta: travasFn(views, "meta", cfg) };
  return lideres.map((l) => {
    const linhas = l.kpis.map(([k, peso, esc]) => {
      const v = kpiValor(k, esc ?? l.casas, views, bi, kpiReal);
      return { k, peso, ...v, pts: pontos(k, v) };
    });
    const med = linhas.filter((x) => x.pts != null && x.peso > 0);
    const pesoT = linhas.reduce((a, x) => a + x.peso, 0);
    const pesoM = med.reduce((a, x) => a + x.peso, 0);
    const nota = pesoM ? med.reduce((a, x) => a + x.peso * (x.pts as number), 0) / pesoM : null;
    const pool = { fc: poolDe(l, lideres, views, "fc", tr.fc), meta: poolDe(l, lideres, views, "meta", tr.meta) };
    const teto = l.salario > 0 ? TETO_SALARIOS * l.salario : null;
    const lim = (v: number) => (teto != null ? Math.min(teto, v) : v);
    const bonus = { fc: lim(pool.fc * Math.min(1.2, (nota ?? 0) / 100)), meta: lim(pool.meta) };
    return { lider: l, linhas, nota, medido: pesoT ? pesoM / pesoT : 0, pool, bonus, teto };
  });
}

/* ---------- simulador ---------- */
export type SimLinha = { lider: Lider & { salario: number }; nota: number; pool: number; bonus: number; teto: number | null };

/**
 * Simula o bônus de uma casa. `caminho` diz onde o lucro fecha entre o orçado (0) e a meta (1), podendo passar de 1.
 * `pts` dá os pontos de cada meta (0 a 100, ou até 120 em vendas); a meta de lucro sai do `caminho`.
 * Corporativo e sócios aparecem com a parte que vem desta casa.
 */
export function simularFn(casa: string, caminho: number, pts: Record<string, number>, lideres: (Lider & { salario: number })[], views: Record<string, Empresa>, cfg: TravaCfg = { lucro: true, caixa: true }): { excedente: number; lucro: number; orcado: number; meta: number; linhas: SimLinha[]; trava: Trava | null } {
  const e = views[casa];
  const orcado = e ? tot(e.der.ll.orc) : 0, meta = e ? tot(e.der.ll.meta) : 0;
  const lucro = orcado + caminho * (meta - orcado);
  // as outras operações da região ficam no ano projetado
  const reg = regiaoDe(casa);
  const trava = reg ? travaFn(reg, views, "fc", cfg, { op: casa, lucro }) : null;
  const excedente = trava && !trava.ok ? 0 : Math.max(0, lucro - orcado);
  const ptLucro = pontos("lucro", { piso: orcado, meta, real: lucro }) ?? 0;
  const ponto = (k: string) => (k === "lucro" || k === "lucro_regiao" ? ptLucro : pts[k] ?? 100);
  const linhas = lideres
    .filter((l) => l.time === "corp" || l.casas.includes(casa))
    .map((l) => {
      // meta de lucro de outras casas da pessoa fica fora desta simulação
      const ks = l.kpis.filter(([k, , esc]) => !(esc && k === "lucro" && !esc.includes(casa)));
      const pesoT = ks.reduce((a, [, p]) => a + p, 0) || 1;
      const nota = ks.reduce((a, [k, p]) => a + p * ponto(k), 0) / pesoT;
      const pool = POOL * excedente * fatiaNaCasa(l, casa, lideres);
      const teto = l.salario > 0 ? TETO_SALARIOS * l.salario : null;
      const b = pool * Math.min(1.2, nota / 100);
      return { lider: l, nota, pool, bonus: teto != null ? Math.min(teto, b) : b, teto };
    });
  return { excedente, lucro, orcado, meta, linhas, trava };
}
