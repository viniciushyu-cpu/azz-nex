/* AZZ NEX · 📁 Pastinha e 📦 Malote DENTRO do 📮 Documentos ao escritório (22/12, gerente:
   "deixe o botão documentos ao escritório como principal… ao clicar apareça pastinha, malote e processo… eu quero ter o acesso que a Tailane tem").
   Este arquivo só fornece as abas 📁 Pastinha e 📦 Malote para a janela do protocolo.js (gerente e Allan), com as MESMAS ações da Tailane:
   pastinha → marcar o que veio (manual, nota, chave) + foto obrigatória (azz_pastinha_salvar); malote → ✅ Recebi (azz_vu_malote_marcar) /
   📤 Enviei (azz_vu_malote_enviar) / ↩ desfazer. A busca da janela (nome, chassi, placa, pedido) vale para as três abas.
   Dados: azz_tailane_resumo() — conta só carro recebido a partir de 22/12 (gerente: "começar de hoje"). */
'use strict';
(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const papel=()=>document.getElementById('role')?.value||'';
 const pode=()=>['gerente','allan'].includes(papel())&&!window.AzzTailane?.ativo?.();
 function sessao(){try{return JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');}catch{return null;}}
 async function req(caminho,{method='GET',body=null,raw=null,tipo='application/json'}={}){const s=sessao();if(!s?.access_token)throw Error('Entre de novo no AZZ NEX.');
  const r=await fetch(AZZ_CONFIG.url+caminho,{method,headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+s.access_token,'Content-Type':tipo},body:raw||(body?JSON.stringify(body):null)});
  const t=await r.text();let j=null;try{j=t?JSON.parse(t):null;}catch{}if(!r.ok)throw Error(j?.message||j?.error||'Não deu certo.');return j;}
 const rpc=(n,a)=>req('/rest/v1/rpc/'+n,{method:'POST',body:a||{}});
 const primeiro=n=>{const p=String(n||'').trim().split(/\s+/)[0]||'';return p?p.charAt(0)+p.slice(1).toLowerCase():'—';};
 const dias=(d,lim)=>d==null?'':`<span class="thD ${d>=lim?'v':d>=1?'a':'g'}">${d===0?'hoje':d===1?'1 dia':d+' dias'}</span>`;
 const quando=iso=>iso?new Date(iso).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}):'';
 const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();

 let R=null,form=null,erro='';
 const repintar=()=>window.AzzProtocolo?.pintar?.();
 async function carregar(){if(!pode())return;try{R=await rpc('azz_tailane_resumo');erro='';}catch(e){erro=e.message;}window.AzzProtocolo?.badge?.();repintar();}
 const n=k=>!R?0:k==='pastinha'?R.past_aguardando.length:(R.mal_pendente.length+R.mal_recebido.length);
 const atr=k=>!R?0:k==='pastinha'?R.past_aguardando.filter(x=>x.dias>=2).length:R.mal_pendente.filter(x=>x.dias>=3).length+R.mal_recebido.filter(x=>x.dias>=2).length;

 /* ---- abas e corpo para a janela do 📮 ---- */
 function abas(aba){if(!pode())return '';
  const b=(k,t)=>`<button data-pt="aba" data-a="${k}" class="${aba===k?'on':''}">${t} <b>${n(k)}</b>${atr(k)?` <span class="ptAtr">🚨 ${atr(k)}</span>`:''}</button>`;
  return b('pastinha','📁 Pastinha 0 km')+b('malote','🔁 Doc do seminovo');}
 const casa=(busca,...xs)=>{const q=norm(busca).replace(/[^A-Z0-9]/g,'');return !q||xs.some(x=>norm(x).replace(/[^A-Z0-9]/g,'').includes(q));};
 const tabela=(cab,linhas,vazio)=>linhas.length?`<div class="thTb"><table class="ptTab"><thead><tr>${cab.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${linhas.map(l=>`<tr>${l.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:`<p class="ptVazio">${vazio}</p>`;
 const quem=x=>`<b>${esc(x.cliente||'—')}</b><br><small>${esc(primeiro(x.vendedor))}${x.pedido?' · pedido '+esc(x.pedido):''}</small>`;
 const veio=x=>[['manual','Manual'],['nota','Nota'],['chave','Chave reserva']].map(([k,t])=>`<span class="thIt ${x[k]?'ok':'no'}">${x[k]?'✓':'✕'} ${t}</span>`).join(' ');
 function formPastinha(){const f=form;const t=(k,txt)=>`<button type="button" data-th="pf-item" data-k="${k}" class="${f[k]?'on':''}">${f[k]?'✓':'○'} ${txt}</button>`;
  return `<div class="ptForm thForm"><h3>📁 Pastinha do ${esc(f.chassi)} · ${esc(f.cliente||'')}</h3>
   <p class="ptDica">Marque o que veio na pastinha e tire a <b>foto</b> (obrigatória). Ao salvar, o vendedor já é avisado para pegar.</p>
   <div class="ptItens">${t('manual','Manual')}${t('nota','Nota')}${t('chave','Chave reserva')}</div>
   <input class="ptBusca" style="width:100%;margin:8px 0" data-th-campo="obs" placeholder="Observação (opcional)" value="${esc(f.obs||'')}">
   <label class="thFoto">📷 ${f.file?'Foto escolhida ✓ (trocar)':'Tirar / escolher a foto'}<input type="file" accept="image/*" capture="environment" data-th-campo="foto" hidden></label>
   <div class="ptBts"><button class="ptPri" data-th="pf-salvar" ${f.enviando?'disabled':''}>${f.enviando?'Salvando…':'✅ Salvar e avisar o vendedor'}</button><button data-th="pf-cancelar">Cancelar</button></div></div>`;}
 const CSS=`<style>#azzPt .thD{display:inline-block;border-radius:999px;padding:1px 8px;font-weight:800;font-size:12.5px}#azzPt .thD.g{background:#dcfce7;color:#166534}#azzPt .thD.a{background:#fef3c7;color:#92400e}#azzPt .thD.v{background:#fee2e2;color:#b91c1c}
   #azzPt .thIt{font-size:12.5px;font-weight:700}#azzPt .thIt.ok{color:#166534}#azzPt .thIt.no{color:#b91c1c}#azzPt h4{margin:16px 0 6px;font-size:15px;color:#334155}
   #azzPt .thB{cursor:pointer;display:inline-block;background:#16a34a!important;color:#fff!important;font-weight:800;border:0;border-radius:9px;padding:6px 11px;font-size:13.5px;margin:2px 4px 2px 0}
   #azzPt .thB.cz{background:#e2e8f0!important;color:#0f172a!important}#azzPt .thB.az{background:#2563eb!important}
   #azzPt .thFoto{display:inline-block;cursor:pointer;background:#0f766e;color:#fff;font-weight:800;border-radius:10px;padding:10px 14px;margin:4px 0}
   #azzPt .thForm{background:#f0f9ff;border:2px solid #0369a1;border-radius:14px;padding:14px;margin:10px 0}#azzPt .thForm h3{margin:0 0 6px}
   #azzPt .ptItens button.on{background:#dcfce7!important}#azzPt .thTb{overflow-x:auto}</style>`;
 function corpo(aba,busca){
  if(!R)return `<p class="ptVazio">${erro?esc(erro):'Carregando…'}</p>`;
  if(aba==='pastinha'){
   const ac=x=>casa(busca,x.cliente,x.chassi,x.pedido,x.vendedor,x.modelo);
   const sem=R.past_sem.filter(ac),ag=R.past_aguardando.filter(ac),ok=R.past_ok.filter(ac);
   return CSS+(form?formPastinha():'')+
    `<h4>🚗 0 km vendido na loja · a pastinha ainda não chegou (${sem.length})</h4><p class="ptDica">O carro chegar não quer dizer que a pastinha chegou. Quando ela chegar na mão, toque em <b>📁 A pastinha chegou</b>.</p>`+
    tabela(['Chassi · modelo','Cliente · vendedor · pedido',''],sem.map(x=>[`<b>${esc(x.chassi)}</b><br><small>${esc(x.modelo||'')}</small>`,quem(x),`<button class="thB cz" data-th="pf-abrir" data-id="${esc(x.id)}">📁 A pastinha chegou</button>`]),'Nenhum carro esperando pastinha.')+
    `<h4>⏳ Pastinha pronta · vendedor ainda não pegou (${ag.length})</h4>`+
    tabela(['Chassi · modelo','Cliente · vendedor · pedido','Veio','Há'],ag.map(x=>[`<b>${esc(x.chassi)}</b><br><small>${esc(x.modelo||'')}</small>`,quem(x),veio(x)+(x.foto?` <button class="thB cz" data-th="foto" data-f="${esc(x.foto)}">📷 Foto</button>`:''),dias(x.dias,2)]),'Nenhuma esperando o vendedor. 👍')+
    `<h4>✅ Vendedor pegou (últimos 60 dias)</h4>`+
    tabela(['Chassi','Cliente · vendedor · pedido','Pegou em',''],ok.map(x=>[`<b>${esc(x.chassi)}</b>`,quem(x),esc(quando(x.quando)),x.foto?`<button class="thB cz" data-th="foto" data-f="${esc(x.foto)}">📷 Foto</button>`:'']),'Nenhuma nos últimos 60 dias.');
  }
  const ac=x=>casa(busca,x.cliente,x.placa,x.pedido,x.vendedor,x.modelo);
  const mp=R.mal_pendente.filter(ac),mr=R.mal_recebido.filter(ac),me=R.mal_enviado.filter(ac);
  const pl=x=>`<b>${esc(x.placa)}</b><br><small>${esc(x.modelo||'')}</small>`;
  return CSS+`<p class="ptDica">Doc do seminovo = manual + chave reserva + laudo. O vendedor entrega → <b>📥 Recebi + foto</b> → vai no <b>📦 malote</b> quando o rapaz passar.</p>`+
   `<h4>⏳ Vendedor ainda não entregou o doc do seminovo (${mp.length})</h4>`+
   tabela(['Placa · modelo','Cliente · vendedor · pedido','Troca recebida há',''],mp.map(x=>[pl(x),quem(x),dias(x.dias,3),`<button class="thB" data-th="mal-receber" data-id="${esc(x.id)}" data-p="${esc(x.placa)}">📥 Recebi · marcar + foto</button>`]),'Nenhum. 👍')+
   `<h4>📥 Recebido · falta ir no 📦 malote (${mr.length})</h4>`+
   tabela(['Placa · modelo','Cliente · vendedor · pedido','Recebido há',''],mr.map(x=>[pl(x),quem(x),dias(x.dias,2),`${x.foto?`<button class="thB cz" data-th="foto" data-f="${esc(x.foto)}">📷 Foto</button> `:''}<button class="thB az" data-th="mal-malote">📦 O malote passou</button>`]),'Nenhum parado. 👍')+
   `<h4>📤 Enviados (últimos 60 dias)</h4>`+
   tabela(['Placa','Cliente · vendedor · pedido','Enviado em',''],me.map(x=>[`<b>${esc(x.placa)}</b>`,quem(x),esc(quando(x.quando)),`<button class="thB cz" data-th="mal-desfazer" data-id="${esc(x.id)}" data-p="${esc(x.placa)}">↩ Desfazer</button>`]),'Nenhum enviado nos últimos 60 dias.');
 }

 /* ---- ações (as mesmas da Tailane) ---- */
 function reduzir(file){return new Promise(ok=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const k=Math.min(1,1600/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);c.toBlob(b=>{URL.revokeObjectURL(u);ok(b||null);},'image/jpeg',.82);};img.onerror=()=>{URL.revokeObjectURL(u);ok(null);};img.src=u;});}
 async function verFoto(path){try{const j=await req('/storage/v1/object/sign/azz-nex-pastinhas/'+path.split('/').map(encodeURIComponent).join('/'),{method:'POST',body:{expiresIn:600}});window.open(AZZ_CONFIG.url+'/storage/v1'+(j.signedURL||j.signedUrl),'_blank');}catch(e){window.AzzProtocolo?.msg?.('Não consegui abrir a foto: '+e.message,true);}}
 document.addEventListener('click',async ev=>{
  const b=ev.target.closest('#azzPt [data-th]');if(!b)return;const a=b.dataset.th,id=b.dataset.id;
  if(a==='foto')return verFoto(b.dataset.f);
  if(a==='pf-abrir'){const x=R.past_sem.find(y=>y.id===id);form={id,chassi:x?.chassi,cliente:x?.cliente,manual:false,nota:false,chave:false,obs:'',file:null};repintar();document.querySelector('#azzPt .thForm')?.scrollIntoView({behavior:'smooth',block:'center'});return;}
  if(a==='pf-item'&&form){form[b.dataset.k]=!form[b.dataset.k];repintar();return;}
  if(a==='pf-cancelar'){form=null;repintar();return;}
  if(a==='pf-salvar'&&form){
   if(!form.file)return window.AzzProtocolo?.msg?.('Falta a 📷 foto da pastinha.',true);
   form.enviando=true;repintar();
   try{const blob=await reduzir(form.file);if(!blob)throw Error('Esse arquivo não abre como foto. Tire a foto de novo.');
    const path=form.id+'/'+Date.now()+'.jpg';
    await req('/storage/v1/object/azz-nex-pastinhas/'+path,{method:'POST',raw:blob,tipo:'image/jpeg'});
    await rpc('azz_pastinha_salvar',{p_veiculo:form.id,p_manual:!!form.manual,p_nota:!!form.nota,p_chave:!!form.chave,p_obs:form.obs||null,p_foto:path});
    form=null;await carregar();
   }catch(e){form.enviando=false;repintar();window.AzzProtocolo?.msg?.('Não deu certo: '+e.message,true);}
   return;}
  if(a==='mal-malote'){window.AzzProtocolo?.malote?.();return;}
  if(a==='mal-receber'){const x=R?.mal_pendente?.find(y=>y.id===id);try{await window.AzzProtocolo.receberSeminovo(id,b.dataset.p,{cliente:x?.cliente,vendedor:x?.vendedor});await carregar();}catch{}return;}   // 23/12: formulário com itens + foto
  if(a==='mal-enviar'||a==='mal-desfazer'){
   const p=b.dataset.p||'carro',msg=a==='mal-receber'?`Confirmar que o malote do ${p} foi RECEBIDO (manual, chave reserva e laudo)?`:a==='mal-enviar'?`Confirmar que o malote do ${p} foi ENVIADO?`:`Desfazer o envio do malote do ${p}?`;
   if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Toque de novo para confirmar';b.title=msg;return;}b.disabled=true;
   try{if(a==='mal-receber')await rpc('azz_vu_malote_marcar',{p_id:id});else await rpc('azz_vu_malote_enviar',{p_id:id,p_desfazer:a==='mal-desfazer'});await carregar();}
   catch(e){b.disabled=false;window.AzzProtocolo?.msg?.('Não deu certo: '+e.message,true);}
   return;}
 });
 document.addEventListener('input',ev=>{const c=ev.target.closest?.('#azzPt [data-th-campo="obs"]');if(c&&form)form.obs=c.value;});
 document.addEventListener('change',ev=>{const c=ev.target.closest?.('#azzPt [data-th-campo="foto"]');if(!c||!form)return;form.file=c.files?.[0]||null;repintar();});

 /* número no botão 📮 = processos + pastinhas + malotes em aberto */
 function extra(){return pode()&&R?{n:n('pastinha')+n('malote'),atr:atr('pastinha')+atr('malote')}:{n:0,atr:0};}
 new MutationObserver(()=>{document.querySelectorAll('[data-tail-topo]').forEach(x=>x.remove());if(pode()&&!carregar.foi&&document.querySelector('[data-prot-topo]')){carregar.foi=1;carregar();}}).observe(document.documentElement,{childList:true,subtree:true});
 setInterval(()=>{if(!document.hidden&&pode()&&document.querySelector('[data-prot-topo]'))carregar();},300000);
 window.AzzTailaneHub={abas,corpo,carregar,extra,pode,abrir:k=>window.AzzProtocolo?.abrir?.(k)};
})();
