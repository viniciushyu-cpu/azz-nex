/* AZZ NEX · Vendas no celular do gerente (15/12): no iPhone a planilha larga ficava confusa.
   Em tela estreita (≤ 700 px) e só no login do gerente, cada venda vira um cartão empilhado.
   Não muda nada no computador nem na tela dos vendedores. Os botões (selo VNF/REFAT, HOMES, 🚦, 📄, prêmio)
   continuam os mesmos — só mudam de lugar, então tudo que funciona na planilha funciona aqui. */
(function(){
  if(typeof renderPlanilha!=='function')return;
  const mq=window.matchMedia('(max-width:700px)');
  const ger=()=>{try{return papel()==='gerente';}catch(e){return false;}};
  const antes=renderPlanilha;
  renderPlanilha=function(){
    const r=antes.apply(this,arguments);
    try{ if(mq.matches&&ger()) cartoes(); document.body.classList.toggle('vcCel',mq.matches&&ger()); }catch(e){}
    return r;
  };
  function cartoes(){
    const body=document.getElementById('planBody');if(!body)return;
    let primeiraVaga=true;
    body.querySelectorAll('tr').forEach(tr=>{
      if(tr.classList.contains('vaga')){   // no celular: só um botão "+ Lançar venda" (a próxima vaga)
        if(primeiraVaga&&tr.style.display!=='none'){primeiraVaga=false;tr.innerHTML=`<td colspan="17" class="vcVaga">＋ Lançar venda Nº ${tr.dataset.num}</td>`;}
        else tr.style.display='none';
        return;
      }
      if(!tr.dataset.id||tr.dataset.vc)return;
      const c=[...tr.children].map(td=>td.innerHTML.trim());
      const t=i=>(tr.children[i]?.textContent||'').trim();
      const peca=(rot,i)=>t(i)?`<span><small>${rot}</small> ${c[i]}</span>`:'';
      tr.dataset.vc='1';
      tr.innerHTML=`<td colspan="17" class="vcCard">
        <div class="vc1"><b class="vcNum">Nº ${c[0]}</b><span class="vcSit">${c[1]}</span><span class="vcNota">${c[2]}</span><span class="vcPed">${t(3)?'Pedido '+c[3]:''}</span></div>
        <div class="vcCli">${c[6]||'<i>sem cliente</i>'}</div>
        <div class="vcSub">${[c[7],c[9],t(8)?'chassi '+c[8]:''].filter(Boolean).join(' · ')}</div>
        <div class="vcSub">${[t(4)?'<b>'+c[4]+'</b>':'',t(5)?c[5]:'',t(10)?'<b class="vcVal">'+c[10]+'</b>':''].filter(Boolean).join(' · ')}</div>
        <div class="vcMais">${peca('VU/pgto',11)}${peca('Empl.',12)}${peca('Acess.',13)}${peca('IPVA',14)}${peca('Bônus',15)}</div>
        ${t(16)||tr.children[16]?.querySelector('button')?`<div class="vcAcoes">${c[16]}</div>`:''}
      </td>`;
    });
  }
  const css=document.createElement('style');css.textContent=`
  @media (max-width:700px){
   body.vcCel .tablewrap{overflow:visible;max-height:none;border:0;background:none}
   body.vcCel table.plan{table-layout:auto;display:block}
   body.vcCel table.plan thead{display:none}
   body.vcCel table.plan tbody{display:block}
   body.vcCel table.plan tr{display:block;margin:0 0 10px}
   body.vcCel table.plan td.vcCard{display:block;white-space:normal;overflow:visible;padding:11px 12px;border:1px solid #d6dfeb;border-left:5px solid #f0b429;border-radius:12px;background:#fff;font-size:13.5px;line-height:1.35}
   body.vcCel table.plan tr.fat td.vcCard{border-left-color:#16a34a;background:#eefbf2;color:#124a28}
   body.vcCel table.plan tr.refat td.vcCard{border-left-color:#ea7a17;background:#fff3e6}
   body.vcCel table.plan tr:hover td.vcCard{background:inherit}
   .vc1{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:0 0 4px}
   .vcNum{font-size:14px}.vcSit{display:inline-flex;gap:4px;flex-wrap:wrap;align-items:center}.vcSit br{display:none}
   .vcNota{display:inline-flex;gap:4px;font-size:18px}.vcPed{margin-left:auto;color:#475569;font-size:12.5px}
   .vcCli{font-weight:800;font-size:15px;margin:2px 0}
   .vcSub{color:#475569;font-size:13px}.vcVal{color:#0f2f57}
   .vcMais{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px;font-size:12.5px}.vcMais small{color:#64748b}
   .vcAcoes{margin-top:8px}
   body.vcCel table.plan td.vcVaga{display:block;text-align:center;padding:12px;border:2px dashed #9fb3cf;border-radius:12px;color:#2a52ad;font-weight:800;background:#f5f8ff}
  }`;
  document.head.appendChild(css);
  mq.addEventListener?.('change',()=>{try{renderPlanilha();}catch(e){}});
  try{renderPlanilha();}catch(e){}
})();
