/* AZZ NEX · Saída rápida (pedido do gerente, 11/12): baixa de carro enviado ao Galpão, Campo Grande, Barra ou outra loja.
   1) 🚗 0 km ou 🔁 Usado  2) chassi (0 km) ou placa (usado) → o carro aparece com modelo e cor  3) destino em botões
   4) 📷 foto do carro (obrigatória; usado sem nota também pede a foto da NF)  5) ✅ Confirmar saída → sai do estoque.
   Grava com operacional.enviarFoto + RPC azz_saida_rapida (que usa azz_teste_v2_sair, motivo "transferido").
   Entrega ao cliente continua pelo Levy / formulário antigo (link no fim). */
'use strict';
(function(){
 if(typeof exitpage!=='function')return;
 const legado=exitpage;
 const FIXOS=['Galpão Pirangi','Campo Grande','Barra'];
 let modo='rapido';
 const novo=()=>({tipo:null,busca:'',sel:null,destino:'',outro:'',foto:null,fotoUrl:'',nf:null,nfUrl:'',semFoto:false,enviando:false});
 let st=novo();
 const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const sa=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase();
 const lim=t=>sa(t).replace(/[^A-Z0-9]/g,'');
 const estoque=tipo=>(db.cars||[]).filter(c=>active(c)&&c.type===tipo);
 const carro=()=>st.sel?(db.cars||[]).find(c=>c.remoteId===st.sel&&active(c)):null;
 const destinos=()=>[...FIXOS,...(db.destinos||[]).filter(d=>!FIXOS.some(f=>lim(f)===lim(d)))];
 const destinoFinal=()=>st.destino==='__outro'?st.outro.trim():st.destino;
 const ehLevy=()=>document.getElementById('role')?.value==='entregador';
 const ehGerente=()=>document.getElementById('role')?.value==='gerente';
 const precisaNF=c=>c&&c.type==='seminovo'&&!(c.nfphoto||c.hasNFPhoto);

 exitpage=function(){
  if(modo==='legado')return legado();
  setTimeout(pintar,0);
  return `<div class="card rrCard srCard"><h2>Saída do estoque</h2><div id="srBox"></div></div>`;
 };
 const goAntes=go;
 go=function(t){if(t!=='saida'){modo='rapido';st=novo();}return goAntes.apply(this,arguments);};

 function falta(){
  const c=carro();if(!c)return 'Escolha o carro.';
  if(c.deliveryAt)return 'Este carro tem entrega agendada. Resolva o agendamento antes.';
  if(!destinoFinal()||destinoFinal().length<2)return 'Escolha para onde vai.';
  if(!st.foto&&!(st.semFoto&&ehGerente()))return 'Falta a foto do carro.';
  // Levy não enxerga os anexos: para ele a foto da NF é opcional (o servidor confere se a nota já existe)
  if(precisaNF(c)&&!st.nf&&!ehLevy())return 'Usado sem nota: tire a foto da nota fiscal.';
  return '';
 }
 function atualizar(){const b=document.querySelector('#srBox .rrOk');if(b)b.disabled=!!falta()||st.enviando;const f=document.querySelector('#srBox .rrFalta');if(f)f.textContent=st.enviando?'':falta();}

 function pintar(){
  const box=document.getElementById('srBox');if(!box)return;
  if(st.sel&&!carro())st.sel=null;
  if(!st.tipo){
   const n0=estoque('novo').length,nu=estoque('seminovo').length;
   box.innerHTML=`<p class="rrSub">O carro vai sair para o galpão ou outra loja. É 0 km ou usado?</p>
    <div class="srTipos"><button type="button" data-sr="tipo" data-v="novo"><span>🚗</span><b>0 km</b><small>${n0} no estoque</small></button>
    <button type="button" data-sr="tipo" data-v="seminovo"><span>🔁</span><b>Usado</b><small>${nu} no estoque</small></button></div>
    <button type="button" class="rrLink" data-sr="legado">Entrega ao cliente ou outro caso (formulário antigo)</button>`;
   return;
  }
  const ehNovo=st.tipo==='novo';
  if(!st.sel){
   const q=lim(st.busca);
   const lista=estoque(st.tipo).filter(c=>!q||lim(ehNovo?c.chassis:c.plate).includes(q)||lim(c.model).includes(q))
    .sort((a,b)=>String(a.model).localeCompare(String(b.model)));
   box.innerHTML=`<div class="srVolta"><button type="button" class="rrTroca" data-sr="voltaTipo">← Voltar</button><b>${ehNovo?'🚗 Saída de 0 km':'🔁 Saída de usado'}</b></div>
    <input class="rrBusca" data-sr="busca" placeholder="${ehNovo?'Digite o chassi (ou o final dele)':'Digite a placa'}" value="${e(st.busca)}" autocapitalize="characters" autocomplete="off" spellcheck="false">
    <div class="rrLista">${lista.map(c=>`<button type="button" class="rrCarro" data-sr="sel" data-id="${e(c.remoteId)}"><b>${e(ehNovo?c.chassis:c.plate)}</b><span>${e(c.model||'')}</span><small>${e(c.color||'')}${c.deliveryAt?' · ⚠ entrega agendada':''}</small></button>`).join('')||`<p class="rrSub">Nenhum ${ehNovo?'0 km':'usado'} no estoque com “${e(st.busca)}”.</p>`}</div>`;
   return;
  }
  const c=carro(),ds=destinos(),fd=destinoFinal(),nf=precisaNF(c);
  box.innerHTML=`<div class="rrSel"><div><b>${e(ehNovo?c.chassis:c.plate)}</b> · ${e(c.model||'')}<br><small>${e(c.color||'')} · ${ehNovo?'0 km':'Usado'}${c.client?' · '+e(c.client):''}</small></div><button type="button" class="rrTroca" data-sr="trocar">Trocar</button></div>
   ${c.deliveryAt?'<p class="srAviso">⚠ Este carro tem entrega agendada. Cancele ou reagende a entrega antes de dar a saída.</p>':''}
   <div class="rrPasso"><span class="rrNum ${fd.length>=2?'ok':''}">1</span><div><b>Para onde vai?</b>
    <div class="srDest">${ds.map(d=>`<button type="button" data-sr="dest" data-v="${e(d)}" class="${st.destino===d?'on':''}">${/galp/i.test(d)?'🏭':'🏪'} ${e(d)}</button>`).join('')}<button type="button" data-sr="dest" data-v="__outro" class="${st.destino==='__outro'?'on':''}">✏️ Outro</button></div>
    ${st.destino==='__outro'?`<input class="rrBres" data-sr="outro" placeholder="Nome da loja ou lugar" value="${e(st.outro)}" maxlength="100">`:''}</div></div>
   <div class="rrPasso"><span class="rrNum ${st.foto||(st.semFoto&&ehGerente())?'ok':''}">2</span><div><b>Foto do carro</b>
    ${st.semFoto&&ehGerente()?`<p class="srSem">📵 Sem foto (só gerente) <button type="button" class="rrTroca" data-sr="comFoto">Voltar a pedir foto</button></p>`:`
    <label class="rrFotoBt ${st.foto?'ok':''}">${st.foto?'✓ Foto tirada · tirar outra':'📷 Tirar foto do carro'}<input type="file" accept="image/jpeg,image/png,image/webp,image/*" capture="environment" hidden data-sr="foto"></label>
    ${st.foto?`<button type="button" class="srExcluir" data-sr="tiraFoto">🗑 Excluir foto</button>`:''}
    ${st.fotoUrl?`<img class="rrMini" src="${st.fotoUrl}" alt="Foto do carro">`:''}
    ${ehGerente()&&!st.foto?`<button type="button" class="rrLink srSemBt" data-sr="semFoto">Enviar sem foto (só gerente)</button>`:''}`}</div></div>
   ${nf?`<div class="rrPasso"><span class="rrNum ${st.nf?'ok':''}">3</span><div><b>Foto da nota fiscal</b><br><small>${ehLevy()?'Se a nota de transferência estiver no carro, fotografe. Se o sistema já tiver a nota, pode confirmar sem.':'Este usado ainda não tem a nota de transferência no sistema.'}</small>
    <label class="rrFotoBt ${st.nf?'ok':''}">${st.nf?'✓ Nota fotografada · tirar outra':'📷 Foto da nota fiscal'}<input type="file" accept="image/jpeg,image/png,image/webp,image/*" capture="environment" hidden data-sr="nf"></label>
    ${st.nf?`<button type="button" class="srExcluir" data-sr="tiraNf">🗑 Excluir foto</button>`:''}${st.nfUrl?`<img class="rrMini" src="${st.nfUrl}" alt="Foto da nota">`:''}</div></div>`:''}
   <button type="button" class="rrOk" data-sr="ok" ${falta()||st.enviando?'disabled':''}>${st.enviando?'Salvando…':'✅ Confirmar saída'+(fd?' para '+e(fd):'')}</button>
   <p class="rrFalta">${st.enviando?'':falta()}</p>`;
 }

 document.addEventListener('click',ev=>{
  const b=ev.target.closest('#srBox [data-sr]');if(!b||b.tagName==='INPUT')return;
  const a=b.dataset.sr;if(st.enviando&&a!=='legado')return;
  if(a==='tipo'){st=novo();st.tipo=b.dataset.v;pintar();setTimeout(()=>document.querySelector('#srBox .rrBusca')?.focus(),50);return;}
  if(a==='voltaTipo'){st=novo();pintar();return;}
  if(a==='sel'){const t=st.tipo;st=novo();st.tipo=t;st.sel=b.dataset.id;pintar();return;}
  if(a==='trocar'){const t=st.tipo;st=novo();st.tipo=t;pintar();return;}
  if(a==='dest'){st.destino=b.dataset.v;pintar();if(st.destino==='__outro')setTimeout(()=>document.querySelector('#srBox [data-sr=outro]')?.focus(),50);return;}
  if(a==='tiraFoto'){try{if(st.fotoUrl)URL.revokeObjectURL(st.fotoUrl);}catch{}st.foto=null;st.fotoUrl='';pintar();return;}
  if(a==='tiraNf'){try{if(st.nfUrl)URL.revokeObjectURL(st.nfUrl);}catch{}st.nf=null;st.nfUrl='';pintar();return;}
  if(a==='semFoto'){if(ehGerente()){st.semFoto=true;st.foto=null;st.fotoUrl='';}pintar();return;}
  if(a==='comFoto'){st.semFoto=false;pintar();return;}
  if(a==='legado'){modo='legado';draw();return;}
  if(a==='ok')salvar();
 });
 document.addEventListener('input',ev=>{
  const t=ev.target.closest('#srBox [data-sr]');if(!t)return;
  if(t.dataset.sr==='busca'){
   st.busca=t.value;
   // chassi completo (7+) ou placa completa que bate com 1 carro só → já abre o carro
   const q=lim(st.busca),ehNovo=st.tipo==='novo';
   if(q.length>=7){const m=estoque(st.tipo).filter(c=>ehNovo?lim(c.chassis).endsWith(q)||lim(c.chassis)===q:lim(c.plate)===q);if(m.length===1){st.sel=m[0].remoteId;pintar();return;}}
   const pos=t.selectionStart;pintar();const n=document.querySelector('#srBox .rrBusca');if(n){n.focus();try{n.setSelectionRange(pos,pos);}catch{}}return;
  }
  if(t.dataset.sr==='outro'){st.outro=t.value;document.querySelector('#srBox .rrPasso .rrNum')?.classList.toggle('ok',destinoFinal().length>=2);atualizar();const ok=document.querySelector('#srBox .rrOk');if(ok&&!st.enviando)ok.textContent='✅ Confirmar saída'+(destinoFinal()?' para '+destinoFinal():'');}
 });
 document.addEventListener('change',ev=>{
  const t=ev.target.closest('#srBox input[type=file][data-sr]');if(!t)return;
  const f=t.files?.[0],qual=t.dataset.sr;t.value='';if(!f)return;
  // 11/12: arquivo que não é foto (PDF, HEIC do iPhone no PC…) travava no "Selecione uma imagem" — confere antes de aceitar
  fotoValida(f).then(ok=>{
   if(!ok){msg('Esse arquivo não é uma foto que o sistema consegue abrir. Use JPG ou PNG (no celular, tire pela câmera).');return;}
   const url=URL.createObjectURL(f);
   if(qual==='foto'){try{if(st.fotoUrl)URL.revokeObjectURL(st.fotoUrl);}catch{}st.foto=f;st.fotoUrl=url;st.semFoto=false;}
   else{try{if(st.nfUrl)URL.revokeObjectURL(st.nfUrl);}catch{}st.nf=f;st.nfUrl=url;}
   pintar();
  });
 });

 function fotoValida(f){
  if(!f||!/^image\/(jpeg|png|webp)$/i.test(f.type||'')&&!/\.(jpe?g|png|webp)$/i.test(f.name||''))return Promise.resolve(false);
  if(f.size>15000000)return Promise.resolve(false);
  return new Promise(ok=>{const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{URL.revokeObjectURL(u);ok(true);};i.onerror=()=>{URL.revokeObjectURL(u);ok(false);};i.src=u;});
 }
 function sessao(){try{return JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');}catch{return null;}}
 async function rpc(nome,args){let ss=sessao();if(!ss?.access_token)throw Error('Entre de novo no AZZ NEX.');if(ss.expires_at&&Date.now()>ss.expires_at-60000&&typeof operacional!=='undefined'){try{await operacional.capacidades({force:true});}catch{}ss=sessao()||ss;}
  const r=await fetch(AZZ_CONFIG.url+'/rest/v1/rpc/'+nome,{method:'POST',headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+ss.access_token,'Content-Type':'application/json'},body:JSON.stringify(args||{})});const j=await r.json().catch(()=>null);if(!r.ok)throw Error(j?.message||'Não deu certo.');return j;}
 const blob=async f=>fetch(await optimizedImage(f)).then(r=>r.blob());

 async function salvar(){
  const c=carro();if(!c||st.enviando||falta()){atualizar();return;}
  const destino=destinoFinal(),nome=c.type==='novo'?c.chassis:c.plate;
  if(!confirm(`Confirmar a saída de ${nome} (${c.model||''}) para ${destino}?\nO carro sai do estoque e fica no histórico.`))return;
  st.enviando=true;pintar();
  const dados={foto:st.semFoto&&ehGerente()?null:st.foto,nf:precisaNF(c)?st.nf:null};
  try{
   await operationalAction(async()=>{
    const foto=dados.foto?await operacional.enviarFoto(c.remoteId,await blob(dados.foto)):null;
    const nf=dados.nf?await operacional.enviarFoto(c.remoteId,await blob(dados.nf)):null;
    await rpc('azz_saida_rapida',{p_tipo:c.type,p_id:c.remoteId,p_versao:c.remoteVersion,p_destino:destino,p_foto_carro:foto,p_foto_nf:nf});
   },{message:'✅ '+nome+' saiu do estoque para '+destino+'.',next:'inicio'});
  }finally{
   if(!carro())st=novo();else st.enviando=false;
   pintar();
  }
 }

 // Tela do Levy (11/12): mesma saída dentro do app dele (levy.js → tela 'saida' com #srBox)
 window.AzzSaida={pintar,limpar(){modo='rapido';st=novo();},
  // 16/12 (gerente): a busca "Onde está?" abre a saída já com o carro escolhido
  abrirCarro(id,tipo){modo='rapido';st=novo();st.tipo=tipo==='seminovo'?'seminovo':'novo';st.sel=id;if(typeof go==='function')go('saida');setTimeout(pintar,30);}};
 const css=document.createElement('style');css.textContent=`
 .srTipos{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:6px 0 4px}
 .srTipos button{display:grid;justify-items:center;gap:4px;border:2px solid #cfd7e6;background:#fff;border-radius:16px;padding:20px 10px;font:inherit;color:#16324f;cursor:pointer}
 .srTipos button span{font-size:34px}.srTipos button b{font-size:20px}.srTipos button small{color:#5b6b82}
 .srTipos button:hover{border-color:#2758df;background:#f5f8ff}
 .srVolta{display:flex;align-items:center;gap:10px;margin-bottom:6px}.srVolta b{font-size:17px}
 .srDest{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-top:8px}
 .srDest button{border:2px solid #cfd7e6;background:#fff;border-radius:12px;padding:13px 10px;font:inherit;font-weight:800;font-size:15px;cursor:pointer;color:#16324f}
 .srDest button.on{background:#2758df;border-color:#2758df;color:#fff}
 .srExcluir{display:inline-block;margin:8px 0 0 8px;border:1px solid #fca5a5;background:#fff;color:#b91c1c;border-radius:12px;padding:11px 14px;font:inherit;font-weight:800;cursor:pointer}
 .srSem{margin:8px 0 0;font-weight:800;color:#8a5a00;display:flex;gap:10px;align-items:center;flex-wrap:wrap}.srSemBt{display:block}
 .srAviso{background:#fff4d6;color:#8a5a00;border-radius:12px;padding:10px 12px;font-weight:700}`;
 document.head.appendChild(css);
})();
