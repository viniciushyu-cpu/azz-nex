/* AZZ NEX · Tela simples do Levy (entrega técnica) */
(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const BUCKET='azz-nex-entregas';
 const ehLevy=()=>document.getElementById('role')?.value==='entregador';
 function sessao(){try{return JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');}catch{return null;}}
 async function tok(){let s=sessao();if(s?.expires_at&&Date.now()>s.expires_at-60000&&typeof operacional!=='undefined'){try{await operacional.capacidades({force:true});}catch{}s=sessao()||s;}if(!s?.access_token)throw Error('Entre de novo no AZZ NEX.');return s.access_token;}
 async function req(caminho,{method='GET',body=null,raw=false,headers={}}={}){
  const r=await fetch(AZZ_CONFIG.url+caminho,{method,headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+await tok(),...(raw?{}:{'Content-Type':'application/json'}),...headers},body:raw?body:(body?JSON.stringify(body):null)});
  const t=await r.text();let j=null;try{j=t?JSON.parse(t):null;}catch{}
  if(!r.ok)throw Error(j?.message||j?.error||'Não deu certo. Confira a internet e tente de novo.');return j;
 }
 const rpc=(n,a)=>req('/rest/v1/rpc/'+n,{method:'POST',body:a||{}});
 const hoje=()=>new Date(Date.now()-3*3600e3).toISOString().slice(0,10);
 const soma=(iso,n)=>{const [a,m,d]=iso.split('-').map(Number);return new Date(Date.UTC(a,m-1,d+n)).toISOString().slice(0,10);};
 const DS=['dom','seg','ter','qua','qui','sex','sáb'];
 const dataBR=iso=>{if(!iso)return'';const [a,m,d]=iso.split('-').map(Number);const w=new Date(Date.UTC(a,m-1,d)).getUTCDay();return (iso===hoje()?'Hoje':iso===soma(hoje(),1)?'Amanhã':DS[w])+' '+String(d).padStart(2,'0')+'/'+String(m).padStart(2,'0');};
 const fim7=c=>String(c||'').slice(-7).toUpperCase();
 const primeiro=n=>{const p=String(n||'').trim().split(/\s+/)[0]||'';return p?p.charAt(0)+p.slice(1).toLowerCase():'';};
 const ACESS=['Tapete','Insulfilm','Protetor de cárter','Calha','Multimídia'];
 const HORAS=Array.from({length:20},(_,i)=>String(8+Math.floor(i/2)).padStart(2,'0')+':'+(i%2?'30':'00'));

 let D={agenda:[],sem_agenda:[]},cfg={},tela={nome:'lista'},carregando=false,aviso='';
 async function carregar(){
  carregando=true;desenhar();
  try{const [d,c]=await Promise.all([rpc('azz_ent_levy_dados'),rpc('azz_ent_config_ler').catch(()=>({}))]);D=d||{agenda:[],sem_agenda:[]};cfg=c||{};}
  catch(e){aviso=e.message;}
  carregando=false;desenhar();
 }
 const achar=id=>D.agenda.find(e=>e.id===id);
 function msgPadrao(e){
  let m=cfg.msg||'Olá {cliente}! Parabéns pelo seu novo Renault {modelo}! 🎉 Muito obrigado por escolher a Renault Azzurra Caxias. Sua opinião é muito importante para nós: {link}';
  m=m.replace('{cliente}',primeiro(e.recebedor||e.cliente)).replace('{modelo}',String(e.modelo||'').toLowerCase().replace(/\b\w/g,c=>c.toUpperCase()));
  m=cfg.google_link?m.replace('{link}','avalie nosso atendimento no Google 👉 '+cfg.google_link):m.replace(/\s*Sua opinião[^{]*\{link\}/,'').replace('{link}','');
  return m.trim();
 }
 async function urlFoto(p){const j=await req('/storage/v1/object/sign/'+BUCKET+'/'+p,{method:'POST',body:{expiresIn:3600}});return AZZ_CONFIG.url+'/storage/v1'+j.signedURL;}
 async function reduzir(f){const img=await new Promise((ok,er)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=er;i.src=URL.createObjectURL(f);});const k=Math.min(1,1600/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return await new Promise(ok=>c.toBlob(ok,'image/jpeg',0.82));}

 /* ---------- telas ---------- */
 function cartao(e,acoes=true){
  return `<div class="lvCard ${e.etapa==='pronto'?'pronto':''}">
   <div class="lvTopo"><b>${dataBR(e.dia)} · ${esc(e.hora)}</b>${e.encaixe?'<span class="lvTag enc">⚡ encaixe</span>':''}${e.etapa==='pronto'?'<span class="lvTag ok">pronto</span>':''}</div>
   <div class="lvCli">${esc(e.cliente||'—')}</div>
   <div class="lvLinha">Vendedor: <b>${esc(e.vendedor||'—')}</b> · Pedido: <b>${esc(e.pedido||'—')}</b></div>
   <div class="lvLinha">Chassi: <b>${esc(fim7(e.chassi))}</b> · ${esc(e.modelo||'')} ${esc(e.cor||'')}</div>
   <div class="lvLinha">Carro na loja: ${e.na_loja?'<b class="sim">SIM</b>':'<b class="nao">NÃO</b>'}</div>
   ${linhaAcess(e)}
   ${window.azzEtapasHtml?azzEtapasHtml(e):''}
   ${acoes?`<div class="lvBotoes"><button data-a="prepCarro" data-id="${e.id}">🧽 Preparação</button><button data-a="acess" data-id="${e.id}">🧩 Acessórios</button><button data-a="mover" data-id="${e.id}">🕐 Mudar dia/hora</button><button class="azul" data-a="entregar" data-id="${e.id}">Entregar →</button></div>`:''}
  </div>`;
 }
 function linhaAcess(e){
  const a=(e.acessorios||[]).map(x=>x.nome);
  if(a.length)return `<div class="lvLinha">Acessórios: <b>${esc(a.join(', '))}</b></div>`;
  return e.acess_pedido?'<div class="lvLinha lvAlerta">⚠ O pedido tem acessório — toque em 🧩 Acessórios e marque quais</div>':'<div class="lvLinha">Acessórios: sem acessório</div>';
 }
 function chipsAcess(sel){
  return `<div class="lvChips">${ACESS.map(n=>`<button data-a="toggleAcc" data-n="${esc(n)}" class="${sel.includes(n)?'on':''}">${sel.includes(n)?'✓ ':''}${esc(n)}</button>`).join('')}</div>
   <div class="lvLinhaIn"><input class="lvInput" data-campo="outroAcc" placeholder="Outro acessório (ex.: vendido pela Cíntia)" value="${esc(tela.outro||'')}"><button data-a="addOutro">+ Incluir</button></div>
   ${sel.filter(n=>!ACESS.includes(n)).map(n=>`<span class="lvTagAcc">${esc(n)} <button data-a="toggleAcc" data-n="${esc(n)}">✕</button></span>`).join('')}`;
 }
 function telaAcess(){
  const e=achar(tela.id);if(!e)return '';
  const sel=(e.acessorios||[]).map(x=>x.nome);
  return `<div class="lvHead"><button data-a="voltar">‹ Voltar</button><h1>🧩 Acessórios</h1><span></span></div>${cartao(e,false)}
   <p class="lvMuted">Toque para marcar ou desmarcar. Salva na hora e já aparece para o Alex.</p>${chipsAcess(sel)}
   <button class="lvEntregue azulBt" data-a="voltar">Pronto</button>`;
 }
 function telaLista(){
  const n=D.agenda.length, hojeN=D.agenda.filter(e=>e.dia===hoje()).length;
  return `<div class="lvHead"><div><small>ENTREGA TÉCNICA</small><h1>Olá, Levy</h1></div><button data-a="recarregar" title="Atualizar">↻</button></div>
   <div class="lvMenu"><button class="verde" data-a="buscar">🎉<b>Fazer entrega</b><small>Digite o chassi e entregue o carro</small></button>
   <button class="azul" data-a="prep">🧽<b>Preparação</b><small>Acompanhar e ajudar o Alex (limpeza, CLIP, bateria, fotos)</small></button>
   <button class="azul" data-a="receber">📥<b>Receber carro</b><small>0 km do galpão ou usado (e cadastrar o que não está no sistema)</small></button>
   <button class="azul" data-a="saida">🚚<b>Saída · galpão ou loja</b><small>Dar baixa de 0 km ou usado (Galpão, Campo Grande, Barra)</small></button>
   <button class="azul" data-a="agenda">📅<b>Agendamentos</b><small>${carregando&&!n?'Carregando…':n?n+' carro'+(n>1?'s':'')+' agendado'+(n>1?'s':'')+(hojeN?' · '+hojeN+' hoje':''):'Nenhum carro agendado'}</small></button></div>`;
 }
 function telaReceber(){
  return `<div class="lvHead"><button data-a="voltar">‹ Voltar</button><h1>📥 Receber</h1><span></span></div><div class="card rrCard" id="rrBox"></div>`;
 }
 function telaSaida(){
  return `<div class="lvHead"><button data-a="voltar">‹ Voltar</button><h1>🚚 Saída</h1><span></span></div><div class="card rrCard srCard"><div id="srBox"></div></div>`;
 }
 function telaAgenda(){
  return `<div class="lvHead"><button data-a="voltar">‹ Voltar</button><h1>📅 Agendamentos</h1><button data-a="recarregar" title="Atualizar">↻</button></div>
   <button class="lvEncaixeBt" data-a="encaixe">⚡ Encaixe · agendar um carro</button>
   <button class="lvEncaixeBt" data-a="bloquear" style="background:#fff!important;color:#b91c1c!important;border:2px solid #b91c1c">🔒 Bloquear horários</button>
   <h2 class="lvTit">Carros agendados <span>${D.agenda.length}</span></h2>
   ${carregando&&!D.agenda.length?'<p class="lvMuted">Carregando…</p>':D.agenda.map(e=>cartao(e)).join('')||'<p class="lvMuted">Nenhum carro agendado. Use ⚡ Encaixe para marcar um.</p>'}`;
 }
 function telaBuscar(){
  const q=(tela.q||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  const sa=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  const bate=x=>sa(x.chassi).includes(q)||(q.length>=3&&sa(x.cliente).includes(sa(tela.q)));
  const ag=q.length>=3?D.agenda.filter(bate):[];
  const sem=q.length>=3?D.sem_agenda.filter(bate):[];
  return `<div class="lvHead"><button data-a="voltar">‹ Voltar</button><h1>Fazer entrega</h1><span></span></div>
   <input class="lvInput" data-campo="q" placeholder="Chassi (ou só o final) ou nome do cliente" value="${esc(tela.q||'')}" autocapitalize="characters" autocomplete="off">
   ${q.length<3?'<p class="lvMuted">Digite pelo menos 3 letras do chassi ou do nome do cliente.</p>':''}
   ${ag.map(e=>`<button class="lvEscolha" data-a="entregar" data-id="${e.id}">${cartao(e,false)}</button>`).join('')}
   ${sem.map(v=>`<div class="lvCard"><div class="lvTopo"><b>Sem agendamento</b></div><div class="lvCli">${esc(v.cliente||'—')}</div><div class="lvLinha">Vendedor: <b>${esc(v.vendedor||'—')}</b> · Pedido: <b>${esc(v.pedido||'—')}</b></div><div class="lvLinha">Chassi: <b>${esc(fim7(v.chassi))}</b> · ${esc(v.modelo||'')} ${esc(v.cor||'')}</div><div class="lvLinha">Carro na loja: ${v.na_loja?'<b class="sim">SIM</b>':'<b class="nao">NÃO</b>'}</div><div class="lvBotoes"><button class="azul" data-a="comecarAgora" data-vid="${v.veiculo_id}">Começar a entrega agora</button></div></div>`).join('')}
   ${q.length>=3&&!ag.length&&!sem.length?'<p class="lvMuted">Nenhum carro vendido com esse chassi ou nome. Confira.</p>':''}`;
 }
 function telaEntrega(){
  const e=achar(tela.id);if(!e)return `<p class="lvMuted">Entrega não encontrada.</p><button data-a="voltar">Voltar</button>`;
  if(tela.msg==null)tela.msg=msgPadrao(e);
  const telOk=String(e.telefone||'').replace(/\D/g,'').length>=10;
  return `<div class="lvHead"><button data-a="voltar">‹ Voltar</button><h1>Entrega</h1><span></span></div>
   ${cartao(e,false)}
   <div class="lvPasso ${telOk?'feito':''}"><h3>1. WhatsApp do cliente</h3>
    <div class="lvLinhaIn"><input class="lvInput" type="tel" inputmode="tel" data-campo="tel" placeholder="(21) 9 9999-9999" value="${esc(tela.tel??e.telefone??'')}"><button data-a="salvarTel">Salvar</button></div></div>
   <div class="lvPasso ${e.foto_momento?'feito':''}"><h3>2. Foto do cliente com o carro</h3>
    <p class="lvDica">📸 Depois de entregar o manual e os documentos e tirar a capa: carro à mostra, <b>cliente na lateral</b> e o <b>laço no capô</b>.</p>
    ${tela.fotoUrl?`<img class="lvFoto" src="${esc(tela.fotoUrl)}" alt="Foto da entrega">`:''}
    <div class="lvBotoes"><label class="lvFotoBt">📷 Tirar foto<input type="file" accept="image/*" capture="environment" data-campo="foto" hidden></label><label class="lvFotoBt">🖼 Escolher da galeria<input type="file" accept="image/*" data-campo="foto" hidden></label></div>
    ${e.foto_momento?'<button class="lvExcluir" data-a="excluirFoto">🗑 Excluir esta foto</button>':''}</div>
   <div class="lvPasso ${e.agradecimento_em&&e.foto_enviada_em?'feito':''}"><h3>3. Conferir a mensagem e enviar</h3>
    <textarea class="lvInput lvMsg" data-campo="msg" rows="5">${esc(tela.msg)}</textarea>
    <div class="lvBotoes"><button class="${e.agradecimento_em&&e.foto_enviada_em?'enviado':''}" data-a="zapFoto" ${e.foto_momento?'':'disabled'} style="flex:1">📤 ${e.agradecimento_em&&e.foto_enviada_em?'Enviado ✓ (enviar de novo)':(window.azzEhPC&&azzEhPC()?'Enviar foto + mensagem':'Enviar no WhatsApp')}</button></div>
    ${window.azzEhPC&&azzEhPC()?'':'<p class="lvAjuda" style="margin:6px 2px 0;font-size:13px;color:#475569">Abre a conversa do cliente (sem salvar o contato) com a mensagem pronta. Lá: 📎 → Galeria → escolha a foto → enviar.</p>'}
    <p class="lvMuted">Vai <b>uma mensagem só</b>: a foto com o texto acima (agradecimento + link da avaliação).${e.foto_momento?'':' Tire a foto primeiro.'}</p></div>
   <button class="lvEntregue" data-a="entregue" ${telOk&&e.foto_momento?'':'disabled'}>✅ Carro entregue · tirar do estoque</button>
   ${telOk&&e.foto_momento?'':'<p class="lvMuted">Para finalizar: WhatsApp e foto do cliente.</p>'}`;
 }
 function telaMover(){
  const e=achar(tela.id);if(!e)return '';
  if(!tela.dia)tela.dia=e.dia;if(!tela.hora)tela.hora=e.hora;
  return `<div class="lvHead"><button data-a="voltar">‹ Voltar</button><h1>Mudar dia e hora</h1><span></span></div>${cartao(e,false)}${escolherDiaHora()}
   <button class="lvEntregue azulBt" data-a="salvarMover" ${tela.dia&&tela.hora?'':'disabled'}>Salvar novo horário</button>`;
 }
 function escolherDiaHora(){
  return `<h3 class="lvSub">Dia</h3><div class="lvChips">${[0,1,2,3].map(n=>soma(hoje(),n)).map(d=>`<button data-a="dia" data-d="${d}" class="${tela.dia===d?'on':''}">${dataBR(d)}</button>`).join('')}</div>
   <p class="lvMuted">Outro dia: <input type="date" class="lvInput lvCurto" min="${hoje()}" value="${esc(tela.dia||'')}" data-campo="dia"></p>
   <h3 class="lvSub">Horário</h3><div class="lvChips">${HORAS.map(h=>`<button data-a="hora" data-h="${h}" class="${tela.hora===h?'on':''}">${h}</button>`).join('')}</div>
   <p class="lvMuted">Outro horário: <input type="time" class="lvInput lvCurto" step="300" value="${esc(tela.hora||'')}" data-campo="hora"></p>`;
 }
 function telaEncaixe(){
  const sa=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
  const q=sa(tela.q).replace(/[^A-Z0-9 ]/g,'').trim();
  const lista=D.sem_agenda.filter(v=>!q||sa([v.chassi,v.cliente,v.vendedor,v.modelo].join(' ')).includes(q));
  const v=D.sem_agenda.find(x=>x.veiculo_id===tela.vid);
  return `<div class="lvHead"><button data-a="voltar">‹ Voltar</button><h1>⚡ Encaixe</h1><span></span></div>
   ${v?`<div class="lvCard"><div class="lvCli">${esc(v.cliente||'—')}</div><div class="lvLinha">Chassi <b>${esc(fim7(v.chassi))}</b> · ${esc(v.modelo||'')} · ${esc(v.vendedor||'')}</div><div class="lvBotoes"><button data-a="trocarCarro">Trocar carro</button></div></div>${v.acess_pedido?'<p class="lvAlerta">⚠ O pedido tem acessório (vendido ou cortesia). Marque quais:</p>':'<h3 class="lvSub">Acessórios negociados</h3>'}${chipsAcess(tela.acc||[])}${escolherDiaHora()}
     <button class="lvEntregue azulBt" data-a="salvarEncaixe" ${tela.dia&&tela.hora?'':'disabled'}>Agendar encaixe</button>`
    :`<input class="lvInput" data-campo="q" placeholder="Buscar chassi, cliente ou vendedor" value="${esc(tela.q||'')}" autocomplete="off">
     <p class="lvMuted">Carros vendidos sem agendamento: ${D.sem_agenda.length}</p>
     ${lista.slice(0,40).map(x=>`<button class="lvEscolha" data-a="escolherCarro" data-vid="${x.veiculo_id}"><div class="lvCard"><div class="lvCli">${esc(x.cliente||'—')}</div><div class="lvLinha">Chassi <b>${esc(fim7(x.chassi))}</b> · ${esc(x.modelo||'')} ${esc(x.cor||'')}</div><div class="lvLinha">Vendedor ${esc(x.vendedor||'—')} · Pedido ${esc(x.pedido||'—')} · Na loja: ${x.na_loja?'<b class="sim">SIM</b>':'<b class="nao">NÃO</b>'}</div></div></button>`).join('')||'<p class="lvMuted">Nenhum carro encontrado.</p>'}`}`;
 }
 function prepararFoto(){try{const e=tela&&tela.id&&achar(tela.id);if(!e||!e.foto_momento||(tela.fotoBlobDe===e.foto_momento))return;const de=e.foto_momento;tela.fotoBlobDe=de;
  (async()=>{const u=tela.fotoUrl||await urlFoto(de);const b=await (window.azzMarca||(x=>x))(await (await fetch(u)).blob());if(tela.fotoBlobDe===de)tela.fotoBlob=b;})().catch(()=>{if(tela.fotoBlobDe===de)tela.fotoBlobDe=null;});}catch{}}
 function desenhar(){setTimeout(prepararFoto,50);
  const box=document.getElementById('levyApp');if(!box)return;
  const t=tela.nome;
  box.innerHTML=(aviso?`<div class="lvAviso">${esc(aviso)}</div>`:'')+(t==='buscar'?telaBuscar():t==='entrega'?telaEntrega():t==='mover'?telaMover():t==='encaixe'?telaEncaixe():t==='agenda'?telaAgenda():t==='acess'?telaAcess():t==='saida'?telaSaida():t==='receber'?telaReceber():telaLista());
  if(t==='saida')window.AzzSaida?.pintar();
  if(t==='receber')window.AzzReceber?.pintar();
  box.dataset.ok='1';
  if(tela.foco){const i=box.querySelector(`[data-campo="${tela.foco}"]`);if(i){i.focus();const n=i.value.length;try{i.setSelectionRange(n,n);}catch{}}tela.foco=null;}
 }
 function avisar(m){aviso=m;desenhar();setTimeout(()=>{if(aviso===m){aviso='';desenhar();}},4000);}
 async function agir(fn,ok){try{const r=await fn();if(ok)avisar(ok);return r;}catch(e){avisar(e.message);throw e;}}

 async function mexerAcc(nome,soAdicionar){
  if(tela.nome==='encaixe'){const l=tela.acc||[];tela.acc=l.includes(nome)?(soAdicionar?l:l.filter(x=>x!==nome)):[...l,nome];return desenhar();}
  const e=achar(tela.id);if(!e)return;const lista=(e.acessorios||[]);const i=lista.findIndex(x=>x.nome===nome);
  try{
   const r=i>=0?(soAdicionar?null:await rpc('azz_ent_acessorio',{p_id:e.id,p_versao:e.versao,p_acao:'remover',p_indice:i,p_nome:null,p_os:null}))
               :await rpc('azz_ent_acessorio',{p_id:e.id,p_versao:e.versao,p_acao:'adicionar',p_indice:null,p_nome:nome,p_os:null});
   if(r)Object.assign(e,{acessorios:r.acessorios,sem_acessorio:r.sem_acessorio,versao:r.versao,etapa:r.etapa});desenhar();
  }catch(err){avisar(err.message);}
 }
 async function clique(ev){
  const b=ev.target.closest('[data-a]');if(!b||b.disabled||!ev.target.closest('#levyApp'))return;
  const a=b.dataset.a;
  if(a==='recarregar')return carregar();
  if(a==='voltar'){tela={nome:['mover','encaixe','acess'].includes(tela.nome)||(tela.nome==='entrega'&&tela.de==='agenda')?'agenda':'lista'};return desenhar();}
  if(a==='buscar'){tela={nome:'buscar',q:'',foco:'q'};return desenhar();}
  if(a==='agenda'){tela={nome:'agenda'};return desenhar();}
  if(a==='receber'){window.AzzReceber?.limpar();tela={nome:'receber'};return desenhar();}
  if(a==='saida'){window.AzzSaida?.limpar();tela={nome:'saida'};return desenhar();}
  if(a==='bloquear'){if(window.azzBloqueios)azzBloqueios.abrir();return;}
  if(a==='prep'){if(window.AzzEntregas)AzzEntregas.abrir();return;}
  if(a==='prepCarro'){if(window.AzzEntregas)AzzEntregas.abrirCarro(b.dataset.id);return;}
  if(a==='encaixe'){tela={nome:'encaixe',q:'',de:'agenda'};return desenhar();}
  if(a==='mover'){tela={nome:'mover',id:b.dataset.id};return desenhar();}
  if(a==='dia'){tela.dia=b.dataset.d;return desenhar();}
  if(a==='hora'){tela.hora=b.dataset.h;return desenhar();}
  if(a==='escolherCarro'){tela.vid=b.dataset.vid;tela.dia=hoje();tela.hora=null;tela.acc=[];return desenhar();}
  if(a==='acess'){tela={nome:'acess',id:b.dataset.id};return desenhar();}
  if(a==='addOutro'){const n=(tela.outro||'').trim();if(!n)return;tela.outro='';return mexerAcc(n,true);}
  if(a==='toggleAcc')return mexerAcc(b.dataset.n);
  if(a==='trocarCarro'){tela.vid=null;return desenhar();}
  if(a==='entregar'){tela={nome:'entrega',id:b.dataset.id,de:tela.nome==='agenda'?'agenda':'lista'};desenhar();const e=achar(b.dataset.id);if(e?.foto_momento){try{tela.fotoUrl=await urlFoto(e.foto_momento);desenhar();}catch{}}return;}
  if(a==='salvarMover'){const e=achar(tela.id);b.disabled=true;try{await agir(()=>rpc('azz_ent_reagendar',{p_id:e.id,p_versao:e.versao,p_dia:tela.dia,p_hora:tela.hora,p_encaixe:true}),'Horário alterado ✓');tela={nome:'agenda'};await carregar();}catch{b.disabled=false;}return;}
  if(a==='salvarEncaixe'||a==='comecarAgora'){
   const vid=a==='comecarAgora'?b.dataset.vid:tela.vid;
   let dia=tela.dia,hora=tela.hora;if(a==='comecarAgora'){const d=new Date(Date.now()-3*3600e3);dia=d.toISOString().slice(0,10);hora=d.toISOString().slice(11,16);}
   b.disabled=true;
   try{const r=await agir(()=>rpc('azz_ent_agendar',{p_veiculo:vid,p_dia:dia,p_hora:hora,p_local:'Loja',p_emplacamento:false,p_acessorios:a==='comecarAgora'?[]:(tela.acc||[]),p_sem_acessorio:a==='comecarAgora'||!(tela.acc||[]).length,p_telefone:null,p_encaixe:true}),a==='comecarAgora'?'Entrega iniciada ✓':'Encaixe agendado ✓');
    await carregar();tela=a==='comecarAgora'?{nome:'entrega',id:r.id}:{nome:'agenda'};desenhar();}catch{b.disabled=false;}
   return;
  }
  const e=achar(tela.id);if(!e)return;
  if(a==='salvarTel'){const tel=(tela.tel??e.telefone??'').trim();try{const r=await agir(()=>rpc('azz_ent_entrega_item',{p_id:e.id,p_versao:e.versao,p_item:'telefone',p_ok:true,p_texto:tel}),'WhatsApp salvo ✓');Object.assign(e,{telefone:r.telefone,versao:r.versao});desenhar();}catch{}return;}
  if(a==='zap'){const n=String(e.telefone||'').replace(/\D/g,'');const num=n.length<=11?'55'+n:n;const reg=rpc('azz_ent_agradecimento',{p_id:e.id,p_tipo:'mensagem'});window.open('https://wa.me/'+num+'?text='+encodeURIComponent(tela.msg||msgPadrao(e)),'_blank');try{const r=await reg;Object.assign(e,{agradecimento_em:r.agradecimento_em,versao:r.versao});desenhar();}catch{}return;}
  if(a==='zapFoto'&&window.azzEhPC&&azzEhPC()){const n=String(e.telefone||'').replace(/\D/g,'');const num=n.length>=10?(n.length<=11?'55'+n:n):'';
   try{const reg=Promise.all([rpc('azz_ent_agradecimento',{p_id:e.id,p_tipo:'foto'}),rpc('azz_ent_agradecimento',{p_id:e.id,p_tipo:'mensagem'})]);await azzZapFotoPC((async()=>(window.azzMarca||(x=>x))(await (await fetch(tela.fotoUrl||await urlFoto(e.foto_momento))).blob()))(),num,tela.msg||msgPadrao(e),m=>avisar(m));
    const [r,r2]=await reg;Object.assign(e,{foto_enviada_em:r.foto_enviada_em,agradecimento_em:r2.agradecimento_em,versao:r2.versao});desenhar();
   }catch(err){avisar('Não consegui abrir a foto para enviar.');}
   return;}
  if(a==='zapFoto'){
   /* Celular (gerente 17/12): sem salvar o contato. Abre a conversa do cliente pelo número já com a mensagem
      (agradecimento + link da avaliação) e deixa a foto salva no celular → no WhatsApp: 📎 → Galeria → escolhe a foto → envia. */
   const n=String(e.telefone||'').replace(/\D/g,'');if(n.length<10){avisar('Digite e salve o WhatsApp do cliente primeiro.');return;}
   const num=n.length<=11?'55'+n:n,leg=tela.msg||msgPadrao(e);
   const nomeArq='entrega-'+String(e.cliente||'cliente').trim().split(/\s+/)[0].toLowerCase()+'.jpg';
   const baixar=blob=>{try{const l=document.createElement('a');l.href=URL.createObjectURL(blob);l.download=nomeArq;document.body.appendChild(l);l.click();l.remove();}catch{}};
   const pronta=tela.fotoBlob&&tela.fotoBlobDe===e.foto_momento?tela.fotoBlob:null;
   if(pronta)baixar(pronta);
   /* 22/12: registra já no toque — depois que o WhatsApp abre, o celular pausa esta tela e o registro se perdia (Paulo Cesar) */
   const reg=Promise.all([rpc('azz_ent_agradecimento',{p_id:e.id,p_tipo:'foto'}),rpc('azz_ent_agradecimento',{p_id:e.id,p_tipo:'mensagem'})]);
   window.open('https://wa.me/'+num+'?text='+encodeURIComponent(leg),'_blank');
   avisar('No WhatsApp: toque no 📎 → Galeria → escolha a foto do cliente e envie.');
   try{if(!pronta){const u=tela.fotoUrl||await urlFoto(e.foto_momento);baixar(await (window.azzMarca||(x=>x))(await (await fetch(u)).blob()));}
   }catch(err){}
   try{const [r,r2]=await reg;Object.assign(e,{foto_enviada_em:r.foto_enviada_em,agradecimento_em:r2.agradecimento_em,versao:r2.versao});desenhar();}catch(err){avisar('Não consegui registrar o envio: '+err.message);}
   return;
  }
  if(a==='excluirFoto'){if(!confirm('Excluir a foto anexada? Depois é só tirar ou escolher outra.'))return;
   try{const r=await rpc('azz_ent_foto_remover',{p_id:e.id,p_versao:e.versao,p_tipo:'momento'});Object.assign(e,{foto_momento:null,foto_enviada_em:null,versao:r.versao});tela.fotoUrl=null;avisar('Foto excluída');}catch(err){avisar(err.message);}return;}
  if(a==='entregue'){
   const falta=[!e.prep_ok&&'a preparação do Alex',(e.acessorios||[]).length&&!e.acess_ok&&'a conferência dos acessórios (cobre a vendedora de acessórios)'].filter(Boolean);
   if(falta.length&&!confirm('⚠ ATENÇÃO: o carro ainda não foi liberado. Falta '+falta.join(' e ')+'.\n\nEntregar mesmo assim?'))return;
   if(!confirm('Confirmar que '+(e.cliente||'o cliente')+' recebeu o carro? Ele sai do estoque.'))return;
   b.disabled=true;
   try{await agir(()=>rpc('azz_ent_entrega_rapida',{p_id:e.id,p_versao:e.versao}),'Carro entregue ✓ Saiu do estoque');tela={nome:'lista'};await carregar();try{await refreshOperational({force:true});}catch{}}catch{b.disabled=false;}
  }
 }
 async function mudou(ev){
  const i=ev.target;if(!i.closest||!i.closest('#levyApp'))return;const c=i.dataset.campo;
  if(c==='dia'){tela.dia=i.value||null;return desenhar();}
  if(c==='hora'){tela.hora=i.value?i.value.slice(0,5):null;return desenhar();}
  if(c==='foto'&&i.files?.[0]){
   const e=achar(tela.id);if(!e)return;avisar('Enviando foto…');
   try{const blob=await reduzir(i.files[0]);const caminho=e.id+'/momento-'+Date.now()+'.jpg';
    await req('/storage/v1/object/'+BUCKET+'/'+caminho,{method:'POST',body:blob,raw:true,headers:{'Content-Type':'image/jpeg','x-upsert':'false'}});
    const r=await rpc('azz_ent_foto',{p_id:e.id,p_versao:e.versao,p_tipo:'momento',p_caminho:caminho});
    Object.assign(e,{foto_momento:r.foto_momento,versao:r.versao});tela.fotoUrl=URL.createObjectURL(blob);avisar('Foto salva ✓');
   }catch(err){avisar(err.message||'A foto não foi enviada. Tente de novo.');}
  }
 }
 function digitou(ev){
  const i=ev.target;if(!i.closest||!i.closest('#levyApp'))return;const c=i.dataset.campo;
  if(c==='q'){tela.q=i.value;tela.foco='q';desenhar();}
  else if(c==='tel')tela.tel=i.value;
  else if(c==='msg')tela.msg=i.value;
  else if(c==='outroAcc')tela.outro=i.value;
 }
 const CSS=`.levyApp{max-width:640px;margin:0 auto;padding:6px 0 40px;color:#16233d;font-size:16px}
 .lvHead{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:8px 0 12px}.lvHead h1{font-size:22px;margin:0}.lvHead small{color:#6b7c93;font-weight:700;letter-spacing:.1em;font-size:11px}
 .lvHead button{border:0;background:#eef3fa!important;color:#2a52ad!important;border-radius:10px;padding:10px 14px;font-size:15px;font-weight:700;min-height:44px}
 .lvMenu{display:grid;gap:14px;margin-top:10px}.lvMenu button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:150px;border:0;border-radius:18px;color:#fff!important;font-size:38px}.lvMenu b{font-size:24px}.lvMenu small{font-size:15px;opacity:.9;font-weight:600}.lvMenu .verde{background:#0f9d6b!important}.lvMenu .azul{background:#2f5fd0!important}
 .lvEncaixeBt{display:block;width:100%;min-height:58px;border:0;border-radius:14px;background:#e2aa34!important;color:#fff!important;font-size:18px;font-weight:800;margin:4px 0 14px}
 .lvGrandes{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px}.lvGrandes button{min-height:64px;border:0;border-radius:14px;font-size:18px;font-weight:800;color:#fff}
 .lvGrandes .verde{background:#0f9d6b}.lvGrandes .amarelo{background:#e2aa34}
 .lvTit{font-size:18px;margin:6px 0 10px}.lvTit span{background:#edf2ff;color:#3156bc;border-radius:6px;padding:2px 8px;font-size:14px}
 .lvCard{background:#fff;border:1px solid #dfe7f1;border-left:6px solid #2f5fd0;border-radius:14px;padding:12px 14px;margin:0 0 10px;text-align:left}.lvCard.pronto{border-left-color:#0f9d6b}
 .lvTopo{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:16px}.lvTag{font-size:12px;border-radius:6px;padding:2px 6px;font-weight:700}.lvTag.enc{background:#fff3c4;color:#7a5200}.lvTag.ok{background:#ddf4e7;color:#1e6844}
 .lvCli{font-size:19px;font-weight:800;margin:6px 0 4px}.lvLinha{font-size:15px;color:#3b4a66;margin-top:3px}.sim{color:#1d8a4c}.nao{color:#c0392b}
 .lvBotoes{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}.lvBotoes button{flex:1;min-height:46px;border-radius:10px;border:1px solid #cfd7e6;background:#fff!important;font-size:15px;font-weight:700;color:#16233d!important}
 .lvBotoes .azul{background:#2f5fd0!important;color:#fff!important;border-color:#2f5fd0}.lvBotoes .enviado{background:#0f9d6b!important;color:#fff!important;border-color:#0f9d6b}.lvBotoes button:disabled{opacity:.45}
 .lvEscolha{display:block;width:100%;border:0;background:none;padding:0;text-align:left}
 .lvInput{width:100%;box-sizing:border-box;font-size:17px;padding:13px 14px;border:1px solid #b9c6e4;border-radius:12px;margin:0 0 8px}.lvCurto{width:auto;display:inline-block;padding:8px 10px;font-size:15px}
 .lvMsg{font-size:15px;line-height:1.4}.lvLinhaIn{display:flex;gap:8px}.lvLinhaIn button{border:0;background:#2f5fd0;color:#fff;border-radius:12px;padding:0 16px;font-weight:700;margin-bottom:8px}
 .lvPasso{background:#f7f9fd;border:1px solid #e1e8f2;border-radius:14px;padding:12px;margin:10px 0}.lvPasso.feito{background:#eefaf3;border-color:#acd7be}.lvPasso h3{margin:0 0 8px;font-size:16px}
 .lvFoto{width:100%;max-height:320px;object-fit:cover;border-radius:12px;margin-bottom:8px}
 .lvExcluir{display:block;width:100%;margin-top:8px;min-height:44px;border:1px solid #e0a3a3;background:#fff5f5!important;color:#b03030!important;border-radius:10px;font-weight:700}
 .lvBotoes .lvFotoBt{flex:1}
 .lvFotoBt{display:block;text-align:center;background:#fff;border:2px dashed #2f5fd0;color:#2f5fd0;border-radius:12px;padding:14px;font-weight:800;cursor:pointer}
 .lvEntregue{display:block;width:100%;min-height:58px;border:0;border-radius:14px;background:#0f9d6b;color:#fff;font-size:18px;font-weight:800;margin-top:14px}.lvEntregue.azulBt{background:#2f5fd0}.lvEntregue:disabled{opacity:.45}
 .lvSub{font-size:15px;margin:12px 0 6px}.lvChips{display:flex;flex-wrap:wrap;gap:6px}.lvChips button{border:1px solid #cfd7e6;background:#fff!important;color:#16233d!important;border-radius:10px;padding:10px 12px;font-weight:700;font-size:15px;min-width:64px}.lvChips button.on{background:#2f5fd0!important;color:#fff!important;border-color:#2f5fd0}
 .lvAlerta{color:#9a5b00;background:#fff5d6;border-radius:8px;padding:6px 8px;font-weight:700}.lvTagAcc{display:inline-flex;gap:4px;align-items:center;background:#e8eefc;border-radius:8px;padding:4px 8px;margin:4px 4px 0 0;font-weight:700}.lvTagAcc button{border:0;background:none;color:#c0392b;font-weight:800}
 .lvDica{font-size:14px;color:#3b4a66;background:#fff;border-radius:8px;padding:6px 8px;margin:0 0 8px}
 .lvMuted{color:#6b7c93;font-size:14px}.lvAviso{position:sticky;top:6px;z-index:5;background:#16233d;color:#fff;border-radius:12px;padding:10px 14px;margin-bottom:10px;font-weight:700}`;
 function vigiar(){
  const box=document.getElementById('levyApp');
  if(box&&!box.dataset.ok){desenhar();if(!D.agenda.length&&!carregando)carregar();}
 }
 function iniciar(){
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  document.addEventListener('click',clique);document.addEventListener('change',mudou);document.addEventListener('input',digitou);
  new MutationObserver(vigiar).observe(document.body,{childList:true,subtree:true});vigiar();
  setInterval(()=>{if(ehLevy()&&['lista','agenda'].includes(tela.nome)&&document.getElementById('levyApp'))carregar();},120000);
 }
 window.AzzLevy={carregar};
 document.readyState==='loading'?document.addEventListener('DOMContentLoaded',iniciar):iniciar();
 document.addEventListener('azz-entregas-fechou',()=>{if(document.getElementById('levyApp'))carregar();});
 setInterval(()=>{if(!document.hidden&&['lista','agenda'].includes(tela.nome)&&document.getElementById('levyApp'))carregar();},60000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&['lista','agenda'].includes(tela.nome)&&document.getElementById('levyApp'))carregar();});
})();
