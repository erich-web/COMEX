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

// Abertura da apresentação individual (Erich, 24/12): agradecer o ano, cultura, hospitalidade e por que a pessoa recebeu o link.
export type Abertura = { titulo: string; paragrafos: string[]; cultura: [string, string][]; assinatura: string };
export function aberturaDe(l: Lider): Abertura {
  return {
    titulo: `${l.nome}, obrigado por 2026.`,
    paragrafos: [
      "Antes de falar de metas, queremos agradecer. 2026 foi um ano de muito trabalho: casa cheia na alta, baixa temporada apertada, obra, equipes novas e muita coisa resolvida no meio do turno. Nada disso anda sem gente que assume e faz acontecer. Você foi parte disso.",
      "Somos um negócio de hospitalidade. Não vendemos só comida e bebida: vendemos a sensação de ser bem recebido. Isso começa no jeito como tratamos a nossa própria equipe e chega ao cliente em cada mesa, em cada prato e em cada evento.",
      "Se você está recebendo este link, é porque é uma das pessoas que tocam o barco. É para você que a equipe olha quando o turno aperta, e é por você que o nosso padrão chega até o cliente.",
      "Por isso queremos construir 2027 junto com você. Nas próximas telas estão o que esperamos de você como líder, o seu desafio do ano, as metas sugeridas e um espaço para você dizer onde acha que faz mais diferença.",
    ],
    cultura: [
      ["Hospitalidade genuína", "Receber bem quem chega, seja cliente ou colega."],
      ["Dono do resultado", "Cuidar da casa como se fosse sua, inclusive do custo."],
      ["Padrão todo dia", "O cliente da terça no almoço merece o mesmo da sexta à noite."],
      ["Falar cedo", "Problema contado cedo é problema pequeno."],
      ["Time antes de estrela", "Ninguém ganha sozinho. Líder bom forma gente."],
    ],
    assinatura: "Erich e os sócios do Grupo RPE",
  };
}

// O que esperamos de cada pessoa como líder, por cargo (rascunho de 24/12, Erich confirma os cargos).
export type Lideranca = { intro: string; itens: string[] };
const LID: Record<string, Lideranca> = {
  metria: {
    intro: "O seu desafio em 2027 é ser a ponta da flecha da casa: ir na frente e puxar o time do salão, a venda e a experiência do cliente. Você é a cara da casa. O cliente lembra de como foi recebido, e a equipe faz o que vê você fazer.",
    itens: [
      "Liderar pelo exemplo no salão: presente nos horários de pico, recebendo e circulando.",
      "Formar a equipe: treinar, dar retorno a cada garçom e preparar quem pode crescer.",
      "Cuidar do clima: escala justa, conversa franca e reconhecimento na hora.",
      "Ser dono do turno: casa aberta no padrão, problema resolvido na hora e nenhum cliente indo embora insatisfeito sem que você saiba.",
      "Olhar o número: vender bem e gastar certo (extras e dobras) também é serviço.",
      "Jogar junto com a cozinha: salão e cozinha são um time só.",
    ],
  },
  chef: {
    intro: "Você é o padrão da casa. Cada prato que sai da sua cozinha é a promessa da marca.",
    itens: [
      "Garantir o padrão em todos os turnos, inclusive quando você não está.",
      "Formar a brigada: ficha técnica ensinada, substituto em cada praça e gente crescendo.",
      "Ser dono do custo: comprar certo, desperdiçar pouco e saber o CMV da semana.",
      "Cozinha limpa, segura e organizada: a visita da nutricionista é rotina, não susto.",
      "Firmeza com respeito: ninguém aprende no grito.",
      "Parceria com o salão: ouvir o que o cliente diz e ajustar.",
    ],
  },
  estoque: {
    intro: "Você protege o que a casa tem de mais caro depois da equipe: o insumo.",
    itens: [
      "Rigor: um estoque confiável é a base de todo o resto.",
      "Antecipar: comprar pelo que vem e avisar antes de faltar ou sobrar.",
      "Trabalhar junto com os chefs e dizer a verdade cedo quando o custo sai da linha.",
      "Negociar com firmeza e manter bons fornecedores por perto.",
      "Deixar processos que funcionam mesmo quando você não está.",
    ],
  },
  deise: {
    intro: "Você serve as casas e dá ao grupo a verdade dos números. É com ela que decidimos.",
    itens: [
      "Mostrar os números cedo e sem rodeio, principalmente quando são ruins.",
      "Manter o caixa sempre à frente: avisar antes de faltar.",
      "Ajudar cada líder a entender o próprio resultado.",
      "Criar prazos e processos que todos conseguem seguir.",
      "Organizar e desenvolver a equipe do financeiro.",
    ],
  },
  rosiane: {
    intro: "Você protege o grupo do risco fiscal e encontra a carga certa, dentro da lei.",
    itens: [
      "Zero surpresa com o fisco: prazo e conformidade em todas as empresas.",
      "Antecipar a reforma tributária (CBS) e traduzir o impacto para cada casa.",
      "Buscar a carga certa, dentro da lei.",
      "Explicar de forma simples: o líder precisa entender o porquê.",
    ],
  },
  marilia: {
    intro: "A nossa cultura passa por você. As pessoas que contratamos e formamos são a nossa hospitalidade.",
    itens: [
      "Contratar, integrar e desenvolver pelo jeito RPE de receber.",
      "Formar líderes: escala, conversa difícil e retorno.",
      "Equipe no tamanho certo, com regra clara de extras e dobras.",
      "Ouvir a equipe e trazer cedo o que não vai bem.",
      "Reconhecer quem faz acontecer.",
    ],
  },
  wesley: {
    intro: "Você dá ao grupo dados em que dá para confiar. Meta sem dado não conta.",
    itens: [
      "Dado confiável e no prazo, em todas as casas.",
      "Ferramentas simples, que o líder usa de verdade.",
      "Ensinar as casas a ler o painel e agir pelo que ele mostra.",
      "Automatizar o que hoje é manual.",
    ],
  },
  isabela: {
    intro: "Você conta a história das nossas casas e traz o cliente de volta, também na baixa temporada.",
    itens: [
      "Contar a história das marcas com a hospitalidade no centro.",
      "Encher a baixa temporada com ações e eventos.",
      "Cuidar da reputação junto com as casas.",
      "Medir o que funciona e cortar o que não funciona.",
    ],
  },
  socio: {
    intro: "Você é dono. Os líderes da região olham para você para saber o que importa.",
    itens: [
      "Dar direção: metas claras e prioridades da região.",
      "Desenvolver os líderes das casas, com tempo, retorno e apoio para crescer.",
      "Ser exemplo da cultura e da hospitalidade, dentro e fora da casa.",
      "Decidir rápido e cobrar com justiça.",
      "Cuidar do resultado e do caixa como sócio, pensando no grupo inteiro.",
      "Abrir caminhos novos: receitas, parcerias e pessoas.",
    ],
  },
};

