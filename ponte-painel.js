/* Candidato de teste do fluxo prioritário; base original mantida separadamente. */
'use strict';
const operacional=AzzOperational.createOperationalClient(AZZ_CONFIG);
const phaseRoles={gerente:'gerente',aprendiz:'allan',preparador:'alex',secretaria:'secretaria',entregador:'entregador',vendedor:'vendedor',recepcionista:'vendedor',acessorios:'acessorios'};
let signedIn=false,busy=false,fetching=false,formDirty=false,lastSignature='',lastSnapshot=null;let editCounter=0,latestSnapshot=null,refreshPromise=null;
const signedPhotos=new Map();
const stamp=value=>value?new Date(value).toLocaleString('pt-BR'):'';
const statusLabel=text=>{const node=document.getElementById('syncStatus');if(node)node.textContent=text;};
function emptyState(){return {cars:[],orders:[],vuOrders:[],clients:[],destinos:['Campo Grande','Galpão Pirangi'],events:[]};}
function assertConnected(){if(!signedIn)throw Error('Entre com seu usuário antes de continuar.');}
async function mapSnapshot(vehicles,files,audit,extra={}){
 const state=emptyState();const fileMap=new Map();const exits=new Map((extra.movements||[]).map(m=>[m.veiculo_id||m.vu_id,m]));
 // Fotos: busca todas as URLs ao mesmo tempo (antes era uma por uma e o celular levava 30 s para abrir)
 {const faltam=[...new Set(files.filter(f=>(f.veiculo_id||f.vu_id)&&f.caminho_storage).map(f=>f.caminho_storage))].filter(p=>{const c=signedPhotos.get(p);return !c||c.until<Date.now();});
  let i=0;const trabalhar=async()=>{while(i<faltam.length){const p=faltam[i++];try{signedPhotos.set(p,{url:await operacional.urlFoto(p),until:Date.now()+540000});}catch{signedPhotos.set(p,{url:'',until:Date.now()+60000});}}};
  await Promise.all(Array.from({length:Math.min(10,faltam.length)},trabalhar));}
 for(const file of files){
  const ownerId=file.veiculo_id||file.vu_id;if(!ownerId)continue;
  const path=file.caminho_storage;let cached=signedPhotos.get(path);
  if(!cached||cached.until<Date.now()){
   try{cached={url:await operacional.urlFoto(path),until:Date.now()+540000};signedPhotos.set(path,cached);}
   catch{cached={url:'',until:0};}
  }
  if(!fileMap.has(ownerId))fileMap.set(ownerId,[]);
  fileMap.get(ownerId).push({...file,url:cached.url});
 }
 for(const v of vehicles){
  const key=v.chassi_final||v.chassi.slice(-7),attachments=fileMap.get(v.id)||[],movement=exits.get(v.id);
  const order={chassis:key,model:v.modelo,version:v.versao||'',color:v.cor||'',origin:v.origem_galpao||'',saleClass:v.classificacao,client:v.nome_cliente||'',seller:v.vendedor||'',status:v.recebido_em?'recebido':'pedido',createdAt:stamp(v.criado_em),createdAtISO:v.criado_em,requestedBy:AZZ_CONFIG.identities?.[v.criado_por]||'Equipe',remoteId:v.id,remoteVersion:v.azz_versao,receivedAt:stamp(v.recebido_em),receivedBy:AZZ_CONFIG.identities?.[v.recebido_por]||'Equipe de recebimento',bres:v.ficha_bres||''};
  state.orders.push(order);
  if(v.recebido_em)state.cars.push({...order,type:'novo',plate:v.placa||'',location:movement?.destino||v.localizacao||'',status:movement?.motivo||(v.entregue_em?'entregue':v.saida_em?'transferido':'recebido'),photo:attachments.find(a=>a.categoria==='chassi')?.url||'',extraPhotos:attachments.filter(a=>['avaria','extra'].includes(a.categoria)).map(a=>a.url).filter(Boolean),photoPaths:Object.fromEntries(attachments.filter(a=>a.url).map(a=>[a.url,a.caminho_storage])),hasDamage:v.avaria?'Sim':'Não',details:v.descricao_avaria||'',nfTransfer:'Não se aplica',exitedAt:stamp(movement?.ocorrido_em||v.saida_em),exitedBy:AZZ_CONFIG.identities?.[movement?.autor_id]||'',hasNFPhoto:attachments.some(a=>a.categoria==='nf'),nfLegacyPath:attachments.filter(a=>a.categoria==='nf').sort((a,b)=>a.criado_em.localeCompare(b.criado_em)).at(-1)?.caminho_storage||'',nfphoto:attachments.filter(a=>a.categoria==='nf').sort((a,b)=>a.criado_em.localeCompare(b.criado_em)).at(-1)?.url||''});
 }
 for(const v of extra.vus||[]){
  const movement=exits.get(v.id),attachments=fileMap.get(v.id)||[],checks=v.checklist||{};
  const vu={pedido:v.pedido||'',client:v.cliente||'',seller:v.vendedor||'',trocaAuto:!!v.troca_auto,needsData:/^a informar$/i.test(v.modelo||'')||/^a informar$/i.test(v.cor||''),year:v.ano_modelo,brand:v.marca||'',fipe:v.fipe||null,version:v.ano_modelo?String(v.ano_modelo):'',plate:v.placa,chassis:'',model:v.modelo,color:v.cor,origin:v.origem,status:v.recebido_em?'recebido':'pedido',createdAt:stamp(v.criado_em),createdAtISO:v.criado_em,requestedBy:AZZ_CONFIG.identities?.[v.criado_por]||'Equipe',remoteId:v.id,remoteVersion:v.azz_versao,receivedAt:stamp(v.recebido_em),receivedBy:AZZ_CONFIG.identities?.[v.recebido_por]||'Equipe'};
  state.vuOrders.push(vu);
  if(v.recebido_em)state.cars.push({...vu,...checks,armorPhotos:(checks.blindagem?.fotos||[]).map(path=>attachments.find(a=>a.caminho_storage===path)?.url).filter(Boolean),type:'seminovo',class:v.classe,saleClass:'',location:movement?.destino||'Caxias',status:movement?.motivo||'recebido',hasDamage:v.avaria?'Sim':'Não',details:v.descricao||'',photo:attachments.find(a=>a.categoria==='recebimento')?.url||'',extraPhotos:attachments.filter(a=>['avaria','extra'].includes(a.categoria)).map(a=>a.url).filter(Boolean),photoPaths:Object.fromEntries(attachments.filter(a=>a.url).map(a=>[a.url,a.caminho_storage])),hasNFPhoto:attachments.some(a=>a.categoria==='nf'),nfLegacyPath:attachments.filter(a=>a.categoria==='nf').sort((a,b)=>a.criado_em.localeCompare(b.criado_em)).at(-1)?.caminho_storage||'',nfphoto:attachments.filter(a=>a.categoria==='nf').sort((a,b)=>a.criado_em.localeCompare(b.criado_em)).at(-1)?.url||'',nfTransfer:v.nf_status,nfObs:v.nf_observacao,exitedAt:stamp(movement?.ocorrido_em),exitedBy:AZZ_CONFIG.identities?.[movement?.autor_id]||''});
 }
 state.events=audit.map(e=>({at:stamp(e.ocorrido_em),atISO:e.ocorrido_em,by:AZZ_CONFIG.identities?.[e.autor_id]||'Equipe',car:e.depois?.chassi_final||e.antes?.chassi_final||'',action:e.acao==='INSERT'?'Pedido cadastrado':e.acao==='DELETE'?'Registro excluído':e.antes?.recebido_em!==e.depois?.recebido_em?'Recebimento com foto e BRES':e.antes?.classificacao!==e.depois?.classificacao?'Classificação: '+e.depois?.classificacao:'Cadastro atualizado'})).reverse();
 for(const e of extra.audit||[]){const item=state.cars.find(c=>c.remoteId===(e.veiculo_id||e.vu_id))||state.vuOrders.find(c=>c.remoteId===e.vu_id);state.events.push({at:stamp(e.ocorrido_em),atISO:e.ocorrido_em,by:AZZ_CONFIG.identities?.[e.autor_id]||'Equipe',car:item?.plate||item?.chassis||'',action:e.acao==='SAIDA'?'Saída: '+(e.depois?.motivo||'')+' · '+(e.depois?.destino||''):e.acao==='NF'?'NF: '+(e.depois?.nf_status||''):e.acao==='RECEBIMENTO'?'Recebimento de seminovo':e.acao==='FOTO_EXCLUIDA'?'Foto excluída ('+(e.antes?.categoria||'')+')':e.acao==='SAIDA_DESFEITA'?'Saída desfeita':'Seminovo cadastrado'});}
 state.events.sort((a,b)=>String(b.atISO).localeCompare(String(a.atISO)));
 return state;
}
async function refreshOperational({force=false,throwOnError=false}={}){
 if(!signedIn||busy)return;
 if(refreshPromise){await refreshPromise;if(force&&signedIn)return refreshOperational({force:true});return;}
 const editAtStart=editCounter;fetching=true;
 refreshPromise=(async()=>{
  try{
   const [veic0,files,audit]=await Promise.all([operacional.listarVeiculos(),operacional.listarArquivos(),operacional.listarAuditoria()]);const vehicles=veic0.filter(v=>!v.excluido_em);
   if(!signedIn)return;
   const capabilities=await operacional.capacidades();let extra={};
   if(capabilities.versao>=2){const [vus,movements,attachments,events]=await Promise.all([operacional.listarVUs(),operacional.listarMovimentacoes(),operacional.listarArquivosV2(),operacional.listarAuditoriaV2()]);extra={vus:vus.filter(v=>!v.excluido_em),movements,audit:events};files.push(...attachments);}
   const notes=capabilities.nf_pdf?await operacional.listarNotas():[];
   const snapshot=await mapSnapshot(vehicles,files,audit,extra);
   for(const car of snapshot.cars){car.nfDocuments=notes.filter(n=>(n.veiculo_id||n.vu_id)===car.remoteId).sort((a,b)=>b.criado_em.localeCompare(a.criado_em));if(car.nfDocuments.length)car.hasNFPhoto=true;}
if(!signedIn)return;
   latestSnapshot=snapshot;
   window.AzzWorkflow?.update(snapshot);
   // A fila e os avisos atualizam durante a edição, mas os dados/versionamento do
   // formulário permanecem estáveis até salvar ou navegar explicitamente.
   const editingChanged=editCounter!==editAtStart;
   const signature=JSON.stringify(snapshot);
   if(!busy&&!editingChanged&&!formDirty&&!document.querySelector('#vehicleDialog[open]')&&(force||signature!==lastSignature)){
    db=snapshot;lastSnapshot=structuredClone(db);lastSignature=signature;draw();if(tab==='receber')receiveType();
   }
   window.AzzWorkflow?.decorate();
   statusLabel(formDirty||editingChanged?'Fila atualizada • seu formulário foi preservado':'Atualizado às '+new Date().toLocaleTimeString('pt-BR'));
  }catch(error){statusLabel('Sem atualização • '+error.message);if(force||throwOnError)throw error;}
 })();
 try{await refreshPromise;}finally{fetching=false;refreshPromise=null;}
}
async function operationalAction(fn,{message='Operação confirmada pelo servidor.',next=null}={}){
 if(busy)return;
 try{
  assertConnected();busy=true;statusLabel('Salvando no servidor…');
  await fn();formDirty=false;busy=false;window.AzzEconomicSync?.start();
  try{
   await refreshOperational({force:true});
   if(next)go(next);
   if(window.AzzWorkflow)window.AzzWorkflow.tell(message,'success');else msg(message);return true;
  }catch(error){msg('A gravação foi confirmada, mas a consulta falhou. Atualize antes de continuar.');return true;}
 }catch(error){busy=false;statusLabel('Operação sem confirmação • '+error.message);msg(error.message);return false;}
 finally{busy=false;}
}
logout=async function(){window.AzzNF?.reset();window.AzzEconomicSync?.stop();try{await operacional.sair();}catch{}signedIn=false;db=emptyState();lastSnapshot=null;latestSnapshot=null;lastSignature='';signedPhotos.clear();window.AzzWorkflow?.reset();draw();document.body.classList.add('locked');document.getElementById('loginError').textContent='Sessão encerrada.';};
const baseGo=go;
go=function(t){if(window.AzzDrafts)void window.AzzDrafts.capture().catch(()=>{});formDirty=false;if(latestSnapshot){db=structuredClone(latestSnapshot);lastSnapshot=structuredClone(db);lastSignature=JSON.stringify(db);}baseGo(t);window.AzzWorkflow?.decorate();return true;};
createOrder=function(){
 const order={chassis:val('orderChassis').toUpperCase(),model:val('orderModel'),color:val('orderColor'),version:val('orderVersion'),origin:val('orderOrigin')};
 if(!/^[A-Z0-9]{7}$/.test(order.chassis))return msg('Informe exatamente 7 caracteres do chassi.');
 if(db.orders.some(o=>o.chassis===order.chassis))return msg('Esse chassi já está cadastrado.');
 return operationalAction(()=>operacional.criarPedido(order),{message:'Pedido '+order.chassis+' criado. Ele já está na fila de recebimento do Alex.',next:'inicio'});
};
saveReceive=function(used){
 if(used)return msg('O fluxo de seminovos permanece na base aprovada. Esta cópia testa primeiro a sincronização de 0 km.');
 const selected=db.orders.find(o=>o.chassis===val('orderToReceive')&&o.status==='pedido');
 const bres=val('bres'),condition=document.querySelector('input[name="hasDamage"]:checked')?.value;
 const file=$('recvphoto')?.files?.[0],details=val('details'),damages=condition==='Sim'?[...damageFiles]:[];
 if(!selected||!bres||!file||!condition)return msg('Selecione pedido, BRES, foto e condição do veículo.');
 if(condition==='Sim'&&(!details||!damages.length))return msg('Descreva a avaria e anexe ao menos uma foto.');
 return operationalAction(async()=>{
  const image=await fetch(await optimizedImage(file)).then(r=>r.blob());
  const photo=await operacional.enviarFoto(selected.remoteId,image);
  const damagePhotos=[];for(const damaged of damages){const blob=await fetch(await optimizedImage(damaged)).then(r=>r.blob());damagePhotos.push(await operacional.enviarFoto(selected.remoteId,blob));}
  await operacional.receber({id:selected.remoteId,version:selected.remoteVersion,bres,hasDamage:condition==='Sim',details,photo,damagePhotos});
 },{message:'Recebimento de '+selected.chassis+' confirmado. Agora o cadastro aguarda complementação da equipe administrativa.',next:'inicio'});
};
async function sendClassification(key,saleClass,client,seller){
 const car=findcar(key);const entry=db.orders.find(o=>o.chassis===(car?.chassis||key));if(!entry)return msg('Veículo não encontrado.');
 if(!['Test-drive','Salão','Estoque','Vendido'].includes(saleClass))return msg('Escolha a classificação.');
 if(saleClass==='Vendido'&&(!client||!sellers.includes(seller)))return msg('Informe cliente e vendedor.');
 return operationalAction(()=>operacional.classificar({id:entry.remoteId,version:entry.remoteVersion,saleClass,client,seller}),{message:'Classificação de '+key+' salva. O veículo está disponível no estoque.',next:'inicio'});
}
saveComplement=function(key){return sendClassification(key,val('compSale_'+key),val('compClient_'+key),val('compSeller_'+key));};
saveClassification=function(key){return sendClassification(key,val('sale_'+key),val('client_'+key),val('sellerSearch_'+key));};
// Não anunciar gravação local como nuvem enquanto outros contratos são adaptados.
for(const name of ['registerVU','doExit','confirmStockExit','deleteCarPhoto','saveNF','book','cancelBook','prepOK','allanOK','shareDelivery','finishDelivery','registerClient','addDestination','clearData']){
 window[name]=()=>msg('Esta cópia é de teste da sincronização de pedidos e recebimentos. Esta ação continua disponível na versão aprovada e ainda está sendo integrada aqui.');
}
// Fotos do veículo: excluir e incluir de verdade no servidor (gerente e Allan).
const podeFotos=()=>['gerente','allan'].includes(role());
window.deleteCarPhoto=function(id,kind,index){
 if(!podeFotos())return msg('Somente gerente ou Allan podem excluir fotos já salvas.');
 const c=findcar(id);if(!c)return;
 const src=kind==='extra'?c.extraPhotos?.[index]:c[kind],path=c.photoPaths?.[src];
 if(!path)return msg('Não achei esta foto no servidor. Atualize a página e tente de novo.');
 if(!confirm('Excluir esta foto da ficha? Não dá para desfazer.'))return;
 document.querySelectorAll('dialog[open]').forEach(d=>{if(d.querySelector('.vehiclePhotos'))d.close();});
 return operationalAction(()=>operacional.excluirFoto(path),{message:'Foto excluída.'});
};
window.addCarPhoto=async function(id,input){
 const files=[...(input?.files||[])];if(!files.length)return;
 if(!podeFotos())return msg('Somente gerente ou Allan podem incluir fotos.');
 const c=findcar(id);if(!c?.remoteId)return msg('Veículo não encontrado. Atualize a página.');
 const categoria=confirm('É foto de AVARIA?\nOK = Avaria · Cancelar = Outra foto')?'avaria':'extra';
 document.querySelectorAll('dialog[open]').forEach(d=>{if(d.querySelector('.vehiclePhotos'))d.close();});
 return operationalAction(async()=>{for(const f of files){const path=await operacional.enviarFoto(c.remoteId,f);await operacional.incluirFoto({type:c.type,id:c.remoteId,categoria,path});}},{message:files.length>1?files.length+' fotos incluídas.':'Foto incluída.'});
};
const photoBlockOriginal=photoBlock;
photoBlock=function(c){const html=photoBlockOriginal(c);if(!podeFotos()||!c.remoteId)return html;const id=esc(c.plate||c.chassis);return html+`<label class="mini photo-action" style="display:inline-block;margin-top:8px;cursor:pointer">➕ Incluir foto<input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onchange="addCarPhoto('${id}',this)"></label>`;};
document.addEventListener('input',e=>{if(e.target.closest('#app')&&!e.target.closest('.stockToolbar')){formDirty=true;editCounter++;}});
document.addEventListener('change',e=>{if(e.target.closest('#app')&&!e.target.closest('.stockToolbar')){formDirty=true;editCounter++;}});
const authEmailInput=document.getElementById('authEmail');
const authUserInput=document.getElementById('authUser');
authUserInput.addEventListener('change',()=>{if(authEmailInput)authEmailInput.value=AZZ_CONFIG.users[authUserInput.value]?.email||'';});
if(authEmailInput)authEmailInput.value=AZZ_CONFIG.users[authUserInput.value]?.email||'';
document.getElementById('loginOperational').onsubmit=async e=>{
 e.preventDefault();const button=e.target.querySelector('button');const error=document.getElementById('loginError');let loginAccepted=false;button.disabled=true;error.textContent='';button.textContent='Conectando…';
 try{
  const identity=await operacional.entrar(val('authUser'),document.getElementById('authPassword').value,authEmailInput?.value||'');loginAccepted=true;
  document.getElementById('authPassword').value='';$('role').value=phaseRoles[identity.funcao];
  document.getElementById('identity').textContent=identity.nome+' • '+identity.funcao;
  signedIn=true;formDirty=false;await refreshOperational({force:true});document.body.classList.remove('locked');window.AzzEconomicSync?.start();
 }catch(failure){signedIn=false;error.textContent=(loginAccepted?'Seu login foi aceito, mas o painel não carregou. ':'')+failure.message;error.dataset.stage=failure.stage||'PAINEL';statusLabel('Conexão não confirmada.');if(loginAccepted){try{await operacional.sair();}catch{}}}
 finally{document.getElementById('authPassword').value='';button.disabled=false;button.textContent='Entrar no AZZ NEX →';}
};
document.getElementById('reloadOperational').onclick=()=>{
 if(window.AzzDrafts)void window.AzzDrafts.capture().catch(()=>{});
 formDirty=false;refreshOperational({force:true}).catch(error=>msg(error.message)).finally(()=>window.AzzEconomicSync?.start());
};
window.AzzEconomicSync=AzzSync.createScheduler({
 refresh:()=>refreshOperational({throwOnError:true}),
 isActive:()=>signedIn&&!document.hidden&&navigator.onLine!==false
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)window.AzzEconomicSync.pause();else if(signedIn)window.AzzEconomicSync.resume();});
window.addEventListener('offline',()=>window.AzzEconomicSync.pause());
window.addEventListener('online',()=>{if(signedIn&&!document.hidden)window.AzzEconomicSync.resume();});
