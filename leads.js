/* AZZ NEX · Faixa "Lead novo no bolsão" (Syonet)
   Lê azz_leads_bolsao_ver a cada 30 s (o vigia na aba do Syonet grava a lista). Mostra para gerente, vendedores,
   aprendiz e recepção. Montadora = urgente (vermelho forte). Som + aviso do computador quando entra lead novo. */
(function(){
 if(window.__azzLeads)return; window.__azzLeads=true;
 const EMB=new URLSearchParams(location.search).has('embed')&&window.parent!==window;
 if(EMB)return;                                   // dentro do painel quem mostra é o painel
 const SB={url:"https://zepmdwaeckmwhdpbopsj.supabase.co",key:"sb_publishable_oTcZhdU1_ue3-rS6ZR0ibQ_gFH3l_5x"};
 const SESS_KEY="azz-nex-sessao-unica", SYONET="https://azzurra.syonet.com/portal/acessaSistema.do#/centralLeads.do";
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 let vistos=null, dados=null, aberto=false, ctx=null, tituloOrig=document.title, pisca=null;
 const CSS=`#azzLeads{position:fixed;left:0;right:0;top:0;z-index:8500;font-family:inherit}
#azzLeads .lf{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:#dc2626;color:#fff;padding:9px 14px;font-weight:800;font-size:15px;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer}
#azzLeads .lf.mont{background:#991b1b;animation:azzLp 1s infinite}
#azzLeads .lf.vig{background:#6b7280;font-size:13px;font-weight:700;padding:6px 14px}
@keyframes azzLp{50%{background:#dc2626}}
#azzLeads .lf .tx{flex:1 1 260px}
#azzLeads .lf a,#azzLeads .lf button{background:#fff;color:#b91c1c;border:0;border-radius:9px;padding:7px 12px;font-weight:900;font-size:14px;text-decoration:none;cursor:pointer;white-space:nowrap}
#azzLeads .lf button.sec{background:rgba(255,255,255,.18);color:#fff}
#azzLeads .ll{background:#fff;border-bottom:2px solid #dc2626;max-height:50vh;overflow:auto;box-shadow:0 8px 20px rgba(0,0,0,.18)}
#azzLeads .li{display:flex;gap:10px;align-items:center;padding:9px 14px;border-top:1px solid #f1d4d4;color:#16324f;font-size:14px}
#azzLeads .li b{font-size:15px}#azzLeads .li small{color:#5b6b82}
#azzLeads .tag{border-radius:6px;padding:2px 7px;font-size:11px;font-weight:900;background:#e8eefc;color:#2758df}
#azzLeads .tag.m{background:#dc2626;color:#fff}
#azzLeads .lf.op{background:#c2410c;animation:azzOp 1s infinite}#azzLeads .lf.opm{background:#0f766e}
@keyframes azzOp{50%{background:#f97316}}
#azzLeads .lf.op button,#azzLeads .lf.opm button{color:#9a3412}#azzLeads .lf.opm button{color:#0f766e}#azzLeads .lf.opm a{color:#0f766e}
body.azzComLeads{padding-top:var(--azzLeadsH,46px)!important}`;
 /* 22/12 gerente: 🔧 oportunidade da oficina (cliente aceitou avaliação) pisca para os vendedores como o lead do Syonet → ✋ Pegar → WhatsApp → ✅ Avaliei / ✕ Não quis */
 let oport=null, opVistos=null;
 function sess(){try{return JSON.parse(localStorage.getItem(SESS_KEY));}catch(e){return null;}}
 async function rpc(){
  const s=sess(); if(!s||!s.access_token||(s.expires_at||0)<Date.now()) return null;   // quem renova o login é a própria tela
  const r=await fetch(SB.url+"/rest/v1/rpc/azz_leads_bolsao_ver",{method:"POST",headers:{apikey:SB.key,Authorization:"Bearer "+s.access_token,"Content-Type":"application/json"},body:"{}"});
  return r.ok?r.json():null;
 }
 async function rpcN(n,a){const s=sess();if(!s||!s.access_token||(s.expires_at||0)<Date.now())return null;
  const r=await fetch(SB.url+'/rest/v1/rpc/'+n,{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+s.access_token,'Content-Type':'application/json'},body:JSON.stringify(a||{})});
  const t=await r.text();let j=null;try{j=t?JSON.parse(t):null;}catch(e){}if(!r.ok)throw new Error(j&&j.message||'Não deu certo.');return j;}
 const fone=t=>{const d=String(t||'').replace(/\D/g,'');return d.length===11?`(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}`:d;};
 function htmlOport(){
  if(!oport||oport.papel!=='vendedor')return '';const it=oport.itens||[];
  const ab=it.filter(o=>!o.pego_por),mi=it.filter(o=>o.pego_por&&o.pego_por===oport.eu&&!o.resultado);
  const carro=o=>[o.modelo,o.ano,o.placa].filter(Boolean).join(' · ');
  return ab.slice(0,3).map(o=>`<div class="lf op"><span class="tx">🔧 OPORTUNIDADE DA OFICINA${o.destino?' · <u>para você</u>':''} · ${esc(o.cliente)}${carro(o)?' · '+esc(carro(o)):''} · aceitou avaliar o carro · há ${ha(o.criado_em)}</span><button data-op="pegar" data-id="${o.id}">✋ Pegar cliente</button></div>`).join('')
   +mi.map(o=>`<div class="lf opm"><span class="tx">🔧 Seu cliente da oficina: ${esc(o.cliente)}${carro(o)?' · '+esc(carro(o)):''} · ${esc(fone(o.telefone))}</span><a href="https://wa.me/55${String(o.telefone||'').replace(/\D/g,'').replace(/^55/,'')}" target="_blank" rel="noopener">💬 WhatsApp</a><button data-op="avaliado" data-id="${o.id}">✅ Avaliei</button><button data-op="sem_interesse" data-id="${o.id}" class="sec">✕ Não quis</button></div>`).join('');
 }
 const mont=l=>/montadora/i.test(l.central||'');
 const ha=d=>{const m=Math.max(0,Math.round((Date.now()-new Date(d))/60000));return m<60?m+' min':Math.floor(m/60)+'h'+String(m%60).padStart(2,'0');};
 const curto=n=>{const p=String(n||'').trim().split(/\s+/);return p.length>1?p[0]+' '+p[p.length-1]:p[0]||'';};
 function bip(){try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();[0,.25,.5].forEach(t=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=880;o.connect(g);g.connect(ctx.destination);g.gain.setValueAtTime(.25,ctx.currentTime+t);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+t+.2);o.start(ctx.currentTime+t);o.stop(ctx.currentTime+t+.22);});}catch(e){}}
 document.addEventListener('click',()=>{try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();ctx.resume&&ctx.resume();}catch(e){}},{once:true});
 function avisar(novos){
  bip();
  const m=novos.some(mont), t=(m?'🚨 MONTADORA · ':'🔴 ')+'Lead novo no bolsão';
  try{ if(window.Notification&&Notification.permission==='granted'){ const n=new Notification(t,{body:novos.map(l=>curto(l.cliente)+' · '+(l.origem||'')).join('\n'),requireInteraction:m}); n.onclick=()=>{window.focus();window.open(SYONET,'_blank');n.close();}; } }catch(e){}
  if(document.hidden&&!pisca){ let f=0; pisca=setInterval(()=>{document.title=(f++%2)?tituloOrig:t;},1000); }
 }
 document.addEventListener('visibilitychange',()=>{ if(!document.hidden&&pisca){clearInterval(pisca);pisca=null;document.title=tituloOrig;} });
 function pinta(){
  let box=document.getElementById('azzLeads');
  const leads=dados?.leads||[]; const gerente=dados?.papel==='gerente';
  // aviso do vigia só no horário da loja (seg–sex 8h–18h30; gerente 06/12: à noite e no fim de semana atrapalhava)
  const agora=new Date(), hm=agora.getHours()*60+agora.getMinutes(), util=agora.getDay()>=1&&agora.getDay()<=5&&hm>=480&&hm<=1110;
  const parado=gerente&&util&&(!dados.vigia_em||Date.now()-new Date(dados.vigia_em)>5*60000||dados.vigia_situacao!=='ok');
  const op=htmlOport();
  if(!leads.length&&!parado&&!op){ box?.remove(); document.body.classList.remove('azzComLeads'); return; }
  if(!box){ box=document.createElement('div'); box.id='azzLeads'; document.body.appendChild(box);
   box.addEventListener('click',e=>{
    if(e.target.closest('a'))return;
    const b=e.target.closest('button'); if(b&&b.dataset.op){ e.stopPropagation(); acaoOp(b); return; } if(b&&b.dataset.l==='notif'){ e.stopPropagation(); Notification.requestPermission().then(pinta); return; }
    if(e.target.closest('.lf')&&!e.target.closest('.lf.vig')){ aberto=!aberto; pinta(); } }); }
  let h=op;
  if(leads.length){
   const m=leads.filter(mont).length, prim=leads[0];
   const tx=leads.length===1?`${mont(prim)?'🚨 MONTADORA — URGENTE · ':'🔴 Lead novo no bolsão · '}${esc(curto(prim.cliente))} · ${esc(prim.origem||'')} · há ${ha(prim.incluso_em)}`
     :`${m?'🚨 ':'🔴 '}${leads.length} leads no bolsão${m?` · <u>${m} MONTADORA — URGENTE</u>`:''} · o mais antigo há ${ha(prim.incluso_em)}`;
   const pedeNotif=window.Notification&&Notification.permission==='default';
   h+=`<div class="lf ${m?'mont':''}"><span class="tx">${tx} <small style="font-weight:600;opacity:.85">${aberto?'▲':'▼ ver'}</small></span>${pedeNotif?'<button class="sec" data-l="notif">🔔 Avisar no computador</button>':''}<a href="${SYONET}" target="_blank" rel="noopener">Abrir Syonet e pegar ▸</a></div>`;
   if(aberto) h+=`<div class="ll">${leads.map(l=>`<div class="li"><span class="tag ${mont(l)?'m':''}">${mont(l)?'MONTADORA':esc((l.central||'').replace(/^Central\s+/i,''))}</span><div style="flex:1"><b>${esc(l.cliente)}</b> · ${esc(l.origem||'')}<br><small>Evento ${esc(l.evento)} · entrou há ${ha(l.incluso_em)}</small></div></div>`).join('')}</div>`;
  }
  if(parado) h+=`<div class="lf vig">⚠ Vigia do Syonet parado${dados.vigia_em?' desde '+new Date(dados.vigia_em).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):''} — no PC da loja, abra Syonet → Central de Leads e clique no favorito 👁 Vigia AZZ NEX.</div>`;
  box.innerHTML=h; document.body.classList.add('azzComLeads');
  document.body.style.setProperty('--azzLeadsH',([...box.querySelectorAll('.lf')].reduce((t,x)=>t+x.offsetHeight,0)||40)+'px');
 }
 async function acaoOp(b){
  const id=+b.dataset.id,a=b.dataset.op;b.disabled=true;
  try{ if(a==='pegar'){const r=await rpcN('azz_oport_pegar',{p_id:id});alert('✅ Cliente é seu: '+(r&&r.cliente||'')+'\nTelefone: '+fone(r&&r.telefone)+'\nChame no WhatsApp e marque ✅ Avaliei quando fizer a avaliação.');}
   else{let obs=null;if(a==='sem_interesse'){obs=prompt('Por que não quis? (opcional)');if(obs===null){b.disabled=false;return;}}await rpcN('azz_oport_resultado',{p_id:id,p_resultado:a,p_obs:obs});}
  }catch(err){alert(err.message);}
  await cicloOp();
 }
 async function cicloOp(){
  try{ const r=await rpcN('azz_oport_lista'); if(!r)return; oport=r;
   if(r.papel==='vendedor'){const ab=(r.itens||[]).filter(o=>!o.pego_por).map(o=>o.id);if(opVistos&&ab.some(i=>!opVistos.has(i)))bip();opVistos=new Set(ab);}
   pinta();
  }catch(e){}
 }
 async function ciclo(){
  try{ const r=await rpc(); if(!r)return; dados=r;
   const ids=new Set((r.leads||[]).map(l=>String(l.evento)));
   if(vistos){ const novos=(r.leads||[]).filter(l=>!vistos.has(String(l.evento))); if(novos.length) avisar(novos); }
   vistos=ids; pinta();
  }catch(e){}
 }
 const st=document.createElement('style'); st.textContent=CSS; document.head.appendChild(st);
 ciclo(); setInterval(ciclo,30000); cicloOp(); setInterval(cicloOp,30000); setInterval(()=>{ if(dados?.leads?.length) pinta(); },60000);
})();
