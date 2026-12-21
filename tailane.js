/* AZZ NEX · Tela da Tailane (secretária) — 21/12, gerente: "somente pedidos galpão, estoque com a parte de NF de seminovo e zero km,
   tudo que compete à logística de estoque e recebimento". A Tailane é surda e muda: tudo é visual (texto grande, cores, ícones),
   nada de som, e os avisos ficam na tela até ela fechar (não somem sozinhos).
   Prévia do gerente: painel.html?ver=tailane (só o login do gerente vê; ações continuam com o login dele). */
'use strict';
(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const papel=()=>document.getElementById('role')?.value||'';
 const previa=()=>papel()==='gerente'&&(/[?&]ver=tailane\b/.test(location.search)||sessionStorage.getItem('azz-ver-tailane')==='1');
 const ativo=()=>papel()==='secretaria'||previa();
 function sessao(){try{return JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');}catch{return null;}}
 async function req(caminho,{method='GET',body=null}={}){const s=sessao();if(!s?.access_token)throw Error('Entre de novo no AZZ NEX.');
  const r=await fetch(AZZ_CONFIG.url+caminho,{method,headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+s.access_token,'Content-Type':'application/json'},body:body?JSON.stringify(body):null});
  const t=await r.text();let j=null;try{j=t?JSON.parse(t):null;}catch{}if(!r.ok)throw Error(j?.message||j?.error||'Não deu certo. Confira a internet e tente de novo.');return j;}
 const rpc=(n,a)=>req('/rest/v1/rpc/'+n,{method:'POST',body:a||{}});
 const hojeISO=()=>new Date(Date.now()-3*3600e3).toISOString().slice(0,10);
 const dias=iso=>{if(!iso)return null;return Math.max(0,Math.floor((Date.parse(hojeISO())-Date.parse(String(iso).slice(0,10)))/864e5));};
 const selo=n=>n==null?'':`<span class="tlDias ${n>=7?'v':n>=3?'a':'g'}">${n>=7?'🚨 ':''}${n===0?'hoje':n===1?'1 dia':n+' dias'}</span>`;
 const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
 const fim7=c=>String(c||'').slice(-7).toUpperCase();
 const primeiro=n=>{const p=String(n||'').trim().split(/\s+/)[0]||'';return p?p.charAt(0)+p.slice(1).toLowerCase():'';};

 let VENDAS=new Map(),vendasEm=0,busca='',secao='tudo',aviso=null;
 async function carregarVendas(force){
  if(!force&&Date.now()-vendasEm<5*60e3)return;vendasEm=Date.now();
  const d=new Date(Date.now()-3*3600e3);d.setUTCMonth(d.getUTCMonth()-4);
  try{const l=await req('/rest/v1/vendas?select=chassi,pedido,cliente,vendedor,situacao,nf_numero,nf_emissao,nf_storage&cancelada_em=is.null&competencia=gte.'+d.toISOString().slice(0,7));
   VENDAS=new Map();for(const v of l||[])if(v.chassi)VENDAS.set(fim7(v.chassi),v);desenhar();}catch(e){}
 }
 function dados(){
  const D=typeof db!=='undefined'?db:{cars:[],orders:[],vuOrders:[]};
  const naLoja=c=>c.status==='recebido';
  return {
   caminho:(D.orders||[]).filter(o=>o.status==='pedido').sort((a,b)=>String(a.createdAtISO).localeCompare(String(b.createdAtISO))),
   troca:(D.vuOrders||[]).filter(o=>o.status==='pedido').sort((a,b)=>String(a.createdAtISO).localeCompare(String(b.createdAtISO))),
   km:(D.cars||[]).filter(c=>c.type==='novo'&&naLoja(c)),
   semi:(D.cars||[]).filter(c=>c.type==='seminovo'&&naLoja(c))
  };
 }
 const casa=(...xs)=>!busca||xs.some(x=>norm(x).includes(norm(busca)));
 const temNF=c=>(c.nfDocuments||[]).length>0||!!c.nfLegacyPath||!!c.nfphoto;
 const nfSemiFeita=c=>temNF(c)||/feita/i.test(c.nfTransfer||'');

 function cartao(cls,titulo,linhas,botoes=''){return `<div class="tlCar ${cls}"><div class="tlCarT">${titulo}</div>${linhas.filter(Boolean).map(l=>`<div class="tlCarL">${l}</div>`).join('')}${botoes?`<div class="tlCarB">${botoes}</div>`:''}</div>`;}

 function htmlCaminho(l){
  return l.map(o=>cartao(dias(o.createdAtISO)>=7?'ruim':'',
   `${esc(o.model)} <small>${esc(o.color||'')}</small>`,
   [`Chassi <b>${esc(o.chassis)}</b> · ${esc(o.origin||'Galpão')}`,
    o.client?`Vendido: <b>${esc(o.client)}</b>${o.seller?' · '+esc(primeiro(o.seller)):''}`:`<span class="tlMut">${esc(o.saleClass||'Estoque')}</span>`,
    `Pedido em ${esc((o.createdAt||'').split(' ')[0]||'')} ${selo(dias(o.createdAtISO))}`])).join('');
 }
 function htmlTroca(l){
  return l.map(o=>cartao(dias(o.createdAtISO)>=7?'ruim':'',
   `${esc(o.plate)} <small>${esc(/a informar/i.test(o.model||'')?'modelo a informar':o.model)}</small>`,
   [o.client?`Cliente <b>${esc(o.client)}</b>`:'',o.seller?`Vendedor <b>${esc(primeiro(o.seller))}</b> (quem recebe de praxe)`:'',`Desde ${esc((o.createdAt||'').split(' ')[0]||'')} ${selo(dias(o.createdAtISO))}`],
   `<button data-tl="receber-troca" data-id="${esc(o.remoteId)}">📥 Receber e conferir</button>`)).join('');
 }
 function nf0km(c){
  const v=VENDAS.get(fim7(c.chassis));
  if(v?.nf_numero)return `<span class="tlOk">✅ Faturado · NF ${esc(v.nf_numero)}</span>${v.nf_storage?` <button class="tlMini" data-tl="nf-venda" data-path="${esc(v.nf_storage)}">📄 Abrir nota</button>`:''}`;
  if(v&&/REFAT/i.test(v.situacao||''))return `<span class="tlAm">⏳ REFAT · nota ainda não anexada</span>`;
  if(v)return `<span class="tlAm">⏳ Vendido · aguardando faturar</span>`;
  return `<span class="tlMut">Sem venda · carro de estoque</span>`;
 }
 function htmlKm(l){
  return l.map(c=>{const v=VENDAS.get(fim7(c.chassis)),cli=v?.cliente||c.client;
   return cartao(c.saleClass==='Pendente'||!c.saleClass?'amar':'',
   `${esc(c.model)} <small>${esc(c.color||'')}</small>`,
   [`Chassi <b>${esc(c.chassis)}</b> · <span class="tlTag">${esc(c.saleClass||'Sem classificação')}</span>`,
    cli?`Cliente <b>${esc(cli)}</b>${(v?.vendedor||c.seller)?' · '+esc(primeiro(v?.vendedor||c.seller)):''}`:'',
    `NF da venda: ${nf0km(c)}`,temNF(c)?`<button class="tlMini" data-tl="nf" data-id="${esc(c.chassis)}">📎 Nota anexada no carro</button>`:''],
   `<button data-tl="ficha" data-id="${esc(c.chassis)}">🔎 Ver carro</button><button data-tl="saida" data-id="${esc(c.remoteId)}" data-tipo="novo">🚚 Saída / transferir</button>`);}).join('');
 }
 function htmlSemi(l){
  return l.map(c=>{const nf=nfSemiFeita(c),mal=c.malote;
   return cartao(nf?'':'amar',
   `${esc(c.plate)} <small>${esc(c.model||'')} ${esc(c.color&&!/a informar/i.test(c.color)?c.color:'')}</small>`,
   [c.client?`Troca de <b>${esc(c.client)}</b>${c.seller?' · '+esc(primeiro(c.seller)):''}`:`<span class="tlMut">${esc(c.origin||'')}</span>`,
    `NF de transferência: ${nf?`<span class="tlOk">✅ Feita</span>`:`<span class="tlAm">⏳ Pendente · pedir emissão</span>`} <button class="tlMini" data-tl="nf" data-id="${esc(c.plate)}">📄 ${temNF(c)?'Abrir':'Anexar / ver'} nota</button>`,
    mal==='pendente'?`Malote: <span class="tlAm">📦 vendedor ainda não entregou</span>`:mal==='entregue'?`Malote: <span class="tlOk">✅ entregue</span>`:'',
    c.rastreador==='Sim'||c.rastreador===true?`<span class="tlRuim">⚠ Tem rastreador · não enviar o carro antes de retirar</span>`:''],
   `<button data-tl="ficha" data-id="${esc(c.plate)}">🔎 Ver carro</button><button data-tl="saida" data-id="${esc(c.remoteId)}" data-tipo="seminovo">🚚 Saída / transferir</button>`);}).join('');
 }
 function htmlMalotes(l){
  return l.map(c=>cartao('amar',`📦 ${esc(c.plate)} <small>${esc(c.model||'')}</small>`,
   [`Vendedor <b>${esc(primeiro(c.seller)||'—')}</b>${c.client?' · cliente '+esc(c.client):''}`,'Manual + chave reserva + laudo'],
   `<button data-tl="malote" data-id="${esc(c.remoteId)}">✅ Recebi o malote</button>`)).join('');
 }

 function bloco(id,icone,titulo,n,corpo,extra=''){
  if(secao!=='tudo'&&secao!==id)return '';
  return `<section class="tlBloco" id="tl-${id}"><div class="tlBlocoT"><h2>${icone} ${titulo} <span class="tlN">${n}</span></h2>${extra}</div>${n?`<div class="tlGrade">${corpo}</div>`:`<p class="tlVazio">Nada aqui agora ✓</p>`}</section>`;
 }
 function desenhar(){
  const box=document.getElementById('tailApp');if(!box)return;box.dataset.ok='1';
  const D=dados();
  const cam=D.caminho.filter(o=>casa(o.chassis,o.model,o.client,o.seller,o.color));
  const tro=D.troca.filter(o=>casa(o.plate,o.model,o.client,o.seller));
  const km=D.km.filter(c=>{const v=VENDAS.get(fim7(c.chassis));return casa(c.chassis,c.model,c.client,c.seller,c.color,v?.cliente,v?.nf_numero);});
  const semi=D.semi.filter(c=>casa(c.plate,c.model,c.client,c.seller,c.color));
  const nfPend=D.semi.filter(c=>!nfSemiFeita(c)).length,mal=D.semi.filter(c=>c.malote==='pendente');
  const malF=mal.filter(c=>casa(c.plate,c.model,c.client,c.seller));
  const velho=D.caminho.filter(o=>dias(o.createdAtISO)>=7).length;
  const kmFat=D.km.filter(c=>VENDAS.get(fim7(c.chassis))?.nf_numero).length;
  const tile=(id,ic,n,t,sub,cls='')=>`<button class="tlTile ${cls} ${secao===id?'on':''}" data-tl="secao" data-s="${id}"><span class="tlTileN">${ic} ${n}</span><span class="tlTileT">${t}</span>${sub?`<span class="tlTileS">${sub}</span>`:''}</button>`;
  const dt=new Date(Date.now()-3*3600e3),DS=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
  box.innerHTML=`${previa()?`<div class="tlPrevia">👁 <b>Prévia da tela da Tailane</b> — só você está vendo. Ela ainda não tem login. <button data-tl="sair-previa">✕ Sair da prévia</button></div>`:''}
   ${aviso?`<div class="tlAviso ${aviso.tipo}"><span>${esc(aviso.txt)}</span><button data-tl="fecha-aviso">OK, entendi</button></div>`:''}
   <div class="tlTopo"><div><h1>Olá, Tailane 👋</h1><p>${DS[dt.getUTCDay()]}, ${String(dt.getUTCDate()).padStart(2,'0')}/${String(dt.getUTCMonth()+1).padStart(2,'0')} · Estoque, pedidos ao galpão e recebimento</p></div>
    <div class="tlAcoes"><button class="tlBig az" data-tl="pedir">📦 Pedir carro ao galpão</button><button class="tlBig vd" data-tl="receber">📥 Receber carro</button><button class="tlBig cz" data-tl="saida-geral">🚚 Saída / transferência</button></div></div>
   <div class="tlTiles">
    ${tile('tudo','📋','','Ver tudo','')}
    ${tile('caminho','📦',D.caminho.length,'A caminho do galpão',velho?`🚨 ${velho} com 7+ dias`:'',velho?'ruim':'')}
    ${tile('troca','🔁',D.troca.length,'Troca a receber','')}
    ${tile('km','🚗',D.km.length,'0 km na loja',`${kmFat} faturado${kmFat===1?'':'s'}`)}
    ${tile('semi','🚙',D.semi.length,'Seminovos na loja',nfPend?`⏳ ${nfPend} NF pendente${nfPend>1?'s':''}`:'NF em dia ✓',nfPend?'amar':'')}
    ${tile('malote','🗂',mal.length,'Malotes a receber','',mal.length?'amar':'')}
   </div>
   <div class="tlBusca"><input id="tlBusca" placeholder="🔎 Procurar: chassi, placa, cliente, modelo…" value="${esc(busca)}" autocomplete="off">${busca?'<button data-tl="limpa">✕ Limpar</button>':''}</div>
   ${bloco('caminho','📦','Pedidos ao galpão · a caminho',cam.length,htmlCaminho(cam),'<button class="tlMini" data-tl="pedir">📄 PDF para o escritório / pedir</button>')}
   ${bloco('troca','🔁','Carro da troca · a receber',tro.length,htmlTroca(tro))}
   ${bloco('km','🚗','Estoque 0 km · na loja',km.length,htmlKm(km))}
   ${bloco('semi','🚙','Estoque seminovo · na loja',semi.length,htmlSemi(semi))}
   ${bloco('malote','🗂','Malotes da troca · vendedor ainda não entregou',malF.length,htmlMalotes(malF))}`;
 }
 function avisar(txt,tipo='ok'){aviso={txt,tipo};desenhar();window.scrollTo({top:0,behavior:'smooth'});}
 async function signNota(path){const j=await req('/storage/v1/object/sign/azz-nex-vendas-notas/'+path.split('/').map(encodeURIComponent).join('/'),{method:'POST',body:{expiresIn:900}});return AZZ_CONFIG.url+'/storage/v1'+(j.signedURL||j.signedUrl);}
 document.addEventListener('click',async ev=>{
  const b=ev.target.closest('#tailApp [data-tl]');if(!b)return;const a=b.dataset.tl,id=b.dataset.id;
  if(a==='secao'){secao=secao===b.dataset.s?'tudo':b.dataset.s;desenhar();document.getElementById('tl-'+(secao==='tudo'?'caminho':secao))?.scrollIntoView({behavior:'smooth',block:'start'});return;}
  if(a==='limpa'){busca='';desenhar();return;}
  if(a==='fecha-aviso'){aviso=null;desenhar();return;}
  if(a==='sair-previa'){sessionStorage.removeItem('azz-ver-tailane');history.replaceState(null,'',location.pathname+location.search.replace(/[?&]ver=tailane\b/,'').replace(/^&/,'?'));go('inicio');return;}
  if(a==='pedir')return go('pedidos');
  if(a==='receber')return go('receber');
  if(a==='saida-geral')return go('saida');
  if(a==='saida'){if(window.AzzSaida?.abrirCarro)return AzzSaida.abrirCarro(id,b.dataset.tipo);return go('saida');}
  if(a==='ficha'){try{AzzCompact.vehicle(id);}catch{go('estoque');}return;}
  if(a==='nf'){try{AzzNF.open(id);}catch{go('estoque');}return;}
  if(a==='receber-troca'){const o=(db.vuOrders||[]).find(x=>x.remoteId===id);if(window.AzzTroca?.receber&&o)return AzzTroca.receber(o.plate);return go('receber');}
  if(a==='nf-venda'){const w=window.open('','_blank');try{const u=await signNota(b.dataset.path);if(w)w.location=u;else location.href=u;}catch(e){w?.close();avisar('Não consegui abrir a nota: '+e.message,'erro');}return;}
  if(a==='malote'){const c=(db.cars||[]).find(x=>x.remoteId===id);if(!confirm('Confirmar que você RECEBEU o malote do '+(c?.plate||'carro')+' (manual, chave reserva e laudo)?'))return;
   b.disabled=true;try{await rpc('azz_vu_malote_marcar',{p_id:id});if(c)c.malote='entregue';avisar('✅ Malote do '+(c?.plate||'carro')+' marcado como recebido.');}catch(e){b.disabled=false;avisar('Não deu certo: '+e.message,'erro');}return;}
 });
 document.addEventListener('input',ev=>{if(ev.target.id!=='tlBusca')return;busca=ev.target.value;const pos=ev.target.selectionStart;desenhar();const i=document.getElementById('tlBusca');if(i){i.focus();try{i.setSelectionRange(pos,pos);}catch{}}});
 const CSS=`.tlPrevia{background:#1e3a8a;color:#fff;border-radius:14px;padding:12px 16px;margin-bottom:12px;font-size:16px;display:flex;gap:12px;align-items:center;flex-wrap:wrap}.tlPrevia button{margin-left:auto;border:2px solid #fff;background:transparent;color:#fff;border-radius:10px;padding:8px 14px;font-weight:800;cursor:pointer}
 .tlAviso{position:sticky;top:6px;z-index:6;display:flex;gap:12px;align-items:center;border-radius:14px;padding:14px 16px;margin-bottom:12px;font-size:18px;font-weight:800;background:#dcfce7;color:#14532d;border:3px solid #16a34a}.tlAviso.erro{background:#fee2e2;color:#7f1d1d;border-color:#dc2626}.tlAviso button{margin-left:auto;border:0;background:#0b1b2e;color:#fff;border-radius:10px;padding:10px 16px;font-weight:800;font-size:16px;cursor:pointer}
 #tailApp{font-size:16px;color:#0b1b2e}.tlTopo{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;margin-bottom:12px}.tlTopo h1{margin:0;font-size:28px}.tlTopo p{margin:2px 0 0;color:#475569;font-size:16px}
 .tlAcoes{display:flex;flex-wrap:wrap;gap:8px}.tlBig{min-height:56px;padding:0 18px;border:0;border-radius:14px;color:#fff;font-size:17px;font-weight:800;cursor:pointer}.tlBig.az{background:#2563eb}.tlBig.vd{background:#059669}.tlBig.cz{background:#334155}
 .tlTiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:12px}.tlTile{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;background:#fff;border:2px solid #d5dbe3;border-radius:14px;padding:12px;cursor:pointer;font:inherit;color:inherit}
 .tlTile.on{border-color:#0b1b2e;box-shadow:0 0 0 2px #0b1b2e inset}.tlTile.amar{background:#fffbeb;border-color:#f59e0b}.tlTile.ruim{background:#fef2f2;border-color:#dc2626}.tlTileN{font-size:26px;font-weight:900}.tlTileT{font-weight:800}.tlTileS{font-size:14px;color:#475569}
 .tlBusca{display:flex;gap:8px;margin-bottom:12px}.tlBusca input{flex:1;min-height:50px;border:2px solid #94a3b8;border-radius:12px;padding:0 14px;font-size:17px}.tlBusca button{border:0;background:#e2e8f0;border-radius:12px;padding:0 14px;font-weight:800;cursor:pointer}
 .tlBloco{background:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;padding:12px;margin-bottom:12px;scroll-margin-top:70px}.tlBlocoT{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}.tlBlocoT h2{margin:0 0 8px;font-size:20px}.tlN{display:inline-block;min-width:30px;text-align:center;background:#0b1b2e;color:#fff;border-radius:999px;padding:1px 9px;font-size:16px}
 .tlGrade{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:8px}.tlCar{background:#fff;border:2px solid #e2e8f0;border-left:8px solid #16a34a;border-radius:12px;padding:10px 12px}.tlCar.amar{border-left-color:#f59e0b}.tlCar.ruim{border-left-color:#dc2626;background:#fff7f7}
 .tlCarT{font-size:18px;font-weight:900;margin-bottom:4px}.tlCarT small{font-weight:700;color:#475569;font-size:15px}.tlCarL{margin:3px 0;line-height:1.35}.tlCarB{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.tlCarB button{min-height:44px;border:2px solid #0b1b2e;background:#fff;border-radius:10px;padding:0 12px;font-weight:800;font-size:15px;cursor:pointer}
 .tlMini{border:1px solid #94a3b8;background:#fff;border-radius:8px;padding:5px 10px;font-weight:700;cursor:pointer;font-size:14px}.tlOk{color:#15803d;font-weight:800}.tlAm{color:#b45309;font-weight:800}.tlRuim{color:#b91c1c;font-weight:800}.tlMut{color:#64748b}.tlTag{background:#e2e8f0;border-radius:8px;padding:1px 8px;font-weight:700}
 .tlDias{display:inline-block;border-radius:8px;padding:1px 8px;font-weight:800;font-size:14px}.tlDias.g{background:#dcfce7;color:#14532d}.tlDias.a{background:#fef3c7;color:#92400e}.tlDias.v{background:#fee2e2;color:#991b1b}.tlVazio{color:#15803d;font-weight:700;margin:4px 0}
 #tailApp .tlCarB button,#tailApp .tlMini,#tailApp .tlBusca button{color:#0b1b2e!important;background:#fff!important;width:auto!important}#tailApp .tlBusca button{background:#e2e8f0!important}#tailApp .tlTile{color:#0b1b2e!important;width:auto!important}#tailApp .tlAviso button{color:#fff!important;background:#0b1b2e!important;width:auto!important}#tailApp .tlPrevia button{color:#fff!important;background:transparent!important;width:auto!important}`;
 function vigiar(){const box=document.getElementById('tailApp');if(box&&!box.dataset.ok){desenhar();carregarVendas();}}
 function iniciar(){
  if(/[?&]ver=tailane\b/.test(location.search))sessionStorage.setItem('azz-ver-tailane','1');
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  new MutationObserver(vigiar).observe(document.body,{childList:true,subtree:true});vigiar();
  setInterval(()=>{if(!document.hidden&&document.getElementById('tailApp')&&document.activeElement?.id!=='tlBusca'){desenhar();carregarVendas();}},60000);
  // os dados do painel chegam depois da tela: redesenha quando mudam (sem piscar a busca)
  let sig='';setInterval(()=>{if(document.hidden||!document.getElementById('tailApp')||typeof db==='undefined')return;
   const n=[...(db.cars||[]),...(db.orders||[]),...(db.vuOrders||[])].reduce((t,x)=>t+(+x.remoteVersion||0)+(x.status==='recebido'?7:1),0);
   const k=(db.cars||[]).length+'/'+(db.orders||[]).length+'/'+(db.vuOrders||[]).length+'/'+n;
   if(k!==sig){sig=k;if(document.activeElement?.id!=='tlBusca')desenhar();}},2000);
 }
 window.AzzTailane={ativo,previa,desenhar};
 document.readyState==='loading'?document.addEventListener('DOMContentLoaded',iniciar):iniciar();
})();
