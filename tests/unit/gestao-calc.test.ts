import { describe, expect, it } from "vitest";
import base from "@/lib/gestao/base_rest.json";
import outras from "@/lib/gestao/caixa_outras.json";
import { entsFn, grupoFn, kpiFn, planoFn, semanasFn } from "@/lib/gestao/calc";

const prem = [
  { id: "campos", nome: "Mercearia Campos", tipo: "rest", orc_receita: 32000000, meta_rec_pct: 8, imp_pp: 2, caixa_inicial: 0 },
  { id: "properties", nome: "RPE Properties", tipo: "prop", caixa_inicial: 0 },
];

describe("gestão 2027", () => {
  const plano = planoFn(base.rows, prem, outras.rows, [{ ent: "properties", valor_mes: 22000, inicio: 1, fim: 12 }], [{ ent: "campos", mes: 1, receita: 1900000 }]);
  const ents = entsFn(plano, prem);
  it("orçamento usa a receita anual definida e a meta soma 8%", () => {
    const c = ents.find((e) => e.ent === "campos")!;
    expect(Math.round(c.orc_rec)).toBe(32000000);
    expect(Math.round(c.meta_rec)).toBe(34560000);
    expect(c.meta_ll).toBeGreaterThan(c.orc_ll);
  });
  it("novas receitas entram só na meta", () => {
    const p = ents.find((e) => e.ent === "properties")!;
    expect(Math.round(p.meta_ll - p.orc_ll)).toBe(264000);
  });
  it("semanas somam a receita do mês", () => {
    const s = semanasFn(plano, []).filter((x) => x.ent === "campos");
    expect(Math.round(s.reduce((a, x) => a + x.orc_rec, 0))).toBe(32000000);
  });
  it("grupo e destaques fecham", () => {
    const k = kpiFn(ents, grupoFn(plano))[0];
    expect(k.meta_caixa_dez).toBeGreaterThan(k.orc_caixa_dez);
  });
});
