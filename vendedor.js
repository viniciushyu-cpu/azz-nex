/* AZZ NEX · Tela do vendedor (05/12/2026, v2 a pedido do gerente)
   A home do vendedor é a MESMA tela de Vendas do gerente, em modo vendedor (meu-vendas.js dentro do vendas.html):
   minhas vendas na planilha, meu painel com barras por mês (e ano anterior), ranking da loja, modelos, acessórios
   e os botões de acompanhamento (troca, entregas, na loja, vindo do galpão). */
'use strict';
(()=>{
 const ehVendedor=()=>{try{return document.getElementById('role')?.value==='vendedor'&&operacional.identidade().funcao==='vendedor';}catch{return false;}};
 function vigiar(){
  const box=document.getElementById('vendApp');if(!box||box.dataset.ok)return;box.dataset.ok='1';
  box.innerHTML='<p style="padding:24px;text-align:center;color:#5b6b82">Abrindo suas vendas… <button type="button" class="secondary" onclick="AzzVendas.abrir()">Abrir</button></p>';
  setTimeout(()=>window.AzzVendas?.abrir(),50);
 }
 new MutationObserver(vigiar).observe(document.documentElement,{childList:true,subtree:true});
 window.AzzVendedor={ehVendedor};
})();
