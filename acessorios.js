(()=>{const st=document.createElement('style');st.textContent='#acessApp .lvAviso{position:fixed;top:72px;left:50%;transform:translateX(-50%);z-index:9999;max-width:92vw;box-shadow:0 6px 24px rgba(0,0,0,.25)}.acInst{display:grid;gap:8px;margin:6px 0}.acInst button{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:#fff!important;color:#16324f!important;border:1.5px solid #c9d3e0!important;border-radius:12px;padding:12px;font-size:16px;font-weight:700;cursor:pointer}.acInst button .bx{width:26px;height:26px;border:2px solid #9aa9bd;border-radius:7px;display:grid;place-items:center;flex:none;color:#fff;font-weight:900}.acInst button .nm{flex:1}.acInst button .nm small{color:#6b7a90;font-weight:600}.acInst button .st{font-size:13px;color:#b45309}.acInst button.on{border-color:#16a34a!important;background:#effaf3!important}.acInst button.on .bx{background:#16a34a;border-color:#16a34a}.acInst button.on .st{color:#15803d}';document.head.appendChild(st);})();
/* AZZ NEX · Tela de Acessórios (login "Acessórios": Cíntia e quem a substituir) */
(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const ehAcess=()=>document.getElementById('role')?.value==='acessorios';
 function sessao(){try{return JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');}catch{return null;}}
 async function tok(){let s=sessao();if(s?.expires_at&&Date.now()>s.expires_at-60000&&typeof operacional!=='undefined'){try{await operacional.capacidades({force:true});}catch{}s=sessao()||s;}if(!s?.access_token)throw Error('Entre de novo no AZZ NEX.');return s.access_token;}
 async function rpc(n,a){const r=await fetch(AZZ_CONFIG.url+'/rest/v1/rpc/'+n,{method:'POST',headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+await tok(),'Content-Type':'application/json'},body:JSON.stringify(a||{})});const t=await r.text();let j=null;try{j=t?JSON.parse(t):null;}catch{}if(!r.ok)throw Error(j?.message||'Não deu certo. Confira a internet.');return j;}
 const hoje=()=>new Date(Date.now()-3*3600e3).toISOString().slice(0,10);
 const soma=(iso,n)=>{const [a,m,d]=iso.split('-').map(Number);return new Date(Date.UTC(a,m-1,d+n)).toISOString().slice(0,10);};
 const DS=['dom','seg','ter','qua','qui','sex','sáb'];
 const dataBR=iso=>{if(!iso)return'';const [a,m,d]=iso.split('-').map(Number);const w=new Date(Date.UTC(a,m-1,d)).getUTCDay();return (iso===hoje()?'Hoje':iso===soma(hoje(),1)?'Amanhã':DS[w])+' '+String(d).padStart(2,'0')+'/'+String(m).padStart(2,'0');};
 const fim7=c=>String(c||'').slice(-7).toUpperCase();
 const ACESS=['Tapete','Insulfilm','Protetor de cárter','Calha','Multimídia'];
 let D={agenda:[]},tela={nome:'lista'},carregando=false,aviso='';
 async function carregar(){carregando=true;desenhar();try{D=(await rpc('azz_ent_levy_dados'))||{agenda:[]};}catch(e){aviso=e.message;}carregando=false;desenhar();}
 const achar=id=>D.agenda.find(e=>e.id===id);
 const temAcc=e=>(e.acessorios||[]).length>0;
 function status(e){const acc=temAcc(e)&&!e.acess_ok;const atr=acc&&window.azzAcessAtrasado&&azzAcessAtrasado(e.dia);
  return (window.azzEtapasHtml?azzEtapasHtml(e):'')+(acc&&window.azzAcessAteTxt?`<div class="lvLinha">${atr?'<b class="nao">⚠ ATRASADO</b> — era para instalar até':'Instalar até'} <b>${azzAcessAteTxt(e.dia)}</b> (2 dias úteis antes da entrega)</div>`:'')+(e.etapa==='pronto'?'':e.limpeza_rever?'<div class="lvLinha"><small>3 · Com o Alex para conferir a limpeza depois da instalação.</small></div>':!e.prep_ok?'<div class="lvLinha"><small>3 · Falta o Alex marcar a parte dele (limpeza, CLIP, bateria, fotos).</small></div>':'');}
 function cartao(e,acoes=true){
  const lista=(e.acessorios||[]).map(a=>`${a.instalado_em?'✓ ':''}${esc(a.nome)}${a.os?' <small>(OS '+esc(a.os)+')</small>':''}`).join(' · ');
  return `<div class="lvCard ${e.etapa==='pronto'?'pronto':''}">
   <div class="lvTopo"><b>${dataBR(e.dia)} · ${esc(e.hora)}</b>${e.etapa==='pronto'?'<span class="lvTag ok">liberado</span>':''}</div>
   <div class="lvCli">${esc(e.cliente||'—')}</div>
   <div class="lvLinha">Vendedor: <b>${esc(e.vendedor||'—')}</b> · Pedido: <b>${esc(e.pedido||'—')}</b></div>
   <div class="lvLinha">Chassi: <b>${esc(fim7(e.chassi))}</b> · ${esc(e.modelo||'')} ${esc(e.cor||'')}</div>
   <div class="lvLinha">Acessórios: ${lista||'<i>nenhum lançado</i>'}</div>
   ${status(e)}
   ${acoes?`<div class="lvBotoes"><button class="azul" data-a="abrir" data-id="${e.id}">🧩 Conferir acessórios</button></div>`:''}
  </div>`;
 }
 function telaLista(){
  const conferir=D.agenda.filter(e=>(temAcc(e)&&!e.acess_ok)||(!temAcc(e)&&e.acess_pedido));
  const espera=D.agenda.filter(e=>temAcc(e)&&e.acess_ok&&e.etapa!=='pronto');
  const liberados=D.agenda.filter(e=>e.etapa==='pronto');
  return `<div class="lvHead"><div><small>ACESSÓRIOS</small><h1>Conferência da instalação</h1></div><button data-a="recarregar" title="Atualizar">↻</button></div>
   <h2 class="lvTit">🧩 Para conferir <span>${conferir.length}</span></h2>${carregando&&!D.agenda.length?'<p class="lvMuted">Carregando…</p>':conferir.map(e=>cartao(e)).join('')||'<p class="lvMuted">Nada para conferir agora.</p>'}
   <h2 class="lvTit">⏳ Sua parte ok · esperando a preparação do Alex <span>${espera.length}</span></h2>${espera.map(e=>cartao(e)).join('')||'<p class="lvMuted">Nenhum.</p>'}
   <h2 class="lvTit">✅ Liberados para entrega <span>${liberados.length}</span></h2>${liberados.map(e=>cartao(e,false)).join('')||'<p class="lvMuted">Nenhum ainda.</p>'}`;
 }
 function telaCarro(){
  const e=achar(tela.id);if(!e)return '<p class="lvMuted">Carro não encontrado.</p><button data-a="voltar">Voltar</button>';
  const sel=(e.acessorios||[]).map(x=>x.nome);
  return `<div class="lvHead"><button data-a="voltar">‹ Voltar</button><h1>🧩 Acessórios</h1><span></span></div>${cartao(e,false)}
   ${window.azzOSHtml?azzOSHtml(e):''}
   <h3 class="lvSub">Acessórios deste carro (toque para incluir ou tirar)</h3>
   <div class="lvChips">${ACESS.map(n=>`<button data-a="toggle" data-n="${esc(n)}" class="${sel.includes(n)?'on':''}">${sel.includes(n)?'✓ ':''}${esc(n)}</button>`).join('')}</div>
   <div class="lvLinhaIn"><input class="lvInput" data-campo="outro" placeholder="Outro acessório (vendido por você)" value="${esc(tela.outro||'')}"><button data-a="addOutro">+ Incluir</button></div>
   ${sel.filter(n=>!ACESS.includes(n)).map(n=>`<span class="lvTagAcc">${esc(n)} <button data-a="toggle" data-n="${esc(n)}">✕</button></span>`).join('')}
   ${temAcc(e)?`<h3 class="lvSub">Instalação · toque em cada item quando estiver instalado</h3>
   <div class="acInst">${(e.acessorios||[]).map((x,i)=>`<button data-a="inst" data-i="${i}" class="${x.instalado_em?'on':''}"><span class="bx">${x.instalado_em?'✓':''}</span><span class="nm">${esc(x.nome)}${x.os?` <small>OS ${esc(x.os)}</small>`:''}</span><span class="st">${x.instalado_em?'Instalado':'Falta instalar'}</span></button>`).join('')}</div>
   <p class="lvMuted">${(e.acessorios||[]).filter(x=>x.instalado_em).length} de ${(e.acessorios||[]).length} instalados</p>`:''}
   ${temAcc(e)?(e.acess_ok?`<button class="lvEntregue" disabled>✓ Acessórios instalados e conferidos</button><button class="lvExcluir" data-a="desfazer">Desfazer conferência</button>`
     :`<button class="lvEntregue" data-a="ok">✅ Acessórios instalados · conferido</button>`):'<p class="lvMuted">Lance os acessórios do carro para poder conferir.</p>'}
   <p class="lvMuted">Quando a sua parte e a preparação do Alex estiverem ok, o carro fica liberado para entrega.</p>`;
 }
 function confirmaOk(r){const lib=r.etapa==='pronto';if(window.azzConfirma)azzConfirma('✅ OK! Acessórios conferidos',lib?'Carro LIBERADO e encaminhado para a entrega (Levy).':r.limpeza_rever?'Encaminhado ao Alex para conferir a limpeza depois da instalação (1 toque). Depois fica liberado.':'Encaminhado para liberação. Falta a preparação do Alex.',lib,r.cliente||'');else avisar(lib?'Conferido ✓ Encaminhado para entrega':'Conferido ✓ Encaminhado para liberação');}
 function desenhar(){const box=document.getElementById('acessApp');if(!box)return;box.innerHTML=(aviso?`<div class="lvAviso">${esc(aviso)}</div>`:'')+(tela.nome==='carro'?telaCarro():telaLista());box.dataset.ok='1';}
 function avisar(m){aviso=m;desenhar();setTimeout(()=>{if(aviso===m){aviso='';desenhar();}},4000);}
 async function mexer(nome,soAdd){const e=achar(tela.id);if(!e)return;const i=(e.acessorios||[]).findIndex(x=>x.nome===nome);
  try{const r=i>=0?(soAdd?null:await rpc('azz_ent_acessorio',{p_id:e.id,p_versao:e.versao,p_acao:'remover',p_indice:i,p_nome:null,p_os:null})):await rpc('azz_ent_acessorio',{p_id:e.id,p_versao:e.versao,p_acao:'adicionar',p_indice:null,p_nome:nome,p_os:null});
   if(r)Object.assign(e,{acessorios:r.acessorios,versao:r.versao,etapa:r.etapa,acess_ok:!!r.acess_ok_em});desenhar();}catch(err){avisar(err.message);}}
 document.addEventListener('click',async ev=>{
  const b=ev.target.closest('[data-a]');if(!b||b.disabled||!ev.target.closest('#acessApp'))return;const a=b.dataset.a;
  if(a==='recarregar')return carregar();
  if(a==='voltar'){tela={nome:'lista'};return desenhar();}
  if(a==='abrir'){tela={nome:'carro',id:b.dataset.id};return desenhar();}
  if(a==='toggle')return mexer(b.dataset.n);
  if(a==='addOutro'){const n=(tela.outro||'').trim();if(!n)return;tela.outro='';return mexer(n,true);}
  const e=achar(tela.id);if(!e)return;
  if(a==='inst'){const i=+b.dataset.i,x=(e.acessorios||[])[i];if(!x)return;b.disabled=true;
   try{const r=await rpc('azz_ent_acessorio',{p_id:e.id,p_versao:e.versao,p_acao:x.instalado_em?'desfazer':'instalar',p_indice:i,p_nome:null,p_os:null});Object.assign(e,{acessorios:r.acessorios,versao:r.versao,etapa:r.etapa,acess_ok:!!r.acess_ok_em});desenhar();
    if(!e.acess_ok&&(e.acessorios||[]).length&&(e.acessorios||[]).every(y=>y.instalado_em)&&confirm('Todos os acessórios de '+(e.cliente||'este carro')+' estão instalados.\n\nConfirmar a conferência e liberar a sua parte para a entrega?')){
     const r2=await rpc('azz_ent_acess_ok',{p_id:e.id,p_versao:e.versao,p_ok:true});Object.assign(e,{acessorios:r2.acessorios,versao:r2.versao,etapa:r2.etapa,acess_ok:!!r2.acess_ok_em});
     confirmaOk(r2);tela={nome:'lista'};carregar();}
   }catch(err){avisar(err.message);}return;}
  if(a==='ok'||a==='desfazer'){const falta=(e.acessorios||[]).filter(x=>!x.instalado_em).map(x=>x.nome);
   if(a==='ok'&&!confirm((falta.length?'Ainda não marcados como instalados: '+falta.join(', ')+'.\n\n':'')+'Confirmar que TODOS os acessórios de '+(e.cliente||'este carro')+' estão instalados e conferidos?'))return;
   try{const r=await rpc('azz_ent_acess_ok',{p_id:e.id,p_versao:e.versao,p_ok:a==='ok'});Object.assign(e,{acessorios:r.acessorios,versao:r.versao,etapa:r.etapa,acess_ok:!!r.acess_ok_em});if(a==='ok')confirmaOk(r);else avisar('Conferência desfeita');if(a==='ok'){tela={nome:'lista'};carregar();}}catch(err){avisar(err.message);}}
 });
 document.addEventListener('input',ev=>{if(ev.target.closest?.('#acessApp')&&ev.target.dataset.campo==='outro')tela.outro=ev.target.value;});
 function vigiar(){const box=document.getElementById('acessApp');if(box&&!box.dataset.ok){desenhar();if(!D.agenda.length&&!carregando)carregar();}}
 new MutationObserver(vigiar).observe(document.body,{childList:true,subtree:true});vigiar();
 setInterval(()=>{if(!document.hidden&&tela.nome==='lista'&&document.getElementById('acessApp'))carregar();},60000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&document.getElementById('acessApp'))carregar();});
})();
