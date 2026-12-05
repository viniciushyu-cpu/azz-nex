/* AZZ NEX · Vendas · Filtro por vendedor (gerente, 05/12).
   Barra de botões acima da planilha: "Todos" + um botão por vendedor com vendidos/faturados do mês.
   Tocar filtra a planilha só daquele vendedor (Nº vira 1, 2, 3… dele; o Nº da loja fica no "title"). */
'use strict';
(function(){
 const ger=()=>typeof papel==='function'&&papel()!=='vendedor';
 const sa=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().trim();
 let sel='';
 function dono(v){const n=sa(v.vendedor),p=n.split(/\s+/)[0],j=n.replace(/\s+/g,'');const x=(VENDEDORES||[]).find(x=>{const al=[sa(x.nome),...(x.apelidos||[]).map(sa)];return al.includes(n)||al.includes(p)||al.includes(j);});return x?x.nome:(v.vendedor?sa(v.vendedor):'SEM VENDEDOR');}
 function barra(){
  const wrap=document.querySelector('.tablewrap');if(!wrap)return;
  let b=document.getElementById('fvBarra');
  if(!ger()){b?.remove();return;}
  if(!b){b=document.createElement('div');b.id='fvBarra';wrap.before(b);
   b.addEventListener('click',e=>{const t=e.target.closest('[data-fv]');if(!t)return;sel=sel===t.dataset.fv?'':t.dataset.fv;renderPlanilha();});}
  const doMes=VENDAS.filter(v=>v.competencia===month&&!v.cancelada_em);
  const m=new Map();for(const v of doMes){const k=dono(v);const x=m.get(k)||{n:0,f:0};x.n++;if(['FAT','REFAT'].includes(v.situacao))x.f++;m.set(k,x);}
  const lista=[...m.entries()].sort((a,b)=>b[1].n-a[1].n||a[0].localeCompare(b[0]));
  if(sel&&!m.has(sel))sel='';
  b.innerHTML=`<span class="fvTit">Vendedor:</span><button type="button" data-fv="" class="${sel?'':'on'}">Todos <b>${doMes.length}</b></button>`+
   lista.map(([k,x])=>`<button type="button" data-fv="${esc(k)}" class="${sel===k?'on':''}" title="${x.n} vendidos · ${x.f} faturados">${esc(k.charAt(0)+k.slice(1).toLowerCase())} <b>${x.n}</b><small>${x.f} fat</small></button>`).join('');
 }
 const antes=renderPlanilha;
 renderPlanilha=function(){
  const r=antes.apply(this,arguments);
  try{
   barra();
   if(ger()&&sel){
    let i=0;
    document.querySelectorAll('#planBody tr').forEach(tr=>{
     if(!tr.dataset.id){tr.style.display='none';return;}
     const v=VENDAS.find(x=>x.id===tr.dataset.id);const ok=v&&dono(v)===sel;tr.style.display=ok?'':'none';
     if(ok){const td=tr.querySelector('td.num');if(td){i++;td.title='Nº na planilha da loja: '+(v.numero??'');td.textContent=i;}}
    });
   }
  }catch(e){}
  return r;
 };
 const st=document.createElement('style');st.textContent=`
 #fvBarra{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 10px}
 #fvBarra .fvTit{font-weight:800;color:#5b6b82;font-size:13px;margin-right:2px}
 #fvBarra button{border:1px solid #cfd7e6;background:#fff;border-radius:999px;padding:6px 12px;font:inherit;font-weight:700;font-size:13px;cursor:pointer;color:#16324f;display:inline-flex;gap:6px;align-items:center}
 #fvBarra button b{background:#e8eefc;color:#2758df;border-radius:999px;padding:0 7px}
 #fvBarra button small{color:#16a34a;font-weight:800}
 #fvBarra button.on{background:#16324f;color:#fff;border-color:#16324f}#fvBarra button.on b{background:#2758df;color:#fff}#fvBarra button.on small{color:#86efac}`;
 document.head.appendChild(st);
})();
