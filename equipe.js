/* AZZ NEX · Equipe e senhas (somente gerente) */
(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const FUNCAO={gerente:'Gerente',aprendiz:'Jovem aprendiz',preparador:'Recebimento / preparação',secretaria:'Secretária',entregador:'Entrega técnica',recepcionista:'Recepção',vendedor:'Vendedor'};
 function sessao(){try{return JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');}catch{return null;}}
 async function token(){let s=sessao();if(s?.expires_at&&Date.now()>s.expires_at-60000&&typeof operacional!=='undefined'){try{await operacional.capacidades({force:true});}catch{}s=sessao()||s;}if(!s?.access_token)throw Error('Entre de novo no AZZ NEX.');return s.access_token;}
 const ehGerente=()=>document.getElementById('role')?.value==='gerente'&&!document.body.classList.contains('locked');
 let box=null;
 async function lista(){const r=await fetch(AZZ_CONFIG.url+'/rest/v1/azz_logins?select=login,nome,funcao,ativo,senha_definida_em&order=funcao,nome',{headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+await token()}});if(!r.ok)throw Error('Não consegui carregar a equipe.');return r.json();}
 async function equipe(corpo){const r=await fetch(AZZ_CONFIG.url+'/functions/v1/azz-equipe',{method:'POST',headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+await token(),'Content-Type':'application/json'},body:JSON.stringify(corpo)});const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.erro||'Não deu certo.');return j;}
 async function desenhar(){
  const c=box.querySelector('.eqCorpo');c.innerHTML='<p class="eqMuted">Carregando…</p>';
  try{
   const l=await lista();
   c.innerHTML=l.map(p=>`<div class="eqLinha ${p.ativo?'':'off'}" data-login="${esc(p.login)}">
     <div class="eqNome"><b>${esc(p.nome)}</b><small>${esc(FUNCAO[p.funcao]||p.funcao)} · login: <code>${esc(p.login)}</code></small>
      <span class="eqSit ${p.senha_definida_em?'ok':'falta'}">${p.senha_definida_em?(p.ativo?'✅ acesso ativo':'⛔ bloqueado'):'⏳ falta definir a senha'}</span></div>
     ${p.funcao==='gerente'?'':`<div class="eqAcoes"><input type="text" class="eqSenha" placeholder="${p.senha_definida_em?'nova senha':'criar senha'} (mín. 6)" autocomplete="off" spellcheck="false"><button class="eqSalvar">${p.senha_definida_em?'Trocar senha':'Criar acesso'}</button>${p.senha_definida_em?`<button class="eqBloq">${p.ativo?'Bloquear':'Liberar'}</button>`:''}</div>`}
    </div>`).join('');
  }catch(e){c.innerHTML='<p class="eqMuted">'+esc(e.message)+'</p>';}
 }
 function abrir(){
  if(!box){
   box=document.createElement('div');box.id='eqBox';
   box.innerHTML=`<div class="eqPainel"><div class="eqTopo"><b>👥 Equipe e senhas</b><button class="eqFechar">Fechar ✕</button></div>
    <p class="eqMuted">Você cria a senha de cada pessoa aqui e passa para ela. No celular ela escolhe o nome na tela de entrada, digita a senha uma vez e o acesso fica salvo.</p><div class="eqCorpo"></div></div>`;
   document.body.appendChild(box);
   box.addEventListener('click',async ev=>{
    if(ev.target===box||ev.target.closest('.eqFechar')){box.hidden=true;return;}
    const linha=ev.target.closest('.eqLinha');if(!linha)return;const login=linha.dataset.login;
    const bt=ev.target.closest('.eqSalvar,.eqBloq');if(!bt)return;
    bt.disabled=true;const txt=bt.textContent;bt.textContent='…';
    try{
     if(bt.classList.contains('eqSalvar')){const senha=linha.querySelector('.eqSenha').value.trim();if(senha.length<6)throw Error('A senha precisa ter pelo menos 6 caracteres.');const r=await equipe({login,senha});alert('Pronto! '+r.nome+' já pode entrar com o nome "'+r.nome+'" e a senha que você criou.');}
     else{await equipe({login,acao:'ativo',ativo:linha.classList.contains('off')});}
     await desenhar();
    }catch(e){alert(e.message);bt.disabled=false;bt.textContent=txt;}
   });
  }
  box.hidden=false;desenhar();
 }
 function injetar(){
  const home=document.getElementById('locHome');
  if(home&&ehGerente()&&!document.getElementById('eqBotao')){const b=document.createElement('button');b.id='eqBotao';b.type='button';b.textContent='👥 Equipe e senhas';b.onclick=abrir;home.querySelector('.locTit')?.appendChild(b);}
  if(document.getElementById('eqBotao')&&!ehGerente())document.getElementById('eqBotao').remove();
 }
 const CSS=`#eqBotao{float:right;font-size:.85rem;padding:6px 10px;border-radius:8px;border:1px solid #2f5fd0;background:#fff;color:#2f5fd0;cursor:pointer;font-weight:700}
 #eqBox{position:fixed;inset:0;background:rgba(10,20,40,.55);z-index:9000;display:flex;align-items:flex-start;justify-content:center;padding:4vh 10px;overflow:auto}#eqBox[hidden]{display:none}
 .eqPainel{background:#fff;border-radius:16px;max-width:720px;width:100%;padding:16px;color:#16233d}
 .eqTopo{display:flex;justify-content:space-between;align-items:center;font-size:1.15rem;margin-bottom:6px}.eqFechar{border:0;background:#eef2fa;border-radius:8px;padding:8px 12px;cursor:pointer}
 .eqMuted{color:#5d6780;font-size:.9rem}.eqLinha{border:1px solid #dfe5f2;border-radius:12px;padding:10px 12px;margin:8px 0;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}
 .eqLinha.off{opacity:.6}.eqNome{display:flex;flex-direction:column;gap:2px}.eqNome small{color:#5d6780}
 .eqSit{font-size:.82rem;font-weight:700}.eqSit.falta{color:#b4541a}.eqSit.ok{color:#1d8a4c}
 .eqAcoes{display:flex;gap:6px;flex-wrap:wrap}.eqSenha{padding:8px 10px;border:1px solid #b9c6e4;border-radius:8px;min-width:150px}
 .eqAcoes button{padding:8px 12px;border-radius:8px;border:0;background:#2f5fd0;color:#fff;font-weight:700;cursor:pointer}.eqAcoes .eqBloq{background:#eef2fa;color:#16233d}`;
 function iniciar(){const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);injetar();new MutationObserver(injetar).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});}
 window.AzzEquipe={abrir};
 document.readyState==='loading'?document.addEventListener('DOMContentLoaded',iniciar):iniciar();
})();
