/* AZZ NEX · Vendas · Carros com prêmio (bônus da diretoria) — pedido do gerente 05/12.
   A diretoria põe valor a receber em alguns carros; o vendedor só recebe depois de faturar; para receber, o gerente
   lança no HOMES (pedido + nota fiscal) e solicita o pagamento.
   Planilha (coluna Bônus): 🔴 A lançar → toque → 🟡 Solicitado (lançado no HOMES) → toque → 🟢 Pago.
   Botão 🏆 Prêmios (topo): marcar carro com prêmio (valor), anexar PEDIDO e NOTA (PDF) e ver/baixar/imprimir os dois.
   Campos: vendas.bonus_status / bonus_valor / bonus_obs / bonus_pedido_storage / bonus_nf_storage. Bucket azz-nex-vendas-notas/premios/<id>/ */
'use strict';
(function(){
 const ger=()=>typeof papel==='function'&&papel()==='gerente';
 const COR={ 'A lançar':['🔴','#fdecec','#b91c1c','#f3b4b4'], 'Solicitado':['🟡','#fff4d6','#8a5a00','#f0b44c'], 'Lançado':['🟡','#fff4d6','#8a5a00','#f0b44c'], 'Pago':['🟢','#dcfce7','#166534','#4ade80'] };
 const INICIO='2026-11-30';   // prêmios contam a partir da semana de 30/11 (gerente 05/12); antes disso fica só o texto antigo
 const tem=v=>v&&COR[v.bonus_status]&&(+v.bonus_valor>0||String(v.data_venda||v.criado_em||'').slice(0,10)>=INICIO);
 const reais=n=>n==null||n===''?'':'R$ '+(+n).toLocaleString('pt-BR',{maximumFractionDigits:0});
 const rot=s=>s==='Lançado'?'Lançado':s;
 const PROX={'A lançar':'Solicitado','Solicitado':'Pago','Lançado':'Pago'};

 // célula da coluna Bônus na planilha
 window.azzPremioCell=function(v){
  if(!tem(v))return `<span class="prmVelho">${esc(v.bonus_status&&v.bonus_status!=='Sem bônus'?v.bonus_status:'')}</span>`;
  const [ic,bg,cor,bd]=COR[v.bonus_status];
  const t=`${ic} ${reais(v.bonus_valor)||rot(v.bonus_status)}`;
  const tip=`Prêmio ${reais(v.bonus_valor)} · ${rot(v.bonus_status)}${v.bonus_obs?' · '+v.bonus_obs:''}`;
  return ger()?`<button type="button" class="prmChip" data-premio="ciclo" data-id="${v.id}" title="${esc(tip)} · toque para avançar" style="background:${bg};color:${cor};border-color:${bd}">${t}</button><button type="button" class="prmDoc" data-premio="abrir" data-id="${v.id}" title="Pedido e nota do prêmio">📎</button>`
   :`<span class="prmChip" title="${esc(tip)}" style="background:${bg};color:${cor};border-color:${bd}">${t}</span>`;
 };

 async function salvar(v,body){
  body.bonus_atualizado_em=new Date().toISOString();
  await api(`vendas?id=eq.${v.id}`,{method:'PATCH',body,prefer:'return=minimal'});
  Object.assign(v,body);
 }
 async function enviarPdf(v,tipo,file){
  const head=new Uint8Array(await file.slice(0,4).arrayBuffer());
  if(String.fromCharCode(...head)!=='%PDF')throw new Error('O arquivo precisa ser PDF.');
  const caminho=`premios/${v.id}/${tipo}-${Date.now()}.pdf`;
  const r=await fetch(SB.url+'/storage/v1/object/azz-nex-vendas-notas/'+caminho,{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+await token(),'Content-Type':'application/pdf','x-upsert':'true'},body:file});
  if(!r.ok)throw new Error('Não enviou o PDF ('+r.status+').');
  await salvar(v,tipo==='pedido'?{bonus_pedido_storage:caminho}:{bonus_nf_storage:caminho});
 }

 document.addEventListener('click',async ev=>{
  const b=ev.target.closest('[data-premio]');if(!b)return;
  ev.stopPropagation();ev.preventDefault();
  if(!ger())return;
  const v=VENDAS.find(x=>x.id===b.dataset.id);
  const a=b.dataset.premio;
  try{
   if(a==='ciclo'){
    let novo=PROX[v.bonus_status];
    if(!novo){if(!confirm('Prêmio já está PAGO. Voltar para "A lançar"?'))return;novo='A lançar';}
    if(novo==='Solicitado'&&!(v.bonus_pedido_storage&&(v.nf_storage||v.bonus_nf_storage))&&!confirm('Falta anexar '+[!v.bonus_pedido_storage?'o PEDIDO':'',!(v.nf_storage||v.bonus_nf_storage)?'a NOTA':''].filter(Boolean).join(' e ')+' (📎). Marcar como solicitado assim mesmo?'))return;
    b.disabled=true;await salvar(v,{bonus_status:novo});renderPlanilha();if(document.getElementById('dlgPremios')?.open)pintar();
    aviso(novo==='Pago'?'🟢 Prêmio pago.':novo==='Solicitado'?'🟡 Prêmio lançado/solicitado no HOMES.':'🔴 Prêmio a lançar.');return;
   }
   if(a==='abrir'){abrir(v.id);return;}
   if(a==='lista'){abrir();return;}
   if(a==='marcar'){
    const q=document.getElementById('prmBusca').value.trim().toUpperCase(),valor=+String(document.getElementById('prmValor').value).replace(/\./g,'').replace(',','.');
    const obs=document.getElementById('prmObs').value.trim();
    if(!q)return aviso('Digite o pedido, o chassi ou o cliente.',true);
    if(!(valor>0))return aviso('Informe o valor do prêmio.',true);
    const ach=VENDAS.filter(x=>!x.cancelada_em&&(String(x.pedido||'')===q||String(x.chassi||'').toUpperCase()===q.slice(-7)||String(x.cliente||'').toUpperCase().includes(q)));
    if(ach.length!==1)return aviso(ach.length?ach.length+' vendas encontradas — use o nº do pedido ou o chassi.':'Venda não encontrada (pedido, chassi ou cliente).',true);
    await salvar(ach[0],{bonus_status:ach[0].bonus_status&&COR[ach[0].bonus_status]?ach[0].bonus_status:'A lançar',bonus_valor:valor,bonus_obs:obs||null});
    renderPlanilha();sel=ach[0].id;pintar();aviso('🏆 Prêmio marcado: '+(ach[0].cliente||ach[0].pedido));return;
   }
   if(a==='valor'){const n=prompt('Valor do prêmio (R$):',v.bonus_valor||'');if(n==null)return;const x=+String(n).replace(/\./g,'').replace(',','.');if(!(x>0))return aviso('Valor inválido.',true);await salvar(v,{bonus_valor:x});renderPlanilha();pintar();return;}
   if(a==='tirar'){if(!confirm('Tirar o prêmio desta venda?'))return;await salvar(v,{bonus_status:'Sem bônus',bonus_valor:null});renderPlanilha();pintar();return;}
   if(a==='up'){const i=document.createElement('input');i.type='file';i.accept='application/pdf';i.onchange=async()=>{const f=i.files?.[0];if(!f)return;try{aviso('Enviando…');await enviarPdf(v,b.dataset.tipo,f);pintar();aviso('📄 '+(b.dataset.tipo==='pedido'?'Pedido':'Nota')+' anexado.');}catch(e){aviso(e.message,true);}};i.click();return;}
  }catch(e){aviso('Não salvou: '+(e.message||e),true);}
 },true);

 let sel=null,filtro='aberto';
 function abrir(id){
  let d=document.getElementById('dlgPremios');
  if(!d){d=document.createElement('dialog');d.id='dlgPremios';document.body.appendChild(d);
   d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-prmx]'))d.close();const f=e.target.closest('[data-prmf]');if(f){filtro=f.dataset.prmf;sel=null;pintar();}});}
  sel=id||null;pintar();if(!d.open)d.showModal();
 }
 function pintar(){
  const d=document.getElementById('dlgPremios');if(!d)return;
  const todos=VENDAS.filter(v=>!v.cancelada_em&&tem(v));
  const lista=todos.filter(v=>sel?v.id===sel:filtro==='todos'?true:filtro==='pago'?v.bonus_status==='Pago':v.bonus_status!=='Pago')
   .sort((a,b)=>(a.bonus_status==='Pago')-(b.bonus_status==='Pago')||String(b.competencia).localeCompare(String(a.competencia)));
  const soma=s=>todos.filter(v=>s.includes(v.bonus_status)).reduce((t,v)=>t+(+v.bonus_valor||0),0);
  const pdf=(cam,nome,tipo,v,podeTrocar)=>cam?`<a class="nota prmPdf" href="#" data-nf="${esc(cam)}" data-nfnome="${esc(nome)}">📄 ${tipo==='pedido'?'Pedido':'Nota'}</a>${podeTrocar?`<button type="button" class="prmMini" data-premio="up" data-tipo="${tipo}" data-id="${v.id}">trocar</button>`:''}`:`<button type="button" class="prmUp" data-premio="up" data-tipo="${tipo}" data-id="${v.id}">📤 Anexar ${tipo==='pedido'?'pedido':'nota'} (PDF)</button>`;
  d.innerHTML=`<div class="dlg-head"><h2>🏆 Carros com prêmio</h2><button class="mini" data-prmx>Fechar</button></div>
  <div class="prmCorpo">
   <div class="prmResumo"><span style="color:#b91c1c">🔴 A lançar <b>${reais(soma(['A lançar']))||'R$ 0'}</b></span><span style="color:#8a5a00">🟡 Solicitado <b>${reais(soma(['Solicitado','Lançado']))||'R$ 0'}</b></span><span style="color:#166534">🟢 Pago <b>${reais(soma(['Pago']))||'R$ 0'}</b></span></div>
   <details class="prmNovo" ${todos.length?'':'open'}><summary>＋ Marcar carro com prêmio</summary>
    <div class="prmForm"><input id="prmBusca" placeholder="Nº do pedido, chassi ou cliente"><input id="prmValor" inputmode="decimal" placeholder="Valor R$"><input id="prmObs" placeholder="Obs. (ex.: campanha diretoria dez)"><button type="button" class="btn primary" data-premio="marcar">Marcar</button></div></details>
   ${sel?`<button type="button" class="prmMini" data-prmf="aberto">← todos os prêmios</button>`:`<div class="prmFiltros">${[['aberto','Em aberto'],['pago','Pagos'],['todos','Todos']].map(([k,t])=>`<button type="button" data-prmf="${k}" class="${filtro===k?'on':''}">${t}</button>`).join('')}</div>`}
   ${lista.map(v=>{const [ic,bg,cor,bd]=COR[v.bonus_status];const fat=['FAT','REFAT'].includes(v.situacao);
    return `<div class="prmItem" style="border-left-color:${bd}">
     <div class="prmTop"><div><b>${esc(v.cliente||'')}</b> · ${esc(v.vendedor||'')}<br><small>Pedido ${esc(v.pedido||'')} · ${esc(v.modelo||'')} · ${esc(v.chassi||'')} · ${esc(v.competencia||'')} · ${esc(v.situacao||'')}${v.nf_numero?' NF '+esc(v.nf_numero):''}${v.bonus_obs?' · '+esc(v.bonus_obs):''}</small></div>
      <button type="button" class="prmChip big" data-premio="ciclo" data-id="${v.id}" style="background:${bg};color:${cor};border-color:${bd}">${ic} ${reais(v.bonus_valor)||''} · ${rot(v.bonus_status)}</button></div>
     ${!fat?'<p class="prmAviso">⏳ Ainda não faturou — o prêmio só é pago depois do faturamento.</p>':''}
     <div class="prmDocs">${pdf(v.bonus_pedido_storage,'Pedido '+(v.pedido||'')+' - '+(v.cliente||''),'pedido',v,true)} ${v.nf_storage?pdf(v.nf_storage,'NF '+(v.nf_numero||'')+' - '+(v.cliente||''),'nota',v,false):pdf(v.bonus_nf_storage,'NF '+(v.nf_numero||'')+' - '+(v.cliente||''),'nota',v,true)}
      <button type="button" class="prmMini" data-premio="valor" data-id="${v.id}">✏️ valor</button><button type="button" class="prmMini" data-premio="tirar" data-id="${v.id}">tirar prêmio</button></div>
    </div>`;}).join('')||'<p class="sub" style="padding:8px 0">Nenhum carro com prêmio aqui.</p>'}
   <p class="sub">Toque no selo para avançar: 🔴 A lançar → 🟡 Solicitado (lançado no HOMES) → 🟢 Pago. A nota vem sozinha quando o robô acha a NF; senão, anexe.</p>
  </div>`;
 }

 // botão no topo (só gerente)
 function botao(){
  const l=document.getElementById('btnLancar');if(!l||document.getElementById('btnPremios'))return;
  const b=document.createElement('button');b.id='btnPremios';b.className='btn';b.type='button';b.dataset.premio='lista';b.textContent='🏆 Prêmios';
  l.before(b);
 }
 setInterval(()=>{const b=document.getElementById('btnPremios');if(!b)botao();else b.hidden=!ger();},1500);

 const st=document.createElement('style');st.textContent=`
 .prmChip{border:1px solid;border-radius:999px;padding:2px 8px;font:inherit;font-size:11px;font-weight:800;cursor:pointer;white-space:nowrap}
 span.prmChip{cursor:default}.prmChip.big{font-size:13px;padding:6px 12px}
 .prmVelho{color:#94a3b8;font-size:11px}
 .prmDoc{border:0;background:none;cursor:pointer;font-size:13px;padding:0 2px}
 #dlgPremios{width:min(760px,96vw);max-height:90vh;padding:0;border:0;border-radius:16px}
 .prmCorpo{padding:14px 20px 20px;overflow:auto;max-height:calc(90vh - 70px)}
 .prmResumo{display:flex;gap:16px;flex-wrap:wrap;font-weight:700;margin-bottom:10px}
 .prmNovo summary{cursor:pointer;font-weight:800;color:#2758df;margin:6px 0}
 .prmForm{display:grid;grid-template-columns:2fr 1fr 2fr auto;gap:8px;margin:6px 0 12px}.prmForm input{padding:9px 10px;border:1px solid #cfd7e6;border-radius:9px;font:inherit}
 .prmFiltros{display:flex;gap:6px;margin:6px 0 10px}.prmFiltros button{border:1px solid #cfd7e6;background:#fff;border-radius:999px;padding:5px 12px;font:inherit;font-weight:700;cursor:pointer}.prmFiltros button.on{background:#16324f;color:#fff;border-color:#16324f}
 .prmItem{border:1px solid #e4e9f1;border-left:5px solid;border-radius:12px;padding:10px 12px;margin:8px 0}
 .prmTop{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}.prmTop small{color:#5b6b82}
 .prmDocs{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px}
 .prmPdf{font-weight:700;text-decoration:none;background:#eef3ff;border-radius:8px;padding:5px 10px}
 .prmUp{border:1px dashed #2758df;background:#fff;color:#2758df;border-radius:8px;padding:5px 10px;font:inherit;font-weight:700;cursor:pointer}
 .prmMini{border:0;background:none;color:#5b6b82;text-decoration:underline;font:inherit;font-size:12px;cursor:pointer}
 .prmAviso{margin:6px 0 0;color:#8a5a00;font-size:13px;font-weight:600}
 @media(max-width:640px){.prmForm{grid-template-columns:1fr}}`;
 document.head.appendChild(st);
})();
