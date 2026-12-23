/* Carro da troca: aviso na tela inicial + recebimento RÁPIDO (05/12).
   O banco cria o seminovo "a receber" sozinho quando a venda (competência a partir de 12/2026) tem placa de troca.
   Quem recebe de praxe é o vendedor; gerente, Allan, Alex e Levy também podem.
   Conferência curta (a vistoria cautelar já olha tudo): chave reserva, manual, kit, avaria (só se sim: texto + foto),
   elétrico/blindado (sim/não), Revenda/Salão opcional. Foto do carro obrigatória (só o gerente recebe sem); as demais fotos são opcionais. */
'use strict';
(function(){
 const RECEBE=['gerente','allan','alex','vendedor','entregador','secretaria'];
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
 /* Compacto (05/12, pedido do gerente): os carros da troca ainda vão passar pelo fechamento de documentos, então
    não ocupam a tela — viram um número (como "Salão") e a lista só aparece ao tocar. */
 function abrirLista(){
  const itens=lista();let ov=document.getElementById('azzTrocaLista');ov?.remove();
  ov=document.createElement('div');ov.id='azzTrocaLista';
  ov.style.cssText='position:fixed;inset:0;background:rgba(10,20,35,.5);z-index:9000;display:flex;align-items:flex-start;justify-content:center;padding:18px;overflow:auto';
  ov.innerHTML=`<section class="card" style="max-width:640px;width:100%;margin:0;border-left:5px solid #f59e0b">
   <div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><h3 style="margin:0">🔁 Carros da troca a receber (${itens.length})</h3><button type="button" data-fecha style="padding:8px 12px">✕ Fechar</button></div>
   <small class="muted">Ainda vão passar pelo fechamento de documentos. Quando o cliente chegar com o carro: Receber e conferir (30 segundos).</small>
   ${linhas(itens)||'<p class="muted">Nenhum carro da troca a receber.</p>'}</section>`;
  ov.addEventListener('click',ev=>{if(ev.target===ov||ev.target.closest('[data-fecha]'))ov.remove();if(ev.target.closest('button.primary'))ov.remove();});
  document.body.appendChild(ov);
 }
 let pondo=false;
 function colocar(){
  if(pondo)return;const app=document.getElementById('app');if(!app)return;
  document.getElementById('azzTrocaCard')?.remove();
  const itens=(typeof tab!=='undefined'&&tab==='inicio')?lista():[];
  const resumo=app.querySelector('.estResumo');
  let chip=document.getElementById('azzTrocaChip');
  if(!itens.length){chip?.remove();return;}
  pondo=true;
  try{
   if(!chip){chip=document.createElement(resumo?'span':'button');chip.id='azzTrocaChip';chip.type='button';chip.tabIndex=0;chip.setAttribute('role','button');
    chip.addEventListener('click',ev=>{ev.stopPropagation();ev.preventDefault();abrirLista();});
    chip.addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();abrirLista();}});}
   if(resumo){chip.className='estChip';chip.style.cssText='cursor:pointer;background:#fff4d6;color:#8a5a00;font-weight:700';if(chip.parentNode!==resumo)resumo.appendChild(chip);}
   else{chip.className='';chip.style.cssText='display:flex;align-items:center;gap:8px;width:100%;margin:0 0 12px;padding:10px 14px;border:1px solid #f5c26b;border-left:5px solid #f59e0b;background:#fffaf0;color:#8a5a00;border-radius:12px;font-weight:800;cursor:pointer;text-align:left';if(chip.parentNode!==app||app.firstChild!==chip)app.prepend(chip);}
   chip.innerHTML=`<b>${itens.length}</b> ${resumo?'Troca a receber':'carro'+(itens.length>1?'s':'')+' da troca a receber · toque para ver'}`;
  }finally{pondo=false;}
 }

 /* ---------- recebimento rápido ---------- */
 let atual=null,resp={},fotos={carro:[],chave:[],manual:[],avaria:[]},enviando=false;
 const BT=(campo,valores)=>`<div class="trBts">${valores.map(v=>`<button type="button" data-tr="${campo}" data-val="${esc(v)}" class="${resp[campo]===v?'on':''}">${esc(v)}</button>`).join('')}</div>`;
 const FOTO=(tipo,rot)=>`<label class="trFoto">📷 ${rot}${fotos[tipo].length?` <b>(${fotos[tipo].length})</b>`:''}<input type="file" accept="image/*" ${tipo==='avaria'?'multiple':''} ${tipo==='carro'?'capture="environment"':''} hidden data-foto="${tipo}"></label>`;
 function corpo(){
  const o=atual;
  return `<div class="trHead"><div><b style="font-size:20px">${esc(o.plate)}</b> · ${nomeCarro(o)}<br><small>${o.client?esc(o.client)+' · ':''}pedido ${esc(o.pedido||'')}${o.seller?' · '+esc(o.seller):''}</small></div><button type="button" data-trx="fechar" class="trX">✕</button></div>
  <div class="trLinha"><span>🚗 Foto do carro</span>${FOTO('carro',role()==='gerente'?'Foto do carro (opcional)':'Foto do carro (obrigatória)')}</div>
  <div class="trLinha"><span>🎨 Cor <small>(obrigatória)</small></span><div class="trBts">${['BRANCO','PRETO','CINZA','PRATA','VERMELHO','AZUL'].map(c=>`<button type="button" data-tr="cor" data-val="${c}" class="${resp.cor===c?'on':''}">${c}</button>`).join('')}<button type="button" data-tr="cor" data-val="__outra" class="${resp.cor&&!['BRANCO','PRETO','CINZA','PRATA','VERMELHO','AZUL'].includes(resp.cor)?'on':''}">Outra</button></div></div>
  ${resp.cor&&!['BRANCO','PRETO','CINZA','PRATA','VERMELHO','AZUL'].includes(resp.cor)?`<input class="trTxt" data-trt="cor" placeholder="Escreva a cor" value="${esc(resp.cor==='__outra'?'':resp.cor)}">`:''}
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
  <div class="trLinha"><span>📡 Rastreador</span>${BT('rastreador',['Não','Sim'])}</div>
  ${resp.rastreador==='Sim'?`<div class="trRast"><b>Imprima o aviso e coloque no carro:</b> "NÃO ENVIAR O CARRO · AGUARDANDO RETIRAR RASTREADOR".<br><button type="button" data-trx="aviso" class="trAviso">🖨 Imprimir aviso do rastreador</button>${resp.rastreador_aviso?' <span class="trImp">✓ impresso</span>':' <small>(só depois de imprimir dá para finalizar)</small>'}</div>`:''}
  <div class="trLinha"><span>🏷️ Revenda ou Salão <small>(opcional)</small></span>${BT('classe',['Revenda','Showroom'])}</div>
  <p class="trMsg" id="trMsg"></p>
  <button type="button" class="trOk" data-trx="salvar" ${enviando||(resp.rastreador==='Sim'&&!resp.rastreador_aviso)?'disabled':''}>${enviando?'Salvando…':'✅ Recebido'}</button>
  <p class="trLembra">Depois: junte <b>manual, chave reserva e o laudo</b> e entregue para a Tailane (malote).</p>`;
 }
 function desenhar(){const d=document.getElementById('trDlg');if(d)d.innerHTML=corpo();}
 function receber(placa){
  const o=(db.vuOrders||[]).find(v=>v.plate===placa&&v.status==='pedido');if(!o)return msg('Este carro já foi recebido ou não foi encontrado. Toque em Atualizar.');
  atual=o;resp={eletrico:'Não',blindado:'Não'};{const c0=String(o.color||'').trim().toUpperCase();if(c0&&!/A INFORMAR/.test(c0))resp.cor=c0;}   // 23/12 gerente: cor obrigatória no recebimento
 fotos={carro:[],chave:[],manual:[],avaria:[]};enviando=false;
  let d=document.getElementById('trDlg');
  if(!d){d=document.createElement('dialog');d.id='trDlg';document.body.appendChild(d);
   d.addEventListener('click',clique);d.addEventListener('change',mudou);d.addEventListener('input',ev=>{const c=ev.target.dataset.trt;if(c)resp[c]=ev.target.value;});}
  desenhar();if(!d.open)d.showModal();
 }
 function clique(ev){
  const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.tr){const c=b.dataset.tr,v=b.dataset.val;resp[c]=(c==='classe'&&resp[c]===v)?'':v;if(c==='rastreador'&&v==='Não')delete resp.rastreador_aviso;desenhar();return;}
  if(b.dataset.trx==='fechar'){if(!enviando)document.getElementById('trDlg').close();return;}
  if(b.dataset.trx==='aviso')return imprimirAviso();
  if(b.dataset.trx==='salvar')salvar();
 }
 function imprimirAviso(){
  const o=atual;if(!o)return;
  const vend=String(o.seller||'').trim().split(/\s+/)[0].toUpperCase()||'—';
  const hoje=new Date().toLocaleDateString('pt-BR');
  const html=`<!doctype html><html><head><meta charset="utf-8"><title>Aviso rastreador ${esc(o.plate)}</title><style>
@page{size:A4 landscape;margin:12mm}body{font-family:Arial,Helvetica,sans-serif;margin:0;text-align:center;color:#000}
.v{font-size:64px;font-weight:900;margin:6mm 0 4mm}.n{font-size:92px;font-weight:900;line-height:1.05;margin:4mm 0;border-top:6px solid #000;border-bottom:6px solid #000;padding:5mm 0}
.a{font-size:72px;font-weight:900;line-height:1.1;margin:6mm 0}.p{font-size:26px;margin-top:6mm}</style></head><body>
<div class="v">VEND: ${esc(vend)}</div><div class="n">NÃO ENVIAR O CARRO</div><div class="a">AGUARDANDO RETIRAR<br>RASTREADOR</div>
<div class="p">Placa <b>${esc(o.plate)}</b>${o.client?' · '+esc(o.client):''} · ${hoje}</div></body></html>`;
  const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';document.body.appendChild(f);
  const marcar=()=>{if(atual===o&&!resp.rastreador_aviso){resp.rastreador_aviso=new Date().toISOString();desenhar();}};
  f.onload=()=>{try{f.contentWindow.onafterprint=marcar;f.contentWindow.focus();f.contentWindow.print();}catch(e){}setTimeout(marcar,1500);setTimeout(()=>f.remove(),60000);};
  f.srcdoc=html;
 }
 function mudou(ev){const t=ev.target.dataset.foto;if(!t)return;const arq=[...(ev.target.files||[])].filter(f=>f.type.startsWith('image/'));fotos[t]=t==='avaria'?[...fotos[t],...arq].slice(0,8):arq.slice(0,1);desenhar();}
 function erro(m){const p=document.getElementById('trMsg');if(p){p.textContent=m;p.scrollIntoView({block:'center',behavior:'smooth'});}}
 async function salvar(){
  if(enviando)return;
  const corOk=String(resp.cor||'').replace('__outra','').trim().length>=3;
  const falta=!corOk?'Marque a COR do carro (obrigatória).':!fotos.carro.length&&role()!=='gerente'?'Tire a foto do carro (ou escolha na galeria).':!resp.chave?'Marque a chave reserva.':!resp.manual?'Marque o manual.':!resp.kit?'Marque o kit.':!resp.avaria?'Marque se tem avaria.':resp.avaria==='Sim'&&String(resp.descricao||'').trim().length<2?'Escreva qual é a avaria.':resp.eletrico==='Sim'&&!resp.carregador?'Marque se tem carregador.':resp.blindado==='Sim'&&!resp.delaminacao?'Marque se tem delaminação.':!resp.rastreador?'Marque se tem rastreador.':resp.rastreador==='Sim'&&!resp.rastreador_aviso?'Imprima o aviso do rastreador antes de finalizar.':'';
  if(falta)return erro(falta);
  enviando=true;desenhar();
  try{
   const lista=[];const todas=[...fotos.carro.map(f=>['principal',f]),...(resp.chave==='Testada'?fotos.chave.map(f=>['chave',f]):[]),...(resp.manual==='Tem'?fotos.manual.map(f=>['manual',f]):[]),...(resp.avaria==='Sim'?fotos.avaria.map(f=>['avaria',f]):[])];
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
 if(app&&window.MutationObserver)new MutationObserver(()=>{if(!pondo&&!document.getElementById('azzTrocaChip')&&lista().length)colocar();}).observe(app,{childList:true});
 setInterval(colocar,4000);
 const st=document.createElement('style');st.textContent=`#trDlg{border:0;border-radius:18px;padding:16px;width:min(520px,94vw);max-height:92vh;overflow:auto;color:#16243a}#trDlg::backdrop{background:rgba(15,30,54,.55)}
 .trHead{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;margin-bottom:8px}.trX{border:0;background:#eef2f7;border-radius:10px;width:40px;height:40px;font-size:18px;cursor:pointer}
 .trLinha{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-top:1px solid #eef1f5;flex-wrap:wrap}.trLinha>span{font-weight:700;font-size:15px}.trSub{border-top:0;padding-top:0;padding-left:18px}.trSub>span{font-weight:600;color:#475569}
 .trBts{display:flex;gap:6px}.trBts button{border:2px solid #cfd8e6;background:#fff;border-radius:10px;padding:9px 14px;font:inherit;font-weight:700;font-size:14px;cursor:pointer;color:#16243a;min-width:84px}
 .trBts button.on{background:#2f5fd0;border-color:#2f5fd0;color:#fff}
 .trTxt{width:100%;box-sizing:border-box;border:1px solid #cfd8e6;border-radius:10px;padding:10px;font:inherit;margin:2px 0 8px;min-height:44px}
 .trFoto{display:inline-block;margin:0 0 8px;color:#1e40af;font-weight:700;font-size:14px;cursor:pointer;border:1px dashed #93a8d6;border-radius:10px;padding:8px 12px}
 .trMsg{color:#b91c1c;font-weight:700;min-height:1em;margin:8px 0}.trRast{background:#fff4d6;border:1px solid #f0b44c;border-radius:12px;padding:10px 12px;margin:6px 0 10px;font-size:14px;color:#5a3c00}.trAviso{margin-top:8px;border:0;border-radius:10px;background:#b45309;color:#fff;font:inherit;font-weight:800;font-size:15px;padding:10px 14px;cursor:pointer}.trImp{color:#166534;font-weight:900}.trOk:disabled{background:#9ca3af;cursor:not-allowed}.trOk{width:100%;border:0;border-radius:14px;background:#16a34a;color:#fff;font:inherit;font-weight:800;font-size:18px;padding:15px;cursor:pointer}.trOk:disabled{opacity:.6}
 .trLembra{font-size:13px;color:#5b6b82;text-align:center;margin:10px 0 0}`;
 document.head.appendChild(st);
 window.AzzTroca={receber,atualizar:colocar,lista:abrirLista};
})();