export function liderancaDe(l: Lider): Lideranca {
  if (l.time === "socio") return LID.socio;
  if (LID[l.id]) return LID[l.id];
  if (l.id === "rosilene") return LID.estoque;
  if (/chef/i.test(l.papel)) return LID.chef;
  if (/cozinha/i.test(l.papel)) return { ...LID.metria, itens: [...LID.metria.itens, "Como você também cuida da cozinha, o padrão do prato e o custo são seus."] };
  return LID.metria;
}

// Mensagem de envio do link, uma por pessoa (Erich, 24/12): agradecer o ano, boas festas e o que fazer. Prazo: 5 de janeiro.
export const PRAZO_CALIBRAGEM = "5 de janeiro";
const MSG: Record<string, [string, string]> = {
  michel: ["Obrigado por estar à frente do salão da Mercearia Campos em 2026, recebendo cada cliente do jeito RPE.", "Em 2027, quero você como ponta da flecha da casa, principalmente na baixa temporada."],
  daniel: ["Obrigado por estar à frente do salão da Mercearia Campos em 2026, recebendo cada cliente do jeito RPE.", "Em 2027, quero você como ponta da flecha da casa, principalmente na baixa temporada."],
  edinho: ["Obrigado por cuidar da cozinha da Mercearia Campos em 2026. Cada prato que sai dali leva o nome da casa.", "Em 2027, o foco é o prato no padrão com o custo no lugar, inclusive na alta de maio a julho."],
  mikael: ["Obrigado por cuidar da cozinha da Mercearia Campos em 2026. Cada prato que sai dali leva o nome da casa.", "Em 2027, o foco é o prato no padrão com o custo no lugar, inclusive na alta de maio a julho."],
  rosilene: ["Obrigado por cuidar do estoque e das compras das casas de Campos em 2026.", "Em 2027, o desafio é um estoque em que todo mundo confia, nas três casas."],
  vinicius: ["Obrigado por estar à frente do salão da Mamma Gorda em 2026, num ano que teve até obra.", "Em 2027, a Mamma tem o primeiro ano cheio depois da obra, e quero você como ponta da flecha dessa virada."],
  chico: ["Obrigado por cuidar da cozinha da Mamma Gorda em 2026, num ano que teve até obra.", "Em 2027, o desafio é o prato no padrão em todos os turnos, com a casa no ritmo novo."],
  igor: ["Obrigado por tocar o Bam Bam em 2026, no salão e na cozinha.", "Em 2027, o desafio é ganhar eficiência sem perder o serviço que faz o Bam Bam ser o Bam Bam."],
  marcio: ["Obrigado por estar à frente do salão da Mercearia Amauri em 2026, recebendo cada cliente do jeito RPE.", "Em 2027, quero você como ponta da flecha da Amauri, vendendo bem desde janeiro."],
  claudio: ["Obrigado por estar à frente do salão da Mercearia Amauri em 2026, recebendo cada cliente do jeito RPE.", "Em 2027, quero você como ponta da flecha da Amauri, vendendo bem desde janeiro."],
  ju: ["Obrigado por cuidar da cozinha da Mercearia Amauri em 2026. Cada prato que sai dali leva o nome da casa.", "Em 2027, a meta de custo da Amauri passa pela cozinha, e conto com você nisso."],
  ernani: ["Obrigado por cuidar da cozinha da Mercearia Amauri em 2026. Cada prato que sai dali leva o nome da casa.", "Em 2027, a meta de custo da Amauri passa pela cozinha, e conto com você nisso."],
  claudi: ["Obrigado por cuidar da cozinha da Mercearia Amauri em 2026. Cada prato que sai dali leva o nome da casa.", "Em 2027, a meta de custo da Amauri passa pela cozinha, e conto com você nisso."],
  dani: ["Obrigado por cuidar da cozinha da Mercearia Amauri em 2026. Cada prato que sai dali leva o nome da casa.", "Em 2027, a meta de custo da Amauri passa pela cozinha, e conto com você nisso."],
  luciano: ["Obrigado por estar à frente do salão da NAMI em 2026, recebendo cada cliente do jeito RPE.", "Em 2027, quero você como ponta da flecha da NAMI, aproveitando ao máximo a temporada de Búzios."],
  mauro: ["Obrigado por cuidar da cozinha da NAMI em 2026. Cada prato que sai dali leva o nome da casa.", "Em 2027, o desafio é acompanhar a sazonalidade de Búzios nas compras, com o prato sempre no padrão."],
  deise: ["Obrigado por cuidar dos números e do caixa do grupo em 2026.", "Em 2027, caixa sem dívida continua sendo a nossa prioridade, e conto com você na frente disso."],
  rosiane: ["Obrigado por cuidar da parte fiscal do grupo em 2026.", "2027 traz a CBS, e você vai ser essencial para atravessarmos bem essa mudança."],
  marilia: ["Obrigado por cuidar das pessoas do grupo em 2026.", "Em 2027, conto com você para levar a nossa cultura a cada contratação e a cada líder que formarmos."],
  wesley: ["Obrigado por cuidar dos dados e das ferramentas do grupo em 2026.", "Em 2027, dado confiável em todas as casas é o que faz as metas valerem, e isso passa por você."],
  isabela: ["Obrigado por cuidar das nossas marcas em 2026.", "Em 2027, o desafio é encher a baixa temporada e trazer o cliente de volta."],
  luiz: ["Obrigado por tocar São Paulo comigo em 2026.", "Em 2027, a Amauri e os Eventos SP precisam de você na frente."],
  joao: ["Obrigado por tocar Búzios comigo em 2026.", "Em 2027, o desafio é abrir receita em Búzios também fora da temporada."],
  felipe: ["Obrigado por tocar Campos comigo em 2026.", "Em 2027, você fica à frente da Mercearia Campos e puxa vendas e experiência na região."],
  bruno: ["Obrigado por tocar Campos comigo em 2026.", "Em 2027, você fica à frente da Mamma, do Bam Bam e dos Eventos Campos, e cuida de qualidade e custo na região."],
};

export function mensagemDe(l: Lider, link: string): string {
  const [obrigado, desafio] = MSG[l.id] ?? ["Obrigado por tudo o que você fez em 2026.", "Em 2027, conto com você."];
  return [
    `Oi, ${l.nome}! ${obrigado} Boas festas para você e para a sua família!`,
    `${desafio} Preparei uma apresentação só para você, com o que esperamos da sua liderança, o seu desafio e as suas metas sugeridas para 2027.`,
    `O que fazer, até ${PRAZO_CALIBRAGEM}:\n1. Abra o link abaixo (funciona no celular).\n2. Passe pelas telas com calma.\n3. Em "Calibragem", distribua 100 pontos entre as suas metas, mais pontos onde você acha que mais contribui, e toque em "Enviar minha proposta".`,
    `O link é só seu, não encaminhe:\n${link}`,
    "Um abraço,\nErich",
  ].join("\n\n");
}
