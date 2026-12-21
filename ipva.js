/* AZZ NEX · 🧾 Cálculo IPVA 2027 (21/12, gerente: "acabou de sair o cálculo para IPVA 2027 … EXATAMENTE como está nessa planilha").
   Fórmulas idênticas à planilha CÁLCULO_IPVA_2027.xlsx:
     IPVA  = ARREDONDAR.PARA.CIMA(Valor Fipe × alíquota + 350; 0)   alíquota: Combustão 4,5% · GNV 1,5% · Híbrido 1,5% · 100% Elétrico 0,5%
     DUT   = Avaliação + IPVA
     Vencimento pelo final da placa (tabela da planilha).
   Botão "🧾 IPVA 2027" no Vendas (gerente, ao lado do 💳 Cartão) e nos atalhos do vendedor (data-ipva). */
'use strict';
(function(){
 const TIPOS=[['Combustão',4.5],['GNV',1.5],['Híbrido',1.5],['100% Elétrico',0.5]];   // % da planilha (B6:E6)
 const ADIC=350;                                                                       // + 350 da planilha
 const VENC=[['0','19/jan'],['1','21/jan'],['2','22/jan'],['3','26/jan'],['4','27/jan'],['5','28/jan'],['6','29/jan'],['7','01/fev'],['8','02/fev'],['9','03/fev']];
 // ARREDONDAR.PARA.CIMA(x;0) do Excel: para cima, longe do zero (o round de 6 casas evita erro de vírgula do computador)
 const roundup=x=>{const y=Math.round(x*1e6)/1e6;return y>=0?Math.ceil(y):Math.floor(y);};
 const ipva=(fipe,pct)=>roundup(fipe*pct/100+ADIC);
 const money=v=>isFinite(v)?v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}):'—';
 function parse(s){s=String(s).replace(/[R$\s]/g,'');if(!s)return NaN;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');return parseFloat(s);}
 const S={fipe:'',ano:'',valor:NaN,aval:NaN,final:''};
 const CSS=`#azzIpva{border:0;padding:0;border-radius:18px;width:min(760px,96vw);max-height:94vh;box-shadow:0 24px 60px rgba(0,0,0,.35)}#azzIpva::backdrop{background:rgba(10,20,35,.55)}
 .ipW{padding:18px 20px 20px;font:15px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;color:#0b1b2e}.ipTop{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.ipTop h2{margin:0;font-size:21px}
 .ipX{border:0;background:#eef2f7;border-radius:10px;width:40px;height:40px;font-size:20px;cursor:pointer}
 .ipIn{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.ipIn label{display:block;font-size:13px;font-weight:700;color:#5b6676}
 .ipIn input{width:100%;box-sizing:border-box;min-height:46px;border:2px solid #cbd5e1;border-radius:10px;padding:0 10px;font:inherit;font-size:18px;font-weight:700}.ipIn input:focus{outline:none;border-color:#2563eb}
 .ipTab{width:100%;border-collapse:collapse;margin-top:14px;font-variant-numeric:tabular-nums}.ipTab th,.ipTab td{border:1px solid #cbd5e1;padding:8px 10px;text-align:right}
 .ipTab th{background:#e2e8f0;text-align:center}.ipTab td:first-child,.ipTab th:first-child{text-align:left;font-weight:800;background:#f8fafc}
 .ipTab tr.ipv td:not(:first-child){color:#b91c1c;font-weight:800;font-size:17px}.ipTab tr.dut td:not(:first-child){font-weight:800;font-size:17px}
 .ipVenc{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px;align-items:center}.ipVenc b{margin-right:4px}.ipVenc button{min-width:74px;border:2px solid #cbd5e1;background:#fff;border-radius:10px;padding:6px 8px;cursor:pointer;font:inherit;line-height:1.2}
 .ipVenc button span{display:block;font-size:12px;color:#5b6676}.ipVenc button.on{border-color:#0b1b2e;background:#0b1b2e;color:#fff}.ipVenc button.on span{color:#cbd5e1}
 .ipNota{font-size:12px;color:#5b6676;margin:10px 0 0}
 @media(max-width:620px){.ipIn{grid-template-columns:1fr 1fr}.ipTab{font-size:13px}.ipTab th,.ipTab td{padding:6px}}`;
 let dlg=null;
 function montar(){
  if(dlg)return;const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  dlg=document.createElement('dialog');dlg.id='azzIpva';
  dlg.innerHTML=`<div class="ipW"><div class="ipTop"><h2>🧾 Cálculo IPVA 2027</h2><button class="ipX" data-x aria-label="Fechar">✕</button></div>
   <div class="ipIn"><div><label>Cód. Fipe</label><input data-i="fipe" autocomplete="off" placeholder="001574-1"></div>
    <div><label>Ano modelo</label><input data-i="ano" inputmode="numeric" autocomplete="off" placeholder="2025"></div>
    <div><label>Valor Fipe (R$)</label><input data-i="valor" inputmode="decimal" autocomplete="off" placeholder="105.334,00"></div>
    <div><label>Avaliação (R$)</label><input data-i="aval" inputmode="decimal" autocomplete="off" placeholder="80.000"></div></div>
   <table class="ipTab"><thead><tr><th></th>${TIPOS.map(t=>`<th>${t[0]}</th>`).join('')}</tr></thead><tbody data-o="tab"></tbody></table>
   <div class="ipVenc"><b>Final de placa → vencimento:</b>${VENC.map(([f,d])=>`<button data-f="${f}">Final ${f}<span>${d}</span></button>`).join('')}</div>
   <p class="ipNota">IPVA = arredondado para cima (Valor Fipe × ${TIPOS.map(t=>t[0]+' '+String(t[1]).replace('.',',')+'%').join(' · ')} + R$ 350). DUT = Avaliação + IPVA. Mesmas fórmulas da planilha IPVA 2027.</p></div>`;
  document.body.appendChild(dlg);
  dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('[data-x]'))return dlg.close();const f=e.target.closest('[data-f]');if(f){S.final=S.final===f.dataset.f?'':f.dataset.f;pintar();}});
  dlg.querySelectorAll('input[data-i]').forEach(i=>i.addEventListener('input',()=>{const k=i.dataset.i;if(k==='valor'||k==='aval')S[k]=parse(i.value);else S[k]=i.value;pintar();}));
 }
 function pintar(){
  const ok=S.valor>0,v=TIPOS.map(([,p])=>ok?ipva(S.valor,p):NaN);
  dlg.querySelector('[data-o=tab]').innerHTML=
   `<tr class="ipv"><td>IPVA*</td>${v.map(x=>`<td>${ok?'R$ '+money(x):'—'}</td>`).join('')}</tr>`+
   `<tr class="dut"><td>DUT</td>${v.map(x=>`<td>${ok&&S.aval>=0&&isFinite(S.aval)?'R$ '+money(S.aval+x):'—'}</td>`).join('')}</tr>`;
  dlg.querySelectorAll('[data-f]').forEach(b=>b.classList.toggle('on',b.dataset.f===S.final));
 }
 function abrir(){montar();pintar();dlg.showModal();setTimeout(()=>{if(!(S.valor>0))dlg.querySelector('input[data-i=valor]').focus();},50);}
 window.AzzIpva={abrir,_ipva:ipva};
 function botao(){const t=document.getElementById('btnCartao')||document.getElementById('btnTabelaPrecos');if(!t||document.getElementById('btnIpva'))return;
  const b=document.createElement('button');b.className='btn';b.id='btnIpva';b.title='Cálculo do IPVA 2027 e DUT';b.textContent='🧾 IPVA 2027';b.onclick=abrir;t.after(b);}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',botao);else botao();
 setTimeout(botao,1600);setTimeout(botao,4000);
})();
