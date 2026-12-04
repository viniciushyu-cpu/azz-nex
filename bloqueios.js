/* AZZ NEX — Bloqueio de horários da agenda de entregas (gerente e Levy). Sempre com motivo. */
(function(){
 'use strict';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function sessao(){try{return JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');}catch{return null;}}
 async function tok(){let s=sessao();if(s?.expires_at&&Date.now()>s.expires_at-60000&&typeof operacional!=='undefined'){try{await operacional.capacidades({force:true});}catch{}s=sessao()||s;}if(!s?.access_token)throw Error('Entre de novo no AZZ NEX.');return s.access_token;}
 async function rpc(n,a){const r=await fetch(AZZ_CONFIG.url+'/rest/v1/rpc/'+n,{method:'POST',headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+await tok(),'Content-Type':'application/json'},body:JSON.stringify(a||{})});const t=await r.text();let j=null;try{j=t?JSON.parse(t):null;}catch{}if(!r.ok)throw Error(j?.message||'Não deu certo. Confira a internet.');return j;}
 const hojeISO=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10);};
 const DIAS=['dom','seg','ter','qua','qui','sex','sáb'];
 const dataBR=iso=>{const [a,m,d]=iso.split('-');return DIAS[new Date(+a,+m-1,+d).getDay()]+' '+d+'/'+m;};
 let el=null, st={dia:hojeISO(),sel:[],todo:false,motivo:'',dados:null,msg:'',ocupado:false};

 function montar(){
  if(el)return;
  const css=document.createElement('style');css.textContent=`
  #azzBloq{position:fixed;inset:0;background:rgba(10,20,35,.55);z-index:9998;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:16px}
  #azzBloq[hidden]{display:none}
  #azzBloq .bq{background:#fff;color:#16324f;border-radius:16px;max-width:520px;width:100%;padding:16px;box-shadow:0 12px 40px rgba(0,0,0,.3);font-size:15px}
  #azzBloq h2{margin:0 0 4px;font-size:20px;display:flex;justify-content:space-between;align-items:center}
  #azzBloq h3{margin:16px 0 6px;font-size:15px}
  #azzBloq .x{border:0!important;background:#eef2f7!important;color:#16324f!important;border-radius:10px;padding:6px 12px;font-weight:800;cursor:pointer}
  #azzBloq input[type=date],#azzBloq textarea{width:100%;box-sizing:border-box;border:1.5px solid #c9d3e0;border-radius:10px;padding:10px;font-size:16px;color:#16324f;background:#fff}
  #azzBloq textarea{min-height:70px;resize:vertical}
  #azzBloq .hs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  #azzBloq .hs button{border:1.5px solid #c9d3e0!important;background:#fff!important;color:#16324f!important;border-radius:10px;padding:10px 4px;font-weight:800;cursor:pointer;font-size:15px;line-height:1.15}
  #azzBloq .hs button small{display:block;font-weight:600;font-size:11px;color:#6b7a90;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #azzBloq .hs button.on{background:#b91c1c!important;border-color:#b91c1c!important;color:#fff!important}
  #azzBloq .hs button.on small{color:#fde2e2}
  #azzBloq .hs button[disabled]{opacity:.55;cursor:default;background:#f3f4f6!important}
  #azzBloq .hs button.blq{background:#fdecec!important;border-color:#f3b4b4!important}
  #azzBloq .todo{display:flex;gap:8px;align-items:center;margin:10px 0;font-weight:700}
  #azzBloq .todo input{width:22px;height:22px}
  #azzBloq .ir{width:100%;margin-top:12px;border:0!important;background:#b91c1c!important;color:#fff!important;border-radius:12px;padding:14px;font-size:17px;font-weight:900;cursor:pointer}
  #azzBloq .ir[disabled]{opacity:.5}
  #azzBloq .msg{background:#fff7e6;border:1px solid #f5c26b;border-radius:10px;padding:8px 10px;margin:8px 0;font-weight:700}
  #azzBloq .msg.ok{background:#effaf3;border-color:#86d3a1}
  #azzBloq .lst{display:grid;gap:8px}
  #azzBloq .it{border:1px solid #e1e7ef;border-radius:12px;padding:10px;display:flex;gap:10px;align-items:center}
  #azzBloq .it div{flex:1}
  #azzBloq .it b{display:block}
  #azzBloq .it small{color:#6b7a90}
  #azzBloq .it button{border:1.5px solid #c9d3e0!important;background:#fff!important;color:#16324f!important;border-radius:10px;padding:8px 10px;font-weight:800;cursor:pointer}
  #azzBloq .muted{color:#6b7a90;font-size:13px}`;
  document.head.appendChild(css);
  el=document.createElement('div');el.id='azzBloq';el.hidden=true;document.body.appendChild(el);
  el.addEventListener('click',clique);
  el.addEventListener('input',ev=>{const c=ev.target.dataset.c;if(c==='motivo'){st.motivo=ev.target.value;const b=el.querySelector('.ir');if(b)b.disabled=!podeIr();}});
  el.addEventListener('change',ev=>{const c=ev.target.dataset.c;if(c==='dia'){st.dia=ev.target.value||hojeISO();st.sel=[];carregar();}if(c==='todo'){st.todo=ev.target.checked;st.sel=[];desenhar();}});
 }
 const podeIr=()=>st.motivo.trim().length>=3&&(st.todo||st.sel.length>0)&&!st.ocupado;
 async function carregar(){try{st.dados=await rpc('azz_ent_dia_vagas',{p_dia:st.dia});}catch(e){st.msg=e.message;}desenhar();}
 function desenhar(){
  const d=st.dados||{horas:[],bloqueios:[]};
  const foco=document.activeElement?.dataset?.c==='motivo';
  el.innerHTML=`<div class="bq">
   <h2>🔒 Bloquear horários <button class="x" data-a="fechar">✕ Fechar</button></h2>
   <p class="muted">Horário bloqueado some da agenda: ninguém consegue marcar entrega nele.</p>
   ${st.msg?`<div class="msg ${st.msgOk?'ok':''}">${esc(st.msg)}</div>`:''}
   <h3>1. Dia</h3><input type="date" data-c="dia" value="${esc(st.dia)}" min="${hojeISO()}">
   <label class="todo"><input type="checkbox" data-c="todo" ${st.todo?'checked':''}> Fechar o dia inteiro</label>
   ${st.todo?'':`<h3>2. Horários (toque para escolher)</h3><div class="hs">${d.horas.map(h=>{
     const on=st.sel.includes(h.hora);
     if(h.bloqueio)return `<button class="blq" disabled>🔒 ${h.hora}<small>${esc(h.bloqueio)}</small></button>`;
     if(h.cliente)return `<button disabled>${h.hora}<small>${esc(h.cliente)}</small></button>`;
     return `<button data-a="h" data-h="${h.hora}" class="${on?'on':''}">${on?'🔒 ':''}${h.hora}<small>${on?'bloquear':'livre'}</small></button>`;}).join('')||'<p class="muted">Carregando…</p>'}</div>`}
   <h3>${st.todo?'2':'3'}. Motivo (obrigatório)</h3>
   <textarea data-c="motivo" placeholder="Ex.: reunião com a fábrica, Levy de folga, feriado, evento na loja…">${esc(st.motivo)}</textarea>
   <button class="ir" data-a="ir" ${podeIr()?'':'disabled'}>🔒 Bloquear ${st.todo?'o dia inteiro':st.sel.length?st.sel.join(', '):''}</button>
   <h3>Horários bloqueados (de hoje em diante)</h3>
   <div class="lst">${d.bloqueios.map(b=>`<div class="it"><div><b>${dataBR(b.dia)} · ${b.hora?b.hora:'dia inteiro'}</b>${esc(b.motivo)}<br><small>por ${esc(b.por||'—')}</small></div><button data-a="des" data-id="${b.id}">Desbloquear</button></div>`).join('')||'<p class="muted">Nenhum horário bloqueado.</p>'}</div>
  </div>`;
  if(foco){const t=el.querySelector('textarea');if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length);}}
 }
 async function clique(ev){
  if(ev.target===el){fechar();return;}
  const b=ev.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a;
  if(a==='fechar')return fechar();
  if(a==='h'){const h=b.dataset.h;st.sel=st.sel.includes(h)?st.sel.filter(x=>x!==h):[...st.sel,h].sort();st.msg='';return desenhar();}
  if(a==='ir'){if(!podeIr())return;st.ocupado=true;b.disabled=true;
   try{await rpc('azz_ent_bloquear',{p_dia:st.dia,p_horas:st.todo?null:st.sel,p_motivo:st.motivo.trim()});st.msg='Bloqueado ✓ '+dataBR(st.dia)+' · '+(st.todo?'dia inteiro':st.sel.join(', '));st.msgOk=true;st.sel=[];st.motivo='';st.todo=false;}
   catch(e){st.msg=e.message;st.msgOk=false;}st.ocupado=false;return carregar();}
  if(a==='des'){if(!confirm('Desbloquear este horário? Ele volta a aparecer na agenda.'))return;
   try{await rpc('azz_ent_desbloquear',{p_id:b.dataset.id});st.msg='Desbloqueado ✓';st.msgOk=true;}catch(e){st.msg=e.message;st.msgOk=false;}return carregar();}
 }
 function abrir(){montar();st={dia:hojeISO(),sel:[],todo:false,motivo:'',dados:null,msg:'',ocupado:false};el.hidden=false;desenhar();carregar();}
 function fechar(){if(el)el.hidden=true;document.dispatchEvent(new Event('azz-bloqueios-fechou'));}
 window.azzBloqueios={abrir,fechar};
})();
