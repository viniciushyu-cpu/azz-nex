/* AZZ NEX · Vendas no modo VENDEDOR (05/12/2026)
   Mesma tela do gerente (planilha, painel com barras por mês e ano anterior, ranking, modelos, acessórios),
   mas a planilha e os números são SÓ do vendedor logado. O ranking continua com a loja toda.
   No topo: botões de acompanhamento (troca, entregas, na loja, vindo do galpão) — tocar abre a lista completa. */
'use strict';
(()=>{
 const MEU=()=>papel()==='vendedor';
 const sa=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().trim();
 let NOMES=new Set(),LOJA=null,ACOMP=null,aberto='';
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
  c.insertAdjacentHTML('beforeend',`<div style="margin-top:10px;font-size:14px;color:#fff">Você: <b>${m.faturados}</b> faturados · <b>${m.vendidos}</b> vendidos</div>`);
 };
 const painelOrig=renderPainel;
 renderPainel=function(){painelOrig.apply(this,arguments);if(MEU()){$('painelTitle').textContent='Meu painel · '+labelMonth(month);$('painelSub').textContent='Seus números (barras por mês, com o ano passado embaixo). Ranking e meta são da loja.';const pc=$('cPace')?.closest('.card');if(pc)pc.hidden=true;const sb=$('cMonthly')?.parentElement?.querySelector('.sub');if(sb)sb.innerHTML='Suas vendas por mês. Número de cima = este ano; número cinza embaixo = mesmo mês do ano passado. Toque na barra para ver o mês.';}};
 const planOrig=renderPlanilha;
 renderPlanilha=function(){
  planOrig.apply(this,arguments);
  if(!MEU())return;
  $('planTitle').textContent='Minhas vendas · '+labelMonth(month);
  $('planBody').querySelectorAll('tr.vaga').forEach(t=>t.remove());
  if(!$('planBody').children.length)$('planBody').innerHTML='<tr><td colspan="17" class="vazio">Nenhuma venda sua neste mês ainda. Bora vender! 🚀</td></tr>';
 };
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
   const [p,vus,ld]=await Promise.all([api('rpc/azz_vendedor_painel',{method:'POST',body:{}}),api('azz_teste_v2_vus?select=placa,modelo,cliente,pedido,vendedor,status&status=eq.Pedido&pedido=not.is.null&excluido_em=is.null'),api('rpc/azz_leads_bolsao_ver',{method:'POST',body:{}}).catch(()=>null)]);
   ACOMP={carros:p?.carros||[],trocas:(vus||[]).filter(ehMeu),leads:ld?.leads||[]};
  }catch(e){ACOMP={erro:e.message,carros:[],trocas:[]};}
  desenharAcomp();
 }
 function grupos(){
  const c=(ACOMP?.carros||[]).filter(x=>!x.saida&&!(x.entrega&&x.entrega.entregue));
  return [
   ['troca','🔁','Carro da troca',ACOMP?.trocas||[],'#b45309'],
   ['agenda','📅','Entregas agendadas',c.filter(x=>x.entrega).sort((a,b)=>(a.entrega.dia+a.entrega.hora).localeCompare(b.entrega.dia+b.entrega.hora)),'#7c3aed'],
   ['loja','🚗','Na loja · agendar',c.filter(x=>x.na_loja&&!x.entrega),'#16a34a'],
   ['vindo','🚚','Vindo do galpão',c.filter(x=>!x.na_loja),'#0e7490'],
   ['vnf','⏳','Aguardando faturar',c.filter(x=>!['FAT','REFAT'].includes(String(x.situacao).toUpperCase())),'#92400e']
  ];
 }
 function etapas(e){const p=[['1',true],['2',!e.tem_acess||e.acess],['3',e.prep],['4',e.entregue]];return p.map(([n,ok])=>`<span style="display:inline-block;color:#fff;border-radius:999px;padding:1px 7px;font-size:11px;font-weight:800;background:${ok?'#16a34a':'#e2aa34'}">${n}</span>`).join(' ')+` <small style="color:#5b6b82">${e.etapa==='pronto'?'Liberado':!e.prep?'Aguardando preparação':e.tem_acess&&!e.acess?'Falta acessório':'Em andamento'}</small>`;}
 function item(k,x){
  if(k==='troca')return `<div class="acItem"><div><b>${esc(x.placa)}</b> · ${esc(x.cliente||'')} · pedido ${esc(x.pedido||'')}</div><button class="btn primary" data-troca="${esc(x.placa)}">Receber e conferir</button></div>`;
  const e=x.entrega;
  const ag=k==='loja'&&x.veiculo_id?`<button class="btn primary" data-agendar="${esc(x.veiculo_id)}" data-ch="${esc(x.chassi||'')}" data-mod="${esc(x.modelo||'')}">📅 Agendar entrega</button>`:'';
  return `<div class="acItem"><div><b>${esc(tit(x.cliente))}</b> · ${esc(tit(x.modelo))}${x.chassi?' · '+esc(x.chassi):''}<br><small style="color:#5b6b82">Pedido ${esc(x.pedido||'')} · ${esc(x.situacao||'')}${x.nf_numero?' · NF '+esc(x.nf_numero):''}${!x.nf_numero?(x.holmes_ok?' · ✅ HOMES aprovado':x.holmes?' · HOMES enviado':''):''}</small>${e?`<div style="margin-top:4px">📅 <b>${esc(dia(e.dia))} · ${esc(e.hora||'')}</b> ${etapas(e)}</div>`:''}</div>${x.nf_storage?`<a class="nota" href="#" data-nf="${esc(x.nf_storage)}" data-nfnome="NF ${esc(x.nf_numero||'')} - ${esc(x.cliente||'')}" title="Abrir a nota">📄</a>`:''}${ag}</div>`;
 }
 function desenharAcomp(){
  if(!MEU())return;
  let box=$('acomp');
  if(!box){box=document.createElement('section');box.id='acomp';document.querySelector('main').prepend(box);
   box.addEventListener('click',ev=>{const t=ev.target.closest('[data-ac]');if(t){aberto=aberto===t.dataset.ac?'':t.dataset.ac;desenharAcomp();return;}
    const ag=ev.target.closest('[data-agendar],[data-agendar-novo]');if(ag){const carro=ag.dataset.agendar?{id:ag.dataset.agendar,chassi:ag.dataset.ch,modelo:ag.dataset.mod}:null;if(EMBED)window.parent.postMessage({tipo:'azz-agendar',carro},'*');else aviso('Abra pelo AZZ NEX para agendar a entrega.',true);return;}
    const tr=ev.target.closest('[data-troca]');if(tr){if(EMBED)window.parent.postMessage({tipo:'azz-troca-receber',placa:tr.dataset.troca},'*');else aviso('Abra pelo AZZ NEX para receber o carro da troca.',true);}});}
  const g=grupos();const sel=g.find(x=>x[0]===aberto);
  const mesAtual=new Date().toISOString().slice(0,7), noAtual=month===mesAtual;
  const nome=tit(String(PERFIL?.nome||'').split(/\s+/)[0]);
  const dm=DATA?.meses?.[month]||{};
  let pos=0;try{const rk=mergedRanking(dm);pos=rk.findIndex(r=>NOMES.has(sa(r.nome))||NOMES.has(sa(r.nome).split(/\s+/)[0]))+1;}catch{}
  const ola=`<div class="vhOla"><div><h2>Olá, ${esc(nome)} 👋</h2><p>${esc(labelMonth(month))}: <b>${dm.vendidos||0}</b> vendidos · <b>${dm.faturados||0}</b> faturados${pos?` · <b>${pos}º</b> no ranking da loja`:''}</p></div>
   <div class="vhFerr">
    <button class="vhF" onclick="document.getElementById('btnTabelaPrecos')?.click()">🖨 Tabela de preços</button>
    <a class="vhF" href="https://www.azzurrarenault.com.br/azzurra-renault-caxias" target="_blank" rel="noopener">🌐 Site da loja</a>
    <span class="vhF breve" title="Combinado — em construção">📣 Campanha do mês <i>em breve</i></span>
    <span class="vhF breve" title="Combinado — em construção">⚖️ Comparativo <i>em breve</i></span>
    <span class="vhF breve" title="Combinado — em construção">📝 Lançar venda pelo pedido <i>em breve</i></span>
    <span class="vhF breve" title="Combinado — em construção">💰 Minha premiação <i>em breve</i></span>
   </div></div>`;
  if(!noAtual){
   box.innerHTML=ola+`<p class="vhMes">Você está vendo <b>${esc(labelMonth(month))}</b> — os números abaixo são desse mês. Suas prioridades e o acompanhamento dos carros aparecem no mês atual (${esc(labelMonth(mesAtual))}).</p>`;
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
  if((C.vnf||[]).length)pri.push(['marrom',`⏳ <b>${C.vnf.length}</b> venda${C.vnf.length>1?'s':''} aguardando faturar`,`<button class="vhBt" data-ac="vnf">Ver</button>`]);
  const prioridades=`<div class="vhPainel"><h3>⚡ Suas prioridades</h3>${!ACOMP?'<p class="sub">Carregando…</p>':pri.length?pri.map(([c,t,b])=>`<div class="vhPri ${c}"><span>${t}</span>${b}</div>`).join(''):'<p class="vhOk">✅ Tudo em dia por aqui.</p>'}
   <div class="vhPri breve"><span>⏰ Leads atrasados e pendentes no Syonet</span><i>em breve</i></div></div>`;
  const oport=`<div class="vhPainel"><h3>💡 Oportunidades <small>(opcional — pega quem quiser)</small></h3>
   <div class="vhPri breve"><span>🔧 Clientes com revisão amanhã na oficina — oferecer avaliação do carro para troca</span><i>em breve</i></div>
   <div class="vhPri breve"><span>🚶 Passantes que não fecharam (registro da recepção) — contato em 24 h / 48 h</span><i>em breve</i></div>
   <div class="vhPri breve"><span>♻️ Leads em "Insucesso" para tentar recuperar</span><i>em breve</i></div></div>`;
  box.innerHTML=ola+`<div class="vhGrade">${prioridades}${oport}</div>`+`<div class="acTopo"><button class="acAgendar" data-agendar-novo>📅 Agendar entrega</button><small>Agende os seus carros que já estão na loja (mínimo 48 h, seg a sex, 9h às 17h).</small></div><div class="acBts">${g.map(([k,ic,rot,l,cor])=>`<button class="acBt ${aberto===k?'on':''}" data-ac="${k}" style="--c:${cor}" ${l.length?'':'data-zero'}><span>${ic}</span><b>${l.length}</b><small>${rot}</small></button>`).join('')}</div>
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
 .vhPri.vermelho{border-color:#dc2626;background:#fef2f2}.vhPri.laranja{border-color:#b45309;background:#fff7ed}.vhPri.roxo{border-color:#7c3aed;background:#f5f3ff}.vhPri.verde{border-color:#16a34a;background:#f0fdf4}.vhPri.marrom{border-color:#92400e;background:#fffbeb}
 .vhPri.breve{opacity:.6;border-style:dashed;border-left-style:solid}
 .vhBt{border:0;border-radius:9px;background:#16324f;color:#fff;font:inherit;font-weight:800;font-size:13px;padding:7px 12px;cursor:pointer;text-decoration:none;white-space:nowrap}
 .vhOk{margin:4px 0;color:#166534;font-weight:700}.acTopo{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 10px}.acTopo small{color:#5b6b82;font-weight:600}.acAgendar{border:0;border-radius:12px;background:#7c3aed;color:#fff;font:inherit;font-weight:800;font-size:16px;padding:11px 18px;cursor:pointer}.acBts{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}
 .acBt{border:2px solid var(--c);background:#fff;border-radius:14px;padding:10px 12px;text-align:left;cursor:pointer;font:inherit;display:grid;grid-template-columns:auto 1fr;align-items:center;column-gap:8px;color:#16243a}
 .acBt span{font-size:20px;grid-row:span 2}.acBt b{font-size:24px;line-height:1;color:var(--c)}.acBt small{font-size:12px;font-weight:700;color:#475569}
 .acBt.on{background:var(--c)}.acBt.on b,.acBt.on small{color:#fff}.acBt[data-zero]{opacity:.55}
 .acLista{background:#fff;border:2px solid var(--c);border-radius:14px;padding:10px 14px;margin-top:10px}.acLista h3{margin:2px 0 6px;font-size:16px}
 .acItem{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 0;border-top:1px solid #eef1f5;flex-wrap:wrap}.acItem:first-of-type{border-top:0}`;
 document.head.appendChild(st);
})();
