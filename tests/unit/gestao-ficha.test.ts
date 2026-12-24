import { describe, expect, it } from "vitest";
import base from "@/lib/gestao/plano_base.json";
import { fichaFn, validarPesos } from "@/lib/gestao/ficha";
import { mensagemDe } from "@/lib/gestao/material";
import { LIDERES } from "@/lib/gestao/metas";

const prem = [["campos", 32e6], ["amauri", 16.5e6], ["mamma", 12e6], ["nami", 7.3e6], ["bambam", 6.4e6]].map(([id, r]) => ({ id, nome: id, tipo: "rest", orc_receita: r, meta_rec_pct: 8 }));

describe("ficha da calibragem", () => {
  it("mostra só a pessoa, sem lucro em reais nem bônus", () => {
    const f = fichaFn(base, { premissas: [...prem, { id: "lider_michel", token: "x", proposta: "fat:40,lucro:20,r_servico:15,nps:10,cmo:5,extras:5,r_ambiente:5" }], iniciativas: [], real_mes: [] }, "michel")!;
    expect(f.nome).toBe("Michel");
    expect(f.metas.reduce((a, m) => a + m.peso, 0)).toBe(100);
    const lucro = f.metas.find((m) => m.k === "lucro")!;
    expect(lucro.piso).not.toContain("R$");
    expect(lucro.alvo).not.toContain("R$");
    const json = JSON.stringify(f);
    expect(json).not.toContain("token");
    expect(json).not.toContain("Daniel");
    expect(json).not.toMatch(/bonus|pool|caixa/i);
    expect(f.proposta?.pesos.fat).toBe(40);
  });
  it("valida os pesos enviados", () => {
    const f = fichaFn(base, { premissas: prem, iniciativas: [], real_mes: [] }, "michel")!;
    const ok = Object.fromEntries(f.metas.map((m) => [m.k, m.peso]));
    expect(validarPesos(f, ok)).toBeNull();
    expect(validarPesos(f, { ...ok, fat: ok.fat + 5 })).toMatch(/somar 100/);
    expect(validarPesos(f, { ...ok, caixa: 0 })).toMatch(/desconhecida/);
    expect(validarPesos(f, { ...ok, fat: 2.5 })).toMatch(/inválido/);
    expect(fichaFn(base, { premissas: prem, iniciativas: [], real_mes: [] }, "ninguem")).toBeNull();
  });
  it("abre com agradecimento e mostra a liderança pelo cargo", () => {
    const d = { premissas: prem, iniciativas: [], real_mes: [] };
    const m = fichaFn(base, d, "michel")!, c = fichaFn(base, d, "edinho")!, s = fichaFn(base, d, "luiz")!, i = fichaFn(base, d, "igor")!;
    expect(m.abertura.titulo).toContain("Michel");
    expect(m.abertura.paragrafos.join(" ")).toMatch(/tocam o barco/);
    expect(m.lideranca.intro).toMatch(/ponta da flecha/);
    expect(m.papel).toBe("Maître");
    expect(c.lideranca.intro).toMatch(/padrão da casa/);
    expect(s.lideranca.intro).toMatch(/dono/);
    expect(i.lideranca.itens.at(-1)).toMatch(/cozinha/);
  });
  it("tem mensagem de envio para cada pessoa, com prazo e link", () => {
    for (const l of LIDERES) {
      const m = mensagemDe(l, "https://x/c/abc");
      expect(m).toContain(`Oi, ${l.nome}!`);
      expect(m).toContain("5 de janeiro");
      expect(m).toContain("https://x/c/abc");
      expect(m).not.toContain("conto com você.\n");
    }
  });
});
