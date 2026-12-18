-- Gestão 2027: orçamento, meta e realizado do grupo (só administradores)
create table if not exists gestao_docs (
  colecao text not null check (colecao in ('premissas','iniciativas','real_mes','real_sem')),
  id text not null check (id ~ '^[a-z0-9_\-]{1,80}$'),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references profiles(id) on delete set null,
  primary key (colecao, id)
);

alter table gestao_docs enable row level security;
create policy "gestao: admin" on gestao_docs for all to authenticated using (is_admin()) with check (is_admin());

insert into gestao_docs (colecao, id, data) values
  ('premissas','campos','{"id": "campos", "nome": "Mercearia Campos", "tipo": "rest", "orc_receita": 32000000, "meta_rec_pct": 8, "cmv_pp": 0, "cmo_pp": 0, "imp_pp": 2, "desp_pp": 0, "caixa_inicial": 0, "dono": "", "dono_receita": "", "dono_cmv": "", "dono_cmo": "", "dono_impostos": "", "dono_despesas": ""}'::jsonb),
  ('premissas','amauri','{"id": "amauri", "nome": "Mercearia Amauri", "tipo": "rest", "orc_receita": 16500000, "meta_rec_pct": 8, "cmv_pp": 2, "cmo_pp": 0, "imp_pp": 1, "desp_pp": 0, "caixa_inicial": 1500000, "dono": "", "dono_receita": "", "dono_cmv": "", "dono_cmo": "", "dono_impostos": "", "dono_despesas": ""}'::jsonb),
  ('premissas','mamma','{"id": "mamma", "nome": "Mamma Gorda", "tipo": "rest", "orc_receita": 12000000, "meta_rec_pct": 8, "cmv_pp": 1, "cmo_pp": 0, "imp_pp": 1, "desp_pp": 0, "caixa_inicial": 0, "dono": "", "dono_receita": "", "dono_cmv": "", "dono_cmo": "", "dono_impostos": "", "dono_despesas": ""}'::jsonb),
  ('premissas','nami','{"id": "nami", "nome": "NAMI", "tipo": "rest", "orc_receita": 7300000, "meta_rec_pct": 8, "cmv_pp": 1, "cmo_pp": 0, "imp_pp": 1, "desp_pp": 0, "caixa_inicial": 0, "dono": "", "dono_receita": "", "dono_cmv": "", "dono_cmo": "", "dono_impostos": "", "dono_despesas": ""}'::jsonb),
  ('premissas','bambam','{"id": "bambam", "nome": "Bam Bam Café", "tipo": "rest", "orc_receita": 6400000, "meta_rec_pct": 8, "cmv_pp": 1, "cmo_pp": 0, "imp_pp": 1, "desp_pp": 0, "caixa_inicial": 0, "dono": "", "dono_receita": "", "dono_cmv": "", "dono_cmo": "", "dono_impostos": "", "dono_despesas": ""}'::jsonb),
  ('premissas','casa_amauri','{"id": "casa_amauri", "nome": "Casa Amauri e Quintal (eventos SP)", "tipo": "evento", "orc_receita": 1667000, "meta_rec_pct": 8, "cmv_pp": 0, "cmo_pp": 0, "imp_pp": 0, "desp_pp": 0, "caixa_inicial": 0, "dono": "", "dono_receita": "", "dono_cmv": "", "dono_cmo": "", "dono_impostos": "", "dono_despesas": ""}'::jsonb),
  ('premissas','catering','{"id": "catering", "nome": "RPE Catering (Campos do Jordão)", "tipo": "evento", "orc_receita": 1667000, "meta_rec_pct": 8, "cmv_pp": 0, "cmo_pp": 0, "imp_pp": 0, "desp_pp": 0, "caixa_inicial": 0, "dono": "", "dono_receita": "", "dono_cmv": "", "dono_cmo": "", "dono_impostos": "", "dono_despesas": ""}'::jsonb),
  ('premissas','properties','{"id": "properties", "nome": "RPE Properties", "tipo": "prop", "caixa_inicial": 0, "dono": ""}'::jsonb),
  ('premissas','empreendimentos','{"id": "empreendimentos", "nome": "RPE Empreendimentos", "tipo": "emp", "caixa_inicial": 0, "dono": ""}'::jsonb),
  ('premissas','holding','{"id": "holding", "nome": "RPE Holding", "tipo": "holding", "caixa_inicial": 0, "dono": ""}'::jsonb),
  ('iniciativas','zur_luva','{"id": "zur_luva", "nome": "Zur Suítes: luva do arrendamento", "ent": "properties", "tipo": "receita", "valor_mes": 200000, "inicio": 1, "fim": 1, "dono": "", "status": "Contratado", "obs": "Informado por Erich"}'::jsonb),
  ('iniciativas','zur_arrend','{"id": "zur_arrend", "nome": "Zur Suítes: arrendamento mensal", "ent": "properties", "tipo": "receita", "valor_mes": 22000, "inicio": 1, "fim": 12, "dono": "", "status": "Contratado", "obs": "Informado por Erich"}'::jsonb),
  ('iniciativas','aluguel_novo','{"id": "aluguel_novo", "nome": "Novo aluguel", "ent": "properties", "tipo": "receita", "valor_mes": 10000, "inicio": 2, "fim": 12, "dono": "", "status": "Contratado", "obs": "Informado por Erich"}'::jsonb),
  ('iniciativas','venda_imoveis','{"id": "venda_imoveis", "nome": "Venda de imóveis e ativos", "ent": "properties", "tipo": "receita", "valor_mes": 0, "inicio": 1, "fim": 12, "dono": "", "status": "A definir", "obs": "Preencher valor e mês"}'::jsonb),
  ('iniciativas','fin_refin','{"id": "fin_refin", "nome": "Refinanciar dívidas para baixar despesa financeira", "ent": "properties", "tipo": "economia", "valor_mes": 10000, "inicio": 4, "fim": 12, "dono": "", "status": "Sugestão", "obs": "Sugestão: ~R$ 10 mil/mês de juros a menos a partir de abril (Properties paga R$ 1,7 mi/ano entre financiamentos, juros e tarifas)"}'::jsonb),
  ('iniciativas','patrocinio','{"id": "patrocinio", "nome": "Patrocínios (bebidas, fornecedores, Festival de Inverno)", "ent": "holding", "tipo": "receita", "valor_mes": 20000, "inicio": 3, "fim": 12, "dono": "", "status": "Sugestão", "obs": "Sugestão a validar"}'::jsonb),
  ('iniciativas','novos_negocios','{"id": "novos_negocios", "nome": "Novos negócios", "ent": "holding", "tipo": "receita", "valor_mes": 0, "inicio": 1, "fim": 12, "dono": "", "status": "A definir", "obs": "Preencher valor e mês"}'::jsonb)
on conflict (colecao, id) do nothing;
