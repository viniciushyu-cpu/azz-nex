/* AZZ NEX · Vendas · 🎰 Desafio da semana + Roleta da sorte (05/12, ideia do gerente).
   Vendeu 4 carros na semana (segunda a sábado, pela data do pedido tirado) → ganha o direito de girar a roleta na tela do gerente.
   Roleta: 12 fatias — Kit churrasco só em 1 fatia; os outros brindes nas demais. Resultado fica em azz_roleta_giros
   (1 giro por vendedor por semana). Vendedor vê o "faltam X carros para girar a roleta" piscando na tela dele. */
'use strict';
const INICIO_DESAFIO='2026-11-30'; // desafio começou na semana de 30/11 (gerente)
(function(){
 const META=4;
 const PREMIOS=['🍺 Pack Heineken','🛢️ Barril de chopp Heineken','🧊 Garrafa térmica','🔊 Caixinha de som','🎧 Headphone','🔋 Power bank','💸 PIX R$ 100 na hora','🥩 Kit churrasco'];
 // 12 fatias, intercaladas; Kit churrasco aparece UMA vez só
 const FATIAS=['🍺 Pack Heineken','🔋 Power bank','💸 PIX R$ 100 na hora','🧊 Garrafa térmica','🎧 Headphone','🍺 Pack Heineken','🔊 Caixinha de som','💸 PIX R$ 100 na hora','🛢️ Barril de chopp Heineken','🔋 Power bank','🧊 Garrafa térmica','🥩 Kit churrasco'];
 const CORES=['#2758df','#f59e0b','#16a34a','#7c3aed','#0e7490','#dc2626','#2758df','#16a34a','#b45309','#f59e0b','#7c3aed','#111827'];
 const sa=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().trim();
 const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 function segunda(base){const d=new Date(base||Date.now());d.setHours(12,0,0,0);const w=(d.getDay()+6)%7;d.setDate(d.getDate()-w);return d;}
 function semana(offset){const s=segunda();s.setDate(s.getDate()+7*(offset||0));const f=new Date(s);f.setDate(f.getDate()+5);return {ini:iso(s),fim:iso(f),rot:`${iso(s).slice(8,10)}/${iso(s).slice(5,7)} a ${iso(f).slice(8,10)}/${iso(f).slice(5,7)}`};}
 const dataVenda=v=>String(v.data_venda||v.criado_em||'').slice(0,10);
 const daSemana=(v,s)=>!v.cancelada_em&&dataVenda(v)>=s.ini&&dataVenda(v)<=s.fim;
 window.AzzRoleta={META,PREMIOS,semana,daSemana,
  async pendentes(vendas,vend){const out=[];let gs=[];try{gs=(await api(`azz_roleta_giros?select=semana&vendedor=eq.${encodeURIComponent(vend)}&semana=gte.${semana(-6).ini}`))||[];}catch{}for(let o=-1;o>=-6;o--){const s=semana(o);if(s.ini<INICIO_DESAFIO)continue;const n=vendas.filter(v=>daSemana(v,s)).length;if(n>=META&&!gs.some(g=>g.semana===s.ini))out.push(s);}return out;},
  async giro(sem,vend){try{const r=await api(`azz_roleta_giros?select=premio,girado_em&semana=eq.${sem}&vendedor=eq.${encodeURIComponent(vend)}`);return r?.[0]||null;}catch{return null;}}};

 /* ---------------- tela do gerente: 🎰 Roleta ---------------- */
 const ger=()=>typeof papel==='function'&&papel()==='gerente';
 function dono(v){const n=sa(v.vendedor),p=n.split(/\s+/)[0],j=n.replace(/\s+/g,'');return (VENDEDORES||[]).find(x=>{const al=[sa(x.nome),...(x.apelidos||[]).map(sa)];return al.includes(n)||al.includes(p)||al.includes(j);});}
 let off=0,giros=[],girando=false,ang=0,sel=null;
 async function carregar(){const s=semana(off);try{giros=(await api(`azz_roleta_giros?select=vendedor,premio,girado_em&semana=eq.${s.ini}`))||[];}catch{giros=[];}}
 let pend=[];
 async function carregarPendentes(){
  pend=[];const ini=semana(-6).ini;let gs=[];try{gs=(await api(`azz_roleta_giros?select=semana,vendedor&semana=gte.${ini}`))||[];}catch{}
  for(let o=-1;o>=-6;o--){const s=semana(o);if(s.ini<INICIO_DESAFIO)continue;const m=new Map();
   for(const v of VENDAS){if(!daSemana(v,s))continue;const d=dono(v);if(d)m.set(d.nome,(m.get(d.nome)||0)+1);}
   for(const [nome,n] of m)if(n>=META&&!gs.some(g=>g.semana===s.ini&&g.vendedor===nome))pend.push({nome,n,off:o,rot:s.rot});}
 }
 function placar(){
  const s=semana(off);const m=new Map((VENDEDORES||[]).map(x=>[x.nome,0]));
  for(const v of VENDAS){if(!daSemana(v,s))continue;const d=dono(v);if(d)m.set(d.nome,(m.get(d.nome)||0)+1);}
  return [...m.entries()].map(([nome,n])=>({nome,n,giro:giros.find(g=>g.vendedor===nome)})).sort((a,b)=>b.n-a.n||a.nome.localeCompare(b.nome));
 }
 function roda(){
  const n=FATIAS.length,r=150,c=160;let svg=`<svg viewBox="0 0 320 320" class="rlRoda" style="transform:rotate(${ang}deg)">`;
  FATIAS.forEach((p,i)=>{const a0=(i/n)*2*Math.PI-Math.PI/2,a1=((i+1)/n)*2*Math.PI-Math.PI/2;
   const x0=c+r*Math.cos(a0),y0=c+r*Math.sin(a0),x1=c+r*Math.cos(a1),y1=c+r*Math.sin(a1);
   const am=(a0+a1)/2,tx=c+r*0.62*Math.cos(am),ty=c+r*0.62*Math.sin(am),deg=am*180/Math.PI;
   const [ic,...resto]=p.split(' ');
   svg+=`<path d="M${c},${c} L${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1} Z" fill="${CORES[i]}" stroke="#fff" stroke-width="2"/>
    <g transform="translate(${tx},${ty}) rotate(${deg+90})"><text text-anchor="middle" font-size="20" y="-4">${ic}</text><text text-anchor="middle" font-size="8.5" fill="#fff" font-weight="700" y="10">${esc(resto.join(' ').replace('Heineken','').replace('na hora','').trim().slice(0,16))}</text></g>`;});
  return svg+`<circle cx="${c}" cy="${c}" r="20" fill="#fff" stroke="#16324f" stroke-width="3"/><text x="${c}" y="${c+6}" text-anchor="middle" font-size="16">🎰</text></svg>`;
 }
 function pintar(){
  const d=document.getElementById('dlgRoleta');if(!d)return;const s=semana(off);const pl=placar();
  d.classList.toggle('rlFull',!!sel);
  if(sel){d.innerHTML=`<div class="rlTela"><button class="rlVoltar" data-rl="sair" ${girando?'disabled':''} title="Voltar para Vendas">←</button>
   <h1>🎰 ${esc(sel)}</h1><p>bateu ${META} carros na semana ${s.rot} — boa sorte!</p>
   <div class="rlSeta">▼</div>${roda()}
   <button class="rlGirar" data-rl="girar" ${girando?'disabled':''}>${girando?'Girando…':'🎰 GIRAR!'}</button>
   <div id="rlRes" class="rlRes"></div></div>`;return;}
  d.innerHTML=`<div class="dlg-head"><h2>🎰 Roleta da sorte · semana ${s.rot}</h2><span><button class="mini" data-rl="ant">◀ semana</button> <button class="mini" data-rl="prox" ${off>=0?'disabled':''}>semana ▶</button> <button class="mini" data-rlx>Fechar</button></span></div>
  <div class="rlCorpo"><div class="rlEsq">
   ${pend.length?`<div class="rlPend"><b>⏳ Bateram 4 e ainda não giraram</b>${pend.map(p=>`<div class="rlVend ok"><div><b>${esc(p.nome)}</b> <span class="rlN">${p.n}/${META}</span><br><small>semana ${p.rot}</small></div><button class="btn primary" data-rl="pendGirar" data-v="${esc(p.nome)}" data-off="${p.off}">Girar</button></div>`).join('')}</div>`:''}
   <p class="sub">Quem vende <b>${META} carros</b> na semana (segunda a sábado, pela data do pedido tirado) gira a roleta 1 vez. <b>Não acumula</b>: zera toda segunda. Venda cancelada sai da conta (se cair abaixo de 4, perde).</p>
   ${pl.map(r=>{const ok=r.n>=META;return `<div class="rlVend ${ok?'ok':''} ${sel===r.nome?'sel':''}"><div><b>${esc(r.nome)}</b> <span class="rlN">${r.n}/${META}</span>${r.giro?`<br><small>🎁 Ganhou: <b>${esc(r.giro.premio)}</b></small>`:ok?'<br><small>✅ Pode girar!</small>':`<br><small>falta${META-r.n>1?'m':''} ${META-r.n}</small>`}</div>
    ${ok&&!r.giro?`<button class="btn primary" data-rl="escolher" data-v="${esc(r.nome)}">${sel===r.nome?'Selecionado':'Girar'}</button>`:r.giro?`<button class="mini" data-rl="desfazer" data-v="${esc(r.nome)}" title="Apagar o giro (ex.: teste)">desfazer</button>`:''}</div>`;}).join('')}
   <p class="sub" style="margin-top:10px">Prêmios: ${PREMIOS.map(esc).join(' · ')}. O <b>Kit churrasco</b> está em só 1 das 12 fatias.</p>
  </div><div class="rlDir">
   <div class="rlSeta">▼</div>${roda()}
   <button class="rlGirar" data-rl="girar" ${sel&&!girando?'':'disabled'}>${girando?'Girando…':sel?'🎰 GIRAR para '+esc(sel):'Escolha um vendedor que bateu 4'}</button>
   <div id="rlRes" class="rlRes"></div>
  </div></div>`;
 }
 async function abrir(){
  let d=document.getElementById('dlgRoleta');
  if(!d){d=document.createElement('dialog');d.id='dlgRoleta';document.body.appendChild(d);
   d.addEventListener('close',()=>{sel=null;d.classList.remove('rlFull');});
   d.addEventListener('click',async e=>{
    if(girando)return;
    if(e.target===d||e.target.closest('[data-rlx]'))return d.close();
    const b=e.target.closest('[data-rl]');if(!b)return;const a=b.dataset.rl;
    if(a==='ant'||a==='prox'){off+=a==='ant'?-1:1;sel=null;await carregar();return pintar();}
    if(a==='escolher'){sel=b.dataset.v;return pintar();}
    if(a==='pendGirar'){off=+b.dataset.off;await carregar();sel=b.dataset.v;return pintar();}
    if(a==='voltar'){sel=null;return pintar();}
    if(a==='sair'){sel=null;d.classList.remove('rlFull');d.close();return;}
    if(a==='desfazer'){if(!confirm('Apagar o giro de '+b.dataset.v+' nesta semana?'))return;try{await api(`azz_roleta_giros?semana=eq.${semana(off).ini}&vendedor=eq.${encodeURIComponent(b.dataset.v)}`,{method:'DELETE',prefer:'return=minimal'});}catch(err){aviso(err.message,true);}await carregar();return pintar();}
    if(a==='girar')girar();
   });}
  off=0;sel=null;await Promise.all([carregar(),carregarPendentes()]);pintar();if(!d.open)d.showModal();
 }
 async function girar(){
  if(!sel||girando)return;const quem=sel,s=semana(off);
  const n=FATIAS.length,rnd=new Uint32Array(1);crypto.getRandomValues(rnd);const idx=rnd[0]%n;
  const premio=FATIAS[idx];
  // fatia idx vai parar embaixo da seta (topo): centro da fatia em (idx+0.5)/n*360 a partir do topo
  const alvo=360-((idx+0.5)/n)*360;
  const atual=((ang%360)+360)%360;
  ang=ang-atual+360*6+alvo+(Math.random()-0.5)*(360/n)*0.6;
  girando=true;{const svg=document.querySelector('#dlgRoleta .rlRoda');if(svg)svg.style.transform=`rotate(${ang}deg)`;const bt=document.querySelector('#dlgRoleta .rlGirar');if(bt){bt.disabled=true;bt.textContent='Girando…';}}
  try{await api('azz_roleta_giros',{method:'POST',body:{semana:s.ini,vendedor:quem,premio},prefer:'return=minimal'});}
  catch(err){girando=false;aviso('Não salvou o giro: '+err.message,true);await carregar();return pintar();}
  setTimeout(async()=>{girando=false;await carregar();await carregarPendentes();const r=document.getElementById('rlRes');if(r){r.innerHTML=`🎉 <b>PARABÉNS, ${esc(quem)}!</b><br>Você ganhou<br><span>${esc(premio)}</span>`;r.classList.add('on');}confete();const g=document.querySelector('#dlgRoleta .rlGirar');if(g){g.textContent='✅ Prêmio registrado';g.disabled=true;}const v=document.querySelector('#dlgRoleta .rlVoltar');if(v)v.disabled=false;},5200);
 }
 function confete(){
  const d=document.getElementById('dlgRoleta');if(!d)return;
  const c=document.createElement('canvas');c.className='rlConfete';d.appendChild(c);
  const W=c.width=d.clientWidth,H=c.height=d.clientHeight,x=c.getContext('2d');
  const cores=['#f59e0b','#dc2626','#16a34a','#2758df','#7c3aed','#facc15','#ec4899','#ffffff'];
  const ps=[];const solta=(n,ox)=>{for(let i=0;i<n;i++)ps.push({x:ox??Math.random()*W,y:ox==null?-20-Math.random()*H*0.3:H*0.55,vx:(Math.random()-0.5)*(ox==null?3:14),vy:ox==null?2+Math.random()*3:-(8+Math.random()*10),r:4+Math.random()*6,a:Math.random()*6.28,va:(Math.random()-0.5)*0.3,c:cores[i%cores.length],f:Math.random()<0.5});};
  solta(160);solta(90,W*0.15);solta(90,W*0.85);setTimeout(()=>{solta(140);solta(80,W*0.5);},1200);
  const fim=Date.now()+7000;
  (function q(){x.clearRect(0,0,W,H);for(const p of ps){p.vy+=0.12;p.vx*=0.99;p.x+=p.vx;p.y+=p.vy;p.a+=p.va;x.save();x.translate(p.x,p.y);x.rotate(p.a);x.fillStyle=p.c;if(p.f)x.fillRect(-p.r,-p.r/2,p.r*2,p.r);else{x.beginPath();x.arc(0,0,p.r/1.6,0,6.28);x.fill();}x.restore();}
   if(Date.now()<fim)requestAnimationFrame(q);else c.remove();})();
 }
 function botao(){
  const l=document.getElementById('btnLancar');if(!l)return;
  let b=document.getElementById('btnRoleta');
  if(!b){b=document.createElement('button');b.id='btnRoleta';b.className='btn';b.type='button';b.textContent='🎰 Roleta';b.onclick=abrir;l.before(b);}
  b.hidden=!ger();
 }
 setInterval(botao,1500);
 const st=document.createElement('style');st.textContent=`
 #dlgRoleta{width:min(980px,97vw);max-height:94vh;padding:0;border:0;border-radius:18px}#dlgRoleta .dlg-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
 .rlCorpo{display:grid;grid-template-columns:1fr 400px;gap:18px;padding:14px 20px 22px;overflow:auto;max-height:calc(94vh - 70px)}@media(max-width:820px){.rlCorpo{grid-template-columns:1fr}}
 .rlVend{display:flex;justify-content:space-between;align-items:center;gap:10px;border:1px solid #e4e9f1;border-radius:12px;padding:9px 12px;margin:6px 0}
 .rlVend.ok{border:2px solid #16a34a;background:#f0fdf4}.rlVend.sel{box-shadow:0 0 0 3px #f59e0b}.rlN{background:#16324f;color:#fff;border-radius:999px;padding:1px 9px;font-weight:900;font-size:12px}
 .rlDir{text-align:center;position:relative}.rlSeta{font-size:34px;color:#dc2626;line-height:1;margin-bottom:-12px;position:relative;z-index:2}
 .rlRoda{width:min(360px,86vw);transition:transform 5s cubic-bezier(.12,.75,.12,1);filter:drop-shadow(0 8px 20px rgba(0,0,0,.25))}
 .rlGirar{display:block;width:100%;margin-top:12px;border:0;border-radius:14px;background:#dc2626;color:#fff;font:inherit;font-weight:900;font-size:20px;padding:14px;cursor:pointer}.rlGirar:disabled{background:#9ca3af;cursor:default}
 .rlRes{margin-top:12px;font-size:18px;min-height:1em}.rlRes.on{background:#fff7d6;border:2px solid #f59e0b;border-radius:14px;padding:12px;animation:rlPop .5s}.rlRes span{font-size:26px;font-weight:900}
 #dlgRoleta.rlFull{width:100vw;height:100vh;max-width:100vw;max-height:100vh;margin:0;border-radius:0;background:radial-gradient(circle at center,#1e3a8a,#0b1220)}
 .rlTela{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:#fff;text-align:center;position:relative;padding:10px}
 .rlTela h1{margin:0;font-size:clamp(28px,4vw,48px)}.rlTela p{margin:0 0 6px;color:#c7d2fe;font-size:18px}
 .rlTela .rlRoda{width:min(62vh,86vw)}.rlTela .rlSeta{font-size:48px;margin-bottom:-18px}
 .rlTela .rlGirar{width:min(420px,86vw);font-size:26px;padding:16px}.rlTela .rlRes{color:#16324f;font-size:22px;min-width:min(420px,86vw)}
 .rlVoltar{position:absolute;top:16px;left:16px;z-index:10;width:56px;height:56px;border-radius:50%;border:0;background:#fff;color:#16324f;font-size:30px;font-weight:900;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35)}.rlVoltar:disabled{opacity:.35;cursor:default}
 .rlConfete{position:absolute;inset:0;pointer-events:none;z-index:5}
 .rlTela .rlRes.on{font-size:26px;line-height:1.3}.rlTela .rlRes.on span{font-size:40px}
 .rlPend{background:#fff7d6;border:2px solid #f59e0b;border-radius:12px;padding:8px 10px;margin-bottom:10px}
 @keyframes rlPop{0%{transform:scale(.6)}80%{transform:scale(1.08)}100%{transform:scale(1)}}`;
 document.head.appendChild(st);
})();
