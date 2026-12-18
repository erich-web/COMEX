"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import type { ActionResult } from "@/lib/types";
import type { Json } from "@/lib/supabase/database.types";
import { fail, msg } from "./_helpers";

const colecao = z.enum(["premissas", "iniciativas", "real_mes", "real_sem"]);
const docId = z.string().regex(/^[a-z0-9_-]{1,80}$/, "Identificador inválido.");
const value = z.union([z.string().max(400), z.number().finite(), z.null()]);
const data = z.record(z.string().regex(/^[a-z0-9_]{1,60}$/), value).refine((d) => Object.keys(d).length <= 300, "Campos demais.");

/** Salva (cria ou substitui) um registro da Gestão 2027. Só administradores. */
export async function saveGestaoDoc(c: string, id: string, d: Record<string, unknown>): Promise<ActionResult> {
  await requireAdmin();
  const parsed = z.object({ colecao, id: docId, data }).safeParse({ colecao: c, id, data: d });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Dados inválidos.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("gestao_docs")
    .upsert({ colecao: parsed.data.colecao, id: parsed.data.id, data: parsed.data.data as Json, updated_at: new Date().toISOString() }, { onConflict: "colecao,id" });
  if (error) return fail(msg(error));
  revalidatePath("/gestao");
  return { ok: true, message: "Salvo" };
}

export async function deleteGestaoDoc(c: string, id: string): Promise<ActionResult> {
  await requireAdmin();
  const parsed = z.object({ colecao, id: docId }).safeParse({ colecao: c, id });
  if (!parsed.success) return fail("Dados inválidos.");
  const supabase = await createClient();
  const { error } = await supabase.from("gestao_docs").delete().eq("colecao", parsed.data.colecao).eq("id", parsed.data.id);
  if (error) return fail(msg(error));
  revalidatePath("/gestao");
  return { ok: true, message: "Removido" };
}
