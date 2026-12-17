/* AZZ NEX · ✏️ Editar cadastro no jeito novo (gerente 17/12: "o botão EDITAR está muito desatualizado com o que usamos agora").
   Usa a mesma janela e a mesma gravação de cadastros-gerente.js (salva sozinho no servidor, histórico mantido); só troca os campos
   de lista/escrita por BOTÕES, como nas telas rápidas: modelo (família → versão), cor, origem (com On Demand e Simples compra),
   classificação, vendedor, avaria Sim/Não e a conferência do seminovo. Os campos continuam com o mesmo id (ed_*), então o que é
   gravado é exatamente o mesmo de antes. */
'use strict';
(function(){
 if(!window.AzzCadastro)return;
 const MODELOS={'Kwid':['KWID EVO','KWID TECHNO','KWID OUTSIDER'],'Kardian':['KARDIAN VIBE','KARDIAN EVO MT','KARDIAN EVO AT','KARDIAN TECHNO','KARDIAN ICONIC'],
  'Duster':['DUSTER ZEN','DUSTER INTENSE MT','DUSTER INTENSE AUT','DUSTER ICONIC 1.6','DUSTER ICONIC 1.3'],'Niagara':['NIAGRA EVOLUTION MT','NIAGRA EVOLUTION AT','NIAGRA ICONIC'],
  'Boreal':['BOREAL EVO','BOREAL TECHNO','BOREAL ICONIC'],'Outros':['MASTER','KANGOO ADVANCE','MEGANE','OROCH']};
 const CORES=['BRANCO','PRETO','CINZA','PRATA','VERMELHO','AZUL'];
 const ORIG0=['Galpão Pirangi','Campo Grande','Barra','On Demand','Outra loja'],ORIGU=['Troca','Simples compra','Outra loja'];
 const CLASS0=['Estoque','Vendido','Salão','Test-drive','Pendente'];
 const ex=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const avisar=el=>el.dispatchEvent(new Event('input',{bubbles:true}));
 const familia=m=>Object.keys(MODELOS).find(f=>MODELOS[f].includes(String(m||'').toUpperCase()))||'';

 function chips(valores,atual,alvo){
  const lista=atual&&!valores.includes(atual)?[...valores,atual]:valores;
  return `<div class="emBts" data-em-alvo="${alvo}">${lista.map(v=>`<button type="button" data-v="${ex(v)}" class="${v===atual?'on':''}">${ex(v)}</button>`).join('')}</div>`;
 }
 // select → botões (o valor fica num campo escondido com o mesmo id)
 function selectParaBotoes(dlg,id,valores){
  const s=dlg.querySelector('#ed_'+id);if(!s||s.tagName!=='SELECT')return;
  const atual=s.value,opcoes=valores||[...s.options].map(o=>o.value||o.textContent).filter(v=>v&&v!=='Selecione');
  const h=document.createElement('input');h.type='hidden';h.id=s.id;h.value=atual;
  const w=document.createElement('div');w.innerHTML=chips(opcoes,atual,s.id);
  s.replaceWith(h);h.insertAdjacentElement('afterend',w.firstElementChild);
 }
 // campo de texto + botões que preenchem
 function textoComBotoes(dlg,id,valores){
  const i=dlg.querySelector('#ed_'+id);if(!i)return;
  const atual=String(i.value||'');
  const w=document.createElement('div');w.innerHTML=chips(valores,valores.includes(atual.toUpperCase())?atual.toUpperCase():(valores.includes(atual)?atual:''),i.id);
  i.insertAdjacentElement('beforebegin',w.firstElementChild);
  i.placeholder='Outra (escreva)';
 }
 function modeloNovo(dlg){
  const s=dlg.querySelector('#ed_modelo');if(!s)return;
  const atual=s.value,fam=familia(atual);
  const h=document.createElement('input');h.type='hidden';h.id='ed_modelo';h.value=atual;
  const w=document.createElement('div');w.className='emModelo';
  w.innerHTML=`<div class="emBts" data-em-fam>${Object.keys(MODELOS).map(f=>`<button type="button" data-f="${f}" class="${f===fam?'on':''}">${f}</button>`).join('')}</div>
   <div class="emBts sub" data-em-alvo="ed_modelo">${(fam?MODELOS[fam]:[]).map(m=>`<button type="button" data-v="${m}" class="${m===atual?'on':''}">${m}</button>`).join('')}${atual&&!fam?`<button type="button" data-v="${ex(atual)}" class="on">${ex(atual)}</button>`:''}</div>`;
  s.replaceWith(h);h.insertAdjacentElement('afterend',w);
 }
 function maiusculas(dlg,ids){ids.forEach(id=>{const i=dlg.querySelector('#ed_'+id);if(i&&i.tagName==='INPUT'){i.setAttribute('autocapitalize','characters');i.addEventListener('input',()=>{const p=i.selectionStart;i.value=i.value.toUpperCase();try{i.setSelectionRange(p,p);}catch{}});}});}

 function modernizar(type){
  const dlg=document.getElementById('cadastroDialog');if(!dlg||dlg.dataset.em==='1')return;dlg.dataset.em='1';
  dlg.classList.add('emDlg');
  const novo=type==='novo';
  if(novo)modeloNovo(dlg);
  textoComBotoes(dlg,'cor',CORES);
  if(novo){const o=dlg.querySelector('#ed_origem');if(o){const atual=o.value;const h=document.createElement('input');h.type='hidden';h.id='ed_origem';h.value=atual;const w=document.createElement('div');w.innerHTML=chips(ORIG0,atual,'ed_origem');o.replaceWith(h);h.insertAdjacentElement('afterend',w.firstElementChild);}}
  else selectParaBotoes(dlg,'origem',ORIGU);
  selectParaBotoes(dlg,'classificacao',CLASS0);
  selectParaBotoes(dlg,'vendedor',null);
  selectParaBotoes(dlg,'avaria',['Não','Sim']);
  selectParaBotoes(dlg,'classe',['Revenda','Showroom']);
  ['spare','manual','electric','kit','mainkey','documents','charger'].forEach(k=>selectParaBotoes(dlg,'check_'+k,null));
  ['delaminacao'].forEach(k=>selectParaBotoes(dlg,k,['Não','Sim']));
  maiusculas(dlg,['modelo','cor','marca','placa','chassi','cliente','versao']);
  // rótulos mais claros
  const rot=(id,t)=>{const l=dlg.querySelector(`label[for="ed_${id}"]`);if(l)l.textContent=t;};
  rot('classe','Classificação do seminovo');rot('avaria','Tem avaria?');rot('descricao','Avaria / observações');
  if(!novo){rot('origem','De onde veio?');}else rot('origem','De onde veio?');
  rot('cor','Cor');
 }
 document.addEventListener('click',ev=>{
  const dlg=ev.target.closest('#cadastroDialog');if(!dlg)return;
  const f=ev.target.closest('[data-em-fam] button');
  if(f){const fam=f.dataset.f;f.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===f));
   const sub=dlg.querySelector('.emModelo [data-em-alvo="ed_modelo"]');const h=dlg.querySelector('#ed_modelo');
   sub.innerHTML=MODELOS[fam].map(m=>`<button type="button" data-v="${m}" class="${m===h.value?'on':''}">${m}</button>`).join('');
   if(MODELOS[fam].length===1){h.value=MODELOS[fam][0];sub.firstElementChild.classList.add('on');avisar(h);}
   return;}
  const b=ev.target.closest('[data-em-alvo] button');if(!b)return;
  const grupo=b.parentNode,alvo=dlg.querySelector('#'+grupo.dataset.emAlvo);if(!alvo)return;
  alvo.value=b.dataset.v;grupo.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));avisar(alvo);
 });
 // texto digitado na cor desmarca o botão
 document.addEventListener('input',ev=>{const i=ev.target;if(!i.closest||!i.closest('#cadastroDialog')||i.type==='hidden')return;const g=i.closest('#cadastroDialog').querySelector(`[data-em-alvo="${i.id}"]`);if(g)g.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.v===i.value));});

 const abrirAntes=AzzCadastro.open;
 AzzCadastro.open=function(type,id){
  const d=document.getElementById('cadastroDialog');if(d)d.dataset.em='';
  const r=abrirAntes.apply(this,arguments);
  try{modernizar(type);}catch(e){console.warn('editar moderno',e);}
  return r;
 };
 const css=document.createElement('style');css.textContent=`
 .emDlg{max-width:640px}
 .emDlg #cadastroFields>label{display:block;margin-top:14px;font-weight:800;color:#16324f}
 .emBts{display:flex;flex-wrap:wrap;gap:7px;margin:6px 0}.emBts.sub{padding:8px;background:#f5f8ff;border-radius:12px}
 .emBts button{border:2px solid #cfd7e6;background:#fff;border-radius:11px;padding:8px 13px;font:inherit;font-weight:800;font-size:14px;cursor:pointer;color:#16324f;width:auto;margin:0}
 .emBts button.on{background:#2758df;border-color:#2758df;color:#fff}
 .emDlg details{margin-top:14px;border:1px solid #e4e9f1;border-radius:12px;padding:8px 12px}.emDlg details summary{font-weight:800;cursor:pointer}`;
 document.head.appendChild(css);
})();
