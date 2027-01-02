/* AZZ NEX · aviso "Novas condições do mês" para o VENDEDOR (02/01/2027, gerente: "apareça na tela deles para se atentarem no novo simulador e condição").
   Abre por cima do Vendas quando as condições do mês mudam (azz_condicoes_mes.atualizado_em) e só para de aparecer quando o vendedor
   toca em um dos botões (guardado por login no aparelho). Repositório público: nenhum preço/desconto aqui. */
(()=>{
 const ehVend=()=>{try{return !!SESS&&papel()==='vendedor';}catch{return false;}};
 const chave=v=>'azz-cond-aviso-'+(SESS?.user?.id||'v')+'-'+v;
 const visto=v=>{try{return localStorage.getItem(chave(v))==='1';}catch{return false;}};
 const esc=t=>String(t??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 let pronto=false,lendo=false,tentou=0;
 function mostrar(r){
  const cab=(String(r.dados||'').match(/eyebrow:'([^']*)'/)||[])[1]||'',p=cab.split(' · '),mes=p[1]||'do mês',vig=p[2]||'';
  const fundo=document.createElement('div');fundo.id='azzCondAviso';
  fundo.innerHTML=`<style>#azzCondAviso{position:fixed;inset:0;z-index:99980;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto}
   #azzCondAviso .ca{background:#fff;color:#000;border-radius:18px;max-width:520px;width:100%;overflow:hidden;font-family:system-ui,sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.5);margin:auto}
   #azzCondAviso .ct{background:#000;color:#EFDF00;padding:20px 22px;border-bottom:6px solid #EFDF00}
   #azzCondAviso .ct b{display:block;font-size:26px;line-height:1.15}#azzCondAviso .ct span{display:block;color:#fff;font-size:15px;margin-top:6px}
   #azzCondAviso .cc{padding:18px 22px 22px;font-size:17px;line-height:1.45}#azzCondAviso p{margin:0 0 12px}
   #azzCondAviso button{display:block;width:100%;box-sizing:border-box;border:2px solid #000;border-radius:12px;padding:14px;margin-top:10px;font:800 18px system-ui;cursor:pointer;background:#fff;color:#000}
   #azzCondAviso button.pri{background:#EFDF00}#azzCondAviso button.ok{border-color:#c9c9c9;font-weight:600;font-size:16px}</style>
   <div class="ca" role="dialog" aria-modal="true" aria-labelledby="caT"><div class="ct"><b id="caT">⚠️ Novas condições · ${esc(mes)}</b>${vig?`<span>${esc(vig)}</span>`:''}</div>
   <div class="cc"><p><b>Mudaram preços, bônus e taxas.</b> Não use os valores do mês passado.</p>
   <p>Antes de passar valor ao cliente, confira o carro no <b>Simulador</b>: modelo, ano, cor, usado na troca e forma de pagamento.</p>
   <button type="button" class="pri" data-ca="sim">🧮 Abrir o Simulador</button>
   <button type="button" data-ca="geral">📋 Ver as condições do mês</button>
   <button type="button" class="ok" data-ca="ok">Entendi, ver depois</button></div></div>`;
  fundo.addEventListener('click',e=>{
   const b=e.target.closest('[data-ca]');if(!b)return;
   try{localStorage.setItem(chave(r.atualizado_em),'1');if(b.dataset.ca!=='ok')localStorage.setItem('azzCondAba',b.dataset.ca);}catch{}
   fundo.remove();if(b.dataset.ca!=='ok')window.AzzCondicoes?.abrir();
  });
  document.body.appendChild(fundo);fundo.querySelector('.pri').focus();
 }
 async function ver(){
  if(pronto||lendo||!ehVend()||tentou>=5)return;
  lendo=true;tentou++;
  try{const r=await api('rpc/azz_condicoes_ver',{method:'POST',body:{}});pronto=true;if(r?.dados&&!visto(r.atualizado_em)&&ehVend())mostrar(r);}catch{}
  lendo=false;
 }
 const t=setInterval(()=>{if(pronto||tentou>=5)return clearInterval(t);ver();},1500);
})();
