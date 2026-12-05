/* Tela unificada; reaproveita conferência, câmera, fotos e contratos de recebimento. */
'use strict';
(function(){
 let epoch=0,brands=[],years=[],models=[],selection=null,legacyAbsence=absence;
 const isReceiver=()=>['gerente','allan','alex','vendedor','entregador'].includes(role()),isCreator=()=>['gerente','allan','secretaria'].includes(role());
 const pending=()=>db.vuOrders.filter(o=>o.status==='pedido');
 const itemOptions=(list,label)=>`<option value="">${label}</option>`+list.map(x=>`<option value="${esc(x.code)}">${esc(x.name)}</option>`).join('');
 seminovoTrocaPage=function(){return `<section class="card tradeInPage"><div class="compactSectionTitle"><div><h2>Seminovo troca</h2><span class="sectionSubtitle">Cadastro e recebimento completo</span></div><button type="button" class="secondary mini" onclick="AzzCompact.open('seminovo')">Ver estoque de seminovos</button></div><label for="tradePending">Localizar cadastro aguardando recebimento</label><select id="tradePending" onchange="AzzTradeIn.load(this.value)"><option value="">${isCreator()?'Novo seminovo':'Selecione um seminovo pendente'}</option>${pending().map(o=>`<option value="${esc(o.plate)}">${esc(o.plate)} · ${o.needsData?'troca':esc(o.model)}${o.client?' · '+esc(o.client):''}${o.seller?' · '+esc(o.seller):''}</option>`).join('')}</select><div class="tradeIdentity"><label for="vuOrderPlate">Placa</label><input id="vuOrderPlate" maxlength="7" autocapitalize="characters" placeholder="ABC1D23 ou ABC1234"><div class="tradeFipe" id="tradeFipeFields"><label for="tradeBrand">Marca</label><select id="tradeBrand" onchange="AzzTradeIn.brandChanged()"><option value="">Carregando marcas…</option></select><label for="tradeYear">Ano do modelo / combustível</label><select id="tradeYear" onchange="AzzTradeIn.yearChanged()" disabled><option value="">Escolha a marca</option></select><label for="tradeModelSearch">Pesquisar modelo / versão</label><input id="tradeModelSearch" placeholder="Ex.: Onix, Corolla, Civic…" oninput="AzzTradeIn.filterModels(this.value)" disabled><label for="tradeModel">Modelo / versão FIPE</label><select id="tradeModel" onchange="AzzTradeIn.modelChanged()" disabled><option value="">Escolha marca e ano</option></select><p id="tradeFipeStatus" class="muted" role="status"></p><button type="button" id="tradeRetryFipe" class="secondary mini" onclick="AzzTradeIn.retryCatalog()" hidden>Tentar consultar novamente</button><small>Catálogo de automóveis: <a href="https://fipe.api.br/docs/comece-aqui" target="_blank" rel="noopener">FIPE API / Parallelum</a>.</small></div><div class="tradeManualActions"><input id="tradeManual" type="checkbox" hidden><button type="button" class="secondary" id="tradeManualButton" onclick="AzzTradeIn.enableManual()">Preencher manualmente</button><button type="button" class="secondary" id="tradeFipeButton" onclick="AzzTradeIn.useFipe()" hidden>Voltar à busca FIPE</button></div><p id="tradeManualNotice" class="muted" role="status"></p><div id="tradeManualFields" hidden><label>Marca</label><input id="tradeManualBrand" maxlength="100"><label>Ano do modelo</label><input id="tradeManualYear" type="number" min="1900" max="${new Date().getFullYear()+1}"></div><label id="tradeModelLabel" for="vuOrderModel">Modelo / versão</label><input id="vuOrderModel" maxlength="200" placeholder="Selecione na FIPE ou digite o modelo" oninput="AzzTradeIn.modelTyped()"><label for="vuOrderColor">Cor</label><input id="vuOrderColor" maxlength="40"><label for="vuOrderOrigin">Origem</label><select id="vuOrderOrigin"><option>Troca</option><option>Outra loja</option></select></div>${isCreator()?'<button type="button" class="secondary" id="saveTradeRegistration" onclick="registerVU()">Salvar cadastro para receber depois</button>':''}${isReceiver()?'<input type="hidden" id="rtype" value="seminovo"><section id="recvfields" class="tradeReceiving"></section>':'<p class="muted">O cadastro será enviado à fila de recebimento de Alex. A conferência e as fotos serão registradas pelo responsável no recebimento.</p>'}<div id="tradeExisting" class="tradeExisting"><h3>Seminovos cadastrados</h3>${db.vuOrders.map(o=>`<div class="entry"><b>${esc(o.plate)} · ${esc(o.model)}</b> <span class="pill">${o.status==='pedido'?'Aguardando recebimento':'Recebido'}</span>${o.status==='pedido'?` <button type="button" class="mini secondary" onclick="AzzTradeIn.load('${esc(o.plate)}')">Abrir ficha</button>`:''}</div>`).join('')||'<p class="muted">Nenhum seminovo cadastrado.</p>'}</div></section>`;};
 async function catalog(path){
  let lastError;
  // Primeiro usa o cache compartilhado; se indisponível, consulta o catálogo público diretamente.
  for(const base of ['/api/fipe','https://fipe.parallelum.com.br/api/v2/cars']){
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);
   try{const response=await fetch(base+path,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)throw Error(response.status===404?'Não há modelos para esta combinação de marca e ano.':'A consulta FIPE está indisponível agora.');
    const data=await response.json();if(!Array.isArray(data))throw Error('Resposta inesperada do catálogo.');
    return data.filter(x=>x&&typeof x.name==='string'&&String(x.code).length<30).map(x=>({code:String(x.code),name:x.name}));
   }catch(error){lastError=error;}finally{clearTimeout(timer);}
  }
  throw Error((lastError?.message?.includes('combinação')?lastError.message:'Não foi possível consultar a FIPE agora.')+' O preenchimento manual está liberado.');
 }
 function showCatalogError(error,ticket){if(ticket!==epoch)return;if($('tradeFipeStatus'))$('tradeFipeStatus').textContent=error.message;if($('tradeRetryFipe'))$('tradeRetryFipe').hidden=false;manualChanged(true,false,false);if($('tradeManualNotice'))$('tradeManualNotice').textContent=error.message;}
 function resetModels(){models=[];selection=null;if(!$('tradeManual')?.checked)$('vuOrderModel').value='';$('tradeModel').innerHTML=itemOptions([],'Escolha marca e ano');$('tradeModel').disabled=true;$('tradeModelSearch').value='';$('tradeModelSearch').disabled=true;}
 async function brandChanged(){const ticket=++epoch;resetModels();years=[];$('tradeYear').innerHTML=itemOptions([],'Carregando anos…');$('tradeYear').disabled=true;const brand=val('tradeBrand');if(!brand)return;try{const list=await catalog('/brands/'+encodeURIComponent(brand)+'/years');if(ticket!==epoch||!$('tradeYear'))return;years=list.filter(x=>/^[12][0-9]{3}-[1-6]$/.test(x.code)).sort((a,b)=>b.code.localeCompare(a.code));$('tradeYear').innerHTML=itemOptions(years,'Selecione ano e combustível');$('tradeYear').disabled=false;$('tradeFipeStatus').textContent='Selecione o ano; os modelos disponíveis aparecerão abaixo.';}catch(error){showCatalogError(error,ticket);}}
 async function yearChanged(){const ticket=++epoch;resetModels();const brand=val('tradeBrand'),year=val('tradeYear');if(!brand||!year)return;$('tradeFipeStatus').textContent='Consultando modelos deste ano…';try{const list=await catalog('/brands/'+encodeURIComponent(brand)+'/years/'+encodeURIComponent(year)+'/models');if(ticket!==epoch||!$('tradeModel'))return;models=list.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));$('tradeModel').innerHTML=itemOptions(models,'Selecione o modelo / versão');$('tradeModel').disabled=false;$('tradeModelSearch').disabled=false;$('tradeFipeStatus').textContent=models.length+' modelos/versões disponíveis para este ano.';}catch(error){showCatalogError(error,ticket);}}
 function modelChanged(){const model=models.find(m=>m.code===val('tradeModel')),brand=brands.find(b=>b.code===val('tradeBrand')),year=years.find(y=>y.code===val('tradeYear'));if(!model||!brand||!year){selection=null;$('vuOrderModel').value='';return;}selection={provider:'parallelum',brandCode:brand.code,brandName:brand.name,modelCode:model.code,modelName:model.name,yearCode:year.code,yearLabel:year.name};$('vuOrderModel').value=model.name;}
 function markChanged(){formDirty=true;if(typeof editCounter!=='undefined')editCounter++;}
 function manualChanged(requested=$('tradeManual')?.checked,focus=true,dirty=true){
  const flag=$('tradeManual');if(!flag||flag.disabled)return;
  const manual=!!requested,wasManual=flag.checked,brand=brands.find(b=>b.code===val('tradeBrand')),year=years.find(y=>y.code===val('tradeYear'));
  epoch++;flag.checked=manual;
  if(manual){
   if(!val('tradeManualBrand')&&brand)$('tradeManualBrand').value=brand.name;
   if(!val('tradeManualYear')&&year)$('tradeManualYear').value=year.code.slice(0,4);
   selection=null;
  }
  const fipe=$('tradeFipeFields');if(fipe)fipe.hidden=manual;
  $('tradeManualFields').hidden=!manual;
  $('vuOrderModel').readOnly=false;$('vuOrderModel').disabled=false;
  if($('tradeManualButton'))$('tradeManualButton').hidden=manual;
  if($('tradeFipeButton'))$('tradeFipeButton').hidden=!manual;
  if($('tradeManualNotice'))$('tradeManualNotice').textContent=manual?'Preenchimento manual: confira marca, ano e modelo abaixo.':'Selecione a marca, o ano e o modelo na FIPE.';
  if(!manual&&wasManual){selection=null;}
  if(dirty)markChanged();if(focus){const target=manual&&!val('tradeManualBrand')?'tradeManualBrand':manual&&!val('tradeManualYear')?'tradeManualYear':'vuOrderModel';$(target).focus?.();}
 }
 function enableManual(){manualChanged(true);}
 function useFipe(){manualChanged(false,false);}
 function modelTyped(){manualChanged(true,false);}
 async function loadBrands(){const ticket=++epoch;try{const list=await catalog('/brands');if(ticket!==epoch||!$('tradeBrand'))return;brands=list.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));const currentBrand=val('tradeBrand');$('tradeBrand').innerHTML=itemOptions(brands,'Selecione a marca');if(currentBrand)$('tradeBrand').value=currentBrand;if($('tradeRetryFipe'))$('tradeRetryFipe').hidden=true;}catch(error){showCatalogError(error,ticket);}}
 async function retryCatalog(){if($('tradeBrand')?.value&&$('tradeYear')?.value)return yearChanged();if($('tradeBrand')?.value)return brandChanged();return loadBrands();}
 function filterModels(q){const current=val('tradeModel'),normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();const list=models.filter(m=>normalize(m.name).includes(normalize(q.trim())));$('tradeModel').innerHTML=itemOptions(list,'Selecione o modelo / versão');if(list.some(m=>m.code===current))$('tradeModel').value=current;else{selection=null;$('vuOrderModel').value='';}}
 function load(plate){if(window.AzzDrafts)window.AzzDrafts.selectVehicle(plate);formDirty=false;go('seminovo_troca');const o=db.vuOrders.find(v=>v.plate===plate&&v.status==='pedido');if(!o)return;$('tradePending').value=o.plate;$('vuOrderPlate').value=o.plate;$('vuOrderPlate').readOnly=true;$('tradeManual').checked=true;manualChanged();$('tradeManualBrand').value=o.brand||'';$('tradeManualYear').value=o.year||'';$('vuOrderModel').value=o.model;$('vuOrderColor').value=o.color;$('vuOrderOrigin').value=o.origin||'Troca';if(o.needsData){$('tradeManual').checked=false;manualChanged(false,false,false);$('vuOrderModel').value=/^a informar$/i.test(o.model)?'':o.model;$('vuOrderColor').value='';$('vuOrderOrigin').disabled=true;if($('tradeManualNotice'))$('tradeManualNotice').textContent='🔁 Carro da troca'+(o.pedido?' · pedido '+o.pedido:'')+(o.client?' · '+o.client:'')+(o.seller?' · vendedor '+o.seller:'')+'. Faça só a conferência e as fotos abaixo.';if($('saveTradeRegistration'))$('saveTradeRegistration').hidden=true;selection=null;const box=document.querySelector('.tradeIdentity');if(box&&!$('tradeOptional')){const keep=[$('vuOrderPlate'),$('vuOrderPlate')?.previousElementSibling,$('tradeManualNotice')];const opt=document.createElement('details');opt.id='tradeOptional';opt.innerHTML='<summary style="cursor:pointer;margin:8px 0">Modelo e cor (opcional — o sistema completa depois)</summary>';[...box.children].filter(el=>!keep.includes(el)).forEach(el=>opt.appendChild(el));box.appendChild(opt);}return;}for(const id of ['tradeManual','tradeManualBrand','tradeManualYear','vuOrderModel','vuOrderColor','vuOrderOrigin'])$(id).disabled=true;if($('tradeManualButton'))$('tradeManualButton').hidden=true;if($('tradeFipeButton'))$('tradeFipeButton').hidden=true;if($('tradeManualNotice'))$('tradeManualNotice').textContent='Dados do cadastro selecionado. Para cadastrar outro carro, escolha Novo seminovo na lista acima.';if($('saveTradeRegistration'))$('saveTradeRegistration').hidden=true;selection=o.fipe||null;}
 function readOrder(){
  const plate=val('vuOrderPlate').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(!/^[A-Z]{3}(?:[0-9][A-Z][0-9]{2}|[0-9]{4})$/.test(plate))throw validation('Informe uma placa válida.','vuOrderPlate');
  const existing=db.vuOrders.find(o=>o.plate===plate);
  if(existing){
   if(existing.status!=='pedido')throw validation('Este seminovo já foi recebido. Confira o estoque.','tradePending');
   if(existing.needsData){if(!val('vuOrderModel')&&!val('vuOrderColor'))return {...existing,existing:true};const d=vehicleData();return {...existing,existing:true,complete:d};}
   if(val('vuOrderModel')!==existing.model||val('vuOrderColor')!==existing.color)throw validation('Esta placa já está cadastrada como '+existing.model+' / '+existing.color+'. Abra a ficha pela lista de pendentes para receber esse cadastro.','tradePending');
   return {...existing,existing:true};
  }
  if(!isCreator())throw validation('Selecione um cadastro pendente feito por Vinicius ou Allan.','tradePending');
  return {plate,...vehicleData()};
 }
 function vehicleData(){
  const manual=$('tradeManual').checked;
  if(!manual&&!selection)throw validation('Selecione a marca, o ano e o modelo na FIPE ou use Preencher manualmente.','tradeModel');
  const brand=manual?val('tradeManualBrand'):selection.brandName,year=manual?Number(val('tradeManualYear')):Number(selection.yearCode.slice(0,4));
  if(!brand)throw validation('Preencha a marca no modo manual.','tradeManualBrand');
  if(!Number.isInteger(year)||year<1900||year>new Date().getFullYear()+1)throw validation('Preencha o ano do modelo com quatro dígitos.',manual?'tradeManualYear':'tradeYear');
  const model=val('vuOrderModel'),color=val('vuOrderColor'),origin=val('vuOrderOrigin');
  if(model.length<2||model.length>200)throw validation('Preencha o modelo / versão do carro com 2 a 200 caracteres.','vuOrderModel');
  if(color.length<2)throw validation('Preencha a cor do carro.','vuOrderColor');
  if(!['Troca','Outra loja'].includes(origin))throw validation('Selecione a origem do seminovo.','vuOrderOrigin');
  return {model,color,origin,year,brand,fipe:manual?null:selection};
 }
 function validation(message,field){const error=Error(message);error.field=field;return error;}
 function receiptData(){
  const file=$('recvphoto')?.files?.[0],condition=document.querySelector('input[name="hasDamage"]:checked')?.value,details=val('details');
  if(!file)throw validation('Falta a foto principal do veículo. As fotos adicionais não substituem essa foto.','recvphoto');
  if(!condition)throw validation('Marque se o veículo chegou com ou sem avaria.','damageCondition');
  if(details.length<2)throw validation('Preencha as observações. Se estiver tudo certo, escreva Sem avarias.','details');
  if(condition==='Sim'&&!damageFiles.length)throw validation('Anexe ao menos uma foto da avaria.','extraPhotos');
  const checklist={},labels={spare:'chave reserva',manual:'manual do proprietário',electric:'se o veículo é elétrico',kit:'kit de segurança',mainkey:'chave principal',documents:'documentos'},keys=Object.keys(labels);
  for(const key of keys){checklist[key]=val(key);if(!checklist[key])throw validation('Falta conferir '+labels[key]+'.',key);}
  checklist.charger=checklist.electric==='Sim'?val('charger'):'Não se aplica';checklist.reasons={};
  if(checklist.electric==='Sim'&&!checklist.charger)throw validation('Confira o carregador.','charger');
  for(const key of [...keys,'charger'])if(['Não possui','Ausente','Pendentes'].includes(checklist[key])){
   const reason=val('reason_'+key),authorized=val('auth_'+key),label=labels[key]||'carregador';
   if(reason.length<2)throw validation('Informe o motivo da ausência de '+label+'.','reason_'+key);
   if(!authorized)throw validation('Informe quem autorizou a ausência de '+label+'.','auth_'+key);
   checklist.reasons[key]={reason,authorized};
  }
  for(const key of ['estepe','macaco','triangulo']){checklist[key]=checklist.kit;if(checklist.reasons.kit)checklist.reasons[key]={...checklist.reasons.kit};}
  const armored=val('armored');if(!['Sim','Não'].includes(armored))throw validation('Informe se o veículo é blindado.','armored');
  const armorFiles=armored==='Sim'?[...($('armorPhotos')?.files||[])]:[];
  checklist.blindagem={blindado:false};
  if(armored==='Sim'){
   if(!['Sim','Não'].includes(val('delamination')))throw validation('Informe se há delaminação.','delamination');
   if(val('armorNotes').length<2||val('armorNotes').length>4000)throw validation('Informe as observações da blindagem (2 a 4000 caracteres).','armorNotes');
   if(val('delamination')==='Sim'&&!armorFiles.length)throw validation('Anexe ao menos uma foto mostrando a delaminação.','armorPhotos');
   if(armorFiles.length>7)throw validation('Anexe no máximo 7 fotos dos vidros.','armorPhotos');
   checklist.blindagem={blindado:true,delaminacao:val('delamination'),observacoes:val('armorNotes'),fotos:[]};
  }
  return {file,photos:[...damageFiles],armorFiles,checklist,class:val('class'),hasDamage:condition==='Sim',details};
 }
 function feedback(text,kind='error'){
  if(!document.createElement)return false;
  let box=$('tradeSaveFeedback');if(!box){const anchor=$('confirmTradeReceipt')||$('saveTradeRegistration');if(!anchor)return false;box=document.createElement('div');box.id='tradeSaveFeedback';box.className='tradeSaveFeedback';box.setAttribute('role','status');box.setAttribute('aria-live','polite');anchor.insertAdjacentElement('beforebegin',box);}
  box.textContent=text;box.dataset.state=kind;box.hidden=false;return true;
 }
 const previousMsg=msg;
 msg=function(text){if(tab==='seminovo_troca'&&feedback(String(text)))return;return previousMsg(text);};
 function showValidation(error){
  msg(error.message);if(!error.field||!document.createElement)return;
  document.querySelectorAll?.('.tradeFieldError').forEach(e=>e.remove());
  const input=error.field==='damageCondition'?document.querySelector('input[name="hasDamage"]'):$(error.field);if(!input)return;
  const target=input.id==='recvphoto'?$('takeReceiptPhoto')||input:input;
  const note=document.createElement('p');note.className='tradeFieldError';note.textContent=error.message;target.insertAdjacentElement?.('afterend',note);
  target.classList?.add('tradeInvalid');target.focus?.({preventScroll:true});target.scrollIntoView?.({behavior:'smooth',block:'center'});
 }
 function setSaving(saving){
  if(!document.querySelectorAll)return ()=>{};
  const controls=Array.from(document.querySelectorAll('.tradeInPage input,.tradeInPage select,.tradeInPage textarea,.tradeInPage button'));
  const originals=controls.map(el=>[el,el.disabled]);if(saving)controls.forEach(el=>el.disabled=true);
  const button=$('confirmTradeReceipt'),caption=button?.textContent;if(button)button.textContent='Salvando recebimento…';
  return ()=>{originals.forEach(([el,disabled])=>el.disabled=disabled);if(button)button.textContent=caption;};
 }
 async function runSave(job,options){
  if(typeof busy!=='undefined'&&busy){feedback('Aguarde: o envio ainda está em andamento.','progress');return;}
  const unlock=setSaving(true);feedback('Validando o acesso e iniciando a gravação…','progress');
  try{return await operationalAction(job,options);}finally{unlock();}
 }
 async function requireComplete(){const c=await operacional.capacidades({force:true});if(!c.checklist_completo)throw Error('O gestor precisa executar a atualização Recebimento completo no Supabase antes de salvar esta ficha.');}
 const blob=async f=>fetch(await optimizedImage(f)).then(r=>r.blob());
 async function createIfNeeded(order){if(order.existing)return order;const v=await operacional.criarVUCompleto(order);const entry={...order,status:'pedido',remoteId:v.id,remoteVersion:v.azz_versao};db.vuOrders.push(entry);if(latestSnapshot&&!latestSnapshot.vuOrders.some(o=>o.plate===entry.plate))latestSnapshot.vuOrders.push(structuredClone(entry));return entry;}
 registerVU=function(){
  if(tab!=='seminovo_troca')return msg('Abra Seminovo troca para cadastrar o veículo.');let order;
  try{order=readOrder();if(order.existing)return msg('Este cadastro já existe. Continue o recebimento abaixo.');}catch(error){return showValidation(error);}
  return runSave(async()=>{await requireComplete();feedback('Salvando o cadastro no servidor…','progress');await createIfNeeded(order);},{message:'Seminovo '+order.plate+' cadastrado na fila de recebimento.',next:'seminovo_troca'});
 };
 const previousSaveReceive=saveReceive;
 saveReceive=function(used){
  if(!used)return previousSaveReceive(false);let order,data;
  try{order=tab==='seminovo_troca'?readOrder():{...db.vuOrders.find(o=>o.plate===val('plate').toUpperCase()&&o.status==='pedido'),existing:true};if(!order.plate)throw Error('Selecione um seminovo pendente.');data=receiptData();}catch(error){return showValidation(error);}
  return runSave(async()=>{
   await requireComplete();if(data.checklist.blindagem&&!(await operacional.capacidades()).blindagem)throw Error('Ative a atualização da conferência de seminovos no Supabase antes de salvar o recebimento.');feedback('Salvando o cadastro do seminovo…','progress');const entry=await createIfNeeded(order);
   if(order.complete){feedback('Salvando modelo e cor do carro da troca…','progress');const row=await operacional.completarTroca({id:entry.remoteId,version:entry.remoteVersion,...order.complete});entry.remoteVersion=row.azz_versao;}
   try{
    feedback('Enviando a foto principal do veículo…','progress');const photo=await operacional.enviarFoto(entry.remoteId,await blob(data.file)),photos=[];
    for(const file of data.photos){feedback('Enviando foto adicional '+(photos.length+1)+' de '+data.photos.length+'…','progress');photos.push(await operacional.enviarFoto(entry.remoteId,await blob(file)));}
    if(data.checklist.blindagem?.blindado){for(const file of data.armorFiles){feedback('Enviando foto de vidro '+(data.checklist.blindagem.fotos.length+1)+' de '+data.armorFiles.length+'…','progress');data.checklist.blindagem.fotos.push(await operacional.enviarFoto(entry.remoteId,await blob(file)));}}
    feedback('Confirmando o recebimento no servidor…','progress');await operacional.receberVU({id:entry.remoteId,version:entry.remoteVersion,...data,photo,photos});
   }catch(error){throw Error('O cadastro está salvo, mas o recebimento ainda não foi confirmado. '+error.message);}
  },{message:'Seminovo '+order.plate+' recebido com checklist e fotos. Estoque atualizado.',next:'inicio'});
 };
 absence=function(){const keys=['spare','manual','estepe','kit','mainkey','documents','charger','macaco','triangulo'];const previous=Object.fromEntries(keys.map(k=>[k,{reason:val('reason_'+k),auth:val('auth_'+k)}]));legacyAbsence();const box=$('absencefields');if(!box)return;for(const k of keys){if($('reason_'+k))$('reason_'+k).value=previous[k].reason;if($('auth_'+k))$('auth_'+k).value=previous[k].auth;}};
 const previousReceiveType=receiveType;
 receiveType=function(){previousReceiveType();if(val('rtype')!=='seminovo')return;const saveButton=document.querySelector?.('#recvfields button[onclick="saveReceive(true)"]');if(saveButton){saveButton.id='confirmTradeReceipt';saveButton.type='button';}const photo=$('recvphoto'),actions=photo?.previousElementSibling,label=actions?.classList?.contains('flowCameraActions')?actions.previousElementSibling:photo?.previousElementSibling;if(label?.tagName==='LABEL')label.textContent='Foto principal do veículo (obrigatória)';
 const kit=$('kit');kit.previousElementSibling.textContent='Kit segurança (macaco, estepe, chave de roda e triângulo)';
 const spare=$('estepe');if(spare){spare.previousElementSibling.hidden=true;spare.hidden=true;}
 const armor=document.createElement('section');armor.innerHTML=`<label for="armored">Blindado?</label><select id="armored" onchange="AzzTradeIn.armorChanged()"><option value="">Selecione</option><option>Não</option><option>Sim</option></select><section id="armorFields" hidden><label for="delamination">Tem alguma delaminação nos vidros?</label><select id="delamination" onchange="AzzTradeIn.delaminationChanged()"><option value="">Selecione</option><option>Não</option><option>Sim</option></select><label for="armorNotes">Informações e observações da blindagem</label><textarea id="armorNotes" maxlength="4000" placeholder="Descreva as condições da blindagem e dos vidros"></textarea><label for="armorPhotos" id="armorPhotosLabel">Fotos dos vidros (até 7)</label><input id="armorPhotos" type="file" accept="image/jpeg,image/png,image/webp" multiple onchange="AzzTradeIn.armorPhotosChanged()"><button type="button" class="secondary" onclick="document.getElementById('armorCamera').click()">Abrir câmera · vidro</button><input id="armorCamera" type="file" accept="image/*" capture="environment" hidden onchange="AzzTradeIn.armorCamera(this)"><p id="armorPhotoStatus" role="status"></p><div id="armorPreview" class="gallery"></div></section>`;
 kit.insertAdjacentElement('afterend',armor);
 absence();if(tab==='seminovo_troca'){for(const id of ['plate','model','color']){const input=$(id);input.hidden=true;if(input.previousElementSibling?.tagName==='LABEL')input.previousElementSibling.hidden=true;}const fake=$('plate').nextElementSibling;if(fake?.tagName==='BUTTON')fake.hidden=true;const hint=fake?.nextElementSibling;if(hint?.tagName==='P')hint.hidden=true;$('vuSuggestions').hidden=true;}};
 function mount(){if(tab!=='seminovo_troca')return;selection=null;epoch++;if(isReceiver())receiveType();void loadBrands();}
 const previousDraw=draw;draw=function(){previousDraw();mount();};
 function delaminationChanged(){const required=val('armored')==='Sim'&&val('delamination')==='Sim';if($('armorPhotos'))$('armorPhotos').required=required;if($('armorPhotosLabel'))$('armorPhotosLabel').textContent=required?'Fotos dos vidros (obrigatório: ao menos 1 foto mostrando a delaminação; até 7)':'Fotos dos vidros (até 7)';}
 function armorChanged(){const box=$('armorFields');if(box)box.hidden=val('armored')!=='Sim';delaminationChanged();}
 function armorPhotosChanged(){const input=$('armorPhotos'),list=[...(input?.files||[])];if(list.length>7){input.value='';$('armorPhotoStatus').textContent='Selecione no máximo 7 fotos.';}else $('armorPhotoStatus').textContent=list.length+' de 7 fotos selecionadas.';const box=$('armorPreview');if(box){box.innerHTML='';for(const file of [...(input?.files||[])]){const img=document.createElement('img'),url=URL.createObjectURL(file);img.src=url;img.alt='Foto do vidro';img.onload=()=>URL.revokeObjectURL(url);box.appendChild(img);}}}
 function armorCamera(input){const photo=input.files?.[0];if(!photo)return;const target=$('armorPhotos');if(target.files.length>=7){$('armorPhotoStatus').textContent='Limite de 7 fotos atingido.';input.value='';return;}const transfer=new DataTransfer();for(const f of target.files)transfer.items.add(f);transfer.items.add(photo);target.files=transfer.files;input.value='';armorPhotosChanged();}
 window.AzzTradeIn={selectedFipe:()=>selection?{...selection}:null,restoreFipe:value=>{selection=value&&value.brandCode&&value.modelCode&&value.yearCode?{...value}:null;if(selection){years=[{code:selection.yearCode,name:selection.yearLabel}];models=[{code:selection.modelCode,name:selection.modelName}];}},delaminationChanged,armorChanged,armorPhotosChanged,armorCamera,feedback,showValidation,enableManual,useFipe,modelTyped,retryCatalog,load,brandChanged,yearChanged,modelChanged,manualChanged,filterModels,readOrder,receiptData};
})();
