/* AZZ NEX · Tela do vendedor (v1 — 05/12/2026)
   Simples, para celular e computador: meus números do mês, meus carros vendidos (situação, nota, chegada,
   entrega e etapas), tabela de preços e preço no site. Dados só do próprio vendedor (RPC azz_vendedor_painel).
   Carro da troca para receber aparece no topo (troca.js). */
'use strict';
(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const SITE='https://www.azzurrarenault.com.br/azzurra-renault-caxias';
 const MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
 const DS=['dom','seg','ter','qua','qui','sex','sáb'];
 function sessao(){try{return JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');}catch{return null;}}
 async function tok(){let s=sessao();if(s?.expires_at&&Date.now()>s.expires_at-60000&&typeof operacional!=='undefined'){try{await operacional.capacidades({force:true});}catch{}s=sessao()||s;}if(!s?.access_token)throw Error('Entre de novo no AZZ NEX.');return s.access_token;}
 async function req(caminho,{method='GET',body=null}={}){
  const r=await fetch(AZZ_CONFIG.url+caminho,{method,headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+await tok(),'Content-Type':'application/json'},body:body?JSON.stringify(body):null});
  const t=await r.text();let j=null;try{j=t?JSON.parse(t):null;}catch{}
  if(!r.ok)throw Error(j?.message||j?.error||'Não deu certo. Confira a internet e tente de novo.');return j;
 }
 const ehVendedor=()=>{try{return document.getElementById('role')?.value==='vendedor'&&operacional.identidade().funcao==='vendedor';}catch{return false;}};
 let D=null,carregando=false,erro='',busca='',previa=null,tabelaEm=null;
 const hojeISO=()=>new Date(Date.now()-3*3600e3).toISOString().slice(0,10);
 function diaBR(iso){if(!iso)return '';const [a,m,d]=iso.split('-').map(Number);const w=new Date(Date.UTC(a,m-1,d)).getUTCDay();const h=hojeISO();const am=new Date(Date.UTC(...h.split('-').map((x,i)=>i===1?x-1:+x))+864e5).toISOString().slice(0,10);return (iso===h?'Hoje':iso===am?'Amanhã':DS[w])+' '+String(d).padStart(2,'0')+'/'+String(m).padStart(2,'0');}
 const primeiro=n=>{const p=String(n||'').trim().split(/\s+/)[0]||'';return p?p.charAt(0).toUpperCase()+p.slice(1).toLowerCase():'';};
 const titulo=s=>String(s||'').toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());
 async function carregar(){
  if(carregando)return;carregando=true;desenhar();
  try{
   const [d,t]=await Promise.all([req('/rest/v1/rpc/azz_vendedor_painel',{method:'POST',body:previa?{p_vendedor:previa}:{}}),req('/rest/v1/vendas_tabela_precos?select=enviado_em&order=id.desc&limit=1').catch(()=>[])]);
   D=d;tabelaEm=t?.[0]?.enviado_em||null;erro='';
  }catch(e){erro=e.message;}
  carregando=false;desenhar();
 }
 function pill(sit){const s=String(sit||'').toUpperCase();const cor=s==='FAT'||s==='REFAT'?['#dcfce7','#166534']:s==='VNF'?['#fef3c7','#92400e']:['#e5e7eb','#374151'];return `<span class="vdPill" style="background:${cor[0]};color:${cor[1]}">${esc(s||'—')}</span>`;}
 function etapas(e){
  if(!e)return '';
  const passos=[['1','Agendado',true],['2','Acessórios',!e.tem_acess||e.acess],['3','Preparação',e.prep],['4','Entrega',e.entregue]];
  return `<div class="vdEtapas">${passos.map(([n,t,ok])=>`<span title="${t}" style="background:${ok?'#16a34a':'#e2aa34'}">${n}</span>`).join('')}<small>${e.entregue?'Entregue':e.etapa==='pronto'?'Liberado p/ entrega':!e.prep?'Aguardando preparação':e.tem_acess&&!e.acess?'Falta acessório':'Em andamento'}</small></div>`;
 }
 function carroTxt(c){
  if(c.saida)return `<span style="color:#475569">Saiu · ${esc(c.saida)}</span>`;
  if(c.na_loja)return `<span style="color:#166534;font-weight:700">Na loja</span>`;
  return `<span style="color:#92400e;font-weight:700">${c.tem_carro?'A caminho':'Vindo do galpão'}</span>`;
 }
 function cartao(c){
  const e=c.entrega;
  const nota=c.nf_storage?`<button class="vdMini" data-v="nota" data-nf="${esc(c.nf_storage)}" data-nome="NF ${esc(c.nf_numero||'')} - ${esc(c.cliente||'')}">📄 NF ${esc(c.nf_numero||'')}</button>`:c.nf_numero?`<span class="vdMuted">NF ${esc(c.nf_numero)}</span>`:`<span class="vdMuted">${c.holmes?'✓ Holmes enviado':'Aguardando faturar'}</span>`;
  const ent=e?(e.entregue?`<b>Entregue</b> ${esc(diaBR(e.dia))}`:`📅 <b>${esc(diaBR(e.dia))} · ${esc(e.hora||'')}</b>`):c.na_loja?'<span class="vdMuted">Sem entrega agendada</span>':'<span class="vdMuted">Agenda quando chegar</span>';
  return `<div class="vdCard"><div class="vdTop"><div><div class="vdCli">${esc(titulo(c.cliente)||'—')}</div><div class="vdMuted">Pedido ${esc(c.pedido||'—')} · ${esc(titulo(c.modelo))}${c.cor?' · '+esc(titulo(c.cor)):''}${c.chassi?' · <b>'+esc(c.chassi)+'</b>':''}</div></div>${pill(c.situacao)}</div>
   <div class="vdLinha"><span>🚗 ${carroTxt(c)}</span><span>${nota}</span></div>
   <div class="vdLinha"><span>${ent}</span></div>${e?etapas(e):''}</div>`;
 }
 function desenhar(){
  const box=document.getElementById('vendApp');if(!box)return;box.dataset.ok='1';
  if(!D){box.innerHTML=erro?`<div class="vdAviso">${esc(erro)} <button class="vdMini" data-v="recarregar">Tentar de novo</button></div>`:'<p class="vdMuted" style="padding:20px">Carregando sua área…</p>';return;}
  const [a,m]=String(D.mes).split('-').map(Number);
  const nome=primeiro(D.nome||D.vendedor||'');
  if(!D.vendedor){box.innerHTML=`<div class="vdAviso">Seu login ainda não está ligado a um vendedor da planilha. Peça ao Vinicius para conferir.</div>`;return;}
  const meta=D.meta_loja||0,lf=D.loja_faturados||0,pct=meta?Math.min(100,Math.round(lf*100/meta)):0;
  const visto=localStorage.getItem('azz-vd-tabela-vista')||'';const nova=tabelaEm&&tabelaEm>visto;
  const q=busca.trim().toLowerCase();
  const lista=(D.carros||[]).filter(c=>!q||[c.cliente,c.pedido,c.chassi,c.modelo].some(x=>String(x||'').toLowerCase().includes(q)));
  const meses=(D.meses||[]).map(x=>{const [aa,mm]=x.mes.split('-').map(Number);return `<div class="vdMes"><b>${x.faturados}</b><span>${MESES[mm-1].slice(0,3)}</span></div>`;}).join('');
  box.innerHTML=`${erro?`<div class="vdAviso">${esc(erro)}</div>`:''}
  <div class="vdHead"><div><small>MINHA ÁREA${previa?' · prévia do gerente':''}</small><h1>Olá, ${esc(nome)}</h1><p class="vdMuted">${MESES[m-1]} de ${a} · suas vendas e entregas</p></div><button class="vdMini" data-v="recarregar">${carregando?'Atualizando…':'↻ Atualizar'}</button></div>
  <div class="vdKpis">
   <div class="vdKpi"><span>Vendidos no mês</span><b>${D.vendidos||0}</b></div>
   <div class="vdKpi"><span>Faturados no mês</span><b>${D.faturados||0}</b></div>
   <div class="vdKpi vdLoja"><span>Loja · faturados / meta</span><b>${lf}${meta?' / '+meta:''}</b>${meta?`<div class="vdBar"><i style="width:${pct}%"></i></div>`:''}</div>
   ${meses?`<div class="vdKpi"><span>Faturados · 3 meses</span><div class="vdMeses">${meses}</div></div>`:''}
  </div>
  <div class="vdAcoes">
   <button class="vdAcao" style="background:#16a34a" data-v="tabela">${nova?'<em>NOVA</em>':''}🖨 Tabela de preços<small>${tabelaEm?'Atualizada '+new Date(tabelaEm).toLocaleDateString('pt-BR'):'Ver e imprimir'}</small></button>
   <a class="vdAcao" style="background:#fff;color:#16243a;border:2px solid #2f5fd0" href="${SITE}" target="_blank" rel="noopener">🌐 Preço no site<small style="color:#5b6b82">Link para mandar ao cliente</small></a>
   <button class="vdAcao" style="background:#0f1e36" data-v="site">📤 Enviar link do site<small>Pelo WhatsApp</small></button>
  </div>
  <section class="vdSec"><div class="vdSecHead"><h2>Meus carros vendidos</h2><input class="vdBusca" data-v="busca" placeholder="Cliente, pedido ou chassi" value="${esc(busca)}"></div>
   ${lista.length?lista.map(cartao).join(''):`<p class="vdMuted" style="padding:8px 2px">${q?'Nada encontrado.':'Nenhuma venda neste mês ainda. Bora vender! 🚀'}</p>`}
  </section>
  <p class="vdMuted" style="text-align:center;font-size:12px;margin-top:18px">Em breve aqui: lançar venda pelo pedido, agendar entrega, premiação do mês, leads do Syonet e campanha.</p>`;
  if(busca&&document.activeElement?.dataset?.v!=='busca'){const i=box.querySelector('[data-v="busca"]');if(i&&box.dataset.foco){i.focus();i.setSelectionRange(i.value.length,i.value.length);}}
 }
 async function abrirNota(b){
  try{const j=await req('/storage/v1/object/sign/azz-nex-vendas-notas/'+b.dataset.nf.split('/').map(encodeURIComponent).join('/'),{method:'POST',body:{expiresIn:3600}});
   window.open(AZZ_CONFIG.url+'/storage/v1'+j.signedURL,'_blank','noopener');}catch(e){erro=e.message;desenhar();}
 }
 function abrirTabela(){
  // tabela-precos.js usa api() e papel() da página de Vendas: aqui damos as duas, só leitura
  if(typeof window.api!=='function')window.api=async p=>req('/rest/v1/'+p);
  if(typeof window.papel!=='function')window.papel=()=>'vendedor';
  const ir=()=>{localStorage.setItem('azz-vd-tabela-vista',tabelaEm||new Date().toISOString());window.AzzTabelaPrecos.abrir();setTimeout(desenhar,300);};
  if(window.AzzTabelaPrecos)return ir();
  const s=document.createElement('script');s.src='tabela-precos.js?v=20261203-c';s.onload=ir;s.onerror=()=>{erro='Não consegui abrir a tabela. Confira a internet.';desenhar();};document.head.appendChild(s);
 }
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-v]');if(!b||!ev.target.closest('#vendApp'))return;const v=b.dataset.v;
  if(v==='recarregar')carregar();
  else if(v==='nota')abrirNota(b);
  else if(v==='tabela')abrirTabela();
  else if(v==='site')window.open('https://wa.me/?text='+encodeURIComponent('Confira os preços e as ofertas da Renault Azzurra Caxias: '+SITE),'_blank','noopener');
 });
 document.addEventListener('input',ev=>{if(ev.target.dataset?.v!=='busca'||!ev.target.closest('#vendApp'))return;busca=ev.target.value;const box=document.getElementById('vendApp');box.dataset.foco='1';desenhar();const i=box.querySelector('[data-v="busca"]');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length);}});
 function vigiar(){const box=document.getElementById('vendApp');if(box&&!box.dataset.ok){desenhar();if(!carregando)carregar();}}
 const CSS=`#vendApp{max-width:1100px;margin:0 auto;padding:4px 0 40px;color:#16243a}
 .vdHead{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;margin:6px 0 14px}.vdHead small{font-size:11px;font-weight:800;letter-spacing:.1em;color:#5b6b82}.vdHead h1{margin:2px 0 0;font-size:28px}
 .vdMuted{color:#5b6b82;font-size:13px}.vdAviso{background:#fef2f2;border:1px solid #fca5a5;color:#991b1b;border-radius:12px;padding:12px;margin-bottom:12px}
 .vdKpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}.vdKpi{background:#fff;border:1px solid #dfe5ee;border-radius:14px;padding:12px 14px}.vdKpi span{font-size:12px;color:#5b6b82;display:block}.vdKpi b{font-size:26px}
 .vdBar{height:6px;background:#e6eaf1;border-radius:9px;margin-top:6px}.vdBar i{display:block;height:6px;background:#16a34a;border-radius:9px}
 .vdMeses{display:flex;gap:12px;margin-top:4px}.vdMes{text-align:center}.vdMes b{display:block;font-size:20px}.vdMes span{font-size:11px;color:#5b6b82;display:inline}
 .vdAcoes{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:16px}
 .vdAcao{position:relative;min-height:76px;border:0;border-radius:16px;color:#fff;font:inherit;font-weight:800;font-size:16px;text-align:left;padding:12px 14px;cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;text-decoration:none;box-sizing:border-box}
 .vdAcao small{font-size:12px;font-weight:600;opacity:.9;color:inherit}button.vdAcao{color:#fff!important}.vdAcao em{position:absolute;top:-9px;right:10px;background:#dc2626;color:#fff;border-radius:999px;padding:3px 9px;font-size:11px;font-style:normal;font-weight:900;border:2px solid #fff}
 .vdSec{background:#fff;border:1px solid #dfe5ee;border-radius:16px;padding:12px}.vdSecHead{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px}.vdSecHead h2{margin:0;font-size:18px}
 .vdBusca{border:1px solid #cfd8e6;border-radius:10px;padding:9px 11px;font:inherit;min-width:0;flex:1 1 180px;max-width:280px}
 .vdCard{border-top:1px solid #e6eaf1;padding:12px 2px}.vdTop{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}.vdCli{font-weight:800;font-size:16px}
 .vdLinha{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:6px;font-size:14px;align-items:center}
 .vdPill{border-radius:7px;padding:3px 8px;font-weight:800;font-size:12px;white-space:nowrap}
 .vdMini{border:1px solid #cfd8e6;background:#fff;border-radius:9px;padding:7px 10px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;color:#1e3a8a}
 .vdEtapas{display:flex;gap:5px;align-items:center;margin-top:6px}.vdEtapas span{color:#fff;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:800}.vdEtapas small{color:#5b6b82;margin-left:4px}`;
 function iniciar(){const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);new MutationObserver(vigiar).observe(document.body,{childList:true,subtree:true});vigiar();
  setInterval(()=>{if(!document.hidden&&document.getElementById('vendApp'))carregar();},180000);}
 window.AzzVendedor={ehVendedor,carregar,previa:nome=>{previa=nome||null;D=null;carregar();}};
 document.readyState==='loading'?document.addEventListener('DOMContentLoaded',iniciar):iniciar();
})();
