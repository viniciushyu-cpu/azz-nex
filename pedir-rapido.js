/* AZZ NEX · Pedidos ao galpão — tela rápida com botões (gerente pediu de novo em 05/12: "a base horrível voltou").
   Chassi (7) → modelo (botão) → cor (botão) → origem (botão) → 📦 Pedir. Embaixo só os que estão a caminho.
   Grava pelo mesmo caminho de antes (operacional.criarPedido). A lista antiga (editar classificação) fica num link. */
'use strict';
(function(){
 if(typeof ordersPage!=='function')return;
 const antiga=ordersPage;
 const MODELOS={'Kwid':['KWID EVO','KWID TECHNO','KWID OUTSIDER'],'Kardian':['KARDIAN VIBE','KARDIAN EVO MT','KARDIAN EVO AT','KARDIAN TECHNO','KARDIAN ICONIC'],
  'Duster':['DUSTER ZEN','DUSTER INTENSE MT','DUSTER INTENSE AUT','DUSTER ICONIC 1.6','DUSTER ICONIC 1.3'],'Niagara':['NIAGRA EVOLUTION MT','NIAGRA EVOLUTION AT','NIAGRA ICONIC'],
  'Boreal':['BOREAL EVO','BOREAL TECHNO','BOREAL ICONIC'],'Outros':['MASTER','KANGOO ADVANCE','MEGANE','OROCH']};
 const CORES=['BRANCO','PRETO','CINZA','PRATA','VERMELHO','AZUL','OUTRA'];
 const ORIGENS=['Galpão Pirangi','Campo Grande','Outra loja'];
 const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let modo='rapido',st={ch:'',fam:'',model:'',color:'',origin:'Galpão Pirangi',version:'',enviando:false};
 ordersPage=function(){
  if(modo==='antiga')return `<button type="button" class="ppLink" onclick="AzzPedir.rapido()">← Voltar para Pedir carro</button>`+antiga.apply(this,arguments);
  setTimeout(pintar,0);return `<div id="ppBox" class="card ppCard"></div>`;
 };
 const goAntes=go;go=function(t){if(t!=='pedidos')modo='rapido';return goAntes.apply(this,arguments);};
 window.AzzPedir={rapido(){modo='rapido';go('pedidos');},antiga(){modo='antiga';go('pedidos');}};
 const ok=()=>/^[A-Z0-9]{7}$/.test(st.ch)&&st.model&&st.color&&st.origin;
 function pintar(){
  const b=document.getElementById('ppBox');if(!b)return;
  const vindo=(db.orders||[]).filter(o=>o.status==='pedido');
  b.innerHTML=`<h2 class="ppTit">📦 Pedir carro ao galpão</h2>
   <div class="ppPasso"><b>1 · Chassi (7 últimos)</b><input class="ppCh" data-pp="ch" maxlength="7" placeholder="Ex.: J768258" value="${e(st.ch)}" autocapitalize="characters" autocomplete="off" spellcheck="false"></div>
   <div class="ppPasso"><b>2 · Modelo</b><div class="ppBts">${Object.keys(MODELOS).map(f=>`<button type="button" data-pp="fam" data-v="${f}" class="${st.fam===f?'on':''}">${f}</button>`).join('')}</div>
    ${st.fam?`<div class="ppBts sub">${MODELOS[st.fam].map(m=>`<button type="button" data-pp="model" data-v="${e(m)}" class="${st.model===m?'on':''}">${e(m)}</button>`).join('')}</div>`:''}</div>
   <div class="ppPasso"><b>3 · Cor</b><div class="ppBts">${CORES.map(c=>`<button type="button" data-pp="color" data-v="${c}" class="${st.color===c?'on':''}">${c}</button>`).join('')}</div></div>
   <div class="ppPasso"><b>4 · Vem de</b><div class="ppBts">${ORIGENS.map(c=>`<button type="button" data-pp="origin" data-v="${e(c)}" class="${st.origin===c?'on':''}">${e(c)}</button>`).join('')}</div>
    <input class="ppVer" data-pp="version" placeholder="Versão / complemento (opcional)" value="${e(st.version)}"></div>
   <button type="button" class="ppOk" data-pp="pedir" ${ok()&&!st.enviando?'':'disabled'}>${st.enviando?'Salvando…':'📦 Pedir'+(st.model?' · '+e(st.model):'')+(st.ch.length===7?' · '+e(st.ch):'')}</button>
   <h3 class="ppSub">🚚 A caminho · ${vindo.length}</h3>
   ${vindo.map(o=>`<div class="ppItem"><b>${e(o.chassis)}</b><span>${e(o.model||'')} · ${e(o.color||'')}</span><small>${e(o.origin||'')}</small></div>`).join('')||'<p class="ppMuted">Nenhum carro a caminho.</p>'}
   <button type="button" class="ppLink" onclick="AzzPedir.antiga()">Lista completa de pedidos · editar classificação</button>`;
 }
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('#ppBox button[data-pp]');if(!b)return;const a=b.dataset.pp;
  if(a==='fam'){st.fam=b.dataset.v;if(!MODELOS[st.fam].includes(st.model))st.model='';if(MODELOS[st.fam].length===1)st.model=MODELOS[st.fam][0];return pintar();}
  if(a==='model'||a==='color'||a==='origin'){st[a]=b.dataset.v;return pintar();}
  if(a==='pedir')pedir();
 });
 document.addEventListener('input',ev=>{
  const t=ev.target.closest('#ppBox input[data-pp]');if(!t)return;
  if(t.dataset.pp==='ch'){t.value=t.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,7);st.ch=t.value;}
  else st.version=t.value;
  const bt=document.querySelector('#ppBox .ppOk');if(bt){bt.disabled=!ok();bt.textContent='📦 Pedir'+(st.model?' · '+st.model:'')+(st.ch.length===7?' · '+st.ch:'');}
 });
 async function pedir(){
  if(!ok()||st.enviando)return;
  if((db.orders||[]).some(o=>o.chassis===st.ch)||(typeof findcar==='function'&&findcar(st.ch)))return msg('Esse chassi já está cadastrado.');
  const order={chassis:st.ch,model:st.model,color:st.color,version:st.version.trim(),origin:st.origin};
  st.enviando=true;pintar();
  try{await operationalAction(()=>operacional.criarPedido(order),{message:'📦 Pedido '+order.chassis+' ('+order.model+') criado. Já está na fila de recebimento do Alex.',next:'pedidos'});
   st={ch:'',fam:'',model:'',color:'',origin:st.origin,version:'',enviando:false};}
  finally{st.enviando=false;pintar();}
 }
 const css=document.createElement('style');css.textContent=`
 .ppCard{max-width:760px}.ppTit{margin:0 0 10px}.ppPasso{padding:10px 0;border-top:1px solid #eef1f5}.ppPasso>b{display:block;margin-bottom:6px}
 .ppCh{width:100%;box-sizing:border-box;border:2px solid #cfd7e6;border-radius:12px;padding:12px 14px;font:inherit;font-size:22px;letter-spacing:.12em;font-weight:800;text-transform:uppercase}
 .ppVer{width:100%;box-sizing:border-box;border:1px solid #cfd7e6;border-radius:10px;padding:9px 12px;font:inherit;margin-top:8px}
 .ppBts{display:flex;flex-wrap:wrap;gap:8px}.ppBts.sub{margin-top:8px;padding:8px;background:#f5f8ff;border-radius:12px}
 .ppBts button{border:2px solid #cfd7e6;background:#fff;border-radius:11px;padding:9px 14px;font:inherit;font-weight:800;font-size:14px;cursor:pointer;color:#16324f}
 .ppBts button.on{background:#2758df;border-color:#2758df;color:#fff}
 .ppOk{width:100%;margin-top:12px;border:0;border-radius:14px;background:#16a34a;color:#fff;font:inherit;font-weight:900;font-size:18px;padding:15px;cursor:pointer}.ppOk:disabled{background:#9ca3af;cursor:not-allowed}
 .ppSub{margin:18px 0 6px}.ppItem{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;border:1px solid #e4e9f1;border-radius:12px;padding:9px 12px;margin:6px 0}
 .ppItem b{color:#2758df;font-size:17px}.ppItem small{color:#5b6b82}.ppMuted{color:#5b6b82}
 .ppLink{border:0;background:none;color:#5b6b82;text-decoration:underline;font:inherit;font-size:13px;margin:14px 0 6px;cursor:pointer;padding:0}`;
 document.head.appendChild(css);
})();
