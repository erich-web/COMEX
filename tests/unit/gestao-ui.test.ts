// @vitest-environment jsdom
/* eslint-disable @typescript-eslint/no-explicit-any */
import { it, vi, expect } from "vitest";
import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react";
const lotes: any[] = [];
vi.mock("@/actions/gestao", () => ({ saveGestaoDoc: vi.fn(async () => ({ ok: true })), deleteGestaoDoc: vi.fn(async () => ({ ok: true })), saveGestaoBatch: vi.fn(async (b: any) => { lotes.push(b); return { ok: true }; }) }));
const pk: any = { s: null, votos: {} };
vi.mock("@/actions/poker", async () => {
  const P = await import("@/lib/gestao/poker");
  const M = await import("@/lib/gestao/metas");
  return {
    pokerCriar: vi.fn(async (casa: string) => { pk.s = P.novaSessao("abc234", casa, M.lideresFn([])); return { ok: true, data: { codigo: "abc234" } }; }),
    pokerSalvar: vi.fn(async (n: any) => { pk.s = n; return { ok: true }; }),
    // dois participantes votam sempre no item atual
    pokerPainel: vi.fn(async () => {
      const ch = P.chaveVoto(pk.s), it = P.itemAtual(pk.s);
      if (it) { pk.votos.a = { ...pk.votos.a, [ch]: it.etapa === "dono" ? pk.s.cands[0] : "20" }; pk.votos.b = { ...pk.votos.b, [ch]: it.etapa === "dono" ? pk.s.cands.slice(0, 2).join(",") : "40" }; }
      return { ok: true, data: { sessao: pk.s, participantes: [{ pid: "a", nome: "Ana", votos: pk.votos.a ?? {} }, { pid: "b", nome: "Beto", votos: pk.votos.b ?? {} }] } };
    }),
  };
});
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {} }) }));
vi.mock("next/link", () => ({ default: (p: any) => React.createElement("a", p) }));
vi.mock("@/components/ui/toast", () => ({ toast: Object.assign(() => {}, { error: () => {} }) }));
import base from "@/lib/gestao/plano_base.json";
import { GestaoApp } from "@/app/gestao/gestao-app";
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const prem: any[] = [["campos",32e6,0,0,2],["amauri",16.5e6,2,0,1],["mamma",12e6,1,0,1],["nami",7.3e6,1,0,1],["bambam",6.4e6,1,0,1],["casa_amauri",1667000,0,0,0],["catering",1667000,0,0,0]].map(([id,r,c,,i]) => ({ id, nome: id, tipo: id==="casa_amauri"||id==="catering"?"evento":"rest", orc_receita: r, meta_rec_pct: 8, cmv_pp: c, imp_pp: i, caixa_inicial: id==="amauri"?1.5e6:0, dono_cmv: "Ana" }));
prem.push({ id: "properties", nome: "p", tipo: "prop" }, { id: "empreendimentos", nome: "e", tipo: "emp" }, { id: "holding", nome: "h", tipo: "holding" });
const docs = { premissas: prem, iniciativas: [{ id: "z", nome: "Zur", ent: "properties", tipo: "receita", valor_mes: 22000, inicio: 1, fim: 12 }, { id: "t", nome: "Dist", ent: "amauri", destino: "holding", tipo: "transferencia", valor_mes: 300000, inicio: 2, fim: 2 }],
  real_mes: [{ id: "campos_01", ent: "campos", mes: 1, receita: 1500000, cmv: -500000, cmo: -700000, nota_cmv: "Perda de estoque" }], real_sem: [] };
