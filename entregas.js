/* AZZ NEX · Agendamento, preparação e entrega.

   Feito para o celular primeiro: botões grandes, uma coisa por tela, foto direto da câmera.
   Usa o mesmo login (acesso salvo) e o mesmo banco. Regras de verdade ficam no banco (funções azz_ent_*). */

/* 23/12 (gerente: "ainda está dando erro das fotos, avaliação e mensagem"): no celular o WhatsApp abre na hora e o AZZ NEX pausa ANTES do
   registro sair (Sara, Delane, Ana Karla, Michael ficaram "não enviada"). Agora o registro vai numa fila guardada no aparelho, sai com
   keepalive (sobrevive à pausa) e, se mesmo assim não chegar, é reenviado sozinho quando a tela volta. */
(function(){
 const K='azz-zap-pend';
 const ler=()=>{try{return JSON.parse(localStorage.getItem(K)||'[]')||[];}catch{return[];}};
 const gravar=L=>{try{localStorage.setItem(K,JSON.stringify(L.slice(-50)));}catch{}};
 const tokenJa=()=>{try{return JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null')?.access_token||null;}catch{return null;}};
 function enviar(it){const t=tokenJa();if(!t||typeof AZZ_CONFIG==='undefined')return Promise.reject(Error('sem login'));
  return fetch(AZZ_CONFIG.url+'/rest/v1/rpc/azz_ent_agradecimento',{method:'POST',keepalive:true,
   headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify({p_id:it.id,p_tipo:it.t})})
   .then(async r=>{const x=await r.text();let j=null;try{j=x?JSON.parse(x):null;}catch{}if(r.ok||r.status!==401)gravar(ler().filter(y=>!(y.id===it.id&&y.t===it.t)));   // servidor respondeu: não repete (só repete sem internet ou login vencido)
    if(!r.ok)throw Error(j?.message||'não registrou');return j;});}
 let andando=false;
 async function esvaziar(){if(andando||!ler().length)return;andando=true;try{try{const s=JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');if(s?.expires_at&&Date.now()>s.expires_at-60000&&typeof operacional!=='undefined')await operacional.capacidades({force:true});}catch{}const L=ler().filter(x=>Date.now()-(x.em||0)<3*864e5);gravar(L);for(const it of L){try{await enviar(it);}catch{}}}finally{andando=false;}}
 window.azzRegZap=function(id,tipos){const L=ler();const novos=tipos.map(t=>({id,t,em:Date.now()}));
  gravar([...L.filter(y=>!novos.some(n=>n.id===y.id&&n.t===y.t)),...novos]);
  return Promise.all(novos.map(enviar));};
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')setTimeout(esvaziar,800);});
 window.addEventListener('focus',()=>setTimeout(esvaziar,800));
 setTimeout(esvaziar,4000);setInterval(esvaziar,60000);
})();
/* PC (Levy/gerente no computador com o WhatsApp da loja): foto vai COPIADA + conversa abre com a mensagem pronta → Ctrl+V (gerente 08/12) */
window.azzEhPC=()=>!(window.matchMedia&&matchMedia('(pointer:coarse)').matches);
window.azzZapFotoPC=async function(blobPromise,num,texto,aviso){
 const png=(async()=>{const b=await blobPromise;const img=await createImageBitmap(b);const c=document.createElement('canvas');c.width=img.width;c.height=img.height;c.getContext('2d').drawImage(img,0,0);return await new Promise(r=>c.toBlob(r,'image/png'));})();
 let copiou=false;try{await navigator.clipboard.write([new ClipboardItem({'image/png':png})]);copiou=true;}catch{}
 window.open('https://wa.me/'+(num||'')+(texto?'?text='+encodeURIComponent(texto):''),'_blank');
 if(copiou){(aviso||alert)('📋 Foto copiada! No WhatsApp: clique na conversa, aperte Ctrl+V e Enter. Depois Enter de novo para enviar a mensagem que já está escrita.');return true;}
 const b=await blobPromise;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='entrega-renault.jpg';a.click();
 (aviso||alert)('Foto baixada (não deu para copiar): no WhatsApp anexe a foto (📎). A mensagem já está escrita.');return true;
};

'use strict';
(function(){
 const BUCKET='azz-nex-entregas';
 const ITENS=[['limpeza','Limpeza e lavagem'],['clip','CLIP passado'],['bateria','Teste de bateria + OK enviado à fábrica (CLIP/DDA)']];
 const ACESS_RAPIDOS=['Tapete','Película','Multimídia','Protetor de cárter','Engate'];
 const papelTela=()=>document.getElementById('role')?.value||'';          // gerente | allan | alex | secretaria
 const ehGerente=()=>papelTela()==='gerente';
 const operaQuadro=()=>ehGerente()||papelTela()==='allan';   // 16/12 gerente: Allan usa o mesmo quadro + ficha (confere acessórios, preparação e entrega)
 /* 22/12 gerente ("colocar a tela da recepção da agenda conforme eu uso, padrão para todos"): Recepção e secretária veem o MESMO quadro + ficha,
    só olhando (acessórios, preparação e entrega continuam com quem faz). */
 const ehQuadro=()=>operaQuadro()||ehRec()||papelTela()==='secretaria';
 const ehAlex=()=>papelTela()==='alex';
 const podeAgendar=()=>['gerente','allan','secretaria','entregador','vendedor'].includes(papelTela());
 const ehRec=()=>{try{return papelTela()==='vendedor'&&operacional.identidade()?.funcao==='recepcionista';}catch{return false;}};   // 22/12 gerente: Recepção agenda/reagenda e vê a preparação (não edita/cancela, não marca preparação)
 const ehVend=()=>papelTela()==='vendedor'&&!ehRec();
 /* 18/12 (gerente): vendedor com carro que ainda não chegou não agenda direto — envia autorização para o gerente. */
 const pedeAutorizacao=()=>(ehVend()||ehRec())&&ag&&ag.carro&&ag.carro.status&&ag.carro.status!=='Recebido';                                 // vendedor: só agenda/reagenda os carros das vendas dele
 const podeEditarEnt=()=>podeAgendar()&&!ehVend()&&!ehRec();
 const podeBloquear=()=>['gerente','allan','entregador'].includes(papelTela());
 const podeEncaixe=()=>['gerente','entregador'].includes(papelTela());
 const podeEntregar=()=>['gerente','levy'].includes(papelTela());
 let cfg={};
 let box=null,aberto=false,lista=[],tela={nome:'lista'},carregando=false,toastT=null;

 /* ---------------- acesso ao banco ---------------- */
 function sessao(){try{return JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');}catch{return null;}}
 async function chamar(caminho,{method='GET',body=null,headers={},raw=false}={}){
  const s=sessao();if(!s?.access_token)throw Error('Entre de novo no AZZ NEX.');
  if(s.expires_at&&Date.now()>s.expires_at-60000&&typeof operacional!=='undefined')try{await operacional.capacidades({force:true});}catch{}
  const s2=sessao()||s;
  const r=await fetch(AZZ_CONFIG.url+caminho,{method,headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+s2.access_token,...(raw?{}:{'Content-Type':'application/json'}),...headers},body:raw?body:(body?JSON.stringify(body):null)});
  const txt=await r.text();let j=null;try{j=txt?JSON.parse(txt):null;}catch{}
  if(!r.ok)throw Error(j?.message||j?.error||'Não foi possível salvar. Confira a internet e tente de novo.');
  return j;
 }
 const rpc=(nome,args)=>chamar('/rest/v1/rpc/'+nome,{method:'POST',body:args});
 async function carregar(){
  carregando=true;desenhar();
  try{[lista,cfg]=await Promise.all([chamar('/rest/v1/azz_entregas?select=*&etapa=in.(agendada,pendencia,pronto)&order=dia.asc,hora.asc'),rpc('azz_ent_config_ler',{}).catch(()=>({}))]);lista=lista||[];cfg=cfg||{};}
  catch(e){aviso(e.message,'erro');}
  carregando=false;desenhar();
 }
 async function urlFoto(caminho){
  if(!caminho)return '';
  const j=await chamar('/storage/v1/object/sign/'+BUCKET+'/'+caminho.split('/').map(encodeURIComponent).join('/'),{method:'POST',body:{expiresIn:3600}});
  return j?.signedURL?AZZ_CONFIG.url+'/storage/v1'+j.signedURL:'';
 }
 async function reduzir(arquivo){
  const img=await new Promise((ok,erro)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=erro;i.src=URL.createObjectURL(arquivo);});
  const max=1600,esc=Math.min(1,max/Math.max(img.width,img.height));
  const c=document.createElement('canvas');c.width=Math.round(img.width*esc);c.height=Math.round(img.height*esc);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return await new Promise(ok=>c.toBlob(ok,'image/jpeg',0.82));
 }

 /* ---------------- datas ---------------- */
 const hojeISO=()=>new Date(Date.now()-3*3600e3).toISOString().slice(0,10);
 const DIAS=['dom','seg','ter','qua','qui','sex','sáb'];
 function dataCurta(iso){if(!iso)return '';const [a,m,d]=iso.split('-').map(Number);const dt=new Date(Date.UTC(a,m-1,d));return DIAS[dt.getUTCDay()]+' '+String(d).padStart(2,'0')+'/'+String(m).padStart(2,'0');}
 function somaDias(iso,n){const [a,m,d]=iso.split('-').map(Number);const dt=new Date(Date.UTC(a,m-1,d+n));return dt.toISOString().slice(0,10);}
 function prazoCor(e){const h=hojeISO();if(e.etapa==='pronto')return 'ok';if(e.pronto_ate<=h)return 'vermelho';if(e.pronto_ate<=proxUtil(h))return 'amarelo';return '';}
 function proxUtil(iso){let x=somaDias(iso,1);while([0,6].includes(new Date(x+'T12:00:00Z').getUTCDay()))x=somaDias(x,1);return x;}
 const hora=h=>String(h||'').slice(0,5);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const etapaNome=e=>e.etapa==='pronto'?'✅ Liberado para entrega':e.etapa==='pendencia'?'Tem pendência':e.limpeza_rever?'🧽 Conferir limpeza':(e.prep_ok_em?'Preparação ✓':'Preparação ⏳')+((e.acessorios||[]).length?(e.acess_ok_em?' · Acessórios ✓':' · Acessórios ⏳'):'');
 const fim7=c=>String(c||'').slice(-7);
 const ehTapete=a=>/tapete/i.test(a?.nome||'');

 /* ---------------- caixa e navegação ---------------- */
 function montar(){
  if(box)return;
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  box=document.createElement('div');box.id='entBox';box.hidden=true;document.body.appendChild(box);
  window.addEventListener('resize',posicionar);
  setInterval(()=>{if(aberto)posicionar();},1500);
  box.addEventListener('click',clique);box.addEventListener('change',mudou);box.addEventListener('input',digitou);
 }
 function posicionar(){
  if(!box)return;const header=document.querySelector('header'),tabs=document.getElementById('tabs');
  const faixa=document.getElementById('azzLeads');// faixa de leads/vigia não pode cobrir o topo (botão voltar)
  box.style.top=Math.max(header?header.getBoundingClientRect().bottom:0,faixa?faixa.getBoundingClientRect().bottom:0,0)+'px';
  box.style.left=(tabs&&getComputedStyle(tabs).position==='fixed'&&tabs.offsetWidth&&innerWidth>760?tabs.getBoundingClientRect().right:0)+'px';
 }
 function abrir(nome='lista'){montar();aberto=true;tela={nome};box.hidden=false;posicionar();document.documentElement.style.overflow='hidden';carregar();}
 function fechar(){aberto=false;setTimeout(()=>document.dispatchEvent(new Event('azz-entregas-fechou')),0);if(box)box.hidden=true;document.documentElement.style.overflow='';if(signedIn&&box){resumo=lista.slice();contagem=lista.length;cardAgenda();painelInicio();}}
 function abrirCarro(id){abrir();tela={nome:'carro',id};}
 function agendar(carro){abrir();novoAg();if(carro&&carro.id){ag.carro=carro;ag.passo=2;}tela={nome:'agendar'};desenhar();}
 /* 18/12 (gerente): vendedor reagenda a entrega do carro dele (cliente desmarcou) — só aparecem dia/horários LIVRES (azz_ent_agenda com p_ignorar). */
 async function reagendarChassi(chassi){
  abrir();await carregar();
  const e=lista.find(x=>fim7(x.chassi)===fim7(chassi)&&x.etapa!=='entregue');
  if(!e){aviso('Não achei a entrega desse carro para reagendar.','erro');return;}
  novoAg(e.id);ag.carro={modelo:e.modelo,chassi:e.chassi};tela={nome:'agendar',reagendar:true};desenhar();
 }
 window.AzzEntregas={abrir,fechar,abrirCarro,agendar,reagendarChassi,agendados:()=>abrirAgendados()};
 function aviso(t,tipo='ok'){let el=document.getElementById('entToast');if(!el){el=document.createElement('div');el.id='entToast';document.body.appendChild(el);}el.textContent=t;el.className=tipo;el.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>el.hidden=true,tipo==='erro'?7000:3500);}
 /* 22/12 gerente: placa do carro da troca no agendamento e nos cartões (a Recepção abre o HOMES de liberação de saída: Radar + Detran/gravame) */
 const trocaTxt=e=>e.vu_sem_troca?'<span class="entTroca sem">sem carro na troca</span>':e.vu_placa?`<span class="entTroca">🔁 Troca <b>${esc(e.vu_placa)}</b></span>`:'';
 async function agir(fn,okMsg){try{const r=await fn();if(okMsg)aviso(okMsg);return r;}catch(e){aviso(e.message,'erro');throw e;}}
 const achar=id=>lista.find(e=>e.id===id);
 function trocar(e){contagemEm=0;const i=lista.findIndex(x=>x.id===e.id);if(['cancelada','entregue'].includes(e.etapa)){if(i>=0)lista.splice(i,1);}else if(i>=0)lista[i]=e;else lista.push(e);}

 /* ---------------- telas ---------------- */
 function desenhar(){
  if(!box||!aberto)return;
  if(ehQuadro()&&tela.nome==='carro')tela={nome:'lista',id:tela.id};   // gerente: o carro abre como ficha ao lado do quadro (15/12)
  const t=tela.nome,quadro=ehQuadro()&&t==='lista'&&!tela.filtro;
  box.classList.toggle('gLargo',quadro);
  let corpo='';
  if(quadro)corpo=quadroGer();
  else if(t==='lista')corpo=telaLista();
  else if(t==='carro')corpo=telaCarro();
  else if(t==='agendar')corpo=telaAgendar();
  else if(t==='entregues')corpo=telaEntregues();
  box.innerHTML=`<div class="entTopo">${t==='lista'?`<button data-a="fechar" class="entVoltar">‹ Início</button>`:`<button data-a="lista" class="entVoltar">‹ Voltar</button>`}<b>${t==='agendar'?(tela.reagendar?'Reagendar':'Agendar entrega'):t==='entregues'?'Entregues':ehAlex()?'Preparação':'Entregas'}</b><button data-a="recarregar" class="entIcone" title="Atualizar">↻</button></div><div class="entCorpo">${carregando&&t==='lista'?'<p class="entMuted">Carregando…</p>':corpo}</div>${quadro&&tela.id?fichaGer():''}`;
  if(t==='carro'||(quadro&&tela.id))carregarFotos();
 }
 function cartao(e){
  const cor=prazoCor(e);
  return `<button class="entCard ${cor}" data-a="carro" data-id="${e.id}">
   <div class="entLinha1"><b>${esc(e.modelo)}</b><span class="entChip ${e.etapa}">${etapaNome(e)}</span></div>
   <div class="entLinha2">${esc(e.cor||'')} · chassi <b>${esc(fim7(e.chassi))}</b></div>
   <div class="entLinha2">${esc(e.cliente||'Cliente não informado')} · ${esc(e.vendedor||'')}</div>
   <div class="entLinha3"><span>Entrega <b>${dataCurta(e.dia)} ${hora(e.hora)}</b></span><span class="entPrazo ${cor}">Pronto até <b>${dataCurta(e.pronto_ate)}</b></span></div>
   ${window.azzEtapasHtml?azzEtapasHtml(e):''}
   ${e.pendencia?`<div class="entPend">⚠ ${esc(e.pendencia)}</div>`:''}
  </button>`;
 }
 function linhaQuadro(e){
  const acc=(e.acessorios||[]).map(a=>esc(a.nome)+(ehTapete(a)&&!a.os?' <b class="entSemOS">(sem OS)</b>':'')).join(', ');
  return `<button class="entQLinha ${prazoCor(e)}" data-a="carro" data-id="${e.id}">
   <span class="h">${hora(e.hora)}</span>
   <span><b>${esc(e.cliente||'—')}</b><br><small>${esc(e.modelo)} · ${esc(fim7(e.chassi))} · ${esc(e.vendedor||'')}</small>${trocaTxt(e)?'<br>'+trocaTxt(e):''}<br><span class="entChip ${e.etapa}">${etapaNome(e)}</span></span>
   <span class="${e.emplacamento?'sim':'nao'}">${e.emplacamento?'SIM':'NÃO'}</span>
   <span class="acc">${acc||'<small>Sem acessório</small>'}</span>
  </button>`;
 }
 function alertas(){
  const h=hojeISO(),amanha=proxUtil(h),out=[];
  const naoPronto=lista.filter(e=>e.dia<=amanha&&e.etapa!=='pronto');
  if(naoPronto.length)out.push(['vermelho',`${naoPronto.length} entrega(s) até ${dataCurta(amanha)} sem carro pronto`]);
  const pend=lista.filter(e=>e.etapa==='pendencia');if(pend.length)out.push(['vermelho',`${pend.length} carro(s) com pendência do preparador`]);
  const semOS=lista.filter(e=>(e.acessorios||[]).some(a=>ehTapete(a)&&!a.os));if(semOS.length)out.push(['amarelo',`${semOS.length} carro(s) com tapete sem OS`]);
  const prontos=lista.filter(e=>e.etapa==='pronto');if(prontos.length)out.push(['verde',`${prontos.length} carro(s) pronto(s) aguardando entrega`]);
  return out.map(([c,t])=>`<div class="entAlerta ${c}">${t}</div>`).join('');
 }
 function telaLista(){
  if(ehAlex()){
   const fila=lista.filter(e=>e.etapa!=='pronto').sort((a,b)=>a.pronto_ate.localeCompare(b.pronto_ate)||a.dia.localeCompare(b.dia)||String(a.hora).localeCompare(String(b.hora)));
   const prontos=lista.filter(e=>e.etapa==='pronto');
   return `<h2 class="entTit">Carros para preparar <span>${fila.length}</span></h2>
    ${fila.map(cartao).join('')||'<p class="entVazio">Nenhum carro para preparar agora. 👍</p>'}
    ${prontos.length?`<h3 class="entSub">Prontos (${prontos.length})</h3>${prontos.map(cartao).join('')}`:''}`;
  }
  if(tela.filtro){const fl=lista.filter(e=>situacaoEnt(e)===tela.filtro);const nome={pronto:'✅ Prontos para entrega',aguardando:'⏳ Aguardando preparação/acessórios',atrasado:'⚠ Atrasados'}[tela.filtro];
   return `<button class="entMini largo" data-a="semFiltro">‹ Ver todas as entregas</button><h2 class="entTit">${nome} <span>${fl.length}</span></h2>${fl.map(cartao).join('')||'<p class="entVazio">Nenhum carro aqui agora. 👍</p>'}`;}
  const porDia={};lista.forEach(e=>(porDia[e.dia]=porDia[e.dia]||[]).push(e));
  return `${podeAgendar()?`<button class="entGrande azul" data-a="agendar">＋ Agendar entrega</button>`:''}${!ehAlex()?`<button class="entGrande" data-a="entregues" style="background:#effaf3!important;color:#166534!important;border:2px solid #16a34a!important">✅ Entregues · foto e avaliação</button>`:''}${podeBloquear()?`<button class="entGrande" data-a="bloquear" style="background:#fff!important;color:#b91c1c!important;border:2px solid #b91c1c!important">🔒 Bloquear horários</button>`:''}
   ${alertas()}
   <h2 class="entTit">Quadro de entregas <span>${lista.length}</span></h2>
   ${Object.keys(porDia).sort().map(d=>`<div class="entQuadro"><div class="entQDia">${dataCurta(d)}${d===proxUtil(hojeISO())?' · amanhã':''}<small>${porDia[d].length} entrega${porDia[d].length>1?'s':''}</small></div>
     <div class="entQCab"><span>Hora</span><span>Cliente / carro</span><span>Empl.</span><span>Acessórios</span></div>
     ${porDia[d].map(linhaQuadro).join('')}</div>`).join('')||'<p class="entVazio">Nenhuma entrega agendada.</p>'}
   ${ehGerente()?`<div class="entConfig"><button data-a="configZap">💬 Mensagem de agradecimento${cfg.google_link?'':' (falta o link do Google)'}</button></div>`:''}
   ${ehGerente()?`<div class="entConfig">Espaço entre entregas: <button data-a="espaco" data-v="60">1h</button><button data-a="espaco" data-v="90">1h30</button></div>`:''}`;
 }
 let entregues=null;
 async function carregarEntregues(){
  const desde=new Date(Date.now()-35*864e5).toISOString();
  try{entregues=await chamar('/rest/v1/azz_entregas?select=id,cliente,modelo,cor,chassi,vendedor,telefone,dia,entregue_em,foto_momento,foto_enviada_em,agradecimento_em&etapa=eq.entregue&entregue_em=gte.'+encodeURIComponent(desde)+'&order=entregue_em.desc')||[];}
  catch(e){entregues=[];aviso(e.message,'erro');}
  if(tela.nome==='entregues')desenhar();
 }
 function telaEntregues(){
  if(!entregues)return '<p class="entMuted">Carregando…</p>';
  const ok=e=>!!e.foto_enviada_em, av=e=>!!e.agradecimento_em;
  const pend=entregues.filter(e=>!ok(e)||!av(e));
  const lst=tela.filtro==='pend'?pend:entregues;
  const quando=x=>x?new Date(x).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
  return `<p class="entMuted">Últimos 35 dias · ${entregues.length} entregue(s) · <b style="color:${pend.length?'#b91c1c':'#166534'}">${pend.length} com envio pendente</b></p>
   <div style="display:flex;gap:8px;margin:6px 0 12px"><button class="entMini ${tela.filtro!=='pend'?'on':''}" data-a="entFiltro" data-f="todos">Todos</button><button class="entMini ${tela.filtro==='pend'?'on':''}" data-a="entFiltro" data-f="pend">Só pendentes</button></div>
   ${lst.map(e=>`<div class="entCard ${ok(e)&&av(e)?'ok':'vermelho'}" data-a="verFoto" data-id="${e.id}" title="Toque para ver a foto e reenviar">
     <div class="entLinha1"><b>${e.foto_momento?'🖼 ':''}${esc(e.cliente||'—')}</b><span class="entChip ${ok(e)&&av(e)?'pronto':'pendencia'}">${ok(e)&&av(e)?'✅ Tudo enviado':'⚠ Falta enviar'}</span></div>
     <div class="entLinha2">${esc(e.modelo||'')} ${esc(e.cor||'')} · chassi <b>${esc(fim7(e.chassi))}</b> · ${esc(e.vendedor||'')}</div>
     <div class="entLinha2">Entregue em <b>${quando(e.entregue_em)}</b></div>
     <div class="entLinha3"><span>${e.foto_momento?(ok(e)?'📸 Foto enviada ✓ <small>'+quando(e.foto_enviada_em)+'</small>':'📸 <b style="color:#b91c1c">Foto NÃO enviada</b>'):'📸 <b style="color:#b91c1c">Sem foto</b>'}</span><span>${av(e)?'⭐ Avaliação enviada ✓ <small>'+quando(e.agradecimento_em)+'</small>':'⭐ <b style="color:#b91c1c">Avaliação NÃO enviada</b>'}</span></div>
    </div>`).join('')||'<p class="entMuted">Nada aqui.</p>'}`;
 }
 function partesCarro(e){
  const ck=e.checklist||{},acc=e.acessorios||[];
  const okItens=ITENS.every(([k])=>ck[k])&&e.foto_bateria&&e.foto_chassi;
  const podePrep=ehAlex()||operaQuadro()||papelTela()==='entregador';
  return {
   info:`<div class="entInfo">
    <div class="entLinha1"><b>${esc(e.modelo)} · ${esc(e.cor||'')}</b><span class="entChip ${e.etapa}">${etapaNome(e)}</span></div>
    <div>Chassi <b>${esc(e.chassi)}</b>${e.pedido?` · Pedido <b>${esc(e.pedido)}</b>`:''}</div>
    <div>${esc(e.cliente||'')} · vendedor ${esc(e.vendedor||'')}</div>
    ${window.azzEtapasHtml?azzEtapasHtml(e):''}
    <div class="entDestaque">Entrega <b>${dataCurta(e.dia)} às ${hora(e.hora)}</b> · ${esc(e.local)}<br>Pronto até <b>${dataCurta(e.pronto_ate)}</b> · Emplacamento: <b>${e.emplacamento?'SIM':'NÃO'}</b></div>
    ${e.pendencia?`<div class="entPend">⚠ Pendência: ${esc(e.pendencia)}</div>`:''}
   </div>`,
   prep:`${ITENS.map(([k,n])=>`<button class="entCheck ${ck[k]?'on':''}" data-a="item" data-k="${k}" ${podePrep?'':'disabled'}><span class="box">${ck[k]?'✓':''}</span>${n}</button>`).join('')}
   <div class="entFotos">
    ${foto('bateria','Foto da bateria (carinha feliz)',e.foto_bateria,podePrep)}
    ${foto('chassi','Foto do chassi',e.foto_chassi,podePrep)}
   </div>
   ${galeria(e)}`,
   acc:`${e.sem_acessorio&&!acc.length?'<p class="entMuted">Sem acessório.</p>':''}
   ${acc.map((a,i)=>`<div class="entAcc ${a.instalado_em?'on':''}">
      <div><b>${esc(a.nome)}</b><br><small>${a.os?'OS '+esc(a.os):ehTapete(a)?'<span class="entSemOS">sem OS — o tapete só sai do setor de peças com a OS</span>':'OS opcional'}</small></div>
      ${!a.os&&!ehAlex()?`<button class="entMini" data-a="os" data-i="${i}">${ehTapete(a)?'Informar OS':'OS'}</button>`:''}
      ${a.instalado_em?'<span class="entMini on">✓ conferido</span>':''}
      ${podeEditarEnt()&&!a.instalado_em?`<button class="entMini x" data-a="remAcc" data-i="${i}" title="Tirar acessório">✕</button>`:''}
    </div>`).join('')}
   ${acc.length?`<p class="entMuted">${e.acess_ok_em?'✅ Acessórios conferidos pela equipe de Acessórios':'⏳ Acessórios: a conferência é da equipe de Acessórios'}</p>`:''}
   ${window.azzOSHtml?azzOSHtml(e):''}
   ${podeEditarEnt()?`<button class="entMini largo" data-a="addacc">＋ Acessório</button>`:''}`,
   prepFim:`${podePrep&&e.limpeza_rever?`<div class="entPend" style="background:#fff7e6;border-color:#f5c26b;color:#92400e">🧽 Os acessórios foram instalados depois da sua preparação. Confira a limpeza do carro.</div><button class="entGrande verde" data-a="limpezaOk">✅ Conferi a limpeza · liberar</button>`:''}
   ${podePrep?`<button class="entGrande verde" data-a="pronto" ${okItens&&!e.prep_ok_em?'':'disabled'}>${e.prep_ok_em?'✓ Minha parte pronta':'Minha parte pronta (preparação)'}</button>
     ${!okItens&&e.etapa!=='pronto'?`<p class="entMuted centro entFalta">Falta: ${faltas(e).join(', ')}</p>`:''}
     <button class="entGrande vermelho contorno" data-a="pendencia">${e.etapa==='pendencia'?'Pendência resolvida':'Tem pendência'}</button>`:''}`,
   entrega:e.etapa==='pronto'&&podeEntregar()?telaEntrega(e):'',
   acoes:podeAgendar()?`<div class="entAcoes"><button data-a="reagendar">Reagendar</button>${ehVend()||ehRec()?'':'<button data-a="editar">Editar</button><button data-a="cancelar" class="perigo">Cancelar</button>'}</div>`:''
  };
 }
 function telaCarro(){
  const e=achar(tela.id);if(!e)return '<p class="entVazio">Entrega não encontrada.</p>';
  const p=partesCarro(e);
  return `${p.info}
   <h3 class="entSub">Preparação</h3>
   ${p.prep}
   <h3 class="entSub">Acessórios</h3>
   ${p.acc}
   ${p.prepFim}
   ${p.entrega}
   ${p.acoes}`;
 }
 /* ---- Quadro do GERENTE (15/12): 3 colunas por etapa + ficha única do carro ao tocar no cartão.
    Só a tela do gerente; Alex, Levy, Allan e vendedores seguem com as telas de antes. ---- */
 const accFeito=e=>!(e.acessorios||[]).length||!!e.acess_ok_em;
 function colunasGer(){
  const amanha=proxUtil(hojeISO()),ord=(a,b)=>a.dia.localeCompare(b.dia)||String(a.hora).localeCompare(String(b.hora));
  return {prep:lista.filter(e=>e.etapa!=='pronto'&&e.dia<=amanha).sort(ord),ag:lista.filter(e=>e.etapa!=='pronto'&&e.dia>amanha).sort(ord),ok:lista.filter(e=>e.etapa==='pronto').sort(ord)};
 }
 function cardGer(e){
  const h=hojeISO(),quando=e.dia===h?'HOJE':e.dia===proxUtil(h)?'AMANHÃ':'';
  const acc=(e.acessorios||[]).map(a=>esc(a.nome)+(ehTapete(a)&&!a.os?' <b class="gSemOS">(sem OS)</b>':'')).join(', ');
  const chip=(ok,n)=>`<span class="gChip ${ok?'ok':''}">${n} ${ok?'✓':'⏳'}</span>`;
  return `<button type="button" class="gCard ${e.etapa==='pronto'?'pronto':quando==='HOJE'?'hoje':quando?'amanha':''} ${tela.id===e.id?'sel':''}" data-a="carro" data-id="${e.id}">
   <span class="gQuando"><span>${dataCurta(e.dia)} · ${hora(e.hora)}</span>${quando?`<span>${quando}</span>`:''}</span>
   <span class="gNome">${esc(e.cliente||'Cliente não informado')}</span>
   <span class="gSub">${esc(e.modelo||'')} · ${esc(fim7(e.chassi))} · ${esc(e.vendedor||'')}</span>
   ${trocaTxt(e)?`<span class="gSub">${trocaTxt(e)}</span>`:''}
   <span class="gSub">Empl. <b class="${e.emplacamento?'sim':''}">${e.emplacamento?'SIM':'NÃO'}</b> · ${acc||'sem acessório'}</span>
   ${e.pendencia?`<span class="gPend">⚠ ${esc(e.pendencia)}</span>`:''}
   <span class="gChips">${chip(!!e.prep_ok_em,'Preparação')}${(e.acessorios||[]).length?chip(!!e.acess_ok_em,'Acessórios'):''}</span>
  </button>`;
 }
 function quadroGer(){
  const c=colunasGer();
  const atv=tela.col||(c.prep.length?'prep':c.ag.length?'ag':'ok');
  const col=(cls,tit,sub,l,vazio)=>`<section class="gCol ${cls} ${atv===cls?'ativo':''}"><h2>${tit}<span>${l.length}</span></h2><p>${sub}</p>${l.map(cardGer).join('')||`<p class="gVazio">${vazio}</p>`}</section>`;
  return `<div class="gTopo"><div class="gBts">${`<button class="gBt azul" data-a="agendar">＋ Agendar entrega</button>`}${operaQuadro()?'<button class="gBt" data-a="entregues">✅ Entregues · foto e avaliação</button>':''}${podeBloquear()?'<button class="gBt" data-a="bloquear">🔒 Bloquear horários</button>':''}${ehQuadro()&&!operaQuadro()?'<button class="gBt" data-a="agendadosQ">📋 Agendados</button>':''}</div>
   <div class="gAlertas">${alertas().replace(/entAlerta/g,'gAlerta')}</div></div>
   <div class="gTabs">${[['prep','Preparação',c.prep.length],['ag','Agendado',c.ag.length],['ok','Pronto',c.ok.length]].map(([k,n,q])=>`<button type="button" class="${k} ${atv===k?'on':''}" data-a="gColuna" data-v="${k}">${n} <b>${q}</b></button>`).join('')}</div>
   <div class="gCols">
    ${col('prep','1 · Preparação agora','Entregas de hoje e do próximo dia útil: o carro tem que ficar pronto',c.prep,'Nada urgente. 👍')}
    ${col('ag','2 · Agendado','Próximos dias: acessórios e preparação ainda pela frente',c.ag,'Nenhuma entrega nos próximos dias.')}
    ${col('ok','3 · Pronto para entregar','Preparação e acessórios ok: é com o Levy',c.ok,'Nenhum carro pronto ainda.')}
   </div>
   ${ehGerente()?`<div class="entConfig"><button data-a="configZap">💬 Mensagem de agradecimento${cfg.google_link?'':' (falta o link do Google)'}</button></div>
   <div class="entConfig">Espaço entre entregas: <button data-a="espaco" data-v="60">1h</button><button data-a="espaco" data-v="90">1h30</button></div>`:''}`;
 }
 function accGer(e){   // gerente marca item a item e confirma a instalação ali mesmo (sem abrir a tela da Cíntia)
  const acc=e.acessorios||[];
  if(!operaQuadro())return acc.length?`${acc.map(x=>`<div class="fAcc"><span class="entCheck ${x.instalado_em?'on':''}" style="cursor:default"><span class="box">${x.instalado_em?'✓':''}</span><span>${esc(x.nome)}<br><small>${x.os?'OS '+esc(x.os):ehTapete(x)?'<b class="gSemOS">tapete sem OS</b>':'OS opcional'}</small></span></span></div>`).join('')}${window.azzOSHtml?azzOSHtml(e):''}<p class="entMuted">${e.acess_ok_em?'✅ Acessórios instalados e conferidos':'⏳ Aguardando a instalação dos acessórios'}</p>`:`<p class="entMuted">${e.sem_acessorio?'Sem acessório.':'Nenhum acessório lançado.'}</p>`;
  if(!acc.length)return `<p class="entMuted">${e.sem_acessorio?'Sem acessório.':'Nenhum acessório lançado.'}</p><button class="entMini largo" data-a="addacc">＋ Acessório</button>`;
  return `${acc.map((x,i)=>`<div class="fAcc"><button class="entCheck ${x.instalado_em?'on':''}" data-a="instalar" data-i="${i}"><span class="box">${x.instalado_em?'✓':''}</span><span>${esc(x.nome)}<br><small>${x.os?'OS '+esc(x.os):ehTapete(x)?'<b class="gSemOS">tapete sem OS</b>':'OS opcional'}</small></span></button>
    ${!x.os?`<button class="entMini" data-a="os" data-i="${i}">OS</button>`:''}${!x.instalado_em?`<button class="entMini x" data-a="remAcc" data-i="${i}" title="Tirar acessório">✕</button>`:''}</div>`).join('')}
   ${window.azzOSHtml?azzOSHtml(e):''}
   <button class="entMini largo" data-a="addacc">＋ Acessório</button>
   <button class="entGrande verde" data-a="accOkGer" ${e.acess_ok_em?'':''}>${e.acess_ok_em?'↩ Desfazer conferência dos acessórios':'✅ Acessórios instalados'}</button>`;
 }
 /* Entrega do gerente (15/12): o mesmo jeito simples do Levy — WhatsApp → foto do momento especial → 1 mensagem (foto + agradecimento
    + link do Google, pelo WhatsApp aberto no aparelho, sem custo) → Carro entregue (azz_ent_entrega_rapida). */
 function entregaGer(e){
  const tel=e.telefone||'',telOk=tel.replace(/\D/g,'').length>=10,enviado=e.foto_enviada_em&&e.agradecimento_em;
  return `<p class="fPasso ${telOk?'ok':''}"><b>1.</b> WhatsApp do cliente</p>
   <input class="entBusca" type="tel" inputmode="tel" placeholder="(21) 9 9999-9999" value="${esc(tel)}" data-campo="telEnt" data-id="${e.id}">
   <p class="fPasso ${e.foto_momento?'ok':''}"><b>2.</b> Foto do momento especial <small>(cliente na lateral, laço no capô)</small></p>
   <div class="entFotos">${fotoEnt('momento','Momento especial',e.foto_momento)}</div>
   <p class="fPasso ${enviado?'ok':''}"><b>3.</b> Enviar foto + mensagem</p>
   <div class="fMsg">${esc(msgZap(e))}</div>
   <button class="entZap ${enviado?'enviado':''}" data-a="zapGer" ${e.foto_momento&&telOk?'':'disabled'}>📤 ${enviado?'Enviado ✓ (enviar de novo)':'Enviar foto + mensagem'}<small>${azzEhPC()?'no computador: a foto vai copiada e a conversa abre com o texto → Ctrl+V e Enter':'escolha o WhatsApp e o cliente'}</small></button>
   <button class="entGrande verde" data-a="entregueGer" ${e.foto_momento&&telOk?'':'disabled'}>✅ Carro entregue · tirar do estoque</button>
   ${e.foto_momento&&telOk?'':'<p class="entMuted centro">Para finalizar: WhatsApp e foto do cliente.</p>'}
   ${ehGerente()?'<button class="fLink" data-a="liberarGer">🔓 Entregar sem foto e sem WhatsApp</button>':''}`;
 }
 function fichaGer(){
  const e=achar(tela.id);if(!e)return '';
  const p=partesCarro(e),h=hojeISO(),quando=e.dia===h?'HOJE · ':e.dia===proxUtil(h)?'AMANHÃ · ':'';
  const temAcc=(e.acessorios||[]).length>0,prepOk=!!e.prep_ok_em,accOk=accFeito(e),atras=e.etapa!=='pronto'&&e.pronto_ate<=h;
  const passo=(ok,n,ativo)=>`<span class="${ok?'ok':ativo?'and':''}">${n}${ok?' ✓':''}</span>`;
  const sec=(cls,tit,dir,corpo)=>`<section class="fSec ${cls}"><h3><span>${tit}</span><small>${dir||''}</small></h3>${corpo}</section>`;
  return `<div class="gFundo"><div class="gFicha" role="dialog" aria-label="Ficha da entrega">
   <div class="fTopo"><div class="fCab"><div><small>${quando}${dataCurta(e.dia)} · ${hora(e.hora)}</small><b>${esc(e.cliente||'Cliente não informado')}</b><span>${esc(e.modelo||'')} ${esc(e.cor||'')} · ${esc(e.chassi||'')} · vendedor ${esc(e.vendedor||'')}${e.pedido?' · pedido '+esc(e.pedido):''}</span></div>
    <button type="button" class="fX" data-a="fichaFechar" aria-label="Fechar">✕</button></div>
    <div class="fPassos">${passo(true,'1 Agendado')}${passo(accOk,temAcc?'2 Acessórios':'2 Sem acessório',!accOk)}${passo(prepOk,'3 Preparação',!prepOk)}${passo(false,'4 Entrega',e.etapa==='pronto')}</div></div>
   <div class="fCorpo">
    ${sec(atras?'alerta':'','📅 1 · Agendamento',atras?'pronto até '+dataCurta(e.pronto_ate)+' · ATRASADO':'pronto até '+dataCurta(e.pronto_ate),
      `<div class="fDados"><span>Dia e hora: <b>${dataCurta(e.dia)} · ${hora(e.hora)}</b></span><span>Local: <b>${esc(e.local||'Loja')}</b></span><span>Emplacamento: <b>${e.emplacamento?'SIM':'NÃO'}</b></span><span>WhatsApp: <b>${esc(e.telefone||'—')}</b></span><span>Carro da troca: <b>${e.vu_sem_troca?'sem troca':esc(e.vu_placa||'—')}</b>${podeAgendar()?' <button type="button" class="entMini" data-a="trocaPlaca">✏️</button>':''}</span></div>
       ${e.pendencia?`<div class="entPend">⚠ Pendência: ${esc(e.pendencia)}</div>`:''}${p.acoes}`)}
    ${sec(accOk?'feito':'abre','🧩 2 · Acessórios',accOk?(temAcc?'conferidos ✓':'sem acessório'):'a conferir',accGer(e))}
    ${sec(prepOk?'feito':'abre','🧽 3 · Preparação',prepOk?'pronta ✓':'Alex',operaQuadro()?p.prep+p.prepFim:`<p class="entMuted">${prepOk?'✅ Preparação pronta (Alex).':'⏳ Preparação ainda não feita. Falta: '+esc(faltas(e).join(', ')||'—')}</p>`)}
    ${sec(e.etapa==='pronto'?'abre':'','🎉 4 · Entrega',e.etapa==='pronto'?'liberado':operaQuadro()?'ainda não liberado (pode entregar com aviso)':'ainda não liberado',operaQuadro()?entregaGer(e):`<p class="entMuted">${e.etapa==='pronto'?'✅ Carro liberado: a entrega é com o Levy.':'A entrega é feita pelo Levy / gerente depois de liberado.'}</p>`)}
   </div></div></div>`;
 }
 const ENT_ITENS=[['manual','Manual explicado e entregue'],['chave','Chave reserva entregue'],['explicado','Carro explicado por inteiro']];
 function telaEntrega(e){
  const en=e.entrega||{},tel=e.telefone||'';
  const accOk=en.acessorios_ok;
  const semFotosGer=ehGerente(); // gerente 10/12: só o login do gerente libera sem as fotos do checklist e do momento
  const pronto=ENT_ITENS.every(([k])=>en[k])&&accOk&&(semFotosGer||e.foto_checklist)&&(!e.emplacamento||e.foto_documento)&&(semFotosGer||e.foto_momento)&&tel.replace(/\D/g,'').length>=10;
  return `<h3 class="entSub entSubEntrega">🎉 Entrega ao cliente</h3>
   ${ENT_ITENS.map(([k,n])=>`<button class="entCheck ${en[k]?'on':''}" data-a="entItem" data-k="${k}"><span class="box">${en[k]?'✓':''}</span>${n}</button>`).join('')}
   <div class="entCheckDuplo"><span>Algum acessório foi instalado <b>na hora</b> da entrega?</span>
    <div class="entDuplo"><button data-a="accHora" data-v="nao" class="${accOk&&!e.acessorio_na_hora?'on':''}">Não, nenhum</button><button data-a="accHora" data-v="sim" class="${e.acessorio_na_hora?'on':''}">Sim</button></div>
    ${e.acessorio_na_hora?`<p class="entPend">Instalado na hora: ${esc(e.acessorio_na_hora)} (o gerente foi avisado)</p>`:''}</div>
   <div class="entFotos">
    ${fotoEnt('checklist','Checklist assinado'+(semFotosGer?' (opcional)':''),e.foto_checklist)}
    ${fotoEnt('momento','Momento especial (laço e capa)'+(semFotosGer?' (opcional)':''),e.foto_momento)}
    ${e.emplacamento?fotoEnt('documento','Documento do carro',e.foto_documento):''}
   </div>
   <h3 class="entSub">WhatsApp do cliente</h3>
   <input class="entBusca" type="tel" inputmode="tel" placeholder="(21) 9 9999-9999" value="${esc(tel)}" data-campo="telEnt" data-id="${e.id}">
   <h3 class="entSub">Nome de quem está recebendo o carro</h3>
   <input class="entBusca" placeholder="Ex.: Ana (filha do cliente)" value="${esc(e.recebedor||'')}" data-campo="recebedor" data-id="${e.id}">
   <p class="entMuted">Pode ser diferente de quem faturou (presente, financiado no nome de outra pessoa…). A mensagem sai com esse nome.</p>
   <button class="entZap ${e.agradecimento_em?'enviado':''}" data-a="zap" ${tel.replace(/\D/g,'').length>=10?'':'disabled'}><span class="n">1</span>${e.agradecimento_em?'✓ Mensagem enviada':'💬 Mensagem de agradecimento'}<small>abre o WhatsApp do cliente com o texto pronto</small></button>
   <button class="entZap ${e.foto_enviada_em?'enviado':''}" data-a="zapFoto" ${e.foto_momento?'':'disabled'}><span class="n">2</span>${e.foto_enviada_em?'✓ Momento especial enviado':'📷 Momento especial'}<small>${e.foto_momento?'escolha WhatsApp e toque no cliente (ele aparece primeiro na lista)':'tire a foto do momento primeiro'}</small></button>
   <button class="entGrande verde" data-a="entregue" ${pronto?'':'disabled'}>✓ Carro entregue · dar baixa no estoque</button>
   ${!pronto?`<p class="entMuted centro">Falta: ${faltasEnt(e).join(', ')}</p>`:''}
   ${ehGerente()?`<button class="entGrande contorno" data-a="liberarGer" style="margin-top:10px;border:2px solid #0d6b45;color:#0d6b45;background:#fff">🔓 Liberar entrega (gerente) · sem fotos e sem WhatsApp</button>`:''}`;
 }
 function fotoEnt(tipo,rotulo,caminho){return `<label class="entFoto ${caminho?'on':''}">${caminho?`<img data-foto="${esc(caminho)}" alt="">`:'<span class="cam">📷</span>'}<span>${caminho?'✓ ':''}${rotulo}</span><input type="file" accept="image/*" capture="environment" data-foto-tipo="${tipo}" hidden></label>`;}
 function faltasEnt(e){const en=e.entrega||{},f=[];ENT_ITENS.forEach(([k,n])=>{if(!en[k])f.push(n.split(' ')[0].toLowerCase()==='carro'?'carro explicado':n.split(' ')[0].toLowerCase()+(k==='chave'?' reserva':''));});if(!en.acessorios_ok)f.push('acessório na hora (sim/não)');if(!e.foto_checklist&&!ehGerente())f.push('foto do checklist');if(!e.foto_momento&&!ehGerente())f.push('foto do momento');if(e.emplacamento&&!e.foto_documento)f.push('foto do documento');if((e.telefone||'').replace(/\D/g,'').length<10)f.push('WhatsApp');return f;}
 function msgZap(e){
  const nome=String(e.recebedor||e.cliente||'').trim().split(/\s+/)[0]||'';const nomeBonito=nome?nome.charAt(0)+nome.slice(1).toLowerCase():'';
  let m=cfg.msg||'Olá {cliente}! Parabéns pelo seu novo Renault {modelo}! 🎉 Muito obrigado por escolher a Renault Azzurra Caxias. Sua opinião é muito importante para nós: {link}';
  m=m.replace('{cliente}',nomeBonito).replace('{modelo}',String(e.modelo||'').toLowerCase().replace(/\b\w/g,c=>c.toUpperCase()));
  m=cfg.google_link?m.replace('{link}','avalie nosso atendimento no Google 👉 '+cfg.google_link):m.replace(/\s*Sua opinião[^{]*\{link\}/,'').replace('{link}','');
  return m.trim();
 }
 function galeria(e){
  const f=[['Bateria',e.foto_bateria],['Chassi',e.foto_chassi],['Checklist',e.foto_checklist],['Momento',e.foto_momento],['Documento',e.foto_documento]].filter(x=>x[1]);
  if(!f.length)return '';
  return `<h3 class="entSub">Fotos anexadas (${f.length})</h3><div class="entGaleria">${f.map(([n,c])=>`<button data-a="ampliar" data-c="${esc(c)}"><img data-foto="${esc(c)}" alt=""><span>${n}</span></button>`).join('')}</div>`;
 }
 function faltas(e){const ck=e.checklist||{},f=[];ITENS.forEach(([k,n])=>{if(!ck[k])f.push(n.split(' ')[0]==='Teste'?'teste de bateria':n.split(' ')[0].toLowerCase());});if(!e.foto_bateria)f.push('foto da bateria');if(!e.foto_chassi)f.push('foto do chassi');const nInst=(e.acessorios||[]).filter(a=>!a.instalado_em).length;if(nInst)f.push(nInst+' acessório'+(nInst>1?'s':'')+' sem marcar "Instalado"');return f;}
 function foto(tipo,rotulo,caminho,pode){
  return `<label class="entFoto ${caminho?'on':''}">${caminho?`<img data-foto="${esc(caminho)}" alt="">`:'<span class="cam">📷</span>'}<span>${caminho?'✓ ':''}${rotulo}</span>
   ${pode?`<input type="file" accept="image/*" capture="environment" data-foto-tipo="${tipo}" hidden>`:''}</label>`;
 }
 function zoomFoto(src,titulo){
  const t=String(titulo||'Foto').replace(/^✓\s*/,'');
  const v=document.createElement('div');v.id='entZoom';
  v.innerHTML=`<img src="${src}" alt=""><div class="entZoomBot"><button data-z="imprimir">🖨 Imprimir</button><button data-z="fechar">Fechar ✕</button></div>`;
  v.onclick=ev=>{const z=ev.target.closest('[data-z]')?.dataset.z;
   if(z==='imprimir'){const c=achar(tela.id)||{};const w=window.open('','_blank');if(!w){aviso('Libere as janelas (pop-up) para imprimir.','erro');return;}
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(t)}</title><style>body{margin:0;font-family:Arial,sans-serif;text-align:center}h1{font-size:16px;margin:12px}img{max-width:100%;max-height:92vh}@page{margin:10mm}</style></head><body><h1>${esc(t)}${c.cliente?' · '+esc(c.cliente):''}${c.chassi?' · '+esc(String(c.chassi).slice(-7)):''}</h1><img src="${src}" onload="setTimeout(()=>{print();},300)"></body></html>`);w.document.close();return;}
   if(z==='fechar'||ev.target===v)v.remove();};
  document.body.appendChild(v);
 }
 async function carregarFotos(){for(const img of box.querySelectorAll('img[data-foto]')){try{img.src=await urlFoto(img.dataset.foto);}catch{}}}

 /* --- agendar em 3 passos na mesma tela --- */
 let ag=null;
 function novoAg(reag){ag={passo:reag?2:1,carros:null,busca:'',carro:null,dias:null,dia:null,hora:null,emplac:null,acc:[],sem:false,local:'Loja',tel:'',chegar:false,reag:reag||null};}
 async function carregarCarros(){
  try{
   const usados=new Set(lista.map(e=>e.veiculo_id));
   if(ehVend()){ag.carros=(await rpc('azz_ent_carros_vendedor',{}))||[];desenhar();return;}
   // só carros VENDIDOS (gerente 07/12): test-drive, estoque e sem cadastro não aparecem; vendido que ainda não chegou aparece com aviso
   ag.carros=((await rpc('azz_ent_carros_agendaveis',{}))||[]).filter(v=>!usados.has(v.id));
  }catch(e){aviso(e.message,'erro');ag.carros=[];}
  desenhar();
 }
 async function carregarDias(){
  try{const h=hojeISO();const j=await rpc('azz_ent_agenda',{p_de:somaDias(h,1),p_ate:somaDias(h,25),p_ignorar:ag.reag||null});ag.dias=(j.dias||[]).filter(d=>d.vagas.length);ag.minimo=j.minimo;ag.fechado=j.fechado||null;}
  catch(e){aviso(e.message,'erro');ag.dias=[];}
  desenhar();
 }
 function telaAgendar(){
  if(!ag)novoAg();
  const p=ag.passo;
  let h=`<div class="entPassos">${['Carro','Dia e hora','Detalhes'].map((n,i)=>`<span class="${p===i+1?'on':p>i+1?'feito':''}">${i+1}. ${n}</span>`).join('')}</div>`;
  if(p>1&&ag.carro&&ag.carro.status&&ag.carro.status!=='Recebido')h+=`<div class="entAvisoChegar">⚠ <b>${esc(ag.carro.modelo||'')} · ${esc(fim7(ag.carro.chassi))}</b> ainda não está na loja. ${ehVend()?'Escolha dia e hora: o pedido vai para o <b>gerente autorizar</b>.':'Pode agendar — cobre o galpão para chegar antes da entrega.'}</div>`;
  if(p===1){
   if(!ag.carros){carregarCarros();return h+'<p class="entMuted">Carregando carros…</p>';}
   const sa=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();const q=sa(ag.busca).trim();
   const cs=ag.carros.filter(v=>(!q||sa([v.chassi,v.modelo,v.nome_cliente,v.vendedor].join(' ')).includes(q)))
     .sort((a,b)=>{const vd=v=>v.classificacao==='Vendido'||(v.classificacao==='Salão'&&!!v.nome_cliente);return vd(b)-vd(a);});
   h+=`<input class="entBusca" placeholder="Buscar chassi, modelo, cliente ou vendedor" value="${esc(ag.busca)}" data-campo="busca">
    <p class="entMuted">Só aparecem carros <b>vendidos</b>. Test-drive, estoque e carro sem cadastro não são agendados.</p>
    ${cs.slice(0,60).map(v=>`<button class="entCard" data-a="escolher" data-id="${v.id}"><div class="entLinha1"><b>${esc(v.modelo)}</b><span class="entChip ${v.status==='Recebido'?'pronto':'agendada'}">${v.status==='Recebido'?'Na loja':v.autorizacao&&v.autorizacao.status==='pendente'?'⏳ Aguardando o gerente':v.autorizacao&&v.autorizacao.status==='recusado'?'✕ Gerente não autorizou':'⚠ Ainda não chegou'}</span></div><div class="entLinha2">${esc(v.cor||'')} · chassi <b>${esc(fim7(v.chassi))}</b>${v.status==='Recebido'?' · '+esc(v.classificacao||''):''}</div><div class="entLinha2">${esc(v.nome_cliente||'')} ${v.vendedor?'· '+esc(v.vendedor):''}</div>${v.status!=='Recebido'?(ehVend()?(v.autorizacao&&v.autorizacao.status==='pendente'?`<div class="entAvisoChegar">⏳ Pedido enviado ao gerente para ${dataCurta(v.autorizacao.dia)} ${String(v.autorizacao.hora||'').slice(0,5)} — aguarde a autorização.</div>`:`<div class="entAvisoChegar">⚠ Carro ainda não está na loja — escolha dia e hora e envie para o gerente autorizar.${v.autorizacao&&v.autorizacao.status==='recusado'?' (Último pedido não autorizado'+(v.autorizacao.motivo?': '+esc(v.autorizacao.motivo):'')+')':''}</div>`):'<div class="entAvisoChegar">⚠ Carro ainda não está na loja — pode agendar, mas cobre o galpão para chegar a tempo.</div>'):''}</button>`).join('')||'<p class="entVazio">Nenhum carro encontrado.</p>'}`;
  }else if(p===2){
   const btEnc=podeEncaixe()?`<button class="entEncaixe ${ag.encaixe?'on':''}" data-a="encaixe">⚡ Encaixe ${ag.encaixe?'(ligado)':'— qualquer dia e horário'}</button>`:'';
   if(ag.encaixe){
    h+=`${ag.carro?`<p class="entMuted">${esc(ag.carro.modelo)} · ${esc(fim7(ag.carro.chassi))}</p>`:''}${btEnc}
     <p class="entInfo48" style="background:#fff8dc;color:#7a5200">⚡ Encaixe: escolha qualquer dia (a partir de hoje) e qualquer horário. Fica marcado como encaixe na agenda.</p>
     <h3 class="entSub">Dia</h3><div class="entDias">${[[hojeISO(),'Hoje'],[somaDias(hojeISO(),1),'Amanhã']].map(([d,n])=>`<button data-a="encDiaRapido" data-d="${d}" class="${ag.dia===d?'on':''}"><b>${n}</b><small>${dataCurta(d)}</small></button>`).join('')}</div>
     <p class="entMuted">Outro dia: <input class="entBusca" style="display:inline-block;width:auto" type="date" min="${hojeISO()}" value="${esc(ag.dia||'')}" data-campo="encDia"></p>
     ${ag.dia?`<h3 class="entSub">Horário</h3><div class="entHoras">${Array.from({length:20},(_,i)=>String(8+Math.floor(i/2)).padStart(2,'0')+':'+(i%2?'30':'00')).map(h=>`<button data-a="encHoraRapida" data-h="${h}" class="${ag.hora===h?'on':''}">${h}</button>`).join('')}</div>
     <p class="entMuted">Outro horário: <input class="entBusca" style="display:inline-block;width:auto" type="time" step="300" value="${esc(ag.hora||'')}" data-campo="encHora"></p>`:''}
     ${ag.reag?`<button class="entGrande azul" data-a="confirmarReag" ${ag.dia&&ag.hora?'':'disabled'}>Confirmar nova data</button>`:`<button class="entGrande azul" data-a="passo3" ${ag.dia&&ag.hora?'':'disabled'}>Continuar</button>`}`;
    return h;
   }
   h+=btEnc;
   if(!ag.dias){carregarDias();return h+'<p class="entMuted">Carregando a agenda…</p>';}
   const dia=ag.dias.find(d=>d.dia===ag.dia);
   h+=`${ag.carro?`<p class="entMuted">${esc(ag.carro.modelo)} · ${esc(fim7(ag.carro.chassi))}</p>`:''}<p class="entInfo48">⏱ Entregas só a partir de 48h${ag.minimo?': primeiro horário possível <b>'+dataCurta(String(ag.minimo).slice(0,10))+' '+String(ag.minimo).slice(11,16)+'</b>':''}${ag.fechado?' · <b style="color:#b45309">depois das 15h a agenda de '+dataCurta(String(ag.fechado).slice(0,10))+' já fechou</b>':''}</p><div class="entDias">${podeEncaixe()&&!ag.reag?[[hojeISO(),'Hoje'],[somaDias(hojeISO(),1),'Amanhã']].map(([d,n])=>`<button data-a="encDiaRapido" data-d="${d}" class="entDiaEnc"><b>⚡ ${n}</b><small>${dataCurta(d)} · encaixe</small></button>`).join(''):''}${ag.dias.map(d=>`<button data-a="dia" data-d="${d.dia}" class="${d.dia===ag.dia?'on':''}"><b>${dataCurta(d.dia)}</b><small>${d.vagas.length} vaga${d.vagas.length>1?'s':''}</small></button>`).join('')||'<p class="entVazio">Sem vagas nos próximos dias.</p>'}</div>
    ${dia?`<p class="entMuted">Carro pronto até <b>${dataCurta(dia.pronto_ate)}</b></p><div class="entHoras">${dia.vagas.map(v=>`<button data-a="hora" data-h="${v}" class="${ag.hora===v?'on':''}">${v}</button>`).join('')}</div>`:'<p class="entMuted">Toque num dia para ver os horários livres.</p>'}
    ${ag.reag?`<button class="entGrande azul" data-a="confirmarReag" ${ag.dia&&ag.hora?'':'disabled'}>Confirmar nova data</button>`:`<button class="entGrande azul" data-a="passo3" ${ag.dia&&ag.hora?'':'disabled'}>Continuar</button>`}`;
  }else{
   h+=`<p class="entMuted">${esc(ag.carro.modelo)} · ${esc(fim7(ag.carro.chassi))} · <b>${dataCurta(ag.dia)} ${ag.hora}</b></p>
    <h3 class="entSub">Emplacamento</h3>
    <div class="entDuplo"><button data-a="emplac" data-v="1" class="${ag.emplac===true?'on':''}">Sim</button><button data-a="emplac" data-v="0" class="${ag.emplac===false?'on':''}">Não</button></div>
    <h3 class="entSub">Acessórios</h3>
    <div class="entChips">${ACESS_RAPIDOS.map(n=>`<button data-a="accRap" data-n="${n}" class="${ag.acc.includes(n)?'on':''}">${n}</button>`).join('')}<button data-a="accOutro">＋ Outro</button></div>
    ${ag.acc.filter(n=>!ACESS_RAPIDOS.includes(n)).map(n=>`<div class="entChips"><button class="on" data-a="accRap" data-n="${esc(n)}">${esc(n)} ✕</button></div>`).join('')}
    <button class="entCheck ${ag.sem?'on':''}" data-a="sem"><span class="box">${ag.sem?'✓':''}</span>Sem acessório</button>
    <h3 class="entSub">WhatsApp do cliente (opcional agora)</h3>
    <input class="entBusca" type="tel" inputmode="tel" placeholder="(21) 9 9999-9999" value="${esc(ag.tel)}" data-campo="tel">
    <h3 class="entSub">Local</h3>
    <div class="entDuplo"><button data-a="local" data-v="Loja" class="${ag.local==='Loja'?'on':''}">Na loja</button><button data-a="local" data-v="Outro" class="${ag.local!=='Loja'?'on':''}">Outro local</button></div>
    ${ag.local!=='Loja'?`<input class="entBusca" placeholder="Endereço da entrega" value="${esc(ag.local==='Outro'?'':ag.local)}" data-campo="local">`:''}
    <h3 class="entSub">🔁 Carro da troca (placa)</h3>
    ${(()=>{if(ag.vuAuto===undefined&&ag.carro.pedido){ag.vuAuto=null;rpc('azz_ent_troca_auto',{p_pedido:String(ag.carro.pedido)}).then(pl=>{if(!ag)return;ag.vuAuto=pl||'';if(!ag.vuPlaca)ag.vuPlaca=pl||'';desenhar();}).catch(()=>{if(ag)ag.vuAuto='';});}return '';})()}
    ${ag.semTroca?'':`<input class="entBusca" placeholder="${ag.vuAuto===null?'procurando pelo pedido…':'Ex.: ABC1D23 (deixe vazio se não souber)'}" value="${esc(ag.vuPlaca||'')}" data-campo="vuPlaca" style="text-transform:uppercase">${ag.vuAuto?`<p class="entMuted">Achada pelo pedido ${esc(ag.carro.pedido)}: <b>${esc(ag.vuAuto)}</b></p>`:''}`}
    <button class="entCheck ${ag.semTroca?'on':''}" data-a="semTroca"><span class="box">${ag.semTroca?'✓':''}</span>Sem carro na troca</button>
    <button class="entGrande azul" data-a="confirmar" ${ag.emplac!==null&&(ag.sem||ag.acc.length)?'':'disabled'}>${pedeAutorizacao()?'📨 Enviar autorização para o gerente':'Confirmar agendamento'}</button>`;
  }
  return h;
 }

 /* ---------------- eventos ---------------- */
 async function clique(ev){
  // gerente 10/12: tocar na foto (CLIP, carinha feliz, chassi, checklist…) abre a foto grande, com Imprimir; tocar no texto troca a foto
  const mini=ev.target.closest('.entFoto img[data-foto]');if(mini){ev.preventDefault();ev.stopPropagation();if(mini.src)zoomFoto(mini.src,mini.closest('.entFoto')?.querySelector('span:not(.cam)')?.textContent||'Foto');return;}
  const b=ev.target.closest('[data-a]');if(!b||b.disabled)return;
  const a=b.dataset.a,e=achar(tela.id);
  if(a==='fechar')return fechar();
  if(a==='lista'){tela={nome:'lista'};ag=null;return desenhar();}
  if(a==='recarregar')return carregar();
  if(a==='semFiltro'){tela={nome:'lista'};return desenhar();}
  if(a==='entregues'){tela={nome:'entregues',filtro:'todos'};entregues=null;desenhar();carregarEntregues();return;}
  if(a==='verFoto'){const x=(entregues||[]).find(y=>y.id===b.dataset.id);if(!x)return;
   let ov=document.getElementById('entFotoVer');if(!ov){ov=document.createElement('div');ov.id='entFotoVer';ov.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.85);z-index:10001;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:14px;gap:10px;overflow:auto';document.body.appendChild(ov);}
   const fechar=()=>ov.remove();
   const quando=t=>t?new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
   const bt='border:0;border-radius:10px;padding:12px 14px;font-weight:800;font-size:15px;cursor:pointer;text-decoration:none';
   ov.innerHTML='<p style="color:#fff;font-weight:800;margin:0">Carregando…</p>';
   let u='';try{if(x.foto_momento)u=await urlFoto(x.foto_momento);}catch{}
   ov.innerHTML=`<b style="color:#fff;font-size:18px">${esc(x.cliente||'')}</b>
    ${u?`<img src="${u}" alt="Foto da entrega" style="max-width:100%;max-height:62vh;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.5)">`:'<p style="color:#fca5a5;font-weight:800">Essa entrega não tem foto.</p>'}
    <div style="color:#fff;font-size:14px;text-align:center">📸 Foto: ${x.foto_enviada_em?'enviada ✓ '+quando(x.foto_enviada_em):'<b style="color:#fca5a5">NÃO enviada</b>'} · ⭐ Avaliação: ${x.agradecimento_em?'enviada ✓ '+quando(x.agradecimento_em):'<b style="color:#fca5a5">NÃO enviada</b>'}</div>
    <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center">
     ${u?`<button data-v="foto" style="${bt};background:#25d366;color:#fff">📤 ${x.foto_enviada_em&&x.agradecimento_em?'Enviar de novo (foto + mensagem)':'Enviar foto + mensagem'}</button>`:`<button data-v="msg" style="${bt};background:#25d366;color:#fff">⭐ ${x.agradecimento_em?'Enviar mensagem de novo':'Enviar mensagem com avaliação'}</button>`}
     ${u?`<a href="${u}" target="_blank" rel="noopener" style="${bt};background:#fff;color:#16324f">Tamanho real</a>`:''}
     ${x.foto_enviada_em&&x.agradecimento_em?'':`<button data-v="ja" style="${bt};background:#fff;color:#15803d">✅ Já enviei (só marcar)</button>`}
     <button data-v="x" style="${bt};background:#475569;color:#fff">✕ Fechar</button></div>
    <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center">
     <label style="${bt};background:#fff;color:#16324f;display:inline-flex;align-items:center;gap:6px">📷 ${u?'Trocar foto':'Colocar foto'}<input type="file" accept="image/*" data-v="nova" hidden></label>
     ${u?`<button data-v="del" style="${bt};background:#fff;color:#b91c1c">🗑 Excluir foto</button>`:''}</div>
    ${String(x.telefone||'').replace(/\D/g,'').length<10?'<p style="color:#fde68a;font-weight:700;margin:0">⚠ Sem WhatsApp cadastrado: o WhatsApp vai abrir para você escolher o contato.</p>':''}`;
   ov.onchange=async ev=>{
    const inp=ev.target.closest('input[data-v="nova"]');if(!inp||!inp.files?.[0])return;
    const lb=inp.closest('label');lb.style.opacity='.6';lb.firstChild.textContent='Enviando… ';
    try{const blob=await reduzir(inp.files[0]);const caminho=x.id+'/momento-'+Date.now()+'.jpg';
     await chamar('/storage/v1/object/'+BUCKET+'/'+caminho,{method:'POST',body:blob,raw:true,headers:{'Content-Type':'image/jpeg','x-upsert':'false'}});
     await rpc('azz_ent_momento_trocar',{p_id:x.id,p_caminho:caminho});
     fechar();aviso('Foto trocada ✓ Agora é só enviar de novo.');await carregarEntregues();}
    catch(err){aviso(err.message||'Não consegui trocar a foto.','erro');lb.style.opacity='';lb.firstChild.textContent='📷 Trocar foto';}
   };
   ov.onclick=async ev=>{
    if(ev.target===ov)return fechar();
    if(ev.target.closest('label'))return;
    const k=ev.target.closest('[data-v]')?.dataset.v;if(!k)return;
    if(k==='x')return fechar();
    if(k==='del'){if(!confirm('Excluir a foto da entrega de '+(x.cliente||'')+'? Depois você pode colocar outra.'))return;
     try{await rpc('azz_ent_momento_trocar',{p_id:x.id,p_caminho:null});fechar();aviso('Foto excluída ✓');await carregarEntregues();}catch(err){aviso(err.message,'erro');}return;}
    const n=String(x.telefone||'').replace(/\D/g,''),num=n.length>=10?(n.length<=11?'55'+n:n):'';
    if(k==='ja'){try{await rpc('azz_ent_agradecimento',{p_id:x.id,p_tipo:'foto'});await rpc('azz_ent_agradecimento',{p_id:x.id,p_tipo:'mensagem'});fechar();aviso('Marcado como enviado ✓');await carregarEntregues();}catch(err){aviso(err.message,'erro');}return;}
    const reg=k==='foto'?azzRegZap(x.id,['foto','mensagem']):k==='msg'?azzRegZap(x.id,['mensagem']).then(r=>r[0]):null;   // 22/12: registra já no toque
    try{
     if(k==='msg'){window.open('https://wa.me/'+num+'?text='+encodeURIComponent(msgZap(x)),'_blank');await reg;}
     if(k==='foto'&&azzEhPC()){await azzZapFotoPC((async()=>(window.azzMarca||(y=>y))(await (await fetch(u)).blob()))(),num,msgZap(x),m=>aviso(m));
      await reg;fechar();await carregarEntregues();return;}
     if(k==='foto'){const blob=await (window.azzMarca||(y=>y))(await (await fetch(u)).blob());const file=new File([blob],'momento-especial.jpg',{type:'image/jpeg'});
      const legenda=msgZap(x);
      if(navigator.canShare?.({files:[file],text:legenda}))await navigator.share({files:[file],text:legenda});
      else{const a2=document.createElement('a');a2.href=URL.createObjectURL(blob);a2.download='entrega-renault.jpg';a2.click();try{await navigator.clipboard.writeText(legenda);}catch{}window.open('https://wa.me/'+num,'_blank');aviso('Foto baixada e mensagem copiada: anexe a foto (📎) e cole o texto como legenda.');}
      await reg;}
     fechar();aviso('Registrado como enviado ✓');await carregarEntregues();
    }catch(err){if(err?.name!=='AbortError')aviso(err.message||'Não deu certo.','erro');}
   };
   return;}
  if(a==='entFiltro'){tela.filtro=b.dataset.f;return desenhar();}
  if(a==='agendadosQ'){fechar();abrirAgendados();return;}
  if(a==='bloquear'){if(window.azzBloqueios)azzBloqueios.abrir();return;}
  if(a==='carro'){tela=ehQuadro()?{nome:'lista',id:b.dataset.id,col:tela.col}:{nome:'carro',id:b.dataset.id};return desenhar();}
  if(a==='fichaFechar'){tela={nome:'lista',col:tela.col};return desenhar();}
  if(a==='gColuna'){tela={nome:'lista',col:b.dataset.v};return desenhar();}
  if(a==='agendar'){novoAg();tela={nome:'agendar'};return desenhar();}
  if(a==='espaco'){await agir(()=>rpc('azz_ent_espaco',{p_min:Number(b.dataset.v)}),'Espaço da agenda: '+(b.dataset.v==='60'?'1h':'1h30'));return;}
  // agendamento
  if(a==='escolher'){ag.carro=ag.carros.find(v=>v.id===b.dataset.id);ag.passo=2;return desenhar();}
  if(a==='dia'){ag.dia=b.dataset.d;ag.hora=null;return desenhar();}
  if(a==='hora'){ag.hora=b.dataset.h;return desenhar();}
  if(a==='passo3'){ag.passo=3;return desenhar();}
  if(a==='encaixe'){ag.encaixe=!ag.encaixe;ag.dia=null;ag.hora=null;return desenhar();}
  if(a==='encDiaRapido'){ag.encaixe=true;ag.dia=b.dataset.d;ag.hora=null;return desenhar();}
  if(a==='encHoraRapida'){ag.hora=b.dataset.h;return desenhar();}
  if(a==='emplac'){ag.emplac=b.dataset.v==='1';return desenhar();}
  if(a==='accRap'){const n=b.dataset.n;ag.acc=ag.acc.includes(n)?ag.acc.filter(x=>x!==n):[...ag.acc,n];if(ag.acc.length)ag.sem=false;return desenhar();}
  if(a==='accOutro'){const n=(prompt('Qual acessório?')||'').trim();if(n){ag.acc.push(n);ag.sem=false;}return desenhar();}
  if(a==='semTroca'){ag.semTroca=!ag.semTroca;return desenhar();}
  if(a==='sem'){ag.sem=!ag.sem;if(ag.sem)ag.acc=[];return desenhar();}
  if(a==='local'){ag.local=b.dataset.v;return desenhar();}
  if(a==='confirmar'&&pedeAutorizacao()){
   b.disabled=true;
   try{await agir(()=>rpc('azz_ent_pedir_autorizacao',{p_veiculo:ag.carro.id,p_dia:ag.dia,p_hora:ag.hora,p_local:ag.local==='Outro'?'':ag.local,p_emplacamento:ag.emplac,p_acessorios:ag.acc,p_sem_acessorio:ag.sem,p_telefone:ag.tel}),'📨 Pedido enviado ao gerente para '+diaHoraAut(ag.dia,ag.hora)+'. Quando ele autorizar, a entrega fica agendada.');
    ag=null;tela={nome:'agenda'};fechar?.();}catch{b.disabled=false;}
   return;
  }
  if(a==='confirmar'){
   b.disabled=true;
   let mfds='';if(ag.encaixe){mfds=motivoFds(ag.dia);if(mfds===null)return;}
   try{const r=await agir(()=>rpc('azz_ent_agendar',{p_veiculo:ag.carro.id,p_dia:ag.dia,p_hora:ag.hora,p_local:ag.local==='Outro'?'':ag.local,p_emplacamento:ag.emplac,p_acessorios:ag.acc,p_sem_acessorio:ag.sem,p_telefone:ag.tel,...(ag.encaixe?{p_encaixe:true}:{})}),ag.encaixe?'Encaixe agendado ✓':'Entrega agendada ✓');trocar(r);if(mfds)rpc('azz_ent_motivo_fds',{p_id:r.id,p_motivo:mfds}).catch(()=>{});
    {const pl=String(ag.vuPlaca||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(ag.semTroca||(pl&&pl!==(ag.vuAuto||''))){try{await rpc('azz_ent_troca_placa',{p_entrega:r.id,p_placa:pl,p_sem_troca:!!ag.semTroca});const x=achar(r.id);if(x){x.vu_sem_troca=!!ag.semTroca;x.vu_placa=ag.semTroca?null:pl;}}catch(err){aviso('Entrega agendada, mas a placa da troca não foi salva: '+err.message,'erro');}}}
    ag=null;tela={nome:'carro',id:r.id};desenhar();}catch{b.disabled=false;}
   return;
  }
  if(a==='confirmarReag'){
   const alvo=achar(ag.reag);
   let mfds2='';if(ag.encaixe){mfds2=motivoFds(ag.dia);if(mfds2===null)return;}
   try{const r=await agir(()=>rpc('azz_ent_reagendar',{p_id:alvo.id,p_versao:alvo.versao,p_dia:ag.dia,p_hora:ag.hora,...(ag.encaixe?{p_encaixe:true}:{})}),'Entrega reagendada ✓');trocar(r);if(mfds2)rpc('azz_ent_motivo_fds',{p_id:r.id,p_motivo:mfds2}).catch(()=>{});tela={nome:'carro',id:r.id};ag=null;desenhar();}catch{}
   return;
  }
  if(!e)return;
  const atualizar=async(fn,msg)=>{try{const r=await agir(fn,msg);trocar(r);if(['cancelada','entregue'].includes(r.etapa))tela={nome:'lista'};desenhar();}catch{carregar();}};
  if(a==='item'){const k=b.dataset.k;return atualizar(()=>rpc('azz_ent_prep',{p_id:e.id,p_versao:e.versao,p_item:k,p_ok:!(e.checklist||{})[k]}));}
  if(a==='accOkGer'){if(!operaQuadro())return;const ok=!e.acess_ok_em;
   if(ok&&(e.acessorios||[]).some(x=>!x.instalado_em)&&!confirm('Tem acessório sem ✓. Confirmar a instalação mesmo assim?'))return;
   return atualizar(()=>rpc('azz_ent_acess_ok',{p_id:e.id,p_versao:e.versao,p_ok:ok}),ok?'Acessórios conferidos ✓':'Conferência desfeita');}
  if(a==='instalar'){const i=Number(b.dataset.i);const ja=!!e.acessorios[i].instalado_em;return atualizar(()=>rpc('azz_ent_acessorio',{p_id:e.id,p_versao:e.versao,p_acao:ja?'desfazer':'instalar',p_indice:i,p_nome:null,p_os:null}));}
  if(a==='os'){const os=(prompt('Número da OS de '+e.acessorios[Number(b.dataset.i)].nome+':')||'').trim();if(!os)return;return atualizar(()=>rpc('azz_ent_acessorio',{p_id:e.id,p_versao:e.versao,p_acao:'os',p_indice:Number(b.dataset.i),p_nome:null,p_os:os}),'OS anotada');}
  if(a==='ampliar'){const img=b.querySelector('img');if(img?.src)zoomFoto(img.src,b.querySelector('span')?.textContent||'Foto');return;}
  if(a==='todosAcc'){
   const pend=e.acessorios.map((x,i)=>[x,i]).filter(([x])=>!x.instalado_em);
   const semOS=pend.filter(([x])=>ehTapete(x)&&!x.os);
   if(semOS.length){aviso('O tapete está sem OS. Informe a OS do tapete antes.','erro');}
   let atual=e;b.disabled=true;
   try{for(const [x,i] of pend){if(ehTapete(x)&&!x.os)continue;atual=await rpc('azz_ent_acessorio',{p_id:atual.id,p_versao:atual.versao,p_acao:'instalar',p_indice:i,p_nome:null,p_os:null});}
    trocar(atual);if(!semOS.length)aviso('Acessórios marcados como instalados ✓');desenhar();}
   catch(err){aviso(err.message,'erro');carregar();}
   return;
  }
  if(a==='remAcc'){const i=Number(b.dataset.i);if(!confirm('Tirar "'+e.acessorios[i].nome+'" deste carro?'))return;return atualizar(()=>rpc('azz_ent_acessorio',{p_id:e.id,p_versao:e.versao,p_acao:'remover',p_indice:i,p_nome:null,p_os:null}),'Acessório retirado');}
  if(a==='addacc'){const n=(prompt('Qual acessório?')||'').trim();if(!n)return;const os=(prompt(/tapete/i.test(n)?'Número da OS do tapete:':'Número da OS (opcional):')||'').trim();return atualizar(()=>rpc('azz_ent_acessorio',{p_id:e.id,p_versao:e.versao,p_acao:'adicionar',p_indice:null,p_nome:n,p_os:os||null}),'Acessório incluído');}
  if(a==='limpezaOk'){try{const r=await agir(()=>rpc('azz_ent_limpeza_ok',{p_id:e.id,p_versao:e.versao}));trocar(r);desenhar();const lib=r.etapa==='pronto';
    if(window.azzConfirma)azzConfirma('✅ OK! Limpeza conferida',lib?'Carro LIBERADO e encaminhado para a entrega (Levy).':'Encaminhado para liberação.',lib,r.cliente||'');}catch{carregar();}return;}
  if(a==='pronto'){const semInst=(e.acessorios||[]).length&&!e.acess_ok_em;if(!confirm((semInst?'⚠ ATENÇÃO: os acessórios deste carro ainda NÃO foram instalados.\nDepois da instalação, o carro volta para você conferir a limpeza.\n\n':'')+'Confirmar que a PREPARAÇÃO está pronta (limpeza, CLIP, bateria e fotos)? Fica registrado com o seu nome e a hora.'))return;try{const r=await agir(()=>rpc('azz_ent_pronto',{p_id:e.id,p_versao:e.versao}));trocar(r);desenhar();
    const lib=r.etapa==='pronto';
    if(window.azzConfirma)azzConfirma('✅ OK! Preparação pronta',lib?'Carro LIBERADO e encaminhado para a entrega (Levy).':'Encaminhado para liberação. Falta a conferência dos acessórios.',lib,(r.cliente||''));
    else aviso(lib?'Preparação pronta ✓ Encaminhado para entrega':'Preparação pronta ✓ Encaminhado para liberação');
   }catch{carregar();}return;}
  if(a==='pendencia'){
   if(e.etapa==='pendencia'){if(!confirm('A pendência foi resolvida?'))return;return atualizar(()=>rpc('azz_ent_pendencia',{p_id:e.id,p_versao:e.versao,p_motivo:''}),'Pendência resolvida');}
   const m=(prompt('Qual é a pendência? (peça, acessório que não chegou, defeito…)')||'').trim();if(!m)return;
   return atualizar(()=>rpc('azz_ent_pendencia',{p_id:e.id,p_versao:e.versao,p_motivo:m}),'Pendência avisada ao gerente');
  }
  if(a==='entItem'){const k=b.dataset.k;return atualizar(()=>rpc('azz_ent_entrega_item',{p_id:e.id,p_versao:e.versao,p_item:k,p_ok:!(e.entrega||{})[k],p_texto:null}));}
  if(a==='accHora'){let t='';if(b.dataset.v==='sim'){t=(prompt('Qual acessório foi instalado na hora da entrega?')||'').trim();if(!t)return;}return atualizar(()=>rpc('azz_ent_entrega_item',{p_id:e.id,p_versao:e.versao,p_item:'acessorio_na_hora',p_ok:true,p_texto:t}),t?'Anotado. O gerente foi avisado.':'');}
  if(a==='zap'){const n=(e.telefone||'').replace(/\D/g,'');const num=n.length<=11?'55'+n:n;window.open('https://wa.me/'+num+'?text='+encodeURIComponent(msgZap(e)),'_blank');try{trocar(await rpc('azz_ent_agradecimento',{p_id:e.id,p_tipo:'mensagem'}));desenhar();}catch{}return;}
  if(a==='zapFoto'&&azzEhPC()){const n=(e.telefone||'').replace(/\D/g,'');const num=n?(n.length<=11?'55'+n:n):'';
   try{await azzZapFotoPC((async()=>(window.azzMarca||(x=>x))(await (await fetch(await urlFoto(e.foto_momento))).blob()))(),num,msgZap(e),m=>aviso(m));trocar(await rpc('azz_ent_agradecimento',{p_id:e.id,p_tipo:'foto'}));desenhar();}catch(err){aviso('Não consegui abrir a foto para enviar.','erro');}
   return;}
  if(a==='zapFoto'){
   try{const u=await urlFoto(e.foto_momento);const blob=await (window.azzMarca||(x=>x))(await (await fetch(u)).blob());const file=new File([blob],'momento-especial.jpg',{type:'image/jpeg'});
    const nome=String(e.recebedor||e.cliente||'').trim().split(/\s+/)[0]||'';const legenda=(nome?nome.charAt(0)+nome.slice(1).toLowerCase()+', ':'')+'seu momento especial na Renault Azzurra Caxias! 🎉🚗';
    if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],text:legenda});}
    else{const a2=document.createElement('a');a2.href=URL.createObjectURL(blob);a2.download='momento-especial.jpg';a2.click();aviso('Foto baixada. Anexe no WhatsApp do cliente.');}
    trocar(await rpc('azz_ent_agradecimento',{p_id:e.id,p_tipo:'foto'}));desenhar();
   }catch(err){if(err?.name!=='AbortError')aviso('Não consegui abrir a foto para enviar.','erro');}
   return;}
  if(a==='zapGer'){const n=(e.telefone||'').replace(/\D/g,'');const num=n.length>=10?(n.length<=11?'55'+n:n):'';const txt=msgZap(e);
   const blobP=(async()=>(window.azzMarca||(x=>x))(await (await fetch(await urlFoto(e.foto_momento))).blob()))();
   if(!azzEhPC()&&!num){aviso('Digite o WhatsApp do cliente primeiro.','erro');return;}
   const reg=azzRegZap(e.id,['foto','mensagem']);   // 22/12: registra já no toque (23/12: fila + keepalive)
   try{
    if(azzEhPC())await azzZapFotoPC(blobP,num,txt,m=>aviso(m));
    else{/* celular (gerente 17/12): abre a conversa pelo número, sem salvar o contato, com a mensagem; a foto fica salva → 📎 → Galeria */
     if(!num){aviso('Digite o WhatsApp do cliente primeiro.','erro');return;}
     window.open('https://wa.me/'+num+'?text='+encodeURIComponent(txt),'_blank');
     aviso('No WhatsApp: toque no 📎 → Galeria → escolha a foto do cliente e envie.');
     try{const b=await blobP;const l=document.createElement('a');l.href=URL.createObjectURL(b);l.download='entrega-'+String(e.cliente||'cliente').trim().split(/\s+/)[0].toLowerCase()+'.jpg';document.body.appendChild(l);l.click();l.remove();}catch{}}
   }catch(err){if(err?.name!=='AbortError')aviso('Não consegui abrir a foto para enviar.','erro');}
   try{const [r1,r2]=await reg;trocar(r1);trocar(r2);desenhar();}catch(err){aviso('Não consegui registrar o envio: '+err.message,'erro');}
   return;}
  if(a==='entregueGer'){
   const falta=[!e.prep_ok_em&&'a preparação do Alex',(e.acessorios||[]).length&&!e.acess_ok_em&&'a conferência dos acessórios'].filter(Boolean);
   if(falta.length&&!confirm('⚠ O carro ainda não foi liberado. Falta '+falta.join(' e ')+'.\n\nEntregar mesmo assim?'))return;
   if(!confirm('Confirmar que '+(e.cliente||'o cliente')+' recebeu o carro? Ele sai do estoque.'))return;
   return atualizar(()=>rpc('azz_ent_entrega_rapida',{p_id:e.id,p_versao:e.versao}),'Carro entregue ✓ Saiu do estoque');}
  if(a==='liberarGer'){if(!ehGerente())return;if(!confirm('Liberar a ENTREGA sem fotos e sem WhatsApp? O carro sai do estoque agora.'))return;return atualizar(()=>rpc('azz_ent_liberar_gerente',{p_id:e.id,p_versao:e.versao}),'Entrega liberada pelo gerente ✓ Carro baixado do estoque');}
  if(a==='entregue'){if(!confirm('Confirmar ENTREGA? O carro sai do estoque agora.'))return;return atualizar(()=>rpc('azz_ent_entregar',{p_id:e.id,p_versao:e.versao}),'Carro entregue e baixado do estoque ✓');}
  if(a==='configZap'){const l=prompt('Link da avaliação do Google da loja:',cfg.google_link||'');if(l===null)return;const m=prompt('Mensagem (use {cliente}, {modelo} e {link}):',cfg.msg||'');if(m===null)return;try{cfg=await agir(()=>rpc('azz_ent_config_salvar',{p_google_link:l,p_msg:m}),'Mensagem salva');}catch{}return desenhar();}
  if(a==='trocaPlaca'){const v=prompt('Placa do carro da troca (ex.: ABC1D23).\nEscreva SEM se não tem carro na troca. Deixe vazio para voltar ao automático (pelo pedido).',e.vu_sem_troca?'SEM':(e.vu_placa||''));if(v===null)return;
   const sem=/^\s*sem\b/i.test(v),pl=sem?'':v.toUpperCase().replace(/[^A-Z0-9]/g,'');
   try{await agir(()=>rpc('azz_ent_troca_placa',{p_entrega:e.id,p_placa:pl,p_sem_troca:sem}),'Placa da troca salva ✓');const r=await chamar('/rest/v1/azz_entregas?select=vu_placa,vu_sem_troca&id=eq.'+e.id);if(r&&r[0]){e.vu_placa=r[0].vu_placa;e.vu_sem_troca=r[0].vu_sem_troca;}desenhar();}catch{}return;}
  if(a==='reagendar'){novoAg(e.id);ag.carro={modelo:e.modelo,chassi:e.chassi};tela={nome:'agendar',reagendar:true};return desenhar();}
  if(a==='cancelar'){const m=(prompt('Motivo do cancelamento:')||'').trim();if(!m)return;return atualizar(()=>rpc('azz_ent_cancelar',{p_id:e.id,p_versao:e.versao,p_motivo:m}),'Entrega cancelada');}
  if(a==='editar'){
   const emp=confirm('Tem EMPLACAMENTO?\nOK = Sim · Cancelar = Não');
   const tel=(prompt('WhatsApp do cliente:',e.telefone||'')??e.telefone??'').trim();
   const loc=(prompt('Local da entrega:',e.local||'Loja')??e.local).trim();
   return atualizar(()=>rpc('azz_ent_editar',{p_id:e.id,p_versao:e.versao,p_local:loc,p_emplacamento:emp,p_telefone:tel}),'Entrega atualizada');
  }
 }
 async function mudou(ev){
  const inp=ev.target;
  if(inp.dataset.campo==='chegar'){ag.chegar=inp.checked;return desenhar();}
  if(inp.dataset.campo==='encDia'){ag.dia=inp.value||null;return desenhar();}
  if(inp.dataset.campo==='encHora'){ag.hora=inp.value?inp.value.slice(0,5):null;return desenhar();}
  if(inp.dataset.campo==='recebedor'){const e=achar(inp.dataset.id);if(!e)return;try{trocar(await agir(()=>rpc('azz_ent_entrega_item',{p_id:e.id,p_versao:e.versao,p_item:'recebedor',p_ok:true,p_texto:inp.value}),'Nome salvo'));desenhar();}catch{}return;}
  if(inp.dataset.campo==='telEnt'){const e=achar(inp.dataset.id);if(!e)return;try{trocar(await agir(()=>rpc('azz_ent_entrega_item',{p_id:e.id,p_versao:e.versao,p_item:'telefone',p_ok:true,p_texto:inp.value}),'WhatsApp salvo'));desenhar();}catch{}return;}
  if(inp.dataset.fotoTipo&&inp.files?.[0]){
   const e=achar(tela.id);if(!e)return;const tipo=inp.dataset.fotoTipo;
   const lbl=inp.closest('label');lbl.classList.add('enviando');lbl.querySelector('span:last-of-type').textContent='Enviando foto…';
   try{
    const blob=await reduzir(inp.files[0]);
    const caminho=e.id+'/'+tipo+'-'+Date.now()+'.jpg';
    await chamar('/storage/v1/object/'+BUCKET+'/'+caminho,{method:'POST',body:blob,raw:true,headers:{'Content-Type':'image/jpeg','x-upsert':'false'}});
    const r=await agir(()=>rpc('azz_ent_foto',{p_id:e.id,p_versao:e.versao,p_tipo:tipo,p_caminho:caminho}),'Foto salva ✓');
    trocar(r);desenhar();
   }catch(err){aviso(err.message||'A foto não foi enviada. Tente de novo.','erro');desenhar();}
  }
 }
 function digitou(ev){
  const c=ev.target.dataset.campo;if(!c||!ag||c==='telEnt'||c==='recebedor')return;
  if(c==='busca'){ag.busca=ev.target.value;const pos=ev.target.selectionStart;desenhar();const n=box.querySelector('[data-campo="busca"]');if(n){n.focus();n.setSelectionRange(pos,pos);}}
  else if(c==='tel')ag.tel=ev.target.value;
  else if(c==='vuPlaca')ag.vuPlaca=ev.target.value.toUpperCase();
  else if(c==='local')ag.local=ev.target.value||'Outro';
 }

 /* ---------------- ligar ao AZZ NEX ---------------- */
 // as abas antigas Agenda / Preparação / Entrega abrem este módulo
 const goAntes=window.go;
 window.go=function(t){if(['agenda','preparacao','entrega','allan'].includes(t)){if(goAntes)goAntes.call(this,'inicio');abrir();return;}fechar();return goAntes.apply(this,arguments);};
 const drawAntes=window.draw;
 window.draw=function(){const r=drawAntes.apply(this,arguments);botaoInicio();return r;};
 let contagem=null,contagemEm=0,resumo=[];
 async function atualizarContagem(){
  if(Date.now()-contagemEm<60000&&contagem!==null)return;contagemEm=Date.now();
  try{const r=await chamar('/rest/v1/azz_entregas?select=id,dia,hora,cliente,modelo,chassi,vendedor,etapa,pronto_ate,emplacamento,acessorios,pendencia,prep_ok_em,acess_ok_em,limpeza_rever&etapa=in.(agendada,pendencia,pronto)&order=dia.asc,hora.asc');resumo=r||[];contagem=resumo.length;cardAgenda();painelInicio();alertasTopo();}catch{}
 }
 function cardAgenda(){
  const c=document.querySelector('[data-dashboard-filter="agenda"]');if(!c)return;
  c.onclick=ev=>{ev.preventDefault();ev.stopPropagation();abrir();};c.removeAttribute('onclick');
  if(contagem!==null){const n=c.querySelector('strong');if(n)n.textContent=contagem;const ch=document.querySelector('.estChip[data-chip="agenda"] b');if(ch)ch.textContent=contagem;}
  const h=c.querySelector('.metricHint');if(h&&h.firstChild&&h.firstChild.nodeType===3)h.firstChild.textContent='Ver quadro de entregas';
 }
 function painelInicio(){
  const app=document.getElementById('app');if(!app||!signedIn||ehAlex())return;
  const metr=document.querySelector('[data-dashboard-filter="agenda"]')?.parentElement;if(!metr)return;
  let box2=document.getElementById('entHome');
  if(!box2){box2=document.createElement('section');box2.id='entHome';metr.after(box2);box2.addEventListener('click',ev=>{const b=ev.target.closest('[data-ent-id]');if(b){abrir();tela={nome:'carro',id:b.dataset.entId};}else if(ev.target.closest('[data-ent-abrir]'))abrir();});}
  const ag=resumo.filter(e=>e.etapa!=='pronto'),pr=resumo.filter(e=>e.etapa==='pronto');
  const semAcc=resumo.filter(e=>e.etapa!=='pronto'&&(e.acessorios||[]).some(a=>!a.instalado_em));
  const linha=e=>`<button class="entHLinha ${prazoCor(e)}" data-ent-id="${e.id}"><b>${dataCurta(e.dia)} ${hora(e.hora)}</b><span>${esc(e.cliente||'—')}<small>${esc(e.modelo)} · ${esc(fim7(e.chassi))}${e.emplacamento?' · emplac.':''}</small></span><span class="entChip ${e.etapa}">${etapaNome(e)}</span></button>`;
  box2.innerHTML=`${semAcc.length?`<button class="entHAlerta" data-ent-abrir="1">⚠ ${semAcc.length} carro${semAcc.length>1?'s':''} com acessório para instalar: ${semAcc.slice(0,3).map(e=>esc(String(e.cliente||'').split(' ')[0])+' ('+dataCurta(e.dia)+')').join(', ')}${semAcc.length>3?'…':''}</button>`:''}
   <div class="entHGrid">
    <div class="entHBloco"><div class="entHTit">📅 Agendados <span>${ag.length}</span></div>${ag.slice(0,6).map(linha).join('')||'<p class="entMuted">Nenhum carro agendado.</p>'}${ag.length>6?`<button class="entHMais" data-ent-abrir="1">Ver todos (${ag.length})</button>`:''}</div>
    <div class="entHBloco"><div class="entHTit verde">✅ Prontos para entregar <span>${pr.length}</span></div>${pr.slice(0,6).map(linha).join('')||'<p class="entMuted">Nenhum carro pronto ainda.</p>'}${pr.length>6?`<button class="entHMais" data-ent-abrir="1">Ver todos (${pr.length})</button>`:''}</div>
   </div>`;
  if(!document.getElementById('entHomeCSS')){const st=document.createElement('style');st.id='entHomeCSS';st.textContent=CSS_HOME;document.head.appendChild(st);}
 }
 function botaoInicio(){
  if(signedIn){cardAgenda();atualizarContagem();if(resumo.length||contagem!==null)painelInicio();}
  const app=document.getElementById('app');if(!app||!signedIn)return;
  const topo=app.querySelector('.compactPageHeading');if(!topo)return;if(app.querySelector('[data-ent-topo]')){alertasTopo();arrumarTopo();return;}
  const alvo=topo.querySelector('.compactNew')?.parentElement||topo;
  const b=document.createElement('button');b.type='button';b.className='compactNew';b.dataset.entTopo='1';
  b.style.cssText='display:inline-flex;align-items:center;gap:8px;background:#0f9d6b';
  b.textContent=ehAlex()?'🧽 Preparação':'🚗 Entregas';b.onclick=()=>abrir();
  if(ehAlex()||papelTela()==='entregador'){b.style.cssText+=';width:100%;justify-content:center;font-size:18px;min-height:56px';topo.after(b);}
  else{
   alvo.prepend(b);
   const mk=(id,txt,cor,fn)=>{const x=document.createElement('button');x.type='button';x.className='compactNew';x.dataset.entTopo=id;x.style.cssText='display:inline-flex;align-items:center;gap:8px;background:'+cor;x.innerHTML=txt;x.onclick=fn;return x;};
   if(podeAgendar())b.after(mk('agenda','📅 Agendar','#7c3aed',()=>{abrir();novoAg();tela={nome:'agendar'};desenhar();}));
   (topo.querySelector('[data-ent-topo="agenda"]')||b).after(mk('prep','🧽 Preparação','#0e7490',()=>abrir()));
   if(['gerente','allan','secretaria'].includes(papelTela()))topo.querySelector('[data-ent-topo="prep"]').after(mk('acess','🧩 Acessórios','#b45309',abrirAcessorios));
   // 16/12 (gerente): botão Agendados = lista de todos os carros agendados em ordem de dia e hora
   if(['gerente','allan','secretaria'].includes(papelTela())||ehRec())b.after(mk('agendados','📋 Agendados','#334155',abrirAgendados));
  }
  alertasTopo();arrumarTopo();setTimeout(arrumarTopo,0);
 }
 /* 16/12 (gerente, desenho no papel): 📋 Agendados em TELA CHEIA — uma linha por dia, cartões lado a lado, abas por semana.
    Entregue = cartão verde com foto / mensagem / avaliação; passou do horário = vermelho com Reagendar. Atualiza sozinho a cada 1 min. */
 let agSemana=null,agDados=null,agTimer=null;
 function agAtrasada(e){ // não entregue e passou mais de 2 h do horário (gerente 17/12: entrega leva 1 h ou mais)
  if(!['agendada','pendencia','pronto'].includes(e.etapa))return false;const h=hojeISO();if(e.dia<h)return true;if(e.dia>h)return false;
  const t=new Date(Date.now()-120*60000);return String(e.hora||'').slice(0,5)<String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0');
 }
 const agSeg=d=>{const [a,m,dd]=d.split('-').map(Number);const x=new Date(a,m-1,dd);x.setDate(x.getDate()-((x.getDay()+6)%7));return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
 const agMais=(d,n)=>{const [a,m,dd]=d.split('-').map(Number);const x=new Date(a,m-1,dd+n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
 const agDM=d=>d.slice(8,10)+'/'+d.slice(5,7);
 async function agCarregar(){
  const _h=hojeISO(),_d=new Date(+_h.slice(0,4),+_h.slice(5,7)-3,1),desde=_d.getFullYear()+'-'+String(_d.getMonth()+1).padStart(2,'0')+'-01'; // 18/12: 3 meses (abas por mês)
  try{agDados=await chamar('/rest/v1/azz_entregas?select=id,dia,hora,cliente,modelo,chassi,vendedor,pedido,etapa,emplacamento,acessorios,pendencia,prep_ok_em,acess_ok_em,entregue_em,foto_momento,foto_enviada_em,agradecimento_em,vu_placa,vu_sem_troca,radar_em,detran_em,homes_saida_em&etapa=neq.cancelada&dia=gte.'+desde+'&order=dia.asc,hora.asc')||[];}catch(e){if(!agDados)agDados=[];}
  agDesenhar();
 }
 function agCartao(e){
  const ok=(v,t)=>`<div class="agLin ${v?'sim':'nao'}">${v?'✓':'⏳'} ${t}</div>`;
  const topo=`<div class="agTopo"><b class="agHora">${esc(String(e.hora||'').slice(0,5))}</b>${e.pedido?`<span>Pedido ${esc(e.pedido)}</span>`:''}</div>
   <div class="agNome">${esc(e.cliente||'')}</div><div class="agInfo">Vend. <b>${esc(e.vendedor||'—')}</b></div><div class="agInfo">${esc(e.modelo||'')} · ${esc(e.chassi||'')}</div>${e.vu_placa&&!e.vu_sem_troca?`<div class="agInfo agTroca">🔁 Troca <b>${esc(e.vu_placa)}</b>${e.homes_saida_em?' · ✓ HOMES saída':' · HOMES saída pendente'}</div>`:''}`;
  if(e.etapa==='entregue'){
   const hEnt=e.entregue_em?new Date(e.entregue_em).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'';
   return `<div class="agCard ent" data-ag-ent="${esc(e.id)}"><div class="agSelo">✅ ENTREGUE${hEnt?' · '+hEnt:''}</div>${topo}
    <div class="agRodape">${ok(!!e.foto_enviada_em,'Foto enviada')}${ok(!!e.agradecimento_em,'Mensagem')}${ok(!!e.agradecimento_em,'Avaliação enviada')}</div></div>`;}
  const temAcc=(e.acessorios||[]).length,atr=agAtrasada(e),lib=e.etapa==='pronto';
  return `<div class="agCard ${atr?'atr':lib?'lib':''}" data-ag-id="${esc(e.id)}">${atr?'<div class="agSelo">⚠ PASSOU DO HORÁRIO</div>':lib?'<div class="agSelo">✅ LIBERADO P/ ENTREGA</div>':''}${topo}
   <div class="agRodape duas">${ok(!!e.prep_ok_em,'Preparação')}${temAcc?ok(!!e.acess_ok_em,'Acessórios'):'<div class="agLin sim">— Sem acessório</div>'}</div>
   ${e.etapa==='pendencia'?`<div class="agPend">Pendência: ${esc(e.pendencia||'')}</div>`:''}
   ${atr&&podeAgendar()?`<button type="button" class="agReag" data-ag-reag="${esc(e.id)}">🕐 Reagendar</button>`:''}</div>`;
 }
 function agDesenhar(){
  const ov=document.getElementById('azzAgendadosOv');if(!ov)return;
  const L=agDados||[],h=hojeISO(),am=agMais(h,1),_ag=new Date(),_dw=_ag.getDay();
  /* 18/12 (gerente): "a entrega termina às 18h, pode fechar a semana" → sexta depois das 18h, sábado e domingo a semana aberta já é a próxima */
  const semHoje=(_dw===6||_dw===0||(_dw===5&&_ag.getHours()>=18))?agMais(agSeg(h),7):agSeg(h);
  /* 18/12 (gerente: "não ficar várias abas"): só a semana aberta fica separada; o que passou do mês atual se junta na aba do mês
     (Dezembro) e cada mês anterior vira uma aba só (Novembro…). Dias seguintes ficam na Agenda. */
  const MES=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  const agGrupo=e=>{const s=agSeg(e.dia);return s===semHoje?'sem':s>semHoje?null:'m'+e.dia.slice(0,7);};
  const meses=[...new Set(L.map(agGrupo).filter(g=>g&&g!=='sem'))].sort().reverse();
  const grupos=['sem',...meses];
  if(!agSemana||(agSemana!=='agenda'&&!grupos.includes(agSemana)))agSemana='agenda';
  const naAgenda=e=>e.dia===h||e.etapa!=='entregue';
  const SEM=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
  const nAg=L.filter(naAgenda).length,atrAg=L.filter(agAtrasada).length;
  const rot=g=>g==='sem'?'Esta semana · '+agDM(semHoje)+' – '+agDM(agMais(semHoje,4)):MES[+g.slice(6,8)-1]+(g.slice(1,5)!==h.slice(0,4)?' '+g.slice(1,5):'');
  const tabs=`<button type="button" class="agTab ${agSemana==='agenda'?'on':''}" data-ag-sem="agenda">📅 Agenda · hoje e próximos<small>${nAg} carro${nAg===1?'':'s'}${atrAg?` · <b style="color:#dc2626">${atrAg} atrasada${atrAg>1?'s':''}</b>`:''}</small></button>`+grupos.map(g=>{const n=L.filter(e=>agGrupo(e)===g).length;const atr=L.filter(e=>agGrupo(e)===g&&agAtrasada(e)).length;
   return `<button type="button" class="agTab ${g===agSemana?'on':''}" data-ag-sem="${g}">📋 ${rot(g)}<small>${n} carro${n===1?'':'s'}${atr?` · <b style="color:#dc2626">${atr} atrasada${atr>1?'s':''}</b>`:''}</small></button>`;}).join('');
  const ag=agSemana==='agenda',doTab=e=>ag?naAgenda(e):agGrupo(e)===agSemana;
  const dias=[...new Set([...L.filter(doTab).map(e=>e.dia),...(ag||(agSemana==='sem'&&agSeg(h)===semHoje)?[h]:[])])].sort();
  const linhas=dias.map(d=>{const C=L.filter(e=>e.dia===d&&doTab(e));const [a,m,dd]=d.split('-').map(Number);const nome=SEM[new Date(a,m-1,dd).getDay()];
   const ent=C.filter(e=>e.etapa==='entregue').length;
   return `<section class="agDia ${d===h?'hoje':d<h?'passado':''}"><h3>${d===h?'HOJE · ':d===am?'AMANHÃ · ':''}${nome} ${agDM(d)} <small>${C.length} carro${C.length===1?'':'s'}${ent?' · '+ent+' entregue'+(ent>1?'s':''):''}</small></h3>
    <div class="agGrade">${C.map(agCartao).join('')||'<p class="agVazio">Nenhuma entrega neste dia.</p>'}</div></section>`;}).join('');
  const atrasadas=L.filter(agAtrasada);
  ov.querySelector('.agCorpo').innerHTML=`${atrasadas.length?`<div class="agAlerta">🚨 ${atrasadas.length>1?atrasadas.length+' entregas passaram do horário e não foram dadas como entregues':'1 entrega passou do horário e não foi dada como entregue'}: ${atrasadas.map(e=>esc(e.cliente)+' ('+agDM(e.dia)+' '+esc(String(e.hora||'').slice(0,5))+')').join(', ')}. O cliente faltou ou trocou o dia? Toque em 🕐 Reagendar no cartão.</div>`:''}
   <div class="agTabs">${tabs}</div>${linhas||'<p class="agVazio">Nenhuma entrega aqui.</p>'}${ag?'<p class="agVazio" style="margin-top:14px">Entregues dos dias anteriores ficam no relatório: toque na aba 📋 (esta semana ou o mês) lá em cima.</p>':''}`;
  ov.querySelector('.agAtual').textContent='Atualizado '+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+' · atualiza sozinho';
 }
 async function agReagendar(id){
  abrir();await carregar();const e=lista.find(x=>x.id===id);
  if(!e){aviso('Não achei essa entrega para reagendar (pode já ter sido entregue ou cancelada).','erro');return;}
  novoAg(e.id);ag.carro={modelo:e.modelo,chassi:e.chassi};tela={nome:'agendar',reagendar:true};desenhar();
 }
 function abrirAgendados(){
  document.getElementById('azzAgendadosOv')?.remove();
  if(!document.getElementById('agCss')){const c=document.createElement('style');c.id='agCss';c.textContent=`
  #azzAgendadosOv{position:fixed;inset:0;background:#f4f6fa;z-index:9000;overflow:auto;font-family:inherit;color:#16324f}
  #azzAgendadosOv .agCab{position:sticky;top:0;z-index:2;background:#0f1e36;color:#fff;display:flex;align-items:center;gap:12px;padding:12px 18px}
  #azzAgendadosOv .agCab h2{margin:0;font-size:22px;flex:1}#azzAgendadosOv .agAtual{font-size:12px;color:#9fb2cf}
  #azzAgendadosOv .agCab button{border:0;background:#1e3a5f;color:#fff;border-radius:10px;padding:10px 16px;font-weight:800;font-size:15px;cursor:pointer}
  #azzAgendadosOv .agCorpo{padding:14px 18px 40px}
  .agAlerta{background:#dc2626;color:#fff;font-weight:800;border-radius:12px;padding:12px 16px;margin:0 0 12px;animation:azzPisca 1.6s infinite}
  .agTabs{display:flex;gap:8px;overflow-x:auto;padding-bottom:6px;margin-bottom:6px}
  .agTab{flex:0 0 auto;border:2px solid #dfe5ee;background:#fff;color:#16324f;border-radius:12px;padding:8px 14px;font-weight:800;font-size:14px;cursor:pointer;text-align:left}
  .agTab small{display:block;font-weight:600;color:#6b7a90;font-size:12px}.agTab.on{border-color:#2563eb;background:#eaf1ff}
  .agDia{margin:14px 0 4px}.agDia h3{margin:0 0 8px;font-size:18px;text-transform:uppercase;letter-spacing:.02em}.agDia h3 small{text-transform:none;color:#6b7a90;font-weight:600;font-size:13px;margin-left:6px}
  .agDia.hoje h3{color:#b91c1c}.agDia.passado h3{color:#6b7a90}
  .agGrade{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
  .agCard{background:#fff;border:2px solid #dfe5ee;border-radius:14px;padding:10px 12px;cursor:pointer;display:flex;flex-direction:column;gap:3px;box-shadow:0 1px 3px rgba(15,30,54,.06)}
  .agCard:hover{border-color:#93b4f5}.agCard.lib{border-color:#16a34a}.agCard.atr{border-color:#dc2626;background:#fff5f5}
  .agCard.ent{background:#16a34a;border-color:#15803d;color:#fff}.agCard.ent .agInfo,.agCard.ent .agTopo span{color:#dcfce7}
  .agSelo{font-size:12px;font-weight:900;letter-spacing:.04em;color:#16a34a}.agCard.atr .agSelo{color:#dc2626}.agCard.ent .agSelo{color:#fff;font-size:15px}
  .agTopo{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.agHora{font-size:20px}.agTopo span{font-size:12px;color:#6b7a90;font-weight:700}
  .agNome{font-weight:900;font-size:15px;line-height:1.2}.agInfo{font-size:13px;color:#5b6b82}
  .agRodape{margin-top:6px;border-top:1px solid #e5eaf1;padding-top:6px;display:grid;gap:3px}.agRodape.duas{grid-template-columns:1fr 1fr}
  .agCard.ent .agRodape{border-top-color:rgba(255,255,255,.35)}
  .agLin{font-size:12.5px;font-weight:800}.agLin.sim{color:#15803d}.agLin.nao{color:#b45309}.agCard.ent .agLin.sim{color:#fff}.agCard.ent .agLin.nao{color:#fde68a}
  .agPend{font-size:12px;color:#b91c1c;font-weight:700}
  .agReag{margin-top:6px;border:0;background:#dc2626;color:#fff;border-radius:10px;padding:9px;font-weight:900;font-size:14px;cursor:pointer}
  .agVazio{color:#6b7a90;padding:8px 2px}
  @media(max-width:700px){#azzAgendadosOv .agAtual{display:none}#azzAgendadosOv .agCorpo{padding:10px}.agGrade{grid-template-columns:1fr 1fr;gap:8px}.agHora{font-size:17px}#azzAgendadosOv .agCab h2{font-size:18px}}
  @media(max-width:420px){.agGrade{grid-template-columns:1fr}}`;document.head.appendChild(c);}
  const ov=document.createElement('div');ov.id='azzAgendadosOv';
  ov.innerHTML=`<div class="agCab"><h2>📋 Carros agendados</h2><span class="agAtual"></span><button type="button" data-ag-atual>↻</button><button type="button" data-fecha>✕ Fechar</button></div><div class="agCorpo"><p class="agVazio">Carregando…</p></div>`;
  ov.addEventListener('click',ev=>{
   const t=ev.target;
   if(t.closest('[data-fecha]')){ov.remove();clearInterval(agTimer);document.documentElement.style.overflow='';return;}
   if(t.closest('[data-ag-atual]'))return agCarregar();
   const w=t.closest('[data-ag-sem]');if(w){agSemana=w.dataset.agSem;return agDesenhar();}
   const volta=()=>{ov.hidden=true;document.addEventListener('azz-entregas-fechou',()=>{if(ov.isConnected){ov.hidden=false;document.documentElement.style.overflow='hidden';agCarregar();}},{once:true});};
   const r=t.closest('[data-ag-reag]');if(r){volta();agReagendar(r.dataset.agReag);return;}
   const c=t.closest('[data-ag-id]');if(c){volta();abrir();tela={nome:'carro',id:c.dataset.agId};desenhar();return;}
   if(t.closest('[data-ag-ent]')){volta();abrir();tela={nome:'entregues',filtro:'todos'};entregues=null;desenhar();carregarEntregues();}
  });
  document.body.appendChild(ov);document.documentElement.style.overflow='hidden';
  agCarregar();clearInterval(agTimer);agTimer=setInterval(()=>{if(!document.getElementById('azzAgendadosOv'))return clearInterval(agTimer);if(!document.hidden&&!ov.hidden)agCarregar();},60000);
 }
 /* 16/12 (gerente): entrega que passou do horário sem "entregue" → faixa vermelha para toda a equipe (menos vendedores), com Reagendar. */
 let autPend=[];
 const diaHoraAut=(d,h)=>{const [a,m,dd]=String(d).slice(0,10).split('-').map(Number);return ['dom','seg','ter','qua','qui','sex','sáb'][new Date(a,m-1,dd).getDay()]+' '+agDM(String(d).slice(0,10))+' às '+String(h||'').slice(0,5);};
 async function autorizacoesGerente(){
  if(!signedIn||papelTela()!=='gerente'){document.getElementById('azzFaixaAut')?.remove();return;}
  try{autPend=(await rpc('azz_ent_autorizacoes_pendentes',{}))||[];}catch{return;}
  const app=document.getElementById('app');if(!app)return;
  let f=document.getElementById('azzFaixaAut');
  if(!autPend.length){f?.remove();return;}
  if(!f){f=document.createElement('div');f.id='azzFaixaAut';f.style.cssText='background:#1d4ed8;color:#fff;border-radius:12px;padding:10px 14px;margin:0 0 12px;font-weight:800;display:flex;flex-direction:column;gap:6px';
   f.addEventListener('click',async ev=>{const b=ev.target.closest('[data-aut]');if(!b)return;const sim=b.dataset.aut==='sim';let mot=null;
    if(!sim){mot=prompt('Motivo para não autorizar (o vendedor vai ver):','');if(mot===null)return;}
    b.disabled=true;
    const x=autPend.find(y=>y.id===b.dataset.id)||{};try{await rpc('azz_ent_autorizacao_decidir',{p_id:b.dataset.id,p_autorizar:sim,p_motivo:mot});aviso(sim?'✅ Autorizado: entrega de '+(x.cliente||'')+' agendada para '+diaHoraAut(x.dia,x.hora):'Pedido recusado');contagemEm=0;atualizarContagem?.();}
    catch(e){aviso(e.message||'Não consegui','erro');}
    autorizacoesGerente();});}
  if(f.parentElement!==app.parentElement)app.before(f);
  const bt='border:0;border-radius:8px;padding:7px 12px;font-weight:900;cursor:pointer';
  f.innerHTML=`<div>📨 ${autPend.length>1?autPend.length+' pedidos de agendamento':'1 pedido de agendamento'} para você autorizar (carro ainda não chegou na loja)</div>`+autPend.map(x=>`<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:rgba(0,0,0,.18);border-radius:9px;padding:6px 10px"><span style="flex:1;min-width:200px"><span style="display:inline-block;background:#fff;color:#1d4ed8;border-radius:7px;padding:2px 8px;margin-right:6px">📅 ${esc(diaHoraAut(x.dia,x.hora))}</span>${esc(x.cliente||'')} · ${esc(x.modelo||'')} ${esc(fim7(x.chassi))} · Vend. ${esc(x.vendedor||x.pedido_por_nome||'')}</span><button type="button" data-aut="sim" data-id="${esc(x.id)}" style="${bt};background:#fff;color:#166534">✅ Autorizar</button><button type="button" data-aut="nao" data-id="${esc(x.id)}" style="${bt};background:transparent;color:#fff;border:1px solid #fff">✕ Não autorizar</button></div>`).join('');
 }
 setInterval(()=>{if(!document.hidden)autorizacoesGerente();},2*60000);
 function faixaAtrasadas(){
  const app=document.getElementById('app');if(!app||!signedIn)return;
  let f=document.getElementById('azzFaixaAtraso');
  const L=papelTela()==='vendedor'?[]:resumo.filter(agAtrasada);
  if(!L.length){f?.remove();return;}
  if(!f){f=document.createElement('div');f.id='azzFaixaAtraso';f.style.cssText='background:#dc2626;color:#fff;border-radius:12px;padding:10px 14px;margin:0 0 12px;font-weight:800;display:flex;flex-direction:column;gap:6px';
   f.addEventListener('click',ev=>{const r=ev.target.closest('[data-fx-reag]');if(r)return agReagendar(r.dataset.fxReag);if(ev.target.closest('[data-fx-ver]'))abrirAgendados();});}
  if(f.parentElement!==app.parentElement)app.before(f);
  const linha=e=>`<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:rgba(0,0,0,.15);border-radius:9px;padding:6px 10px"><span style="flex:1;min-width:180px">${esc(e.cliente||'')} · ${agDM(e.dia)} ${esc(String(e.hora||'').slice(0,5))} · ${esc(e.modelo||'')}</span>${podeAgendar()?`<button type="button" data-fx-reag="${esc(e.id)}" style="border:0;background:#fff;color:#b91c1c;border-radius:8px;padding:7px 12px;font-weight:900;cursor:pointer">🕐 Reagendar</button>`:''}</div>`;
  f.innerHTML=`<div>🚨 PENDÊNCIA: ${L.length>1?L.length+' entregas passaram do horário e não foram dadas como entregues':'1 entrega passou do horário e não foi dada como entregue'}. O cliente faltou ou trocou o dia?</div>${L.map(linha).join('')}<button type="button" data-fx-ver style="align-self:flex-start;border:1px solid #fff;background:transparent;color:#fff;border-radius:8px;padding:6px 12px;font-weight:800;cursor:pointer">📋 Ver agendados</button>`;
 }
 setInterval(()=>{if(signedIn&&!document.hidden){contagemEm=0;atualizarContagem();}},5*60000);
 function abrirAcessorios(){
  let ov=document.getElementById('azzAcessOv');if(ov)ov.remove();
  ov=document.createElement('div');ov.id='azzAcessOv';
  ov.style.cssText='position:fixed;inset:0;background:rgba(10,20,35,.55);z-index:9000;overflow:auto;padding:16px;display:flex;justify-content:center;align-items:flex-start';
  ov.innerHTML='<div style="background:#f4f6fa;border-radius:16px;max-width:560px;width:100%;padding:12px 12px 20px;box-shadow:0 12px 40px rgba(0,0,0,.3)"><div style="display:flex;justify-content:flex-end"><button type="button" data-fecha style="border:0;background:#e2e8f0;color:#16324f;border-radius:10px;padding:8px 14px;font-weight:800;cursor:pointer">✕ Fechar</button></div><section id="acessApp" class="levyApp"></section></div>';
  ov.addEventListener('click',ev=>{if(ev.target===ov||ev.target.closest('[data-fecha]')){ov.remove();contagemEm=0;atualizarContagem();}});
  document.body.appendChild(ov);
 }
 /* Topo: à esquerda Vendas e Pedir carro; à direita o bloco Entrega / Agendar / Preparação / Acessórios */
 function arrumarTopo(){
  const app=document.getElementById('app');const topo=app?.querySelector('.compactPageHeading');if(!topo||ehAlex()||papelTela()==='entregador')return;
  let barra=app.querySelector('#azzBarra');
  if(!barra){barra=document.createElement('div');barra.id='azzBarra';barra.innerHTML='<div class="azzGrp esq"></div><div class="azzGrp dir"><span class="azzGrpTit">Entrega</span></div>';topo.after(barra);
   if(!document.getElementById('azzBarraCss')){const c=document.createElement('style');c.id='azzBarraCss';c.textContent='#azzBarra{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;margin:0 0 16px}#azzBarra .azzGrp{display:flex;gap:10px;flex-wrap:wrap;align-items:center}#azzBarra .azzGrp.dir{background:#fff;border:1px solid #dfe5ee;border-radius:16px;padding:10px 12px}#azzBarra .azzGrpTit{font-size:11px;font-weight:900;letter-spacing:.08em;color:#6b7a90;text-transform:uppercase;margin-right:2px}#azzBarra .compactNew{min-height:52px!important;padding:0 18px!important;font-size:17px!important;border-radius:12px!important;position:relative}@media(max-width:760px){#azzBarra .azzGrp{width:100%}#azzBarra .compactNew{flex:1 1 45%}}';document.head.appendChild(c);}}
  const esq=barra.querySelector('.esq'),dir=barra.querySelector('.dir');
  topo.querySelectorAll('.compactNew').forEach(x=>{(x.dataset.entTopo?dir:esq).appendChild(x);});
  ['1','agendados','agenda','prep','acess'].forEach(k=>{const x=barra.querySelector('[data-ent-topo="'+k+'"]');if(x)dir.appendChild(x);});
  const v=esq.querySelector('[data-vendas-topo]');if(v)esq.prepend(v);
 }
 const ehFds=d=>{if(!d)return false;const [a,m,dd]=String(d).split('-').map(Number);const w=new Date(a,m-1,dd).getDay();return w===0||w===6;};
 function motivoFds(dia){if(!ehFds(dia))return '';const m=(prompt('Entrega no FIM DE SEMANA (a loja não entrega normalmente).\nEscreva o motivo para liberar:')||'').trim();if(m.length<3){aviso('Encaixe no fim de semana precisa de motivo.','erro');return null;}return m;}
 function situacaoEnt(e){
  if(e.etapa==='pronto')return 'pronto';
  const h=hojeISO();const accAtr=(e.acessorios||[]).length&&!e.acess_ok_em&&window.azzAcessAtrasado&&azzAcessAtrasado(e.dia);
  if((e.pronto_ate&&e.pronto_ate<=h)||accAtr||e.etapa==='pendencia')return 'atrasado';
  return 'aguardando';
 }
 function chipsEntrega(){
  const n={pronto:0,aguardando:0,atrasado:0};resumo.forEach(e=>n[situacaoEnt(e)]++);
  const box=document.querySelector('.estResumo');if(!box)return;
  const def=[['pronto','Prontos p/ entrega','#dcfce7','#166534'],['aguardando','Aguardando preparação','#fff4d6','#8a5a00'],['atrasado','Atrasados','#fdecec','#b91c1c']];
  def.forEach(([k,txt,bg,cor])=>{let c=box.querySelector('[data-chip-ent="'+k+'"]');
   if(!c){c=document.createElement('span');c.className='estChip';c.dataset.chipEnt=k;c.setAttribute('role','button');c.tabIndex=0;c.title='Ver quais carros';c.style.cssText='cursor:pointer;background:'+bg+';color:'+cor+';font-weight:700';
    const abrirF=ev=>{ev.stopPropagation();ev.preventDefault();abrir();tela={nome:'lista',filtro:k};desenhar();};c.addEventListener('click',abrirF);c.addEventListener('keydown',ev=>{if(ev.key==='Enter')abrirF(ev);});box.appendChild(c);}
   c.innerHTML='<b style="color:'+cor+'">'+n[k]+'</b> '+txt;c.hidden=(k==='atrasado'&&!n[k]);});
 }
 function alertasTopo(){
  const h=hojeISO(),am=new Date(Date.now()-3*3600e3+864e5).toISOString().slice(0,10);
  const atrasoAcc=e=>(e.acessorios||[]).length&&!e.acess_ok_em&&window.azzAcessAtrasado&&azzAcessAtrasado(e.dia);
  const prep=resumo.filter(e=>e.etapa!=='pronto'&&((e.pronto_ate&&e.pronto_ate<=h)||e.limpeza_rever||atrasoAcc(e)||e.etapa==='pendencia')).length;
  const ag=resumo.filter(e=>e.etapa!=='pronto'&&(e.dia===h||e.dia===am)).length;
  // 11/12 (gerente): o número aparece SEMPRE que há pendência (âmbar = no prazo); vermelho piscando = atrasado.
  const marca=(sel,n,tit,atraso)=>{const x=document.querySelector('[data-ent-topo="'+sel+'"]');if(!x)return;x.querySelector('.azzBadge')?.remove();const late=atraso==null?n:atraso;x.classList.toggle('alerta',late>0);x.title=n?tit:'';if(n){const s=document.createElement('span');s.className='azzBadge'+(late>0?'':' noPrazo');s.textContent=n;x.appendChild(s);}};
  const prepPend=resumo.filter(e=>e.etapa!=='pronto'&&(!e.prep_ok_em||e.limpeza_rever||e.etapa==='pendencia')).length;
  marca('prep',Math.max(prepPend,prep),prepPend+' carro(s) aguardando preparação'+(prep?' · '+prep+' atrasado(s)/pendência':''),prep);
  chipsEntrega();
  faixaAtrasadas();autorizacoesGerente();
  marca('agenda',ag,ag+' entrega(s) hoje/amanhã ainda não liberada(s)');
  const ac=resumo.filter(e=>atrasoAcc(e)).length,acPend=resumo.filter(e=>(e.acessorios||[]).length&&!e.acess_ok_em).length;
  marca('acess',acPend,acPend+' carro(s) com acessório para instalar'+(ac?' · '+ac+' atrasado(s)':''),ac);
  if(!document.getElementById('azzBadgeCss')){const c=document.createElement('style');c.id='azzBadgeCss';c.textContent='.azzBadge.noPrazo{background:#f59e0b!important}';document.head.appendChild(c);}
 }
 const sairAntes=window.logout;
 window.logout=async function(){fechar();lista=[];return sairAntes.apply(this,arguments);};

 const CSS_HOME=`
 #entHome{margin:14px 0 18px}
 .entHAlerta{display:block;width:100%;text-align:left;border:0;border-radius:12px;background:#fde4e4;color:#8e1d1d;font-weight:800;font-size:14px;padding:12px 14px;margin:0 0 12px;cursor:pointer}
 .entHGrid{display:grid;grid-template-columns:1fr 1fr;gap:14px}@media(max-width:760px){.entHGrid{grid-template-columns:1fr}}
 .entHBloco{background:#fff;border:1px solid #e2e7f0;border-radius:14px;padding:12px}
 .entHTit{font-weight:900;font-size:15px;color:#17263d;margin:0 0 8px;display:flex;align-items:center;gap:8px}.entHTit span{background:#2e5be8;color:#fff;border-radius:20px;padding:1px 9px;font-size:13px}.entHTit.verde span{background:#0f9d6b}
 .entHLinha{display:grid;grid-template-columns:96px 1fr auto;gap:8px;align-items:center;width:100%;text-align:left;background:#fff;border:0;border-top:1px solid #eef2f9;border-left:4px solid transparent;padding:9px 8px;font-size:14px;color:#17263d;cursor:pointer}
 .entHLinha small{display:block;color:#69778e;font-size:12px}.entHLinha.vermelho{border-left-color:#d93636}.entHLinha.amarelo{border-left-color:#e8a21a}.entHLinha.ok{border-left-color:#16a06a}
 .entHLinha .entChip{font-size:11px;font-weight:700;border-radius:20px;padding:3px 8px;background:#fff1d6;color:#8a5a00;white-space:nowrap}.entHLinha .entChip.pronto{background:#dff5ea;color:#0d6b45}.entHLinha .entChip.pendencia{background:#fde4e4;color:#a42020}
 .entHMais{border:0;background:none;color:#2e5be8;font-weight:800;padding:8px 0 0;cursor:pointer}
 `;
 const CSS=`
 #entBox{position:fixed;right:0;bottom:0;left:0;z-index:6;background:#f4f6fa;display:flex;flex-direction:column}
 #entBox[hidden]{display:none}
 .entTopo{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#fff;border-bottom:1px solid #e2e7f0}
 .entTopo b{flex:1;text-align:center;font-size:17px;color:#17263d}
 .entVoltar,.entIcone{border:0;background:#eef2f9;color:#17263d;font-weight:700;border-radius:10px;padding:10px 12px;font-size:15px;min-width:44px}
 .entCorpo{flex:1;overflow:auto;padding:12px 12px 40px;max-width:720px;width:100%;margin:0 auto;box-sizing:border-box}
 #entBox.gLargo .entCorpo{max-width:none;padding:12px 16px 40px}
 .gTopo{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:space-between;margin:0 0 12px}
 .gBts{display:flex;flex-wrap:wrap;gap:8px}.gBt{border:1px solid #c9d3e3!important;background:#fff!important;color:#17263d!important;border-radius:10px;padding:9px 13px;font-weight:800;font-size:13.5px;cursor:pointer}.gBt.azul{background:#2e5be8!important;border-color:#2e5be8!important;color:#fff!important}
 .gAlertas{display:flex;flex-wrap:wrap;gap:6px}.gAlerta{border-radius:999px;padding:5px 11px;font-size:12.5px;font-weight:700;margin:0!important}.gAlerta.vermelho{background:#fde2e2;color:#991b1b}.gAlerta.amarelo{background:#fef3c7;color:#92400e}.gAlerta.verde{background:#dcfce7;color:#166534}
 .gTabs{display:none}
 @media(max-width:700px){
  .gTabs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:0 0 10px;position:sticky;top:0;z-index:2;background:#f3f6fb;padding:4px 0}
  .gTabs button{border:2px solid #d6dfeb!important;background:#fff!important;color:#16243a!important;border-radius:12px;padding:10px 4px;font-weight:800;font-size:13.5px;cursor:pointer}
  .gTabs button b{display:inline-block;min-width:20px;border-radius:999px;color:#fff;padding:0 6px;margin-left:2px}
  .gTabs .prep b{background:#ea580c}.gTabs .ag b{background:#2563eb}.gTabs .ok b{background:#16a34a}
  .gTabs .prep.on{border-color:#ea580c!important;background:#fff7ed!important}.gTabs .ag.on{border-color:#2563eb!important;background:#eef4ff!important}.gTabs .ok.on{border-color:#16a34a!important;background:#f0fdf4!important}
  .gCols .gCol:not(.ativo){display:none}
  .gCol h2,.gCol>p{display:none!important}
  .gCard{padding:12px 13px}.gNome{font-size:15px}.gSub{font-size:13px}
  .gBts{display:grid;grid-template-columns:1fr 1fr 1fr;width:100%}.gBt{padding:10px 6px;font-size:12.5px}
  .gFundo{padding:0!important;position:fixed!important;z-index:50!important}
  .gFicha{width:100%!important;height:100%!important;max-height:none!important;border-radius:0!important}
  .fDados{grid-template-columns:1fr!important}
  .fPassos{font-size:10.5px}
  .fSec .entGrande{font-size:17px;padding:15px}
  .entCheck{min-height:46px}
 }
 .gCols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;align-items:start}
 @media(max-width:900px){.gCols{grid-template-columns:1fr}}
 .gCol{border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:8px;border:1px solid}
 .gCol h2{margin:0;font-size:15px;display:flex;justify-content:space-between;align-items:center}.gCol h2 span{color:#fff;border-radius:999px;padding:1px 10px;font-size:12px}
 .gCol>p{margin:0;font-size:12px}.gVazio{color:#64748b;font-size:13px;margin:4px 0!important}
 .gCol.prep{background:#fff7ed;border-color:#fed7aa}.gCol.prep h2,.gCol.prep>p{color:#9a3412}.gCol.prep h2 span{background:#ea580c}
 .gCol.ag{background:#eef4ff;border-color:#c7d7fe}.gCol.ag h2,.gCol.ag>p{color:#1e40af}.gCol.ag h2 span{background:#2563eb}
 .gCol.ok{background:#f0fdf4;border-color:#bbf7d0}.gCol.ok h2,.gCol.ok>p{color:#166534}.gCol.ok h2 span{background:#16a34a}
 .gCard{display:flex;flex-direction:column;gap:2px;width:100%;text-align:left;background:#fff!important;color:#16243a!important;border:1px solid #e5e7eb!important;border-left:5px solid #94a3b8!important;border-radius:12px;padding:9px 11px;cursor:pointer;font:inherit}
 .gCard:hover{box-shadow:0 2px 10px rgba(15,30,54,.12)}.gCard.sel{outline:3px solid #2e5be8;outline-offset:1px}
 .gCard.hoje{border-left-color:#dc2626!important}.gCard.amanha{border-left-color:#ea580c!important}.gCard.pronto{border-left-color:#16a34a!important}
 .gQuando{display:flex;justify-content:space-between;font-size:12px;font-weight:800;color:#1e40af}.gCard.hoje .gQuando{color:#dc2626}.gCard.amanha .gQuando{color:#c2410c}.gCard.pronto .gQuando{color:#166534}
 .gNome{font-weight:800;font-size:13.5px}.gSub{font-size:12px;color:#5b6b82}.gSub b.sim{color:#166534}.gSemOS{color:#b91c1c}.gPend{font-size:12px;font-weight:700;color:#b91c1c}
 .gChips{display:flex;gap:4px;margin-top:4px;flex-wrap:wrap}.gChip{background:#fef3c7;color:#92400e;border-radius:6px;padding:2px 7px;font-size:11px;font-weight:700}.gChip.ok{background:#dcfce7;color:#166534}
 .gFundo{position:absolute;inset:0;background:rgba(15,30,54,.45);display:flex;align-items:center;justify-content:center;padding:16px;z-index:5;box-sizing:border-box}
 .gFicha{position:relative;width:min(720px,100%);max-height:100%;background:#fff;border-radius:16px;box-shadow:0 20px 50px rgba(15,30,54,.35);display:flex;flex-direction:column;overflow:hidden}
 .gFicha .fTopo{position:static;background:#16243a;color:#fff;padding:12px 16px;display:block}
 .gFicha .fTopo>*+*{margin-top:10px}
 .fCab{position:static;display:flex;justify-content:space-between;gap:10px;align-items:flex-start}.fCab small{display:block;color:#fca5a5;font-weight:800;font-size:12px}.fCab b{display:block;font-size:18px}.fCab>div{min-width:0}.fCab span{display:block;font-size:12.5px;color:#cbd5e1}
 .fX{border:0!important;background:#22314d!important;color:#fff!important;border-radius:10px;width:42px;height:42px;font-size:18px;cursor:pointer;flex:none}
 .fPassos{position:static;width:100%;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;font-size:11px;font-weight:800;text-align:center}.fPassos span{background:#475569;border-radius:6px;padding:5px 2px}.fPassos .ok{background:#16a34a}.fPassos .and{background:#d97706}
 .fCorpo{flex:1;overflow:auto;padding:12px 14px 30px;display:flex;flex-direction:column;gap:10px}
 .fSec{border:1px solid #e5e7eb;border-radius:12px;padding:10px 12px}.fSec.abre{border:2px solid #fcd34d;background:#fffdf5}.fSec.alerta{border:2px solid #fca5a5}.fSec.feito{background:#f6fdf8;border-color:#bbf7d0}
 .fSec h3{margin:0 0 8px;font-size:14.5px;display:flex;justify-content:space-between;gap:8px;color:#16243a}.fSec h3 small{font-size:12px;color:#92400e;font-weight:700}.fSec.feito h3 small{color:#166534}.fSec.alerta h3 small{color:#b91c1c}
 .fDados{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px 12px;font-size:13px}
 .fAcc{display:flex;gap:6px;align-items:center}.fAcc .entCheck{flex:1;margin:3px 0}.fAcc small{font-size:11.5px;color:#64748b}
 .fPasso{margin:12px 0 6px;font-weight:700;color:#16243a}.fPasso.ok{color:#166534}.fPasso.ok b:after{content:' ✓'}.fPasso small{font-weight:400;color:#64748b}
 .fMsg{background:#f1f5f9;border-radius:10px;padding:10px 12px;font-size:13px;color:#334155;margin:0 0 8px;white-space:pre-wrap}
 .fLink{display:block;margin:10px auto 0;border:0!important;background:none!important;color:#64748b!important;text-decoration:underline;font-size:13px;cursor:pointer}
 .fSec .entAcoes{margin-top:10px}.fSec .entGrande{font-size:16px;padding:13px;margin:10px 0 4px}
 .entTit{font-size:20px;margin:6px 0 10px;color:#17263d}.entTit span{background:#2e5be8;color:#fff;border-radius:20px;padding:2px 10px;font-size:15px;vertical-align:middle}
 .entSub{font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:#69778e;margin:18px 2px 8px}
 .entCard{display:block;width:100%;text-align:left;background:#fff;border:1px solid #e2e7f0;border-left:6px solid #c9d3e3;border-radius:14px;padding:12px 14px;margin:0 0 10px;font-size:15px;color:#17263d;cursor:pointer}
 .entCard.vermelho{border-left-color:#d93636}.entCard.amarelo{border-left-color:#e8a21a}.entCard.ok{border-left-color:#16a06a}
 .entLinha1{display:flex;justify-content:space-between;gap:8px;align-items:center;font-size:16px}
 .entLinha2{color:#46546b;font-size:14px;margin-top:3px}
 .entLinha3{display:flex;justify-content:space-between;gap:8px;margin-top:8px;font-size:14px;flex-wrap:wrap}
 .entPrazo.vermelho{color:#c12a2a}.entPrazo.amarelo{color:#a86a00}
 .entChip{font-size:12px;font-weight:700;border-radius:20px;padding:3px 9px;background:#eef2f9;color:#2b3c58;white-space:nowrap}
 .entTroca{display:inline-block;font-size:12px;font-weight:700;border-radius:8px;padding:2px 8px;background:#fff7ed;color:#9a3412;border:1px solid #fdba74}.entTroca b{font-size:13px;letter-spacing:.04em}.entTroca.sem{background:#f1f5f9;color:#64748b;border-color:#cbd5e1}
 .entMini{min-height:28px;padding:0 8px;border-radius:8px;border:1px solid #94a3b8!important;background:#fff!important;color:#0b1b2e!important;font-weight:800;width:auto!important;cursor:pointer}
 .agTroca{color:#9a3412!important;font-weight:700}.agTroca b{letter-spacing:.04em}
 .entChip.pronto{background:#dff5ea;color:#0d6b45}.entChip.pendencia{background:#fde4e4;color:#a42020}.entChip.agendada{background:#fff1d6;color:#8a5a00}
 .entPend{margin-top:8px;background:#fde4e4;color:#8e1d1d;border-radius:10px;padding:8px 10px;font-size:14px}
 .entAlerta{border-radius:12px;padding:11px 14px;margin:0 0 8px;font-weight:700;font-size:14px}
 .entAlerta.vermelho{background:#fde4e4;color:#8e1d1d}.entAlerta.amarelo{background:#fff1d6;color:#7a5200}.entAlerta.verde{background:#dff5ea;color:#0d6b45}
 .entGrande{display:block;width:100%;border:0;border-radius:14px;padding:17px;font-size:18px;font-weight:800;margin:14px 0 6px;color:#fff;cursor:pointer}
 .entGrande.azul{background:#2e5be8}.entGrande.verde{background:#0f9d6b}.entGrande.vermelho{background:#d93636}
 .entGrande.contorno{background:#fff;color:#c12a2a;border:2px solid #f0b7b7;font-size:16px;padding:13px}
 .entGrande:disabled{background:#c5cdd9!important;color:#fff!important;border-color:transparent!important}
 .entInfo{background:#fff;border:1px solid #e2e7f0;border-radius:14px;padding:12px 14px;font-size:15px;line-height:1.55;color:#17263d}
 .entDestaque{margin-top:8px;background:#eef3ff;border-radius:10px;padding:8px 10px}
 .entCheck{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:#fff;border:1px solid #e2e7f0;border-radius:14px;padding:15px 14px;margin:0 0 8px;font-size:16px;color:#17263d;cursor:pointer}
 .entCheck .box{flex:0 0 30px;height:30px;border-radius:8px;border:2px solid #b9c4d6;display:grid;place-items:center;font-weight:900;color:#fff;font-size:18px}
 .entCheck.on{border-color:#9fdcc0;background:#f1fbf6}.entCheck.on .box{background:#0f9d6b;border-color:#0f9d6b}
 .entFotos{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:4px 0}
 .entFoto{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:130px;background:#fff;border:2px dashed #b9c4d6;border-radius:14px;padding:10px;text-align:center;font-size:14px;font-weight:700;color:#2b3c58;cursor:pointer;overflow:hidden}
 .entFoto .cam{font-size:34px}.entFoto img{width:100%;height:90px;object-fit:cover;border-radius:8px;background:#eef2f9}
 .entFoto.on{border-style:solid;border-color:#9fdcc0;background:#f1fbf6;color:#0d6b45}.entFoto.enviando{opacity:.6}
 .entAcc{display:flex;align-items:center;gap:8px;background:#fff;border:1px solid #e2e7f0;border-radius:14px;padding:10px 12px;margin:0 0 8px;font-size:15px}
 .entAcc>div{flex:1}.entAcc.on{background:#f1fbf6;border-color:#9fdcc0}
 .entSemOS{color:#c12a2a;font-weight:700}
 .entMini{border:1px solid #c9d3e3;background:#fff;border-radius:10px;padding:10px 12px;font-weight:700;font-size:14px;color:#17263d;cursor:pointer}
 .entMini.on{background:#0f9d6b;border-color:#0f9d6b;color:#fff}.entMini:disabled{opacity:.45}.entMini.largo{width:100%;margin-bottom:4px}
 .entAcoes{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:18px}
 .entAcoes button{border:1px solid #c9d3e3;background:#fff;border-radius:12px;padding:13px 6px;font-weight:700;font-size:15px;color:#17263d}
 .entAcoes .perigo{color:#c12a2a;border-color:#f0b7b7}
 .entAvisoChegar{margin-top:6px;background:#fff4d6;color:#8a5a00;border:1px solid #f3d58a;border-radius:10px;padding:7px 10px;font-size:13px;font-weight:700;text-align:left}
 .entMuted{color:#69778e;font-size:14px}.entMuted.centro{text-align:center}.entVazio{text-align:center;color:#69778e;padding:30px 0;font-size:16px}
 .entPassos{display:flex;gap:6px;margin-bottom:12px}.entPassos span{flex:1;text-align:center;font-size:12px;font-weight:700;color:#8b97ab;border-bottom:3px solid #dbe2ee;padding-bottom:6px}
 .entPassos span.on{color:#2e5be8;border-color:#2e5be8}.entPassos span.feito{color:#0f9d6b;border-color:#0f9d6b}
 .entBusca{width:100%;box-sizing:border-box;border:1px solid #c9d3e3;border-radius:12px;padding:14px;font-size:16px;margin:0 0 10px;background:#fff}
 .entTroca{display:flex;gap:8px;align-items:center;font-size:14px;color:#46546b;margin:0 0 10px}.entTroca input{width:22px!important;height:22px;min-height:0;flex:0 0 22px;margin:0}
 .entDias{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;margin-bottom:12px}
 .entDias button{border:1px solid #c9d3e3;background:#fff;border-radius:12px;padding:10px 4px;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:15px;color:#17263d;cursor:pointer}
 .entDias button small{font-size:12px;color:#0f9d6b;font-weight:700}.entDias button.curto small{color:#a86a00}
 .entDias button.on{background:#2e5be8;border-color:#2e5be8;color:#fff}.entDias button.on small{color:#fff}
 .entDias button.off{opacity:.45}.entDias button.off small{color:#69778e}
 .entHoras{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px}
 .entHoras button,.entDuplo button,.entChips button{border:1px solid #c9d3e3;background:#fff;border-radius:12px;padding:14px 8px;font-size:17px;font-weight:800;color:#17263d;cursor:pointer}
 .entHoras button.on,.entDuplo button.on,.entChips button.on{background:#2e5be8;border-color:#2e5be8;color:#fff}
 .entDuplo{display:grid;grid-template-columns:1fr 1fr;gap:8px}
 .entChips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px}.entChips button{font-size:15px;padding:11px 14px}
 .entConfig{margin-top:24px;font-size:13px;color:#69778e;display:flex;gap:8px;align-items:center}.entConfig button{border:1px solid #c9d3e3;background:#fff!important;color:#17263d!important;border-radius:8px;padding:8px 12px;font-weight:700;font-size:13px}
 .entGrande.zap{background:#1fa855}.entSubEntrega{color:#0d6b45;font-size:15px;margin-top:26px}
 .entCheckDuplo{background:#fff;border:1px solid #e2e7f0;border-radius:14px;padding:12px;margin:0 0 8px;font-size:15px}.entCheckDuplo>span{display:block;margin-bottom:8px}
 .entDiaEnc{background:#fff8dc!important;border-color:#e2aa34!important;color:#7a5200!important}
 .entEncaixe{display:block;width:100%;margin:0 0 10px;padding:10px 12px;border-radius:12px;border:2px dashed #e2aa34;background:#fffdf3;color:#7a5200;font-weight:700;font-size:15px;cursor:pointer}.entEncaixe.on{background:#e2aa34;color:#fff;border-style:solid}
 .entInfo48{background:#eef3ff;color:#1d3a8a;border-radius:12px;padding:10px 12px;font-size:14px;margin:0 0 10px}
 .entQuadro{background:#fff;border:1px solid #e2e7f0;border-radius:14px;margin:0 0 14px;overflow:hidden}
 .entQDia{display:flex;justify-content:space-between;align-items:center;background:#17263d;color:#fff;font-weight:800;padding:10px 12px;font-size:15px;text-transform:capitalize}
 .entQDia small{font-weight:600;color:#c8d3e6;text-transform:none}
 .entQCab,.entQLinha{display:grid;grid-template-columns:52px 1fr 46px 1fr;gap:8px;align-items:start;padding:8px 10px}
 .entQCab{font-size:11px;font-weight:800;color:#69778e;text-transform:uppercase;letter-spacing:.04em;border-bottom:1px solid #e2e7f0}
 .entQLinha{width:100%;text-align:left;background:#fff;border:0;border-bottom:1px solid #eef2f9;border-left:5px solid transparent;font-size:14px;color:#17263d;cursor:pointer}
 .entQLinha:last-child{border-bottom:0}.entQLinha.vermelho{border-left-color:#d93636}.entQLinha.amarelo{border-left-color:#e8a21a}.entQLinha.ok{border-left-color:#16a06a}
 .entQLinha .h{font-weight:900;font-size:16px}.entQLinha small{color:#69778e}.entQLinha .entChip{display:inline-block;margin-top:4px}
 .entQLinha .sim{font-weight:900;color:#0d6b45}.entQLinha .nao{font-weight:800;color:#8b97ab}.entQLinha .acc{font-size:13px;line-height:1.35}
 .entGaleria{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
 .entGaleria button{border:1px solid #e2e7f0;background:#fff;border-radius:12px;padding:6px;display:flex;flex-direction:column;gap:4px;font-weight:700;font-size:13px;color:#2b3c58;cursor:zoom-in}
 .entGaleria img{width:100%;height:120px;object-fit:cover;border-radius:8px;background:#eef2f9}
 #entZoom{position:fixed;inset:0;z-index:60;background:rgba(10,18,32,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px}
 #entZoom img{max-width:100%;max-height:82vh;border-radius:10px}.entZoomBot{display:flex;gap:10px}#entZoom button{border:0;background:#fff;border-radius:10px;padding:12px 20px;font-weight:800;font-size:16px}
 .entMini.x{padding:10px;color:#c12a2a;border-color:#f0b7b7}
 .entGrande.contornoV{background:#fff;color:#0d6b45;border:2px solid #9fdcc0;font-size:16px;padding:13px}
 .entFalta{color:#a42020!important;font-weight:700}
 .entZap{display:flex;flex-direction:column;align-items:center;gap:3px;width:100%;margin:10px 0 0;padding:14px;border-radius:14px;border:2px solid #c9d3e3;background:#fff;color:#17263d;font-size:17px;font-weight:800;cursor:pointer;position:relative}
 .entZap small{font-size:12px;font-weight:600;color:#69778e}.entZap .n{position:absolute;left:12px;top:12px;width:24px;height:24px;border-radius:50%;background:#eef2f9;font-size:13px;display:grid;place-items:center}
 .entZap.enviado{background:#1fa855;border-color:#1fa855;color:#fff}.entZap.enviado small{color:#e6fff0}.entZap.enviado .n{background:rgba(255,255,255,.25)}
 .entZap:disabled{opacity:.5}
 #entToast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:50;background:#17263d;color:#fff;padding:13px 18px;border-radius:12px;font-weight:700;font-size:15px;max-width:92vw;box-shadow:0 8px 24px rgba(0,0,0,.25)}
 #entToast.erro{background:#b42323}#entToast[hidden]{display:none}
 `;
 setInterval(()=>{if(aberto&&!document.hidden&&tela.nome==='lista')carregar();},60000);
 document.addEventListener('visibilitychange',()=>{if(aberto&&!document.hidden&&tela.nome==='lista')carregar();});
})();
