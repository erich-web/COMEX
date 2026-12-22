"use server";

import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createServiceClient, hasServiceRole } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";
import type { Json } from "@/lib/supabase/database.types";
import { lideresFn } from "@/lib/gestao/metas";
import { CARTAS_PESO, NOME_CASA, chaveVoto, itemAtual, itensFn, nomeDe, nomeKpi, novaSessao, papelDe, resumoDono, resumoPeso, votosAtuais, type Participante, type Sessao } from "@/lib/gestao/poker";
import { fail, msg } from "./_helpers";

const codigo = z.string().regex(/^[a-z0-9]{6}$/);
const pid = z.string().regex(/^[a-z0-9]{8,24}$/);
const db = () => createServiceClient();
// Sessões e votos ficam em gestao_docs, na coleção real_sem, com id começando por "poker_" (a tela da gestão ignora esses ids).
const COL = "real_sem";
const semChave = () => fail("A votação pelo celular precisa da chave de serviço do Supabase no servidor.");

async function lerSessao(c: string): Promise<Sessao | null> {
  const { data } = await db().from("gestao_docs").select("data").eq("colecao", COL).eq("id", `poker_s_${c}`).maybeSingle();
  return (data?.data as unknown as Sessao) ?? null;
}
async function lerParticipantes(c: string): Promise<Participante[]> {
  const { data } = await db().from("gestao_docs").select("data").eq("colecao", COL).like("id", `poker_p_${c}_%`);
  return (data ?? []).map((r) => r.data as unknown as Participante);
}
async function gravar(id: string, d: unknown) {
  return db().from("gestao_docs").upsert({ colecao: COL, id: `poker_${id}`, data: d as Json, updated_at: new Date().toISOString() }, { onConflict: "colecao,id" });
}

/* ---------- facilitador (só admin) ---------- */

export async function pokerCriar(casa: string): Promise<ActionResult<{ codigo: string }>> {
  await requireAdmin();
  if (!NOME_CASA[casa]) return fail("Casa inválida.");
  if (!hasServiceRole()) return semChave();
  const supabase = await createClient();
  const { data: prem } = await supabase.from("gestao_docs").select("id, data").eq("colecao", "premissas");
  const lideres = lideresFn((prem ?? []).map((r) => ({ ...(r.data as object), id: r.id })));
  const c = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join("");
  const { error } = await gravar(`s_${c}`, novaSessao(c, casa, lideres));
  if (error) return fail(msg(error));
  return { ok: true, data: { codigo: c } };
}

export async function pokerPainel(c: string): Promise<ActionResult<{ sessao: Sessao; participantes: Participante[] }>> {
  await requireAdmin();
  if (!codigo.safeParse(c).success) return fail("Código inválido.");
  if (!hasServiceRole()) return semChave();
  const sessao = await lerSessao(c);
  if (!sessao) return fail("Dinâmica não encontrada.");
  return { ok: true, data: { sessao, participantes: await lerParticipantes(c) } };
}

const sessaoSchema = z.object({
  codigo, casa: z.string().max(20), kpis: z.array(z.string().max(20)).max(40), cands: z.array(z.string().max(20)).max(20),
  etapa: z.enum(["dono", "peso", "fim"]), idx: z.number().int().min(0).max(500), rodada: z.number().int().min(1).max(999), revelado: z.boolean(),
  donos: z.record(z.string().max(20), z.array(z.string().max(20)).max(20)), pesos: z.record(z.string().max(50), z.number().min(0).max(100)),
  ativa: z.boolean(), aplicado: z.boolean().optional(),
});

export async function pokerSalvar(s: Sessao): Promise<ActionResult> {
  await requireAdmin();
  const p = sessaoSchema.safeParse(s);
  if (!p.success) return fail("Dados inválidos.");
  if (!hasServiceRole()) return semChave();
  const { error } = await gravar(`s_${p.data.codigo}`, p.data);
  return error ? fail(msg(error)) : { ok: true };
}

/* ---------- quem vota (público, sem login, sem valores) ---------- */

