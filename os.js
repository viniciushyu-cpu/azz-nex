/* AZZ NEX — OS de acessórios (PDF da Cíntia) para Alex / Acessórios: abrir e enviar no WhatsApp */
(function(){
 'use strict';
 function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
 function sessao(){try{return JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');}catch{return null;}}
 async function tok(){let s=sessao();if(s?.expires_at&&Date.now()>s.expires_at-60000&&typeof operacional!=='undefined'){try{await operacional.capacidades({force:true});}catch{}s=sessao()||s;}if(!s?.access_token)throw Error('Entre de novo no AZZ NEX.');return s.access_token;}
 async function baixar(cam){
  const r=await fetch(AZZ_CONFIG.url+'/storage/v1/object/authenticated/azz-nex-os/'+cam.split('/').map(encodeURIComponent).join('/'),{headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+await tok()}});
  if(!r.ok)throw Error('Não consegui abrir a OS ('+r.status+').');
  return r.blob();
 }
 window.azzOSHtml=function(e){
  const docs=(e&&e.os_docs)||[]; if(!docs.length)return '';
  return '<div class="azzOS">'+docs.map(d=>`<div class="azzOSLinha"><b>📄 OS ${esc(d.os)}</b>
   <button type="button" data-osabrir="${esc(d.caminho)}">Abrir</button>
   <button type="button" class="wa" data-osenviar="${esc(d.caminho)}" data-os="${esc(d.os)}" data-cli="${esc(e.cliente||'')}" data-ch="${esc(e.chassi||'')}">📤 Enviar no WhatsApp</button></div>`).join('')+'</div>';
 };
 document.addEventListener('click',async ev=>{
  const a=ev.target.closest('[data-osabrir],[data-osenviar]'); if(!a)return;
  ev.preventDefault(); ev.stopPropagation();
  const txtOrig=a.textContent; a.disabled=true; a.textContent='Abrindo…';
  try{
   const cam=a.dataset.osabrir||a.dataset.osenviar; const b=await baixar(cam);
   if(a.dataset.osabrir){window.open(URL.createObjectURL(b),'_blank');}
   else{
    const nome='OS-'+a.dataset.os+'-'+a.dataset.ch+'.pdf';
    const texto='OS de acessórios '+a.dataset.os+' · '+a.dataset.cli+' · chassi '+a.dataset.ch;
    const f=new File([b],nome,{type:'application/pdf'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],text:texto,title:nome});}
    else{const l=document.createElement('a');l.href=URL.createObjectURL(b);l.download=nome;document.body.appendChild(l);l.click();l.remove();
     alert('Neste aparelho o WhatsApp não recebe o arquivo direto. A OS foi baixada: anexe no WhatsApp pelo clipe 📎.');}
   }
  }catch(e){ if(e&&e.name!=='AbortError')alert(e.message||'Não deu certo.'); }
  a.disabled=false; a.textContent=txtOrig;
 },true);
 const css=document.createElement('style');
 css.textContent='.azzOS{margin:8px 0;display:grid;gap:6px}.azzOSLinha{display:flex;flex-wrap:wrap;align-items:center;gap:6px;background:#f3f6fb;border:1px solid #d6deea;border-radius:10px;padding:8px}.azzOSLinha b{color:#16324f!important;margin-right:auto}.azzOSLinha button{border:1px solid #c5cfdc!important;background:#fff!important;color:#16324f!important;border-radius:8px;padding:7px 10px;font-weight:700;cursor:pointer}.azzOSLinha button.wa{background:#25d366!important;border-color:#1fb457!important;color:#fff!important}';
 document.head.appendChild(css);
 window.azzConfirma=function(titulo,texto,liberado,cliente){
  let d=document.getElementById('azzConf');
  if(!d){d=document.createElement('div');d.id='azzConf';document.body.appendChild(d);
   const c=document.createElement('style');c.textContent='#azzConf{position:fixed;inset:0;background:rgba(10,20,35,.55);z-index:10000;display:flex;align-items:center;justify-content:center;padding:18px}#azzConf[hidden]{display:none}#azzConf .cx{background:#fff;border-radius:18px;max-width:420px;width:100%;padding:22px 18px;text-align:center;box-shadow:0 14px 44px rgba(0,0,0,.35);border-top:8px solid #16a34a}#azzConf .cx.esp{border-top-color:#e2aa34}#azzConf h2{margin:0 0 6px;font-size:22px;color:#14532d}#azzConf .cx.esp h2{color:#92400e}#azzConf .cli{font-weight:800;color:#16324f;margin:4px 0 10px}#azzConf p{font-size:17px;color:#16324f;margin:0 0 16px;line-height:1.35}#azzConf button{width:100%;border:0!important;border-radius:12px;padding:14px;font-size:18px;font-weight:900;background:#16a34a!important;color:#fff!important;cursor:pointer}';document.head.appendChild(c);
   d.addEventListener('click',ev=>{if(ev.target===d||ev.target.closest('button'))d.hidden=true;});}
  d.innerHTML='<div class="cx '+(liberado?'':'esp')+'"><h2>'+esc(titulo)+'</h2>'+(cliente?'<div class="cli">'+esc(cliente)+'</div>':'')+'<p>'+(liberado?'🚗 ':'⏳ ')+esc(texto)+'</p><button type="button">OK</button></div>';
  d.hidden=false;
 };
 /* Prazo da instalação dos acessórios: 2 dias úteis antes da entrega */
 window.azzAcessAte=function(dia){if(!dia)return null;const [a,m,d]=String(dia).slice(0,10).split('-').map(Number);const t=new Date(a,m-1,d);let n=0;while(n<2){t.setDate(t.getDate()-1);const w=t.getDay();if(w!==0&&w!==6)n++;}return t;};
 window.azzAcessAtrasado=function(dia){const lim=azzAcessAte(dia);if(!lim)return false;const h=new Date();h.setHours(0,0,0,0);return h>lim;};
 window.azzAcessAteTxt=function(dia){const t=azzAcessAte(dia);return t?String(t.getDate()).padStart(2,'0')+'/'+String(t.getMonth()+1).padStart(2,'0'):'';};
 /* Etapas numeradas do carro agendado (paralelo: 2 e 3 podem ser feitas em qualquer ordem) */
 window.azzEtapasHtml=function(e){
  const acc=(e.acessorios||[]).length>0, accOk=!!(e.acess_ok||e.acess_ok_em), prepOk=!!(e.prep_ok||e.prep_ok_em), lib=e.etapa==='pronto', rever=!!e.limpeza_rever;
  const atras=acc&&!accOk&&window.azzAcessAtrasado&&azzAcessAtrasado(e.dia);
  const p=(n,txt,est)=>'<span class="azzEt '+est+'"><i>'+n+'</i>'+txt+'</span>';
  return '<div class="azzEts">'
   +p('1','Agendado','ok')
   +p('2','Acessórios'+(acc?(atras?' · ATRASADO':''):' · sem'),acc?(accOk?'ok':(atras?'alerta':'pend')):(e.acess_pedido?'alerta':'ok'))
   +p('3',rever?'Preparação · conferir limpeza':'Preparação',prepOk&&!rever?'ok':'pend')
   +p('4',lib?'LIBERADO · Levy':'Entrega',lib?'lib':'esp')+'</div>';
 };
 (function(){const c=document.createElement('style');c.textContent='.azzEts{display:flex;flex-wrap:wrap;gap:5px;margin:7px 0 2px}.azzEt{display:inline-flex;align-items:center;gap:5px;border-radius:999px;padding:4px 9px 4px 4px;font-size:12.5px;font-weight:800;border:1.5px solid #d7dee8;background:#f6f8fb;color:#5b6b82}.azzEt i{font-style:normal;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;background:#cfd8e3;color:#fff;font-size:12px}.azzEt.ok{background:#effaf3;border-color:#9bd9b1;color:#166534}.azzEt.ok i{background:#16a34a}.azzEt.ok i::after{content:""}.azzEt.pend{background:#fff7e6;border-color:#f5c26b;color:#92400e}.azzEt.pend i{background:#e2aa34}.azzEt.alerta{background:#fdecec;border-color:#f3b4b4;color:#991b1b}.azzEt.alerta i{background:#dc2626}.azzEt.lib{background:#16a34a;border-color:#16a34a;color:#fff}.azzEt.lib i{background:#fff;color:#16a34a}';document.head.appendChild(c);})();
})();
