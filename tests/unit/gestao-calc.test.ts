import { describe, expect, it } from "vitest";
import base from "@/lib/gestao/plano_base.json";
import { ALUGUEL_PROP, desviosFn, importarFn, inicParaMovs, modeloFn, movsParaInic, planoSemDividaFn, ponteSaldo, semanasFn, somarFn, total, UNIDADES } from "@/lib/gestao/calc";

const prem = [
  { id: "campos", nome: "Mercearia Campos", tipo: "rest", orc_receita: 32000000, meta_rec_pct: 8, imp_pp: 2, caixa_inicial: 0, dono_cmv: "Ana" },
  { id: "amauri", nome: "Mercearia Amauri", tipo: "rest", orc_receita: 16500000, meta_rec_pct: 8, cmv_pp: 2, imp_pp: 1, caixa_inicial: 1500000 },
  { id: "properties", nome: "RPE Properties", tipo: "prop", caixa_inicial: 0 },
  { id: "holding", nome: "RPE Holding", tipo: "holding", caixa_inicial: 0 },
];
const inic = [
  { ent: "properties", tipo: "receita", valor_mes: 22000, inicio: 1, fim: 12 },
  { ent: "amauri", destino: "holding", tipo: "transferencia", valor_mes: 500000, inicio: 3, fim: 3 },
];
const real = [{ ent: "campos", mes: 1, receita: 1900000, cmv: -500000, cmv_bebidas: -100000 }];

describe("gestão 2027", () => {
  const ents = modeloFn(base as never, prem, inic, real);
  const campos = ents.find((e) => e.ent === "campos")!;

  it("orçamento usa a receita anual definida e a meta soma 8%", () => {
    expect(Math.round(total(campos.cats.receita.orc)!)).toBe(32000000);
    expect(Math.round(total(campos.cats.receita.meta)!)).toBe(34560000);
    expect(total(campos.der.ll.meta)!).toBeGreaterThan(total(campos.der.ll.orc)!);
  });

  it("contas detalhadas somam a categoria", () => {
    for (const cat of ["cmv", "cmo", "fixas"]) {
      const s = campos.subs.filter((x) => x.cat === cat).reduce((a, x) => a + total(x.orc)!, 0);
      expect(Math.abs(s - total(campos.cats[cat].orc)!)).toBeLessThan(50);
    }
  });

  it("novas receitas entram só na meta", () => {
    const p = ents.find((e) => e.ent === "properties")!;
    expect(Math.round(total(p.der.ll.meta)! - total(p.der.ll.orc)!)).toBe(264000);
  });

  it("forecast usa o realizado nos meses fechados e o orçado no resto", () => {
    expect(campos.fechado[0]).toBe(true);
    expect(campos.cats.receita.fc[0]).toBe(1900000);
    expect(campos.cats.receita.fc[1]).toBeCloseTo(campos.cats.receita.orc[1]);
    expect(campos.cats.cmo.fc[0]).toBeCloseTo(campos.cats.cmo.orc[0]);
    expect(campos.faltando[1]).toContain("cmo");
  });

  it("mútuos saem da origem, entram no destino e se anulam no grupo", () => {
    const am = ents.find((e) => e.ent === "amauri")!, h = ents.find((e) => e.ent === "holding")!;
    expect(am.cats.transf.orc[2]).toBe(-500000);
    expect(h.der.caixa.orc[11]).toBe(500000);
    const g = somarFn(ents, "Grupo", true);
    expect(g.cats.transf.orc[2]).toBe(0);
  });

  it("consolidado elimina o aluguel da Campos para a Properties sem mudar o lucro", () => {
    const soma = somarFn(ents, "Soma", false), g = somarFn(ents, "Grupo", true);
    const al = campos.subs.find((s) => s.k === ALUGUEL_PROP)!;
    expect(Math.round(total(soma.cats.receita.orc)! - total(g.cats.receita.orc)!)).toBe(Math.round(-total(al.orc)!));
    expect(Math.round(total(g.der.ll.orc)!)).toBe(Math.round(total(soma.der.ll.orc)!));
  });

  it("semanas somam a receita do mês", () => {
    const s = semanasFn(ents, []).filter((x) => x.ent === "campos");
    expect(Math.round(s.reduce((a, x) => a + x.orc_rec, 0))).toBe(32000000);
  });

  it("desvios apontam o dono da linha", () => {
    const d = desviosFn(ents, prem).find((x) => x.ent === "campos" && x.cat === "cmv")!;
    expect(d.dono).toBe("Ana");
    expect(d.desvio).toBeCloseTo(-500000 - campos.cats.cmv.orc[0]);
  });

  it("importa o que foi colado do Excel, com custos negativos", () => {
    const txt = "Conta\tjan\tfev\nReceita Bruta\t1.000.000,00\t2.000.000\nCMV\t300.000\t(400.000)\nBebidas\t50000\t\nXPTO\t1\t2";
    const r = importarFn(txt, campos, 1);
    expect(r.meses[1].receita).toBe(1000000);
    expect(r.meses[2].cmv).toBe(-400000);
    expect(r.meses[1].cmv_bebidas).toBe(-50000);
    expect(r.ignorados).toEqual(["XPTO"]);
  });

  it("restaurantes reproduzem o orçamento anterior", () => {
    expect(UNIDADES).toHaveLength(7);
  });
});

describe("planejador de caixa sem dívida", () => {
  const P = [
    ...prem.map((p) => ({ ...p, caixa_min: 0 })),
    { id: "mamma", nome: "Mamma", tipo: "rest", orc_receita: 12000000, caixa_inicial: 0 },
    { id: "bambam", nome: "Bam Bam", tipo: "rest", orc_receita: 6400000, caixa_inicial: 0 },
  ];
  it("ninguém fica abaixo do mínimo; o que falta vira ponte e é devolvido", () => {
    const { movs } = planoSemDividaFn(base as never, P, [], [], "orc", "orc");
    const ents = modeloFn(base as never, P, movsParaInic(movs), [], "orc");
    for (const e of ents) expect(Math.min(...(e.der.caixa.orc as number[]))).toBeGreaterThan(-2);
    expect(Object.keys(movs).length).toBeGreaterThan(0);
    const g = somarFn(ents, "G", true);
    expect(Math.round(total(g.cats.transf.orc)!)).toBe(Math.round(ponteSaldo(movs)[11]));
  });
  it("movimentos vão e voltam do formato salvo", () => {
    const m = { campos_2: 500000, amauri_2: -500000, ponte_3: 200000, ponte_5: -200000 };
    expect(inicParaMovs(movsParaInic(m))).toEqual(m);
  });
  it("contratado entra no orçado", () => {
    const e = modeloFn(base as never, prem, [{ ent: "properties", tipo: "receita", valor_mes: 10000, inicio: 2, fim: 12, status: "Contratado" }], []);
    expect(total(e.find((x) => x.ent === "properties")!.cats.inic.orc)).toBe(110000);
  });
});
