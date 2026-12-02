import { describe, expect, it } from "vitest";
import { buildChargeText, buildGroupChargeText, buildMeetingCommitmentsText, firstNameOf, normalizePhone, waLink } from "@/lib/charge";

const today = "2026-12-01";
const tasks = [
  { id: "1", title: "Estudo de pontuação por setor", due_date: "2026-10-30", status: "in_progress", unit: "Mercearia Amauri" },
  { id: "2", title: "Lista de cortes", due_date: "2026-12-01", status: "not_started", unit: null },
  { id: "3", title: "Reunião com Lapoele", due_date: "2026-12-10", status: "not_started", unit: null },
  { id: "4", title: "Sem data", due_date: null, status: "not_started", unit: null },
];

describe("buildChargeText", () => {
  it("separa atrasados e a vencer, com prazo legível e link para atualizar", () => {
    const t = buildChargeText({ firstName: "Felipe", tasks, today, appUrl: "https://comex.app", nextMeetingLabel: "terça-feira, 08 de dezembro às 09:00" });
    expect(t.startsWith("Felipe, tudo bem?")).toBe(true);
    expect(t).toContain("🔴 *Atrasados (1)*");
    expect(t).toContain("• Estudo de pontuação por setor (Mercearia Amauri) — venceu 30/10");
    expect(t).toContain("🟡 *A vencer (3)*");
    expect(t).toContain("• Lista de cortes — vence hoje");
    expect(t).toContain("• Reunião com Lapoele — até 10/12");
    expect(t).toContain("• Sem data — sem prazo");
    expect(t).toContain("https://comex.app/tarefas");
    expect(t).toContain("Próximo COMEX: terça-feira, 08 de dezembro às 09:00");
  });
  it("omite a seção de atrasados quando não há atraso", () => {
    const t = buildChargeText({ firstName: "Ana", tasks: tasks.slice(2), today, appUrl: "https://x", nextMeetingLabel: null });
    expect(t).not.toContain("Atrasados");
    expect(t).not.toContain("Próximo COMEX");
  });
});

describe("buildGroupChargeText", () => {
  it("lista cada pessoa com contagem e limita os itens", () => {
    const t = buildGroupChargeText({ people: [{ firstName: "Felipe", tasks }, { firstName: "Deise", tasks: [] }], today, appUrl: "https://x", nextMeetingLabel: null, maxPerPerson: 2 });
    expect(t).toContain("*COMEX — compromissos pendentes* (01/12)");
    expect(t).toContain("*Felipe* — 4 pendentes (1 atrasado)");
    expect(t).toContain("• … e mais 2");
    expect(t).not.toContain("Deise");
  });
  it("avisa quando não há pendências", () => {
    expect(buildGroupChargeText({ people: [], today, appUrl: "https://x", nextMeetingLabel: null })).toContain("Nenhum compromisso pendente");
  });
});

describe("buildMeetingCommitmentsText", () => {
  it("agrupa por responsável com prazos", () => {
    const t = buildMeetingCommitmentsText({ meetingLabel: "01/12", groups: [{ name: "Luiz", tasks: [{ title: "Cotar TVs", due_date: "2026-12-08" }, { title: "Sem prazo", due_date: null }] }], appUrl: "https://x" });
    expect(t).toContain("*COMEX 01/12 — compromissos assumidos*");
    expect(t).toContain("*Luiz*\n• Cotar TVs — até 08/12\n• Sem prazo");
  });
});

describe("telefone e wa.me", () => {
  it("normaliza números brasileiros", () => {
    expect(normalizePhone("(11) 99999-8888")).toBe("5511999998888");
    expect(normalizePhone("+55 11 99999-8888")).toBe("5511999998888");
    expect(normalizePhone("011 99999 8888")).toBe("5511999998888");
    expect(normalizePhone("11 3333-4444")).toBe("551133334444");
    expect(normalizePhone("9999")).toBeNull();
    expect(normalizePhone(null)).toBeNull();
  });
  it("monta o link com o texto codificado", () => {
    const link = waLink("11 99999-8888", "Oi, tudo bem?");
    expect(link).toBe("https://wa.me/5511999998888?text=Oi%2C%20tudo%20bem%3F");
    expect(waLink("", "x")).toBeNull();
  });
  it("primeiro nome com inicial maiúscula", () => {
    expect(firstNameOf("felipe.cottini")).toBe("Felipe.cottini");
    expect(firstNameOf("joão vieira")).toBe("João");
    expect(firstNameOf("")).toBe("você");
  });
});
