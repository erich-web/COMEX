import { describe, expect, it } from "vitest";
import base from "@/lib/gestao/plano_base.json";
import bi from "@/lib/gestao/metas_bi.json";
import { modeloFn, somarFn } from "@/lib/gestao/calc";
import { LIDERES, POOL, fatiaNaCasa, lideresFn, notasFn, pontos, simularFn, travaFn } from "@/lib/gestao/metas";

const prem = [
  { id: "campos", nome: "Campos", tipo: "rest", orc_receita: 32000000, meta_rec_pct: 8, imp_pp: 2 },
  { id: "mamma", nome: "Mamma", tipo: "rest", orc_receita: 12000000, meta_rec_pct: 8, cmv_pp: 1 },
  { id: "holding", nome: "Holding", tipo: "holding" },
];

describe("metas e bônus", () => {
  it("pontos: piso vale 0, meta vale 100, vendas acima da meta até 120", () => {
    expect(pontos("fat", { piso: 100, meta: 110, real: 100 })).toBe(0);
    expect(pontos("fat", { piso: 100, meta: 110, real: 105 })).toBeCloseTo(50);
    expect(pontos("fat", { piso: 100, meta: 110, real: 200 })).toBe(120);
    expect(pontos("cmv", { piso: 0.25, meta: 0.23, real: 0.24 })).toBeCloseTo(50);
    expect(pontos("nps", { piso: 75, meta: 80, real: 90 })).toBe(100);
  });
  it("a soma das cotas de cada casa não passa de 100%", () => {
    for (const c of ["campos", "mamma", "bambam", "amauri", "nami"]) {
      const s = LIDERES.filter((l) => l.time === "casa" && l.casas.includes(c)).reduce((a, l) => a + l.cota, 0);
      expect(s).toBeLessThanOrEqual(1.0001);
    }
    for (const l of LIDERES) expect(l.kpis.reduce((a, [, p]) => a + p, 0)).toBe(100);
  });
  it("no orçado ninguém recebe; na meta o pool da casa é 20% do excedente, dividido pelo peso", () => {
    const ents = modeloFn(base as never, prem, [], [], "orc");
    const views: Record<string, (typeof ents)[number]> = Object.fromEntries(ents.map((e) => [e.ent, e]));
    views.grupo = somarFn(ents, "G", true);
    const n = notasFn(lideresFn(prem), views, bi, []);
    expect(n.every((x) => x.bonus.fc === 0)).toBe(true);
    const michel = n.find((x) => x.lider.id === "michel")!;
    const c = views.campos, exc = c.der.ll.meta.reduce((a: number, v) => a + (v ?? 0), 0) - c.der.ll.orc.reduce((a: number, v) => a + (v ?? 0), 0);
    expect(michel.bonus.meta).toBeCloseTo(POOL * fatiaNaCasa(michel.lider, "campos", lideresFn(prem)) * exc, 0);
  });
  it("lançar indicador entra na nota", () => {
    const ents = modeloFn(base as never, prem, [], [], "meta");
    const views = Object.fromEntries(ents.map((e) => [e.ent, e]));
    const n = notasFn(lideresFn(prem), views, bi, [{ tipo: "kpi", casa: "campos", mes: 1, r_servico: 95, nps: 80, extras: 0.005, r_ambiente: 94 }]);
    const m = n.find((x) => x.lider.id === "michel")!;
    expect(m.medido).toBe(1);
    expect(m.nota).toBeGreaterThanOrEqual(99);
  });
  it("simulador: orçado não paga, meta com nota 100 paga 20% × parte, nota baixa reduz", () => {
    const ents = modeloFn(base as never, prem, [], [], "orc");
    const views = Object.fromEntries(ents.map((e) => [e.ent, e]));
    const ls = lideresFn([]);
    expect(simularFn("campos", 0, {}, ls, views).linhas.every((x) => x.bonus === 0)).toBe(true);
    const r = simularFn("campos", 1, {}, ls, views);
    expect(r.excedente).toBeGreaterThan(0);
    const michel = r.linhas.find((x) => x.lider.id === "michel")!;
    expect(michel.nota).toBeCloseTo(100);
    expect(michel.bonus).toBeCloseTo(POOL * fatiaNaCasa(michel.lider, "campos", ls) * r.excedente);
    expect(r.linhas.reduce((a, x) => a + x.pool, 0)).toBeCloseTo(POOL * r.excedente);
    const baixo = simularFn("campos", 1, { r_servico: 0, nps: 0 }, ls, views).linhas.find((x) => x.lider.id === "michel")!;
    expect(baixo.bonus).toBeLessThan(michel.bonus);
    expect(r.linhas.some((x) => x.lider.time === "corp")).toBe(true);
    expect(r.linhas.some((x) => x.lider.id === "chico")).toBe(false);
  });
  it("trava por região: Campos abaixo do orçado não paga, mesmo com uma casa acima", () => {
    const ents = modeloFn(base as never, prem, [], [], "orc");
    const views = Object.fromEntries(ents.map((e) => [e.ent, e]));
    const ll = (c: string) => views[c].der.ll.orc.reduce((a: number, v) => a + (v ?? 0), 0);
    const cfg = { lucro: true, caixa: false };
    expect(travaFn("campos", views, "fc", cfg, { op: "mamma", lucro: ll("mamma") - 1e6 }).ok).toBe(false);
    const r = simularFn("campos", 1, {}, lideresFn([]), views, cfg);
    expect(r.trava?.ok).toBe(true);
    expect(travaFn("campos", views, "fc", { lucro: false, caixa: false }, { op: "mamma", lucro: ll("mamma") - 1e6 }).ok).toBe(true);
  });
});
