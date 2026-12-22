// @vitest-environment jsdom
/* eslint-disable @typescript-eslint/no-explicit-any */
import { expect, it, vi } from "vitest";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
const votos: string[] = [];
let revelado = false;
vi.mock("@/actions/poker", () => ({
  pokerEntrar: vi.fn(async () => ({ ok: true })),
  pokerVotar: vi.fn(async (_c: string, _p: string, _ch: string, v: string) => { votos.push(v); return { ok: true }; }),
  pokerEstado: vi.fn(async () => ({ ok: true, data: { casa: "Mamma Gorda", ativa: true, etapa: "dono", chave: "dono_0_1", passo: 1, total: 9, meta: "CMV", pessoa: null,
    candidatos: [{ id: "chico", nome: "Chico", papel: "Chef" }, { id: "vinicius", nome: "Vinicius", papel: "Metria" }], cartas: [0, 5, 10], revelado, meuVoto: null, votaram: 1, presentes: 3,
    resultado: revelado ? { dono: [{ nome: "Chico", quem: ["Ana", "Beto"] }], nenhum: [] } : null } })),
}));
import { Votar } from "@/app/poker/[codigo]/votar";
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

it("celular: entra com o nome, marca o dono e vê o resultado revelado", async () => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
  const div = document.createElement("div"); document.body.appendChild(div);
  await act(async () => createRoot(div).render(React.createElement(Votar, { codigo: "abc234" })));
  const input = div.querySelector("input")!;
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  await act(async () => { setter.call(input, "Ana"); input.dispatchEvent(new Event("input", { bubbles: true })); });
  await act(async () => ([...div.querySelectorAll("button")].find((b) => b.textContent === "Entrar") as HTMLElement).click());
  await act(async () => {});
  expect(div.textContent).toContain("Quem é o dono?");
  expect(div.textContent).toContain("CMV");
  await act(async () => ([...div.querySelectorAll("button")].find((b) => b.textContent?.startsWith("Chico")) as HTMLElement).click());
  await act(async () => ([...div.querySelectorAll("button")].find((b) => b.textContent?.startsWith("Vinicius")) as HTMLElement).click());
  expect(votos).toEqual(["chico", "chico,vinicius"]);
  revelado = true;
  await act(async () => { vi.advanceTimersByTime(1600); });
  await act(async () => {});
  expect(div.textContent).toContain("Votos revelados");
  expect(div.textContent).toContain("Ana, Beto");
  expect(div.textContent).not.toMatch(/R\$/);
  vi.useRealTimers();
});