it("tela da gestão renderiza todas as abas sem erro", async () => {
  const errs: any[] = []; const oe = console.error; console.error = (...a: any[]) => { errs.push(a.join(" ")); };
  window.scrollTo = () => {};
  const div = document.createElement("div"); document.body.appendChild(div);
  const root = createRoot(div);
  await act(async () => root.render(React.createElement(GestaoApp, { base, docs, loadError: null } as any)));
  const click = async (txt: string) => { const b = [...div.querySelectorAll("button,[role=tab],tr,td")].find((x) => x.textContent?.trim() === txt) as HTMLElement; if (!b) throw new Error("sem " + txt); await act(async () => b.click()); };
  const out: string[] = [div.textContent!.slice(0, 900)];
  await click("Montar plano sem dívida");
  out.push(div.textContent!);
  expect(div.textContent).toContain("O plano, mês a mês");
  await click("Resultado");
  await click("DRE"); out.push(div.textContent!.slice(0, 1200));
  for (const m of ["Orçado", "Meta", "Realizado", "Real − orçado", "% receita"]) await click(m);
  const linha = [...div.querySelectorAll("tr")].find((t) => t.textContent?.startsWith("CMV")) as HTMLElement; await act(async () => linha.click());
  out.push("DRE dv pct: " + div.querySelector("table")!.textContent!.slice(0, 900));
  await click("Caixa"); out.push(div.textContent!.slice(0, 1500));
  await click("Metas e bônus"); out.push("MATRIZ: " + div.textContent!);
  await click("Mercearia Amauri"); out.push("MATRIZ AMAURI: " + div.textContent!.slice(0, 3000));
  await click("Mercearia Campos");
  await click("Simulador de bônus"); out.push("SIM: " + div.textContent!);
  await click("Meio caminho"); out.push("SIM MEIO: " + div.textContent!);
  await click("No orçado"); expect(div.textContent).toContain("ninguém recebe bônus");
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
  const tick = async () => { await act(async () => { vi.advanceTimersByTime(1600); }); await act(async () => {}); };
  await click("Planning poker"); out.push("POKER: " + div.textContent!.slice(0, 2500));
  await click("Começar dinâmica"); await act(async () => {}); await act(async () => {});
  out.push("POKER SALA: " + div.textContent!.slice(0, 2500));
  for (let n = 0; n < 80 && !div.textContent!.includes("Resultado da dinâmica"); n++) {
    await tick();
    const rev = [...div.querySelectorAll("button")].find((b) => b.textContent?.startsWith("Revelar votos")) as HTMLButtonElement;
    await act(async () => rev.click());
    if (n === 0 || n === 30) out.push("POKER REVELADO " + n + ": " + div.textContent!.slice(0, 2500));
    const seg = [...div.querySelectorAll("button")].find((b) => ["Confirmar e seguir", "Ir para a rodada 2", "Ver resultado"].includes(b.textContent!.trim())) as HTMLButtonElement;
    await act(async () => seg.click());
  }
  out.push("POKER FIM: " + div.textContent!.slice(0, 4000));
  await click("Levar para o mapa de metas");
  expect(lotes.at(-1).upserts[0]).toMatchObject({ id: "lider_michel" }); expect(lotes.at(-1).upserts[0].data.kpis.split(",").reduce((a: number, x: string) => a + Number(x.split(":")[1]), 0)).toBe(100);
  out.push("LOTE: " + JSON.stringify(lotes.at(-1)));
  vi.useRealTimers();
  await click("Por líder"); out.push("METAS: " + div.textContent!);
  const nome = [...div.querySelectorAll("button")].find((b) => b.textContent?.startsWith("Michel")) as HTMLElement; await act(async () => nome.click());
  out.push("DET: " + div.textContent!.slice(0, 4000));
  await click("Apresentar para o time");
  for (let k = 0; k < 11; k++) { out.push("SLIDE" + k + ": " + (div.querySelector("[role=dialog]")?.textContent ?? "").slice(0, 600)); const nx = div.querySelector("[aria-label='Próximo']") as HTMLElement; await act(async () => nx.click()); }
  out.push("SLIDE11: " + (div.querySelector("[role=dialog]")?.textContent ?? "").slice(0, 600));
  await act(async () => (div.querySelector("[aria-label='Fechar']") as HTMLElement).click());
  await click("Sócios"); out.push("SOC: " + div.textContent!);
  await click("Semanas"); await click("Lançar");
  const ta = div.querySelector("textarea")!;
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!;
  await act(async () => { setter.call(ta, "Conta\tjan\tfev\nReceita Bruta\t1.000.000\t2.000.000\nBebidas\t5000\t6000\nFoo\t1\t2"); ta.dispatchEvent(new Event("input", { bubbles: true })); });
  out.push("LANCAR: " + div.textContent!.slice(0, 2500));
  await click("Ajustes"); out.push("AJ: " + div.textContent!.slice(0, 1500));
  console.error = oe;
  expect(out.join(" ")).toContain("Encontrei 2 contas");
  if (process.env.UI_DUMP) (await import("node:fs")).writeFileSync(process.env.UI_DUMP, out.join("\n=====\n"));
  expect(errs.filter(e=>!e.includes("act(")).length).toBe(0);
});
