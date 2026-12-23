// Gestão 2027: textos do material individual de cada líder (rascunho de 23/12, a calibrar com Erich).

import type { Lider } from "./metas";

export const DESAFIO: Record<string, string> = {
  michel: "Segurar a baixa temporada. No orçamento, janeiro, fevereiro, setembro e outubro fecham no prejuízo (fevereiro com CMO de 44%). A escala e os extras certos nesses meses, com serviço nota 95, decidem o ano.",
  daniel: "Segurar a baixa temporada. No orçamento, janeiro, fevereiro, setembro e outubro fecham no prejuízo (fevereiro com CMO de 44%). A escala e os extras certos nesses meses, com serviço nota 95, decidem o ano.",
  edinho: "CMV de 21% no ano, com fevereiro e março em 23%. Ficha técnica em 95% dos itens e desperdício sob controle na alta de maio a julho.",
  mikael: "CMV de 21% no ano, com fevereiro e março em 23%. Ficha técnica em 95% dos itens e desperdício sob controle na alta de maio a julho.",
  rosilene: "Estoque com 90% de acuracidade nas três casas de Campos e CMV no orçado. Comprar pelo consumo previsto, não pelo histórico.",
  vinicius: "O primeiro ano cheio da Mamma depois da obra. Levar o NPS de 58 para 80 e o faturamento a R$ 12 mi.",
  chico: "Risposta comida de 74 para cima com CMV de 22%. Prato no padrão em todos os turnos, com a casa no ritmo novo.",
  igor: "Baixar o prime cost de 58% para 52% sem perder o serviço nota 98. Fevereiro é o mês crítico (prime de 71%).",
  marcio: "A Amauri tem o maior prime cost do grupo (61%) e janeiro fecha no vermelho. Receita de janeiro e fevereiro e CMO no orçado.",
  claudio: "A Amauri tem o maior prime cost do grupo (61%) e janeiro fecha no vermelho. Receita de janeiro e fevereiro e CMO no orçado.",
  ju: "Levar o CMV de 31% em janeiro para 23% a partir de agosto. A meta da Amauri (CMV 2 p.p. menor) depende da cozinha. Nutricionista nota 95.",
  ernani: "Levar o CMV de 31% em janeiro para 23% a partir de agosto. A meta da Amauri (CMV 2 p.p. menor) depende da cozinha. Nutricionista nota 95.",
  claudi: "Levar o CMV de 31% em janeiro para 23% a partir de agosto. A meta da Amauri (CMV 2 p.p. menor) depende da cozinha. Nutricionista nota 95.",
  dani: "Levar o CMV de 31% em janeiro para 23% a partir de agosto. A meta da Amauri (CMV 2 p.p. menor) depende da cozinha. Nutricionista nota 95.",
  luciano: "Temporada curta: janeiro faz 17% do ano. Ganhar em janeiro e dezembro e segurar o CMO na baixa (46% em abril).",
  mauro: "CMV de 25% com sazonalidade forte. Compras ajustadas à baixa temporada e Risposta comida 89.",
  deise: "Realizado no painel até o dia 5 de cada mês e caixa sem dívida. O primeiro trimestre aperta, e fevereiro precisa de plano.",
  rosiane: "A transição para a CBS sobe a alíquota em cerca de 1 p.p. em 2027. Manter a alíquota efetiva no orçado e 100% das obrigações em dia.",
  marilia: "CMO no orçado, com quadro de pelo menos 95% do aprovado e extras, dobras e rescisões dentro do limite de cada casa.",
  wesley: "Painel e BI em dia até o dia 5, com ficha técnica e estoque medidos nas casas. Meta sem dado não conta.",
  isabela: "Encher a baixa temporada e o Campos Hall: R$ 2,9 mi de receita no CH e evento em 3 dos 5 meses hoje vazios.",
  luiz: "São Paulo: a Amauri com prime de 61% e margem de 9%, e os Eventos SP (Casa Amauri e Quintal) começando do zero.",
  joao: "Búzios: a NAMI tem margem de 9% e temporada curta. O desafio é abrir receita fora da temporada.",
  felipe: "Dono do resultado da Mercearia Campos, a maior casa do grupo (meta de R$ 34,6 mi). Na região inteira, puxar vendas e experiência: cada garçom com meta de venda e de NPS, e quadro e rescisões no limite.",
  bruno: "Dono do resultado de Mamma Gorda, Bam Bam, Campos Hall e Catering. Na região inteira, responder por qualidade, eficiência e custo: prime cost, estrutura, comida e estoque no orçado.",
};

const DIA: Record<string, string[]> = {
  metria: ["Abrir e fechar o turno com a escala certa para o movimento previsto.", "Acompanhar Risposta e NPS toda semana e responder cliente em até 24 horas.", "Aprovar extras e dobras antes de acontecerem, não depois.", "Vender: bebidas, sobremesas e eventos fazem a diferença no faturamento."],
  chef: ["Todo prato no padrão da ficha técnica.", "Pedido de compra pelo consumo previsto da semana.", "Inventário semanal dos principais itens e controle de desperdício.", "Receber a nutricionista e fechar os apontamentos no mesmo mês."],
  estoque: ["Inventário semanal dos itens principais e mensal completo.", "Cotar e comprar pelo consumo previsto.", "Conferir o recebimento contra o pedido.", "Avisar o chef no mesmo dia quando o CMV sair da linha."],
  deise: ["Fechar o realizado no painel até o dia 5.", "Atualizar o caixa da semana toda segunda-feira.", "Avisar com 30 dias de antecedência quando uma empresa for precisar de aporte."],
  rosiane: ["Apurar e pagar as guias no prazo.", "Revisar todo mês a alíquota efetiva de cada casa.", "Preparar o grupo para a CBS."],
  marilia: ["Acompanhar quadro, extras, dobras e rescisões por casa toda semana.", "Aprovar contratações contra o quadro aprovado.", "Treinar os líderes em escala."],
  wesley: ["Manter o painel e os dados em dia.", "Lançar os indicadores das casas até o dia 5.", "Medir ficha técnica e acuracidade junto com as casas."],
  isabela: ["Calendário de ações para a baixa temporada.", "Vender o Campos Hall e os eventos.", "Cuidar da reputação (Risposta e NPS) junto com as casas."],
  socio: ["Uma reunião de resultado por mês com cada casa da região.", "Decidir rápido sobre os desvios do painel.", "Abrir receitas novas: eventos, patrocínios e parcerias.", "Cuidar das pessoas-chave de cada casa."],
};

export function diaADia(l: Lider): string[] {
  if (l.time === "socio") return DIA.socio;
  if (DIA[l.id]) return DIA[l.id];
  if (l.id === "rosilene") return DIA.estoque;
  return /chef/i.test(l.papel) ? DIA.chef : DIA.metria;
}

export function frequencia(k: string): string {
  if (k === "garcom_venda" || k === "garcom_nps") return "Mensal, por garçom";
  if (["fat", "lucro", "lucro_regiao", "margem", "estrutura", "fixas", "cmv", "cmo", "prime", "desp", "imp"].includes(k)) return "Mensal, pelo DRE fechado até o dia 5";
  if (["r_comida", "r_servico", "r_ambiente", "nps", "quadro", "extras", "dobras", "rescisoes"].includes(k)) return "Mensal, com acompanhamento semanal";
  if (k === "nutri") return "Mensal, na visita da nutricionista";
  if (k === "acur") return "Mensal, no inventário";
  if (k === "painel_d5") return "Todo dia 5";
  return "Mensal";
}
