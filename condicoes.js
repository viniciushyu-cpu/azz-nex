/* AZZ NEX · 📋 Condições do mês (22/12, gerente: "ao invés de tabela de preço, coloque bem legível, condições do mês").
   Abre condicoes.html numa janela por cima do Vendas (gerente e vendedores). A Tabela de preços continua lá dentro. */
(()=>{
 let box=null;
 function fechar(){if(box){box.remove();box=null;document.documentElement.style.overflow='';}}
 function abrir(){
  fechar();
  box=document.createElement('div');box.id='azzCondBox';
  box.innerHTML=`<style>#azzCondBox{position:fixed;inset:0;z-index:99990;background:#000;display:flex;flex-direction:column}
   #azzCondBox .cb{display:flex;justify-content:flex-end;gap:8px;padding:6px 10px;background:#000}
   #azzCondBox .cb button{all:unset;cursor:pointer;background:#EFDF00;color:#000;font:800 17px system-ui;padding:8px 16px;border-radius:10px}
   #azzCondBox iframe{flex:1;border:0;width:100%;background:#F4F4F4}</style>
   <div class="cb"><button type="button" data-cb="fechar">Fechar ✕</button></div>
   <iframe src="condicoes.html?v=20261222-a" title="Condições do mês"></iframe>`;
  box.addEventListener('click',e=>{if(e.target.closest('[data-cb="fechar"]'))fechar();});
  document.body.appendChild(box);document.documentElement.style.overflow='hidden';
 }
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&box)fechar();});
 window.AzzCondicoes={abrir,fechar};
})();
