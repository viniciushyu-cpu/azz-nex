/* Fila visível, sequência operacional e câmera. Nenhuma alteração no banco. */
'use strict';
(function(){
 let state=null,seenReceipts=null,seenComplements=null,lastQueueKey='',toastTimer=null;
 const legacyHome=home,legacyReceiveType=receiveType;
 const canReceive=()=>['gerente','allan','alex'].includes(role());
 const canManage=()=>['gerente','allan','secretaria'].includes(role());
 const receiptOrders=s=>[...(s?.orders||[]).map(o=>({...o,type:'novo'})),...(s?.vuOrders||[]).map(o=>({...o,type:'seminovo'}))].filter(o=>o.status==='pedido').sort((a,b)=>String(a.createdAtISO||'').localeCompare(String(b.createdAtISO||''))||String(a.plate||a.chassis).localeCompare(String(b.plate||b.chassis)));
 const complements=s=>(s?.cars||[]).filter(c=>active(c)&&c.type==='novo'&&(!c.saleClass||c.saleClass==='Pendente'));
 const readyStock=s=>(s?.cars||[]).filter(c=>active(c)&&(c.type==='seminovo'||(c.saleClass&&c.saleClass!=='Pendente')));
 const source=()=>state||db;
 const countText=(n,singular,plural)=>n+' '+(n===1?singular:plural);
 const preferenceKey=()=> 'azz_nex_avisos_'+(AZZ_CONFIG.users[document.getElementById('authUser').value]?.id||role());
 function optedIn(){try{return localStorage.getItem(preferenceKey())==='true';}catch{return false;}}
 function tell(text,kind='info'){
  const toast=document.getElementById('flowToast');if(!toast)return;
  toast.dataset.kind=kind;document.getElementById('flowToastText').textContent=text;toast.hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.hidden=true,8500);
 }
 async function nativeNotice(text){
  if(!signedIn||!optedIn()||!('Notification' in window)||Notification.permission!=='granted')return;
  try{
   if('serviceWorker' in navigator){
    let registration=await navigator.serviceWorker.getRegistration();
    if(!registration?.active){await navigator.serviceWorker.register('./sw.js');registration=await navigator.serviceWorker.ready;}
    await registration.showNotification('AZZ NEX • Pendência na operação',{body:text,tag:'azz-nex-pendencias',renotify:true,icon:'./icon-192.png',badge:'./icon-192.png',data:{url:'./painel.html?layout=preview'}});
   }else new Notification('AZZ NEX • Pendência na operação',{body:text,tag:'azz-nex-pendencias'});
  }catch{tell('A fila está atualizada no painel. Este navegador não conseguiu mostrar o aviso no aparelho.');}
 }
 async function enableNotifications(){
  if(!signedIn)return;
  if(!('Notification' in window)){tell('Este navegador não oferece aviso do aparelho. Os avisos continuam ativos neste painel.');return;}
  let permission=Notification.permission;
  if(permission==='default')permission=await Notification.requestPermission();
  if(permission!=='granted'){tell('Os avisos continuam ativos no painel. A permissão para avisos do aparelho não foi concedida.');return;}
  try{localStorage.setItem(preferenceKey(),'true');}catch{}
  decorate();tell('Avisos ativados enquanto o sistema estiver aberto. Com ele fechado, confira a fila ao reabrir.','success');
  const n=role()==='alex'?receiptOrders(source()).length:complements(source()).length;
  if(n)await nativeNotice(countText(n,role()==='alex'?'carro aguarda recebimento.':'cadastro aguarda complementação.',role()==='alex'?'carros aguardam recebimento.':'cadastros aguardam complementação.'));
 }
 function noticeMarkup(){return `<section class="flowNotice" id="flowNotice" hidden><div><strong id="flowNoticeTitle"></strong><span id="flowNoticeDetail"></span></div><button type="button" class="secondary mini" onclick="go('inicio')">Ver fila no painel</button></section>`;}
 const notice=document.createElement('div');notice.id='workflowDock';notice.innerHTML=noticeMarkup();
 const main=document.querySelector('main'),sync=document.querySelector('.syncBar');sync.insertAdjacentElement('afterend',notice);
 const notificationButton=document.createElement('button');notificationButton.type='button';notificationButton.className='secondary mini';notificationButton.id='enableWorkflowNotifications';notificationButton.textContent='Ativar avisos no aparelho';notificationButton.onclick=()=>enableNotifications().catch(()=>tell('Não foi possível ativar avisos neste navegador. A fila permanece visível no painel.'));sync.appendChild(notificationButton);
 const toast=document.createElement('aside');toast.id='flowToast';toast.hidden=true;toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');toast.innerHTML='<span id="flowToastText"></span><button type="button" aria-label="Fechar aviso">×</button>';toast.querySelector('button').onclick=()=>toast.hidden=true;document.body.appendChild(toast);
 function queueCard(order){
  order={...order,chassis:order.plate||order.chassis};
  return `<article class="flowVehicle" data-pending-receipt="${esc(order.chassis)}"><div class="flowVehicleInfo"><span class="flowTag">Aguardando chegada</span><h3>${esc(order.model)} <span>• ${esc(order.color)}</span></h3><p>${order.type==='seminovo'?'Placa':'Chassi'} <strong>${esc(order.chassis)}</strong></p><small>${esc(order.origin||'Origem não informada')} • Pedido por ${esc(order.requestedBy||'Equipe')}<br>${esc(order.createdAt||'')}</small></div>${canReceive()?`<button type="button" class="flowPrimary" data-receive-order="${esc(order.chassis)}" onclick="receiveFromQueue('${esc(order.chassis)}')">Receber este carro →</button>`:'<span class="flowWaiting">Próxima ação: Alex recebe</span>'}</article>`;
 }
 function complementCard(car){return `<article class="flowVehicle" data-pending-complement="${esc(car.chassis)}"><div class="flowVehicleInfo"><span class="flowTag flowTagGood">Recebido em Caxias</span><h3>${esc(car.model)} <span>• ${esc(car.color)}</span></h3><p>Chassi <strong>${esc(car.chassis)}</strong> • BRES ${esc(car.bres||'—')}</p><small>Recebido por ${esc(car.receivedBy||'Equipe')}</small></div>${canManage()?`<button type="button" class="flowPrimary" onclick="complementFromQueue('${esc(car.chassis)}')">Completar cadastro →</button>`:'<span class="flowWaiting">Próxima ação: equipe complementa</span>'}</article>`;}
 function pipeline(s){const pending=receiptOrders(s).length,missing=complements(s).length,ready=readyStock(s).length;return `<section class="flowPipeline" aria-label="Etapas da operação"><div class="flowStep"><span>01 · PEDIDO</span><strong>Solicitar ao galpão</strong>${canManage()?'<button type="button" class="secondary" onclick="go(\'pedidos\')">Pedir um carro</button>':'<small>Gerente / Allan / secretaria</small>'}</div><div class="flowStep"><span>02 · RECEBIMENTO</span><strong>${pending} a receber</strong><small>Alex registra chegada, foto e BRES</small></div><div class="flowStep"><span>03 · COMPLEMENTO</span><strong>${missing} a complementar</strong><small>Equipe classifica e vincula venda</small></div><div class="flowStep"><span>04 · ESTOQUE</span><strong>${ready} complementado(s)</strong><button type="button" class="secondary" onclick="go('estoque')">Consultar estoque →</button></div></section>`;}
 function homeMarkup(s){
  if(role()!=='alex'&&window.AzzCompact)return window.AzzCompact.home(s);
  const pending=receiptOrders(s),missing=complements(s),isAlex=role()==='alex';
  const receiptSection=`<section class="flowQueue" aria-labelledby="receiptsHeading"><div class="flowQueueHeading"><div><span class="flowEyebrow">PEDIDO ENVIADO → ALEX RECEBE</span><h2 id="receiptsHeading">Carros para receber <span class="flowCount" data-receipt-count>${pending.length}</span></h2></div></div><div id="pendingReceiptsList">${pending.length?pending.map(queueCard).join(''):'<div class="flowEmpty"><strong>Nenhum carro aguardando recebimento.</strong><p>Assim que um novo pedido for cadastrado, ele aparecerá aqui automaticamente.</p></div>'}</div></section>`;
  const complementSection=`<section class="flowQueue" aria-labelledby="complementsHeading"><div class="flowQueueHeading"><div><span class="flowEyebrow">ALEX RECEBEU → EQUIPE COMPLEMENTA</span><h2 id="complementsHeading">Recebidos para complementar <span class="flowCount" data-complement-count>${missing.length}</span></h2></div></div><div id="pendingComplementsList">${missing.length?missing.map(complementCard).join(''):'<div class="flowEmpty"><strong>Nenhum complemento pendente.</strong><p>Os veículos recebidos por Alex entram nesta fila.</p></div>'}</div></section>`;
  return `<section class="workflowHome"><section class="dashboardIntro flowIntro"><div><p class="flowEyebrow">${isAlex?'PAINEL DO RECEBIMENTO':'OPERAÇÃO EM SEQUÊNCIA'}</p><h1>${isAlex?'Sua fila de recebimentos.':'Cada carro na próxima etapa.'}</h1><p>${isAlex?'Os carros pedidos aparecem abaixo. Toque no veículo para receber.':'Pedido → recebimento com foto e BRES → complemento → estoque.'}</p></div>${canManage()?'<button type="button" class="flowPrimary" onclick="go(\'pedidos\')">+ Pedir carro</button>':''}</section>${isAlex?receiptSection+(missing.length?complementSection:''):complementSection+receiptSection}${pipeline(s)}<details class="flowOtherModules"><summary>Outros atalhos e módulos da versão aprovada</summary>${legacyHome()}</details></section>`;
 }
 home=()=>homeMarkup(source());
 function decorate(){
  if(!signedIn)return;
  const s=source(),pending=receiptOrders(s).filter(o=>o.type==='novo').length,missing=complements(s).length;
  const count=role()==='alex'?pending:missing;
  document.title=(count?'('+count+') ':'')+'AZZ NEX • Operação';
  const n=document.getElementById('flowNotice');n.hidden=count===0;
  document.getElementById('flowNoticeTitle').textContent=role()==='alex'?countText(pending,'carro aguardando recebimento','carros aguardando recebimento'):countText(missing,'carro recebido para complementar','carros recebidos para complementar');
  document.getElementById('flowNoticeDetail').textContent=role()==='alex'?'Os pedidos ficam visíveis na sua fila inicial.':'O recebimento já foi confirmado. Continue o cadastro.';
  notificationButton.textContent=optedIn()&&'Notification' in window&&Notification.permission==='granted'?'Avisos do aparelho ativados':'Ativar avisos no aparelho';
  document.querySelectorAll('#tabs button').forEach(button=>{
   const key=button.getAttribute('onclick');let badge=button.querySelector('.flowNavBadge');
   const n=key?.includes("'receber'")?pending:key?.includes("'complementar'")?missing:0;
   if(n){if(!badge){badge=document.createElement('span');badge.className='flowNavBadge';button.appendChild(badge);}badge.textContent=n;badge.setAttribute('aria-label',n+' pendente(s)');}
   else badge?.remove();
  });
 }
 function update(snapshot){
  state=snapshot;
  const currentReceipts=new Set(receiptOrders(snapshot).map(o=>o.remoteId||o.chassis));
  const currentComplements=new Set(complements(snapshot).map(o=>o.remoteId||o.chassis));
  const freshReceipts=seenReceipts?[...currentReceipts].filter(key=>!seenReceipts.has(key)):[];
  const freshComplements=seenComplements?[...currentComplements].filter(key=>!seenComplements.has(key)):[];
  // Só cresce na sessão: uma consulta atrasada não deve notificar o mesmo pedido de novo.
  if(!seenReceipts)seenReceipts=new Set();currentReceipts.forEach(key=>seenReceipts.add(key));
  if(!seenComplements)seenComplements=new Set();currentComplements.forEach(key=>seenComplements.add(key));
  const fresh=role()==='alex'?freshReceipts:freshComplements;
  if(fresh.length){const text=role()==='alex'?countText(fresh.length,'novo carro para receber.','novos carros para receber.'):countText(fresh.length,'carro recebido aguarda seu complemento.','carros recebidos aguardam seu complemento.');tell(text);void nativeNotice(text);}
  const key=JSON.stringify([receiptOrders(snapshot),complements(snapshot),readyStock(snapshot).map(c=>c.chassis)]);
  if(signedIn&&tab==='inicio'&&!formDirty&&!document.querySelector('#vehicleDialog[open]')&&key!==lastQueueKey){if(role()!=='alex'&&window.AzzCompact)window.AzzCompact.redrawHome(snapshot);else $('app').innerHTML=homeMarkup(snapshot);lastQueueKey=key;}
  decorate();
 }
 window.receiveFromQueue=function(key){
  if(!canReceive())return msg('Recebimento reservado à equipe responsável.');
  if(go('receber')===false)return;
  const vu=db.vuOrders.find(o=>o.plate===key&&o.status==='pedido');if(vu){document.getElementById('rtype').value='seminovo';receiveType();selectVU(key);document.getElementById('class')?.focus();return;}
  if(!db.orders.some(o=>o.chassis===key&&o.status==='pedido'))return msg('Este pedido já foi recebido ou não está mais disponível.');
  selectOrder(key);document.getElementById('bres')?.focus();
 };
 window.complementFromQueue=function(key){if(!canManage())return msg('Complementação reservada à equipe administrativa.');if(go('complementar')===false)return;openComplement(key);};
 receiveType=function(){
  legacyReceiveType();
  const input=document.getElementById('recvphoto');if(!input)return;
  input.setAttribute('capture','environment');input.classList.add('flowHiddenFile');
  const actions=document.createElement('div');actions.className='flowCameraActions';actions.innerHTML='<button type="button" class="flowPrimary" id="takeReceiptPhoto" aria-controls="recvphoto">Abrir câmera · tirar foto</button><button type="button" class="secondary" id="chooseReceiptPhoto">Escolher foto da galeria</button><small>A câmera traseira é solicitada nos celulares compatíveis. Confira a imagem antes de confirmar.</small>';
  input.insertAdjacentElement('beforebegin',actions);
  const openFile=capture=>{formDirty=true;editCounter++;if(capture)input.setAttribute('capture','environment');else input.removeAttribute('capture');input.click();};
  document.getElementById('takeReceiptPhoto').onclick=()=>openFile(true);
  document.getElementById('chooseReceiptPhoto').onclick=()=>openFile(false);
  input.addEventListener('change',()=>input.setAttribute('capture','environment'));
  if(val('rtype')==='novo'){
   const extra=document.getElementById('extraPhotos');extra.setAttribute('aria-label','Selecionar fotos de avarias da galeria');
   const damageCamera=document.createElement('input');damageCamera.type='file';damageCamera.accept='image/*';damageCamera.setAttribute('capture','environment');damageCamera.id='damageCamera';damageCamera.className='flowHiddenFile';
   const damageButton=document.createElement('button');damageButton.type='button';damageButton.className='flowPrimary';damageButton.id='takeDamagePhoto';damageButton.textContent='Abrir câmera · fotografar avaria';damageButton.onclick=()=>{formDirty=true;editCounter++;damageCamera.click();};
   extra.insertAdjacentElement('beforebegin',damageButton);damageButton.insertAdjacentElement('afterend',damageCamera);
   damageCamera.onchange=()=>{const f=damageCamera.files?.[0];if(!f)return;if(damageFiles.length>=10){msg('Limite de 10 fotos de avaria. Exclua uma antes de tirar outra.');damageCamera.value='';return;}damageFiles.push(f);damageCamera.value='';renderDamagePhotos();formDirty=true;editCounter++;};
  }
 };
 const oldPreviewDamage=previewDamagePhotos;
 previewDamagePhotos=function(){
  const input=document.getElementById('extraPhotos'),files=Array.from(input?.files||[]);
  if(damageFiles.length+files.length>10){msg('Selecione no máximo 10 fotos de avaria no total.');input.value='';return;}
  damageFiles.push(...files);input.value='';renderDamagePhotos();
 };
 function reset(){state=null;seenReceipts=null;seenComplements=null;lastQueueKey='';document.title='AZZ NEX';document.getElementById('flowNotice').hidden=true;toast.hidden=true;clearTimeout(toastTimer);if('serviceWorker' in navigator)navigator.serviceWorker.getRegistration().then(r=>r?.getNotifications?.({tag:'azz-nex-pendencias'})).then(items=>items?.forEach(item=>item.close())).catch(()=>{});}
 if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',event=>{if(event.data?.type==='AZZ_NEX_OPEN_QUEUE'&&signedIn)go('inicio');});
 const drawBeforeWorkflow=draw;
 draw=function(){drawBeforeWorkflow();decorate();};
 window.AzzWorkflow={update,decorate,tell,reset,enableNotifications};
})();
