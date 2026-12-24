# Central COMEX v2 — o que mudou e como operar (26/10/2026)

App: https://comex-omega.vercel.app · Repositório: github.com/erich-web/COMEX · Supabase: projeto `rpe-comex`

## 1. Enviar pautas ficou mais fácil (celular)
- **Colar lista ou texto**: uma linha por assunto (ou texto corrido). O assistente separa as pautas e propõe título, pergunta-chave, tempo, temática e empresa. Tudo entra como rascunho para revisar antes de enviar.
- **Importar PDF, foto ou Word**: o arquivo fica anexado à primeira pauta e o assistente extrai os assuntos (lê PDF e foto de anotações).
- Em cada pauta: botão **"Sugerir pergunta-chave e tempo"** — preenche a pergunta se estiver vazia e lista **o que falta** (números, proposta, responsável, material). Tema de 20+ min sem material é sinalizado.
- Anexar arquivo agora aparece direto no cartão da pauta.

## 2. Compromissos (tarefas)
- **Check na própria lista** (01/12): o círculo à esquerda de cada compromisso conclui em um toque; outro toque reabre. O botão "Status" continua para em andamento / aguardando / bloqueada, com comentário.
- **Seleção em massa** (01/12): botão **Selecionar** no topo das listas (Compromissos, Organização → Compromissos e compromissos de uma reunião) → marque vários (ou "Todas abertas") → barra inferior com **Concluir**, **Adiar p/ COMEX** (prazo = próxima reunião, só para os em aberto) e **Cancelar** (pede confirmação). Cada pessoa só altera o que pode (suas tarefas, as que criou ou recebeu; admin altera todas) — o aviso informa quantas mudaram.
- Status com cor e rótulo em todas as listas; **troca de status em um toque** (botão "Status" na própria lista) com comentário opcional e "Marcar como concluída".
- No detalhe: faixa **Concluída / Bloqueada / X dias de atraso** e **linha do tempo** das mudanças (quem mudou, quando).
- **Lembrete por e-mail a cada 3 dias** (editável em IA e e-mails) para quem tem pendências, com atrasados em destaque e link direto.

## 3. E-mail da véspera do COMEX
Enviado automaticamente no dia anterior à reunião (8h) para todos os membros ativos: ata anterior (resumo + link), decisões da última reunião e status de execução, compromissos em aberto do destinatário, agenda publicada, botão **Enviar pautas** e as 3 principais análises do agente. O organizador recebe ainda pendências por pessoa.
Cada pessoa pode desligar os e-mails em **Perfil → E-mails do COMEX**.

## 4. Agente de IA
- Modelo padrão `claude-sonnet-5-5` com fallback automático (o antigo `claude-sonnet-4-5` está aposentado pela Anthropic).
- Agora lê o **texto integral das atas** (importado do Drive/OneDrive) — antes só tinha títulos e links.
- **Organização → IA e e-mails** (`/admin/ia`): testar conexão, gerar análises, ver cada chamada à IA (modelo, tempo, erro), status do e-mail/cron, disparos manuais e pré-visualização do resumo da véspera.

## 5. Modo reunião (`/apresentar/...`)
- **Cronômetro regressivo** por pauta/bloco: verde → âmbar nos últimos 20% → vermelho piscando ao estourar; barra de progresso; tecla **P** pausa.
- Cabeçalho mostra **"X min atrasados/adiantados"** em relação à agenda publicada e o **término previsto**.
- Novo slide **"Leitura da ata anterior"** logo após a abertura: resumo, decisões (executadas / em execução) e compromissos ainda abertos daquela reunião, com link para o PDF.
- Encerramento lista as decisões do dia e cobra decisão se não houver nenhuma.

## 5b. Cobrança de compromissos (01/12/2026)
**Abertura cobrando — rodada no modo reunião.** O bloco de accountability agora é: leitura da ata anterior → **Placar** (entregues desde o último COMEX, em aberto e atrasados por pessoa) → **um slide por pessoa** com seus compromissos (atrasados primeiro). Em cada linha: **Concluído** (imediato), **Adiar** (próximo COMEX, +7/+14 dias, fim do mês ou data), **Bloqueado**, **Cancelar** — os três últimos pedem o motivo. Tudo vira comentário no histórico da tarefa ("Revisado no COMEX de dd/mm: …"). O tempo do bloco é dividido entre o placar e as pessoas.

