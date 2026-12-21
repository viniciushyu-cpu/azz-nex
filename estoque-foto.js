/* AZZ NEX · 📸 Foto do estoque para o grupo (21/12, gerente: "crie a opção de foto … como ela lança no grupo").
   Gera uma IMAGEM no formato da planilha que a Tailane posta no grupo VENDAS CAXIAS:
   "ESTOQUE ATUALIZADO 0KM dd/mm/aa" · Nº · MODELO · FICHA BRES · COR · CHASSI · NOME DO CLIENTE · VENDEDOR · ENTRADA
   ordem Test-drive (vermelho, com placa) → Salão (azul) → Estoque (vermelho) → Vendidos; embaixo os seminovos (modelo · placa · com/sem nota).
   No celular: 📤 Compartilhar (abre o WhatsApp); no PC: 📋 Copiar imagem (Ctrl+V no grupo) e ⬇ Baixar. Só lê o estoque do painel (db). */
'use strict';
(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const naLoja=c=>c.status==='recebido';
 const primeiro=n=>String(n||'').trim().split(/\s+/)[0]||'';
 const curta=d=>{const m=String(d||'').match(/(\d{2})\/(\d{2})\/(\d{2,4})/);return m?m[1]+'/'+m[2]+'/'+m[3].slice(-2):'';};
 const hoje=()=>{const d=new Date(Date.now()-3*3600e3);return String(d.getUTCDate()).padStart(2,'0')+'/'+String(d.getUTCMonth()+1).padStart(2,'0')+'/'+String(d.getUTCFullYear()).slice(-2);};
 // BRES como na planilha dela: dd/mm/aa (aceita 25/11/2026, 25112026, 25-11-26)
 const bresCurta=b=>{const t=String(b).trim(),m=t.match(/^(\d{2})[\/\-.]?(\d{2})[\/\-.]?(\d{2}|\d{4})$/);return m?m[1]+'/'+m[2]+'/'+m[3].slice(-2):t;};
 const temNF=c=>(c.nfDocuments||[]).length>0||!!c.nfLegacyPath||!!c.nfphoto||/feita/i.test(c.nfTransfer||'');
 const RANK={'Test-drive':0,'Salão':1,'Estoque':2,'Vendido':3};
 function linhas(){
  const D=typeof db!=='undefined'?db:{cars:[]};
  const km=(D.cars||[]).filter(c=>c.type==='novo'&&naLoja(c)).sort((a,b)=>(RANK[a.saleClass]??2.5)-(RANK[b.saleClass]??2.5)||String(a.model).localeCompare(String(b.model)));
  const semi=(D.cars||[]).filter(c=>c.type==='seminovo'&&naLoja(c));
  return {km:km.map(c=>{const k=c.saleClass||'Pendente',cli=primeiro(c.client).toUpperCase(),ven=primeiro(c.seller).toUpperCase();
   let nome,vend=ven,cor='#111';
   if(k==='Test-drive'){nome='TEST DRIVE – PLACA '+(c.plate||'');vend='TEST DRIVE';cor='#d00';}
   else if(k==='Salão'){nome=cli?'SALÃO / '+cli:'SALÃO';cor='#1d4ed8';}
   else if(k==='Estoque'){nome='ESTOQUE';vend='';cor='#d00';}
   else if(k==='Vendido'){nome=cli||'VENDIDO';}
   else{nome='A CLASSIFICAR';cor='#b45309';}
   return {modelo:String(c.model||'').toUpperCase(),bres:c.bres?('BRES: '+bresCurta(c.bres)):'',cor:String(c.color||'').toUpperCase(),chassi:String(c.chassis||'').toUpperCase(),nome,vend,entrada:curta(c.receivedAt),tinta:cor,classe:k};}),
   semi:semi.map(c=>({modelo:String(c.model||'').toUpperCase(),placa:String(c.plate||'').toUpperCase(),nota:temNF(c)?'COM NOTA':'SEM NOTA'}))};
 }
 function desenhar(){
  const L=linhas(),S=2;
  const COL=[['Nº',34],['MODELO',150],['FICHA BRES',120],['COR',70],['CHASSI',80],['NOME DO CLIENTE',220],['VENDEDOR',100],['ENTRADA',70]];
  const W=COL.reduce((t,c)=>t+c[1],0)+2,RH=20,TOP=44,HH=22;
  const H=TOP+HH+RH*(L.km.length+(L.semi.length?L.semi.length+1:0))+12;
  const cv=document.createElement('canvas');cv.width=W*S;cv.height=H*S;const g=cv.getContext('2d');g.scale(S,S);
  g.fillStyle='#fff';g.fillRect(0,0,W,H);
  g.fillStyle='#c00';g.font='bold 22px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('ESTOQUE ATUALIZADO 0KM '+hoje(),W/2,TOP/2);
  const grade=(y,h)=>{g.strokeStyle='#000';g.lineWidth=1;let x=1;g.strokeRect(1,y,W-2,h);for(const [,w] of COL.slice(0,-1)){x+=w;g.beginPath();g.moveTo(x,y);g.lineTo(x,y+h);g.stroke();}};
  const cel=(txt,x,w,y,{cor='#111',neg=false,cen=false,tam=11}={})=>{g.save();g.beginPath();g.rect(x+2,y,w-4,RH);g.clip();g.fillStyle=cor;g.font=(neg?'bold ':'')+tam+'px Arial';g.textAlign=cen?'center':'left';g.fillText(txt,cen?x+w/2:x+4,y+RH/2+1);g.restore();};
  let y=TOP;g.fillStyle='#d9e2f3';g.fillRect(1,y,W-2,HH);grade(y,HH);let x=1;for(const [t,w] of COL){g.save();g.beginPath();g.rect(x,y,w,HH);g.clip();g.fillStyle='#000';g.font='bold 11px Arial';g.textAlign='center';g.fillText(t,x+w/2,y+HH/2+1);g.restore();x+=w;}
  y+=HH;
  L.km.forEach((r,i)=>{grade(y,RH);x=1;const v=[String(i+1),r.modelo,r.bres,r.cor,r.chassi,r.nome,r.vend,r.entrada];
   v.forEach((t,j)=>{const w=COL[j][1];const tinta=(j===5||j===6||(r.classe==='Test-drive'&&j===1))?r.tinta:'#111';cel(t,x,w,y,{cor:tinta,neg:j===0||j===1||j===5,cen:j===0||j===3||j===4||j===7});x+=w;});y+=RH;});
  if(L.semi.length){g.fillStyle='#d9e2f3';g.fillRect(1,y,W-2,RH);grade(y,RH);x=1;['SEMINOVOS','MODELO','PLACA','','','','',''].forEach((t,j)=>{cel(t,x,COL[j][1],y,{neg:true,cen:j>0});x+=COL[j][1];});y+=RH;
   L.semi.forEach((r,i)=>{grade(y,RH);x=1;[String(L.km.length+i+1),r.modelo,r.placa,r.nota,'','','',''].forEach((t,j)=>{cel(t,x,COL[j][1],y,{neg:j<2,cen:j!==1,cor:j===3?(r.nota==='COM NOTA'?'#166534':'#b45309'):'#111'});x+=COL[j][1];});y+=RH;});}
  return {cv,total:L.km.length,semi:L.semi.length};
 }
 const blob=cv=>new Promise(ok=>cv.toBlob(ok,'image/png'));
 const nomeArq=()=>'Estoque 0km '+hoje().replace(/\//g,'-')+'.png';
 async function abrir(){
  const {cv,total,semi}=desenhar();const b=await blob(cv);const url=URL.createObjectURL(b);
  const f=new File([b],nomeArq(),{type:'image/png'});const podeShare=!!(navigator.canShare&&navigator.canShare({files:[f]}));
  let ov=document.getElementById('azzEstFoto');if(ov)ov.remove();ov=document.createElement('div');ov.id='azzEstFoto';
  ov.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(10,20,35,.6);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:16px';
  const bt='min-height:48px;padding:0 16px;border-radius:12px;font-size:16px;font-weight:800;cursor:pointer;border:0;color:#fff';
  ov.innerHTML=`<div style="background:#fff;border-radius:16px;max-width:980px;width:100%;padding:14px;font:15px system-ui,sans-serif;color:#0b1b2e">
   <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px"><b style="font-size:19px">📸 Foto do estoque para o grupo</b><span style="color:#475569">${total} carros 0 km${semi?` + ${semi} seminovos`:''}</span>
   <button data-x style="margin-left:auto;${bt};background:#e2e8f0;color:#0b1b2e">✕ Fechar</button></div>
   <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">${podeShare?`<button data-share style="${bt};background:#16a34a">📤 Compartilhar (WhatsApp)</button>`:''}
    <button data-copiar style="${bt};background:#2563eb">📋 Copiar imagem</button><a href="${url}" download="${esc(nomeArq())}" style="${bt};background:#334155;display:inline-flex;align-items:center;text-decoration:none">⬇ Baixar imagem</a></div>
   <p data-msg style="margin:0 0 8px;font-weight:800;color:#166534"></p>
   <img src="${url}" alt="Estoque" style="width:100%;border:1px solid #cbd5e1;border-radius:8px"></div>`;
  document.body.appendChild(ov);
  const msg=t=>{ov.querySelector('[data-msg]').textContent=t;};
  ov.addEventListener('click',async e=>{
   if(e.target===ov||e.target.closest('[data-x]')){URL.revokeObjectURL(url);ov.remove();return;}
   if(e.target.closest('[data-share]')){try{await navigator.share({files:[f],title:'Estoque 0 km '+hoje()});}catch{}return;}
   if(e.target.closest('[data-copiar]')){try{await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);msg('✅ Imagem copiada. Abra o grupo no WhatsApp e cole (Ctrl+V).');}catch{msg('Não deu para copiar neste aparelho. Use ⬇ Baixar imagem.');}}
  });
 }
 // 21/12 gerente: "está muito grande esse pdf" → PDF de 1 folha no MESMO formato da planilha do grupo
 function pdf(){
  const L=linhas(),w=window.open('','_blank');if(!w){alert('Permita pop-ups para abrir o PDF.');return;}
  const cen='style="text-align:center"';
  const km=L.km.map((r,i)=>{const t=r.tinta,p=(j)=>(j===5||j===6||(r.classe==='Test-drive'&&j===1))?` style="color:${t}"`:'';
   return `<tr><td class="c b">${i+1}</td><td class="b"${p(1)}>${esc(r.modelo)}</td><td>${esc(r.bres)}</td><td class="c">${esc(r.cor)}</td><td class="c">${esc(r.chassi)}</td><td class="b"${p(5)}>${esc(r.nome)}</td><td${p(6)}>${esc(r.vend)}</td><td class="c">${esc(r.entrada)}</td></tr>`;}).join('');
  const se=L.semi.length?`<tr class="h"><td class="b">SEMINOVOS</td><td class="c b">MODELO</td><td class="c b">PLACA</td><td colspan="5"></td></tr>`+L.semi.map((r,i)=>`<tr><td class="c b">${L.km.length+i+1}</td><td class="b">${esc(r.modelo)}</td><td class="c b">${esc(r.placa)}</td><td class="c" colspan="2" style="color:${r.nota==='COM NOTA'?'#166534':'#b45309'};font-weight:700">${r.nota}</td><td colspan="3"></td></tr>`).join(''):'';
  w.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Estoque 0km ${hoje().replace(/\//g,'-')}</title><style>
   @page{size:A4 portrait;margin:8mm}*{box-sizing:border-box}body{font:10px Arial,sans-serif;color:#111;margin:0}
   h1{color:#c00;font-size:17px;text-align:center;margin:0 0 6px}table{width:100%;border-collapse:collapse;table-layout:fixed}
   th,td{border:1px solid #000;padding:2px 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;height:17px}th,tr.h td{background:#d9e2f3;font-weight:700;text-align:center}
   .c{text-align:center}.b{font-weight:700}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}
   .bt{margin:10px 0;padding:10px 16px;font:bold 15px Arial;background:#2563eb;color:#fff;border:0;border-radius:10px;cursor:pointer}@media print{.bt{display:none}}
  </style></head><body><button class="bt" onclick="print()">🖨 Imprimir / Salvar PDF</button><h1>ESTOQUE ATUALIZADO 0KM ${hoje()}</h1>
  <table><colgroup><col style="width:4%"><col style="width:17%"><col style="width:13%"><col style="width:8%"><col style="width:9%"><col style="width:26%"><col style="width:13%"><col style="width:10%"></colgroup>
  <thead><tr><th>Nº</th><th>MODELO</th><th>FICHA BRES</th><th>COR</th><th>CHASSI</th><th>NOME DO CLIENTE</th><th>VENDEDOR</th><th>ENTRADA</th></tr></thead><tbody>${km}${se}</tbody></table></body></html>`);
  w.document.close();setTimeout(()=>{try{w.focus();w.print();}catch{}},400);
 }
 window.AzzEstoqueFoto={abrir,pdf};
})();
