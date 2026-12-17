/* AZZ NEX · Pedidos ao galpão — tela rápida com botões (gerente pediu de novo em 05/12: "a base horrível voltou").
   Chassi (7) → modelo (botão) → cor (botão) → origem (botão) → 📦 Pedir. Embaixo só os que estão a caminho.
   Grava pelo mesmo caminho de antes (operacional.criarPedido). A lista antiga (editar classificação) fica num link. */
'use strict';
(function(){
 const BASE=((document.currentScript&&document.currentScript.src)||location.href).replace(/[^/]*(\?.*)?$/,'');   // gerador de PDF fica no próprio site (lib/)
 if(typeof ordersPage!=='function')return;
 const antiga=ordersPage;
 const MODELOS={'Kwid':['KWID EVO','KWID TECHNO','KWID OUTSIDER'],'Kardian':['KARDIAN VIBE','KARDIAN EVO MT','KARDIAN EVO AT','KARDIAN TECHNO','KARDIAN ICONIC'],
  'Duster':['DUSTER ZEN','DUSTER INTENSE MT','DUSTER INTENSE AUT','DUSTER ICONIC 1.6','DUSTER ICONIC 1.3'],'Niagara':['NIAGRA EVOLUTION MT','NIAGRA EVOLUTION AT','NIAGRA ICONIC'],
  'Boreal':['BOREAL EVO','BOREAL TECHNO','BOREAL ICONIC'],'Outros':['MASTER','KANGOO ADVANCE','MEGANE','OROCH']};
 const CORES=['BRANCO','PRETO','CINZA','PRATA','VERMELHO','AZUL','OUTRA'];
 const ORIGENS=['Galpão Pirangi','Campo Grande','Outra loja'];
 const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 /* 📄 PDF para o escritório (gerente 14/12): mesmo formato da planilha que ele mandava por e-mail —
    Data · Veículo · Cor · Chassi · Nome cliente · Vendedor · OBS · Insulfime · Local. */
 let pdfSel=null,pdfExtra={},pdfVendas={},pdfBuscando=false;
 const hoje=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'});
 /* 🚘 ON DEMAND (gerente 17/12): carro 0 km que já chega EMPLACADO. Cadastra chassi + placa + modelo/cor (mesma gama do galpão)
    + o que veio no carro (manual, calotas, chave reserva, tapetes, obs) → azz_on_demand_criar → abre o Receber rápido (BRES + foto do chassi). */
 let aba='galpao',od=null;
 const novoOD=()=>({ch:'',placa:'',fam:'',model:'',color:'',corOutra:'',version:'',itens:{manual:'',calotas:'',chave:'',tapetes:''},obs:'',enviando:false});
 const ITENS=[['manual','📘 Manual',['Veio','Não veio']],['calotas','🛞 Calotas',['Veio','Não veio','Roda de liga']],['chave','🔑 Chave reserva',['Veio','Não veio']],['tapetes','🧽 Tapetes',['Veio','Não veio']]];
 const odPlacaOk=p=>/^[A-Z]{3}([0-9][A-Z][0-9]{2}|[0-9]{4})$/.test(p);
 const odCor=()=>od.color==='OUTRA'?od.corOutra.trim().toUpperCase():od.color;
 function odFalta(){if(!od)return'';const f=[];if(od.ch.length<7)f.push('chassi');if(!odPlacaOk(od.placa))f.push('placa');if(!od.model)f.push('modelo');if(!odCor()||odCor().length<2)f.push('cor');
  ITENS.forEach(([k,n])=>{if(!od.itens[k])f.push(n.replace(/^\S+ /,'').toLowerCase());});return f.length?'Falta: '+f.join(', '):'';}
 function odHtml(){
  const bt=(a,v,on)=>`<button type="button" data-od="${a}" data-v="${e(v)}" class="${on?'on':''}">${e(v)}</button>`;
  return `<h2 class="ppTit">🚘 On Demand · 0 km emplacado</h2>
   <div class="ppPasso"><b>1 · Chassi (17 ou os 7 últimos)</b><input class="ppCh" data-od="ch" maxlength="17" placeholder="Ex.: 93Y...J768258" value="${e(od.ch)}" autocapitalize="characters" autocomplete="off" spellcheck="false"></div>
   <div class="ppPasso"><b>2 · Placa</b><input class="ppCh" data-od="placa" maxlength="8" placeholder="Ex.: ABC1D23" value="${e(od.placa)}" autocapitalize="characters" autocomplete="off" spellcheck="false"></div>
   <div class="ppPasso"><b>3 · Modelo</b><div class="ppBts">${Object.keys(MODELOS).map(f=>bt('fam',f,od.fam===f)).join('')}</div>
    ${od.fam?`<div class="ppBts sub">${MODELOS[od.fam].map(m=>bt('model',m,od.model===m)).join('')}</div>`:''}</div>
   <div class="ppPasso"><b>4 · Cor</b><div class="ppBts">${CORES.map(c=>bt('color',c,od.color===c)).join('')}</div>
    ${od.color==='OUTRA'?`<input class="ppVer" data-od="corOutra" placeholder="Qual cor?" value="${e(od.corOutra)}">`:''}
    <input class="ppVer" data-od="version" placeholder="Versão / complemento (opcional)" value="${e(od.version)}"></div>
   <div class="ppPasso"><b>5 · O que veio no carro</b>
    ${ITENS.map(([k,n,ops])=>`<div class="odItem"><span>${n}</span><div class="ppBts">${ops.map(o=>`<button type="button" data-od="item" data-k="${k}" data-v="${e(o)}" class="${od.itens[k]===o?'on':''}">${e(o)}</button>`).join('')}</div></div>`).join('')}
    <textarea class="ppVer" data-od="obs" rows="2" placeholder="Obs.: veio mais alguma coisa? (ex.: triângulo, macaco, documento, kit…)">${e(od.obs)}</textarea></div>
   <button type="button" class="ppOk" data-od="salvar" ${odFalta()||od.enviando?'disabled':''}>${od.enviando?'Salvando…':'✅ Cadastrar e receber'}</button>
   <p class="ppMuted odFalta">${od.enviando?'':odFalta()}</p>
   <p class="ppMuted">Depois de cadastrar abre o <b>Receber</b> do carro (BRES + foto do chassi), igual ao 0 km do galpão.</p>`;
 }
 async function odSalvar(){
  if(!od||od.enviando||odFalta())return;
  const ch7=od.ch.slice(-7);
  if((db.orders||[]).some(o=>o.chassis===ch7)||(typeof findcar==='function'&&findcar(ch7)))return msg('Esse chassi já está cadastrado.');
  const itens={...od.itens,obs:od.obs.trim()};
  const o={chassis:od.ch,plate:od.placa,model:od.model,color:odCor(),version:od.version.trim(),itens};
  od.enviando=true;pintar();let ok=false;
  try{ok=await operationalAction(()=>operacional.criarOnDemand(o),{message:'🚘 On Demand '+ch7+' · '+o.plate+' cadastrado. Agora complete o recebimento.'});}
  finally{if(ok){od=null;aba='galpao';if(window.AzzReceber&&AzzReceber.abrir0km)AzzReceber.abrir0km(ch7);else go('receber');}else if(od){od.enviando=false;pintar();}}
 }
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
  const abas=`<div class="odAbas"><button type="button" data-od="aba" data-v="galpao" class="${aba==='galpao'?'on':''}">📦 Pedido ao galpão</button><button type="button" data-od="aba" data-v="od" class="${aba==='od'?'on':''}">🚘 On Demand · 0 km emplacado</button></div>`;
  if(aba==='od'){if(!od)od=novoOD();b.innerHTML=abas+odHtml();return;}
  const vindo=(db.orders||[]).filter(o=>o.status==='pedido');
  b.innerHTML=abas+`<h2 class="ppTit">📦 Pedir carro ao galpão</h2>
   <div class="ppPasso"><b>1 · Chassi (7 últimos)</b><input class="ppCh" data-pp="ch" maxlength="7" placeholder="Ex.: J768258" value="${e(st.ch)}" autocapitalize="characters" autocomplete="off" spellcheck="false"></div>
   <div class="ppPasso"><b>2 · Modelo</b><div class="ppBts">${Object.keys(MODELOS).map(f=>`<button type="button" data-pp="fam" data-v="${f}" class="${st.fam===f?'on':''}">${f}</button>`).join('')}</div>
    ${st.fam?`<div class="ppBts sub">${MODELOS[st.fam].map(m=>`<button type="button" data-pp="model" data-v="${e(m)}" class="${st.model===m?'on':''}">${e(m)}</button>`).join('')}</div>`:''}</div>
   <div class="ppPasso"><b>3 · Cor</b><div class="ppBts">${CORES.map(c=>`<button type="button" data-pp="color" data-v="${c}" class="${st.color===c?'on':''}">${c}</button>`).join('')}</div></div>
   <div class="ppPasso"><b>4 · Vem de</b><div class="ppBts">${ORIGENS.map(c=>`<button type="button" data-pp="origin" data-v="${e(c)}" class="${st.origin===c?'on':''}">${e(c)}</button>`).join('')}</div>
    <input class="ppVer" data-pp="version" placeholder="Versão / complemento (opcional)" value="${e(st.version)}"></div>
   <button type="button" class="ppOk" data-pp="pedir" ${ok()&&!st.enviando?'':'disabled'}>${st.enviando?'Salvando…':'📦 Pedir'+(st.model?' · '+e(st.model):'')+(st.ch.length===7?' · '+e(st.ch):'')}</button>
   <h3 class="ppSub">🚚 A caminho · ${vindo.length}</h3>
   ${vindo.map(o=>`<div class="ppItem"><b>${e(o.chassis)}</b><span>${e(o.model||'')} · ${e(o.color||'')}</span><small>${e(o.origin||'')}</small></div>`).join('')||'<p class="ppMuted">Nenhum carro a caminho.</p>'}
   ${pdfHtml(vindo)}
   <button type="button" class="ppLink" onclick="AzzPedir.antiga()">Lista completa de pedidos · editar classificação</button>`;
 }
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('#ppBox button[data-pp]');if(!b)return;const a=b.dataset.pp;
  if(a==='fam'){st.fam=b.dataset.v;if(!MODELOS[st.fam].includes(st.model))st.model='';if(MODELOS[st.fam].length===1)st.model=MODELOS[st.fam][0];return pintar();}
  if(a==='model'||a==='color'||a==='origin'){st[a]=b.dataset.v;return pintar();}
  if(a==='pedir')pedir();
  if(a==='pdf')gerarPdf();
  if(a==='pdfTodos'){const v=(db.orders||[]).filter(o=>o.status==='pedido');pdfSel=new Set(pdfSel&&pdfSel.size===v.length?[]:v.map(o=>o.chassis));pintar();}
 });
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('#ppBox button[data-od]');if(!b)return;const a=b.dataset.od,v=b.dataset.v;
  if(a==='aba'){aba=v;return pintar();}
  if(!od)return;
  if(a==='fam'){od.fam=v;if(!MODELOS[v].includes(od.model))od.model='';if(MODELOS[v].length===1)od.model=MODELOS[v][0];return pintar();}
  if(a==='model'||a==='color'){od[a]=v;return pintar();}
  if(a==='item'){od.itens[b.dataset.k]=v;return pintar();}
  if(a==='salvar')odSalvar();
 });
 document.addEventListener('input',ev=>{
  const t=ev.target.closest('#ppBox [data-od]');if(!t||!od||t.tagName==='BUTTON')return;const k=t.dataset.od;
  if(k==='ch'){t.value=t.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,17);od.ch=t.value;}
  else if(k==='placa'){t.value=t.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,7);od.placa=t.value;}
  else od[k]=t.value;
  const bt=document.querySelector('#ppBox [data-od="salvar"]'),f=document.querySelector('#ppBox .odFalta');
  if(bt)bt.disabled=!!odFalta();if(f)f.textContent=odFalta();
 });
 document.addEventListener('change',ev=>{
  const t=ev.target.closest('#ppBox [data-pdf]');if(!t)return;const ch=t.dataset.ch,k=t.dataset.pdf;
  if(k==='sel'){t.checked?pdfSel.add(ch):pdfSel.delete(ch);return pintar();}
  pdfExtra[ch]=pdfExtra[ch]||{};pdfExtra[ch][k]=t.type==='checkbox'?t.checked:t.value;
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
   if(pdfSel)pdfSel.add(order.chassis);
   st={ch:'',fam:'',model:'',color:'',origin:st.origin,version:'',enviando:false};}
  finally{st.enviando=false;pintar();}
 }
 function pdfHtml(vindo){
  if(!vindo.length)return '';
  if(!pdfSel)pdfSel=new Set(vindo.filter(o=>String(o.createdAtISO||'').slice(0,10)===hoje()||new Date(o.createdAtISO||0).toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'})===hoje()).map(o=>o.chassis));
  buscarVendas(vindo);
  const n=vindo.filter(o=>pdfSel.has(o.chassis)).length;
  return `<div class="ppPdf"><h3 class="ppSub">📄 PDF para o escritório</h3>
   <p class="ppMuted">Marque os carros do pedido (os de hoje já vêm marcados), confira OBS e insulfilm e gere o PDF para mandar por e-mail.</p>
   <table class="ppTab"><thead><tr><th><button type="button" data-pp="pdfTodos" class="ppMini">todos</button></th><th>Chassi</th><th>Veículo</th><th>Cliente · Vendedor</th><th>OBS</th><th>Insulfime</th><th>Local</th></tr></thead><tbody>
   ${vindo.map(o=>{const x=pdfExtra[o.chassis]||{},vd=pdfVendas[o.chassis]||{},on=pdfSel.has(o.chassis);
     return `<tr class="${on?'on':''}"><td><input type="checkbox" data-pdf="sel" data-ch="${e(o.chassis)}" ${on?'checked':''}></td><td><b>${e(o.chassis)}</b></td><td>${e(veiculo(o.model))} · ${e(o.color||'')}</td>
      <td>${e(primeiro(vd.cliente||o.client))||'<span class="ppMuted">—</span>'} · ${e(vd.vendedor||o.seller||'')||'<span class="ppMuted">—</span>'}</td>
      <td><input data-pdf="obs" data-ch="${e(o.chassis)}" value="${e(x.obs||'')}" placeholder="Ex.: URGENTE"></td>
      <td style="text-align:center"><input type="checkbox" data-pdf="insul" data-ch="${e(o.chassis)}" ${x.insul?'checked':''}></td>
      <td><input data-pdf="local" data-ch="${e(o.chassis)}" value="${e(x.local??'')}" placeholder="—"></td></tr>`;}).join('')}
   </tbody></table>
   <button type="button" class="ppOk ppPdfBt" data-pp="pdf" ${n?'':'disabled'}>📄 Gerar PDF · ${n} carro${n===1?'':'s'}</button></div>`;
 }
 const veiculo=m=>String(m||'').toUpperCase().replace(/^NIAGRA/,'NIAGARA').split(/\s+/)[0]||'';
 const primeiro=n=>String(n||'').trim().toUpperCase().split(/\s+/)[0]||'';
 async function buscarVendas(vindo){
  const falta=vindo.map(o=>o.chassis).filter(c=>!(c in pdfVendas));if(!falta.length||pdfBuscando)return;
  pdfBuscando=true;falta.forEach(c=>pdfVendas[c]=pdfVendas[c]||{});
  try{const s=JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');if(!s?.access_token)return;
   const h={apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+s.access_token};
   const lista=falta.map(c=>encodeURIComponent(c)).join(',');
   const r=await fetch(AZZ_CONFIG.url+'/rest/v1/vendas?select=chassi,cliente,vendedor&cancelada_em=is.null&chassi=in.('+lista+')',{headers:h});
   if(r.ok)for(const v of await r.json())pdfVendas[String(v.chassi).toUpperCase()]={cliente:v.cliente,vendedor:v.vendedor};
   const r2=await fetch(AZZ_CONFIG.url+'/rest/v1/dealernet_pedidos?select=chassi,cliente,vendedor&or=('+falta.map(c=>'chassi.ilike.*'+encodeURIComponent(c)).join(',')+')',{headers:h});
   if(r2.ok)for(const d of await r2.json()){const c=String(d.chassi||'').toUpperCase().slice(-7);if(pdfVendas[c]&&!pdfVendas[c].cliente)pdfVendas[c]={cliente:d.cliente,vendedor:String(d.vendedor||'').split(/\s+/)[0]};}
  }catch{}finally{pdfBuscando=false;}
  pintar();
 }
 function carregar(src){return new Promise((ok,erro)=>{const x=document.createElement('script');x.src=src;x.onload=ok;x.onerror=()=>erro(new Error('não carregou o gerador de PDF'));document.head.appendChild(x);});}
 async function gerarPdf(){
  const vindo=(db.orders||[]).filter(o=>o.status==='pedido'&&pdfSel.has(o.chassis));if(!vindo.length)return;
  const bt=document.querySelector('#ppBox .ppPdfBt');if(bt){bt.disabled=true;bt.textContent='Gerando PDF…';}
  try{
   if(!window.jspdf)await carregar(BASE+'lib/jspdf.umd.min.js');
   if(!window.jspdf?.jsPDF?.API?.autoTable)await carregar(BASE+'lib/jspdf.plugin.autotable.min.js');
   const doc=new window.jspdf.jsPDF({orientation:'landscape',unit:'mm',format:'a4'});
   const d=hoje().split('-').reverse().join('/');
   doc.setFont('helvetica','bold');doc.setFontSize(16);doc.text('Data : '+d,148.5,22,{align:'center'});
   doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(90);doc.text('Pedido de carros ao galpão · Renault Azzurra Caxias',148.5,28,{align:'center'});doc.setTextColor(0);
   const linhas=vindo.map(o=>{const x=pdfExtra[o.chassis]||{},vd=pdfVendas[o.chassis]||{};
    return [veiculo(o.model),String(o.color||'').toUpperCase(),o.chassis,primeiro(vd.cliente||o.client),String(vd.vendedor||o.seller||'').toUpperCase(),String(x.obs||'').toUpperCase(),x.insul?'SIM':'',String(x.local??'').toUpperCase()];});
   doc.autoTable({startY:34,head:[['Veículo','Cor','Chassi','NOME CLIENTE','Vendedor','OBS','Insulfime','Local']],body:linhas,theme:'grid',
    styles:{font:'helvetica',fontSize:11,halign:'center',valign:'middle',cellPadding:2.6,lineColor:[0,0,0],lineWidth:.25,textColor:[0,0,0]},
    headStyles:{fillColor:[255,255,255],textColor:[0,0,0],fontStyle:'bold',lineWidth:.6},bodyStyles:{fontStyle:'bold'},
    columnStyles:{0:{cellWidth:34},1:{cellWidth:34},2:{cellWidth:32},3:{cellWidth:40},4:{cellWidth:38},5:{cellWidth:36},6:{cellWidth:24},7:{cellWidth:29}},margin:{left:15,right:15}});
   const nome='Pedido galpao '+d.replace(/\//g,'-')+'.pdf';
   const blob=doc.output('blob'),url=URL.createObjectURL(blob);
   const a=document.createElement('a');a.href=url;a.download=nome;document.body.appendChild(a);a.click();a.remove();
   setTimeout(()=>window.open(url,'_blank'),300);setTimeout(()=>URL.revokeObjectURL(url),120000);
   if(window.azzToastOk)azzToastOk('📄 PDF salvo em Downloads: '+nome);
  }catch(err){msg('Não gerou o PDF: '+(err.message||err));}
  finally{pintar();}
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
 .ppPdf{margin-top:18px;border-top:2px solid #eef1f5;padding-top:6px}.ppTab{width:100%;border-collapse:collapse;font-size:13px;margin:8px 0}.ppTab th,.ppTab td{border-bottom:1px solid #e6eaf1;padding:6px 5px;text-align:left;vertical-align:middle}.ppTab th{font-size:11px;color:#5b6b82;text-transform:uppercase}.ppTab tr.on td{background:#f0fdf4}.ppTab input:not([type]){width:100%;box-sizing:border-box;border:1px solid #cfd7e6;border-radius:8px;padding:5px 7px;font:inherit;font-size:13px;min-width:70px}.ppTab input[type=checkbox]{width:18px;height:18px}.ppMini{border:1px solid #cfd7e6;background:#fff;border-radius:7px;font:inherit;font-size:11px;padding:2px 6px;cursor:pointer}.ppPdfBt{background:#2758df}
 .odAbas{display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap}.odAbas button{flex:1;min-width:180px;border:2px solid #cfd7e6;background:#fff;border-radius:12px;padding:10px 12px;font:inherit;font-weight:900;cursor:pointer;color:#16324f}.odAbas button.on{background:#16324f;border-color:#16324f;color:#fff}
 .odItem{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:6px 0}.odItem>span{min-width:140px;font-weight:700}
 .ppLink{border:0;background:none;color:#5b6b82;text-decoration:underline;font:inherit;font-size:13px;margin:14px 0 6px;cursor:pointer;padding:0}`;
 document.head.appendChild(css);
})();
