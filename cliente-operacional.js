/* Módulo para incorporar à v5.12. Não substitui telas/módulos aprovados. */
(function(root){
'use strict';
function createOperationalClient(config,{fetchImpl=globalThis.fetch,timeout=15000,uuid=()=>crypto.randomUUID()}={}){
 const transport=root.AzzConnection.createConnection(config,{fetchImpl,timeout});
 const base=new URL(config.url).origin;let session=null,capability=null;
 const SESS_KEY='azz-nex-sessao-unica';
 function salvar(){try{if(session)localStorage.setItem(SESS_KEY,JSON.stringify({access_token:session.access_token,refresh_token:session.refresh_token,expires_at:session.expires_at,user:session.user.id,email:session.user.email||'',funcao:session.profile?.funcao||''}));else localStorage.removeItem(SESS_KEY);}catch{}try{root.dispatchEvent(new CustomEvent('azz-sessao',{detail:session}));}catch{}}
 function lerSalva(){try{return JSON.parse(localStorage.getItem(SESS_KEY)||'null');}catch{return null;}}
 let renovando=null;
 async function renovar(forcar=false){
  if(!session?.refresh_token)return;
  const salva=lerSalva();
  if(salva&&salva.user===session.user.id&&salva.expires_at>session.expires_at){session={...session,access_token:salva.access_token,refresh_token:salva.refresh_token,expires_at:salva.expires_at};}
  if(!forcar&&Date.now()<session.expires_at-5*60*1000)return;
  if(renovando)return renovando;
  renovando=(async()=>{
   const r=await fetchImpl(base+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:config.publicKey,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:session.refresh_token})});
   const j=await r.json().catch(()=>({}));
   if(!r.ok||!j.access_token){if(r.status>=400&&r.status<500){session=null;salvar();}throw Error('Sessão encerrada. Entre novamente.');}
   session={...session,access_token:j.access_token,refresh_token:j.refresh_token,expires_at:Date.now()+Number(j.expires_in||3600)*1000};salvar();
  })().finally(()=>{renovando=null;});
  return renovando;
 }
 setInterval(()=>{if(session)renovar().catch(()=>{});},4*60*1000);
 root.addEventListener?.('storage',e=>{if(e.key===SESS_KEY&&session){const s=lerSalva();if(s&&s.user===session.user.id&&s.expires_at>session.expires_at)session={...session,access_token:s.access_token,refresh_token:s.refresh_token,expires_at:s.expires_at};}});
 function current(){
  if(!session||Date.now()>=session.expires_at){if(!session?.refresh_token){session=null;throw Error('Sessão encerrada. Entre novamente.');}}
  return session;
 }
 const validId=id=>{if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))throw Error('Identificador inválido.');return id;};
 async function request(path,options={}){
  if(session)await renovar();
  try{return await transport.request(path,{...options,token:current().access_token});}
  catch(error){if(error.status===401)session=null;throw error;}
 }
 async function rpc(name,body){return request('/rest/v1/rpc/'+name,{method:'POST',body});}
 async function list(table){
  const rows=[];
  for(let offset=0;;){
   const page=await request(`/rest/v1/${table}?select=*&order=id.asc&limit=500&offset=${offset}`);
   if(!Array.isArray(page))throw Error('Resposta de consulta inválida.');
   rows.push(...page);offset+=page.length;if(page.length===0)break;
  }
  return rows;
 }
 async function upload(vehicleId,file){
  validId(vehicleId);await renovar();const user=current();
  if(!['gerente','aprendiz','preparador','vendedor','entregador'].includes(user.profile.funcao))throw Error('Envio reservado ao recebimento.');
  const extensions={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
  if(!file||!extensions[file.type]||file.size<=0||file.size>10485760)throw Error('Use JPEG, PNG ou WebP de até 10 MiB.');
  const name=`integracao-v1/${validId(user.user.id)}/${vehicleId}/${validId(uuid())}.${extensions[file.type]}`;
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),timeout);
  try{
   const response=await fetchImpl(base+'/storage/v1/object/azz-nex-teste-v1/'+name,{
    method:'POST',body:file,signal:controller.signal,
    headers:{apikey:config.publicKey,Authorization:'Bearer '+user.access_token,'Content-Type':file.type,'x-upsert':'false'}
   });
   if(!response.ok){if(response.status===401)session=null;throw Error('O Storage recusou o envio (HTTP '+response.status+').');}
   return 'azz-nex-teste-v1/'+name;
  }catch(error){
   if(controller.signal.aborted)throw Error('Envio sem confirmação por tempo esgotado. Atualize antes de tentar novamente.');
   if(error instanceof TypeError)throw Error('Envio sem confirmação por falha de rede. Atualize antes de tentar novamente.');
   throw error;
  }finally{clearTimeout(timer);}
 }
 async function photoURL(path){
  if(!/^azz-nex-teste-v1\/integracao-v1\/[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$/.test(path))throw Error('Caminho de imagem inválido.');
  const data=await request('/storage/v1/object/sign/'+path,{method:'POST',body:{expiresIn:600}});
  if(!data||typeof data.signedURL!=='string'||!data.signedURL.startsWith('/object/sign/'+path+'?'))throw Error('URL temporária inválida.');
  return base+'/storage/v1'+data.signedURL;
 }
 async function uploadNF(vehicle,file){
  validId(vehicle.remoteId);await renovar();const user=current();
  if(!['gerente','aprendiz','secretaria'].includes(user.profile.funcao))throw Error('Somente gerente, Allan ou secretária podem anexar notas.');
  if(!file||file.size<=0||file.size>20971520)throw Error('Selecione um PDF ou imagem de até 20 MiB.');
  const bytes=new Uint8Array(await file.slice(0,16).arrayBuffer());let mime='',ext='';
  if(bytes[0]===37&&bytes[1]===80&&bytes[2]===68&&bytes[3]===70&&bytes[4]===45){mime='application/pdf';ext='pdf';}
  else if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255){mime='image/jpeg';ext='jpg';}
  else if(bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71&&bytes[4]===13&&bytes[5]===10&&bytes[6]===26&&bytes[7]===10){mime='image/png';ext='png';}
  else if(String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP'){mime='image/webp';ext='webp';}
  if(!mime)throw Error('Arquivo inválido. Use o PDF original da nota ou uma imagem JPEG, PNG ou WebP.');
  if(!['novo','seminovo'].includes(vehicle.type))throw Error('Veículo inválido.');
  const name=`nf-v1/${validId(user.user.id)}/${vehicle.type}/${vehicle.remoteId}/${validId(uuid())}.${ext}`;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);
  try{
   const response=await fetchImpl(base+'/storage/v1/object/azz-nex-notas-v1/'+name,{method:'POST',body:file,signal:controller.signal,headers:{apikey:config.publicKey,Authorization:'Bearer '+user.access_token,'Content-Type':mime,'x-upsert':'false'}});
   if(!response.ok)throw Error('O envio da nota não foi confirmado (HTTP '+response.status+').');
   return {path:'azz-nex-notas-v1/'+name,mime,size:file.size};
  }catch(error){if(controller.signal.aborted)throw Error('O envio da nota demorou demais. Confira a conexão antes de repetir.');throw error;}finally{clearTimeout(timer);}
 }
 async function documentURL(path){
  if(!/^azz-nex-notas-v1\/nf-v1\/[0-9a-f-]{36}\/(novo|seminovo)\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(pdf|jpg|png|webp)$/.test(path))throw Error('Documento inválido.');
  const data=await request('/storage/v1/object/sign/'+path,{method:'POST',body:{expiresIn:600}});
  if(!data||typeof data.signedURL!=='string'||!data.signedURL.startsWith('/object/sign/'+path+'?'))throw Error('Não foi possível abrir a nota.');
  return base+'/storage/v1'+data.signedURL;
 }
 return {
  async entrar(name,password,emailInput){
   const user=config.users[name];if(!user)throw Error('Usuário não configurado.');
   const email=String(emailInput||user.email||'').trim();if(!email&&!config.authEndpoint)throw Error('Informe seu e-mail de acesso.');
   session=null;capability=null;const candidate=config.authEndpoint?await transport.loginName(name,password,user.role):await transport.login(email,password,user.role);
   if(user.id&&candidate.user.id!==user.id){try{await transport.request('/auth/v1/logout',{method:'POST',token:candidate.access_token});}catch{}throw Error('O e-mail informado não corresponde à pessoa selecionada. Confira seu nome e e-mail.');}
   session=candidate;salvar();
   return {nome:session.profile.nome,funcao:session.profile.funcao};
  },
  async retomar(){
   const s=lerSalva();if(!s?.refresh_token||!s.user)return null;
   session={access_token:s.access_token,refresh_token:s.refresh_token,expires_at:s.expires_at,user:{id:s.user,email:s.email},profile:null};
   try{
    await renovar(Date.now()>=s.expires_at-5*60*1000);
    const p=await transport.request('/rest/v1/perfis?select=usuario_id,nome,funcao&usuario_id=eq.'+encodeURIComponent(s.user),{token:session.access_token});
    if(!Array.isArray(p)||p.length!==1)throw Error('Perfil não encontrado.');
    session.profile=p[0];capability=null;salvar();
    return {nome:p[0].nome,funcao:p[0].funcao};
   }catch(e){
    session=null;
    const negado=e&&(e.status===400||e.status===401||e.status===403||/Sessão encerrada/.test(e.message||''));
    if(negado){try{localStorage.removeItem(SESS_KEY);}catch{}return null;}
    const erro=Error('Sem conexão para abrir o acesso salvo.');erro.temporario=true;throw erro;   // rede: mantém o acesso salvo e tenta de novo
   }
  },
  temAcessoSalvo(){const s=lerSalva();return !!(s&&s.refresh_token&&s.user);},
  async sair(){const token=session?.access_token;session=null;salvar();if(token)await transport.request('/auth/v1/logout',{method:'POST',token});},
  async capacidades({force=false}={}){
   if(capability&&!force)return capability;
   try{capability=await rpc('azz_teste_v2_capacidades',{});}
   catch(error){if(error.status===404)capability={versao:1};else throw error;}
   return capability;
  },
  corrigirCadastro:r=>rpc('azz_teste_v6_cadastro',{p_tipo:r.type,p_id:validId(r.id),p_versao:r.version,p_dados:r.data}),
  excluirCadastro:r=>rpc('azz_teste_v6_excluir',{p_tipo:r.type,p_id:validId(r.id),p_versao:r.version}),
  listarNotas:()=>list('azz_teste_v4_notas'),enviarNF:uploadNF,urlNF:documentURL,
  anexarNF:n=>rpc('azz_teste_v4_anexar_nf',{p_tipo:n.type,p_id:validId(n.id),p_versao:n.version,p_caminho:n.path,p_nome:n.name}),
  listarVUs:()=>list('azz_teste_v2_vus'),listarMovimentacoes:()=>list('azz_teste_v2_movimentacoes'),listarArquivosV2:()=>list('azz_teste_v2_arquivos'),listarAuditoriaV2:()=>list('azz_teste_v2_auditoria'),
  criarVUCompleto:o=>rpc('azz_teste_v3_criar_vu',{p_placa:String(o.plate||'').toUpperCase(),p_modelo:o.model,p_cor:o.color,p_origem:o.origin,p_ano:o.year,p_marca:o.brand,p_fipe:o.fipe||null}),
  criarVU:o=>rpc('azz_teste_v2_criar_vu',{p_placa:String(o.plate||'').toUpperCase(),p_modelo:o.model,p_cor:o.color,p_origem:o.origin}),
  receberVU:r=>rpc('azz_teste_v2_receber_vu',{p_id:validId(r.id),p_versao:r.version,p_classe:r.class,p_checklist:r.checklist,p_avaria:r.hasDamage,p_descricao:r.details,p_foto:r.photo,p_fotos:r.photos||[]}),
  sairVeiculo:r=>rpc('azz_teste_v2_sair',{p_tipo:r.type,p_id:validId(r.id),p_versao:r.version,p_motivo:r.reason,p_destino:r.destination||'',p_foto_nf:r.photo||null}),
  atualizarNF:r=>rpc('azz_teste_v2_nf',{p_id:validId(r.id),p_versao:r.version,p_status:r.status,p_observacao:r.observation||'',p_foto:r.photo||null}),
  listarVeiculos:()=>list('azz_teste_v1_veiculos'),listarArquivos:()=>list('azz_teste_v1_arquivos'),listarAuditoria:()=>list('azz_teste_v1_auditoria'),
  conferirOnDemand:(id,itens)=>rpc('azz_on_demand_conferir',{p_id:validId(id),p_itens:itens||{}}),
  criarSimplesCompra:o=>rpc('azz_simples_compra_criar',{p_placa:String(o.plate||'').toUpperCase(),p_marca:o.brand,p_modelo:o.model,p_ano:o.year,p_cor:o.color}),
  criarOnDemand:o=>rpc('azz_on_demand_criar',{p_chassi:String(o.chassis||'').toUpperCase(),p_placa:String(o.plate||'').toUpperCase(),p_modelo:o.model,p_cor:o.color,p_versao:o.version||'',p_itens:o.itens||{}}),
  criarPedido:order=>rpc('azz_teste_v1_criar',{p_chassi:String(order.chassis||'').toUpperCase(),p_modelo:order.model,p_cor:order.color,p_versao:order.version||'',p_origem:order.origin}),
  enviarFoto:upload,
  receber:receipt=>rpc('azz_teste_v1_receber',{p_id:validId(receipt.id),p_versao:receipt.version,p_bres:receipt.bres,p_avaria:receipt.hasDamage,p_descricao:receipt.details||'',p_foto:receipt.photo,p_fotos_avarias:receipt.damagePhotos||[]}),
  classificar:entry=>rpc('azz_teste_v1_classificar',{p_id:validId(entry.id),p_versao:entry.version,p_classificacao:entry.saleClass,p_cliente:entry.client||'',p_vendedor:entry.seller||''}),
  urlFoto:photoURL,
  receberTroca:o=>rpc('azz_vu_troca_receber',{p_id:validId(o.id),p_versao:o.version,p_dados:o.dados,p_fotos:o.fotos||[]}),
  completarTroca:o=>rpc('azz_vu_troca_completar',{p_id:validId(o.id),p_versao:o.version,p_modelo:o.model,p_cor:o.color,p_marca:o.brand||null,p_ano:o.year||null,p_fipe:o.fipe||null}),
  excluirFoto:path=>rpc('azz_foto_excluir',{p_caminho:path}),
  incluirFoto:f=>rpc('azz_foto_incluir',{p_tipo:f.type,p_id:validId(f.id),p_categoria:f.categoria,p_caminho:f.path}),
  identidade:()=>{const s=current();return {nome:s.profile.nome,funcao:s.profile.funcao};}
 };
}
root.AzzOperational={createOperationalClient};
})(globalThis);
