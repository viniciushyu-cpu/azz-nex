/* Padroniza o valor real antes dos manipuladores de pesquisa e gravação. */
'use strict';
(function(){
 const fields=new Set(['orderChassis','vuOrderPlate','plate','chassisLookup']);
 document.addEventListener('input',event=>{
  const input=event.target;if(input.tagName!=='INPUT'||input.type==='file'||(!fields.has(input.id)&&!/placa|chassi/i.test(input.getAttribute('placeholder')||'')))return;
  const start=input.selectionStart,end=input.selectionEnd,value=input.value.toUpperCase();if(input.value===value)return;
  input.value=value;try{input.setSelectionRange(start,end);}catch{}
 },true);
})();
