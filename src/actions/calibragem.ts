"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/admin";
import { fichaDoToken } from "@/lib/gestao/calibragem-server";
import { validarPesos } from "@/lib/gestao/ficha";
import { lideresFn, kpisParaTexto, type KpiPeso } from "@/lib/gestao/metas";
import type { Json } from "@/lib/supabase/database.types";
import type { ActionResult } from "@/lib/types";

const entrada = z.object({ token: z.string().max(64), pesos: z.record(z.string().max(40), z.number()), obs: z.string().max(400) });

/** Recebe a calibragem de uma pessoa pelo link individual. Grava só como proposta: o Erich decide no painel. */
export async function enviarCalibragem(token: string, pesos: Record<string, number>, obs: string): Promise<ActionResult> {
  const p = entrada.safeParse({ token, pesos, obs });
  if (!p.success) return { ok: false, error: "Dados inválidos." };
  const r = await fichaDoToken(p.data.token);
  if ("erro" in r) return { ok: false, error: r.erro };
  const erro = validarPesos(r.ficha, p.data.pesos);
  if (erro) return { ok: false, error: erro };
  // mantém as casas de cada meta (ex.: lucro de uma casa só)
  const l = lideresFn([{ ...r.data, id: r.docId }]).find((x) => x.id === r.ficha.id);
  const ks: KpiPeso[] = (l?.kpis ?? []).map((t) => (t[2] ? [t[0], p.data.pesos[t[0]] ?? 0, t[2]] : [t[0], p.data.pesos[t[0]] ?? 0]) as KpiPeso).filter((t) => t[1] > 0);
  const data = { ...r.data, proposta: kpisParaTexto(ks), proposta_obs: p.data.obs.trim(), proposta_em: new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) };
  const { error } = await createServiceClient().from("gestao_docs").upsert({ colecao: "premissas", id: r.docId, data: data as Json, updated_at: new Date().toISOString() }, { onConflict: "colecao,id" });
  if (error) return { ok: false, error: "Não foi possível salvar. Tente de novo." };
  revalidatePath("/gestao");
  return { ok: true, message: "Recebido" };
}
