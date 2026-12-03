/* AZZ NEX · Tabela de preços (Vendas) — o gerente envia o .xlsx; todos imprimem em A4 retrato.
   Colunas de CUSTO e LUCRO do arquivo nunca são guardadas nem impressas. */
(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const isNum=v=>typeof v==='number'&&isFinite(v);
 const txt=v=>{if(v==null)return'';if(v instanceof Date)return'';let t=String(v).replace(/\s+/g,' ').trim();if(/^\*+$/.test(t)||/^#(VALUE|REF|N\/A|DIV)/i.test(t)||t==='0')return'';return t;};
 const brl=v=>isNum(v)?'R$ '+Math.round(v).toLocaleString('pt-BR'):txt(v);
 let XLSXp=null;
 function carregarXLSX(){if(window.XLSX)return Promise.resolve();if(XLSXp)return XLSXp;XLSXp=new Promise((ok,er)=>{const s=document.createElement('script');s.src='https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';s.onload=ok;s.onerror=()=>er(Error('Não consegui abrir o leitor de Excel. Confira a internet.'));document.head.appendChild(s);});return XLSXp;}
 /* lê a planilha no formato da tabela da Renault Azzurra */
 function interpretar(aoa){
  const linhas=aoa.map(r=>Array.from({length:10},(_,i)=>r?.[i]??null));
  let titulo='';const secoes=[],opcionais=[],notas=[];let cur=null;
  for(const r of linhas){
   const [A,B,C,D,E,F,G,H,I,J]=r;
   if(!titulo&&txt(A)&&!txt(B)){titulo=txt(A);continue;}
   if(txt(A).toUpperCase()==='VEICULO'||txt(A).toUpperCase()==='VEÍCULO'){cur={rotulos:{D:txt(D)||'PVC',E:txt(E),F:/^chassis/i.test(txt(F))?'Preço':txt(F)},obsF:/^chassis/i.test(txt(F))?txt(F):'',linhas:[]};secoes.push(cur);continue;}
   if(![A,B,C,D,E,F,I,J].some(v=>txt(v)||isNum(v)))continue;
   const ehOpc=(isNum(D)&&D<20000&&!isNum(E))||(opcionais.length&&txt(A));
   if(ehOpc){opcionais.push({veiculo:txt(A),item:txt(B),versao:txt(C),valor:isNum(D)?D:null});[E,F,I,J].forEach(v=>{const t=txt(v);if(t&&t.length>15)notas.push(t);});continue;}
   if(!cur){cur={rotulos:{D:'PVC',E:'Preço',F:''},linhas:[]};secoes.push(cur);}
   cur.linhas.push({veiculo:txt(A),modelo:txt(B),cor:isNum(C)?String(C):txt(C),pvc:isNum(D)?D:txt(D),e:isNum(E)?E:txt(E),f:isNum(F)?F:txt(F),obs:[txt(I),txt(J)].filter(Boolean).join(' · ')});
  }
  return {titulo,secoes:secoes.filter(s=>s.linhas.length),opcionais,notas:[...new Set(notas)]};
 }
 function html(t){
  const sec=t.secoes.map(s=>{
   const temF=s.linhas.some(l=>l.f!==''&&l.f!=null);
   const L=s.linhas;
   // junta células repetidas em sequência (modelo e condições) para caber em 1 folha
   const ef={modelo:[],obs:[]};L.forEach((l,i)=>{ef.modelo[i]=l.modelo||(i?ef.modelo[i-1]:'');ef.obs[i]=l.obs;});
   const span=(k,i)=>{const v=ef[k];if(v[i]==='')return 1;if(i>0&&v[i-1]===v[i]&&(k!=='modelo'||(L[i].veiculo||'')===''||L[i].veiculo===L[i-1].veiculo))return 0;let n=1;while(i+n<L.length&&v[i+n]===v[i]&&(k!=='modelo'||!L[i+n].veiculo||L[i+n].veiculo===L[i].veiculo))n++;return n;};
   const nomeMod=l=>(l.veiculo&&l.veiculo!==L[0].veiculo?'<b>'+esc(l.veiculo)+'</b> ':'')+esc(l.modelo);
   return `<tbody><tr class="tpSec"><th>${esc(L[0]?.veiculo||'')}</th><th>Cor</th><th>${esc(s.rotulos.D||'PVC')}</th><th>${esc(s.rotulos.E||'')}</th><th>${temF?esc(s.rotulos.F||''):''}</th><th>Condições / observações${s.obsF?' · '+esc(s.obsF):''}</th></tr>
    ${L.map((l,i)=>{const sm=span('modelo',i),so=span('obs',i);
     return `<tr>${sm?`<td rowspan="${sm}">${nomeMod(l)}</td>`:''}<td>${esc(l.cor)}</td><td class="n">${esc(brl(l.pvc))}</td><td class="n b${isNum(l.e)?'':' t'}">${esc(brl(l.e))}</td><td class="n b${isNum(l.f)?'':' t'}">${temF?esc(brl(l.f)):''}</td>${so?`<td class="o" rowspan="${so}">${esc(l.obs)}</td>`:''}</tr>`;}).join('')}</tbody>`;}).join('');
  const opc=t.opcionais.length?`<table class="tpTab tpOpc"><thead><tr class="tpSec"><th>Opcionais</th><th>Item</th><th>Versão</th><th>Valor</th></tr></thead><tbody>${t.opcionais.map(o=>`<tr><td>${esc(o.veiculo)}</td><td>${esc(o.item)}</td><td>${esc(o.versao)}</td><td class="n b">${esc(brl(o.valor))}</td></tr>`).join('')}</tbody></table>`:'';
  return `<div class="tpDoc"><h1>${esc(t.titulo||'Tabela de preços')}</h1>
   <table class="tpTab"><colgroup><col style="width:22%"><col style="width:11%"><col style="width:10%"><col style="width:11%"><col style="width:11%"><col></colgroup>${sec}</table>
   ${opc}${t.notas.length?`<div class="tpNotas">${t.notas.map(n=>`<p>• ${esc(n)}</p>`).join('')}</div>`:''}
   <p class="tpRod">Renault Azzurra Caxias · uso interno da equipe de vendas</p></div>`;
 }
 /* encolhe para caber em UMA folha A4 retrato (área útil ~196 x 283 mm) */
 function caberEmUmaFolha(doc){
  doc.style.zoom='';doc.style.width='196mm';
  const altura=doc.scrollHeight, max=283*96/25.4;
  doc.style.zoom=altura>max?String(Math.floor(max/altura*1000)/1000):'';
  doc.style.width='';
 }
 const CSS=`#tpBox{position:fixed;inset:0;background:rgba(10,20,40,.55);z-index:9000;overflow:auto;padding:16px}#tpBox[hidden]{display:none}
 #tpBox .tpBarra{max-width:820px;margin:0 auto 10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;background:#fff;border-radius:12px;padding:10px 12px}
 #tpBox .tpBarra b{flex:1}#tpBox .tpBarra button,#tpBox .tpBarra label{border:0;border-radius:8px;padding:9px 12px;font-weight:700;cursor:pointer;background:#eef2fa;color:#16233d;font-size:14px}
 #tpBox .tpBarra .pri{background:#2f5fd0;color:#fff}#tpBox .tpInfo{color:#5d6780;font-size:12px;width:100%}
 .tpPapel{max-width:820px;margin:0 auto;background:#fff;padding:14px 16px;border-radius:6px}
 .tpDoc{font-family:Arial,Helvetica,sans-serif;color:#000;font-size:7.6pt}.tpDoc h1{font-size:11pt;margin:0 0 6px;text-align:center}
 .tpTab{width:100%;border-collapse:collapse;margin-bottom:4px;table-layout:fixed}.tpTab td,.tpTab th{border:1px solid #9aa3b2;padding:1px 3px;vertical-align:top;line-height:1.15;overflow-wrap:anywhere}
 .tpSec th{background:#16233d;color:#fff;text-align:left;font-size:7.2pt;-webkit-print-color-adjust:exact;print-color-adjust:exact}
 .tpTab .n{text-align:right;white-space:nowrap}.tpTab .b{font-weight:700}.tpTab .o{font-size:6.8pt;vertical-align:middle}.tpTab .t{white-space:normal;font-size:6.8pt;text-align:center}
 .tpOpc{width:100%}.tpNotas{font-size:7.5pt;margin-top:4px}.tpNotas p{margin:1px 0}.tpRod{font-size:7pt;color:#555;text-align:right;margin-top:6px}
 @media print{@page{size:A4 portrait;margin:7mm}body.tpImprimindo>*:not(#tpBox){display:none!important}body.tpImprimindo #tpBox{position:static;background:none;padding:0;overflow:visible}body.tpImprimindo .tpBarra{display:none!important}body.tpImprimindo .tpPapel{max-width:none;padding:0}.tpTab tr{break-inside:avoid}.tpDoc{break-inside:avoid}}`;
 let box=null,atual=null;
 async function ultima(){return (await api('vendas_tabela_precos?select=id,titulo,dados,arquivo,enviado_em&order=id.desc&limit=1'))[0]||null;}
 async function abrir(){
  if(!box){
   const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
   box=document.createElement('div');box.id='tpBox';document.body.appendChild(box);
   box.addEventListener('click',async ev=>{
    if(ev.target===box||ev.target.closest('[data-tp="fechar"]')){box.hidden=true;return;}
    if(ev.target.closest('[data-tp="imprimir"]')){document.body.classList.add('tpImprimindo');const d=box.querySelector('.tpDoc');if(d)caberEmUmaFolha(d);setTimeout(()=>{window.print();setTimeout(()=>{document.body.classList.remove('tpImprimindo');if(d)d.style.zoom='';},500);},50);}
   });
   box.addEventListener('change',ev=>{if(ev.target.id==='tpArquivo'&&ev.target.files?.[0])enviar(ev.target.files[0]);});
  }
  box.hidden=false;box.innerHTML='<div class="tpBarra"><b>Carregando a tabela…</b><button data-tp="fechar">Fechar ✕</button></div>';
  try{atual=await ultima();}catch(e){atual=null;box.innerHTML=`<div class="tpBarra"><b>${esc(e.message)}</b><button data-tp="fechar">Fechar ✕</button></div>`;return;}
  desenhar();
 }
 function desenhar(msg){
  const g=papel()==='gerente';
  const quando=atual?new Date(atual.enviado_em).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
  box.innerHTML=`<div class="tpBarra"><b>🖨 Tabela de preços</b>${atual?'<button class="pri" data-tp="imprimir">Imprimir</button>':''}${g?`<label>📤 ${atual?'Atualizar tabela':'Enviar tabela'} (.xlsx)<input type="file" id="tpArquivo" accept=".xlsx,.xls" hidden></label>`:''}<button data-tp="fechar">Fechar ✕</button>
   <span class="tpInfo">${msg?esc(msg):atual?`Versão de ${esc(quando)}${atual.arquivo?' · '+esc(atual.arquivo):''}. Custo e lucro do arquivo não aparecem aqui.`:'Nenhuma tabela enviada ainda.'}</span></div>
   ${atual?`<div class="tpPapel">${html(atual.dados)}</div>`:''}`;
 }
 async function enviar(f){
  desenhar('Lendo o arquivo…');
  try{
   await carregarXLSX();
   const wb=XLSX.read(await f.arrayBuffer(),{cellDates:true});
   const ws=wb.Sheets[wb.SheetNames[0]];
   const dados=interpretar(XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:null}));
   if(!dados.secoes.length)throw Error('Não encontrei as linhas da tabela (cabeçalho "VEICULO").');
   await api('vendas_tabela_precos',{method:'POST',body:{titulo:dados.titulo||'Tabela de preços',dados,arquivo:f.name},prefer:'return=minimal'});
   atual=await ultima();desenhar('Tabela atualizada ✓ Confira antes de imprimir.');
  }catch(e){desenhar('Não deu certo: '+e.message);}
 }
 window.AzzTabelaPrecos={abrir,interpretar,html,CSS,caberEmUmaFolha};
})();
