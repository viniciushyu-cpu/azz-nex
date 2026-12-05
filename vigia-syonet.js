/* AZZ NEX · Vigia do bolsão do Syonet
   Roda DENTRO da aba do Syonet (Vendas → Central de Leads), carregado pelo favorito "Vigia AZZ NEX".
   SÓ LÊ: a cada 60 s toca em "Atualizar Leads", lê a lista "Leads Disponíveis" e manda para a janela
   vigia.html (AZZ NEX, logada como gerente), que grava no banco. Nunca toca em "Pegar Lead". Sem senhas. */
(function(){
 if(window.__azzVigia){ window.__azzVigia.mostrar(); return; }
 if(!/(^|\.)syonet\.com$/i.test(location.hostname)){
  try{ if(window.__azzVigiaWin&&!window.__azzVigiaWin.closed) window.__azzVigiaWin.close(); }catch(e){}
  alert('O favorito "Vigia AZZ NEX" só funciona na aba do SYONET (Vendas → Central de Leads).\nNesta página ('+location.hostname+') ele não faz nada.');
  return;
 }
 const AZZ='https://viniciushyu-cpu.github.io';
 const INTERVALO=60000;
 let janela=window.__azzVigiaWin||null, ultimo=null, ultimoOk=null, n=0, ligado=true, timer=null;

 const badge=document.createElement('div');
 badge.style.cssText='position:fixed;right:14px;bottom:14px;z-index:2147483647;background:#0f2a4d;color:#fff;font:600 13px/1.35 Arial,sans-serif;border-radius:12px;padding:10px 12px;box-shadow:0 8px 24px rgba(0,0,0,.35);max-width:300px';
 document.body.appendChild(badge);
 function pinta(cor,txt){
  badge.style.background=cor;
  badge.innerHTML='<b>👁 Vigia AZZ NEX</b><br>'+txt+'<div style="margin-top:6px;display:flex;gap:6px"><button data-v="ja" style="border:0;border-radius:8px;padding:4px 8px;font-weight:700;cursor:pointer">Ler agora</button><button data-v="off" style="border:0;border-radius:8px;padding:4px 8px;font-weight:700;cursor:pointer">Desligar</button></div>';
 }
 badge.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.v==='ja')rodada();
  if(b.dataset.v==='off'){ligado=false;clearInterval(timer);pinta('#6b7280','Desligado. Clique no favorito de novo para ligar.');window.__azzVigia=null;}});

 const hora=d=>d?new Date(d).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'—';
 function frame(){ const f=document.querySelector('iframe[src*="centralLeads"]'); try{ return f&&f.contentDocument&&f.contentWindow.angular?f:null; }catch(e){ return null; } }
 function paraIso(txt){ const m=/(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})/.exec(txt||''); return m?`${m[3]}-${m[2]}-${m[1]}T${m[4]}:${m[5]}:00-03:00`:''; }
 function ler(f){
  const d=f.contentDocument,w=f.contentWindow;
  return [...d.querySelectorAll('[ng-repeat="event in $section.events"]')].map(row=>{
   const cel=[...row.querySelectorAll('.col')].map(c=>c.innerText.trim());
   let ev=null;try{ev=w.angular.element(row).scope().event;}catch(e){}
   const evento=String(ev?.idEvento||cel[0]||'').replace(/\D/g,'');
   return {evento,cliente:ev?.nomeCliente||cel[1]||'',central:cel.find(c=>/^Central /i.test(c))||'',
    origem:cel.find(c=>/ \/ /.test(c))||[ev?.formaContato,ev?.midia].filter(Boolean).join(' / '),
    incluso_em:ev?.dataInc?new Date(ev.dataInc).toISOString():paraIso(cel.find(c=>/incluso/i.test(c)))};
  }).filter(x=>x.evento);
 }
 function enviar(msg){
  if(!janela||janela.closed){ pinta('#b45309','⚠ A janela do AZZ NEX foi fechada.<br>Clique no favorito <b>Vigia AZZ NEX</b> de novo.'); return false; }
  janela.postMessage(Object.assign({tipo:'azz-vigia-leads'},msg),AZZ); return true;
 }
 window.addEventListener('message',e=>{
  if(e.origin!==AZZ||!e.data||e.data.tipo!=='azz-vigia-ok')return;
  ultimoOk=Date.now();
  if(e.data.erro)pinta('#b91c1c','⚠ AZZ NEX não gravou: '+String(e.data.erro).slice(0,120));
  else pinta('#166534','🟢 Ligado · lê a cada 1 min<br>Último envio '+hora(ultimoOk)+' · <b>'+n+'</b> lead(s) no bolsão');
 });
 async function rodada(){
  if(!ligado)return;
  if(/login|acessaSistema\.do$/i.test(location.pathname)&&!document.querySelector('iframe')){}
  const f=frame();
  if(!f){
   const sair=/usu[aá]rio|senha/i.test(document.body.innerText)&&!/Central de Leads/i.test(document.body.innerText);
   enviar({situacao:sair?'deslogado':'fora',msg:sair?'Syonet pediu login':'Aba fora da Central de Leads'});
   pinta('#b45309',sair?'⚠ O Syonet saiu (pediu login). Entre de novo e clique no favorito.':'⚠ Esta aba saiu da <b>Central de Leads</b>.<br>Volte para Vendas → Central de Leads.');
   return;
  }
  try{ const b=f.contentDocument.getElementById('btnAtualizarLead'); if(b) b.click(); }catch(e){}
  await new Promise(r=>setTimeout(r,4000));
  try{ const leads=ler(f); n=leads.length; ultimo=Date.now(); enviar({situacao:'ok',leads}); }
  catch(e){ enviar({situacao:'erro',msg:String(e.message||e)}); pinta('#b91c1c','⚠ Não consegui ler a lista: '+(e.message||e)); }
 }
 pinta('#0f2a4d','Ligando…');
 window.__azzVigia={mostrar:()=>{ if(!janela||janela.closed) janela=window.__azzVigiaWin; rodada(); }};
 rodada(); timer=setInterval(rodada,INTERVALO);
 // (sem leitura extra: a chamada direta à API fazia o Chrome abrir a janela "Fazer login". O "Atualizar Leads" a cada 1 min já mantém a sessão.)
})();
