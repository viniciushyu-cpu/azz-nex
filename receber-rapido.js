/* AZZ NEX · Receber 0 km — tela rápida com botões (pedido do gerente, 05/12).
   1) toca no carro da fila  2) BRES  3) 📷 foto do chassi  4) Sem avaria / Tem avaria (texto + foto)  5) ✅ Recebido.
   Grava pelo mesmo caminho de antes (operacional.enviarFoto + operacional.receber → azz_teste_v1_receber).
   Seminovo cadastrado à mão continua no formulário antigo (link no fim da tela). */
'use strict';
(function(){
 if(typeof receive!=='function')return;
 const legacyReceive=receive, legacyType=receiveType, legacyFromQueue=window.receiveFromQueue;
 let modo='rapido';
 let tipoRec=null; // 11/12 (gerente): primeiro escolhe 🚗 0 km ou 🔁 Usado
 const usados=()=>(db.vuOrders||[]).filter(o=>o.status==='pedido');
 const novoEstado=()=>({sel:null,busca:'',bres:'',foto:null,fotoUrl:'',avaria:null,desc:'',avFotos:[],enviando:false});
 let st=novoEstado();
 const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const pendentes=()=>(db.orders||[]).filter(o=>o.status==='pedido');
 const pedido=()=>pendentes().find(o=>o.chassis===st.sel);
 const sa=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase();

 receive=function(){
  if(modo==='legado')return legacyReceive();
  setTimeout(pintar,0);
  return `<div class="card rrCard" id="rrBox"></div>`;
 };
 receiveType=function(){
  if(modo==='legado'||document.getElementById('rtype'))return legacyType.apply(this,arguments);
  pintar();
 };
 window.receiveFromQueue=function(key){
  if((db.vuOrders||[]).some(o=>o.plate===key&&o.status==='pedido')){modo='legado';return legacyFromQueue(key);}
  modo='rapido';tipoRec='0km';st=novoEstado();st.sel=key;
  if(go('receber')===false)return;
  pintar();
 };
 const goAntes=go;
 go=function(t){if(t!=='receber'){modo='rapido';tipoRec=null;}return goAntes.apply(this,arguments);};

 function completo(){return !!(pedido()&&st.bres.trim()&&st.foto&&st.avaria&&(st.avaria==='Não'||(st.desc.trim().length>=2&&st.avFotos.length)));}
 function falta(){return !st.bres.trim()?'Falta o BRES.':!st.foto?'Falta a foto do chassi.':!st.avaria?'Marque se tem avaria.':st.avaria==='Sim'&&st.desc.trim().length<2?'Escreva qual é a avaria.':st.avaria==='Sim'&&!st.avFotos.length?'Tire ao menos 1 foto da avaria.':'';}
 function atualizarBotao(){const b=document.querySelector('#rrBox .rrOk');if(b){b.disabled=!completo()||st.enviando;}const f=document.querySelector('#rrBox .rrFalta');if(f)f.textContent=st.enviando?'':falta();}

 function pintar(){
  const box=document.getElementById('rrBox');if(!box)return;
  const lista=pendentes();
  if(st.sel&&!pedido())st.sel=null;
  if(!st.sel&&!tipoRec){
   box.innerHTML=`<div class="rrTopo"><h2>📥 Receber</h2></div><p class="rrSub">O que chegou?</p>
    <div class="srTipos rrTipos"><button type="button" data-rr="tipo" data-v="0km"><span>🚗</span><b>0 km</b><small>${lista.length} aguardando</small></button>
    <button type="button" data-rr="tipo" data-v="usado"><span>🔁</span><b>Usado</b><small>${usados().length} aguardando</small></button></div>`;
   return;
  }
  if(!st.sel&&tipoRec==='usado'){
   const us=usados(),q=sa(st.busca).replace(/[^A-Z0-9]/g,'');
   const cs=us.filter(o=>!q||sa([o.plate,o.model,o.client,o.seller].join(' ')).replace(/[^A-Z0-9 ]/g,'').replace(/ /g,'').includes(q));
   box.innerHTML=`<div class="rrTopo"><button type="button" class="rrTroca" data-rr="tipo" data-v="">← Voltar</button><h2>🔁 Receber usado</h2><span class="rrN">${us.length}</span></div>
    <p class="rrSub">Toque no carro que chegou.</p>
    ${us.length>4?`<input class="rrBusca" data-rr="busca" placeholder="🔎 Placa, modelo ou cliente" value="${e(st.busca)}" autocapitalize="characters">`:''}
    <div class="rrLista">${cs.map(o=>`<button type="button" class="rrCarro" data-rr="usado" data-pl="${e(o.plate)}"><b>${e(o.plate)}</b><span>${e(o.model&&!/^a informar$/i.test(o.model)?o.model:'Modelo a informar')}</span><small>${e([o.color&&!/^a informar$/i.test(o.color)?o.color:'',o.client||'',o.seller?'vend. '+o.seller:''].filter(Boolean).join(' · '))}</small></button>`).join('')||'<p class="rrSub">Nenhum usado esperando chegada.</p>'}</div>`;
   return;
  }
  if(!st.sel){
   const q=sa(st.busca).trim();
   const cs=lista.filter(o=>!q||sa([o.chassis,o.model,o.color,o.version,o.origin].join(' ')).includes(q));
   box.innerHTML=`<div class="rrTopo"><button type="button" class="rrTroca" data-rr="tipo" data-v="">← Voltar</button><h2>🚗 Receber 0 km</h2><span class="rrN">${lista.length}</span></div>
    <p class="rrSub">Toque no carro que chegou.</p>
    ${lista.length>4?`<input class="rrBusca" data-rr="busca" placeholder="🔎 Final do chassi ou modelo" value="${e(st.busca)}" autocapitalize="characters">`:''}
    <div class="rrLista">${cs.map(o=>`<button type="button" class="rrCarro" data-rr="sel" data-ch="${e(o.chassis)}"><b>${e(o.chassis)}</b><span>${e(o.model||'')}${o.version?' · '+e(o.version):''}</span><small>${e(o.color||'')}${o.origin?' · '+e(o.origin):''}</small></button>`).join('')||'<p class="rrSub">Nenhum pedido esperando chegada.</p>'}</div>
    ${role()==='gerente'?'<button type="button" class="rrLink" data-rr="legado">Receber seminovo cadastrado à mão (formulário antigo)</button>':''}`;
   return;
  }
  const o=pedido();
  box.innerHTML=`<div class="rrSel"><div><b>${e(o.chassis)}</b> · ${e(o.model||'')}<br><small>${e(o.color||'')}${o.version?' · '+e(o.version):''}${o.origin?' · '+e(o.origin):''}</small></div><button type="button" class="rrTroca" data-rr="trocar">Trocar</button></div>
   <div class="rrPasso"><span class="rrNum ${st.bres.trim()?'ok':''}">1</span><div><b>BRES</b><input class="rrBres" data-rr="bres" placeholder="Número do BRES" value="${e(st.bres)}" autocomplete="off"></div></div>
   <div class="rrPasso"><span class="rrNum ${st.foto?'ok':''}">2</span><div><b>Foto do chassi</b>
     <label class="rrFotoBt ${st.foto?'ok':''}">${st.foto?'✓ Foto tirada · tirar outra':'📷 Tirar foto do chassi'}<input type="file" accept="image/*" capture="environment" hidden data-rr="foto"></label>
     ${st.fotoUrl?`<img class="rrMini" src="${st.fotoUrl}" alt="Foto do chassi">`:''}</div></div>
   <div class="rrPasso"><span class="rrNum ${st.avaria==='Não'||(st.avaria==='Sim'&&st.desc.trim().length>=2&&st.avFotos.length)?'ok':''}">3</span><div><b>Chegou com avaria?</b>
     <div class="rrBts"><button type="button" data-rr="av" data-v="Não" class="${st.avaria==='Não'?'on verde':''}">✅ Sem avaria</button><button type="button" data-rr="av" data-v="Sim" class="${st.avaria==='Sim'?'on vermelho':''}">⚠️ Tem avaria</button></div>
     ${st.avaria==='Sim'?`<textarea class="rrTxt" data-rr="desc" placeholder="Qual é a avaria? Ex.: risco na porta traseira esquerda">${e(st.desc)}</textarea>
       <label class="rrFotoBt ${st.avFotos.length?'ok':''}">📷 Foto da avaria${st.avFotos.length?` (${st.avFotos.length}) · tirar mais`:''}<input type="file" accept="image/*" capture="environment" hidden data-rr="avfoto"></label>
       ${st.avFotos.length?`<button type="button" class="rrLink" data-rr="limpaAv">Apagar fotos da avaria</button>`:''}`:''}</div></div>
   <button type="button" class="rrOk" data-rr="ok" ${completo()&&!st.enviando?'':'disabled'}>${st.enviando?'Salvando…':'✅ Recebido'}</button>
   <p class="rrFalta">${st.enviando?'':falta()}</p>`;
 }

 document.addEventListener('click',ev=>{
  const b=ev.target.closest('#rrBox [data-rr]');if(!b||b.tagName==='INPUT'||b.tagName==='TEXTAREA')return;
  const a=b.dataset.rr;
  if(a==='tipo'){tipoRec=b.dataset.v||null;st=novoEstado();pintar();return;}
  if(a==='usado'){window.AzzTroca?.receber(b.dataset.pl);return;}
  if(a==='sel'){st=novoEstado();st.sel=b.dataset.ch;pintar();setTimeout(()=>document.querySelector('#rrBox .rrBres')?.focus(),50);return;}
  if(a==='trocar'){if(st.enviando)return;st=novoEstado();pintar();return;}
  if(a==='av'){st.avaria=b.dataset.v;pintar();return;}
  if(a==='limpaAv'){st.avFotos=[];pintar();return;}
  if(a==='legado'){modo='legado';go('receber');return;}
  if(a==='ok')salvar();
 });
 document.addEventListener('input',ev=>{
  const t=ev.target.closest('#rrBox [data-rr]');if(!t)return;
  const a=t.dataset.rr;
  if(a==='busca'){st.busca=t.value;const pos=t.selectionStart;pintar();const n=document.querySelector('#rrBox .rrBusca');if(n){n.focus();try{n.setSelectionRange(pos,pos);}catch{}}return;}
  if(a==='bres'){st.bres=t.value;document.querySelector('#rrBox .rrPasso .rrNum')?.classList.toggle('ok',!!st.bres.trim());atualizarBotao();return;}
  if(a==='desc'){st.desc=t.value;atualizarBotao();return;}
 });
 document.addEventListener('change',ev=>{
  const t=ev.target.closest('#rrBox input[type=file][data-rr]');if(!t)return;
  const f=t.files?.[0];if(!f)return;
  if(t.dataset.rr==='foto'){st.foto=f;try{if(st.fotoUrl)URL.revokeObjectURL(st.fotoUrl);st.fotoUrl=URL.createObjectURL(f);}catch{}}
  else{if(st.avFotos.length>=10){msg('Limite de 10 fotos de avaria.');return;}st.avFotos.push(f);}
  t.value='';pintar();
 });

 async function salvar(){
  const o=pedido();if(!o||st.enviando)return;
  if(!completo()){atualizarBotao();return;}
  st.enviando=true;atualizarBotao();
  const b=document.querySelector('#rrBox .rrOk');if(b)b.textContent='Salvando…';
  const dados={bres:st.bres.trim(),hasDamage:st.avaria==='Sim',details:st.avaria==='Sim'?st.desc.trim():'',foto:st.foto,av:[...st.avFotos]};
  try{
   await operationalAction(async()=>{
    const image=await fetch(await optimizedImage(dados.foto)).then(r=>r.blob());
    const photo=await operacional.enviarFoto(o.remoteId,image);
    const damagePhotos=[];for(const f of dados.av){const blob=await fetch(await optimizedImage(f)).then(r=>r.blob());damagePhotos.push(await operacional.enviarFoto(o.remoteId,blob));}
    await operacional.receber({id:o.remoteId,version:o.remoteVersion,bres:dados.bres,hasDamage:dados.hasDamage,details:dados.details,photo,damagePhotos});
   },{message:'✅ '+o.chassis+' recebido.',next:'inicio'});
  }finally{
   if(!pedido()){st=novoEstado();}else{st.enviando=false;pintar();}
  }
 }

 // Menus "Seminovo troca" e "Allan D-1" saíram do menu (gerente pediu, 05/12). O carro da troca nasce sozinho da venda e é recebido pelo
 // número "Troca a receber" / botão 🔁 Carro da troca; depois fica no estoque como "Recebido, NF pendente".
 const drawAntes=draw;
 draw=function(){const r=drawAntes.apply(this,arguments);try{document.documentElement.classList.toggle('azzGer',role()==='gerente');}catch{}return r;};
 const css=document.createElement('style');css.textContent=`
 #tabs button[onclick*="seminovo_troca"],#tabs button[onclick*="'allan'"]{display:none!important}
 .rrCard{max-width:640px}
 .rrTopo{display:flex;align-items:center;gap:10px}.rrTopo h2{margin:0}.rrN{background:#2758df;color:#fff;border-radius:999px;padding:2px 11px;font-weight:900}
 .rrSub{color:#5b6b82;margin:6px 0 12px}
 .rrBusca,.rrBres,.rrTxt{width:100%;box-sizing:border-box;border:2px solid #cfd7e6;border-radius:12px;padding:12px 14px;font:inherit;font-size:17px;margin:6px 0}
 .rrTxt{min-height:80px;font-size:15px}
 .rrLista{display:grid;gap:10px}
 .rrCarro{display:grid;grid-template-columns:auto 1fr;column-gap:12px;align-items:center;text-align:left;border:2px solid #dfe5ee;background:#fff;border-radius:14px;padding:12px 14px;cursor:pointer;font:inherit;color:#16324f}
 .rrCarro b{grid-row:span 2;font-size:20px;letter-spacing:.03em;color:#2758df}.rrCarro span{font-weight:700}.rrCarro small{color:#5b6b82}
 .rrCarro:hover{border-color:#2758df;background:#f5f8ff}
 .rrSel{display:flex;justify-content:space-between;align-items:center;gap:10px;background:#f5f8ff;border:2px solid #2758df;border-radius:14px;padding:12px 14px;margin-bottom:14px}
 .rrSel b{font-size:20px;color:#2758df}.rrTroca{border:1px solid #cfd7e6;background:#fff;border-radius:10px;padding:8px 12px;font-weight:700;cursor:pointer;color:#16324f;flex:0 0 auto;width:auto;min-height:0}
 .rrPasso{display:grid;grid-template-columns:auto 1fr;gap:12px;padding:12px 0;border-top:1px solid #eef1f5}
 .rrPasso>div>b{font-size:16px}
 .rrNum{width:30px;height:30px;border-radius:50%;background:#e2aa34;color:#fff;display:grid;place-items:center;font-weight:900}.rrNum.ok{background:#16a34a}
 .rrFotoBt{display:inline-block;margin-top:8px;background:#2758df;color:#fff;border-radius:12px;padding:12px 16px;font-weight:800;cursor:pointer}
 .rrFotoBt.ok{background:#16a34a}
 .rrMini{display:block;margin-top:8px;max-width:180px;max-height:120px;border-radius:10px;border:1px solid #dfe5ee}
 .rrBts{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px}
 .rrBts button{border:2px solid #cfd7e6;background:#fff;border-radius:12px;padding:13px 10px;font:inherit;font-weight:800;font-size:16px;cursor:pointer;color:#16324f}
 .rrBts button.on.verde{background:#16a34a;border-color:#16a34a;color:#fff}.rrBts button.on.vermelho{background:#dc2626;border-color:#dc2626;color:#fff}
 .rrOk{width:100%;margin-top:14px;border:0;border-radius:14px;background:#16a34a;color:#fff;font:inherit;font-weight:900;font-size:19px;padding:16px;cursor:pointer}
 .rrOk:disabled{background:#9ca3af;cursor:not-allowed}
 .rrFalta{color:#b45309;font-weight:700;text-align:center;min-height:1em;margin:8px 0 0}
 .rrLink{border:0;background:none;color:#5b6b82;text-decoration:underline;font:inherit;font-size:13px;margin-top:14px;cursor:pointer;padding:0}`;
 document.head.appendChild(css);
})();