export type EstadoPublico = {
  casa: string; ativa: boolean; etapa: Sessao["etapa"]; chave: string; passo: number; total: number;
  meta: string | null; pessoa: string | null; candidatos: { id: string; nome: string; papel: string }[]; cartas: number[];
  revelado: boolean; meuVoto: string | null; votaram: number; presentes: number;
  resultado: { dono?: { nome: string; quem: string[] }[]; nenhum?: string[]; peso?: { nome: string; v: number }[]; mediana?: number | null } | null;
};

export async function pokerEstado(c: string, p: string): Promise<ActionResult<EstadoPublico>> {
  if (!codigo.safeParse(c).success || !pid.safeParse(p).success) return fail("Código inválido.");
  if (!hasServiceRole()) return semChave();
  const s = await lerSessao(c);
  if (!s) return fail("Não achei essa dinâmica. Confira o código.");
  const ps = await lerParticipantes(c);
  const it = itemAtual(s);
  const votos = votosAtuais(s, ps);
  const ch = chaveVoto(s);
  let resultado: EstadoPublico["resultado"] = null;
  if (s.revelado && it) {
    if (it.etapa === "dono") { const r = resumoDono(s, votos); resultado = { dono: r.linhas.filter((l) => l.quem.length).map((l) => ({ nome: l.nome, quem: l.quem })), nenhum: r.nenhum }; }
    else { const r = resumoPeso(votos); resultado = { peso: r.vs, mediana: r.mediana }; }
  }
  return {
    ok: true,
    data: {
      casa: NOME_CASA[s.casa] ?? s.casa, ativa: s.ativa, etapa: s.etapa, chave: ch, passo: s.idx + 1, total: itensFn(s).length,
      meta: it ? nomeKpi(it.k) : null, pessoa: it && it.etapa === "peso" ? nomeDe(it.pessoa) : null,
      candidatos: s.cands.map((id) => ({ id, nome: nomeDe(id), papel: papelDe(id) })), cartas: CARTAS_PESO,
      revelado: s.revelado, meuVoto: ps.find((x) => x.pid === p)?.votos[ch] ?? null, votaram: votos.length, presentes: ps.length, resultado,
    },
  };
}

export async function pokerEntrar(c: string, p: string, nome: string): Promise<ActionResult> {
  const n = z.string().trim().min(1).max(40).safeParse(nome);
  if (!codigo.safeParse(c).success || !pid.safeParse(p).success || !n.success) return fail("Digite seu nome.");
  if (!hasServiceRole()) return semChave();
  const s = await lerSessao(c);
  if (!s || !s.ativa) return fail("Essa dinâmica não está aberta.");
  const ps = await lerParticipantes(c);
  const eu = ps.find((x) => x.pid === p);
  if (!eu && ps.length >= 60) return fail("A sala está cheia.");
  const { error } = await gravar(`p_${c}_${p}`, { pid: p, nome: n.data, votos: eu?.votos ?? {} });
  return error ? fail(msg(error)) : { ok: true };
}

export async function pokerVotar(c: string, p: string, chave: string, valor: string): Promise<ActionResult> {
  if (!codigo.safeParse(c).success || !pid.safeParse(p).success) return fail("Código inválido.");
  if (!hasServiceRole()) return semChave();
  const s = await lerSessao(c);
  if (!s || !s.ativa) return fail("Essa dinâmica não está aberta.");
  if (chave !== chaveVoto(s) || s.revelado) return fail("Essa votação já fechou.");
  const it = itemAtual(s);
  if (!it) return fail("Não há votação agora.");
  const ok = it.etapa === "dono"
    ? valor === "" || valor === "ninguem" || valor.split(",").every((id) => s.cands.includes(id))
    : valor === "" || CARTAS_PESO.includes(Number(valor));
  if (!ok) return fail("Voto inválido.");
  const ps = await lerParticipantes(c);
  const eu = ps.find((x) => x.pid === p);
  if (!eu) return fail("Entre com seu nome primeiro.");
  // guarda só os votos da sessão, um por item e rodada
  const votos = { ...eu.votos, [chave]: valor };
  const { error } = await gravar(`p_${c}_${p}`, { ...eu, votos });
  return error ? fail(msg(error)) : { ok: true };
}
