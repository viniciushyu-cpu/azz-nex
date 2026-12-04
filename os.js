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
})();
