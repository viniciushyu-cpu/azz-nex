# AZZ NEX — Manual do sistema (Renault Azzurra Caxias)

Leia este arquivo antes de mexer em qualquer coisa. Ele resume as regras que o gerente (Vinicius) definiu.
**Este repositório é público: nunca coloque aqui senhas, chaves secretas, e-mails ou dados de clientes.**

## ⚠️ Antes de publicar QUALQUER mudança (regra do gerente, 05/12: "toda hora volta problema já corrigido")
1. `git pull` antes de mexer (outras sessões também mexem nos mesmos arquivos) e **mexer só no que foi pedido**.
2. `./checar.sh` → tem que dar **TUDO OK** (confere scripts, telas rápidas, regras já combinadas e sintaxe).
3. No banco: `select * from azz_conferir_sistema();` → **todas as linhas ok = true**. Corrigiu algo novo e importante?
   acrescente uma linha nessa função **e** no `checar.sh`.
4. **Nunca** testar com `begin … rollback` no MESMO `execute_sql` em que se muda uma função: o rollback desfaz a mudança
   (foi assim que a correção da Fernanda e o bloqueio do Allan voltaram atrás). Mudar numa chamada, testar em outra.

## 🚑 "Não foi possível conectar" para todo mundo (28/12)
Se ninguém entra e a internet está ok: olhar `postgrest_logs` (Supabase). Em 27–28/12 a API ficou travada (PGRST003 "Timed out acquiring connection
from connection pool", 504 em tudo) mais de 24 h, com o banco saudável. Recarregar/derrubar a conexão do PostgREST não resolveu; **pausar e religar o
projeto** (pause_project → restore_project, ~15 min) resolveu, sem perder dados. O jeito mais leve é o gerente clicar em Restart project no painel do Supabase.

## O que é
Sistema operacional da loja Renault Azzurra Caxias. O **AZZ NEX — Renault Caxias** (painel piloto) é o site principal; o
módulo **Vendas** e os próximos módulos ficam dentro dele. Prioridade: simples e prático ("se complicar, o operacional não faz")
e **nunca quebrar o que a equipe já usa**.

- Site (GitHub Pages): https://viniciushyu-cpu.github.io/azz-nex/painel.html?layout=preview
- Vendas (também abre dentro do painel): `vendas.html` (`?embed=1` quando embutido)
- Banco: Supabase, projeto `zepmdwaeckmwhdpbopsj` (RLS ligado; escrita só por funções RPC `security definer`)
- Atalho no PC do gerente: "AZZ NEX — Renault Caxias" abre a versão web em janela do Chrome (`--app`).
- Ao mudar um `.js`, troque o `?v=` dele no `painel.html` (o GitHub Pages guarda cache por ~10 min).

## Pessoas e funções (`perfis.funcao`)
| Login | Função | O que faz |
|---|---|---|
| vinicius | gerente | tudo; cria senhas da equipe (👥 ao lado da busca) |
| allan | aprendiz | pedidos, complemento, Allan D-1, desfazer saída |
| alex | preparador | recebe carros (celular), preparação para entrega |
| levy | entregador | entrega técnica (celular) |
| recepcao | recepcionista | tela da Recepção (22/12): planilha de passantes/leads, Syonet, faturados do dia, pós-entrega, revisões |
| aline, eduardo, fabio, neviton, phelype | vendedor | consulta estoque/agenda e Vendas |
| acessorios | acessorios | login da função (Cíntia / quem substituir): conferência da instalação dos acessórios |
| tailane | secretaria | pedidos ao galpão, recebimento, estoque/NF, pastinha do 0 km (liberada 21/12) |

- Login por **nome + senha**. A função `azz-acesso` acha o e-mail na tabela `azz_logins` (só no servidor).
- Senhas: **quem cria é o gerente**, no 👥 Equipe e senhas (função `azz-equipe`). Ninguém mais cria ou vê senha.
- O acesso fica salvo no aparelho (`localStorage` `azz-nex-sessao-unica`, renovado sozinho).
- Não mudar o que Alex e Allan usam sem aprovação do gerente.

## Fluxo do carro 0 km
Pedido ao galpão → Alex recebe (foto do chassi) → **complemento automático** → estoque → agendar entrega →
preparação (Alex) → entrega (Levy) → baixa no estoque.

- **Pedidos ao galpão rápido (05/12)** — `pedir-rapido.js` substitui o formulário longo: chassi (7) → modelo (família →
  versão em botões) → cor (botões) → origem (botões) → 📦 Pedir (`operacional.criarPedido`); embaixo só os "a caminho".
  A lista completa antiga (editar classificação) fica num link no fim.
  **📄 PDF para o escritório (14/12, gerente)**: embaixo do "A caminho", tabela com os carros pedidos (os de **hoje já marcados**),
  cliente/vendedor puxados da planilha de vendas (ou do pedido no Dealernet) e campos **OBS / Insulfime / Local** → **📄 Gerar PDF**:
  A4 deitado no formato da planilha dele ("Data : dd/mm/aaaa" · Veículo · Cor · Chassi · NOME CLIENTE · Vendedor · OBS · Insulfime ·
  Local), baixa "Pedido galpao dd-mm-aaaa.pdf" e abre para conferir → ele anexa no e-mail do escritório. Gerador **jsPDF guardado no
  site** (`lib/jspdf.umd.min.js` + `lib/jspdf.plugin.autotable.min.js`; não usar CDN).
- **🚘 On Demand · 0 km emplacado (17/12, gerente)** — aba ao lado de "📦 Pedido ao galpão" (`pedir-rapido.js`): chassi (17 ou 7 últimos) + **placa**
  + modelo/cor (mesma gama do galpão) → ✅ Cadastrar e ir para o Receber → RPC `azz_on_demand_criar` (gerente/Allan/Alex/Levy; origem "On Demand",
  `azz_teste_v1_veiculos.on_demand=true`, `placa`, `on_demand_itens` com o chassi completo) → abre o **Receber rápido** (`AzzReceber.abrir0km`).
  **A conferência do que veio no carro é no RECEBER, junto com a foto (gerente 17/12)**: carro com origem On Demand ganha o passo
  "🚘 o que veio no carro?" (Manual, Calotas/roda de liga, Chave reserva, Tapetes: Veio/Não veio + Obs; obrigatório) → `azz_on_demand_conferir`
  grava em `on_demand_itens` (+ conferido_em/por) logo depois do `receber`.
  **Também no Receber (17/12, gerente)**: "➕ 0 km que não está na lista · cadastrar e receber" pergunta primeiro **O que é?** —
  📦 Galpão / outra loja (escolhe de onde veio) · 🚘 On Demand (pede a **placa**, usa `azz_on_demand_criar`) · **🛒 Simples compra**.
  **Simples compra (17/12, gerente)** = usado comprado do cliente na porta da loja: não tem pedido, o sistema não integra → abre o cadastro de
  **seminovo** com placa, **marca, modelo, ano** e cor à mão (RPC `azz_simples_compra_criar`, origem "Simples compra", gerente/Allan/Alex/Levy)
  e depois o checklist rápido do seminovo (`AzzTroca.receber`). No "➕ Usado que não está na lista" a origem "Compra" virou "Simples compra".
  Depois segue o fluxo normal (complemento automático, entrega, saída). "Onde está?" acha pela placa.
- **🖼 Galeria em toda foto (17/12, gerente)** — `galeria.js` (painel.html): em cada campo de foto que abre a câmera (`capture="environment"`:
  recebimento, saída, entrega, preparação, NF…) aparece o botão **🖼 Galeria** que abre o mesmo campo sem a câmera (foto já tirada). Só no
  celular/tablet (`pointer:coarse`). Campo novo de foto com `capture` já ganha o botão sozinho.
- **Receber 0 km rápido (05/12, pedido do gerente)** — `receber-rapido.js` substitui o formulário da aba Receber:
  toca no carro da fila → BRES → 📷 foto do chassi → ✅ Sem avaria / ⚠️ Tem avaria (texto + foto) → ✅ Recebido
  (mesmo caminho: `operacional.enviarFoto` + `operacional.receber`). Seminovo cadastrado à mão: link "formulário antigo".
  **Cliente e pedido na fila (29/12, gerente)**: cada carro da lista mostra à direita o **cliente** e o **Pedido nº** quando há venda (planilha pelo chassi;
  senão o pedido do Dealernet), mesmo tamanho do cartão (`cliHtml`/`buscarCli`).
  Menus **Seminovo troca** e **Allan D-1** escondidos para todos (gerente pediu, 05/12); a troca é recebida pelo número
  "Troca a receber" / 🔁 Carro da troca.
- **Complemento automático** (trigger `azz_auto_ao_receber` / `azz_auto_ao_vender`): ao receber, se o chassi está
  na planilha de vendas → **Vendido** (com cliente e vendedor); se não → **Estoque**. Não existe mais a aba Complementar.
  Carro que ficar "Pendente" aparece em **amarelo** (quadro na tela inicial + linha do estoque) com botão Editar.
- **Cor na planilha de vendas automática (05/12)**: `azz_vendas_cor_preencher` + triggers `azz_vendas_cor` /
  `azz_vendas_cor_dn` / `azz_vendas_cor_carro` preenchem `vendas.cor` vazia com a cor do pedido no Dealernet
  (`dealernet_pedidos.cor`, o robô lê na proposta) ou com a cor do carro recebido (chassi), **só o primeiro nome** (CINZA CASSIOPE → CINZA; trigger `azz_vendas_cor_curta`). Nunca sobrescreve cor digitada.
- Classificações: Test-drive, Salão, Estoque, Vendido. **Carro do Salão vendido** (venda na planilha): continua **Salão**,
  mas recebe cliente e vendedor automaticamente (`azz_auto_classificar`) e aparece para agendar a entrega.
  Liga a venda ao carro pelo chassi da planilha **ou** pelo chassi do pedido no Dealernet (o da planilha tem preferência; o do
  pedido não vale se outra venda tem aquele chassi na planilha — caso Fernanda/Alexandre, pedido 245363 trocou de carro) (`dealernet_pedidos`, trigger
  `azz_auto_ao_pedido_dn`) — assim um chassi digitado errado na planilha não impede o carro de ir para Vendido.
- **✏️ Editar no jeito novo (17/12, gerente: "o EDITAR está muito desatualizado")** — `editar-moderno.js` (por cima de `AzzCadastro.open`):
  mesma janela e mesma gravação automática, mas com **botões** como nas telas rápidas — modelo (família → versão), cor (+ outra escrita),
  origem (0 km: Galpão Pirangi/Campo Grande/Barra/On Demand/Outra loja · usado: Troca/Simples compra/Outra loja), classificação, vendedor,
  avaria Sim/Não, classificação do seminovo e conferência. Os campos mantêm os ids `ed_*` (o que grava é o mesmo).
  Banco: `azz_teste_v2_vus.origem` aceita também **Simples compra** e Compra (antes só Troca/Outra loja — o cadastro de simples compra falhava).
- **Editar carro do estoque (07/12, gerente)**: em toda edição, ao salvar aparece **"✅ Alteração feita com sucesso"** e a janela fecha
  (`cadastros-gerente.js`: botão **💾 Salvar e fechar** no Editar cadastro + `azzToastOk`; `saveComplement`/`saveClassification` também fecham).
- **Saída rápida (11/12, gerente)** — `saida-rapida.js` substitui o formulário da aba Saída (para todos: gerente, Allan, Alex):
  🚗 0 km / 🔁 Usado → chassi (0 km) ou placa (usado; chassi/placa completo já abre o carro) → destino em botões
  **🏭 Galpão Pirangi · 🏪 Campo Grande · 🏪 Barra · ✏️ Outro** → 📷 foto do carro (obrigatória; usado sem nota também pede foto da NF)
  → ✅ Confirmar saída. RPC `azz_saida_rapida` (valida a foto, chama `azz_teste_v2_sair` como "transferido", guarda a foto como `extra`).
  Entrega ao cliente / outro caso: link "formulário antigo" no fim.
  **11/12 (gerente)**: arquivo que não abre como foto (PDF, HEIC no PC) é recusado na hora (antes travava em "Selecione uma imagem");
  **🗑 Excluir foto** (carro e NF); **Enviar sem foto só para o gerente** (`azz_saida_rapida` aceita `p_foto_carro` nulo só para `gerente`).
  **Levy também dá baixa (11/12)**: botão 🚚 Saída no app dele (`levy.js` → `AzzSaida`); `azz_teste_v2_sair`, `azz_saida_rapida` e
  `azz_teste_v1_pode_enviar` aceitam `entregador`. Para o Levy a foto da NF do usado é opcional (ele não vê anexos; o servidor confere).
- **Receber em dois botões (11/12)**: aba Receber abre **🚗 0 km** (fila do galpão, mesmo fluxo rápido) ou **🔁 Usado**
  (`db.vuOrders` aguardando → abre o recebimento rápido do carro da troca, `AzzTroca.receber`).
  **➕ Cadastrar e receber (11/12, gerente)**: no 0 km e no Usado há "➕ … que não está na lista" (carros que chegaram antes do sistema):
  0 km = chassi 7 + modelo em botões + cor + origem (Galpão Pirangi/Campo Grande/Barra/Outra) → `operacional.criarPedido` e já abre o
  recebimento; usado = placa + modelo + cor + origem (Troca/Compra/Outra loja) → `operacional.criarVU` e já abre o **checklist rápido
  do seminovo** (`AzzTroca.receber`). Usado da fila também abre esse checklist (não mais o formulário antigo). Liberado para **gerente,
  Allan, Alex e Levy** (`azz_teste_v1_criar`, `azz_teste_v2_criar_vu` e `azz_teste_v1_receber` aceitam preparador/entregador);
  Levy tem o botão **📥 Receber carro** no app dele (`levy.js` → `AzzReceber`).
- **Saída** (`azz_teste_v2_movimentacoes`): entregue ao cliente ou transferido (Campo Grande, Galpão Pirangi…).
  Saída errada: **↩ Voltar para o estoque** (só gerente e Allan, pede motivo, fica no histórico — `azz_desfazer_saida`).
- **Fotos do veículo** (ficha → Fotos do veículo): gerente e Allan **🗑 Excluir foto** (`azz_foto_excluir`, pelo caminho) e
  **➕ Incluir foto** (avaria ou outra; `azz_foto_incluir`). Fica no histórico (`FOTO_EXCLUIDA` / `FOTO_INCLUIDA`). Código em `ponte-painel.js`.
- **Carro da troca** (`troca.js` + trigger `azz_vu_troca_venda`/`azz_vu_troca_dn` → `azz_vu_troca_gerar`): venda com
  **competência a partir de 2026-12** e placa de troca (Dealernet `vu_placa`, senão `vendas.vu_troca`) cria sozinho o seminovo
  "a receber" (`azz_teste_v2_vus.pedido/cliente/vendedor`, `troca_auto`, modelo/cor "A informar"). Se a placa já existe
  (tolerando erro na 5ª posição — `azz_placa_chave`), só liga à venda. Não cria se o 0 km já saiu.
  Em 90% dos casos chega no dia da entrega: **quem recebe de praxe é o vendedor** (só os dele); gerente, Allan, Alex e Levy
  também recebem (veem todos). **Compacto (05/12)**: não ocupa a tela — no gerente é um número no resumo do estoque
  ("N Troca a receber", `#azzTrocaChip`); nos outros, uma linha fina; tocar abre a lista com "Receber e conferir". Recebe pela tela Seminovo troca:
  completa marca/ano/modelo/cor (`azz_vu_troca_completar`), checklist e fotos → estoque como **Recebido, NF pendente**.
  **Recebimento rápido do carro da troca (05/12, pedido do gerente)** — `troca.js` → `azz_vu_troca_receber`: só chave reserva
  (Testada/Não tem), manual (Tem/Não tem), kit num botão (Tudo ok/Falta algo), avaria (Sim → texto obrigatório + foto),
  elétrico (Sim → carregador?), blindado (Sim → delaminação?), **rastreador (Sim/Não, obrigatório; Sim → 🖨 imprimir aviso "VEND: <vendedor> · NÃO ENVIAR O CARRO · AGUARDANDO RETIRAR RASTREADOR" — só finaliza depois de imprimir; `checklist.rastreador` / `rastreador_aviso_impresso_em`)**, Revenda/Salão **opcional** (classe pode ficar nula = a definir).
  **Foto do carro obrigatória (17/12, gerente; só o gerente recebe sem), com câmera ou 🖼 Galeria**; as demais fotos são opcionais. A vistoria cautelar já olha o resto. Vendedor/Levy veem
  só essa lista; gerente/Allan/Alex mantêm a tela completa. Depois: vendedor junta manual + chave reserva + laudo → Tailane (malote).
  **🎨 Cor obrigatória (23/12, gerente: "vendedores ou o Allan não está colocando a cor… caso não coloque a cor não deixa salvar")**: o recebimento rápido do carro da troca
  tem a linha **Cor** (Branco/Preto/Cinza/Prata/Vermelho/Azul/Outra) e não salva sem ela; `azz_vu_troca_receber` recusa sem cor e grava `cor`.
  **🔎 Modelo / ano / cor pela placa (23/12, gerente: "deve puxar de acordo com a placa… pra não ficar o retrabalho")**: fonte = Dealernet **Veículo › Atendimento ›
  Avaliação Usado** (`/wp_avaliacaousadoconsulta.aspx`, campo `vAVALIACAOUSADO_PLACA` + `IMGATUALIZAR`; colunas 13 Placa · 15 Ano "2021/2022" · 16 Modelo · 18 Cor Externa ·
  19 Data — vale a avaliação mais recente). Programa `AzzRoboNotas.rodarVU()` (robo-notas.js, só leitura) → ponte `vuPendentes`/`vuGravar` → RPCs `azz_robo_vu_pendentes()`
  (a receber com modelo/cor "A informar" ou sem ano; 1×/dia por `aval_conferido_em`) e `azz_robo_vu_gravar(p_dados)` (só gerente): modelo (se "A informar" ou veio do robô),
  cor só se "A informar", ano (o 2º do "aaaa/aaaa"), marca pelo nome do modelo; copia para `dealernet_pedidos.vu_*` vazios. Nunca sobrescreve o que alguém digitou.
  No recebimento a cor já vem marcada; a lista Receber usado mostra "modelo · ano".
  Receber seminovo: `azz_vu_pode_receber()` = gerente, preparador, aprendiz, vendedor, entregador (Tailane não, 22/12).
- **Onde está o carro?** (campo ao lado do botão Entregas e no topo da Saída): chassi, final, placa ou cliente →
  onde está, se saiu, e quem mexeu por último (`azz_localizar`).
  **Ações no carro (16/12, gerente)**: no cartão do resultado — **🚚 Transferir de loja / dar saída** (carro na loja; gerente/Allan/Alex/Levy →
  abre a Saída rápida já com o carro: `AzzSaida.abrirCarro(id,tipo)`), **🏷 Mudar classificação / editar** (só gerente → `AzzCadastro.open`) e
  **↩ Voltar para o estoque** (carro que saiu; gerente/Allan). `azz_localizar` devolve também `id`, `tipo`, `status`, `classificacao`, `na_loja`.

## Entregas (`entregas.js`, tabelas `azz_ent_*` / `azz_entregas`)
- Agendar com **48 h** de antecedência; espaço entre entregas configurável (1 h / 1 h 30). Agenda aberta **segunda a
  sexta, 09h às 17h** (loja não entrega no fim de semana) (`azz_ent_horarios`: 1 h → 09–17 de hora em hora; 1 h 30 → 09:00, 10:30, 12:00, 13:30, 15:00, 16:30);
  vaga ocupada considera o espaço (não marca colado em outra entrega).
- **Só carro VENDIDO pode ser agendado (07/12, gerente)**: lista do Agendar = RPC `azz_ent_carros_agendaveis` (venda na planilha pelo
  chassi/pedido, ou classificação Vendido, ou Salão com cliente). **Test-drive, Estoque e sem cadastro não aparecem.** Vendido que
  **ainda não chegou** aparece com aviso amarelo "⚠ Ainda não chegou — cobre o galpão" (pode agendar).
- **Vendedor agenda os carros dele (05/12)**: botão **📅 Agendar entrega** no topo da tela do vendedor e em cada carro de
  "Na loja · agendar" (`meu-vendas.js` → postMessage `azz-agendar` → `AzzEntregas.agendar`). Mesma agenda (48 h, seg–sex,
  bloqueios). Lista de carros = `azz_ent_carros_vendedor()`; `azz_ent_agendar`/`azz_ent_reagendar` aceitam `vendedor` só se
  `azz_ent_do_vendedor(veiculo)` (venda dele pelo chassi da planilha ou do pedido). Vendedor não faz encaixe, não edita
  nem cancela (só Reagendar). Nomes do vendedor: `azz_vendedor_meus_nomes()`.
- **🕐 Vendedor reagenda (18/12, gerente: "cliente desmarcou")**: em 📅 Entregas agendadas (tela do vendedor, `meu-vendas.js`) cada carro tem
  **🕐 Reagendar** → postMessage `azz-reagendar` → `AzzEntregas.reagendarChassi` abre o passo "Dia e hora" com **só os horários livres**
  (`azz_ent_agenda` com `p_ignorar` = a própria entrega) → `azz_ent_reagendar` (já aceitava vendedor dono da venda).
- **📨 Autorização do gerente (18/12, gerente)**: vendedor **não agenda direto** carro que ainda não chegou — no fim do Agendar o botão vira
  **📨 Enviar autorização para o gerente** (`azz_ent_pedir_autorizacao`, mesma validação de 48 h/vagas/bloqueios; tabela `azz_ent_autorizacoes`,
  1 pendente por carro). O gerente vê uma **faixa azul** no topo da tela inicial (`autorizacoesGerente`, confere a cada 2 min) com
  **✅ Autorizar** (agenda na hora com os dados do pedido: `azz_ent_autorizacao_decidir` → `azz_ent_agendar`) ou **✕ Não autorizar** (pede motivo).
  O vendedor vê no carro "⏳ Aguardando o gerente" ou "✕ Gerente não autorizou (motivo)" e pode pedir de novo.
- **Corte das 15h (10/12, gerente)**: depois das 15h **fecha só o dia que completaria as 48 h** (a "planilha" daquele dia):
  ex. quinta depois das 15h → segunda fechada; terça em diante livre **a qualquer hora**. `azz_ent_dia_fechado()` (null para o
  gerente e antes das 15h) usado em `azz_ent_validar_data` e `azz_ent_agenda` (campo `fechado`; tela mostra "depois das 15h a
  agenda de dd/mm já fechou"). A regra antiga "depois das 15h só o gerente agenda" (bloqueava tudo) **não volta**.
- **🔒 Bloquear horários** (`bloqueios.js`, gerente, **Allan** e Levy): escolhe dia, horários ou dia inteiro e **motivo obrigatório**
  → `azz_ent_bloqueios` (`azz_ent_bloquear` / `azz_ent_desbloquear` / `azz_ent_dia_vagas`). Bloqueado some da agenda
  e também barra o encaixe (desbloquear antes). Não bloqueia horário que já tem entrega.
- **⚡ Encaixe**: só gerente e Levy (entregador) — qualquer dia a partir de hoje e qualquer horário, sem a regra das 48 h.
  **Fim de semana: só o gerente**, e pede o motivo (log `encaixe_fim_de_semana`, `azz_ent_motivo_fds`); o Levy recebe "peça ao Vinicius". Fica marcado (`prazo_curto=true`, log `encaixe`). RPCs com `p_encaixe`.
- **Tela do Levy** (`levy.js`, login entregador): só Carros agendados (ordem de dia/hora; pedido, chassi, cliente,
  vendedor, carro na loja SIM/NÃO), 🕐 Mudar dia/hora, ⚡ Encaixe e 🎉 Fazer entrega (digita o chassi → WhatsApp →
  foto do cliente → confere mensagem → ✅ Entregue = sai do estoque). Entrega simples: `azz_ent_entrega_rapida`
  (exige só WhatsApp + foto; não exige preparação). Dados: `azz_ent_levy_dados`.
- Acessórios: OS obrigatória **só para tapete** e só quando o Alex marca (Acessórios/gerente marcam tapete sem OS). Lista rápida: Tapete, Insulfilm, Protetor de cárter, Calha, Multimídia
  (+ outro, ex. vendido pela Cíntia). Levy marca no encaixe e em 🧩 Acessórios; aviso ⚠ quando o pedido do Dealernet
  tem serviço "ACESSORIO"/"CORTESIA ACESSORIO" e nada foi marcado.
- **OS de acessórios (Cíntia)**: robô lê no Dealernet (Oficina → Ordem de Serviço → Veículo/lupa → chassi) as OS tipo
  **AS/AC**, pega as Solicitações e o PDF (Imprimir → Normal) e envia pela `vendas.html` (campo `#roboOS`, arquivo
  `OS-<n>-<chassi>.pdf` + `#roboOSTexto` JSON `{"<n>":["obs AS","obs AC"]}`) → bucket `azz-nex-os` (`<entrega>/OS-<n>.pdf`)
  → `azz_ent_os_registrar` (itens com nº da OS, `azz_entregas.os_docs`). Alex e Acessórios veem 📄 Abrir / 📤 WhatsApp (`os.js`).
- **Liberação em duas partes, independentes e em qualquer ordem** (`azz_ent_ver_pronto`): Alex marca **Minha parte
  pronta** (limpeza, clip, bateria, fotos → `prep_ok_em`, `azz_ent_pronto`); Acessórios marca **Acessórios instalados**
  (`acess_ok_em`, `azz_ent_acess_ok`, tela `acessorios.js`). Etapa vira `pronto` (= liberado) quando as duas estão ok
  (ou só a do Alex se não tem acessório). Novo acessório lançado depois volta a conferência para pendente.
  Levy **recebe aviso** (não bloqueia) se entregar sem liberação.
  Cartões mostram as **etapas numeradas** `1 Agendado · 2 Acessórios · 3 Preparação · 4 Entrega` (verde = ok,
  amarelo = falta; 2 e 3 em qualquer ordem — escolha do gerente em 04/12) — `azzEtapasHtml` em `os.js`.
- **Empurrão para o acessório ir primeiro** (sem travar): prazo da instalação = **2 dias úteis antes** da entrega
  (`azzAcessAte`; passou → "ATRASADO" vermelho); Alex recebe aviso se marcar a parte dele com acessório não instalado;
  se a Cíntia confere **depois** do Alex, o carro volta para ele **conferir a limpeza** (`limpeza_rever`, 1 toque
  `azz_ent_limpeza_ok`) e só então libera.
- **Levy ajuda o Alex**: no app do Levy, 🧽 Preparação (menu e em cada carro) abre a mesma tela de preparação do Alex;
  `azz_ent_prep/foto/pronto/pendencia` aceitam `entregador`.
- **Acessórios marca item a item** (`azz_ent_acessorio` instalar/desfazer): lista "Instalação" com ✓ por acessório;
  ao conferir com itens sem ✓, aparece aviso antes de confirmar.
- Preparação (Alex): limpeza, clip, bateria, fotos (bateria, chassi).
- **WhatsApp da loja no PC do Levy (08/12, diretor pediu usar o número da recepção antes da API)**: número da recepção conectado
  no PC do Levy como aparelho (WhatsApp Web/Windows, até 4 aparelhos); etiqueta "Entrega 0 km" separa esses clientes. A foto continua
  sendo tirada no **celular** (AZZ NEX); no **PC** o botão de enviar foto **copia a foto** e abre a conversa com a mensagem pronta →
  Ctrl+V e Enter (`azzZapFotoPC`/`azzEhPC` em entregas.js; usado em entregas.js e levy.js).
  **No celular (17/12, gerente: "enviar sem precisar salvar o contato")**: o botão vira **📤 Enviar no WhatsApp** → abre a conversa do cliente
  pelo número digitado (`wa.me`, **sem salvar o contato**) com a mensagem pronta e baixa a foto para o celular → no WhatsApp: 📎 → Galeria →
  escolhe a foto → envia. Não usa mais o "compartilhar" (que só mostrava contatos salvos). Vale no app do Levy e na ficha do gerente/Allan.
  **Allan também envia (15/12, gerente)**: no PC do Levy, Levy ou Allan mandam foto + mensagem de avaliação. Allan usa Entregas →
  ✅ Entregues · foto e avaliação (`azz_ent_agradecimento`, `azz_ent_momento_trocar` e a política de foto de entrega já feita aceitam `aprendiz`).
- Entrega: manual, chave, explicação, fotos (checklist, momento especial, documento), nome de quem recebe,
  mensagem de agradecimento no WhatsApp (com link de avaliação do Google — pendente) → "Carro entregue" dá baixa.

- **Quadro do gerente (15/12, só na tela do gerente)** — Entregas abre em **3 colunas lado a lado**: **1 · Preparação agora** (hoje e
  próximo dia útil, ainda não liberado) · **2 · Agendado** (dias seguintes) · **3 · Pronto para entregar** (liberado). Cartão: dia/hora
  (HOJE/AMANHÃ), cliente, modelo·chassi·vendedor, emplacamento, acessórios (tapete sem OS em vermelho), selos Preparação/Acessórios.
  Topo: ＋ Agendar · ✅ Entregues · 🔒 Bloquear + alertas em selos. **Tocar no cartão abre a ficha única** à direita
  (`quadroGer`/`fichaGer`/`accGer`, `telaCarro` dividida em `partesCarro`): 📅 Agendamento (reagendar/editar/cancelar) ·
  🧩 Acessórios (✓ item a item, OS, ＋, **✅ Acessórios instalados** = `azz_ent_acess_ok`) · 🧽 Preparação · 🎉 Entrega. ✕ fecha. A ficha abre **no meio da tela** (janela central, 15/12).
  **Entrega na ficha do gerente (15/12)** = o jeito simples do Levy (`entregaGer`): 1 WhatsApp → 2 foto do momento especial → 3 **📤 Enviar
  foto + mensagem** (uma mensagem: foto + agradecimento + link do Google, pelo WhatsApp aberto no aparelho, **sem API/sem custo**; no PC a
  foto vai copiada → Ctrl+V e Enter) → **✅ Carro entregue** (`azz_ent_entrega_rapida`, avisa se não liberado). Aparece mesmo sem liberação;
  embaixo "Entregar sem foto e sem WhatsApp" (`azz_ent_liberar_gerente`).
  **Allan usa o mesmo quadro + ficha do gerente (16/12, gerente)** — `ehQuadro()` em entregas.js: confere acessórios item a item e marca
  **✅ Acessórios instalados**, faz/libera a preparação e finaliza a entrega. No banco `azz_ent_acess_ok`, `azz_ent_acessorio` (instalar),
  `azz_ent_prep/foto/foto_remover/pronto/pendencia/limpeza_ok`, `azz_ent_entrega_rapida` e a política de foto de entrega aceitam `aprendiz`.
  Só o gerente: "Entregar sem foto e sem WhatsApp" e as configurações (mensagem, espaço entre entregas).
  **No celular (≤ 700 px, 16/12 — o Allan trabalha pelo telefone)**: o quadro vira **abas** Preparação · Agendado · Pronto (uma coluna por vez,
  com o número de carros) e a ficha abre em **tela cheia**.
  **📋 Agendados (16/12, gerente, desenho no papel)**: botão na barra Entrega (gerente, Allan, secretaria) → **tela cheia**: abas por **semana**
  (seg–sex, "Esta semana" + as anteriores das últimas 8 semanas e as próximas), **uma linha por dia** (HOJE/AMANHÃ) com os **cartões lado a lado**
  (hora · pedido · cliente · vendedor · modelo·chassi · Preparação | Acessórios). **Entregue** (Levy/gerente/Allan marcam) = cartão **verde "✅ ENTREGUE"**
  com ✓ Foto enviada (`foto_enviada_em`) · ✓ Mensagem · ✓ Avaliação enviada (`agradecimento_em` — a mensagem já leva o link da avaliação).
  **Passou 2 h do horário sem entregue** (era 30 min; gerente 17/12: a entrega leva 1 h ou mais) = cartão vermelho "⚠ PASSOU DO HORÁRIO" + **🕐 Reagendar** (cliente faltou/trocou o dia). Atualiza a cada 1 min.
  **Abre na aba 📅 Agenda · hoje e próximos (18/12, gerente)**: hoje inteiro (entregues do dia ficam verdes até virar o dia) + dias seguintes +
  atrasados ainda não entregues. **Entregue de dia que já passou sai da Agenda** e fica só no relatório das abas 📋 de cada semana.
  **Abas (18/12, gerente: "não ficar várias abas")**: 📅 Agenda · 📋 Esta semana (seg–sex aberta) · 📋 <mês atual> (semanas que já passaram
  no mês) · 📋 <meses anteriores> (um por mês, últimos 3 meses) — não tem mais aba por semana (`agGrupo`). **Sexta depois das 18h (fim das entregas), sábado e domingo** a semana fecha:
  vai para a aba do mês e "Esta semana" passa a ser a seguinte.
  Tocar no cartão abre a ficha; ao fechar Entregas volta para a tela de Agendados (`abrirAgendados`/`agDesenhar`/`agAtrasada`).
  **Faixa vermelha de pendência (16/12)**: entrega atrasada aparece no topo da tela inicial de **toda a equipe (menos vendedores)** com 🕐 Reagendar
  (quem pode agendar) e 📋 Ver agendados (`faixaAtrasadas`, confere a cada 5 min).
  **Recepção e Tailane veem o mesmo quadro + ficha (22/12, gerente: "tela da recepção da agenda conforme eu uso, padrão")** — `ehQuadro()` inclui recepcionista e
  secretaria; `operaQuadro()` (gerente/Allan) é quem marca acessórios, preparação e faz a entrega na ficha — para elas essas partes só mostram a situação.
  Elas agendam/reagendam e corrigem a placa da troca; botão 📋 Agendados no topo do quadro.
  **Alex, Levy, Cíntia e vendedores continuam com as telas de antes** (o gerente vai perguntar a cada um depois).

## Tela da Tailane (secretária) — 21/12, gerente
- `tailane.js` (home do login `secretaria`; `painel-compacto.js` → `<section id="tailApp">`): **só logística de estoque e recebimento** — pedidos ao galpão,
  recebimento (0 km e troca), estoque 0 km e seminovo com a **NF** e saída/transferência. Menu dela: Início · Pedidos · Receber · Saída · Estoque · Histórico.
- Topo: 📦 Pedir carro ao galpão (`go('pedidos')`, inclui o PDF do escritório) · 📥 Receber carro · 🚚 Saída / transferência. Números que filtram:
  A caminho do galpão (dias, 🚨 7+), Troca a receber, 0 km na loja (faturados), Seminovos na loja (NF pendente), Malotes a receber. Busca por chassi/placa/cliente.
- **0 km**: NF da venda pela planilha (✅ Faturado NF n · 📄 Abrir nota / ⏳ aguardando faturar / sem venda). **Seminovo**: NF de transferência (Feita/Pendente,
  📄 abre o `AzzNF`), malote (vendedor ainda não entregou → **✅ Recebi o malote** = `azz_vu_malote_marcar`), aviso de rastreador.
- **📁 Pastinha do 0 km (21/12, gerente: "manual, nota, chave reserva… criar algo que ela confirme a entrega para o vendedor")**: lista dos 0 km
  **vendidos** na loja (`azz_pastinha_lista`) → **📁 Marcar o que veio** (Manual / Nota / Chave reserva em botões + obs + **📷 foto obrigatória**, bucket
  `azz-nex-pastinhas/<veiculo>/…`, `azz_pastinha_salvar`) → **📤 Entreguei a <vendedor>** (`azz_pastinha_entregar`, ↩ desfaz) → na tela do vendedor
  (`meu-vendas.js`) prioridade "📁 N pastinhas… confirme" com 📷 Ver foto e **✅ Recebi a pastinha** (`azz_pastinha_confirmar`, só o dono da venda pelo
  `azz_ent_do_vendedor`, ou gerente). Tabela `azz_pastinhas` guarda quem e quando (recebida/entregue/confirmada). Confirmadas somem depois de 7 dias.
  Substitui as fotos que ela mandava no grupo VENDAS CAXIAS.
- **📸 Foto do estoque para o grupo (21/12, gerente)** — `estoque-foto.js` (`AzzEstoqueFoto.abrir()`): imagem PNG no formato da planilha que ela posta no
  grupo ("ESTOQUE ATUALIZADO 0KM dd/mm/aa" · Nº · Modelo · Ficha BRES · Cor · Chassi · Nome do cliente · Vendedor · Entrada; Test-drive vermelho com placa →
  Salão azul → Estoque vermelho → Vendidos; seminovos com/sem nota no fim). 📤 Compartilhar (celular) · 📋 Copiar imagem (PC, Ctrl+V no grupo) · ⬇ Baixar.
  Botão na tela da Tailane e ao lado do "Exportar PDF" do estoque. O **PDF do estoque** (Exportar PDF) agora é **1 folha A4 no mesmo formato da planilha do grupo** (`AzzEstoqueFoto.pdf()`, gerente 21/12: "está muito grande"), sem "Seminovos aguardando recebimento".
- Tela dela ocupa a **largura toda** (antes ficava estreita no meio, `levyApp` 640 px — gerente: "está muito ruim").
- **Ela é surda e muda**: tudo visual, sem som; avisos ficam na tela até tocar "OK, entendi".
- **📖 Como usar + Libras (21/12, gerente)**: botão laranja **📖 Como usar** (abre sozinho na 1ª vez; `azz-tailane-manual-visto`) com 6 passos curtos
  (estoque na tela · Allan/Alex marcam recebido · nota do seminovo → 📄 Nota → Imprimir → Alex · malote ✅ Recebi / 📤 Enviei · pastinha: marcar + FOTO → vendedor
  avisado · 📸 foto do estoque no grupo) e o **VLibras** (widget oficial do governo, `vlibras.gov.br/app/vlibras-plugin.js`, só na tela dela) para traduzir em Libras.
- **Pastinha só começa quando a Tailane recebe (22/12, gerente: "quando o carro chega no estoque não quer dizer que a pastinha chegou")**: 0 km vendido
  na loja sem pastinha marcada = **"⏳ a pastinha ainda não chegou"** (neutro, sem dias/vermelho, não conta no número) com o botão **📁 A pastinha chegou**;
  só depois que ela marca (itens + foto) a pastinha conta como pendente do vendedor. Vale na tela dela e na aba Pastinha do 📮 do gerente.
  **Só 0 km FATURADO e ainda NA LOJA (22/12, gerente: "tem carro que nem faturou ainda e aparece")**: `azz_pastinha_lista` só traz carro com venda FAT/REFAT
  (ou pastinha já marcada) e sem saída; carro que já saiu não aparece mais.
  **Histórico 60 dias (23/12, gerente)**: "Vendedor pegou" (pastinha) e "Enviados" (malote) ficam **60 dias** na tela (antes 7 e 15). Tudo fica guardado para sempre
  no banco (`azz_pastinhas` com foto; `azz_teste_v2_vus.checklist` malote_em/malote_enviado_em; `azz_protocolos` no 📒 Caderno).
- **Pastinha 21/12 (gerente: "é só colocar a foto que a informação vai aparecer para o vendedor")**: salvar com a foto **já avisa o vendedor**
  (`azz_pastinha_salvar` grava `entregue_em`); não existe mais o passo "Entreguei". Vendedor vê "📁 pastinha chegou · pegue com a Tailane" → **✅ Peguei a pastinha**.
- **Quadro Malotes da Tailane (22/12, gerente: "na minha tela aparece o Paulo pra enviar e na da Tailane está tudo certo")**: o quadro/bloco **🗂 Malotes**
  mostra os dois passos — vendedor não entregou (✅ Recebi) **e** recebido falta enviar (📤 Enviei); antes só mostrava o 1º e o 2º ficava escondido no estoque seminovo.
- **Malote enviado (21/12)**: depois de ✅ Recebi, botão **📤 Enviei o malote** (`azz_vu_malote_enviar`, ↩ desfaz; `checklist.malote='enviado'` + `malote_enviado_em`;
  auditoria `MALOTE_ENVIADO`).
- **📮 Documentos enviados ao escritório (21/12, gerente: "caderno de protocolo… o escritório diz não ter recebido")** — `protocolo.js`
  (`AzzProtocolo.abrir()`): botão verde-escuro + número na tela da Tailane, **📮 Docs escritório** na tela principal ao lado do "+ Pedir carro" (gerente e Allan, selo amarelo/vermelho com pendentes) e no Vendas do gerente (some para quem não pode).
  **1 processo só por venda (21/12, gerente: "vai tudo em 1 processo só grampeado")** — botão único **📤 Enviar processo** (`processo='completo'`), que exige: 📄 **Processo de venda** (sempre) · 🔁 **Usado** = **CRLV + CNH +
  Declaração de residência** obrigatórios (não aparece se "à vista / sem usado na troca" — automático quando a venda não tem placa de troca, com
  "tem usado?" para corrigir) · ⛽ **GNV** = **CI/CSV + Selo** obrigatórios (só se marcar "➕ tem GNV"). Sem marcar todos os itens o envio não libera; **💵 Venda à vista / sem usado** dentro do envio dispensa CRLV/CNH/declaração.
  Cada envio = **protocolo numerado** (`azz_protocolos`: itens, obs, enviado_em/por) + **comprovante A4 com 2 vias** (escritório e loja, "Recebido por ___
  Data ___") que abre para imprimir. Abas ⏳ A enviar (🚨 vermelho com 2+ dias úteis da venda; **venda com tudo enviado sai da lista** e só volta procurando nome, chassi ou pedido — gerente 21/12) · 📒 **Caderno de protocolo** (reimprimir,
  ✕ cancelar com motivo para reenviar). RPCs `azz_protocolo_lista/config/enviar/cancelar/caderno` (gerente, Allan, secretaria). Flags por venda em `azz_protocolo_venda`.
  **Registro antigo (21/12, gerente)**: 14 vendas de dezembro já enviadas antes do protocolo existir foram marcadas como "enviado antes do sistema"
  (`azz_protocolos.id` 900000 + nº da venda, itens `registro_antigo`, sem data e sem comprovante). As 8 vendas com **carro da troca ainda não recebido**
  (nº 10, 13, 14, 16, 17, 18, 19, 22) ficaram na lista para enviar pelo jeito novo. Protocolos reais começam no Nº 0001.
- **📮 Documentos ao escritório = processo + pastinha + malote (22/12, gerente: "deixe o botão documentos ao escritório como principal… ao clicar
  apareça pastinha, malote e processo… quero ter o acesso que a Tailane tem… está muito bagunçado")**: um botão só na barra (gerente e Allan),
  **📮 Documentos ao escritório**, com número = processos a enviar + pastinhas + malotes em aberto (vermelho se atrasado). A janela (`protocolo.js`) tem as abas
  **⏳ A enviar** (processos) · **📁 Pastinha 0 km** · **📦 Malote da troca** · **📒 Caderno**, e a **busca por nome, chassi, placa ou pedido** vale para todas.
  As abas Pastinha/Malote vêm de `tailane-hub.js` (`AzzTailaneHub.abas/corpo`) com **as mesmas ações da Tailane**: 📁 Marcar o que veio (manual/nota/chave + foto
  obrigatória → `azz_pastinha_salvar`, avisa o vendedor) · ✅ Recebi o malote (`azz_vu_malote_marcar`) · 📤 Enviei (`azz_vu_malote_enviar`) · ↩ Desfazer.
  RPC `azz_tailane_resumo()` (gerente/Allan; devolve id e pedido). Os botões separados 📦 Malotes / 📁 Pastinha e o botão único "👩 Tailane" **não voltam**
  (gerente não gostou dos dois).
  **🔎 Busca mostra TUDO da venda (23/12, gerente: "joguei o PAULO CESAR e só apareceu o envio do processo")**: com 3+ letras na busca do 📮, em qualquer aba,
  aparece um cartão por venda com tudo em ordem e **sem limite de data**: venda · processo/protocolos (inclusive cancelados, 🖨 Comprovante) · faturado ·
  pastinha (quem marcou, o que veio, 📷 Foto, quando o vendedor pegou) · carro da troca e malote (entregue à Tailane, enviado). RPC `azz_docs_historico(p_busca)`
  (gerente, Allan, secretaria; nome, chassi, pedido ou placa da troca, até 15 vendas). Sem busca, as abas continuam iguais.
  **📥 Recebe com foto · 📦 envia quando o malote passa (23/12, gerente: "ela pode se enrolar… assim que recebesse já tirasse a foto e salvasse, mesmo que enviasse depois")**:
  malote = a empresa que leva os documentos ao escritório. As 3 tarefas da Tailane: **1 processo** (vendedor entrega → **📥 Recebi o processo** + itens + 📷 foto
  obrigatória → `azz_processo_receber`, tabela `azz_processo_recebido`) · **2 pastinha 0 km** (chega do escritório depois de faturar → 📁 A pastinha chegou + foto, igual) ·
  **3 doc do seminovo** (manual + chave reserva + laudo; o cliente traz quando busca o 0 km → vendedor entrega → **📥 Recebi + foto** → `azz_vu_malote_marcar(p_id,p_foto)`,
  `checklist.malote_foto`; função comum `AzzProtocolo.receberSeminovo`). Quando o rapaz do malote chega: **📦 O malote passou** (tela da Tailane e janela 📮) →
  lista tudo recebido e não enviado, já marcado (`azz_malote_pendentes`) → Confirmar (`azz_malote_confirmar`: tabela `azz_malotes`, cria o protocolo de cada processo
  com `malote_id`, marca o doc do seminovo como enviado) → comprovante do malote com 2 vias (`azz_malote_ver`), foto do comprovante assinado opcional.
  O "📤 Enviar processo" e o "📤 Enviei o malote" por venda saíram. Na busca do 📮 aparecem "recebido" (com 📷) e "foi no malote Nº".
  **🗂 Por venda (23/12, gerente aprovou o desenho "Documentos da venda · exemplo")**: 1ª aba (abre nela) da janela 📮 — vendas de dez/26 em diante à esquerda
  (pendentes primeiro, ✅/⏳/⚠), toque no nome → à direita os 3 passos: **1 📤 Processo enviado** (recebido → foi no malote; vermelho com 2 dias úteis sem receber ou 1 dia
  recebido sem ir) · **2 📥 Pastinha 0 km recebida** (só depois de faturar; vermelho com 5+ dias da nota) · **3 📤 Doc do seminovo** (só com troca; vermelho 3 dias depois
  do carro da troca chegar sem o vendedor entregar, ou 1 dia recebido sem ir). Cada passo com data, quem, 📷 Ver foto, 🖨 Comprovante e o botão da vez
  (📥 Recebi o processo / 📥 Recebi + foto). Dados: `azz_docs_historico('*')` (com busca de 3+ letras procura em todas as vendas).
  **Começo limpo (23/12, gerente: "esses carros são antigos… pode marcar todos esses como recebido")**: marcado como feito, sem foto, obs "Registro antigo":
  pastinhas abertas (Michael, Bianca, Delane, Carlos → chegou e vendedor pegou), processos das vendas antes de 22/12 sem protocolo (nº 23, 24, 25 foram marcados e **desfeitos** no mesmo dia — gerente: "cliente não assinou nada ainda"; continuam pendentes)
  e o doc do seminovo do Luciano QPO0H72 (já recebido → enviado). Os 7 seminovos cujo vendedor ainda não entregou manual + chave continuam **pendentes** (gerente 23/12).
  **Base = 0 km ainda na loja (23/12, gerente: "todos esses carros o zero km foi entregue, logo já foi enviado tudo por malote… os antigos esquece")**:
  os 7 docs de seminovo antigos também foram para enviado. No 🗂 Por venda: 0 km entregue antes de 22/12 = tudo ✅ ("antes do sistema"); 0 km entregue depois = processo e
  pastinha ✅ (o doc do seminovo segue o registro, porque chega na entrega); venda com 0 km entregue e tudo ✅ **sai da lista** (volta pela busca). `azz_docs_historico` devolve `zero_saiu`.
  Daqui para frente, tudo pelo jeito novo.
  **📋 Tela da Tailane reorganizada (23/12, gerente: "está tudo errado… tá embolado de entender… quando clica em recebi não aparece pra marcar o que recebeu
  e nem a opção de colocar a foto")**: o "📥 Recebi" do doc do seminovo usava aviso do navegador + campo criado na hora → a câmera não abria e não tinha lista.
  Agora (`tailane.js` `htmlDocs`/`tarefas`): logo abaixo da busca, bloco **📋 Documentos · recebo com foto, envio quando o malote passa** com 3 colunas em ordem —
  **1 📄 Processo da venda** (📥 Recebi o processo → abre o 📮 já com o formulário de itens + 📷 foto: `AzzProtocolo.receberProcesso(venda)`) ·
  **2 📁 Pastinha do 0 km** (📁 A pastinha chegou → marcar + foto, como antes) · **3 🔁 Doc do seminovo** (📥 Recebi · marcar + foto). Cada linha = cliente + UM botão
  da vez (vermelho = atrasado); recebido mostra "espera o 📦 malote" + 📷. Embaixo **📦 O malote passou · N para enviar** e **🗂 Ver tudo por venda**.
  Base = `azz_docs_historico('*')` (0 km já entregue = resolvido, igual ao 🗂 Por venda) + `azz_pastinha_lista`. Saíram da tela dela: quadro/bloco "Malotes da troca",
  bloco Pastinha separado, tile 📮 e botões "Vai no malote"/"Enviei"/"↩" por carro (o estoque seminovo só mostra a situação do doc). Tile novo **📋 Documentos**.
  **Formulário do doc do seminovo** (`protocolo.js` `receberSeminovo(id,placa,{cliente,vendedor,itens})`, janela `#azzSemi`, usado pela Tailane, aba 🔁 Doc do seminovo do
  gerente e 🗂 Por venda): 📘 Manual · 🔑 Chave reserva · 📋 Laudo + obs + **📷 foto obrigatória** (`capture` → galeria.js põe 🖼 Galeria); Salvar só com foto; erro na própria janela.
  Grava `azz_vu_malote_marcar(p_id,p_foto,p_itens,p_obs)` → `checklist.malote_itens {manual,chave,laudo}`, `malote_obs`, `malote_conferido_por` (migração aprovada pelo gerente e aplicada 23/12; vendedor não usa p_itens; foto obrigatória com itens). `azz_docs_historico` devolve `malote.itens`.
  **Sem alert/confirm/prompt** em tailane.js e protocolo.js (ela é surda e o aviso do navegador quebra a câmera): malote confirma no próprio quadro, ↩ desfazer = 2 toques,
  cancelar protocolo pede o motivo na tela, mensagens com "OK, entendi" (`AzzProtocolo.msg`). Fotos do processo e do malote também com câmera + 🖼 Galeria.
  📖 Como usar com os passos novos (chave `azz-tailane-manual-v2`: abre de novo 1 vez).
  **📋 O que fazer no 📮 do gerente (23/12, gerente: "coloca minha tela como a dela… na parte de docs escritório")**: 1ª aba (abre nela) da janela
  📮 Documentos ao escritório = **a mesma visão da Tailane**: 3 colunas 📄 Processo da venda · 📁 Pastinha do 0 km · 🔁 Doc do seminovo, cada cliente com UM botão
  da vez (vermelho = atrasado; recebido = "espera o 📦 malote" + 📷) e embaixo **📦 O malote passou · N para enviar** (`htmlFazer` em protocolo.js; dados
  `azz_docs_historico('*')` + `azz_pastinha_lista`). "📁 A pastinha chegou" usa a mesma janela do doc do seminovo (`AzzProtocolo.receberPastinha`: Manual/Nota/Chave
  + obs + 📷 foto obrigatória → `azz_pastinha_salvar`). A busca do topo filtra as 3 colunas.
  **Editar cadastro não apaga mais o malote (23/12)**: `azz_teste_v6_cadastro` gravava o checklist inteiro vindo da tela (o seminovo RJD2A89 perdeu `malote='enviado'`
  numa edição do gerente às 14:29). Agora junta `checklist do banco || tela || chaves malote*/rastreador_aviso_impresso_em do banco` (linha no `azz_conferir_sistema`).
  **Começa em 22/12 (gerente: "pode retirar os atrasados e começar de hoje")**: `azz_tailane_resumo` só conta carro recebido a partir de 22/12/2026
  (variável `inicio`) — malotes e pastinhas antigos não aparecem para o gerente (na tela da Tailane e dos vendedores continuam).
  **Minhas pendências** ganhou: pastinha que o vendedor não pegou (2+ dias), malote que o vendedor não entregou (3+ dias), malote recebido e não enviado (2+ dias)
  → abre o 📮 já na aba Malote / Pastinha.
- **Tailane não recebe usado (22/12, gerente: "pode tirar o recebimento do usado da Tailane")**: o Receber dela vai direto para o 🚗 0 km (sem 🔁 Usado e sem
  🛒 Simples compra), o quadro/bloco "Troca a receber" saiu da tela dela e `azz_vu_pode_receber()` não tem mais `secretaria`. Malote e NF do seminovo continuam com ela.
- Banco: `secretaria` entrou em `azz_teste_v1_criar`, `azz_teste_v1_receber`, `azz_teste_v2_criar_vu`, `azz_saida_rapida`,
  `azz_teste_v2_sair`, `azz_teste_v1_pode_enviar`, `azz_on_demand_criar/conferir`, `azz_simples_compra_criar`.
- **Liberado 21/12**: login `tailane` com senha (criada pelo gerente) — está na lista da tela de entrada como "Tailane (estoque)" (`config.js` `tailane:{role:'secretaria'}`). Prévia do gerente: `painel.html?ver=tailane`.

## Tela da Recepção (Giovana / Maria Eduarda) — 22/12, gerente
- `recepcao.js` (home do login `recepcao`, `perfis.funcao=recepcionista`; no painel o papel vira "vendedor", então a tela olha `operacional.identidade().funcao`;
  `painel-compacto.js` → `<section id="recApp">`). Prévia do gerente: `painel.html?ver=recepcao`. Abas:
  **📋 Passantes e avaliações** · **🔔 Syonet · leads** · **📊 Faturados e pedidos do dia** · **🎉 Pós-entrega** · **🔧 Revisões da oficina**.
- **Planilha Google "Renault Caxias" automática (22/12, gerente: "ela atualiza… quero que seja automático")**: a recepção continua lançando na planilha
  (abas "Perseguição, Autoavaliar/<Mês><Ano>" e "Leads <Mmm>/<aa>"). Um **Apps Script na própria planilha** (entregue ao gerente, NÃO fica no repositório
  porque tem a chave) manda as abas do mês atual e do anterior a cada 10 min e a cada edição → RPC `azz_rec_planilha_receber(p_chave,p_abas,p_url)` (anon,
  confere o hash da chave em `azz_rec_chave`) → `azz_rec_planilha_abas` (valores crus) + `azz_rec_planilha_sync`. A tela lê `azz_rec_planilha_ver()` e acha as colunas
  pelo cabeçalho (DATA, EVENTO, AUTO AVALIAR/PLACA, NOME, TELEFONE, VENDEDOR, PASSANTE/LIGAÇÃO ou MIDIA, VEÍCULO, STATUS, OBS, ATUALIZAÇÃO DO VENDEDOR).
  Não fechou / negociando com **2+ dias** = amarelo "📞 Liguei" (`azz_rec_planilha_marcar`, guarda a observação da ligação; chave = aba|evento|nome|telefone).
- **Syonet**: bolsão (`azz_leads_bolsao_ver`, prazo 30 min, Montadora urgente) + situação do vigia (favorito 👁 Vigia AZZ NEX no PC da recepção) + Leads do mês da planilha.
  **O vigia pode rodar no PC da recepção (22/12)**: `azz_leads_registrar` aceita `gerente` e `recepcionista` (antes só gerente); instala pela `vigia.html` com o login da Recepção.
- **📅 Agendar / 📋 Agendados / 🚗 Entregas e preparação (22/12, gerente)**: botões no topo da tela dela. `entregas.js` `ehRec()` (papel "vendedor" + funcao recepcionista):
  agenda e reagenda **qualquer** carro vendido (como a secretária), carro que ainda não chegou → 📨 autorização do gerente; **não** edita/cancela nem marca preparação
  (só vê). Banco: `azz_ent_agendar/reagendar/carros_agendaveis/pedir_autorizacao` aceitam `recepcionista`.
- **🔁 Placa do carro da troca + Liberação de saída (22/12, gerente)**: `azz_entregas.vu_placa` preenchida sozinha pelo pedido (`azz_ent_troca_auto`: seminovo da troca →
  `dealernet_pedidos.vu_placa` → `vendas.vu_troca` se for placa; triggers em entregas, dealernet_pedidos e azz_teste_v2_vus). No **Agendar** (passo 3) aparece o campo
  "🔁 Carro da troca (placa)" já preenchido + "Sem carro na troca"; na ficha ✏️ corrige (`azz_ent_troca_placa`, manual vence o automático; vazio volta ao automático).
  A placa aparece nos cartões (quadro, lista, 📋 Agendados). Aba **🔁 Liberação da troca** da Recepção: placa (📋 copia) → **1 Radar** (multas/IPVA/GRT) · **2 Detran**
  (baixa de gravame) · **3 HOMES liberação de saída** (`azz_ent_liberacao_marcar`, colunas `radar_em/detran_em/homes_saida_em`; gerente/Allan/recepção/secretária).
- **Faturados e pedidos do dia** (`azz_rec_dia`): pedidos pela data da venda, faturados pela data da nota + total do mês → 📋 Copiar texto / 📤 WhatsApp.
- **Pós-entrega** (`azz_rec_pos_entrega`, `azz_pos_entrega`): entregues 35 dias → **✅ Lancei na fábrica** (↩ desfaz).
- **🔧 Oficina · oportunidades (22/12, gerente; refeito 22/12 12h: "ao invés de cliente aceitou avaliação, listagem de carros agendados")**: **➕ Lançar carro agendado**
  (dia — padrão amanhã —, hora, cliente, telefone, placa, modelo, ano → `azz_rec_revisoes_importar`, "salvar e lançar o próximo"; a planilha do e-mail continua opcional) →
  📤 Enviar mensagem → **✅ Quer avaliação** (abre o envio já preenchido: vendedor ou **📣 Bolsão**) · **✕ Não deseja avaliar** / **🔕 Não respondeu** (vão para 📣 Promoções).
  Envio ao vendedor: nome, telefone, placa (com a placa abre modelo, ano, obs) → **📣 Bolsão (todos)**
  ou um vendedor → `azz_oport_criar` (tabela `azz_oportunidades`). Na tela dos vendedores (faixa do `leads.js`, igual ao lead do Syonet) pisca laranja
  "🔧 OPORTUNIDADE DA OFICINA" com **✋ Pegar cliente** (`azz_oport_pegar`: o primeiro leva; direcionada só o escolhido) → vira faixa verde com 💬 WhatsApp,
  **✅ Avaliei** / **✕ Não quis** (`azz_oport_resultado`). A Recepção vê quem pegou e quando (vermelho com 30 min sem ninguém), ↩ Liberar e 🗑.
  **Agenda de revisões** (`azz_revisoes`, planilha do e-mail): 📤 Enviar mensagem (wa.me, registra `msg_em`; ↻ manda de novo) → resposta **⭐ Aceitou** (abre o
  cadastro da oportunidade já preenchido) / **✕ Não quis** / **🔕 Não respondeu**; filtros com números (Falta enviar · Aguardando · Aceitaram · Não quiseram ·
  Não responderam). "Abriu/leu a mensagem" só com a API paga do WhatsApp (pelo wa.me não dá para saber).
- **📣 Promoções (22/12, gerente: "uma pasta… mensagem pré-definida e 10 fotos… todos os clientes na mesma base")**: base única `azz_promo_contatos`
  (telefone único; origem passante/avaliação/lead vindos da planilha que **não fecharam**, revisão sem interesse/sem resposta e avaliação da oficina — `azz_promo_importar`
  roda ao abrir a aba, no máx. a cada 10 min; nunca tira quem pediu para sair). Promoção da semana = `azz_promo_campanhas` (título, mensagem com `{nome}`, até **10 fotos**
  no bucket público `azz-nex-promocoes`). **📤 Enviar** por cliente abre o WhatsApp (wa.me) com a mensagem + link **`promo.html?c=<id>`** (página pública com as fotos —
  o wa.me não leva foto) e marca em `azz_promo_envios`; no celular **📲 Compartilhar fotos**. Filtros: Falta enviar · Enviados · Interessados · por origem · 🚫 Não querem
  (opt-out, "responda SAIR"). **⭐ Interessado** abre a oportunidade (vai piscar para os vendedores).
- Banco: `azz_rec_pode()` = gerente, recepcionista, aprendiz. Tabela `azz_passantes` + RPCs `azz_rec_passante_*` existem mas a tela usa a planilha (não lançar em dois lugares).

## Tela inicial do gerente (`painel-compacto.js` + `entregas.js`)
- **A receber separado (05/12, pedido do gerente)** — `a-receber.js` + RPC `azz_a_receber_painel`: dois quadros lado a lado
  na tela inicial (gerente, Allan, Alex): **🚚 Galpão a receber** (0 km, quem recebe é o Alex; dias desde o pedido) e
  **🔁 Troca a receber** (seminovo, quem recebe e dá baixa é o vendedor; dias desde a data da venda, com vendedor e cliente,
  modelo do carro da troca pela placa — o robô consulta o cadastro de veículos do Dealernet `sel_veiculo.aspx` → `dealernet_pedidos.vu_modelo`;
  botão Receber). Selo verde até 2 dias, amarelo 3–6, vermelho 🚨 com 7+. O número "A receber" e o selo do menu Receber
  contam **só o galpão** (antes somava as trocas: 9 = 4 + 5).
- **📋 Minhas pendências (06/12, pedido do gerente)** — `pendencias.js` + RPC `azz_gerente_pendencias` (só gerente), no topo da
  tela inicial: HOMES a abrir (vermelho com 48 h+), HOMES aguardando aprovação, prêmio da diretoria a lançar (carro já
  faturado) / solicitado, roleta não girada (desafio conta **a partir da semana de 30/11** — `INICIO_DESAFIO` em roleta.js),
  planilha incompleta (sem vendedor/chassi/cliente), carro sem classificação, cobrar galpão e troca 7+ dias, entrega
  hoje/amanhã não liberada. Tocar no grupo mostra a lista + botão Abrir. **Bônus não entra.**
- **📈 Projeção do mês (18/12, gerente)** — `projecao.js` + RPC `azz_projecao_mes(p_mes)`: quadro azul acima das pendências na tela inicial do
  gerente e no **Painel** do Vendas (`renderProj`, logo abaixo da meta): vendas até agora · vendas por dia (dias de venda = seg–sáb) · ~vendas no
  fim do mês; faturados até agora · por dia (dias úteis seg–sex) · ~faturados no fim do mês; e se no ritmo bate a meta, com quantos faturados
  por dia faltam. Conta pela **competência** (mesmo número do Painel); tira domingo e feriados (`azz_eh_feriado`: nacionais, 23/04 RJ,
  Carnaval/Sexta Santa/Corpus Christi pela Páscoa `azz_pascoa`, e dia inteiro bloqueado na agenda com motivo "feriado" — ex. 24/12 e 31/12).
  Também na página (artifact) **AZZ NEX Resultados** do celular, que lê pelo conector Supabase: a conta fica em `azz_projecao_calc` (sem checagem de
  login, só o servidor chama) e `azz_projecao_mes` = checa o papel + chama a calc.
  **🎯 Onde cobrar (19/12, gerente: "só as projeções e os caminhos… onde devo seguir pra cobrar")**: no mesmo quadro, só para o gerente
  (`azz_projecao_caminho`, devolvido por `azz_projecao_mes` só ao gerente): carro na loja com HOMES aprovado (faturar já) · vendido sem processo
  no HOMES · cobrar aprovação do HOMES · HOMES aprovado e carro não chegou (cobrar galpão) · vendedor sem venda há 5+ dias.
  **Frases e recados motivacionais ficam SÓ na tela dos vendedores** (gerente 19/12: "não quero na minha tela") — `motivacao()` em meu-vendas.js:
  💬 frase do dia (uma por dia, igual para todos) · recado da meta da loja (no ritmo / fora / batida, pela projeção) · recado pelo ranking do mês
  (1º = parabéns e foco; último = cobrança; meio = distância do 1º). Sem assinatura. Só no mês atual.
- Os cartões de estoque ficam num **botão só** ("🚗 N carros no estoque", com resumo); os cartões detalhados aparecem
  ao tocar (`window.__azzTilesAberto`).
  No resumo também: **Prontos p/ entrega · Aguardando preparação · Atrasados** (`chipsEntrega`/`situacaoEnt` em
  entregas.js) — tocar abre Entregas filtrado mostrando quais carros.
- Barra de botões (`#azzBarra`, `arrumarTopo` em entregas.js): **esquerda** Vendas · + Pedir carro; **direita** (bloco
  "Entrega") 🚗 Entregas · 📅 Agendar · 🧽 Preparação · 🧩 Acessórios (abre a tela da Cíntia numa janela). **Alerta** (selo vermelho
  pulsando): Preparação = pronto_até vencido, acessório atrasado, conferir limpeza ou pendência; Agendar = entrega
  hoje/amanhã ainda não liberada (`alertasTopo`).
  **Número sempre visível (11/12, gerente)**: Preparação = carros aguardando a parte do Alex; Acessórios = carros com acessório a instalar;
  número **âmbar** no prazo e **vermelho piscando** se atrasado (antes só aparecia quando atrasava — o gerente achou que tinha sumido).
- Entregas → **✅ Entregues · foto e avaliação**: últimos 35 dias, foto enviada (`foto_enviada_em`) e avaliação
  (`agradecimento_em`), filtro "Só pendentes". Tocar no cliente → foto em tela cheia + **📸 Enviar foto** /
  **⭐ Enviar mensagem com avaliação** (de novo, se já foi) → registra em `azz_ent_agradecimento` (gerente e Levy).
  **Registro no toque (22/12, gerente: Paulo Cesar ficou "Foto NÃO enviada" mesmo enviado)**: no celular, depois que o WhatsApp abre a tela do AZZ NEX
  fica pausada e o registro (`azz_ent_agradecimento`) se perdia. Agora registra **no toque do botão**, antes de abrir o WhatsApp (levy.js e entregas.js).
  Se mesmo assim ficar pendente: **✅ Já enviei (só marcar)** na foto da entrega.
  **Fila + keepalive (23/12, gerente: "ainda está dando erro das fotos, avaliação e mensagem" — Sara, Delane, Ana Karla, Michael sem registro e sem log)**: o celular
  pausava o AZZ NEX antes do pedido sair (o token era buscado com `await` antes do fetch). Agora `window.azzRegZap(id,['foto','mensagem'])` (entregas.js, usado em levy.js
  e entregas.js) grava a fila no aparelho (`localStorage azz-zap-pend`), envia na hora com `fetch keepalive` e reenvia sozinho quando a tela volta (visibilitychange/focus, a cada 60 s).
  Também **📷 Trocar foto** / **🗑 Excluir foto** de entrega já feita (`azz_ent_momento_trocar`, até 60 dias; zera "foto enviada").
- **Onde está?** também acha carros **baixados e excluídos** (chassi, final ou placa — placa por parte com 4+ letras).

## Vendas (`vendas.html`, tabela `vendas`)
- **Quem lança a venda na planilha é o gerente.** O robô nunca cria venda.
- O mês da venda é a **competência** (não a data da venda). Ranking, metas e totais usam a competência.
- **REFAT** = refaturamento direto com a fábrica: não tem nota no Dealernet; conta como faturado.
  **Gerente marca REFAT tocando no selo VNF** da coluna Sit. (confirma; tocar no REFAT volta para VNF — 07/12).
  **Padrão com nota (10/12, gerente)**: venda com NF anexada (principalmente REFAT) fica **verde como FAT**, **some o HOMES**
  (botão/“HOMES aprovado” e as pendências de HOMES do gerente) e **não existe “Trocar NF”**: para trocar, toca no 📄 da nota →
  **🗑 Excluir nota** (só gerente, REFAT; apaga `nf_numero/nf_storage` e o PDF) → volta o **📎 Incluir NF**. O selo REFAT com nota
  não volta para VNF.
  Venda **REFAT também tem o botão HOMES** (e entra nas pendências de HOMES) e o gerente **📎 Inclui a NF à mão** (PDF + nº →
  `azz-nex-vendas-notas/AAAA/MM/NF-<n>.pdf`, `vendas.nf_numero/nf_storage`; o robô não acha nota de REFAT).
- Metas mensais em `vendas_metas` (verde quando bate, azul quando não). Comparação com o mesmo mês do ano anterior.
- Notas fiscais: PDF na pasta do PC `AZZ NEX\Notas\AAAA-MM\` **e** na nuvem (bucket `azz-nex-vendas-notas`,
  caminho `AAAA/MM/NF-<n>.pdf`, coluna `vendas.nf_storage`) para abrir no celular.

- **📤 Enviar nota no WhatsApp (16/12, gerente)**: no menu do 📄 da nota (Ver · Imprimir · Salvar no computador) → **📤 Enviar no WhatsApp**:
  abre o compartilhar do aparelho com o **PDF** (iPhone/celular) → escolhe WhatsApp → grupo da loja ou vendedor, sem salvar.
  **No computador (16/12)** o compartilhar do Windows não mostra o WhatsApp → abre o **WhatsApp Web** com a mensagem + **link da nota (vale 7 dias)**
  para escolher o grupo/vendedor. No celular vai o PDF pelo compartilhar. A nota é baixada ao abrir o menu.
- **Carro na troca conta pelo Dealernet também (16/12, gerente: "11 carros na troca e só marca 8")**: a coluna "VU troca / pagamento" às vezes
  tem FINANCIADO num carro que **tem troca** (troca + financiamento: Elinaldo, Ana Karla). `temTroca(v)` em vendas.html = placa na coluna **ou**
  `dealernet_pedidos.vu_placa` do pedido. Usado no Placar, gráficos, 💰 Minha premiação (troca ×R$ 200) e Premiação Net Azzurra.
  **Placar Parcial (16/12)**: "Carros na troca" conta a troca dos carros **faturados no mês pela data da nota** (venda de novembro faturada em dezembro conta em dezembro; `dataFat`). Vendas e emplacamentos seguem pela data da venda.
- **🚦 Em trânsito (10/12, pedido do gerente)**: carro da venda que está **em trânsito no Dealernet** (Veículo › Estoque › Estoque,
  Filtro `%` + 7 últimos do chassi, ex. `%J794211`; resumo embaixo "Trânsito 1") ganha o sinal 🚦 (piscando) na coluna **Nota** da
  planilha (gerente e vendedor) e "🚦 Em trânsito desde dd/mm" no acompanhamento do vendedor. Colunas `vendas.transito_em` /
  `transito_info` / `transito_conferido_em`. O **robô Dealernet** (parte A2) pega a lista em `azz_transito_lista()` (competência ≥ 2026-11,
  carro ainda não recebido na loja ou já marcado) e grava com `azz_transito_gravar('[{"chassi","transito",info}]')`: põe o sinal
  quando Trânsito ≥ 1, tira quando 0. Ao receber o carro no AZZ NEX o sinal sai sozinho (na próxima lista). Primeiros: Cosme (J794211)
  e Paulo Cesar (J768976).
  **Tirar o sinal à mão (14/12)**: o gerente toca no 🚦 → "o carro já chegou?" → `azz_transito_tirar` (só gerente) zera o sinal e marca
  `vendas.transito_ignorar` — o robô não coloca de novo nessa venda (carro que chegou sem passar pelo Receber do AZZ NEX, ex. Ana Karla J820995).
- **HOMES** (o gerente escreve assim; coluna `vendas.holmes_em`): na coluna Sit., abaixo do VNF, botão pequeno que **só o gerente** marca/desmarca quando
  sobe os documentos no Holmes → para ele aparece "⏳ Aguard. aprovação Holmes"; para os vendedores "✓ Holmes enviado".
  2º toque quando o Holmes **aprova** → "✅ Holmes aprovado" (verde, `vendas.holmes_ok_em`, vendedor também vê); 3º toque desmarca (pede confirmação).
  **HOMES aprovado → Pedido ao galpão (18/12, gerente: "acelerar para faturar")**: ao marcar ✅ HOMES aprovado, o trigger `azz_homes_aprovado`
  (`azz_tg_homes_aprovado`) cria sozinho o **pedido ao galpão** do carro (chassi da planilha ou do pedido no Dealernet, modelo/cor da venda,
  origem Galpão Pirangi) — só se o chassi ainda não está no sistema (pedido ou na loja). A tela avisa (`azz_homes_pedido_situacao`): foi para o
  pedido / já estava pedido / já está na loja / venda sem chassi. Nada mais muda no HOMES.
  Some quando a venda fatura. Com Vendas aberto dentro do painel, o menu lateral encolhe para ícones (abre no mouse).

- **🏆 Carros com prêmio** (`premios.js`, só gerente; prêmio da diretoria): campos **próprios** `vendas.premio_status`
  (A lançar → Solicitado → Pago) / `premio_valor` / `premio_obs` / `premio_pedido_storage` / `premio_nf_storage`.
  Selo 🏆 na coluna **Sit.** (abaixo do VNF/FAT): 🔴 A lançar → toque → 🟡 Solicitado (lançado no HOMES) → toque → 🟢 Pago;
  📎 abre pedido e nota. Botão **🏆 Prêmios** no topo: marcar carro (pedido/chassi/cliente + valor + obs), anexar PDFs.
  Arquivos em `azz-nex-vendas-notas/premios/<id>/`.
- **Filtro por vendedor** (`filtro-vendedor.js`, gerente/Allan/secretaria): barra acima da planilha com "Todos" e um botão
  por vendedor (vendidos e faturados do mês); tocar mostra só as vendas dele, numeradas 1, 2, 3….
- **Bônus** (coluna Bônus, `bonus_status`) é **interno do gerente** e **não tem nada a ver com prêmio**: não mexer, não
  incluir em prêmio/premiação; **escondido dos vendedores** (coluna e card "Bônus pendentes").

- **Vendas no celular do gerente (15/12)** — `vendas-celular.js` (carregado por último no `vendas.html`): em tela ≤ 700 px e **só no login do
  gerente**, cada venda vira um **cartão** (Nº · selo · 📄/🚦 · pedido / cliente / modelo · cor · chassi / vendedor · data · valor / VU, empl.,
  acess., IPVA, bônus); os mesmos botões continuam funcionando; vagas viram um só "＋ Lançar venda Nº x". Computador e vendedores: sem mudança.
- **💳 Calculadora do cartão (19/12, gerente: cálculo da empresa "para cobrar do cliente… na negociação eles tenham acesso na hora")** —
  `cartao.js`: botão **💳 Cartão** ao lado da Tabela de preços (gerente) e **💳 Calculadora do cartão** nos atalhos do vendedor (`data-cartao`).
  Mesma regra da calculadora do Grupo Azzurra: **crédito** = taxa fixa 2,2% (1–6x) ou 2,5% (7–10x) + juros simples 1,5% a.m. × parcelas, sobre o
  valor inicial, até 10x; **débito** = 1,2% à vista. Edita valor inicial, parcelas, total ou parcela (os outros ajustam); mostra o **custo do cartão**
  (= serviço adicional "Custo cartão de crédito" no pedido, com Copiar) e a tabela 1x–10x. Taxas no topo do arquivo (`CFG`).
- **🧾 IPVA 2027 (21/12, gerente: "EXATAMENTE como está nessa planilha")** — `ipva.js`: botão **🧾 IPVA 2027** ao lado do 💳 Cartão (gerente) e nos atalhos
  do vendedor (`data-ipva`). Fórmulas da planilha CÁLCULO_IPVA_2027: **IPVA = ARRED.PARA.CIMA(Valor Fipe × % + 350)** com Combustão 4,5% · GNV 1,5% ·
  Híbrido 1,5% · 100% Elétrico 0,5%; **DUT = Avaliação + IPVA**; vencimento por final de placa (0 19/jan · 1 21/jan · 2 22/jan · 3 26/jan · 4 27/jan ·
  5 28/jan · 6 29/jan · 7 01/fev · 8 02/fev · 9 03/fev). Campos: Cód. Fipe, Ano modelo, Valor Fipe, Avaliação. Conferido: Fipe 105.334 → 5.091 / 1.931 / 1.931 / 877.
- **📋 Condições do mês (22/12, gerente: "ao invés de tabela de preço, coloque bem legível, condições do mês")** — o botão amarelo **📋 Condições do mês**
  (topo do Vendas e atalho do vendedor, no lugar do 🖨 Tabela de preços) abre `condicoes.html` (`condicoes.js` → janela por cima; `condicoes-painel.js`) no
  **mesmo formato do painel de condições Renault do Grupo** (artifact https://claude.ai/artifact/C2JMu6icGnHAmwsmsNaPkE): abas **Condições gerais** (tabela por
  versão: preço, à vista, à vista com usado, financiado, financiado com usado, Renault Direct, Troca Nota) · **Simulador** · **Negociação** · 🧾 IPVA (abre o do
  AZZ NEX) · **🖨 Tabela de preços** (a antiga continua aqui dentro). Letra maior que o original.
  **Os dados ficam no banco, não no repositório** (preços/descontos Azzurra): `azz_condicoes_mes.dados` (o bloco de dados do painel em JS: `CAB`, `V`, `VD`,
  `MODELS`, `promos`, `cfgs`, `vds`…) lido por `azz_condicoes_ver()` (só com login). `versao_fonte` = versão do artifact copiado.
  **Robô (toda vez que o gerente pedir "roda o robô")**: 1º passo = `get_artifact` do painel original → se a versão ≠ `azz_condicoes_mes.versao_fonte`,
  ler com `read_shared_artifact` (pede OK ao gerente), copiar o bloco de dados (de `var FUNDAO` até `var vds`, + `CAB` com eyebrow/status/rodapé) e
  `update azz_condicoes_mes set dados=…, versao_fonte=…, atualizado_em=now(), versao_nova=null`; se igual, só `conferido_em=now()`. Se o código do painel mudou
  (nova aba/cálculo), ajustar `condicoes-painel.js`. Robôs agendados (sem ninguém para dar OK) só gravam `versao_nova` quando mudou → aparece
  "⚠ painel original atualizado… peça para rodar o robô".
- **⚠️ Aviso de novas condições para o vendedor (02/01/2027, gerente)** — `condicoes-aviso.js` (vendas.html): janela por cima da tela do vendedor quando
  `azz_condicoes_mes.atualizado_em` muda; botões Simulador / Condições / Entendi. Some só depois do toque (por login e aparelho). Sem preço no código (repositório público).
  Mudou as condições → conferir também a **Tabela de preços**: Mobilize = preço promocional − bônus da opção com taxa; à vista = − bônus da opção sem taxa (cor: branca +1.000, metálica +2.000).
- **🖨 Tabela de preços** (`tabela-precos.js`, botão no topo do Vendas): o gerente envia o `.xlsx` (📤 Atualizar
  tabela) → vira `vendas_tabela_precos` (vale a última). Colunas **CUSTO e LUCRO nunca são guardadas nem impressas**.
  Impressão A4 retrato, ~2 páginas. Vendedores podem ver e imprimir.

## Robô (tarefas agendadas, usam o PC e o Chrome da loja)
- **Robô de sábado**: **17h02** (religado em 11/12) — só completa as vendas lançadas na planilha com os dados do pedido no
  Dealernet (inclui placa/dados do carro da troca). Não procura notas nem OS (sábado não fatura).
- **Robô Dealernet**: dias úteis, **só 11 h** com modo econômico (não abre o Chrome se o banco não mostra trabalho) — 11/12, gerente com medo de bloqueio por limite de uso; todos os robôs no **Sonnet**. **Conferência geral**: dias úteis, 18h30 — fecha o dia (vendas lançadas, notas, foto do dia).
- **Correção 15/12**: o robô das 11h **não tem o conector Supabase** e terminava em 1 min sem consultar o banco (OS e notas ficaram de 11/12 a
  15/12 sem anexar). O prompt agora obriga usar o **SQL Editor no Chrome**, proíbe "nada a fazer" sem rodar as listas A–B4 e o resumo
  traz quantas linhas cada lista trouxe.
- **Rodada curta das 11h (16/12, gerente: "47 min para 1 nota, não é normal")**: a demora vinha de procurar de novo, toda vez, os 9 carros
  agendados (mesmo os que já tinham OS), 17 carros de trânsito (inclusive de outubro/novembro) e 13 pedidos um por um, tudo pelo SQL Editor.
  Agora o 1º passo é **uma consulta só**: `azz_robo11_listas()` → A_novos (pedidos nunca lidos), A_status (lido de uma vez na grade),
  A_faltando (cor/modelo da troca, no máx. 1×/dia), A2 (trânsito só vendas dos últimos 30 dias e não conferidas hoje), B, B2 e **B4 = só agendados
  SEM nenhuma OS anexada** (a OS continua na rodada das 11h — é o principal). Nota de transferência do seminovo ficou só na Conferência das 18h30.
- Só trabalha com pedidos que estão na planilha, competência a partir de 2026-11.
- **Dealernet é só leitura.** Nunca digita senha: se pedir login, para e avisa.
- Liga nota à venda só com correspondência única (chassi + cliente). Nunca chuta.
- Envia PDFs para a nuvem pela página `vendas.html` (campo `#roboNotas`), usando o login salvo do gerente — sem chaves.
- **Nota de transferência do seminovo**: natureza "REMESSA P/CONSERTO- OUTROS"; liga pela **placa** (só se bater com
  exatamente 1 seminovo sem nota), anexa via `vendas.html` campo `#roboNotasVU` (arquivo `VU-<PLACA>-NF<n>.pdf`) →
  `azz_teste_v4_anexar_nf`, NF fica "Feita" e libera a saída. Cópia em `AZZ NEX\Notas\Seminovos\AAAA-MM\`.
- **OS de acessórios (parte B4)**: a cada rodada lê as OS dos carros com entrega agendada e anexa (ver Entregas) — **qualquer tipo
  (AS, AC, E1…)** desde que seja AS/AC **ou** as solicitações falem de acessório (tapete, insulfilm, multimídia, calha, protetor
  de cárter, engate, sensor, câmera, alarme…) — gerente 07/12: as meninas também abrem como E1;
  no resumo lista os carros agendados ainda sem OS de acessórios.
- **Vigia do Syonet – conferir e religar**: **DESLIGADO em 19/12** (gerente, para economizar limite; quem religa é ele pelo favorito 👁 Vigia AZZ NEX quando aparece a faixa cinza). Antes: dias úteis **só 9h07** (reduzido em 11/12) — confere `azz_leads_bolsao_ver`
  (ping < 5 min = ok); se parado, abre a Central de Leads e religa o vigia em janelas próprias (`azzVigiaSyonet` + `azzVigia`,
  ficam abertas, fora do grupo do robô). Se o Syonet pedir login, para e avisa.
- Fecha todas as abas que abriu (regra obrigatória; resumo diz "Abas fechadas ✓").
- **Correção 11/12 (gerente: "preciso confiar no sistema")**: o robô lia a DANFE com 1 byte a mais (`DecompressionStream` falhava calado)
  e **nunca achava placa/chassi** — por isso a nota de transferência do ARGO RKK0G53 (NF 241488) não anexava. Os prompts agora têm o
  **MÉTODO M1/M2/M3**: M1 lê cada stream pelo `/Length` exato (`window.__azzPdfTexto`); M2 compara placa com O→0 e I→1 (o Dealernet
  digita "RKKOG53"); M3 envia o PDF para `vendas.html` por `window.open` + `postMessage` (o robô das 11h não tem pastas do PC).
  **A Conferência das 18h30 fecha o dia**: além de pedidos e notas de venda, faz **nota de transferência do seminovo (2C)** e
  **OS de acessórios (2D)** — antes não fazia.
- **Placa errada na nota de transferência NÃO é aceita (16/12, gerente)**: a NF 241875 do OROCH QPO0H72 saiu com a placa errada e o gerente
  pediu o acerto. O robô só anexa quando a placa bate (regra M2: ignora espaço/hífen e O↔0, I↔1). Não criar tolerância de dígito.
- **⚡ Robô de notas rápido (16/12, gerente: "não faz sentido demorar esse tempo todo")** — `robo-notas.js` roda **dentro da aba do Dealernet**
  (o robô só injeta e chama `AzzRoboNotas.rodar()`): abre a tela `wwnotafiscaleletronica.aspx` num iframe escondido (filtra período/natureza,
  pagina com `PROXIMA`), lê as DANFEs (método M1) e conversa com a janela `vendas.html?robo=1` (`robo-ponte.js`, login do gerente, só aceita
  mensagens do Dealernet) → RPCs `azz_robo_notas_pendencias` / `azz_robo_ligar_nf` (só gerente) e envio dos PDFs (nuvem/seminovo).
  Faz: transferência do seminovo (placa só se bater), ligar nota de venda (chassi + cliente, correspondência única), nuvem e baixa o PDF da
  pasta para Downloads (o robô move para `AZZ NEX\Notas\<AAAA-MM>` e grava `nf_caminho`). Teste 16/12: 35 notas de remessa em **52 s**
  (antes 30–40 min). Usado pela **Conferência 18h30** (Parte 2) a partir de 16/12. `AzzRoboNotas.rodar({simular:true})` = só lê.
  **Carro da troca (23/12)**: a conferência roda também `AzzRoboNotas.rodarVU()` (modelo/ano/cor pela Avaliação Usado).
  **OS de acessórios no programa (16/12)** — `AzzRoboNotas.rodarOS()`: `azz_robo_os_pendencias()` (agendados sem OS) → iframe `/sel_veiculo.aspx`
  (chassi 7 + **cliente** para achar o código do veículo) → `/wp_oficinaconsulta.aspx` (`vVEICULO_CODIGO` + `IMAGE1`; colunas 6 O.S., 7 Nro, 8 Tipo,
  11 Status) → `/wp_osimpressao.aspx?UPD,<O.S.>` + `IMGCONFIRMA` → o PDF aparece num **iframe novo no documento de cima** (`/PublicTempStorage/…PDF`).
  Acessório = AS/AC ou palavras (tapete, insulfilm, capota…) no texto do PDF → `robo-ponte.js` `pdfOS` → `receberOS`. Teste 16/12: Sandra OS 35542 e
  Luciano OS 35529 anexadas em ~30 s cada.
  **Correção 16/12 (Bianca/Silvio/Michael ficaram sem nota)**: a conferência só procurava nota de venda com pedido já "Faturado" no banco, e o status
  só era lido no meio da rodada (as notas saíram às 16h47). Agora `azz_robo_notas_pendencias` manda **todas as vendas sem nota** (qualquer status) e o
  programa liga pela nota que achar (chassi + cliente, correspondência única) — não depende mais do status do pedido.
  **Período de busca (16/12, gerente)**: só as notas dos **últimos 2 dias** (fim de semana volta até a sexta — `inicio2dias`), venda e remessa;
  alarga só se uma nota já ligada ainda falta na nuvem/pasta (até a data dela). Antes lia do dia 1º do mês anterior / 30 dias. Nunca usar `vUPDATEOS` (alterar). Pedidos (Parte 1) ainda do jeito antigo.

- **"Roda o robô" na conversa (23/12, gerente: "sempre vinha aqui, pode fazer voltar vir pra cá")**: disparar a conferência completa e, quando ela terminar
  (~5 min; conferir com list_triggers → last_run), **trazer as pendências na própria conversa** (consultando o banco: vendas faturadas sem nota, seminovo com NF
  pendente, agendados sem OS, carro da troca sem avaliação, pedidos que mudaram) — não só a notificação no celular. Só pendências, nada do que já está certo.
- **"Lancei venda" = só completar a venda (28/12, gerente: "muita demora só para 2 lançamento de venda")**: não disparar a conferência completa. Na aba do
  Dealernet: `fetch('/wp_proposta.aspx?DSP,<proposta>')` (proposta pela grade ou já em `dealernet_pedidos`) → cor `#span_vCOR_DESCRICAO`, serviços (arrays com índice 23="R$":
  nome 5, cobrado 24, selecionado 59), pagamento/troca no hidden `GridparcelaContainerDataV` (linha "VEÍCULOS USADOS COM AVALIAÇÃO" traz a placa no 4º campo) →
  atualizar `dealernet_pedidos` e completar `vendas` só onde está vazio (mesmo update da Parte 1). ~1 min.
  **Cortesia conta pelo valor de TABELA (28/12, gerente: "não está marcando o valor e nem contando no somatório… faço premiação com ela")**: "CORTESIA EMPLACAMENTO"
  → `valor_emplacamento` = valor de tabela do serviço (ex. 790; o cobrado é 0) e `dealernet_pedidos.emplacamento` igual; "CORTESIA ACESSORIO" → `valor_acessorio_cortesia`
  (tabela). O valor de tabela é o 2º número do array do serviço (o índice 24 é o cobrado). Nunca gravar 0/vazio numa cortesia. "Roda o robô" continua sendo a conferência completa.
- **Notas na pasta do PC (18/12, gerente)**: o Chrome só baixa em Downloads; nesta conversa o gerente liberou as pastas Downloads e
  Área de Trabalho\AZZ NEX → a cada "Rode o robô" a nota é copiada para `Notas\<AAAA-MM>` (seminovo: `Notas\Seminovos\<AAAA-MM>`) e grava
  `vendas.nf_caminho`; o trigger `azz_nota_caminho` copia para `dealernet_notas.caminho_pdf` (senão o aviso amarelo "sem PDF" no Vendas não some).

## Próximos passos combinados
- ✅ Seminovo da troca ligado à venda: feito em 05/12 (ver "Carro da troca" no fluxo do 0 km). Falta: mostrar a troca no agendamento/tela do Levy.
- **WhatsApp automático (segunda, 07/12)** — gerente escolheu a opção 2: chip novo + API oficial (Cloud API) com conta
  Meta Business criada pelo próprio gerente (sem CNPJ/verificação no começo; limite 250/dia basta). Levy marca Entregue →
  foto + mensagem + link da avaliação saem sozinhos. Gerente digita senha/código; depois pode migrar p/ conta do Grupo.
- ✅ **Tela do vendedor v2 (05/12, pedido do gerente: "igual à minha parte de vendas")** — a home do vendedor abre o
  **Vendas** (`vendas.html`) em **modo vendedor** (`meu-vendas.js`): planilha "Minhas vendas" (só as dele, sem lançar/cancelar),
  "Meu painel" (KPIs dele, barras por mês do ano com o ano anterior, modelos, acessórios, troca/emplacamento), **ranking da
  loja** com ele em destaque, meta da loja. Abas Placar Parcial/Ranking Caxias/FDS escondidas. No topo, **botões de
  acompanhamento** que abrem a lista completa ao tocar: 🔁 Carro da troca (Receber → abre o recebimento rápido no AZZ NEX
  via postMessage `azz-troca-receber`), 📅 Entregas agendadas (dia/hora + etapas 1-4), 🚗 Na loja · agendar, 🚚 Vindo do
  galpão, ⏳ Aguardando faturar (RPC `azz_vendedor_painel`). `vendedor.js` só abre o Vendas (`AzzVendas.abrir`).
  **Topo do vendedor (05/12)**: "Olá, <nome>" + resumo do mês escolhido (vendidos, faturados, posição no ranking) + atalhos
  (Tabela de preços, 💰 Minha premiação, 💡 Oportunidades — abrem só ao tocar; Campanha e Comparativo marcados "em breve"; 💰 Minha premiação funciona).
  **🌐 Site da loja** fica na barra de sistemas do topo (junto de Holmes, Syonet, Dealernet…). **Só no mês atual**: ⚡ Prioridades numa linha só (leads no bolsão, troca a receber, entregas hoje/amanhã, carros na loja sem
  agenda, aguardando faturar; "leads atrasados" em breve) + 💡 Oportunidades (revisão de amanhã, passantes, insucesso —
  em breve) + botões de acompanhamento. Em outro mês: só os números daquele mês (aviso "você está vendo <mês>").
  Meta: "N faturados · Meta X · 🎉 Parabéns! Passou Y da meta" (gerente e vendedor).
  **Numeração própria (05/12)**: na planilha do vendedor o Nº é 1, 2, 3… só dele (o Nº da loja fica no "title").
  Abas "Minhas vendas/Meu painel" fecham Premiação/Oportunidades. Desafio "bateu 4"/"ganhou" tem botão **OK, obrigado!**
  (guarda no aparelho por semana) e para de piscar.
  **Prioridade HOMES (05/12)**: venda VNF (competência ≥ 2026-12) sem HOMES marcado (nem aguardando nem aprovado) entra como
  "📂 N vendas para abrir processo no HOMES"; passou **48 h da data da venda contando só dias úteis — sábado e domingo não contam** (pedido tirado; `azz_dias_uteis`) → faixa vermelha piscando
  "🚨 N há mais de 48 h sem processo no HOMES" e na lista "abra o processo HOJE". Some quando o gerente marca o HOMES.
  **Parte rápida do rascunho v3 (10/12, aprovada pelo gerente)** — `meu-vendas.js`: **💰 Premiação do mês sempre à mostra** abaixo do
  "Olá" (total + próxima faixa; tocar abre o detalhe); posição no ranking **igual ao quadro** (empate = mesma posição); "1 faturado" no
  singular; **coluna Vendedor escondida** na planilha dele; **Avisos** (com OK para dispensar, guardado no aparelho): 🖨 Tabela de preços
  nova (selo NOVA até abrir — `azz-tabela-vista`), 📄 nota anexada (últimos 3 dias), 🚗 carro chegou na loja sem agenda (últimos 3 dias,
  botão Agendar); **📦 Malote da troca** → prioridade "N malotes para entregar à Tailane" (troca recebida com `checklist.malote='pendente'`)
  → **✅ Entreguei à Tailane** (`azz_vu_malote_marcar`: vendedor só o dele, só depois de receber; gerente/Allan/secretaria qualquer;
  histórico `MALOTE_ENTREGUE`). Rascunho atualizado: artifact "AZZ NEX · Tela do Vendedor (rascunho)", página "Atualizado 10/12".
  Ajustar no dia a dia. Falta (do desenho):
- **Tela do vendedor (semana de 07/12, testar em dezembro)** — desenho aprovado: artifact "AZZ NEX · Tela do Vendedor
  (rascunho)" (principal, comparativo, campanha, tabela, nota). Cada vendedor vê só as vendas dele. Pedidos do gerente (04/12):
  - ~~Vendedor lança venda pelo nº do pedido~~ — **cancelado (gerente, 05/12): só o gerente lança venda**, para não embolar.
  - **Valores da premiação (gerente, 04/12)**: EGVN R$ 150 · carro na troca R$ 200 · emplacamento pelo valor cobrado:
    2.000 → R$ 350 · 1.700 → R$ 250 · 1.400 → R$ 75 · 1.100 e 850 → R$ 0 (cortesia). **Só conta venda faturada no mês
    (data da nota, do dia 1 ao último dia do mês: 28, 30 ou 31).** **Prêmio da meta (carros + seguros, gerente 05/12)** — tabela `vendas_premiacao_faixas`:
    6 carros + 1 seguro → R$ 800 · 8 + 2 → R$ 1.000 · 10 + 3 → R$ 1.200 · 11 + 3 → R$ 1.400 · 12 + 4 → R$ 1.500 ·
    14 + 5 → R$ 1.600. Vale a maior faixa em que **as duas** condições batem (carros faturados no mês + seguros lançados).
    ✅ **💰 Minha premiação (05/12)** na tela do vendedor (`meu-vendas.js`): carros = vendas FAT/REFAT com **nota no mês**
    (`nf_emissao`; REFAT pela competência); vendedor marca **Seguro** (o corretor avisa) e **EGVN** em cada venda
    (`vendas.seguro_em/egvn_em`, RPC `azz_vendas_premiacao_marcar` — só nas vendas dele; gerente também). Mostra faixa,
    EGVN ×150, troca ×200, emplacamento, total e "falta X para a próxima faixa". VNF já pode marcar seguro.
  - **Correção 18/12 (gerente: "em todas as telas está dizendo que ganhou")**: o desafio/roleta garantida na tela do vendedor conta **só as vendas
    dele** (`VENDAS.filter(ehMeu)`); antes podia contar a loja toda e todo mundo aparecia como se tivesse batido 4.
  - ✅ **🎰 Desafio da semana + Roleta (05/12)** — `roleta.js`: vendeu **4 carros na semana** (**segunda a sábado**, pela data do
    pedido tirado = `data_venda`) → gira a roleta 1 vez, **na tela do gerente** (botão 🎰 Roleta no Vendas; escolhe a semana, vendedor que bateu,
    GIRAR com animação). 12 fatias: Pack Heineken, Barril de chopp Heineken, Garrafa térmica, Caixinha de som, Headphone,
    Power bank, PIX R$ 100 na hora e **Kit churrasco em só 1 fatia**. Resultado em `azz_roleta_giros` (1 por vendedor por
    semana; gerente pode desfazer). **Não acumula** (gerente 05/12): zera toda segunda; 8 carros na semana = 1 giro só;
    carros não passam para a semana seguinte. **O direito de girar NÃO vence na virada da semana** (gerente faz a apuração
    depois dos faturamentos): na roleta aparece "⏳ Bateram 4 e ainda não giraram" (até 6 semanas atrás) com Girar; o vendedor vê
    "roleta garantida, aguarde a apuração". **Venda cancelada sai da conta** — se cair abaixo de 4, perde. Tela do vendedor: faixa "Desafio da semana N/4", **"FALTA 1 CARRO" piscando**, "BATEU 4"
    verde e "você ganhou X" depois do giro.
  - **Premiação: troca conta junto com o 0 km faturado** (gerente 05/12: "faturou, conta").
  - **Acessórios vendidos pela Cíntia**: no painel dela, "Acessório vendido" → nº do pedido + itens (clicar ou digitar) +
    valor → soma na planilha do gerente e na do vendedor (hoje vendedor não sabe quanto vendeu).
  - ✅ **📋 Premiação (Net Azzurra) para o gerente (05/12)** — `premiacao-net.js`, botão no topo do Vendas: tabela por
    vendedor do mês escolhido com as **mesmas colunas do Net Azzurra**: 1-EMPLACAMENTO · 2-PRÊMIO OBJETIVO · 4-VU/TROCA ·
    6-E-GVN · TOTAL (**SPF, Meta Loja e Lead não são usados**; prêmio é **só para vendedores**). Tocar no vendedor mostra as
    vendas e permite marcar Seguro/E-GVN. 🖨 Imprimir (A4 deitado).
  - **📤 Enviar premiação + 📥 Planilha do escritório (18/12, gerente)**: o vendedor confere em 💰 Minha premiação e toca **📤 Enviar premiação para o
    Vinicius** (`azz_premiacao_enviar` → tabela `azz_premiacao_envios`, 1 por vendedor/mês, pode reenviar; mostra "✅ Enviada" ou "⚠ mudou depois").
    Na 📋 Premiação do gerente aparece a coluna **Vendedor enviou?** e o botão **📥 Planilha do escritório** (`premiacao-net.js`, SheetJS guardado em
    `lib/xlsx.full.min.js`) que baixa o .xlsx no modelo dele: Planilha de pagamento · Prêmio objetivo · Emplacamento Vendas (pedidos "245440 // 245606")
    · Vu na troca (pedido + placa) · EGVN (pedido + cliente). Sem Meta Loja (gerente 18/12: "pode tirar"). **E-GVN do gerente = nº de E-GVN dos vendedores × R$ 30** (`EGVN_GER`).
    Matrícula e nome completo em `vendas_vendedores.matricula/nome_completo` (Phelype 82637 e Carlos Eduardo 82845 = os do Net Azzurra).
    **Mesmo formato da planilha dele (19/12, gerente: "precisa ser igual a que te mandei")**: o botão usa o **modelo** `lib/modelo-premiacao.xlsx`
    (a PLANILHA_MODELO_PREMIAÇÃO dele convertida, sem os dados, sem a aba Meta Loja; a coluna "meta loja" da Pagamento fica vazia como no original)
    e só preenche as células (`premiacao-xlsx.js` + ExcelJS em `lib/exceljs.min.js`): mesmas abas, bordas, cores, larguras, fórmulas de total e
    impressão em 1 página. Nome e ordem como na planilha dele: `vendas_vendedores.nome_planilha/ordem_planilha` (NEVITON, FABIO FERREIRA, ALINE,
    PHELYPE MONTEIRO, CARLOS EDUARDO). Linhas: Pagamento 4–10 (+ MARCUS VINICIUS na 11), Prêmio objetivo 5–11, Emplacamento 4–9, VU troca 6–11, E-GVN 4–10 (+ gerente na 12).
  - **Premiação Net Azzurra (mês cheio, dia 1 ao último dia)**: por vendedor — nº de vendas, emplacamento, seguro do banco, EGVN (vendedor
    marca se vendeu; opcional) e outros itens → relatório pronto para exportar/imprimir no fim do mês (hoje só chega dia 10).
    **Lançamento manual pelo vendedor: só o seguro do carro e a EGVN** (variam e ficam no banco, sem acesso do robô; a EGVN
    talvez vá para o robô depois). O resto vem automático. EGVN = extensão de garantia (vendedor ganha R$ 150 por venda). Emplacamento: nº do pedido + placa + valor (varia
    conforme o valor cobrado — gerente vai mandar as tabelas de premiação). **Somatório da premiação do mês** visível todo
    dia para o vendedor (incentivo). Depois de validar: robô preenche o Net Azzurra sozinho (mais para frente).
  - **Leads do Syonet**: robô (gerente vai montar) puxa os leads do **bolsão** e os **pendentes/atrasados** de cada vendedor
    → na tela do vendedor aparece o aviso com os números e o botão para abrir o Syonet e tratar o lead.
    Lead cai no **bolsão** com a origem (Montadora, Facebook, Web…); **Montadora é o urgente** (conta para a fábrica). Fica
    horas parado porque os vendedores não deixam a caixa de leads aberta → **faixa vermelha "Lead novo no bolsão" na tela
    deles** (som/notificação). O robô de 2 h é lento para isso: caminho = integração/webhook do Syonet (gerente vai
    perguntar) ou um **vigia** no Chrome do PC da loja que lê o bolsão a cada 1–2 min e manda só a contagem/origem.
    **Como é o Syonet (gerente, 05/12)** — `azzurra.syonet.com` (só leitura, nunca digitar senha nem clicar "Pegar Lead"):
    - **Bolsão** = Vendas → **Central de Leads** → filtro Central: **Aquecimento VN, Leads Montadora, Leads VN**
      (**Prospecção não** — quem pega é o CRM). Lista "Leads Disponíveis": nome, origem e nº do evento.
    - **Base do vendedor** = tela **Eventos** (filtro por usuário): Aguardando / Andamento / Sucesso (vendeu, deu baixa) /
      Insucesso (tentou e descartou). Andamento com agenda vencida = **atrasado** (relógio vermelho no Painel de Eventos).
    - ✅ **Vigia do bolsão (05/12)**: favorito "👁 Vigia AZZ NEX" (instalar pela `vigia.html`) clicado na aba do Syonet em
      Central de Leads → carrega `vigia-syonet.js` (lê a lista do iframe `centralLeads.do`, `[ng-repeat="event in $section.events"]`,
      toca só em "Atualizar Leads" a cada 60 s) → `postMessage` para a janela `vigia.html` (login do gerente) →
      `azz_leads_registrar` → tabela `azz_leads_bolsao` (sumiu_em = alguém pegou) + `azz_leads_vigia` (ping).
      `leads.js` (painel e Vendas fora do painel) lê `azz_leads_bolsao_ver` a cada 30 s → faixa vermelha no topo
      (Montadora piscando, "URGENTE"), som, aviso do computador, botão "Abrir Syonet e pegar". Gerente vê faixa cinza
      se o vigia parar (> 5 min) — só seg–sex 8h–18h30; a tela de Entregas/Preparação desce abaixo da faixa (não cobre o voltar). Nomes no filtro "Todos Usuários" dos Eventos: Aline, Fábio, Neviton, carlos Eduardo,
      phelype (+ um "vinicius Rabello" — confirmar quem é) → falta ligar para os atrasados de cada vendedor.
    - Depois: trabalho de **recuperar os Insucesso** e **acelerar os Andamento** (há milhares de eventos antigos desde 2024).
  - **Painel de resultados do vendedor** (como o do gerente): carros vendidos no mês e nos **últimos 3 meses**,
    acessórios vendidos (valor), emplacamentos, EGVN e premiação acumulada.
- **Tela da Recepção (Giovana)** — pedido do gerente (04/12): ela envia todo dia os **faturados e pedidos** (o sistema já
  tem os dados: gerar o relatório pronto), registra o **fluxo de passantes** e as **ligações**. **Lembrete de passante que
  não fechou**: registra nome, telefone e vendedor que atendeu → **24 h**: vendedor deve ter feito contato; **48 h**:
  ligação perguntando se dá para fazer algo para fechar e o que achou da negociação. **Quem faz o contato é o vendedor**
  (tem o termômetro da venda) — a Giovana só registra.
- **Oportunidades (vitrine opcional, sem cobrança)** — ideia do gerente (04/12): clientes que já passam pela loja viram
  chances de venda. Ex.: **agendados de revisão** do dia seguinte (chega todo dia por e-mail numa planilha) → aparecem numa
  lista "Oportunidades" na tela dos vendedores, cada um **pega se quiser** e manda mensagem pronta (avaliação do carro
  para troca + bônus/preços do mês); passantes que não fecharam também. Gerente vê quem pegou e quem não pega (para
  conversar com quem está abaixo do número). Cuidado LGPD: mensagem de oferta só para quem é cliente/autorizou contato.
- Revisar painéis do Allan e do Alex.
- Link de avaliação do Google na mensagem de agradecimento.
- Após ~1 semana de teste: base dos vendedores (tabela de preços atualizada, comparativos com concorrentes,
  argumentos de ADAS e acessórios).
- Fluxo do seminovo da troca (rastreador, laudo, NF de transferência, saída para galpão/Campo Grande).
- Ideias anotadas (gerente): **QR Code do cartão "Bem-vindo"** → página "Seu Renault" com vídeos do modelo,
  como agendar revisão, contatos; **caixa "Momento Especial"** da chave (planificada, abre em cruz/quadro,
  agradecimento do Grupo Azzurra) — briefing para gráfica feito em 03/12.
