/* AZZ NEX · 🖼 Galeria em toda foto (gerente 17/12: "no recebimento, saída, pedido, tudo onde colocamos foto a opção de buscar na galeria").
   Os campos de foto abrem a câmera direto (capture="environment"). Este script põe, em cada um, um botão "🖼 Galeria" que abre o MESMO
   campo sem a câmera (escolhe foto já tirada). O resto do fluxo não muda: o campo é o mesmo, então a tela trata a foto igual.
   Só aparece no celular/tablet (no computador o campo já abre a pasta). */
'use strict';
(function(){
 const celular=()=>matchMedia('(pointer:coarse)').matches;
 function abrirGaleria(inp){
  inp.removeAttribute('capture');
  try{inp.click();}finally{setTimeout(()=>inp.setAttribute('capture','environment'),800);}
 }
 function botao(inp){
  const b=document.createElement('button');b.type='button';b.className='azzGal';b.textContent='🖼 Galeria';b.title='Escolher uma foto da galeria';
  b.addEventListener('click',ev=>{ev.preventDefault();ev.stopPropagation();abrirGaleria(inp);});
  return b;
 }
 function arrumar(){
  if(!celular())return;
  document.querySelectorAll('input[type=file][capture]').forEach(inp=>{
   if(inp.dataset.azzGal)return;
   if(inp.closest('.lvBotoes'))return;              // app do Levy já tem "Escolher da galeria"
   const lab=inp.closest('label');
   if(lab){inp.dataset.azzGal='1';if(lab.classList.contains('entFoto'))lab.appendChild(botao(inp));else lab.insertAdjacentElement('afterend',botao(inp));return;}   // quadrinho de foto da entrega: dentro; botão de foto: do lado
   if(inp.hidden||getComputedStyle(inp).display==='none')return;   // campo escondido do formulário antigo (já tem botão de galeria próprio)
   inp.dataset.azzGal='1';inp.insertAdjacentElement('afterend',botao(inp));
  });
 }
 let t=null;
 new MutationObserver(()=>{clearTimeout(t);t=setTimeout(arrumar,60);}).observe(document.documentElement,{childList:true,subtree:true});
 document.addEventListener('DOMContentLoaded',arrumar);arrumar();
 const css=document.createElement('style');css.textContent=`
 .azzGal{display:inline-flex;align-items:center;gap:4px;margin:6px 0 0 8px;border:1.5px solid #9fb3d1;background:#fff;color:#16324f;border-radius:10px;
  padding:5px 10px;font:inherit;font-size:13px;font-weight:800;cursor:pointer;vertical-align:middle}
 .entFoto .azzGal{margin:4px auto 0;display:flex;font-size:12px;padding:3px 8px}`;
 document.head.appendChild(css);
})();
