/* AZZ NEX · Vendas no modo VENDEDOR (05/12/2026)
   Mesma tela do gerente (planilha, painel com barras por mês e ano anterior, ranking, modelos, acessórios),
   mas a planilha e os números são SÓ do vendedor logado. O ranking continua com a loja toda.
   No topo: botões de acompanhamento (troca, entregas, na loja, vindo do galpão) — tocar abre a lista completa. */
'use strict';
(()=>{
 const MEU=()=>papel()==='vendedor';
 const sa=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().trim();
 let NOMES=new Set(),LOJA=null,ACOMP=null,aberto='',premAberto=false,oporAberto=false,FAIXAS=null;
 const EMPLAC={2000:350,1700:250,1400:75};
 const pl=(n,um,muitos)=>`<b>${n}</b> ${(+n)===1?um:muitos}`;   // "1 faturado" / "2 faturados" (gerente 10/12)
 const brl=n=>'R$ '+(+n||0).toLocaleString('pt-BR',{maximumFractionDigits:0});
 async function faixas(){if(!FAIXAS){try{FAIXAS=(await api('vendas_premiacao_faixas?select=carros,seguros,premio&order=premio.asc'))||[];}catch{FAIXAS=[];}}return FAIXAS;}
 const mesNota=v=>v.nf_emissao?String(v.nf_emissao).slice(0,7):(v.situacao==='REFAT'?v.competencia:null);
 function premiacao(mes){
  const fat=VENDAS.filter(v=>['FAT','REFAT'].includes(v.situacao)&&mesNota(v)===mes);
  const pend=VENDAS.filter(v=>v.situacao==='VNF'&&v.competencia>=mes);
  const carros=fat.length,seguros=fat.filter(v=>v.seguro_em).length;
  const fx=(FAIXAS||[]).filter(f=>carros>=f.carros&&seguros>=f.seguros).sort((a,b)=>b.premio-a.premio)[0];
  const prox=(FAIXAS||[]).filter(f=>+f.premio>(fx?+fx.premio:0)).sort((a,b)=>a.premio-b.premio)[0];
  const egvn=fat.filter(v=>v.egvn_em).length,troca=fat.filter(v=>(window.temTroca?temTroca(v):trocaOk(v.vu_troca))).length;
  const emp=fat.reduce((t,v)=>t+(EMPLAC[Math.round(+v.valor_emplacamento||0)]||0),0);
  const total=(fx?+fx.premio:0)+egvn*150+troca*200+emp;
  return {fat,pend,carros,seguros,fx,prox,egvn,troca,emp,total};
 }
 let GIRO=undefined,GIRO_SEM='',PEND_ROL=[];
 function desafio(){const r0=desafio0();return (window.__pendTxt||'')+r0;}
 function desafio0(){
  const R=window.AzzRoleta;if(!R)return '';
  /* 18/12 (gerente: "em todas as telas está dizendo que ganhou"): conta SÓ as vendas do próprio vendedor — a conta e a roleta garantida
     chegaram a ser feitas com a lista da loja toda (antes de filtrar), e aí todo mundo aparecia como se tivesse batido 4. */
  if(!NOMES.size)return '';
  const MINHAS=VENDAS.filter(ehMeu);
  const sem=R.semana(0),n=MINHAS.filter(v=>R.daSemana(v,sem)).length,falta=Math.max(0,R.META-n);
  const chaveCalc=sem.ini+'|'+MINHAS.length;
  if(GIRO_SEM!==chaveCalc){GIRO_SEM=chaveCalc;GIRO=undefined;const eu=[...NOMES][0]||'';
   const vend=(VENDEDORES||[]).find(x=>NOMES.has(sa(x.nome)))?.nome||eu;
   R.giro(sem.ini,vend).then(g=>{GIRO=g;desenharAcomp();});
   PEND_ROL=[];R.pendentes&&R.pendentes(MINHAS,vend).then(p=>{PEND_ROL=p;desenharAcomp();});}
  const pendTxt=(PEND_ROL||[]).length?`<div class="dsf verde">🎰 Você bateu ${R.META} carros na semana ${PEND_ROL.map(x=>x.rot).join(' e ')} — <b>roleta garantida</b>, aguarde a apuração do Vinicius! (se alguma venda cair, perde)</div>`:'';
  window.__pendTxt=pendTxt;
  const icones='🍺 🛢️ 🧊 🔊 🎧 🔋 💸 🥩';
  const chave='azz-desafio-ok-'+sem.ini+'-'+(GIRO?'girou':'bateu');let visto=false;try{visto=localStorage.getItem(chave)==='1';}catch{}
  const okBt=`<button class="dsfOk" data-dsfok="${chave}">OK, obrigado!</button>`;
  if(GIRO)return visto?'':`<div class="dsf ganhou">🎁 Parabéns! Você girou a roleta desta semana e ganhou: <b>${esc(GIRO.premio)}</b>! ${okBt}</div>`;
  if(falta===0)return visto?`<div class="dsf mini">🎉 Meta da semana batida (${n}/${R.META}) — roleta liberada!</div>`:`<div class="dsf pisca verde">🎉 <b>PARABÉNS, VOCÊ GANHOU!</b> Bateu a meta de ${R.META} carros na semana e pode <b>girar a roleta</b> — chama o Vinicius! ${okBt}</div>`;
  if(falta===1)return `<div class="dsf pisca">🔥 <b>FALTA 1 CARRO</b> pra você girar a roleta! Você já tem ${n}/${R.META} nesta semana (${sem.rot}). <span>${icones}</span></div>`;
  return `<div class="dsf">🎰 <b>Desafio da semana:</b> ${n}/${R.META} carros (${sem.rot}) — falta${falta>1?'m':''} <b>${falta}</b> pra girar a roleta! <span>${icones}</span></div>`;
 }
 function painelPremiacao(){
  if(!FAIXAS){faixas().then(()=>desenharAcomp());return '<div class="vhPainel"><p class="sub">Carregando…</p></div>';}
  const p=premiacao(month);
  const falta=p.prox?[Math.max(0,p.prox.carros-p.carros)?`${p.prox.carros-p.carros} carro${p.prox.carros-p.carros>1?'s':''}`:'',Math.max(0,p.prox.seguros-p.seguros)?`${p.prox.seguros-p.seguros} seguro${p.prox.seguros-p.seguros>1?'s':''}`:''].filter(Boolean).join(' e '):'';
  const linha=(v,fat)=>`<tr><td><b>${esc(tit(v.cliente))}</b><br><small>${esc(tit(v.modelo))} · pedido ${esc(v.pedido||'')}${fat?(v.nf_emissao?' · NF '+esc(String(v.nf_emissao).slice(8,10)+'/'+String(v.nf_emissao).slice(5,7)):' · REFAT'):' · aguardando faturar'}</small></td>
   <td><button class="pmBt ${v.seguro_em?'on':''}" data-pm="seguro" data-id="${v.id}">${v.seguro_em?'✅':'☐'} Seguro</button></td>
   <td><button class="pmBt ${v.egvn_em?'on':''}" data-pm="egvn" data-id="${v.id}">${v.egvn_em?'✅':'☐'} EGVN</button></td>
   <td class="num">${(window.temTroca?temTroca(v):trocaOk(v.vu_troca))?'🔁 '+brl(200):''}</td><td class="num">${EMPLAC[Math.round(+v.valor_emplacamento||0)]?'🪪 '+brl(EMPLAC[Math.round(+v.valor_emplacamento||0)]):''}</td></tr>`;
  return `<div class="vhPainel pmPainel"><h3>💰 Minha premiação · ${esc(labelMonth(month))} <small>(conta a venda faturada no mês, pela data da nota)</small></h3>
   <div class="pmResumo"><div><b>${p.carros}</b><small>carros faturados</small></div><div><b>${p.seguros}</b><small>seguros</small></div><div><b>${p.fx?brl(p.fx.premio):'—'}</b><small>prêmio objetivo</small></div><div><b>${brl(p.egvn*150)}</b><small>E-GVN (${p.egvn})</small></div><div><b>${brl(p.troca*200)}</b><small>troca (${p.troca})</small></div><div><b>${brl(p.emp)}</b><small>emplacamento</small></div><div class="pmTotal"><b>${brl(p.total)}</b><small>total do mês</small></div></div>
   ${p.prox?`<p class="pmProx">🎯 Próxima faixa: <b>${p.prox.carros} carros + ${p.prox.seguros} seguro${p.prox.seguros>1?'s':''} = ${brl(p.prox.premio)}</b>${falta?` — falta${falta.includes(' e ')||/s$/.test(falta)?'m':''} ${falta}`:''}</p>`:p.fx?'<p class="pmProx">🏆 Você está na faixa máxima!</p>':''}
   <p class="sub" style="margin:4px 0 8px">Marque <b>Seguro</b> quando o corretor avisar que vendeu e <b>EGVN</b> quando vender a extensão de garantia. Faixas: ${(FAIXAS||[]).map(f=>`${f.carros}+${f.seguros} = ${brl(f.premio)}`).join(' · ')}</p>
   ${envioPremHtml(p)}
   <table class="pmTab"><tbody>${p.fat.map(v=>linha(v,true)).join('')||'<tr><td colspan="5" class="sub">Nenhuma venda faturada neste mês ainda.</td></tr>'}
   ${p.pend.length?`<tr><td colspan="5" class="pmSep">Ainda não faturadas (contam quando faturar) — já pode marcar o seguro:</td></tr>`+p.pend.map(v=>linha(v,false)).join(''):''}</tbody></table></div>`;
 }
 /* 19/12 (gerente): frase do dia (uma por dia, igual para todos) + recado da meta da loja + recado pelo ranking
    (1º: parabéns e foco; último: cobrança; meio: distância do 1º). Sem assinatura. Só na tela do vendedor, só no mês atual. */
 const FRASES=["Cada cliente que entra é uma chance. Trate como se fosse o único do dia.","Meta não se bate no último dia. Se bate um carro por vez.",
  "Quem faz o follow-up hoje fecha a venda amanhã.","O cliente compra de quem ele confia. Construa confiança em cada contato.",
  "Ligação que você não faz é venda que vai para o concorrente.","Não espere o cliente voltar: vá atrás dele.",
  "Test-drive bem feito vende mais que qualquer desconto.","Pergunte mais, fale menos e descubra o que o cliente realmente quer.",
  "Todo 'não' de hoje te deixa mais perto do próximo 'sim'.","Disciplina na rotina é o que separa quem bate meta de quem torce para bater.",
  "O lead do bolsão de agora é a venda do fim do mês.","Organize seus clientes em andamento: cada um é uma venda esperando um empurrão.",
  "Entusiasmo vende. Mostre que você acredita no carro.","Um bom atendimento vira indicação. Indicação vira venda.",
  "Quem tem a agenda cheia não tem tempo para desculpa.","Conheça o produto como ninguém e o cliente vai sentir a segurança.",
  "Fechar é consequência de um bom atendimento do começo ao fim.","Retorno rápido ganha cliente. Atraso perde.",
  "Seu resultado do mês é a soma das pequenas atitudes de cada dia.","Venda boa é aquela em que o cliente sai feliz e volta para comprar de novo.",
  "Não deixe para amanhã o contato que pode fechar hoje.","Persistência educada fecha negócio.",
  "O carro na troca é a porta de entrada: avalie bem e apresente a proposta com segurança.","Ofereça acessórios e garantia: é cuidado com o cliente e resultado para você.",
  "Quem anota tudo esquece menos e vende mais.","Hoje é dia de bater recorde pessoal.",
  "O mês só acaba no último dia. Até lá, tudo pode mudar.","Cliente bem atendido no pós-venda é cliente para a vida toda.",
  "Ritmo vence talento quando o talento não tem ritmo.","Comece o dia pelos clientes mais quentes.",
  "Um sorriso e uma boa pergunta abrem mais portas que um desconto.","Faça hoje o que o seu eu do fim do mês vai agradecer.",
  "Cada ligação é um treino. Cada treino te deixa melhor.","Mostre valor antes de falar de preço.",
  "Quem acompanha o cliente até a entrega ganha a próxima venda.","Foco no que depende de você: atendimento, contato e fechamento.",
  "A diferença entre o 1º e o último muitas vezes é uma ligação a mais por dia.","Equipe forte é quando todo mundo puxa o resultado junto.",
  "Não conte os dias: faça os dias contarem.","Grandes meses começam com bons dias."];
 let PROJ_V={mes:'',p:undefined};
 function motivacao(dm,nome){
  const hoje=new Date(),ini=new Date(hoje.getFullYear(),0,0),dia=Math.floor((hoje-ini)/86400000);
  const frase=FRASES[(dia+hoje.getFullYear())%FRASES.length];
  if(PROJ_V.mes!==month){PROJ_V={mes:month,p:undefined};api('rpc/azz_projecao_mes',{method:'POST',body:{p_mes:month}}).then(r=>{PROJ_V.p=r||null;desenharAcomp();}).catch(()=>{PROJ_V.p=null;});}
  const P=PROJ_V.p,mesN=String(labelMonth(month)).split(' ')[0].toLowerCase();
  let loja='';
  if(P&&P.meta){const mt=+P.meta,f=+P.faturados,pf=+P.proj_faturados;
   if(f>=mt)loja=`🏆 <b>Meta da loja batida!</b> ${f} de ${mt} faturados. Agora é buscar recorde!`;
   else if(pf>=mt)loja=`🔥 <b>A loja está no ritmo da meta</b> (~${pf} de ${mt}). Faltam ${mt-f} faturados. Bora fechar ${mesN} com folga!`;
   else loja=`⚡ <b>Faltam ${mt-f} faturados para a meta da loja</b> em ${P.dias_fat_restantes} dias úteis (${String(P.precisa_fat_dia).replace('.',',')} por dia). Cada venda sua conta!`;}
  let eu='';
  try{const rk=mergedRanking(dm).filter(r=>r.nome);if(rk.length>1){
   const meu=rk.find(r=>NOMES.has(sa(r.nome))||NOMES.has(sa(r.nome).split(/\s+/)[0]));const n=meu?+meu.vendas:0;
   const vs=rk.map(r=>+r.vendas),mx=Math.max(...vs),mn=Math.min(...vs,meu?n:0);
   const seg=vs.filter(v=>v<mx).sort((a,b)=>b-a)[0];const pos=1+vs.filter(v=>v>n).length;
   const rest=P?+P.dias_venda_restantes:null,dRest=rest!=null?` Faltam ${rest} dias de venda.`:'';
   if(n===mx&&mx>0){const lideres=vs.filter(v=>v===mx).length;
    eu=lideres>1?`<div class="mtEu lider">🥇 <b>${esc(nome)}, você divide a liderança de ${mesN}</b> com ${n} vendas. Uma venda a mais e o 1º lugar é só seu. Foco!</div>`
     :`<div class="mtEu lider">🥇 <b>Parabéns, ${esc(nome)}! Você lidera ${mesN}</b> com ${n} vendas. Não tire o pé: o 2º está a ${mx-(seg??0)} carro${mx-(seg??0)>1?'s':''}.</div>`;}
   else if(n===mn&&n<mx)eu=`<div class="mtEu ultimo">⚠ <b>${esc(nome)}, você está em último no ranking de ${mesN}</b> com ${n} venda${n===1?'':'s'}. O 1º tem ${mx}.${dRest} Hora de acelerar: retome os clientes em andamento, ligue para os leads e busque um fechamento por dia.</div>`;
   else eu=`<div class="mtEu meio">💪 <b>Você está em ${pos}º com ${n} venda${n===1?'':'s'}</b>, a ${mx-n} do 1º lugar.${dRest} Dá para buscar!</div>`;}}catch{}
  return `<div class="mtBox"><div class="mtFrase">💬 ${esc(frase)}</div>${loja?`<div class="mtLoja">${loja}</div>`:''}${eu}</div>`;
 }
 /* 18/12 (gerente): o vendedor confere e toca em 📤 Enviar premiação → chega na 📋 Premiação do gerente (planilha do escritório) */
 let ENV_PREM={mes:'',e:undefined};
 const meuNomeVend=()=>(VENDEDORES||[]).find(x=>NOMES.has(sa(x.nome)))?.nome||'';
 function envioPremHtml(p){
  if(ENV_PREM.mes!==month){ENV_PREM={mes:month,e:undefined};api('rpc/azz_premiacao_envios_ver',{method:'POST',body:{p_competencia:month}}).then(l=>{ENV_PREM.e=(l||[])[0]||null;desenharAcomp();}).catch(()=>{ENV_PREM.e=null;});}
  const e=ENV_PREM.e;if(e===undefined)return '';
  const q=t=>new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  const mud=e&&(+e.dados.total!==p.total||+e.dados.carros!==p.carros);
  const st=!e?'<span class="pmEnvSt">Ainda não enviada.</span>':mud?`<span class="pmEnvSt mud">⚠ Você enviou em ${q(e.enviado_em)} (${brl(e.dados.total)}), mas mudou depois — envie de novo.</span>`:`<span class="pmEnvSt ok">✅ Enviada ao Vinicius em ${q(e.enviado_em)} (${brl(e.dados.total)})</span>`;
  return `<div class="pmEnv"><button class="pmEnvBt" data-prem-enviar ${p.carros?'':'disabled'}>📤 ${e&&!mud?'Enviar de novo':'Enviar premiação'} para o Vinicius</button>${st}<small>Confira as vendas, o Seguro e o E-GVN antes de enviar.</small></div>`;
 }
 async function enviarPrem(){
  const vend=meuNomeVend();if(!vend)return aviso('Não achei o seu nome de vendedor.',true);
  const p=premiacao(month);
  if(!confirm(`Enviar sua premiação de ${labelMonth(month)} para o Vinicius?\n\n${p.carros} carros · ${p.seguros} seguros · total ${brl(p.total)}`))return;
  let det={};try{await window.AzzPremiacao.faixas();det=window.AzzPremiacao.detalhe(p.fat);}catch{}
  const dados={carros:p.carros,seguros:p.seguros,obj:p.fx?+p.fx.premio:0,emp:p.emp,troca:p.troca*200,egvn:p.egvn*150,total:p.total,empL:det.empL||[],trL:det.trL||[],egL:det.egL||[]};
  try{const r=await api('rpc/azz_premiacao_enviar',{method:'POST',body:{p_competencia:month,p_vendedor:vend,p_dados:dados}});ENV_PREM={mes:month,e:{vendedor:vend,dados,enviado_em:r.enviado_em}};aviso('📤 Premiação enviada para o Vinicius!');}
  catch(err){aviso('Não enviou: '+err.message,true);}
  desenharAcomp();
 }
 function meusNomes(){
  const eu=sa(PERFIL?.nome).split(/\s+/)[0];if(!eu)return new Set();
  const v=VENDEDORES.find(x=>sa(x.nome)===eu||(x.apelidos||[]).some(a=>sa(a)===eu));
  return new Set(v?[sa(v.nome),...(v.apelidos||[]).map(sa)]:[eu]);
 }
 const ehMeu=v=>NOMES.has(sa(v.vendedor))||NOMES.has(sa(v.vendedor).split(/\s+/)[0]);

 /* ---------- dados: planilha e números só meus; ranking da loja ---------- */
 const loadOrig=loadAll;
 loadAll=async function(){
  await loadOrig.apply(this,arguments);
  if(!MEU())return;
  NOMES=meusNomes();
  LOJA=DATA;                                   // loja toda (ranking e meta)
  VENDAS=VENDAS.filter(ehMeu);
  buildData();
  for(const k of Object.keys(DATA.meses)){const l=LOJA.meses[k];if(!l)continue;DATA.meses[k].ranking=l.ranking;DATA.meses[k].lojaVendidos=l.vendidos;DATA.meses[k].lojaFaturados=l.faturados;DATA.meses[k].lojaRefat=l.refat;}
  // meses sem venda minha continuam aparecendo no seletor
  for(const k of Object.keys(LOJA.meses))if(LOJA.meses[k].vendidos&&DATA.meses[k]&&!DATA.meses[k].vendidos)DATA.meses[k].vendidos=0;
  carregarAcomp();
 };
 const rankOrig=renderRanking;
 renderRanking=function(m){
  rankOrig.apply(this,arguments);
  if(!MEU())return;
  $('rankSub').textContent=`${m.lojaVendidos||0} vendas da loja no mês · você em destaque`;
  $('rankList').querySelectorAll('.rank-row').forEach(r=>{const n=r.querySelector('.rank-name');if(n&&NOMES.has(sa(n.textContent))){r.style.background='#fff7d6';r.style.borderRadius='10px';n.innerHTML+=' <b style="color:#b45309">· você</b>';}});
 };
 const goalOrig=renderGoal;
 renderGoal=function(m){
  if(!MEU())return goalOrig.apply(this,arguments);
  goalOrig.call(this,{...m,faturados:m.lojaFaturados||0,vendidos:m.lojaVendidos||0,refat:m.lojaRefat||0});
  const c=$('goalCard');c.querySelector('#goalForm')?.remove();
  const lab=c.querySelector('.label');if(lab)lab.textContent='Meta da loja';
  c.insertAdjacentHTML('beforeend',`<div style="margin-top:10px;font-size:14px;color:#fff">Você: ${pl(m.faturados,'faturado','faturados')} · ${pl(m.vendidos,'vendido','vendidos')}</div>`);
 };
 const painelOrig=renderPainel;
 renderPainel=function(){painelOrig.apply(this,arguments);if(MEU()){$('painelTitle').textContent='Meu painel · '+labelMonth(month);$('painelSub').textContent='Seus números (barras por mês, com o ano passado embaixo). Ranking e meta são da loja.';const pc=$('cPace')?.closest('.card');if(pc)pc.hidden=true;const sb=$('cMonthly')?.parentElement?.querySelector('.sub');if(sb)sb.innerHTML='Suas vendas por mês. Número de cima = este ano; número cinza embaixo = mesmo mês do ano passado. Toque na barra para ver o mês.';}};
 const planOrig=renderPlanilha;
 renderPlanilha=function(){
  planOrig.apply(this,arguments);
  if(!MEU())return;
  document.documentElement.classList.add('azzVend');   // Bônus é interno do gerente: some para o vendedor
  $('planTitle').textContent='Minhas vendas · '+labelMonth(month);
  $('planBody').querySelectorAll('tr.vaga').forEach(t=>t.remove());
  {const ths=[...document.querySelectorAll('table.plan thead th')],iv=ths.findIndex(t=>t.classList.contains('c-v'));   // coluna Vendedor: é sempre ele (gerente 10/12)
   if(iv>=0){ths[iv].hidden=true;$('planBody').querySelectorAll('tr[data-id]').forEach(tr=>{const td=tr.children[iv];if(td)td.hidden=true;});}}
  {let i=0;$('planBody').querySelectorAll('tr[data-id]').forEach(tr=>{const td=tr.querySelector('td.num');if(td){i++;td.title='Nº na planilha da loja: '+td.textContent.trim();td.textContent=i;}});}   // 1, 2, 3… só dele
  if(!$('planBody').children.length)$('planBody').innerHTML='<tr><td colspan="17" class="vazio">Nenhuma venda sua neste mês ainda. Bora vender! 🚀</td></tr>';
 };
 document.addEventListener('click',ev=>{const t=ev.target.closest('nav.tabs button');if(!t||!MEU())return;if(premAberto||oporAberto){premAberto=false;oporAberto=false;desenharAcomp();}});
 const roboOrig=renderRobo;
 renderRobo=function(){if(MEU()){$('robo').hidden=true;return;}return roboOrig.apply(this,arguments);};
 const allOrig=renderAll;
 renderAll=function(){
  if(MEU()){for(const v of ['parcial','caxias','fds'])document.querySelector(`nav.tabs button[data-view="${v}"]`)?.setAttribute('hidden','');
   const p=document.querySelector('nav.tabs button[data-view="painel"]');if(p)p.textContent='Meu painel';
   const pl=document.querySelector('nav.tabs button[data-view="planilha"]');if(pl)pl.textContent='Minhas vendas';
   try{$('busca').placeholder='Pedido, cliente, chassi…';}catch{}}
  const r=allOrig.apply(this,arguments);if(MEU())desenharAcomp();return r;
 };

 /* ---------- acompanhamento: botões que abrem a informação completa ---------- */
 const DS=['dom','seg','ter','qua','qui','sex','sáb'];
 const dia=iso=>{if(!iso)return'';const [a,m,d]=iso.split('-').map(Number);return DS[new Date(Date.UTC(a,m-1,d)).getUTCDay()]+' '+String(d).padStart(2,'0')+'/'+String(m).padStart(2,'0');};
 const tit=s=>String(s||'').toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());
 async function carregarAcomp(){
  try{
   const [p,vus,ld,mal,tab,,pas]=await Promise.all([api('rpc/azz_vendedor_painel',{method:'POST',body:{}}),api('azz_teste_v2_vus?select=placa,modelo,cliente,pedido,vendedor,status&status=eq.Pedido&pedido=not.is.null&excluido_em=is.null'),api('rpc/azz_leads_bolsao_ver',{method:'POST',body:{}}).catch(()=>null),
    api('azz_teste_v2_vus?select=id,placa,modelo,cliente,vendedor,recebido_em&status=eq.Recebido&checklist->>malote=eq.pendente&excluido_em=is.null&order=recebido_em.asc').catch(()=>[]),
    api('vendas_tabela_precos?select=id,enviado_em&order=id.desc&limit=1').catch(()=>[]),faixas(),api('rpc/azz_pastinha_lista',{method:'POST',body:{}}).catch(()=>[])]);
   ACOMP={carros:p?.carros||[],trocas:(vus||[]).filter(ehMeu),leads:ld?.leads||[],malote:(mal||[]).filter(ehMeu),tabela:(tab||[])[0]||null,pastinha:(pas||[]).filter(x=>x.entregue_em&&!x.confirmada_em)};
  }catch(e){ACOMP={erro:e.message,carros:[],trocas:[]};}
  desenharAcomp();
 }
 const diasDesde=d=>d?Math.floor((Date.now()-new Date(String(d).length===10?d+'T12:00:00':d))/864e5):0;
 // dias úteis (seg–sex) desde a data: sábado e domingo não contam para as 48 h do HOMES (gerente 07/12)
 function diasUteis(d){if(!d)return 0;const ini=new Date(String(d).slice(0,10)+'T12:00:00'),h=new Date();h.setHours(12,0,0,0);let n=0;for(const x=new Date(ini);x<h;){x.setDate(x.getDate()+1);if(x<=h&&x.getDay()>0&&x.getDay()<6)n++;}return n;}
 function semHomes(){
  return VENDAS.filter(v=>!v.cancelada_em&&(v.situacao==='VNF'||v.situacao==='REFAT')&&!v.holmes_em&&!v.holmes_ok_em&&String(v.competencia||'')>='2026-12')
   .map(v=>({...v,_dias:diasDesde(v.data_venda||v.criado_em),_uteis:diasUteis(v.data_venda||v.criado_em)})).sort((a,b)=>b._dias-a._dias);
 }
 function grupos(){
  const c=(ACOMP?.carros||[]).filter(x=>!x.saida&&!(x.entrega&&x.entrega.entregue));
  return [
   ['troca','🔁','Carro da troca',ACOMP?.trocas||[],'#b45309'],
   ['agenda','📅','Entregas agendadas',c.filter(x=>x.entrega).sort((a,b)=>(a.entrega.dia+a.entrega.hora).localeCompare(b.entrega.dia+b.entrega.hora)),'#7c3aed'],
   ['loja','🚗','Na loja · agendar',c.filter(x=>x.na_loja&&!x.entrega),'#16a34a'],
   ['vindo','🚚','Vindo do galpão',c.filter(x=>!x.na_loja),'#0e7490'],
   ['homes','📂','Abrir processo no HOMES',semHomes(),'#b91c1c'],
   ['malote','📦','Malote da troca → Tailane',ACOMP?.malote||[],'#b45309'],
   ['pastinha','📁','Pastinha do 0 km · confirmar',ACOMP?.pastinha||[],'#0e7490'],   // 21/12: Tailane entrega manual, nota e chave reserva → vendedor confirma
   ['vnf','⏳','Aguardando faturar',c.filter(x=>!['FAT','REFAT'].includes(String(x.situacao).toUpperCase())),'#92400e']
  ];
 }
 function etapas(e){const p=[['1',true],['2',!e.tem_acess||e.acess],['3',e.prep],['4',e.entregue]];return p.map(([n,ok])=>`<span style="display:inline-block;color:#fff;border-radius:999px;padding:1px 7px;font-size:11px;font-weight:800;background:${ok?'#16a34a':'#e2aa34'}">${n}</span>`).join(' ')+` <small style="color:#5b6b82">${e.etapa==='pronto'?'Liberado':!e.prep?'Aguardando preparação':e.tem_acess&&!e.acess?'Falta acessório':'Em andamento'}</small>`;}
 function item(k,x){
  if(k==='homes'){const atr=x._uteis>=2;return `<div class="acItem"><div><b>${esc(tit(x.cliente))}</b> · ${esc(tit(x.modelo))}<br><small style="color:#5b6b82">Pedido ${esc(x.pedido||'')} · tirado ${x._dias===0?'hoje':x._dias===1?'ontem':'há '+x._dias+' dias'}</small></div>${atr?'<span class="hmAtr">🚨 +48 h · abra o processo HOJE</span>':'<span class="hmOk">⏳ dentro das 48 h</span>'}</div>`;}
  if(k==='malote')return `<div class="acItem"><div><b>${esc(x.placa)}</b> · ${esc(tit(x.modelo||''))} · ${esc(tit(x.cliente||''))}<br><small style="color:#5b6b82">Recebido ${x.recebido_em?esc(dia(String(x.recebido_em).slice(0,10))):''} · junte <b>manual, chave reserva e laudo</b> e entregue à Tailane</small></div><button class="btn primary" data-malote="${esc(x.id)}">✅ Entreguei à Tailane</button></div>`;
  if(k==='pastinha'){const ck=(ok,t)=>`<span style="font-weight:800;color:${ok?'#15803d':'#b91c1c'}">${ok?'✅':'❌'} ${t}</span>`;const ent=x.entregue_em?new Date(x.entregue_em):null;
   return `<div class="acItem"><div><b>${esc(tit(x.cliente||''))}</b> · ${esc(tit(x.modelo||''))} · ${esc(x.chassi||'')}<br>${ck(x.manual,'Manual')} · ${ck(x.nota,'Nota')} · ${ck(x.chave,'Chave reserva')}${x.obs?`<br><small>Obs: ${esc(x.obs)}</small>`:''}<br><small style="color:#5b6b82">📁 A pastinha chegou · pegue com a Tailane · aviso de ${ent?ent.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})+' às '+ent.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):''}</small></div><div style="display:flex;gap:6px;flex-wrap:wrap">${x.foto?`<button class="btn" data-pastinha-foto="${esc(x.foto)}">📷 Ver foto</button>`:''}<button class="btn primary" data-pastinha="${esc(x.id)}">✅ Peguei a pastinha</button></div></div>`;}
  if(k==='troca')return `<div class="acItem"><div><b>${esc(x.placa)}</b> · ${esc(x.cliente||'')} · pedido ${esc(x.pedido||'')}</div><button class="btn primary" data-troca="${esc(x.placa)}">Receber e conferir</button></div>`;
  const e=x.entrega;
  const vt=VENDAS.find(v=>v.pedido&&String(v.pedido)===String(x.pedido));   // 🚦 em trânsito no Dealernet (gerente 10/12)
  const tr=vt&&vt.transito_em&&!x.na_loja?` <span class="trTag" title="${vt.transito_info?esc(vt.transito_info):''}">🚦 Em trânsito desde ${esc(dia(String(vt.transito_em).slice(0,10)))}</span>`:'';
  const reag=k==='agenda'&&e&&!e.entregue&&x.chassi?`<button class="btn" data-reagendar="${esc(x.chassi)}" title="Cliente desmarcou? Escolha nova data e horário livre">🕐 Reagendar</button>`:'';
  const ag=k==='loja'&&x.veiculo_id?`<button class="btn primary" data-agendar="${esc(x.veiculo_id)}" data-ch="${esc(x.chassi||'')}" data-mod="${esc(x.modelo||'')}">📅 Agendar entrega</button>`:'';
  return `<div class="acItem"><div><b>${esc(tit(x.cliente))}</b> · ${esc(tit(x.modelo))}${x.chassi?' · '+esc(x.chassi):''}${tr}<br><small style="color:#5b6b82">Pedido ${esc(x.pedido||'')} · ${esc(x.situacao||'')}${x.nf_numero?' · NF '+esc(x.nf_numero):''}${!x.nf_numero?(x.holmes_ok?' · ✅ HOMES aprovado':x.holmes?' · HOMES enviado':''):''}</small>${e?`<div style="margin-top:4px">📅 <b>${esc(dia(e.dia))} · ${esc(e.hora||'')}</b> ${etapas(e)}</div>`:''}</div>${x.nf_storage?`<a class="nota" href="#" data-nf="${esc(x.nf_storage)}" data-nfnome="NF ${esc(x.nf_numero||'')} - ${esc(x.cliente||'')}" title="Abrir a nota">📄</a>`:''}${ag}${reag}</div>`;
 }
 /* ---------- premiação sempre à mostra + avisos (gerente 10/12) ---------- */
 function premChip(){if(!FAIXAS)return '';const p=premiacao(month);return `<button class="vhPrem" data-prem="1" title="Toque para ver o detalhe">💰 Premiação de ${esc(labelMonth(month).split(' ')[0].toLowerCase())}: <b>${brl(p.total)}</b>${p.prox?` <small>· próxima faixa ${brl(p.prox.premio)}</small>`:''}</button>`;}
 function tabNova(){const t=ACOMP?.tabela;if(!t)return false;let v='';try{v=localStorage.getItem('azz-tabela-vista')||'';}catch{}return v!==String(t.id);}
 const okAviso=k=>{try{return localStorage.getItem('azz-aviso-ok-'+k)==='1';}catch{return false;}};
 function avisos(){
  const lim=new Date(Date.now()-3*864e5).toISOString().slice(0,10),L=[];
  const t=ACOMP?.tabela;if(t&&tabNova())L.push(['verde','tab'+t.id,`🖨 <b>Tabela de preços nova</b>${t.enviado_em?' ('+esc(dia(String(t.enviado_em).slice(0,10)))+')':''} — confira antes de atender.`,`<button class="vhBt" data-tabela="1">Abrir</button>`]);
  for(const v of VENDAS)if(v.nf_storage&&v.nf_emissao&&String(v.nf_emissao).slice(0,10)>=lim&&!okAviso('nf'+v.id))
   L.push(['azul','nf'+v.id,`📄 Nota de <b>${esc(tit(v.cliente))}</b> faturada e anexada${v.nf_numero?' (NF '+esc(v.nf_numero)+')':''}.`,`<a class="vhBt" href="#" data-nf="${esc(v.nf_storage)}" data-nfnome="NF ${esc(v.nf_numero||'')} - ${esc(v.cliente||'')}">Ver nota</a>`]);
  for(const x of (ACOMP?.carros||[]))if(x.na_loja&&!x.entrega&&!x.saida&&x.chegou_em&&String(x.chegou_em).slice(0,10)>=lim&&!okAviso('cheg'+(x.veiculo_id||x.chassi)))
   L.push(['verde','cheg'+(x.veiculo_id||x.chassi),`🚗 O carro de <b>${esc(tit(x.cliente))}</b> (${esc(tit(x.modelo))}) <b>chegou na loja</b>. Já pode agendar.`,x.veiculo_id?`<button class="vhBt" data-agendar="${esc(x.veiculo_id)}" data-ch="${esc(x.chassi||'')}" data-mod="${esc(x.modelo||'')}">Agendar</button>`:'']);
  if(!L.length)return '';
  return `<div class="vhAvisos">${L.map(([c,k,txt,bt])=>`<div class="vhAv ${c}"><span>${txt}</span><span class="vhAvBt">${bt}${k.startsWith('tab')?'':`<button class="vhAvOk" data-avok="${esc(k)}" aria-label="Dispensar aviso">OK</button>`}</span></div>`).join('')}</div>`;
 }
 function desenharAcomp(){
  if(!MEU())return;
  let box=$('acomp');
  if(!box){box=document.createElement('section');box.id='acomp';document.querySelector('main').prepend(box);
   box.addEventListener('click',async ev=>{
    const dk=ev.target.closest('[data-dsfok]');if(dk){try{localStorage.setItem(dk.dataset.dsfok,'1');}catch{}desenharAcomp();return;}
    if(ev.target.closest('[data-cartao]'))return window.AzzCartao?.abrir();
    if(ev.target.closest('[data-ipva]'))return window.AzzIpva?.abrir();
    if(ev.target.closest('[data-tabela]')){const t=ACOMP?.tabela;if(t)try{localStorage.setItem('azz-tabela-vista',String(t.id));}catch{}document.getElementById('btnTabelaPrecos')?.click();desenharAcomp();return;}
    const avOk=ev.target.closest('[data-avok]');if(avOk){try{localStorage.setItem('azz-aviso-ok-'+avOk.dataset.avok,'1');}catch{}desenharAcomp();return;}
    const pf=ev.target.closest('[data-pastinha-foto]');if(pf){const w=window.open('','_blank');try{const r=await fetch(SB.url+'/storage/v1/object/sign/azz-nex-pastinhas/'+pf.dataset.pastinhaFoto.split('/').map(encodeURIComponent).join('/'),{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+await token(),'Content-Type':'application/json'},body:JSON.stringify({expiresIn:900})});const j=await r.json();if(!r.ok)throw Error(j.message||'erro');const u=SB.url+'/storage/v1'+(j.signedURL||j.signedUrl);if(w)w.location=u;else location.href=u;}catch(e){w?.close();aviso('Não abriu a foto: '+e.message,true);}return;}
    const pc=ev.target.closest('[data-pastinha]');if(pc){if(!confirm('Confirma que PEGOU com a Tailane a pastinha deste carro (manual, nota e chave reserva)?'))return;pc.disabled=true;
     try{await api('rpc/azz_pastinha_confirmar',{method:'POST',body:{p_veiculo:pc.dataset.pastinha}});ACOMP.pastinha=(ACOMP.pastinha||[]).filter(x=>x.id!==pc.dataset.pastinha);aviso('Pastinha confirmada ✓');}catch(e){aviso('Não salvou: '+e.message,true);}desenharAcomp();return;}
    const ml=ev.target.closest('[data-malote]');if(ml){if(!confirm('Confirma que entregou manual, chave reserva e laudo para a Tailane?'))return;ml.disabled=true;
     try{await api('rpc/azz_vu_malote_marcar',{method:'POST',body:{p_id:ml.dataset.malote}});ACOMP.malote=(ACOMP.malote||[]).filter(x=>x.id!==ml.dataset.malote);aviso('Malote registrado ✓');}catch(e){aviso('Não salvou: '+e.message,true);}desenharAcomp();return;}
    if(ev.target.closest('[data-prem]')){premAberto=!premAberto;desenharAcomp();return;}
    if(ev.target.closest('[data-opor]')){oporAberto=!oporAberto;desenharAcomp();return;}
    if(ev.target.closest('[data-prem-enviar]'))return enviarPrem();
    const pm=ev.target.closest('[data-pm]');if(pm){const v=VENDAS.find(x=>x.id===pm.dataset.id);if(!v)return;const campo=pm.dataset.pm==='seguro'?'seguro_em':'egvn_em';pm.disabled=true;
     try{const r=await api('rpc/azz_vendas_premiacao_marcar',{method:'POST',body:{p_venda:v.id,p_item:pm.dataset.pm,p_marcar:!v[campo]}});v.seguro_em=r.seguro_em;v.egvn_em=r.egvn_em;}catch(e){aviso('Não salvou: '+e.message,true);}desenharAcomp();return;}
    const t=ev.target.closest('[data-ac]');if(t){aberto=aberto===t.dataset.ac?'':t.dataset.ac;desenharAcomp();return;}
    const ag=ev.target.closest('[data-agendar],[data-agendar-novo]');if(ag){const carro=ag.dataset.agendar?{id:ag.dataset.agendar,chassi:ag.dataset.ch,modelo:ag.dataset.mod}:null;if(EMBED)window.parent.postMessage({tipo:'azz-agendar',carro},'*');else aviso('Abra pelo AZZ NEX para agendar a entrega.',true);return;}
    const rg=ev.target.closest('[data-reagendar]');if(rg){if(EMBED)window.parent.postMessage({tipo:'azz-reagendar',chassi:rg.dataset.reagendar},'*');else aviso('Abra pelo AZZ NEX para reagendar.',true);return;}
    const tr=ev.target.closest('[data-troca]');if(tr){if(EMBED)window.parent.postMessage({tipo:'azz-troca-receber',placa:tr.dataset.troca},'*');else aviso('Abra pelo AZZ NEX para receber o carro da troca.',true);}});}
  const g=grupos();const sel=g.find(x=>x[0]===aberto);
  const mesAtual=new Date().toISOString().slice(0,7), noAtual=month===mesAtual;
  const nome=tit(String(PERFIL?.nome||'').split(/\s+/)[0]);
  const dm=DATA?.meses?.[month]||{};
  let pos=0;try{const rk=mergedRanking(dm);const eu=rk.find(r=>NOMES.has(sa(r.nome))||NOMES.has(sa(r.nome).split(/\s+/)[0]));if(eu)pos=1+rk.filter(r=>r.vendas>eu.vendas).length;}catch{}   // empate = mesma posição do quadro do ranking (gerente 10/12)
  const ola=`<div class="vhOla"><div><h2>Olá, ${esc(nome)} 👋</h2><p>${esc(labelMonth(month))}: ${pl(dm.vendidos||0,'vendido','vendidos')} · ${pl(dm.faturados||0,'faturado','faturados')}${pos?` · <b>${pos}º</b> no ranking da loja`:''}</p>${premChip()}</div>
   <div class="vhFerr">
    <button class="vhF ${tabNova()?'nova':''}" data-tabela="1" style="background:#EFDF00;color:#000;font-weight:800">📋 Condições do mês${tabNova()?'<em>NOVA</em>':''}</button>
    <button class="vhF" data-cartao="1">💳 Calculadora do cartão</button>
    <button class="vhF" data-ipva="1">🧾 IPVA 2027</button>
    <span class="vhF breve" title="Combinado — em construção">📣 Campanha do mês <i>em breve</i></span>
    <span class="vhF breve" title="Combinado — em construção">⚖️ Comparativo <i>em breve</i></span>
    <button class="vhF ${premAberto?'on':''}" data-prem="1">💰 Minha premiação</button>
    <button class="vhF ${oporAberto?'on':''}" data-opor="1">💡 Oportunidades</button>
   </div></div>`;
  if(!noAtual){
   box.innerHTML=ola+desafio()+(premAberto?painelPremiacao():'')+(oporAberto?'<div class="vhPainel"><p class="sub">Oportunidades aparecem no mês atual.</p></div>':'')+`<p class="vhMes">Você está vendo <b>${esc(labelMonth(month))}</b> — os números abaixo são desse mês. Suas prioridades e o acompanhamento dos carros aparecem no mês atual (${esc(labelMonth(mesAtual))}).</p>`;
   return;
  }
  const C=Object.fromEntries(g.map(x=>[x[0],x[3]]));
  const hoje=new Date().toISOString().slice(0,10),amanha=new Date(Date.now()+864e5).toISOString().slice(0,10);
  const entHoje=(C.agenda||[]).filter(x=>x.entrega&&[hoje,amanha].includes(x.entrega.dia));
  const leads=ACOMP?.leads||[];const mont=leads.filter(l=>/montadora/i.test(l.central||''));
  const pri=[];
  if(leads.length)pri.push(['vermelho',`🔴 <b>${leads.length}</b> lead${leads.length>1?'s':''} no bolsão${mont.length?` · <b>${mont.length} MONTADORA</b>`:''}`,`<a class="vhBt" href="https://azzurra.syonet.com/portal/acessaSistema.do#/centralLeads.do" target="_blank" rel="noopener">Abrir Syonet</a>`]);
  if((C.troca||[]).length)pri.push(['laranja',`🔁 <b>${C.troca.length}</b> carro${C.troca.length>1?'s':''} da troca para receber`,`<button class="vhBt" data-ac="troca">Ver</button>`]);
  if(entHoje.length)pri.push(['roxo',`📅 <b>${entHoje.length}</b> entrega${entHoje.length>1?'s':''} hoje/amanhã: ${entHoje.map(x=>esc(tit(x.cliente).split(' ')[0])+' '+esc(x.entrega.hora||'')).join(', ')}`,`<button class="vhBt" data-ac="agenda">Ver</button>`]);
  if((C.loja||[]).length)pri.push(['verde',`🚗 <b>${C.loja.length}</b> carro${C.loja.length>1?'s':''} na loja sem entrega marcada`,`<button class="vhBt" data-ac="loja">Agendar</button>`]);
  {const h=C.homes||[],atr=h.filter(x=>x._uteis>=2);if(h.length)pri.push([atr.length?'vermelho forte':'laranja',atr.length?`🚨 <b>${atr.length}</b> venda${atr.length>1?'s':''} há <b>mais de 48 h</b> sem processo no HOMES${h.length>atr.length?` (+${h.length-atr.length} no prazo)`:''}`:`📂 <b>${h.length}</b> venda${h.length>1?'s':''} para abrir processo no HOMES`,`<button class="vhBt" data-ac="homes">Ver</button>`]);}
  if((C.vnf||[]).length)pri.push(['marrom',`⏳ <b>${C.vnf.length}</b> venda${C.vnf.length>1?'s':''} aguardando faturar`,`<button class="vhBt" data-ac="vnf">Ver</button>`]);
  if((ACOMP?.pastinha||[]).length)pri.push(['azul forte',`📁 <b>${ACOMP.pastinha.length}</b> pastinha${ACOMP.pastinha.length>1?'s':''} do 0 km chegaram · pegue com a Tailane e confirme`,`<button class="vhBt" data-ac="pastinha">Confirmar</button>`]);
  if((ACOMP?.malote||[]).length)pri.push(['laranja',`📦 <b>${ACOMP.malote.length}</b> malote${ACOMP.malote.length>1?'s':''} da troca para entregar à Tailane`,`<button class="vhBt" data-ac="malote">Ver</button>`]);
  const prioridades=`<div class="vhLinhaPri"><b>⚡ Prioridades:</b>${!ACOMP?' <span class="sub">carregando…</span>':pri.length?pri.map(([c,t,b])=>`<span class="vhPri ${c}"><span>${t}</span>${b}</span>`).join(''):' <span class="vhOk">✅ Tudo em dia</span>'}</div>`;
  const oport=`<div class="vhPainel oportBox"><h3>💡 Oportunidades <small>(opcional — pega quem quiser)</small></h3>
   <div class="vhPri breve"><span>🔧 Clientes com revisão amanhã na oficina — oferecer avaliação do carro para troca</span><i>em breve</i></div>
   <div class="vhPri breve"><span>🚶 Passantes que não fecharam (registro da recepção) — contato em 24 h / 48 h</span><i>em breve</i></div>
   <div class="vhPri breve"><span>♻️ Leads em "Insucesso" para tentar recuperar</span><i>em breve</i></div></div>`;
  box.innerHTML=ola+motivacao(dm,nome)+desafio()+(premAberto?painelPremiacao():'')+(oporAberto?oport:'')+avisos()+prioridades+`<div class="acTopo"><button class="acAgendar" data-agendar-novo>📅 Agendar entrega</button><small>Agende os seus carros que já estão na loja (mínimo 48 h, seg a sex, 9h às 17h).</small></div><div class="acBts">${g.filter(x=>!['homes','malote','pastinha'].includes(x[0])).map(([k,ic,rot,l,cor])=>`<button class="acBt ${aberto===k?'on':''}" data-ac="${k}" style="--c:${cor}" ${l.length?'':'data-zero'}><span>${ic}</span><b>${l.length}</b><small>${rot}</small></button>`).join('')}</div>
   ${sel?`<div class="acLista" style="--c:${sel[4]}"><h3>${sel[1]} ${sel[2]}</h3>${sel[3].length?sel[3].map(x=>item(sel[0],x)).join(''):'<p class="sub">Nada aqui agora.</p>'}</div>`:''}${ACOMP?.erro?`<p class="sub">Acompanhamento: ${esc(ACOMP.erro)}</p>`:''}`;
 }
 window.addEventListener('message',e=>{if(e.source===window.parent&&e.data?.tipo==='azz-atualizar'&&MEU())carregarAcomp();});
 setInterval(()=>{if(MEU()&&!document.hidden)carregarAcomp();},180000);
 const st=document.createElement('style');st.textContent=`#acomp{margin:0 0 14px}.vhOla{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;margin:4px 0 12px}.vhOla h2{margin:0;font-size:26px}.vhOla p{margin:4px 0 0;color:#475569}
 .vhFerr{display:flex;gap:8px;flex-wrap:wrap;max-width:640px;justify-content:flex-end}.vhF{border:1px solid #cfd7e6;background:#fff;border-radius:10px;padding:8px 12px;font:inherit;font-weight:700;font-size:13px;color:#16324f;text-decoration:none;cursor:pointer}
 .vhF.breve{opacity:.6;cursor:default;border-style:dashed}.vhF i,.vhPri i{font-style:normal;font-size:10px;font-weight:900;background:#e2e8f0;color:#475569;border-radius:999px;padding:2px 7px;margin-left:4px;text-transform:uppercase}
 .vhMes{background:#eef3ff;border:1px solid #c7d6fb;border-radius:12px;padding:10px 14px;color:#16324f}
 .vhGrade{display:grid;grid-template-columns:1.3fr 1fr;gap:12px;margin-bottom:12px}@media(max-width:900px){.vhGrade{grid-template-columns:1fr}}
 .vhPainel{background:#fff;border:1px solid #dfe5ee;border-radius:14px;padding:12px 14px}.vhPainel h3{margin:0 0 8px;font-size:16px}.vhPainel h3 small{font-weight:600;color:#5b6b82;font-size:12px}
 .vhPri{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;margin:6px 0;border-left:4px solid #94a3b8;background:#f8fafc;font-size:14px}
 .vhPri.vermelho{border-color:#dc2626;background:#fef2f2}.vhPri.laranja{border-color:#b45309;background:#fff7ed}.vhPri.roxo{border-color:#7c3aed;background:#f5f3ff}.vhPri.verde{border-color:#16a34a;background:#f0fdf4}.vhPri.marrom{border-color:#92400e;background:#fffbeb}.vhPri.azul{border-color:#0e7490;background:#ecfeff}
 .vhPri.breve{opacity:.6;border-style:dashed;border-left-style:solid}
 .vhBt{border:0;border-radius:9px;background:#16324f;color:#fff;font:inherit;font-weight:800;font-size:13px;padding:7px 12px;cursor:pointer;text-decoration:none;white-space:nowrap}
 .vhOk{margin:4px 0;color:#166534;font-weight:700}
 html.azzVend th.c-b,html.azzVend td.bonuscol{display:none}
 .dsf{background:linear-gradient(90deg,#16324f,#2758df);color:#fff;border-radius:12px;padding:10px 14px;margin:0 0 10px;font-size:15px}.dsf span{float:right;letter-spacing:2px}
 .dsfOk{float:right;border:0;border-radius:9px;background:#fff;color:#166534;font:inherit;font-weight:900;padding:5px 12px;cursor:pointer;margin-left:10px}.dsf.mini{background:#dcfce7;color:#166534;padding:6px 12px;font-size:13px}
 .dsf.pisca{background:linear-gradient(90deg,#b91c1c,#f59e0b);animation:dsfP 1s infinite}.dsf.verde{background:linear-gradient(90deg,#166534,#16a34a)}.dsf.ganhou{background:linear-gradient(90deg,#b45309,#f59e0b)}
 @keyframes dsfP{50%{filter:brightness(1.25);transform:scale(1.01)}}
 .vhPri.forte{background:#dc2626!important;color:#fff;animation:hmP 1.2s infinite}.vhPri.forte .vhBt{background:#fff;color:#b91c1c}@keyframes hmP{50%{background:#b91c1c}}
 .hmAtr{background:#dc2626;color:#fff;border-radius:8px;padding:4px 9px;font-weight:800;font-size:12px}.hmOk{background:#fff4d6;color:#8a5a00;border-radius:8px;padding:4px 9px;font-weight:700;font-size:12px}
 .vhLinhaPri{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px}.vhLinhaPri .vhPri{margin:0;padding:5px 6px 5px 10px;display:inline-flex}.vhLinhaPri .vhBt{padding:5px 10px}.oportBox{margin-bottom:12px}
 .vhF.on{background:#16324f;color:#fff}.pmPainel{margin-bottom:12px;border:2px solid #16a34a}
 .pmResumo{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin:4px 0 8px}.pmResumo>div{background:#f8fafc;border-radius:10px;padding:8px 10px;display:grid}.pmResumo b{font-size:20px;color:#16324f}.pmResumo small{color:#5b6b82;font-weight:600}
 .pmResumo .pmTotal{background:#16a34a}.pmResumo .pmTotal b,.pmResumo .pmTotal small{color:#fff}
 .mtBox{margin:8px 0 10px;display:grid;gap:6px}.mtFrase{font-style:italic;color:#334155;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:9px 12px;font-size:14px}.mtLoja{background:#eef2ff;border:1px solid #c7d2fe;color:#1e3a8a;border-radius:12px;padding:9px 12px;font-size:14px}.mtEu{border-radius:12px;padding:9px 12px;font-size:14px}.mtEu.lider{background:#dcfce7;border:1px solid #86efac;color:#14532d}.mtEu.ultimo{background:#fff1e6;border:1px solid #fdba74;color:#7c2d12}.mtEu.meio{background:#f1f5f9;border:1px solid #cbd5e1;color:#1e293b}.pmEnv{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin:6px 0 10px;padding:10px 12px;border:1px solid #c7d2fe;background:#eef2ff;border-radius:12px}.pmEnvBt{border:0;background:#1d4ed8;color:#fff;font:inherit;font-weight:800;padding:9px 14px;border-radius:10px;cursor:pointer}.pmEnvBt:disabled{opacity:.5}.pmEnvSt{font-weight:700;color:#475569}.pmEnvSt.ok{color:#15803d}.pmEnvSt.mud{color:#b45309}.pmEnv small{flex-basis:100%;color:#64748b}.pmProx{background:#fff7d6;border-radius:10px;padding:8px 12px;margin:6px 0;color:#5a3c00}
 .pmTab{width:100%;border-collapse:collapse;font-size:14px}.pmTab td{padding:7px 6px;border-top:1px solid #eef1f5;vertical-align:middle}.pmTab small{color:#5b6b82}.pmTab .num{text-align:right;white-space:nowrap}
 .pmSep{background:#f1f5f9;font-weight:700;color:#475569;font-size:12px}
 .pmBt{border:1px solid #cfd7e6;background:#fff;border-radius:9px;padding:6px 10px;font:inherit;font-weight:700;font-size:13px;cursor:pointer;white-space:nowrap}.pmBt.on{background:#dcfce7;border-color:#16a34a;color:#166534}.acTopo{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 10px}.acTopo small{color:#5b6b82;font-weight:600}.acAgendar{border:0;border-radius:12px;background:#7c3aed;color:#fff;font:inherit;font-weight:800;font-size:16px;padding:11px 18px;cursor:pointer}.acBts{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}
 .acBt{border:2px solid var(--c);background:#fff;border-radius:14px;padding:10px 12px;text-align:left;cursor:pointer;font:inherit;display:grid;grid-template-columns:auto 1fr;align-items:center;column-gap:8px;color:#16243a}
 .acBt span{font-size:20px;grid-row:span 2}.acBt b{font-size:24px;line-height:1;color:var(--c)}.acBt small{font-size:12px;font-weight:700;color:#475569}
 .acBt.on{background:var(--c)}.acBt.on b,.acBt.on small{color:#fff}.acBt[data-zero]{opacity:.55}
 .acLista{background:#fff;border:2px solid var(--c);border-radius:14px;padding:10px 14px;margin-top:10px}.acLista h3{margin:2px 0 6px;font-size:16px}
 .vhPrem{margin-top:8px;border:2px solid #16a34a;background:#f0fdf4;color:#166534;border-radius:10px;padding:6px 12px;font:inherit;font-size:14px;cursor:pointer}.vhPrem b{font-size:17px}.vhPrem small{color:#4b6b55;font-weight:600}
 .vhF.nova{border-color:#16a34a;background:#f0fdf4}.vhF em{font-style:normal;font-size:10px;font-weight:900;background:#dc2626;color:#fff;border-radius:999px;padding:2px 7px;margin-left:6px}
 .vhAvisos{display:grid;gap:6px;margin:0 0 10px}.vhAv{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;border-radius:10px;padding:7px 10px;font-size:14px;border:1px solid}
 .vhAv.verde{background:#effaf3;border-color:#9bd9b1}.vhAv.azul{background:#eef4ff;border-color:#b8ccf5}.vhAvBt{display:flex;gap:6px;align-items:center}.vhAvOk{border:1px solid #cfd7e6;background:#fff;border-radius:8px;padding:5px 10px;font:inherit;font-weight:800;font-size:12px;cursor:pointer}
 .trTag{display:inline-block;margin-left:6px;background:#fff7d6;color:#8a5a00;border:1px solid #f5c26b;border-radius:8px;padding:1px 7px;font-size:12px;font-weight:800}
 .acItem{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 0;border-top:1px solid #eef1f5;flex-wrap:wrap}.acItem:first-of-type{border-top:0}`;
 document.head.appendChild(st);
})();
