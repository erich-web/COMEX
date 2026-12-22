/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it, vi } from "vitest";

// banco em memória no lugar do Supabase
const tabela = new Map<string, any>();
const consulta = () => {
  const f: { k: string; v: string; like?: boolean }[] = [];
  const linhas = () => [...tabela.entries()].map(([key, data]) => { const [colecao, id] = key.split("|"); return { colecao, id, data }; })
    .filter((r) => f.every((x) => (x.like ? (r as any)[x.k].startsWith(x.v.replace("%", "")) : (r as any)[x.k] === x.v)));
  const q: any = {
    select: () => q,
    eq: (k: string, v: string) => (f.push({ k, v }), q),
    like: (k: string, v: string) => (f.push({ k, v, like: true }), q),
    maybeSingle: async () => ({ data: linhas()[0] ?? null }),
    then: (res: any) => res({ data: linhas(), error: null }),
    upsert: async (r: any) => { tabela.set(`${r.colecao}|${r.id}`, JSON.parse(JSON.stringify(r.data))); return { error: null }; },
  };
  return q;
};
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ hasServiceRole: () => true, createServiceClient: () => ({ from: () => consulta() }) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ from: () => consulta() }) }));
vi.mock("@/lib/auth", () => ({ requireAdmin: async () => ({}) }));

import { pokerCriar, pokerEntrar, pokerEstado, pokerPainel, pokerSalvar, pokerVotar } from "@/actions/poker";
import { lideresFn } from "@/lib/gestao/metas";
import { normalizar, resultadoFn, resumoDono, resumoPeso, type Sessao } from "@/lib/gestao/poker";

describe("planning poker das metas", () => {
  it("normaliza pesos para somar 100 em múltiplos de 5", () => {
    for (const ws of [[["a", 30], ["b", 30], ["c", 30]], [["a", 50], ["b", 5]], [["a", 10]], [["a", 20], ["b", 15], ["c", 0], ["d", 40]]] as [string, number][][]) {
      const r = normalizar(ws);
      expect(r.reduce((a, [, p]) => a + p, 0)).toBe(100);
      expect(r.every(([, p]) => p % 5 === 0 && p >= 5)).toBe(true);
    }
    expect(normalizar([["a", 0]])).toEqual([]);
  });
  it("resumo: dono sugerido por maioria, peso pela mediana com divergência", () => {
    const s = { cands: ["michel", "daniel", "edinho"] } as Sessao;
    const r = resumoDono(s, [{ nome: "A", v: "michel,daniel" }, { nome: "B", v: "michel" }, { nome: "C", v: "edinho" }]);
    expect(r.sugeridos).toEqual(["michel"]);
    expect(r.linhas[0].quem).toEqual(["A", "B"]);
    const p = resumoPeso([{ nome: "A", v: "10" }, { nome: "B", v: "30" }, { nome: "C", v: "20" }]);
    expect(p.mediana).toBe(20);
    expect(p.divergente).toBe(true);
  });
  it("fluxo completo: criar, entrar, votar, revelar, decidir e resultado", async () => {
    const c = (await pokerCriar("mamma")) as any;
    expect(c.ok).toBe(true);
    const cod = c.data.codigo;
    let s: Sessao = ((await pokerPainel(cod)) as any).data.sessao;
    expect(s.cands).toEqual(["rosilene", "vinicius", "chico", "felipe", "bruno"]);
    expect(s.kpis).toContain("cmv");
    // ninguém sem nome vota
    expect((await pokerVotar(cod, "pessoa000001", "dono_0_1", "chico")).ok).toBe(false);
    await pokerEntrar(cod, "pessoa000001", "Ana");
    await pokerEntrar(cod, "pessoa000002", "Beto");
    expect((await pokerVotar(cod, "pessoa000001", "dono_0_1", "hacker")).ok).toBe(false);
    expect((await pokerVotar(cod, "pessoa000001", "dono_0_1", "vinicius")).ok).toBe(true);
    await pokerVotar(cod, "pessoa000002", "dono_0_1", "vinicius,felipe");
    let e = ((await pokerEstado(cod, "pessoa000001")) as any).data;
    expect(e.votaram).toBe(2);
    expect(e.resultado).toBeNull();
    expect(JSON.stringify(e)).not.toMatch(/R\$|bonus|cota/i);
    await pokerSalvar({ ...s, revelado: true });
    e = ((await pokerEstado(cod, "pessoa000002")) as any).data;
    expect(e.resultado.dono[0]).toEqual({ nome: "Vinicius", quem: ["Ana", "Beto"] });
    // depois de revelado não dá para trocar o voto
    expect((await pokerVotar(cod, "pessoa000001", "dono_0_1", "chico")).ok).toBe(false);
    // decide: só Vinicius é dono de faturamento; pula para a rodada 2 com pesos
    s = { ...s, donos: { ...s.donos, [s.kpis[0]]: ["vinicius"] }, etapa: "peso", idx: 0, rodada: 1, revelado: false };
    await pokerSalvar(s);
    e = ((await pokerEstado(cod, "pessoa000001")) as any).data;
    expect(e.etapa).toBe("peso");
    expect(e.pessoa).toBe("Vinicius");
    expect((await pokerVotar(cod, "pessoa000001", "peso_0_1", "7")).ok).toBe(false);
    expect((await pokerVotar(cod, "pessoa000001", "peso_0_1", "30")).ok).toBe(true);
    // resultado: Vinicius soma 100
    const lid = lideresFn([]);
    const pesos = Object.fromEntries(s.kpis.flatMap((k) => (s.donos[k] ?? []).map((p) => [`${k}__${p}`, 20])));
    const res = resultadoFn({ ...s, pesos, etapa: "fim" }, lid);
    for (const r of res.filter((x) => !x.semDono)) expect(r.novos.reduce((a, [, p]) => a + p, 0)).toBe(100);
    // e o mapa aceita a nova lista
    const vin = res.find((r) => r.id === "vinicius")!;
    const l2 = lideresFn([{ id: "lider_vinicius", tipo: "lider", kpis: vin.novos.map(([k, p]) => `${k}:${p}`).join(",") }]).find((l) => l.id === "vinicius")!;
    expect(l2.kpis).toEqual(vin.novos);
  });
});
