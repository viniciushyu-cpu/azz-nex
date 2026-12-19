/* AZZ NEX · 💳 Calculadora do cartão (19/12, gerente: "foi criado pela empresa esse cálculo para cobrar do cliente — quero na minha
   tela e na dos vendedores para que na negociação eles tenham acesso na hora").
   Mesma regra da calculadora do Grupo Azzurra:
   • Crédito: taxa fixa 2,2% (1x a 6x) ou 2,5% (7x a 10x) + juros simples 1,5% ao mês × parcelas, os dois sobre o valor inicial; até 10x.
   • Débito: taxa única 1,2%, sem juros, à vista.
   Custo do cartão (juros + taxa) = valor a lançar no pedido como serviço adicional "Custo cartão de crédito". */
'use strict';
(function(){
 const CFG={juros:1.5,debito:1.2,max:10,taxa:n=>n<=6?2.2:2.5};   // altere aqui se a empresa mudar as taxas
 const S={P:0,n:1,modo:'credito',campo:'valor'};
 const taxa=n=>S.modo==='debito'?CFG.debito:CFG.taxa(n), jur=()=>S.modo==='debito'?0:CFG.juros;
 const k=n=>1+jur()/100*n+taxa(n)/100, total=n=>S.P*k(n);
 const money=v=>isFinite(v)?v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}):'—', brl=v=>'R$ '+money(v);
 const pct=v=>isFinite(v)?v.toLocaleString('pt-BR',{maximumFractionDigits:2})+'%':'—';
 function parse(s){s=String(s).replace(/[R$\s%x]/gi,'');if(!s)return NaN;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');return parseFloat(s);}
 const CSS=`#azzCartao{border:0;padding:0;border-radius:18px;width:min(720px,96vw);max-height:94vh;box-shadow:0 24px 60px rgba(0,0,0,.35)}
 #azzCartao::backdrop{background:rgba(10,20,35,.55)}
 .ccW{padding:18px 20px 20px;font:15px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;color:#0b1b2e}
 .ccTop{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}.ccTop h2{margin:0;font-size:21px}
 .ccX{border:0;background:#eef2f7;border-radius:10px;width:40px;height:40px;font-size:20px;cursor:pointer}
 .ccModo{display:flex;border:2px solid #0b1b2e;border-radius:12px;overflow:hidden;margin-bottom:12px;max-width:360px}
 .ccModo button{flex:1;min-height:44px;border:0;background:#fff;font:inherit;font-weight:700;cursor:pointer}.ccModo button.on{background:#0b1b2e;color:#fff}
 .ccG{display:grid;grid-template-columns:1fr 1fr;gap:2px;background:#d5dbe3;border:2px solid #0b1b2e;border-radius:14px;overflow:hidden}
 .ccF{background:#fff;padding:12px 14px}.ccF.ed{background:#fff1e8}.ccF label{display:block;font-size:13px;color:#5b6676;font-weight:600}
 .ccF .in{display:flex;align-items:baseline;gap:6px}.ccF .in span{color:#5b6676;font-weight:600}
 .ccF input{width:100%;border:0;background:transparent;font:inherit;font-size:28px;font-weight:800;padding:2px 0;font-variant-numeric:tabular-nums;outline:none;color:#0b1b2e}
 .ccF.res input{color:#e0570b}.ccF small{color:#5b6676;font-size:12px}
 .ccSt{display:flex;gap:6px;margin-left:auto}.ccSt button{width:40px;height:40px;border-radius:10px;border:2px solid #0b1b2e;background:#fff;font-size:20px;font-weight:800;cursor:pointer}
 .ccF.off{opacity:.55}
 .ccCusto{margin-top:12px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;background:#e0570b;color:#fff;border-radius:14px;padding:12px 16px}
 .ccCusto span{display:block;font-size:13px;font-weight:600;opacity:.95}.ccCusto b{font-size:30px;font-variant-numeric:tabular-nums;line-height:1.1}.ccCusto small{display:block;font-size:12px;opacity:.92}
 .ccCusto button{min-height:42px;padding:0 14px;border-radius:10px;border:2px solid #fff;background:transparent;color:#fff;font-weight:700;cursor:pointer}
 .ccTab{width:100%;border-collapse:collapse;margin-top:12px;font-variant-numeric:tabular-nums;font-size:14px}
 .ccTab th{text-align:right;color:#5b6676;font-weight:600;padding:6px 10px;border-bottom:2px solid #0b1b2e}.ccTab th:first-child,.ccTab td:first-child{text-align:left}
 .ccTab td{text-align:right;padding:0 10px;height:38px;border-bottom:1px solid #e3e8ef}.ccTab tbody tr{cursor:pointer}.ccTab tbody tr:hover{background:#f3f6fa}
 .ccTab tr.on{background:#0b1b2e;color:#fff}.ccTab td:first-child{font-weight:800}
 .ccNota{font-size:12px;color:#5b6676;margin:10px 0 0}
 @media(max-width:560px){.ccG{grid-template-columns:1fr}.ccF input{font-size:24px}}`;
 let dlg=null,lastTb='';
 const $=s=>dlg.querySelector(s);
 function montar(){
  if(dlg)return;
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  dlg=document.createElement('dialog');dlg.id='azzCartao';
  dlg.innerHTML=`<div class="ccW"><div class="ccTop"><h2>💳 Pagamento no cartão</h2><button class="ccX" data-x aria-label="Fechar">✕</button></div>
   <div class="ccModo"><button data-m="credito" class="on">Crédito</button><button data-m="debito">Débito</button></div>
   <div class="ccG">
    <div class="ccF" data-f="valor"><label>Valor inicial</label><div class="in"><span>R$</span><input data-i="valor" inputmode="decimal" placeholder="0,00" autocomplete="off"></div><small>Valor do carro ou do serviço</small></div>
    <div class="ccF" data-f="parcelas"><label>Parcelas</label><div class="in"><input data-i="parcelas" inputmode="numeric" style="width:3ch" autocomplete="off"><span>x</span><div class="ccSt"><button data-p="-1">−</button><button data-p="1">+</button></div></div><small data-h="parc">De 1x a 10x</small></div>
    <div class="ccF res" data-f="total"><label>Valor total final</label><div class="in"><span>R$</span><input data-i="total" inputmode="decimal" placeholder="0,00" autocomplete="off"></div><small data-h="total"></small></div>
    <div class="ccF res" data-f="parcela"><label>Valor da parcela</label><div class="in"><span>R$</span><input data-i="parcela" inputmode="decimal" placeholder="0,00" autocomplete="off"></div><small data-h="parcela"></small></div>
   </div>
   <div class="ccCusto"><div><span>Serviço adicional no pedido: "Custo cartão de crédito"</span><b data-o="custo"></b><small data-o="det"></small></div><button data-copiar>Copiar valor</button></div>
   <table class="ccTab" data-o="tab"><thead><tr><th>Parcelas</th><th>Valor da parcela</th><th>Total</th><th>Acréscimo</th></tr></thead><tbody></tbody></table>
   <p class="ccNota" data-o="nota"></p></div>`;
  document.body.appendChild(dlg);
  dlg.addEventListener('click',e=>{
   if(e.target===dlg||e.target.closest('[data-x]'))return dlg.close();
   const m=e.target.closest('[data-m]');if(m){S.modo=m.dataset.m;if(S.modo==='debito')S.n=1;pintar();return;}
   const p=e.target.closest('[data-p]');if(p&&S.modo==='credito'){S.n=Math.min(CFG.max,Math.max(1,S.n+ +p.dataset.p));pintar();return;}
   const r=e.target.closest('tr[data-n]');if(r){S.n=+r.dataset.n;pintar();return;}
   if(e.target.closest('[data-copiar]')){const b=e.target.closest('[data-copiar]');navigator.clipboard?.writeText(money(total(S.n)-S.P)).then(()=>{b.textContent='Copiado ✓';setTimeout(()=>b.textContent='Copiar valor',1600);}).catch(()=>{});}
  });
  dlg.querySelectorAll('input[data-i]').forEach(inp=>{
   const id=inp.dataset.i;
   inp.addEventListener('focus',()=>{S.campo=id;pintar(id);inp.select();});
   inp.addEventListener('blur',()=>{S.campo=null;pintar();});
   inp.addEventListener('keydown',e=>{if(e.key==='Enter')inp.blur();});
   inp.addEventListener('input',()=>{
    const v=parse(inp.value);
    if(id!=='parcelas'&&!inp.value.trim()){S.P=0;pintar(id);return;}
    if(!(v>0))return;
    if(id==='valor')S.P=v;
    else if(id==='parcelas'){if(S.modo==='debito')return;S.n=Math.min(CFG.max,Math.max(1,Math.round(v)));}
    else if(id==='total')S.P=v/k(S.n);
    else if(id==='parcela')S.P=v*S.n/k(S.n);
    pintar(id);
   });
  });
 }
 function pintar(pular){
  const T=total(S.n),z=!(S.P>0),deb=S.modo==='debito';
  const vals={valor:z?'':money(S.P),parcelas:String(S.n),total:z?'':money(T),parcela:z?'':money(T/S.n)};
  dlg.querySelectorAll('input[data-i]').forEach(i=>{if(i.dataset.i!==pular)i.value=vals[i.dataset.i];});
  const tx=S.P*taxa(S.n)/100,juros=S.P*jur()/100*S.n;
  $('[data-h=total]').textContent=z?'Digite o valor inicial':'Acréscimo de '+brl(T-S.P)+' ('+pct((T/S.P-1)*100)+')';
  $('[data-h=parcela]').textContent=deb?'À vista no débito':S.n+'x de '+(z?'—':brl(T/S.n));
  $('[data-h=parc]').textContent=deb?'Débito é sempre à vista':'De 1x a 10x, mantendo o valor inicial';
  $('[data-o=custo]').textContent=brl(z?0:T-S.P);
  $('[data-o=det]').textContent=deb?'Taxa do débito '+brl(tx):'Juros '+brl(juros)+' + taxa '+brl(tx);
  $('[data-o=nota]').textContent=deb?'Débito: taxa de '+pct(CFG.debito)+' sobre o valor inicial, sem juros.':'Crédito: taxa fixa de 2,2% de 1x a 6x e de 2,5% de 7x a 10x, mais juros simples de '+pct(CFG.juros)+' ao mês, ambos sobre o valor inicial.';
  dlg.querySelectorAll('[data-m]').forEach(b=>b.classList.toggle('on',b.dataset.m===S.modo));
  $('[data-f=parcelas]').classList.toggle('off',deb);$('input[data-i=parcelas]').readOnly=deb;
  dlg.querySelectorAll('.ccF').forEach(f=>f.classList.toggle('ed',f.dataset.f===S.campo));
  const tab=$('[data-o=tab]');tab.hidden=deb;
  let h='';for(let n=1;n<=CFG.max;n++){const t=total(n);h+=`<tr data-n="${n}" class="${n===S.n?'on':''}"><td>${n}x</td><td>${z?'—':brl(t/n)}</td><td>${z?'—':brl(t)}</td><td>${pct((k(n)-1)*100)}</td></tr>`;}
  if(h!==lastTb){tab.tBodies[0].innerHTML=h;lastTb=h;}
 }
 function abrir(){montar();pintar();dlg.showModal();setTimeout(()=>{if(!(S.P>0))$('input[data-i=valor]').focus();},50);}
 window.AzzCartao={abrir,_calc:{k:(n,modo)=>{const m=S.modo;S.modo=modo||'credito';const r=k(n);S.modo=m;return r;}}};
 /* botão ao lado da Tabela de preços (gerente e todos que veem a barra) */
 function botao(){const t=document.getElementById('btnTabelaPrecos');if(!t||document.getElementById('btnCartao'))return;
  const b=document.createElement('button');b.className='btn';b.id='btnCartao';b.title='Calculadora de pagamento no cartão (crédito/débito)';b.textContent='💳 Cartão';b.onclick=abrir;t.after(b);}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',botao);else botao();
 setTimeout(botao,1500);
})();
