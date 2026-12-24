import "server-only";
import { createServiceClient, hasServiceRole } from "@/lib/supabase/admin";
import base from "./plano_base.json";
import { fichaFn, type Docs, type Ficha } from "./ficha";

export const TOKEN_RE = /^[a-f0-9]{32}$/;

/** Lê os dados da gestão com a chave de serviço (a página do link não tem login). Nada disso vai ao navegador. */
async function lerDocs(): Promise<Docs> {
  const sb = createServiceClient();
  const { data, error } = await sb.from("gestao_docs").select("colecao, id, data").in("colecao", ["premissas", "iniciativas", "real_mes"]);
  if (error) throw new Error("Não foi possível ler os dados.");
  const docs: Docs = { premissas: [], iniciativas: [], real_mes: [] };
  for (const r of data ?? []) {
    const k = r.colecao as keyof Docs;
    if (docs[k] && r.data && typeof r.data === "object" && !Array.isArray(r.data)) docs[k].push({ ...(r.data as Record<string, unknown>), id: r.id });
  }
  return docs;
}

/** Acha a pessoa pelo token do link. Devolve só a ficha dela. */
export async function fichaDoToken(token: string): Promise<{ ficha: Ficha; docId: string; data: Record<string, unknown> } | { erro: string }> {
  if (!TOKEN_RE.test(token)) return { erro: "Link inválido." };
  if (!hasServiceRole()) return { erro: "A calibragem ainda não está liberada. Avise o Erich." };
  const docs = await lerDocs();
  const doc = docs.premissas.find((p) => typeof p.id === "string" && p.id.startsWith("lider_") && p.token === token);
  if (!doc) return { erro: "Link inválido ou já substituído. Peça um novo ao Erich." };
  const id = String(doc.id).slice("lider_".length);
  const ficha = fichaFn(base, docs, id);
  if (!ficha) return { erro: "Link inválido." };
  const data = { ...doc };
  delete data.id;
  return { ficha, docId: String(doc.id), data };
}
