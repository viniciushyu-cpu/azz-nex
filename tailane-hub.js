/* AZZ NEX · 👩 Tailane (22/12, gerente: "unificar… 1 botão TAILANE, quando eu clicar apareça todas as funções dela").
   Botão na barra da tela inicial (gerente e Allan), no lugar do 📮 Docs escritório (que fica dentro dele).
   Janela com: atalhos das funções dela (Docs escritório, Pedir ao galpão, Receber, Saída, Estoque, Foto do estoque, abrir a tela dela)
   + acompanhamento das 📁 pastinhas do 0 km e dos 📦 malotes da troca (RPC azz_tailane_resumo). */
'use strict';
(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const papel=()=>document.getElementById('role')?.value||'';
 const pode=()=>['gerente','allan'].includes(papel())&&!window.AzzTailane?.ativo?.();
 function sessao(){try{return JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');}catch{return null;}}
 async function req(caminho,{method='GET',body=null}={}){const s=sessao();if(!s?.access_token)throw Error('Entre de novo no AZZ NEX.');
  const r=await fetch(AZZ_CONFIG.url+caminho,{method,headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+s.access_token,'Content-Type':'application/json'},body:body?JSON.stringify(body):null});
  const t=await r.text();let j=null;try{j=t?JSON.parse(t):null;}catch{}if(!r.ok)throw Error(j?.message||'Não deu certo.');return j;}
 const rpc=(n,a)=>req('/rest/v1/rpc/'+n,{method:'POST',body:a||{}});
 const primeiro=n=>{const p=String(n||'').trim().split(/\s+/)[0]||'';return p?p.charAt(0)+p.slice(1).toLowerCase():'—';};
 const diasTxt=(d,lim)=>d==null?'':`<span class="thD ${d>=lim?'v':d>=1?'a':'g'}">${d===0?'hoje':d===1?'1 dia':d+' dias'}</span>`;
 const quando=iso=>iso?new Date(iso).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}):'';

 let R=null,PROT=null,box=null,erro='';
 window.addEventListener('azz-protocolo',e=>{PROT=e.detail;pintarBotao();if(box)desenhar();});
 async function carregar(){try{R=await rpc('azz_tailane_resumo');erro='';}catch(e){erro=e.message;}pintarBotao();if(box)desenhar();}
 function contagem(){
  const docs=PROT?.pendentes||0,pa=(R?.past_aguardando||[]).length,mp=(R?.mal_pendente||[]).length,mr=(R?.mal_recebido||[]).length;
  const atras=(PROT?.atrasadas||0)+(R?.past_aguardando||[]).filter(x=>x.dias>=2).length+(R?.mal_pendente||[]).filter(x=>x.dias>=3).length+(R?.mal_recebido||[]).filter(x=>x.dias>=2).length;
  return {docs,pa,mp,mr,total:docs+pa+mp+mr,atras};
 }

 /* ---------- botão na barra ---------- */
 function pintarBotao(){
  const b=document.querySelector('[data-tail-topo]');if(!b)return;const c=contagem(),n=b.querySelector('[data-tail-n]');
  if(c.total){n.style.display='inline-flex';n.textContent=c.total;n.style.background=c.atras?'#dc2626':'#f59e0b';}else n.style.display='none';
 }
 function botao(){
  const esq=document.querySelector('#azzBarra .esq');if(!esq)return;
  if(!pode()){esq.querySelector('[data-tail-topo]')?.remove();return;}
  const prot=esq.querySelector('[data-prot-topo]');if(prot)prot.style.display='none';   // o 📮 Docs escritório fica dentro do botão Tailane
  let b=esq.querySelector('[data-tail-topo]');
  if(!b){b=document.createElement('button');b.type='button';b.className='compactNew';b.dataset.tailTopo='1';b.title='Tudo da Tailane: documentos ao escritório, pastinhas, malotes, pedidos, recebimento, saída';
   b.style.cssText='display:inline-flex;align-items:center;gap:8px;background:#7c3aed;position:relative';
   b.innerHTML='👩 Tailane<span data-tail-n style="display:none;position:absolute;top:-8px;right:-8px;min-width:22px;height:22px;border-radius:999px;color:#fff;font-size:12px;font-weight:900;align-items:center;justify-content:center;padding:0 5px;border:2px solid #fff"></span>';
   b.onclick=abrir;
   const ref=prot||[...esq.children].find(x=>/pedir carro/i.test(x.textContent));if(ref)ref.after(b);else esq.appendChild(b);
   if(!botao.pediu){botao.pediu=1;carregar();window.AzzProtocolo?.contar?.();}}
  pintarBotao();
 }

 /* ---------- janela ---------- */
 function fechar(){box?.remove();box=null;document.documentElement.style.overflow='';}
 function abrir(){fechar();box=document.createElement('div');box.id='azzTailHub';document.body.appendChild(box);document.documentElement.style.overflow='hidden';desenhar();carregar();window.AzzProtocolo?.contar?.();}
 const tabela=(cab,linhas,vazio)=>linhas.length?`<div class="thTb"><table><thead><tr>${cab.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${linhas.map(l=>`<tr>${l.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:`<p class="thVazio">${vazio}</p>`;
 const itens=x=>[['manual','Manual'],['nota','Nota'],['chave','Chave reserva']].map(([k,n])=>`<span class="thIt ${x[k]?'ok':'no'}">${x[k]?'✓':'✕'} ${n}</span>`).join(' ');
 function desenhar(){
  if(!box)return;const c=contagem(),G=papel()==='gerente';
  const f=(a,ic,t,sub,cor,n)=>`<button type="button" class="thF" data-th="${a}" style="--c:${cor}"><span class="ic">${ic}</span><b>${t}</b><small>${sub}</small>${n?`<em>${n}</em>`:''}</button>`;
  const pa=R?.past_aguardando||[],ps=R?.past_sem||[],pk=R?.past_ok||[],mp=R?.mal_pendente||[],mr=R?.mal_recebido||[],me=R?.mal_enviado||[];
  box.innerHTML=`<style>
   #azzTailHub{position:fixed;inset:0;z-index:99980;background:rgba(15,23,42,.55);display:flex;justify-content:center;align-items:flex-start;padding:24px 12px;overflow:auto;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
   #azzTailHub .thC{background:#f4f6fa;border-radius:18px;width:min(1180px,100%);box-shadow:0 20px 60px rgba(0,0,0,.35);overflow:hidden}
   #azzTailHub .thTop{background:#7c3aed;color:#fff;padding:16px 20px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
   #azzTailHub .thTop h2{margin:0;font-size:24px;flex:1}#azzTailHub .thTop small{display:block;font-size:13px;font-weight:500;opacity:.9}
   #azzTailHub .thTop button{all:unset;cursor:pointer;background:#fff;color:#4c1d95!important;font-weight:800;padding:9px 14px;border-radius:10px;font-size:14px}
   #azzTailHub .thTop .x{background:rgba(255,255,255,.18);color:#fff!important}
   #azzTailHub .thB{padding:18px 20px;display:flex;flex-direction:column;gap:18px}
   #azzTailHub .thFs{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}
   #azzTailHub .thF{all:unset;box-sizing:border-box;cursor:pointer;position:relative;background:#fff;border:2px solid #e2e8f0;border-left:6px solid var(--c);border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:3px;color:#0f172a!important}
   #azzTailHub .thF:hover{border-color:var(--c)}#azzTailHub .thF .ic{font-size:24px}#azzTailHub .thF b{font-size:16px}#azzTailHub .thF small{font-size:12.5px;color:#64748b}
   #azzTailHub .thF em{position:absolute;top:8px;right:10px;font-style:normal;background:var(--c);color:#fff;border-radius:999px;padding:1px 9px;font-weight:900;font-size:13px}
   #azzTailHub section{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:14px 16px}
   #azzTailHub h3{margin:0 0 10px;font-size:18px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}#azzTailHub h4{margin:14px 0 6px;font-size:14.5px;color:#334155}
   #azzTailHub .cnt{background:#e2e8f0;border-radius:999px;padding:1px 9px;font-size:13px}#azzTailHub .cnt.v{background:#fee2e2;color:#b91c1c}#azzTailHub .cnt.a{background:#fef3c7;color:#92400e}#azzTailHub .cnt.g{background:#dcfce7;color:#166534}
   #azzTailHub .thTb{overflow-x:auto}#azzTailHub table{width:100%;border-collapse:collapse;font-size:14px}
   #azzTailHub th{text-align:left;font-size:11.5px;text-transform:uppercase;letter-spacing:.05em;color:#64748b;padding:6px 8px;border-bottom:1px solid #e2e8f0}
   #azzTailHub td{padding:7px 8px;border-bottom:1px solid #f1f5f9;vertical-align:top}
   #azzTailHub .thD{display:inline-block;border-radius:999px;padding:1px 8px;font-weight:800;font-size:12.5px}#azzTailHub .thD.g{background:#dcfce7;color:#166534}#azzTailHub .thD.a{background:#fef3c7;color:#92400e}#azzTailHub .thD.v{background:#fee2e2;color:#b91c1c}
   #azzTailHub .thIt{font-size:12.5px;font-weight:700}#azzTailHub .thIt.ok{color:#166534}#azzTailHub .thIt.no{color:#b91c1c}
   #azzTailHub .thVazio{color:#64748b;margin:4px 0;font-size:14px}#azzTailHub .thMini{all:unset;cursor:pointer;background:#ede9fe;color:#5b21b6!important;font-weight:800;border-radius:8px;padding:3px 9px;font-size:12.5px}
   #azzTailHub .thErro{background:#fee2e2;color:#991b1b;border-radius:10px;padding:10px;font-weight:700}
   #azzTailHub .thCols{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:18px}
  </style>
  <div class="thC" role="dialog" aria-label="Tailane">
   <div class="thTop"><h2>👩 Tailane<small>Secretária · logística de estoque, recebimento, documentos, pastinhas e malotes</small></h2>
    ${G?'<button type="button" data-th="tela">👁 Abrir a tela dela (como ela vê)</button>':''}
    <button type="button" class="x" data-th="fechar">✕ Fechar</button></div>
   <div class="thB">
    ${erro?`<div class="thErro">${esc(erro)}</div>`:''}
    <div class="thFs">
     ${f('docs','📮','Documentos ao escritório',PROT?(c.docs?c.docs+' venda'+(c.docs>1?'s':'')+' a enviar · caderno de protocolo':'tudo enviado · caderno de protocolo'):'protocolos enviados','#0f766e',c.docs)}
     ${f('pedir','📦','Pedir carro ao galpão','pedido + PDF do escritório','#2563eb')}
     ${f('receber','📥','Receber carro','0 km e carro da troca','#16a34a')}
     ${f('saida','🚚','Saída / transferência','galpão, outras lojas','#ea580c')}
     ${f('estoque','🚗','Estoque','0 km e seminovos com a NF','#475569')}
     ${f('foto','📸','Foto do estoque','imagem para o grupo','#db2777')}
    </div>
    <div class="thCols">
    <section><h3>📁 Pastinhas do 0 km <span class="cnt ${pa.some(x=>x.dias>=2)?'v':pa.length?'a':'g'}">${pa.length} com o vendedor para pegar</span></h3>
     <h4>⏳ Tailane marcou e avisou · vendedor ainda não pegou</h4>
     ${tabela(['Chassi · modelo','Cliente · vendedor','Veio','Há'],pa.map(x=>[`<b>${esc(x.chassi)}</b><br><small>${esc(x.modelo||'')}</small>`,`${esc(x.cliente||'—')}<br><b>${esc(primeiro(x.vendedor))}</b>`,itens(x)+(x.foto?` <button type="button" class="thMini" data-th="foto-past" data-f="${esc(x.foto)}">📷</button>`:''),diasTxt(x.dias,2)]),'Nenhuma pastinha esperando o vendedor. 👍')}
     <h4>📭 0 km vendido na loja · Tailane ainda não marcou a pastinha</h4>
     ${tabela(['Chassi · modelo','Cliente · vendedor','Na loja há'],ps.map(x=>[`<b>${esc(x.chassi)}</b><br><small>${esc(x.modelo||'')}</small>`,`${esc(x.cliente||'—')}<br><b>${esc(primeiro(x.vendedor))}</b>`,diasTxt(x.dias,3)]),'Todas marcadas.')}
     <h4>✅ Vendedor pegou (últimos 7 dias)</h4>
     ${tabela(['Chassi','Cliente · vendedor','Pegou em'],pk.map(x=>[`<b>${esc(x.chassi)}</b>`,`${esc(x.cliente||'—')} · ${esc(primeiro(x.vendedor))}`,esc(quando(x.quando))]),'Nenhuma nos últimos 7 dias.')}
    </section>
    <section><h3>📦 Malotes da troca <span class="cnt ${mr.some(x=>x.dias>=2)||mp.some(x=>x.dias>=3)?'v':mp.length+mr.length?'a':'g'}">${mp.length+mr.length} em aberto</span></h3>
     <p class="thVazio">Manual + chave reserva + laudo do carro da troca: vendedor entrega à Tailane → ela envia.</p>
     <h4>⏳ Vendedor ainda não entregou à Tailane</h4>
     ${tabela(['Placa · modelo','Cliente · vendedor','Troca recebida há'],mp.map(x=>[`<b>${esc(x.placa)}</b><br><small>${esc(x.modelo||'')}</small>`,`${esc(x.cliente||'—')}<br><b>${esc(primeiro(x.vendedor))}</b>`,diasTxt(x.dias,3)]),'Nenhum. 👍')}
     <h4>🗂 Com a Tailane · falta enviar</h4>
     ${tabela(['Placa · modelo','Cliente · vendedor','Com ela há'],mr.map(x=>[`<b>${esc(x.placa)}</b><br><small>${esc(x.modelo||'')}</small>`,`${esc(x.cliente||'—')}<br><b>${esc(primeiro(x.vendedor))}</b>`,diasTxt(x.dias,2)]),'Nenhum parado com ela. 👍')}
     <h4>📤 Enviados (últimos 15 dias)</h4>
     ${tabela(['Placa','Cliente · vendedor','Enviado em'],me.map(x=>[`<b>${esc(x.placa)}</b>`,`${esc(x.cliente||'—')} · ${esc(primeiro(x.vendedor))}`,esc(quando(x.quando))]),'Nenhum enviado nos últimos 15 dias.')}
    </section>
    </div>
    ${R?'':'<p class="thVazio">Carregando…</p>'}
   </div></div>`;
 }
 async function verFoto(path){try{const j=await req('/storage/v1/object/sign/azz-nex-pastinhas/'+path.split('/').map(encodeURIComponent).join('/'),{method:'POST',body:{expiresIn:600}});window.open(AZZ_CONFIG.url+'/storage/v1'+(j.signedURL||j.signedUrl),'_blank');}catch(e){alert('Não consegui abrir a foto: '+e.message);}}
 document.addEventListener('click',ev=>{
  if(box&&ev.target===box)return fechar();
  const b=ev.target.closest('#azzTailHub [data-th]');if(!b)return;const a=b.dataset.th;
  const ir=t=>{fechar();if(typeof go==='function')go(t);};
  if(a==='fechar')return fechar();
  if(a==='docs'){fechar();return window.AzzProtocolo?.abrir();}
  if(a==='pedir')return ir('pedidos');
  if(a==='receber')return ir('receber');
  if(a==='saida')return ir('saida');
  if(a==='estoque')return ir('estoque');
  if(a==='foto'){fechar();return window.AzzEstoqueFoto?.abrir();}
  if(a==='foto-past')return verFoto(b.dataset.f);
  if(a==='tela'){fechar();sessionStorage.setItem('azz-ver-tailane','1');if(typeof go==='function')go('inicio');else location.reload();window.scrollTo(0,0);return;}
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&box)fechar();});
 new MutationObserver(()=>{const esq=document.querySelector('#azzBarra .esq');if(esq&&(pode()?!esq.querySelector('[data-tail-topo]')||esq.querySelector('[data-prot-topo]')?.style.display!=='none':esq.querySelector('[data-tail-topo]')))botao();}).observe(document.documentElement,{childList:true,subtree:true});
 setInterval(()=>{if(!document.hidden&&document.querySelector('[data-tail-topo]'))carregar();},300000);
 window.AzzTailaneHub={abrir,fechar,carregar};
})();
