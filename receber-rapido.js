/* AZZ NEX · Receber 0 km — tela rápida com botões (pedido do gerente, 05/12).
   1) toca no carro da fila  2) BRES  3) 📷 foto do chassi  4) Sem avaria / Tem avaria (texto + foto)  5) ✅ Recebido.
   Grava pelo mesmo caminho de antes (operacional.enviarFoto + operacional.receber → azz_teste_v1_receber).
   11/12: ➕ cadastrar 0 km ou usado que não estava no sistema e já receber; usado recebe pelo checklist rápido (AzzTroca). */
'use strict';
(function(){
 if(typeof receive!=='function')return;
 const legacyReceive=receive, legacyType=receiveType, legacyFromQueue=window.receiveFromQueue;
 let modo='rapido';
 const semUsado=()=>document.getElementById('role')?.value==='secretaria';
 let tipoRec=null; // 11/12 (gerente): primeiro escolhe 🚗 0 km ou 🔁 Usado
 const usados=()=>(db.vuOrders||[]).filter(o=>o.status==='pedido');
 // 11/12 (gerente): ➕ cadastrar no próprio Receber o carro que chegou e ainda não estava no sistema (gerente, Allan, Alex e Levy)
 const MODELOS={'Kwid':['KWID EVO','KWID TECHNO','KWID OUTSIDER'],'Kardian':['KARDIAN VIBE','KARDIAN EVO MT','KARDIAN EVO AT','KARDIAN TECHNO','KARDIAN ICONIC'],
  'Duster':['DUSTER ZEN','DUSTER INTENSE MT','DUSTER INTENSE AUT','DUSTER ICONIC 1.6','DUSTER ICONIC 1.3'],'Niagara':['NIAGRA EVOLUTION MT','NIAGRA EVOLUTION AT','NIAGRA ICONIC'],
  'Boreal':['BOREAL EVO','BOREAL TECHNO','BOREAL ICONIC'],'Outros':['MASTER','KANGOO ADVANCE','MEGANE','OROCH']};
 const CORES=['BRANCO','PRETO','CINZA','PRATA','VERMELHO','AZUL','OUTRA'];
 const ORIG0=['Galpão Pirangi','Campo Grande','Barra','Outra loja'],ORIGU=['Troca','Simples compra','Outra loja'];
 /* 🛒 Simples compra (gerente 17/12): usado comprado do cliente na porta da loja. Não tem pedido, o sistema não integra → marca/modelo/ano/cor à mão. */
 const simples=()=>cad&&cad.tipo!=='0km'&&cad.origin==='Simples compra';
 let cad=null; // {tipo:'0km'|'usado', id, fam, model, color, corOutra, origin, enviando}
 const placaOk=p=>/^[A-Z]{3}(?:[0-9][A-Z][0-9]{2}|[0-9]{4})$/.test(p);
 const novoEstado=()=>({sel:null,busca:'',bres:'',foto:null,fotoUrl:'',avaria:null,desc:'',avFotos:[],itens:{},obs:'',enviando:false});
 /* 🚘 On Demand (gerente 17/12): a conferência do que veio no carro é no RECEBER, junto com a foto (o cadastro é só chassi/placa/modelo/cor). */
 const OD_ITENS=[['manual','📘 Manual',['Veio','Não veio']],['calotas','🛞 Calotas',['Veio','Não veio','Roda de liga']],['chave','🔑 Chave reserva',['Veio','Não veio']],['tapetes','🧽 Tapetes',['Veio','Não veio']]];
 const ehOD=o=>!!o&&/on ?demand/i.test(String(o.origin||''));
 const odOk=()=>OD_ITENS.every(([k])=>st.itens[k]);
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
  // 11/12: usado da fila abre o checklist rápido do seminovo (não mais o formulário antigo, complexo)
  if((db.vuOrders||[]).some(o=>o.plate===key&&o.status==='pedido')){if(window.AzzTroca){tipoRec='usado';window.AzzTroca.receber(key);return;}modo='legado';return legacyFromQueue(key);}
  modo='rapido';tipoRec='0km';st=novoEstado();st.sel=key;
  if(go('receber')===false)return;
  pintar();
 };
 const goAntes=go;
 go=function(t){if(t!=='receber'){modo='rapido';tipoRec=null;}return goAntes.apply(this,arguments);};

 /* 29/12 (gerente): ao lado do carro, o cliente e o pedido quando houver venda (planilha; senão pedido no Dealernet). */
 const cliCh={};let cliBusc=false;
 function cliHtml(ch){const v=cliCh[String(ch||'').toUpperCase()];if(!v||!(v.cliente||v.pedido))return '';
  return `<i class="rrCli"><b>${e(v.cliente||'')}</b>${v.pedido?`<small>Pedido ${e(v.pedido)}</small>`:''}</i>`;}
 async function buscarCli(lista){
  const falta=lista.map(o=>String(o.chassis||'').toUpperCase()).filter(c=>c&&!(c in cliCh));if(!falta.length||cliBusc)return;
  cliBusc=true;falta.forEach(c=>cliCh[c]={});let achou=false;
  try{const s=JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');if(!s?.access_token)return;
   const h={apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+s.access_token};
   const r=await fetch(AZZ_CONFIG.url+'/rest/v1/vendas?select=chassi,cliente,pedido&cancelada_em=is.null&chassi=in.('+falta.map(encodeURIComponent).join(',')+')',{headers:h});
   if(r.ok)for(const v of await r.json()){const c=String(v.chassi||'').toUpperCase();if(cliCh[c]){cliCh[c]={cliente:v.cliente,pedido:v.pedido};achou=true;}}
   const sem=falta.filter(c=>!cliCh[c].cliente);
   if(sem.length){const r2=await fetch(AZZ_CONFIG.url+'/rest/v1/dealernet_pedidos?select=chassi,cliente,pedido,status&or=('+sem.map(c=>'chassi.ilike.*'+encodeURIComponent(c)).join(',')+')',{headers:h});
    if(r2.ok)for(const d of await r2.json()){if(/cancel/i.test(d.status||''))continue;const c=String(d.chassi||'').toUpperCase().slice(-7);if(cliCh[c]&&!cliCh[c].cliente){cliCh[c]={cliente:d.cliente,pedido:d.pedido};achou=true;}}}
  }catch{}finally{cliBusc=false;}
  if(achou&&!st.sel&&tipoRec!=='usado'&&!cad)try{pintar();}catch{}
 }
 function completo(){return !!(pedido()&&(!ehOD(pedido())||odOk())&&st.bres.trim()&&st.foto&&st.avaria&&(st.avaria==='Não'||(st.desc.trim().length>=2&&st.avFotos.length)));}
 function falta(){return ehOD(pedido())&&!odOk()?'Marque o que veio no carro (manual, calotas, chave reserva, tapetes).':!st.bres.trim()?'Falta o BRES.':!st.foto?'Falta a foto do chassi.':!st.avaria?'Marque se tem avaria.':st.avaria==='Sim'&&st.desc.trim().length<2?'Escreva qual é a avaria.':st.avaria==='Sim'&&!st.avFotos.length?'Tire ao menos 1 foto da avaria.':'';}
 function atualizarBotao(){const b=document.querySelector('#rrBox .rrOk');if(b){b.disabled=!completo()||st.enviando;}const f=document.querySelector('#rrBox .rrFalta');if(f)f.textContent=st.enviando?'':falta();}

 function pintar(){
  const box=document.getElementById('rrBox');if(!box)return;
  const lista=pendentes();
  if(st.sel&&!pedido())st.sel=null;
  if(cad){box.innerHTML=telaCad();return;}
  if(!st.sel&&!tipoRec&&semUsado())tipoRec='0km';   // 22/12 gerente: a Tailane não recebe usado — vai direto para o 0 km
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
    <button type="button" class="rrNovo" data-rr="cad" data-v="usado">➕ Usado que não está na lista · cadastrar e receber</button>
    <div class="rrLista">${cs.map(o=>`<button type="button" class="rrCarro" data-rr="usado" data-pl="${e(o.plate)}"><b>${e(o.plate)}</b><span>${e(o.model&&!/^a informar$/i.test(o.model)?o.model+(o.year?' · '+o.year:''):'Modelo a informar')}</span><small>${e([o.color&&!/^a informar$/i.test(o.color)?o.color:'',o.client||'',o.seller?'vend. '+o.seller:''].filter(Boolean).join(' · '))}</small></button>`).join('')||'<p class="rrSub">Nenhum usado esperando chegada.</p>'}</div>`;
   return;
  }
  if(!st.sel){
   const q=sa(st.busca).trim();
   const cs=lista.filter(o=>!q||sa([o.chassis,o.model,o.color,o.version,o.origin].join(' ')).includes(q));
   box.innerHTML=`<div class="rrTopo"><button type="button" class="rrTroca" data-rr="tipo" data-v="">← Voltar</button><h2>🚗 Receber 0 km</h2><span class="rrN">${lista.length}</span></div>
    <p class="rrSub">Toque no carro que chegou.</p>
    ${lista.length>4?`<input class="rrBusca" data-rr="busca" placeholder="🔎 Final do chassi ou modelo" value="${e(st.busca)}" autocapitalize="characters">`:''}
    <button type="button" class="rrNovo" data-rr="cad" data-v="0km">➕ 0 km que não está na lista · cadastrar e receber</button>
    <div class="rrLista">${cs.map(o=>`<button type="button" class="rrCarro" data-rr="sel" data-ch="${e(o.chassis)}"><b>${e(o.chassis)}</b><span>${e(o.model||'')}${o.version?' · '+e(o.version):''}</span><small>${e(o.color||'')}${o.origin?' · '+e(o.origin):''}</small>${cliHtml(o.chassis)}</button>`).join('')||'<p class="rrSub">Nenhum pedido esperando chegada.</p>'}</div>
`;
   buscarCli(lista);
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
   ${ehOD(pedido())?`<div class="rrPasso"><span class="rrNum ${odOk()?'ok':''}">4</span><div><b>🚘 On Demand · o que veio no carro?</b>
     ${OD_ITENS.map(([k,n,ops])=>`<div class="rrOdItem"><span>${n}</span><div class="rrBts">${ops.map(v=>`<button type="button" data-rr="odItem" data-k="${k}" data-v="${e(v)}" class="${st.itens[k]===v?'on':''}">${e(v)}</button>`).join('')}</div></div>`).join('')}
     <textarea class="rrTxt" data-rr="odObs" placeholder="Obs.: veio mais alguma coisa? (triângulo, macaco, documento, kit…)">${e(st.obs)}</textarea></div></div>`:''}
   <button type="button" class="rrOk" data-rr="ok" ${completo()&&!st.enviando?'':'disabled'}>${st.enviando?'Salvando…':'✅ Recebido'}</button>
   <p class="rrFalta">${st.enviando?'':falta()}</p>`;
 }

 document.addEventListener('click',ev=>{
  const b=ev.target.closest('#rrBox [data-rr]');if(!b||b.tagName==='INPUT'||b.tagName==='TEXTAREA')return;
  const a=b.dataset.rr;
  if(a==='tipo'){tipoRec=b.dataset.v||null;st=novoEstado();cad=null;pintar();return;}
  if(a==='cad'){cad={tipo:b.dataset.v,tipo0:'',placa:'',id:'',fam:'',model:'',color:'',corOutra:'',origin:b.dataset.v==='0km'?'Galpão Pirangi':'Troca',enviando:false};pintar();setTimeout(()=>document.querySelector('#rrBox [data-rr=cadId]')?.focus(),50);return;}
  if(a==='cadSair'){if(cad?.enviando)return;cad=null;pintar();return;}
  if(a==='cadFam'){cad.fam=b.dataset.v;cad.model='';pintar();return;}
  if(a==='cadMod'){cad.model=b.dataset.v;pintar();return;}
  if(a==='cadCor'){cad.color=b.dataset.v;pintar();if(cad.color==='OUTRA')setTimeout(()=>document.querySelector('#rrBox [data-rr=cadCorOutra]')?.focus(),50);return;}
  if(a==='cadOri'){cad.origin=b.dataset.v;pintar();return;}
  if(a==='cadTipo0'&&b.dataset.v==='compra'){cad={tipo:'usado',tipo0:'',placa:'',id:'',fam:'',model:'',marca:'',ano:'',color:'',corOutra:'',origin:'Simples compra',fromCompra:true,enviando:false};pintar();setTimeout(()=>document.querySelector('#rrBox [data-rr=cadId]')?.focus(),50);return;}
  if(a==='cadTipo0'){cad.tipo0=b.dataset.v;cad.origin=b.dataset.v==='od'?'On Demand':b.dataset.v==='compra'?'Compra':(ORIG0.includes(cad.origin)?cad.origin:'Galpão Pirangi');pintar();return;}
  if(a==='cadOk'){cadastrar();return;}
  if(a==='usado'){window.AzzTroca?.receber(b.dataset.pl);return;}
  if(a==='sel'){st=novoEstado();st.sel=b.dataset.ch;pintar();setTimeout(()=>document.querySelector('#rrBox .rrBres')?.focus(),50);return;}
  if(a==='trocar'){if(st.enviando)return;st=novoEstado();pintar();return;}
  if(a==='av'){st.avaria=b.dataset.v;pintar();return;}
  if(a==='odItem'){st.itens[b.dataset.k]=b.dataset.v;pintar();return;}
  if(a==='limpaAv'){st.avFotos=[];pintar();return;}
  if(a==='legado'){modo='legado';go('receber');return;}
  if(a==='ok')salvar();
 });
 document.addEventListener('input',ev=>{
  const t=ev.target.closest('#rrBox [data-rr]');if(!t)return;
  const a=t.dataset.rr;
  if(a==='cadMarca'){cad.marca=t.value.toUpperCase();cadBotao();return;}
  if(a==='cadAno'){cad.ano=t.value.replace(/\D/g,'').slice(0,4);if(t.value!==cad.ano)t.value=cad.ano;cadBotao();return;}
  if(a==='cadPlaca'){cad.placa=t.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,7);if(t.value!==cad.placa)t.value=cad.placa;cadBotao();return;}
  if(a==='cadId'||a==='cadModTxt'||a==='cadCorOutra'){const k={cadId:'id',cadModTxt:'model',cadCorOutra:'corOutra'}[a];cad[k]=a==='cadId'?t.value.toUpperCase().replace(/[^A-Z0-9]/g,''):t.value.toUpperCase();if(a==='cadId'&&t.value!==cad.id){const p=t.selectionStart;t.value=cad.id;try{t.setSelectionRange(p,p);}catch{}}cadBotao();return;}
  if(a==='busca'){st.busca=t.value;const pos=t.selectionStart;pintar();const n=document.querySelector('#rrBox .rrBusca');if(n){n.focus();try{n.setSelectionRange(pos,pos);}catch{}}return;}
  if(a==='bres'){st.bres=t.value;document.querySelector('#rrBox .rrPasso .rrNum')?.classList.toggle('ok',!!st.bres.trim());atualizarBotao();return;}
  if(a==='desc'){st.desc=t.value;atualizarBotao();return;}
  if(a==='odObs'){st.obs=t.value;return;}
 });
 document.addEventListener('change',ev=>{
  const t=ev.target.closest('#rrBox input[type=file][data-rr]');if(!t)return;
  const f=t.files?.[0];if(!f)return;
  if(t.dataset.rr==='foto'){st.foto=f;try{if(st.fotoUrl)URL.revokeObjectURL(st.fotoUrl);st.fotoUrl=URL.createObjectURL(f);}catch{}}
  else{if(st.avFotos.length>=10){msg('Limite de 10 fotos de avaria.');return;}st.avFotos.push(f);}
  t.value='';pintar();
 });

 function cadCor(){return cad.color==='OUTRA'?cad.corOutra.trim():cad.color;}
 function cadFalta(){
  if(!cad)return '';
  if(cad.tipo==='0km'){
   if(!cad.tipo0)return 'Escolha o que é: galpão/loja, On Demand ou compra.';
   if(!/^[A-Z0-9]{7}$/.test(cad.id))return 'Digite os 7 últimos do chassi.';
   if(cad.tipo0==='od'&&!placaOk(cad.placa))return 'Digite a placa (On Demand já vem emplacado).';
   if([...(db.orders||[]),...(db.cars||[])].some(o=>String(o.chassis||'').toUpperCase()===cad.id))return 'Esse chassi já está no sistema — procure na lista.';
  }else{
   if(!placaOk(cad.id))return 'Digite a placa (ex.: ABC1D23).';
   if((db.vuOrders||[]).some(o=>o.plate===cad.id)||(db.cars||[]).some(c=>c.plate===cad.id))return 'Essa placa já está no sistema — procure na lista.';
  }
  if(simples()&&String(cad.marca||'').trim().length<2)return 'Digite a marca.';
  if(String(cad.model||'').trim().length<2)return 'Escolha o modelo.';
  if(simples()){const y=+cad.ano,ag=new Date().getFullYear();if(!(y>=1950&&y<=ag+1))return 'Digite o ano do modelo (ex.: 2019).';}
  if(cadCor().length<2)return 'Escolha a cor.';
  if(!cad.origin)return 'Escolha de onde veio.';
  return '';
 }
 function cadBotao(){const b=document.querySelector('#rrBox .rrOk');if(b)b.disabled=!!cadFalta()||cad.enviando;const f=document.querySelector('#rrBox .rrFalta');if(f)f.textContent=cad.enviando?'':cadFalta();}
 function telaCad(){
  const z=cad.tipo==='0km',bt=(acao,v,on,txt)=>`<button type="button" data-rr="${acao}" data-v="${e(v)}" class="${on?'on':''}">${e(txt||v)}</button>`;
  return `<div class="rrTopo"><button type="button" class="rrTroca" data-rr="cadSair">← Voltar</button><h2>${z?'➕ Cadastrar 0 km':simples()?'🛒 Simples compra':'➕ Cadastrar usado'}</h2></div>
   <p class="rrSub">${simples()?'Usado comprado do cliente na porta da loja (não tem pedido, por isso preencha tudo à mão).':'Carro que chegou e ainda não estava no sistema.'} Depois de cadastrar, já abre o recebimento${z?'':' (checklist do seminovo)'}.</p>
   ${z?`<div class="rrPasso"><span class="rrNum ${cad.tipo0?'ok':''}">0</span><div><b>O que é?</b>
    <div class="rrGrade">${bt('cadTipo0','galpao',cad.tipo0==='galpao','📦 Galpão / outra loja')}${bt('cadTipo0','od',cad.tipo0==='od','🚘 On Demand (emplacado)')}${semUsado()?'':bt('cadTipo0','compra',false,'🛒 Simples compra (usado do cliente)')}</div></div></div>`:''}
   <div class="rrPasso"><span class="rrNum ${(z?/^[A-Z0-9]{7}$/.test(cad.id)&&(cad.tipo0!=='od'||placaOk(cad.placa)):placaOk(cad.id))?'ok':''}">1</span><div><b>${z?'Chassi (7 últimos)':'Placa'}</b>
    <input class="rrBres" data-rr="cadId" maxlength="${z?7:8}" placeholder="${z?'Ex.: J768258':'Ex.: ABC1D23'}" value="${e(cad.id)}" autocapitalize="characters" autocomplete="off" spellcheck="false">
    ${z&&cad.tipo0==='od'?`<b style="display:block;margin-top:8px">Placa</b><input class="rrBres" data-rr="cadPlaca" maxlength="7" placeholder="Ex.: ABC1D23" value="${e(cad.placa)}" autocapitalize="characters" autocomplete="off" spellcheck="false">`:''}</div></div>
   <div class="rrPasso"><span class="rrNum ${cad.model?'ok':''}">2</span><div><b>Modelo</b>
    ${z?`<div class="rrGrade">${Object.keys(MODELOS).map(f=>bt('cadFam',f,cad.fam===f)).join('')}</div>
     ${cad.fam?`<div class="rrGrade sub">${MODELOS[cad.fam].map(m=>bt('cadMod',m,cad.model===m)).join('')}</div>`:''}`
    :`${simples()?`<input class="rrBres" data-rr="cadMarca" placeholder="Marca (ex.: CHEVROLET, HYUNDAI)" value="${e(cad.marca||'')}" autocapitalize="characters" autocomplete="off">`:''}<input class="rrBres" data-rr="cadModTxt" placeholder="Ex.: ONIX LT 1.0, HB20 SENSE" value="${e(cad.model)}" autocapitalize="characters" autocomplete="off">${simples()?`<input class="rrBres" data-rr="cadAno" inputmode="numeric" maxlength="4" placeholder="Ano do modelo (ex.: 2019)" value="${e(cad.ano||'')}">`:''}`}</div></div>
   <div class="rrPasso"><span class="rrNum ${cadCor().length>=2?'ok':''}">3</span><div><b>Cor</b>
    <div class="rrGrade">${CORES.map(c=>bt('cadCor',c,cad.color===c,c==='OUTRA'?'Outra':c)).join('')}</div>
    ${cad.color==='OUTRA'?`<input class="rrBres" data-rr="cadCorOutra" placeholder="Qual cor?" value="${e(cad.corOutra)}" autocapitalize="characters">`:''}</div></div>
   ${(z&&cad.tipo0!=='galpao')||(simples()&&cad.fromCompra)?'':`<div class="rrPasso"><span class="rrNum ${cad.origin?'ok':''}">4</span><div><b>De onde veio?</b>
    <div class="rrGrade">${(z?ORIG0:ORIGU).map(o=>bt('cadOri',o,cad.origin===o)).join('')}</div></div></div>`}
   <button type="button" class="rrOk" data-rr="cadOk" ${cadFalta()||cad.enviando?'disabled':''}>${cad.enviando?'Salvando…':'✅ Cadastrar e receber'}</button>
   <p class="rrFalta">${cad.enviando?'':cadFalta()}</p>`;
 }
 async function cadastrar(){
  if(!cad||cad.enviando||cadFalta()){cadBotao();return;}
  const c={...cad,color:cadCor(),model:String(cad.model).trim()};cad.enviando=true;pintar();
  let ok=false;
  try{
   if(c.tipo==='0km'&&c.tipo0==='od')ok=await operationalAction(()=>operacional.criarOnDemand({chassis:c.id,plate:c.placa,model:c.model,color:c.color,version:'',itens:{}}),{message:'🚘 On Demand '+c.id+' · '+c.placa+' cadastrado. Agora complete o recebimento e a conferência.'});
   else if(c.tipo==='0km')ok=await operationalAction(()=>operacional.criarPedido({chassis:c.id,model:c.model,color:c.color,version:'',origin:c.origin}),{message:'✅ '+c.id+' cadastrado. Agora complete o recebimento.'});
   else if(c.origin==='Simples compra')ok=await operationalAction(()=>operacional.criarSimplesCompra({plate:c.id,brand:c.marca,model:c.model,year:+c.ano,color:c.color}),{message:'🛒 '+c.id+' cadastrado (simples compra). Agora faça o checklist do recebimento.'});
   else ok=await operationalAction(()=>operacional.criarVU({plate:c.id,model:c.model,color:c.color,origin:c.origin}),{message:'✅ '+c.id+' cadastrado. Agora faça o checklist do recebimento.'});
  }finally{
   if(ok){cad=null;
    if(c.tipo==='0km'){tipoRec='0km';st=novoEstado();st.sel=c.id;if(typeof tab!=='undefined'&&tab!=='receber'&&!document.getElementById('levyApp'))go('receber');pintar();setTimeout(()=>document.querySelector('#rrBox .rrBres')?.focus(),80);}
    else{tipoRec='usado';st=novoEstado();pintar();setTimeout(()=>window.AzzTroca?.receber(c.id),300);}
   }else if(cad){cad.enviando=false;pintar();}
  }
 }
 // Levy (11/12): o app dele mostra esta mesma tela (levy.js → tela 'receber' com #rrBox)
 window.AzzReceber={pintar(){pintar();},abrir0km(ch){modo='rapido';cad=null;tipoRec='0km';st=novoEstado();st.sel=ch;if(typeof tab!=='undefined'&&tab!=='receber')go('receber');pintar();setTimeout(()=>document.querySelector('#rrBox .rrBres')?.focus(),80);},limpar(){modo='rapido';tipoRec=null;cad=null;st=novoEstado();}};

 async function salvar(){
  const o=pedido();if(!o||st.enviando)return;
  if(!completo()){atualizarBotao();return;}
  st.enviando=true;atualizarBotao();
  const b=document.querySelector('#rrBox .rrOk');if(b)b.textContent='Salvando…';
  const od=ehOD(o)?{...st.itens,obs:st.obs.trim()}:null;
  const dados={bres:st.bres.trim(),hasDamage:st.avaria==='Sim',details:st.avaria==='Sim'?st.desc.trim():'',foto:st.foto,av:[...st.avFotos]};
  try{
   await operationalAction(async()=>{
    const image=await fetch(await optimizedImage(dados.foto)).then(r=>r.blob());
    const photo=await operacional.enviarFoto(o.remoteId,image);
    const damagePhotos=[];for(const f of dados.av){const blob=await fetch(await optimizedImage(f)).then(r=>r.blob());damagePhotos.push(await operacional.enviarFoto(o.remoteId,blob));}
    await operacional.receber({id:o.remoteId,version:o.remoteVersion,bres:dados.bres,hasDamage:dados.hasDamage,details:dados.details,photo,damagePhotos});
    if(od)await operacional.conferirOnDemand(o.remoteId,od);
   },{message:'✅ '+o.chassis+' recebido.',next:'inicio'});
  }finally{
   if(!pedido()){st=novoEstado();}else st.enviando=false;
   pintar();
  }
 }

 // Menus "Seminovo troca" e "Allan D-1" saíram do menu (gerente pediu, 05/12). O carro da troca nasce sozinho da venda e é recebido pelo
 // número "Troca a receber" / botão 🔁 Carro da troca; depois fica no estoque como "Recebido, NF pendente".
 const drawAntes=draw;
 draw=function(){const r=drawAntes.apply(this,arguments);try{document.documentElement.classList.toggle('azzGer',role()==='gerente');}catch{}return r;};
 const css=document.createElement('style');css.textContent=`
 #tabs button[onclick*="seminovo_troca"],#tabs button[onclick*="'allan'"]{display:none!important}
 .rrCard{max-width:640px}
 .rrOdItem{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:5px 0}.rrOdItem>span{min-width:130px;font-weight:700}
 .rrTopo{display:flex;align-items:center;gap:10px}.rrTopo h2{margin:0}.rrN{background:#2758df;color:#fff;border-radius:999px;padding:2px 11px;font-weight:900}
 .rrSub{color:#5b6b82;margin:6px 0 12px}
 .rrBusca,.rrBres,.rrTxt{width:100%;box-sizing:border-box;border:2px solid #cfd7e6;border-radius:12px;padding:12px 14px;font:inherit;font-size:17px;margin:6px 0}
 .rrTxt{min-height:80px;font-size:15px}
 .rrLista{display:grid;gap:10px}
 .rrCarro{display:grid;grid-template-columns:auto 1fr;column-gap:12px;align-items:center;text-align:left;border:2px solid #dfe5ee;background:#fff;border-radius:14px;padding:12px 14px;cursor:pointer;font:inherit;color:#16324f}
 .rrCarro b{grid-row:span 2;font-size:20px;letter-spacing:.03em;color:#2758df}.rrCarro .rrCli{grid-column:3;grid-row:1 / span 2;font-style:normal;text-align:right;display:flex;flex-direction:column;justify-content:center;min-width:0;max-width:46%}.rrCarro .rrCli b{grid-row:auto;font-size:13px;letter-spacing:0;color:#16324f;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rrCarro .rrCli small{color:#5b6b82}.rrCarro:has(.rrCli){grid-template-columns:auto 1fr auto}.rrCarro span{font-weight:700}.rrCarro small{color:#5b6b82}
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
 .rrNovo{width:100%;margin:0 0 10px;border:2px dashed #2758df;background:#f5f8ff;color:#2758df;border-radius:14px;padding:13px;font:inherit;font-weight:800;font-size:15px;cursor:pointer}
 .rrGrade{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin-top:8px}.rrGrade.sub{margin-top:10px}
 .rrGrade button{border:2px solid #cfd7e6;background:#fff;border-radius:12px;padding:12px 8px;font:inherit;font-weight:800;font-size:14px;cursor:pointer;color:#16324f}
 .rrGrade button.on{background:#2758df;border-color:#2758df;color:#fff}
 .rrLink{border:0;background:none;color:#5b6b82;text-decoration:underline;font:inherit;font-size:13px;margin-top:14px;cursor:pointer;padding:0}`;
 document.head.appendChild(css);
})();
