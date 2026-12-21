/* AZZ NEX · Onde está o carro? — busca por chassi, final do chassi, placa ou cliente */
(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function sessao(){try{return JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');}catch{return null;}}
 async function buscar(q){
  let s=sessao();if(!s?.access_token)throw Error('Entre de novo no AZZ NEX.');
  if(s.expires_at&&Date.now()>s.expires_at-60000&&typeof operacional!=='undefined'){try{await operacional.capacidades({force:true});}catch{}s=sessao()||s;}
  const r=await fetch(AZZ_CONFIG.url+'/rest/v1/rpc/azz_localizar',{method:'POST',headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+s.access_token,'Content-Type':'application/json'},body:JSON.stringify({p_busca:q})});
  const j=await r.json().catch(()=>null);if(!r.ok)throw Error(j?.message||'Não consegui buscar agora.');return j||[];
 }
 async function rpc(nome,args){let ss=sessao();if(!ss?.access_token)throw Error('Entre de novo no AZZ NEX.');if(ss.expires_at&&Date.now()>ss.expires_at-60000&&typeof operacional!=='undefined'){try{await operacional.capacidades({force:true});}catch{}ss=sessao()||ss;}
  const r=await fetch(AZZ_CONFIG.url+'/rest/v1/rpc/'+nome,{method:'POST',headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+ss.access_token,'Content-Type':'application/json'},body:JSON.stringify(args||{})});const j=await r.json().catch(()=>null);if(!r.ok)throw Error(j?.message||'Não deu certo.');return j;}
 const podeDesfazer=()=>['gerente','allan'].includes(document.getElementById('role')?.value);
 async function desfazer(id,nome){
  const motivo=prompt('Voltar '+nome+' para o estoque?\n\nEscreva o motivo (ex.: marquei o carro errado):');if(motivo===null)return false;
  try{const r=await rpc('azz_desfazer_saida',{p_mov:id,p_motivo:motivo});alert('Pronto! '+(r.carro||nome)+' voltou para o estoque.');try{await refreshOperational({force:true});}catch{}return true;}catch(e){alert(e.message);return false;}
 }
 // 16/12 (gerente): tocar no carro mostra o que dá para fazer com ele
 const papel=()=>document.getElementById('role')?.value||'';
 const podeSaida=()=>['gerente','allan','alex','entregador','secretaria'].includes(papel());
 function acoes(c){
  if(!c.id||c.excluido)return '';
  const b=[];
  if(c.na_loja&&podeSaida()&&window.AzzSaida?.abrirCarro)b.push(`<button type="button" class="locAcao" data-acao="saida" data-id="${esc(c.id)}" data-tipo="${esc(c.tipo)}">🚚 Transferir de loja / dar saída</button>`);
  if(c.na_loja&&papel()==='gerente'&&window.AzzCadastro?.open)b.push(`<button type="button" class="locAcao" data-acao="editar" data-id="${esc(c.id)}" data-tipo="${esc(c.tipo)}">🏷 Mudar classificação (Vendido · Salão · Estoque · Test-drive) / editar</button>`);
  return b.length?`<div class="locAcoes">${b.join('')}</div>`:'';
 }
 const quando=t=>{if(!t)return'';const d=new Date(t);return d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})+' '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});};
 function cartao(c){
  const cor=c.excluido?'excl':c.saiu?'saiu':/PEDIDO|aguardando/i.test(c.onde)?'pedido':/agendada/i.test(c.onde)?'agenda':'loja';
  const id=[c.final&&('Chassi '+c.final),c.placa&&('Placa '+c.placa)].filter(Boolean).join(' · ');
  const quem=[c.cliente&&('Cliente: '+c.cliente),c.vendedor&&('Vendedor: '+c.vendedor)].filter(Boolean).join(' · ');
  const venda=[c.pedido&&('Pedido '+c.pedido),c.nf&&('NF '+c.nf),c.situacao].filter(Boolean).join(' · ');
  const u=c.ultimo;
  return `<div class="locCard ${cor}">
   <div class="locOnde">${esc(c.onde)}</div>${c.detalhe?`<div class="locDet">${esc(c.detalhe)}</div>`:''}
   <div class="locCarro"><b>${esc(c.modelo||'')}${c.versao?' '+esc(c.versao):''}</b>${c.cor?' · '+esc(c.cor):''}${c.seminovo?' · seminovo':''}<br><small>${esc(id)}</small></div>
   ${quem?`<div class="locLinha">${esc(quem)}</div>`:''}${venda?`<div class="locLinha">${esc(venda)}</div>`:''}
   ${c.avaria?`<div class="locLinha locAv">⚠ Avaria: ${esc(c.avaria)}</div>`:''}
   ${u?`<div class="locUlt">👤 Última movimentação: <b>${esc(u.quem)}</b> — ${esc(u.o_que)} <span>${quando(u.em)}</span></div>`:''}
   ${acoes(c)}
   ${c.saiu&&c.mov_id&&podeDesfazer()?`<button type="button" class="locDesfazer" data-mov="${esc(c.mov_id)}" data-nome="${esc(c.final||c.placa||'')}">↩ Saiu errado? Voltar para o estoque</button>`:''}
   ${(c.historico||[]).length>1?`<details><summary>Ver histórico (${c.historico.length})</summary>${c.historico.map(h=>`<div class="locH"><span>${quando(h.em)}</span> ${esc(h.o_que)} · <b>${esc(h.quem)}</b></div>`).join('')}</details>`:''}
  </div>`;
 }
 function ligar(inp,saida){
  let t=null,ult='';
  const rodar=async()=>{const q=inp.value.trim();if(q.replace(/[^A-Za-z0-9]/g,'').length<3){saida.innerHTML='';ult='';return;}if(q===ult)return;ult=q;
   saida.innerHTML='<p class="locMuted">Procurando…</p>';
   try{const r=await buscar(q);if(inp.value.trim()!==q)return;saida.innerHTML=r.length?r.map(cartao).join(''):'<p class="locMuted">Nenhum carro encontrado com “'+esc(q)+'”. Confira o chassi ou a placa.</p>';}
   catch(e){saida.innerHTML='<p class="locMuted">'+esc(e.message)+'</p>';ult='';}
  };
  inp.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(rodar,450);});
  saida.addEventListener('click',e=>{const b=e.target.closest('.locAcao');if(!b)return;e.stopPropagation();const {acao,id,tipo}=b.dataset;
   saida.innerHTML='';ult='';
   if(acao==='saida')window.AzzSaida.abrirCarro(id,tipo);
   if(acao==='editar'){try{window.AzzCadastro.open(tipo==='seminovo'?'seminovo':'novo',id);}catch(err){alert('Abra o Estoque e use Editar neste carro.');}}});
  saida.addEventListener('click',async e=>{const b=e.target.closest('.locDesfazer');if(!b)return;e.stopPropagation();if(await desfazer(b.dataset.mov,b.dataset.nome)){ult='';rodar();}});
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'){clearTimeout(t);ult='';rodar();}if(e.key==='Escape'){inp.value='';saida.innerHTML='';ult='';}});
  if(saida.closest('.locMini'))document.addEventListener('click',e=>{if(!e.target.closest('#locHome')){saida.innerHTML='';ult='';}});
  inp.addEventListener('focus',()=>{if(inp.value.trim()&&!saida.innerHTML){ult='';rodar();}});
 }
 function caixa(id,titulo){
  const s=document.createElement('section');s.id=id;s.className='locBox';
  s.innerHTML=`<div class="locTit">📍 ${titulo}</div><input type="search" class="locInput" placeholder="Digite o chassi (ou só o final), a placa ou o nome do cliente" autocomplete="off" autocapitalize="characters" spellcheck="false"><div class="locRes"></div>`;
  ligar(s.querySelector('input'),s.querySelector('.locRes'));return s;
 }
 async function recentes(r){const l=r.querySelector('.locRecLista');l.innerHTML='<p class="locMuted">Carregando…</p>';
  try{const x=await rpc('azz_saidas_recentes');l.innerHTML=x.length?x.map(m=>`<div class="locRec"><span><b>${quando(m.em)}</b> · ${esc(m.carro||'')} ${esc(m.modelo||'')}${m.cliente?' · '+esc(m.cliente):''}<small>${m.motivo==='entregue'?'Entregue ao cliente':'Transferido para '+esc(m.destino)} · por ${esc(m.quem)}</small></span><button type="button" class="locDesfazer" data-mov="${esc(m.id)}" data-nome="${esc(m.carro||'')}">↩ Voltar p/ estoque</button></div>`).join(''):'<p class="locMuted">Nenhuma saída registrada.</p>';}
  catch(e){l.innerHTML='<p class="locMuted">'+esc(e.message)+'</p>';}}
 function injetar(){
  if(!document.body||document.body.classList.contains('locked'))return;
  // Painel central (início)
  if(document.getElementById('role')?.value==='entregador'){document.getElementById('locHome')?.remove();return;}
  const topo=document.querySelector('#app .compactPageHeading');
  if(topo&&!document.getElementById('locHome')){
   const alvo=topo.querySelector('[data-ent-topo]')?.parentElement||topo.querySelector('.compactNew')?.parentElement||topo;
   if(alvo){const m=document.createElement('div');m.id='locHome';m.className='locMini';
    m.innerHTML='<input type="search" class="locInput" placeholder="📍 Onde está? chassi, placa ou nome (inclui baixados e excluídos)" autocomplete="off" autocapitalize="characters" spellcheck="false" title="Digite o chassi (ou só o final), a placa ou o nome do cliente"><div class="locRes"></div>';
    ligar(m.querySelector('input'),m.querySelector('.locRes'));if(alvo===topo)alvo.append(m);else alvo.prepend(m);}
  }
  // Barra lateral › Saída
  const app=document.getElementById('app');
  const h=[...(app?.querySelectorAll('section.card h2,div.card h2')||[])].find(x=>/^Sa[ií]da/.test(x.textContent.trim()));
  if(h&&!document.getElementById('locSaida')){const b=caixa('locSaida','Onde está o carro? (mostra se está na loja, se já saiu e quem mexeu por último)');h.after(b);}
  if(h&&podeDesfazer()&&!document.getElementById('locRecentes')){const r=document.createElement('section');r.id='locRecentes';r.className='locBox';r.innerHTML='<details><summary class="locTit">↩ Saídas recentes · desfazer uma saída errada</summary><div class="locRecLista"><p class="locMuted">Carregando…</p></div></details>';h.closest('section,div.card').after(r);
   const d=r.querySelector('details');d.addEventListener('toggle',()=>{if(d.open)recentes(r);});
   r.addEventListener('click',async e=>{const b=e.target.closest('.locDesfazer');if(!b)return;if(await desfazer(b.dataset.mov,b.dataset.nome))recentes(r);});}
 }
 const CSS=`.locBox{background:#fff;border:2px solid #2f5fd0;border-radius:14px;padding:14px;margin:12px 0 16px;box-shadow:0 2px 10px rgba(20,46,101,.08)}
 .locTit{font-weight:800;color:#142e65;font-size:1.05rem;margin-bottom:8px}
 .locInput{width:100%;box-sizing:border-box;font-size:1.1rem;padding:12px 14px;border:1px solid #b9c6e4;border-radius:10px;text-transform:uppercase}
 .locRes{display:grid;gap:10px;margin-top:10px}
 .locCard{border-radius:12px;padding:12px 14px;border:1px solid #dfe5f2;border-left:6px solid #27a35a;background:#f6fbf8;color:#16233d}
 .locCard.saiu{border-left-color:#7a8599;background:#f4f5f7}.locCard.excl{border-left-color:#b91c1c;background:#fdecec}.locCard.pedido{border-left-color:#2f5fd0;background:#f3f6fd}.locCard.agenda{border-left-color:#e2aa34;background:#fffaf0}
 .locOnde{font-weight:800;font-size:1.05rem}.locDet{color:#4a5670;font-size:.9rem;margin-top:2px}
 .locCarro{margin-top:8px}.locCarro small{color:#4a5670}.locLinha{font-size:.92rem;margin-top:4px}.locAv{color:#b4541a}
 .locUlt{margin-top:8px;padding-top:8px;border-top:1px dashed #cfd7e6;font-size:.92rem}.locUlt span{color:#6b7489;white-space:nowrap}
 .locCard details{margin-top:6px;font-size:.88rem}.locCard summary{cursor:pointer;color:#2f5fd0}.locH{padding:3px 0;color:#2b3550}.locH span{color:#6b7489}
 .locMuted{color:#6b7489;margin:4px 0}
 .locAcoes{display:flex;flex-direction:column;gap:6px;margin-top:10px}.locAcao{border:1px solid #2f5fd0;background:#eef3ff;color:#16337a;border-radius:9px;padding:9px 12px;font-weight:800;cursor:pointer;font-size:.9rem;text-align:left}.locAcao:hover{background:#dfe8ff}
 .locDesfazer{margin-top:8px;border:1px solid #e2aa34;background:#fff8dc;color:#7a5200;border-radius:8px;padding:6px 10px;font-weight:700;cursor:pointer;font-size:.85rem}
 .locRec{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-top:1px solid #edf1f6;font-size:.9rem}.locRec span{display:flex;flex-direction:column}.locRec small{color:#5d6780}.locRec .locDesfazer{margin:0;white-space:nowrap}
 #locRecentes summary{cursor:pointer;margin:0}
 .locMini{position:relative;display:inline-flex;align-items:center;gap:6px;vertical-align:middle;margin-right:6px}
 .locMini .locInput{width:230px;font-size:.9rem;padding:9px 12px;border-radius:10px;text-transform:none}
 .locMini .locRes{position:absolute;top:calc(100% + 6px);right:0;width:min(440px,92vw);z-index:500;margin:0;max-height:70vh;overflow:auto}
 .locMini .locRes:not(:empty){background:#fff;border:1px solid #cfd7e6;border-radius:12px;padding:8px;box-shadow:0 10px 30px rgba(20,46,101,.18)}
 .locMini .locCard{font-size:.9rem;text-align:left}
 @media(max-width:700px){.locMini{display:flex;margin:0 0 8px}.locMini .locInput{width:100%}.locMini .locRes{left:0;right:auto;width:100%}}`;
 function iniciar(){
  if(!document.getElementById('locCSS')){const st=document.createElement('style');st.id='locCSS';st.textContent=CSS;document.head.appendChild(st);}
  injetar();new MutationObserver(()=>injetar()).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
 }
 window.AzzLocalizar={buscar};
 document.readyState==='loading'?document.addEventListener('DOMContentLoaded',iniciar):iniciar();
})();
