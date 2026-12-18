import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import base from "@/lib/gestao/base_rest.json";
import outras from "@/lib/gestao/caixa_outras.json";
import { GestaoApp, type Docs } from "./gestao-app";

export const metadata = { title: "Gestão 2027" };
export const dynamic = "force-dynamic";

export default async function GestaoPage() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.from("gestao_docs").select("colecao, id, data");
  const docs: Docs = { premissas: [], iniciativas: [], real_mes: [], real_sem: [] };
  for (const r of data ?? []) {
    const k = r.colecao as keyof Docs;
    if (docs[k] && r.data && typeof r.data === "object" && !Array.isArray(r.data)) docs[k].push({ ...(r.data as Record<string, unknown>), id: r.id });
  }
  return <GestaoApp base={base.rows} outras={outras.rows} docs={docs} loadError={error ? "Não foi possível ler os dados da gestão." : null} />;
}