**Compromissos durante a reunião.** Tecla **T** (ou botão "+ Compromisso") em qualquer slide: o que será feito, responsável (já sugerido: quem apresenta a pauta), prazo em um toque e unidade; marque "Registrar também como decisão" quando for deliberação (tecla **D** já abre assim). O painel lateral lista os **compromissos de hoje por pessoa**, com lápis para editar prazo/responsável ou remover. O slide de encerramento lê os compromissos por responsável, avisa os sem prazo, tem **Copiar resumo / Enviar ao grupo** (WhatsApp) e **Encerrar reunião**.

**Cobrar pelo WhatsApp.** Em **Organização → Compromissos**, a tabela "Accountability por pessoa" ganhou o botão **Cobrar**: abre o WhatsApp da pessoa com a mensagem pronta (atrasados, a vencer, link para atualizar, próximo COMEX) ou copia o texto; também **Mensagem para o grupo** com todos os pendentes. Cada cobrança fica registrada ("cobrado em …") e gera uma notificação no app para o responsável. Para abrir a conversa direto, cadastre o **WhatsApp** da pessoa em **Organização → Usuários**. O envio por e-mail no mesmo botão só funciona com `RESEND_API_KEY` configurada.

**Perfis unificados.** Felipe e Luiz tinham dois perfis cada (um nunca usado); os compromissos e unidades foram reunidos no perfil que eles usam e os nomes curtos passaram a ser Felipe, Luiz, João, Isabela, Bruno e Marília.

## 5c. Toda decisão vira compromisso (02/12/2026)
Garantido no banco (gatilho na tabela de decisões), venha a decisão do **modo reunião**, do **editor de ata** ("Registrar decisão") ou da **"Estruturar com IA"**: ao registrar, nasce o compromisso vinculado com o mesmo responsável, prazo e unidade, e o responsável recebe a notificação. A caixa "Gerar tarefa" do editor de ata deixou de existir e a estruturação por IA não exige mais responsável identificado — **decisão sem responsável vira compromisso "sem responsável"** (filtro em Organização → Compromissos → Responsável: sem responsável) para você atribuir. Excluir uma decisão remove junto o compromisso que nasceu dela e ainda estava em aberto; remover o compromisso de uma decisão remove a decisão. Verificado em 02/12: as 39 decisões de 14/10 a 25/11 já tinham compromisso.

**Linha do tempo das tarefas** (quem mudou status, responsável e prazo, quando): o registro estava parado desde 01/12 por causa de um gatilho desabilitado; voltou a funcionar em 02/12.

## 6. Atas (arquivo do Wesley)
- Em **Organização → reunião → Ata**: **enviar o PDF/Word** ou **colar o link do OneDrive/Drive** → o texto é extraído e entra na ata (pesquisável, lido pelo agente, mostrado no modo reunião).
- **"Estruturar com IA"** propõe resumo executivo, decisões e compromissos (com responsável e prazo) — você marca o que está certo e registra; decisões com responsável geram tarefa.
- Histórico: as 30 atas de 2026 (jan–jul) foram importadas do Google Drive para o app. A de 14/10 está no OneDrive (link do Wesley) — importar pelo link ou upload.

## Variáveis de ambiente (Vercel → Settings → Environment Variables → Redeploy)
| Variável | Para quê |
|---|---|
| `ANTHROPIC_API_KEY` | Agente, assistente de pautas, estruturação de atas (já existia — confirme em `/admin/ia` → Testar conexão) |
| `RESEND_API_KEY` | Envio de e-mails (conta em resend.com) |
| `EMAIL_FROM` | Remetente, ex.: `COMEX Grupo RPE <comex@gruporpe.com.br>` — exige domínio verificado no Resend; sem ela usa o remetente de teste, que só entrega ao dono da conta |
| `SUPABASE_SERVICE_ROLE_KEY` | Rotina diária automática e links de calibragem `/c/<token>` (Supabase → Settings → API) — só no servidor |
| `CRON_SECRET` | Qualquer string longa; a Vercel usa para chamar `/api/cron/daily` às 8h |

## Rotina automática (8h, horário de São Paulo)
1. Encerra reuniões esquecidas "em andamento".
2. Véspera do COMEX: renova as análises do agente, garante o resumo da última ata e envia o **resumo da véspera**.
3. Demais dias: **lembrete de pendências** a cada N dias (padrão 3).
Tudo registrado em `/admin/ia` (últimos e-mails, chamadas de IA, rotinas).
