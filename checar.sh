#!/bin/sh
# AZZ NEX · conferência antes de publicar (evita que coisas já corrigidas voltem).
# Uso: ./checar.sh   → tudo "ok" = pode publicar. No banco: select * from azz_conferir_sistema();  (todas ok = true)
falha=0
tem(){ if grep -q -- "$2" "$1"; then echo "ok    $3"; else echo "FALHA $3  ($1 sem: $2)"; falha=1; fi; }
tem painel.html 'receber-rapido.js'  'Receber 0 km rápido (botões)'
tem painel.html 'pedir-rapido.js'    'Pedidos ao galpão rápido (botões)'
tem painel.html 'leads.js'           'Faixa de leads do Syonet'
tem painel.html 'troca.js'           'Carro da troca (recebimento rápido + rastreador)'
tem painel.html 'localizar.js'       'Onde está? + botão 👥 Equipe e senhas'
tem painel.html 'equipe.js'          'Equipe e senhas'
tem vendas.html 'meu-vendas.js'      'Tela do vendedor'
tem vendas.html 'roleta.js'          'Desafio da semana / Roleta'
tem vendas.html 'premios.js'         'Prêmios da diretoria'
tem vendas.html 'premiacao-net.js'   'Premiação Net Azzurra'
tem vendas.html 'filtro-vendedor.js' 'Filtro por vendedor na planilha'
tem vendas.html 'Parabéns! Passou'   'Meta "N faturados · Meta X · passou Y"'
tem vendas.html 'class="bonuscol"'   'Bônus escondido do vendedor'
tem vendas.html 'Site da loja'       'Botão Site da loja na barra'
tem receber-rapido.js "seminovo_troca\"],#tabs button\[onclick\*=\"'allan'\"\]" 'Menus Seminovo troca e Allan D-1 escondidos'
tem localizar.js 'alvo===topo'       'Busca "Onde está?" com a barra nova'
tem vigia-syonet.js 'syonet'         'Vigia só liga na aba do Syonet'
tem meu-vendas.js 'data-dsfok'       'Botão OK no "bateu 4 carros"'
tem meu-vendas.js 'Nº na planilha da loja' 'Numeração 1, 2, 3 do vendedor'
tem vendas-integrada.js 'azzVendasBtnCss' 'Botão Vendas grande no início do gerente'
tem painel.html 'a-receber.js' 'A receber separado: galpão e troca com dias'
tem entregas.js 'azzZapFotoPC' 'PC: foto copiada para colar no WhatsApp'
tem vendas.html 'data-acao="nfrefat"' 'REFAT: incluir NF à mão + HOMES'
tem vendas.html 'data-acao="sit"' 'Selo VNF vira REFAT no toque (gerente)'
tem entregas.js 'azz_ent_carros_agendaveis' 'Agendar: só carros vendidos'
tem cadastros-gerente.js 'azzToastOk' 'Editar carro: aviso de sucesso e fecha a janela'
tem meu-vendas.js 'diasUteis' 'HOMES 48 h só conta dias úteis'
tem painel.html 'pendencias.js' 'Quadro Minhas pendências do gerente'
tem roleta.js 'INICIO_DESAFIO' 'Roleta só conta a partir de 30/11'
tem entregas.js 'faixa de leads/vigia não pode cobrir' 'Faixa do vigia não cobre o voltar da Preparação/Entregas'
tem painel-compacto.js 'pendingGalpao' 'Contagem A receber só do galpão'
for f in *.js; do node --check "$f" >/dev/null 2>&1 || { echo "FALHA sintaxe $f"; falha=1; }; done
[ $falha = 0 ] && echo "TUDO OK" || { echo "ATENÇÃO: corrigir antes de publicar"; exit 1; }
