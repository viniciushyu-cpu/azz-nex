/* Gravações de movimentação via RPC; nunca simula baixa no armazenamento local. */
'use strict';
(function(){
 const missing='Saídas e seminovos precisam da atualização 2 no Supabase. O gestor deve executar a atualização na página Ativar movimentações e atualizar o painel.';
 async function requireV2(){const c=await operacional.capacidades({force:true});if(c.versao<2)throw Error(missing);}
 const imageBlob=async file=>fetch(await optimizedImage(file)).then(r=>r.blob());
 async function uploadImage(c,input){return input?operacional.enviarFoto(c.remoteId,await imageBlob(input)):null;}
 registerVU=function(){
  const order={plate:val('vuOrderPlate').toUpperCase().replace(/[^A-Z0-9]/g,''),model:val('vuOrderModel'),color:val('vuOrderColor'),origin:val('vuOrderOrigin')};
  if(!/^[A-Z]{3}(?:[0-9][A-Z][0-9]{2}|[0-9]{4})$/.test(order.plate))return msg('Informe uma placa válida.');
  if(order.model.length<2||order.color.length<2)return msg('Informe modelo e cor.');
  if(db.vuOrders.some(o=>o.plate===order.plate))return msg('Placa já cadastrada.');
  return operationalAction(async()=>{await requireV2();await operacional.criarVU(order);},{message:'Seminovo '+order.plate+' cadastrado. Ele já aparece na fila do Alex.',next:'inicio'});
 };
 const zeroReceipt=saveReceive;
 saveReceive=function(used){
  if(!used)return zeroReceipt(false);
  const entry=db.vuOrders.find(o=>o.plate===val('plate').toUpperCase()&&o.status==='pedido');
  if(!entry)return msg('Selecione um seminovo cadastrado e ainda não recebido.');
  const file=$('recvphoto')?.files?.[0],condition=document.querySelector('input[name="hasDamage"]:checked')?.value,details=val('details'),photos=[...damageFiles];
  if(!file||!condition||details.length<2)return msg('Informe a foto do veículo, a condição e as observações.');
  if(condition==='Sim'&&!photos.length)return msg('Fotografe a avaria antes de confirmar.');
  const checklist={},keys=['spare','manual','electric','estepe','kit','mainkey','documents'];
  for(const key of keys){checklist[key]=val(key);if(!checklist[key])return msg('Preencha todos os itens da conferência.');}
  checklist.charger=checklist.electric==='Sim'?val('charger'):'Não se aplica';checklist.reasons={};
  if(checklist.electric==='Sim'&&!checklist.charger)return msg('Informe a condição do carregador.');
  for(const key of [...keys,'charger'])if(['Não possui','Ausente','Pendentes'].includes(checklist[key])){const reason=val('reason_'+key),authorized=val('auth_'+key);if(reason.length<2||!authorized)return msg('Justifique o item ausente e informe o responsável.');checklist.reasons[key]={reason,authorized};}
  const receipt={id:entry.remoteId,version:entry.remoteVersion,class:val('class'),checklist,hasDamage:condition==='Sim',details};
  return operationalAction(async()=>{await requireV2();receipt.photo=await uploadImage(entry,file);receipt.photos=[];for(const photo of photos)receipt.photos.push(await uploadImage(entry,photo));await operacional.receberVU(receipt);},{message:'Seminovo '+entry.plate+' recebido e disponível no estoque.',next:'inicio'});
 };
 const originalReceiveType=receiveType;
 receiveType=function(){
  originalReceiveType();if(val('rtype')!=='seminovo')return;
  $('model').readOnly=true;$('color').readOnly=true;
  const details=$('details'),label=details.previousElementSibling;label.textContent='Observações do recebimento (obrigatório)';
  const condition=document.createElement('div');condition.innerHTML='<label>Existe avaria no seminovo?</label><div class="row"><label class="radio-option"><input type="radio" name="hasDamage" value="Sim"> Sim</label><label class="radio-option"><input type="radio" name="hasDamage" value="Não"> Não</label></div>';label.insertAdjacentElement('beforebegin',condition);
  const extras=$('extraPhotos');extras.setAttribute('onchange','previewDamagePhotos()');
  const camera=document.createElement('input');camera.id='damageCamera';camera.type='file';camera.accept='image/*';camera.setAttribute('capture','environment');camera.className='flowHiddenFile';
  const button=document.createElement('button');button.type='button';button.id='takeDamagePhoto';button.className='flowPrimary';button.textContent='Abrir câmera · foto adicional / avaria';button.onclick=()=>{formDirty=true;editCounter++;camera.click();};
  extras.insertAdjacentElement('beforebegin',button);button.insertAdjacentElement('afterend',camera);
  const preview=document.createElement('div');preview.id='previewDamagePhotos';preview.className='gallery';extras.insertAdjacentElement('afterend',preview);
  camera.onchange=()=>{const file=camera.files?.[0];if(!file)return;if(damageFiles.length>=10){msg('Limite de 10 fotos adicionais.');camera.value='';return;}damageFiles.push(file);camera.value='';renderDamagePhotos();formDirty=true;editCounter++;};
  const note=extras.nextElementSibling?.nextElementSibling;if(note?.tagName==='P')note.textContent='Até 10 fotos. Quando houver avaria, anexe ao menos uma foto dela.';
 };
 async function exitVehicle(c,reason,destination,file){
  if(!c||!active(c))return msg('Selecione um veículo do estoque ativo.');
  if(c.deliveryAt)return msg('Existe entrega agendada. Resolva o agendamento antes de registrar a saída.');
  if(!['transferido','entregue'].includes(reason))return msg('Selecione transferência ou entrega ao cliente.');
  if(reason==='transferido'&&(destination.length<2||['caxias','cliente'].includes(destination.toLowerCase())))return msg('Informe outro destino para a transferência.');
  if(c.type==='seminovo'&&reason==='transferido'&&!file&&!(c.nfphoto||c.hasNFPhoto))return msg('Anexe a foto da nota fiscal para transferir o seminovo.');
  if(!confirm('Confirmar '+(reason==='entregue'?'entrega ao cliente':'transferência para '+destination)+' de '+(c.plate||c.chassis)+'? O veículo sairá do estoque ativo e ficará no histórico.'))return;
  const request={type:c.type,id:c.remoteId,version:c.remoteVersion,reason,destination};
  return operationalAction(async()=>{await requireV2();request.photo=await uploadImage(c,file);await operacional.sairVeiculo(request);},{message:'Saída de '+(c.plate||c.chassis)+' confirmada no servidor. Estoque e histórico atualizados.',next:'inicio'});
 }
 confirmStockExit=function(id){return exitVehicle(findcar(id),val('exitReason_'+id),val('exitOther_'+id)||val('exitDest_'+id),$('exitNF_'+id)?.files?.[0]);};
 exitpage=function(){const list=db.cars.filter(active);return `<section class="card"><h2>Saída do veículo</h2><label>Buscar chassi, placa ou modelo</label><input type="search" oninput="searchVehicleSelect(this,'exitcar')" placeholder="Localizar veículo"><label for="exitcar">Veículo no estoque</label><select id="exitcar" onchange="exitChange()"><option value="">Selecione</option>${list.map(c=>`<option value="${esc(c.plate||c.chassis)}">${esc(c.plate||c.chassis)} · ${esc(c.model)} · ${c.type==='novo'?'0 km':'Seminovo'}</option>`).join('')}</select><div id="exitinfo"></div><label for="movementReason">Motivo</label><select id="movementReason" onchange="exitChange()"><option value="">Selecione</option><option value="transferido">Transferência para outra loja</option><option value="entregue">Entregue ao cliente</option></select><div id="movementTransfer"><label for="destination">Destino da transferência</label><select id="destination">${opts(db.destinos)}</select><label for="otherDestination">Outro destino (opcional)</label><input id="otherDestination" maxlength="100" placeholder="Nome da loja ou galpão"><label for="nfphoto">Foto da nota fiscal · obrigatória para transferir seminovo</label><input id="nfphoto" type="file" accept="image/*" capture="environment" onchange="previewFile('nfphoto','movementNFPreview')"><div id="movementNFPreview"></div><p id="existingNFNote" class="muted"></p></div><button type="button" class="full" onclick="doExit()">Confirmar saída do estoque</button></section>`;};
 exitChange=function(){const c=findcar(val('exitcar')),reason=val('movementReason');$('exitinfo').innerHTML=c?`<p>${esc(c.model)} · ${esc(c.color)} · ${c.type==='novo'?'0 km':'Seminovo'}</p>`:'';$('movementTransfer').hidden=reason==='entregue';$('existingNFNote').textContent=(c?.nfphoto||c?.hasNFPhoto)?'A foto da NF já está anexada. Você pode usar esse comprovante ou anexar outro.':'';};
 doExit=function(){const reason=val('movementReason');return exitVehicle(findcar(val('exitcar')),reason,val('otherDestination')||val('destination'),reason==='transferido'?$('nfphoto')?.files?.[0]:null);};
 const originalNF=nfForm;
 nfForm=function(id){originalNF(id);const target=$('nf_'+id);if(!target)return;const row=document.createElement('div');row.innerHTML=`<label>Foto da nota fiscal ${(findcar(id)?.nfphoto||findcar(id)?.hasNFPhoto)?'(já anexada; substituição opcional)':'(obrigatória para marcar Feita)'}</label><input id="nfUpload_${esc(id)}" type="file" accept="image/*" capture="environment">`;target.insertBefore(row,target.querySelector('button'));};
 saveNF=function(id){const c=findcar(id,'seminovo');if(!c)return msg('Seminovo não encontrado.');const status=val('nfStatus_'+id),observation=val('nfObs_'+id),file=$('nfUpload_'+id)?.files?.[0];if(status==='Feita'&&!file&&!(c.nfphoto||c.hasNFPhoto))return msg('Anexe a foto da nota fiscal.');return operationalAction(async()=>{await requireV2();const photo=await uploadImage(c,file);await operacional.atualizarNF({id:c.remoteId,version:c.remoteVersion,status,observation,photo});},{message:'Nota fiscal de '+id+' atualizada no servidor.',next:'estoque'});};
})();
