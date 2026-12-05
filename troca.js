/* Carro da troca: aviso na tela inicial + recebimento RÁPIDO (05/12).
   O banco cria o seminovo "a receber" sozinho quando a venda (competência a partir de 12/2026) tem placa de troca.
   Quem recebe de praxe é o vendedor; gerente, Allan, Alex e Levy também podem.
   Conferência curta (a vistoria cautelar já olha tudo): chave reserva, manual, kit, avaria (só se sim: texto + foto),
   elétrico/blindado (sim/não), Revenda/Salão opcional. Fotos sempre opcionais (funciona no computador). */
'use strict';
(function(){
 const RECEBE=['gerente','allan','alex','vendedor','entregador'];
 const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toUpperCase();
 function meuNome(){try{return norm(operacional.identidade().nome).split(/\s+/)[0];}catch{return '';}}
 function lista(){
  const r=role();if(!RECEBE.includes(r)||typeof db==='undefined')return [];
  const todos=(db.vuOrders||[]).filter(o=>o.status==='pedido'&&o.pedido);
  if(r!=='vendedor')return todos;
  const eu=meuNome();if(!eu)return [];
  return todos.filter(o=>norm(o.seller).split(/\s+/)[0]===eu);
 }
 const nomeCarro=o=>o.needsData?'Carro da troca':esc(o.model);
 function linhas(itens){
  const vendedor=role()==='vendedor';
  return itens.map(o=>`<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;padding:10px 0;border-top:1px solid #e5e7eb;flex-wrap:wrap">
   <div style="min-width:0"><b style="font-size:17px;letter-spacing:.5px">${esc(o.plate)}</b> · ${nomeCarro(o)}<br>
   <small>${o.client?esc(o.client)+' · ':''}pedido ${esc(o.pedido)}${!vendedor&&o.seller?' · '+esc(o.seller):''}</small></div>
   <button type="button" class="primary" style="padding:10px 16px;font-weight:700" onclick="AzzTroca.receber('${esc(o.plate)}')">Receber e conferir</button></div>`).join('');
 }
 function html(itens){
  return `<section class="card" id="azzTrocaCard" style="border-left:5px solid #f59e0b;margin-bottom:12px">
   <h3 style="margin:0 0 4px">🔁 ${itens.length===1?'Carro da troca para receber':itens.length+' carros da troca para receber'}</h3>
   <small class="muted">Quando o cliente chegar com o carro: confira, marque e confirme (leva 30 segundos).</small>
   ${linhas(itens)}</section>`;
 }
 let pondo=false;
 function colocar(){
  if(pondo)return;const app=document.getElementById('app');if(!app)return;
  const velho=document.getElementById('azzTrocaCard');
  if(typeof tab==='undefined'||tab!=='inicio'){velho?.remove();return;}
  const itens=lista();
  if(!itens.length){velho?.remove();return;}
  const novo=html(itens);
  if(velho&&velho.dataset.sig===novo)return;
  pondo=true;
  try{velho?.remove();app.insertAdjacentHTML('afterbegin',novo);document.getElementById('azzTrocaCard').dataset.sig=novo;}
  finally{pondo=false;}
 }

 /* ---------- recebimento rápido ---------- */
 let atual=null,resp={},fotos={chave:[],manual:[],avaria:[]},enviando=false;
 const BT=(campo,valores)=>`<div class="trBts">${valores.map(v=>`<button type="button" data-tr="${campo}" data-val="${esc(v)}" class="${resp[campo]===v?'on':''}">${esc(v)}</button>`).join('')}</div>`;
 const FOTO=(tipo,rot)=>`<label class="trFoto">📷 ${rot}${fotos[tipo].length?` <b>(${fotos[tipo].length})</b>`:''}<input type="file" accept="image/*" ${tipo==='avaria'?'multiple':''} hidden data-foto="${tipo}"></label>`;
 function corpo(){
  const o=atual;
  return `<div class="trHead"><div><b style="font-size:20px">${esc(o.plate)}</b> · ${nomeCarro(o)}<br><small>${o.client?esc(o.client)+' · ':''}pedido ${esc(o.pedido||'')}${o.seller?' · '+esc(o.seller):''}</small></div><button type="button" data-trx="fechar" class="trX">✕</button></div>
  <div class="trLinha"><span>🔑 Chave reserva</span>${BT('chave',['Testada','Não tem'])}</div>${resp.chave==='Testada'?FOTO('chave','Foto da chave (opcional)'):''}
  <div class="trLinha"><span>📘 Manual</span>${BT('manual',['Tem','Não tem'])}</div>${resp.manual==='Tem'?FOTO('manual','Foto do manual (opcional)'):''}
  <div class="trLinha"><span>🧰 Kit (macaco, triângulo, chave de roda)</span>${BT('kit',['Tudo ok','Falta algo'])}</div>
  ${resp.kit==='Falta algo'?`<input class="trTxt" data-trt="kit_obs" placeholder="O que falta?" value="${esc(resp.kit_obs||'')}">`:''}
  <div class="trLinha"><span>⚠️ Avaria</span>${BT('avaria',['Não','Sim'])}</div>
  ${resp.avaria==='Sim'?`<textarea class="trTxt" data-trt="descricao" placeholder="Qual é a avaria? (obrigatório)">${esc(resp.descricao||'')}</textarea>${FOTO('avaria','Fotos da avaria (opcional)')}`:''}
  <div class="trLinha"><span>⚡ Elétrico</span>${BT('eletrico',['Não','Sim'])}</div>
  ${resp.eletrico==='Sim'?`<div class="trLinha trSub"><span>Tem carregador?</span>${BT('carregador',['Tem','Não tem'])}</div>`:''}
  <div class="trLinha"><span>🛡️ Blindado</span>${BT('blindado',['Não','Sim'])}</div>
  ${resp.blindado==='Sim'?`<div class="trLinha trSub"><span>Tem delaminação?</span>${BT('delaminacao',['Não','Sim'])}</div>`:''}
  <div class="trLinha"><span>🏷️ Revenda ou Salão <small>(opcional)</small></span>${BT('classe',['Revenda','Showroom'])}</div>
  <p class="trMsg" id="trMsg"></p>
  <button type="button" class="trOk" data-trx="salvar" ${enviando?'disabled':''}>${enviando?'Salvando…':'✅ Recebido'}</button>
  <p class="trLembra">Depois: junte <b>manual, chave reserva e o laudo</b> e entregue para a Tailane (malote).</p>`;
 }
 function desenhar(){const d=document.getElementById('trDlg');if(d)d.innerHTML=corpo();}
 function receber(placa){
  const o=(db.vuOrders||[]).find(v=>v.plate===placa&&v.status==='pedido');if(!o)return msg('Este carro já foi recebido ou não foi encontrado. Toque em Atualizar.');
  atual=o;resp={eletrico:'Não',blindado:'Não'};fotos={chave:[],manual:[],avaria:[]};enviando=false;
  let d=document.getElementById('trDlg');
  if(!d){d=document.createElement('dialog');d.id='trDlg';document.body.appendChild(d);
   d.addEventListener('click',clique);d.addEventListener('change',mudou);d.addEventListener('input',ev=>{const c=ev.target.dataset.trt;if(c)resp[c]=ev.target.value;});}
  desenhar();if(!d.open)d.showModal();
 }
 function clique(ev){
  const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.tr){const c=b.dataset.tr,v=b.dataset.val;resp[c]=(c==='classe'&&resp[c]===v)?'':v;desenhar();return;}
  if(b.dataset.trx==='fechar'){if(!enviando)document.getElementById('trDlg').close();return;}
  if(b.dataset.trx==='salvar')salvar();
 }
 function mudou(ev){const t=ev.target.dataset.foto;if(!t)return;const arq=[...(ev.target.files||[])].filter(f=>f.type.startsWith('image/'));fotos[t]=t==='avaria'?[...fotos[t],...arq].slice(0,8):arq.slice(0,1);desenhar();}
 function erro(m){const p=document.getElementById('trMsg');if(p){p.textContent=m;p.scrollIntoView({block:'center',behavior:'smooth'});}}
 async function salvar(){
  if(enviando)return;
  const falta=!resp.chave?'Marque a chave reserva.':!resp.manual?'Marque o manual.':!resp.kit?'Marque o kit.':!resp.avaria?'Marque se tem avaria.':resp.avaria==='Sim'&&String(resp.descricao||'').trim().length<2?'Escreva qual é a avaria.':resp.eletrico==='Sim'&&!resp.carregador?'Marque se tem carregador.':resp.blindado==='Sim'&&!resp.delaminacao?'Marque se tem delaminação.':'';
  if(falta)return erro(falta);
  enviando=true;desenhar();
  try{
   const lista=[];const todas=[...(resp.chave==='Testada'?fotos.chave.map(f=>['chave',f]):[]),...(resp.manual==='Tem'?fotos.manual.map(f=>['manual',f]):[]),...(resp.avaria==='Sim'?fotos.avaria.map(f=>['avaria',f]):[])];
   let i=0;for(const [tipo,f] of todas){i++;erro('Enviando foto '+i+' de '+todas.length+'…');
    const blob=typeof optimizedImage==='function'?await fetch(await optimizedImage(f)).then(r=>r.blob()):f;
    lista.push({tipo,caminho:await operacional.enviarFoto(atual.remoteId,blob)});}
   erro('Confirmando o recebimento…');
   await operacional.receberTroca({id:atual.remoteId,version:atual.remoteVersion,dados:resp,fotos:lista});
   document.getElementById('trDlg').close();
   msg('✅ '+atual.plate+' recebido. Agora junte manual, chave reserva e laudo para a Tailane.');
   atual=null;window.dispatchEvent(new Event('azz-troca-recebida'));await refreshOperational({force:true});colocar();
  }catch(e){enviando=false;desenhar();erro('Não salvou: '+e.message);}
 }

 // Vendedor e Levy: a página Seminovo troca vira só a lista dos carros da troca (o formulário completo fica com gerente/Allan/Alex)
 const paginaTroca=seminovoTrocaPage;
 seminovoTrocaPage=function(){
  if(!['vendedor','entregador'].includes(role()))return paginaTroca.apply(this,arguments);
  const itens=lista();
  return `<button type="button" class="secondary" style="margin-bottom:10px" onclick="go('inicio')">← Voltar ao início</button><section class="card"><h2>🔁 Carros da troca para receber</h2>${itens.length?linhas(itens):'<p class="muted">Nenhum carro da troca esperando agora.</p>'}</section>`;
 };
 const anterior=draw;draw=function(){anterior.apply(this,arguments);colocar();};
 const app=document.getElementById('app');
 if(app&&window.MutationObserver)new MutationObserver(()=>{if(!pondo&&!document.getElementById('azzTrocaCard'))colocar();}).observe(app,{childList:true});
 setInterval(colocar,4000);
 const st=document.createElement('style');st.textContent=`#trDlg{border:0;border-radius:18px;padding:16px;width:min(520px,94vw);max-height:92vh;overflow:auto;color:#16243a}#trDlg::backdrop{background:rgba(15,30,54,.55)}
 .trHead{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;margin-bottom:8px}.trX{border:0;background:#eef2f7;border-radius:10px;width:40px;height:40px;font-size:18px;cursor:pointer}
 .trLinha{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-top:1px solid #eef1f5;flex-wrap:wrap}.trLinha>span{font-weight:700;font-size:15px}.trSub{border-top:0;padding-top:0;padding-left:18px}.trSub>span{font-weight:600;color:#475569}
 .trBts{display:flex;gap:6px}.trBts button{border:2px solid #cfd8e6;background:#fff;border-radius:10px;padding:9px 14px;font:inherit;font-weight:700;font-size:14px;cursor:pointer;color:#16243a;min-width:84px}
 .trBts button.on{background:#2f5fd0;border-color:#2f5fd0;color:#fff}
 .trTxt{width:100%;box-sizing:border-box;border:1px solid #cfd8e6;border-radius:10px;padding:10px;font:inherit;margin:2px 0 8px;min-height:44px}
 .trFoto{display:inline-block;margin:0 0 8px;color:#1e40af;font-weight:700;font-size:14px;cursor:pointer;border:1px dashed #93a8d6;border-radius:10px;padding:8px 12px}
 .trMsg{color:#b91c1c;font-weight:700;min-height:1em;margin:8px 0}.trOk{width:100%;border:0;border-radius:14px;background:#16a34a;color:#fff;font:inherit;font-weight:800;font-size:18px;padding:15px;cursor:pointer}.trOk:disabled{opacity:.6}
 .trLembra{font-size:13px;color:#5b6b82;text-align:center;margin:10px 0 0}`;
 document.head.appendChild(st);
 window.AzzTroca={receber,atualizar:colocar};
})();
