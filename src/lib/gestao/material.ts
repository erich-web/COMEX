// Gestão 2027: textos do material individual de cada líder (rascunho de 23/12, a calibrar com Erich).

import type { Lider } from "./metas";

export const DESAFIO: Record<string, string> = {
  michel: "Segurar a baixa temporada. Janeiro, fevereiro, setembro e outubro são os meses mais difíceis do ano. A escala e os extras certos nesses meses, com serviço nota 95, decidem o ano.",
  daniel: "Segurar a baixa temporada. Janeiro, fevereiro, setembro e outubro são os meses mais difíceis do ano. A escala e os extras certos nesses meses, com serviço nota 95, decidem o ano.",
  edinho: "CMV de 21% no ano, com fevereiro e março em 23%. Ficha técnica em 95% dos itens e desperdício sob controle na alta de maio a julho.",
  mikael: "CMV de 21% no ano, com fevereiro e março em 23%. Ficha técnica em 95% dos itens e desperdício sob controle na alta de maio a julho.",
  rosilene: "Estoque com 90% de acuracidade nas três casas de Campos e CMV no orçado. Comprar pelo consumo previsto, não pelo histórico.",
  vinicius: "O primeiro ano cheio da Mamma depois da obra. Levar o NPS de 58 para 80 e o faturamento a R$ 12 mi.",
  chico: "Risposta comida de 74 para cima com CMV de 22%. Prato no padrão em todos os turnos, com a casa no ritmo novo.",
  igor: "Baixar o prime cost de 58% para 52% sem perder o serviço nota 98. Fevereiro é o mês crítico (prime de 71%).",
  marcio: "A Amauri tem o maior custo de comida mais equipe do grupo, e janeiro é o mês mais difícil. Vender bem em janeiro e fevereiro e manter a equipe no tamanho certo.",
  claudio: "A Amauri tem o maior custo de comida mais equipe do grupo, e janeiro é o mês mais difícil. Vender bem em janeiro e fevereiro e manter a equipe no tamanho certo.",
  ju: "Levar o CMV de 31% em janeiro para 23% a partir de agosto. A meta da Amauri (CMV 2 p.p. menor) depende da cozinha. Nutricionista nota 95.",
  ernani: "Levar o CMV de 31% em janeiro para 23% a partir de agosto. A meta da Amauri (CMV 2 p.p. menor) depende da cozinha. Nutricionista nota 95.",
  claudi: "Levar o CMV de 31% em janeiro para 23% a partir de agosto. A meta da Amauri (CMV 2 p.p. menor) depende da cozinha. Nutricionista nota 95.",
  dani: "Levar o CMV de 31% em janeiro para 23% a partir de agosto. A meta da Amauri (CMV 2 p.p. menor) depende da cozinha. Nutricionista nota 95.",
  luciano: "Temporada curta: janeiro faz 17% do ano. Ganhar em janeiro e dezembro e segurar o CMO na baixa (46% em abril).",
  mauro: "CMV de 25% com sazonalidade forte. Compras ajustadas à baixa temporada e Risposta comida 89.",
  deise: "Lucro e prime cost no orçado em todas as casas, com caixa sem dívida. O primeiro trimestre aperta, e fevereiro precisa de plano.",
  rosiane: "A transição para a CBS sobe a alíquota em cerca de 1 p.p. em 2027. Manter a alíquota efetiva no orçado.",
  marilia: "CMO no orçado, com quadro de pelo menos 95% do aprovado e extras, dobras e rescisões dentro do limite de cada casa.",
  wesley: "Ficha técnica e estoque medidos nas casas, com o painel em dia. Meta sem dado não conta.",
  isabela: "Encher a baixa temporada: faturamento e NPS das casas, com eventos nos meses hoje vazios.",
  luiz: "São Paulo: a Amauri com prime de 61% e margem de 9%, e os Eventos SP (Casa Amauri e Quintal) começando do zero.",
  joao: "Búzios: a NAMI tem margem de 9% e temporada curta. O desafio é abrir receita fora da temporada.",
  felipe: "Dono do resultado da Mercearia Campos, a maior casa do grupo (meta de R$ 34,6 mi). Na região inteira, puxar vendas e experiência: faturamento, NPS e serviço, com quadro e rescisões no limite.",
  bruno: "Dono do resultado de Mamma Gorda, Bam Bam e Eventos Campos (Campos Hall e Catering). Na região inteira, responder por qualidade, eficiência e custo: prime cost, comida, nutricionista e estoque no orçado.",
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

// Ações desejáveis: recomendações e ideias a buscar no ano. Não pesam no bônus. Erich edita no painel (premissas lider_<id>.acoes ou acoes_<id>, uma por linha).
// Fonte: ata do COMEX de 22/12 (marcadas "COMEX 22/12") e sugestões nossas por cargo ("sugestão").
const C = " · COMEX 22/12", S = " · sugestão";
const SOCIO_COMUM = [`Prestar contas no COMEX todo mês: resultados, dificuldades e ideias (proposta do Erich)${C}`, `Abrir pelo menos uma receita nova no ano: eventos, novos negócios ou parcerias${C}`, `Reunião de resultado todo mês com cada casa da região${S}`];
const GARCOM = `Acompanhar cada garçom por ticket médio, número de tickets, vendas e NPS, para orientar o treino individual (ideia do Erich)${C}`;
const ACOES: Record<string, string[]> = {
  metria: [GARCOM, `Montar a escala da semana pelo movimento previsto${S}`, `Treinar o salão em venda sugestiva (vinho, sobremesa, café)${S}`, `Responder toda avaliação ruim da Risposta em até 24 horas${S}`],
  chef: [`Revisar o cardápio pela engenharia de menu: tirar pratos que vendem pouco e dão pouca margem${S}`, `Fechar a ficha técnica de todo prato novo antes de ele entrar no cardápio${S}`, `Aproveitar sobras de produção em pratos do dia${S}`, `Treinar um substituto para cada praça${S}`],
  estoque: [`Usar o CD e a prep como base comum das casas de Campos (ideia do Bruno)${C}`, `Negociar contrato anual com os três maiores fornecedores${S}`, `Apontar todo mês os itens com maior perda e o motivo${S}`],
  deise: [`Trazer o orçamento 2027 ao COMEX, um item de cada vez (preferência do Erich)${C}`, `Mandar informação financeira mais frequente, para os sócios corrigirem a rota no mês (pedido do Bruno)${C}`, `Atualizar o caixa da semana toda segunda-feira e avisar aportes com 30 dias${S}`],
  rosiane: [`Mapear o efeito da CBS por casa e propor como reduzir${S}`, `Revisar todo mês a alíquota efetiva e os créditos aproveitados${S}`, `Manter as obrigações fiscais em dia${S}`],
  marilia: [`Plano de retenção para as pessoas-chave de cada casa${S}`, `Escala de alta e baixa temporada combinada com os gerentes antes de cada temporada${S}`, `Entrevista de saída em toda rescisão, com o motivo registrado${S}`],
  wesley: [`Com o Erich, cortar pela metade o custo do rateio, com eficiência por IA e receita do conhecimento do grupo, como consultoria${C}`, `Fazer com o Erich os ajustes finos do modelo de metas${C}`, `Levar ao painel a venda, o ticket e o NPS de cada garçom${C}`, `Medir ficha técnica e acuracidade de estoque junto com as casas${S}`],
  isabela: [`Montar o planejamento de metas de marketing 2027${C}`, `Manter o básico bem feito e construir audiência e engajamento${C}`, `Buscar receitas especiais: patrocínios, collabs e ativações${C}`, `Marketing interno e indicadores de marketing${C}`, `Parcerias com influenciadores e sócios mais presentes nas redes${C}`, `Loja de produtos da Mercearia Amauri${C}`, `Avaliar assumir uma unidade de negócio: produção de conteúdo, marcas digitais com delivery ou eventos em SP (referência citada: R$ 1,5 a 2 mi)${C}`, `Visita mensal às casas para a zeladoria (uma das ideias de método)${C}`],
  luiz: [`Indicar, em cada casa de SP, as pessoas ligadas a cada indicador, sem tema com dois donos (proposta dele)${C}`, `Propor o método da nota de zeladoria das casas (pedido dele)${C}`, ...SOCIO_COMUM],
  felipe: [GARCOM, ...SOCIO_COMUM],
  bruno: [`Usar o CD e a prep como base comum de Campos${C}`, `Não deixar a pressa por vender comprometer CMV e prime cost${C}`, `Plano de manutenção das casas${C}`, `Celebrar as metas alcançadas, com almoços e sorteios (ideia dele)${C}`, ...SOCIO_COMUM],
  joao: [...SOCIO_COMUM],
};

/** Quem não é líder com bônus, mas tem ações: Erich e o grupo. */
export const ACOES_EXTRA: { id: string; nome: string; papel: string; itens: string[] }[] = [
  { id: "erich", nome: "Erich", papel: "CEO", itens: [`Desenvolver as metas próprias e trazê-las ao grupo: clima organizacional, novos negócios e gestão do caixa com transparência${C}`, `Dar a direção sobre quais negócios fazem sentido para o grupo (pedido de Isabela e Bruno)${C}`, `Trazer resultado novo, com receita ou economia (referência citada: R$ 5 a 6 mi)${C}`, `Com o Wesley, cortar pela metade o custo do rateio (IA e consultoria)${C}`, `Prestação de contas de cada sócio no COMEX em 2027${C}`] },
  { id: "grupo", nome: "Do grupo", papel: "dono a definir", itens: [`Nota de zeladoria das casas: checklist com nota, laudo predial com fotos, visita mensal e app com QR Code; método a definir (proposta do Luiz)${C}`, `Celebrar as metas alcançadas, com almoços e sorteios (Bruno)${C}`, `Adicional ligado ao resultado do grupo, para a colaboração entre casas (Erich); hoje parte disso está na trava por região${C}`, `Periodicidade: metas semestrais com revisão em agosto (Bruno), leitura trimestral com bônus anual (Luiz) e acompanhamento mensal no COMEX; recomendações, não decisões${C}`] },
];

export function acoesPadrao(l: Lider): string[] {
  if (ACOES[l.id]) return ACOES[l.id];
  if (l.time === "socio") return SOCIO_COMUM;
  if (l.id === "rosilene") return ACOES.estoque;
  return /chef/i.test(l.papel) ? ACOES.chef : ACOES.metria;
}

/** Ações salvas no painel (uma por linha) ou as sugeridas. */
export function acoesDe(l: { id: string } & Partial<Lider>, prem: { id?: unknown; acoes?: unknown }[], padrao?: string[]): { itens: string[]; salvo: boolean; doc: string } {
  const doc = padrao ? `acoes_${l.id}` : `lider_${l.id}`;
  const o = prem.find((p) => p.id === doc);
  const txt = typeof o?.acoes === "string" ? o.acoes : null;
  return txt != null ? { itens: txt.split("\n").map((t) => t.trim()).filter(Boolean), salvo: true, doc } : { itens: padrao ?? acoesPadrao(l as Lider), salvo: false, doc };
}

// Explicação simples de cada meta, para a conversa individual (linguagem do salão e da cozinha).
export const EXPLICA: Record<string, string> = {
  fat: "Quanto a casa vende no ano. Cresce com casa cheia, ticket maior e venda sugestiva.",
  lucro: "O que sobra depois de pagar tudo. É daqui que sai o bônus.",
  margem: "De cada R$ 100 vendidos, quanto sobra no fim.",
  cmv: "Quanto se gasta com comida e bebida para cada R$ 100 vendidos. Desperdício e porção fora da ficha aumentam esse número.",
  cmo: "Quanto se gasta com a equipe para cada R$ 100 vendidos. Escala certa para o movimento mantém o número no lugar.",
  prime: "Comida e bebida mais equipe, juntas, para cada R$ 100 vendidos.",
  estrutura: "Gastos da casa funcionando: energia, gás, manutenção, limpeza.",
  imp: "Quanto vai de imposto para cada R$ 100 vendidos.",
  r_comida: "A nota que o cliente dá para a comida na pesquisa Risposta.",
  r_servico: "A nota que o cliente dá para o atendimento na pesquisa Risposta.",
  r_ambiente: "A nota que o cliente dá para o ambiente na pesquisa Risposta.",
  nps: "Quantos clientes recomendariam a casa, menos quantos não recomendariam.",
  nutri: "A nota da visita da nutricionista: higiene, armazenamento e boas práticas.",
  acur: "O quanto o estoque contado bate com o estoque do sistema.",
  ficha: "Quantos pratos têm ficha técnica, para sair sempre igual.",
  quadro: "Quantas vagas aprovadas estão preenchidas.",
  extras: "Gasto com extras, para cada R$ 100 vendidos.",
  dobras: "Gasto com dobras, para cada R$ 100 vendidos.",
  rescisoes: "Gasto com desligamentos, para cada R$ 100 vendidos. Reter gente boa baixa esse número.",
  acess: "Dinheiro novo que vem de fora das casas: eventos, patrocínios, parcerias.",
};
