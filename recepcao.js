/* AZZ NEX · Tela da Recepção (Giovana) — 22/12, gerente: "liberar o login da recepção… o jeito da Syonet e tudo que está na lista".
   Abas: 📋 Passantes e avaliações (da planilha Google "Renault Caxias", aba Perseguição/Autoavaliar do mês; 2+ dias sem fechar → 📞 ligar) ·
   🔔 Syonet (bolsão de leads + vigia + aba Leads do mês da planilha)
   · 📊 Faturados e pedidos do dia (texto pronto para o WhatsApp) · 🎉 Pós-entrega (lançar na fábrica) · 🔧 Revisões da oficina (avaliação para troca).
   Login: recepcao (perfis.funcao = recepcionista; no painel o papel vira "vendedor", por isso olhamos operacional.identidade()).
   Prévia do gerente: painel.html?ver=recepcao. RPCs azz_rec_*. */
'use strict';
(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const papel=()=>document.getElementById('role')?.value||'';
 const funcao=()=>{try{return operacional.identidade()?.funcao||'';}catch{return '';}};
 const previa=()=>papel()==='gerente'&&(/[?&]ver=recepcao\b/.test(location.search)||sessionStorage.getItem('azz-ver-recepcao')==='1');
 const ativo=()=>funcao()==='recepcionista'||previa();
 function sessao(){try{return JSON.parse(localStorage.getItem('azz-nex-sessao-unica')||'null');}catch{return null;}}
 async function rpc(n,a){const s=sessao();if(!s?.access_token)throw Error('Entre de novo no AZZ NEX.');
  const r=await fetch(AZZ_CONFIG.url+'/rest/v1/rpc/'+n,{method:'POST',headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+s.access_token,'Content-Type':'application/json'},body:JSON.stringify(a||{})});
  const t=await r.text();let j=null;try{j=t?JSON.parse(t):null;}catch{}if(!r.ok)throw Error(j?.message||'Não deu certo. Confira a internet e tente de novo.');return j;}
 const hojeISO=()=>new Date(Date.now()-3*3600e3).toISOString().slice(0,10);
 const dm=iso=>{const m=String(iso||'').match(/(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]:'';};
 const dh=iso=>{if(!iso)return '';const d=new Date(iso);return d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})+' '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});};
 const horas=iso=>(Date.now()-new Date(iso))/36e5;
 const tit=s=>String(s||'').toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());
 const prim=s=>tit(String(s||'').trim().split(/\s+/)[0]||'');
 const fone=t=>{const d=String(t||'').replace(/\D/g,'');if(d.length===11)return `(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}`;if(d.length===10)return `(${d.slice(0,2)}) ${d.slice(2,6)}-${d.slice(6)}`;return d;};
 const zap=(t,msg)=>{const d=String(t||'').replace(/\D/g,'');if(d.length<10)return '';return 'https://wa.me/'+(d.startsWith('55')?d:'55'+d)+(msg?'?text='+encodeURIComponent(msg):'');};
 const SYONET='https://azzurra.syonet.com/portal/acessaSistema.do#/centralLeads.do';

 let aba='passantes',aviso=null,form=null,filtro='abertos',filtroL='abertos',dia=hojeISO();
 let PLAN=null,LEADS=null,TROCA=[],formAg=null,PROMO=null,camp=null,promoFil='falta',promoBusca='',promoNovo=null,promoImportado=0,OPS=[],VEND=[],formOp=null,filtroRev='todos',DIA=null,POS=[],REV=[],carregado={};
 async function carregar(qual,force){
  if(!force&&carregado[qual]&&Date.now()-carregado[qual]<60e3)return;carregado[qual]=Date.now();
  try{
   if(qual==='passantes'||qual==='syonet')PLAN=await rpc('azz_rec_planilha_ver');
   if(qual==='syonet')LEADS=await rpc('azz_leads_bolsao_ver');
   if(qual==='dia')DIA=await rpc('azz_rec_dia',{p_dia:dia});
   if(qual==='pos')POS=await rpc('azz_rec_pos_entrega',{p_dias:35})||[];
   if(qual==='promo'){
    if(Date.now()-promoImportado>10*60e3){if(!PLAN)PLAN=await rpc('azz_rec_planilha_ver');
     const lista=[...linhasPlan('pers').filter(x=>!fechou(x.status)).map(x=>({nome:x.nome,telefone:x.tel,origem:x.placa?'avaliação':/lead/i.test(x.orig)?'lead':'passante',carro:[x.veic,x.placa].filter(Boolean).join(' '),vendedor:x.vend,obs:x.obs})),
      ...linhasPlan('leads').filter(x=>!fechou(x.status)).map(x=>({nome:x.nome,telefone:x.tel,origem:'lead',carro:x.veic,vendedor:x.vend,obs:x.obs}))];
     await rpc('azz_promo_importar',{p_lista:lista});promoImportado=Date.now();}
    PROMO=await rpc('azz_promo_dados',{p_campanha:camp?.id||null});
    if(!camp||!PROMO.campanhas.some(c=>c.id===camp.id))camp=PROMO.campanhas.find(c=>c.id===PROMO.campanha_id)||null;}
   if(qual==='rev'){REV=await rpc('azz_rec_revisoes',{p_dias:7})||[];OPS=(await rpc('azz_oport_lista'))?.itens||[];if(!VEND.length)VEND=await rpc('azz_rec_vendedores')||[];}
   if(qual==='troca'){const s=sessao(),d=new Date(Date.now()-3*3600e3-7*864e5).toISOString().slice(0,10);
    const r=await fetch(AZZ_CONFIG.url+'/rest/v1/azz_entregas?select=id,dia,hora,cliente,vendedor,pedido,modelo,chassi,etapa,vu_placa,radar_em,detran_em,homes_saida_em&vu_placa=not.is.null&vu_sem_troca=is.false&etapa=in.(agendada,pendencia,pronto,entregue)&dia=gte.'+d+'&order=dia.asc,hora.asc',{headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+s.access_token}});
    if(!r.ok)throw Error('Não carregou as entregas com troca.');TROCA=await r.json()||[];}
  }catch(e){aviso={t:e.message,erro:true};}
  desenhar();
 }
 const carregarTudo=f=>['syonet','pos','rev','troca'].forEach(q=>carregar(q,f));

 const nAtras=()=>linhasPlan('pers').filter(precisaLigar).length;
 const nPos=()=>POS.filter(e=>!e.lancado_em).length;
 const nRev=()=>REV.filter(r=>r.dia>=hojeISO()&&!r.msg_em).length+OPS.filter(o=>!o.pego_por&&!o.resultado).length;
 const libOk=e=>e.radar_em&&e.detran_em&&e.homes_saida_em;
 const nTroca=()=>TROCA.filter(e=>!libOk(e)&&e.etapa!=='entregue').length;
 const nLeads=()=>(LEADS?.leads||[]).length;

 const ABAS=[['passantes','📋','Passantes e avaliações',()=>nAtras(),'vm'],['syonet','🔔','Syonet · leads',()=>nLeads(),'vm'],['dia','📊','Faturados e pedidos do dia',()=>0,''],
  ['troca','🔁','Liberação da troca',()=>nTroca(),'vm'],['pos','🎉','Pós-entrega',()=>nPos(),'am'],['promo','📣','Promoções',()=>0,''],['rev','🔧','Oficina · oportunidades',()=>nRev(),'am']];

 // 📋 Planilha Google "Renault Caxias" (Perseguição/Autoavaliar + Leads do mês) — chega sozinha pelo script da planilha (azz_rec_planilha_*)
 const nrm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 function linhasPlan(tipo){
  const out=[];
  for(const a of PLAN?.abas||[]){const lead=/lead/i.test(a.aba);if((tipo==='leads')!==lead)continue;
   const V=a.valores||[];const hi=V.findIndex(r=>r.some(c=>nrm(c)==='nome'));if(hi<0)continue;
   const H=V[hi].map(nrm),col=re=>H.findIndex(h=>re.test(h));
   const C={data:col(/^data/),evento:col(/evento/),placa:col(/placa|avaliar/),nome:col(/^nome/),tel:col(/telefone|celular|fone/),vend:col(/^vendedor/),orig:col(/passante|midia|origem/),veic:col(/veiculo|carro/),status:col(/^status/),obs:col(/^obs/),atu:col(/atualiza/)};
   const ano=(a.aba.match(/20\d\d/)||[])[0]||('20'+((a.aba.match(/\/(\d\d)\b/)||[])[1]||String(new Date().getFullYear()).slice(2)));
   V.slice(hi+1).forEach(r=>{const g=k=>C[k]>=0?String(r[C[k]]??'').trim():'';if(!g('nome'))return;
    const m=g('data').match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);const iso=m?((m[3]?(m[3].length===2?'20'+m[3]:m[3]):ano)+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0')):'';
    out.push({aba:a.aba,iso,evento:g('evento'),placa:g('placa'),nome:g('nome'),tel:g('tel'),vend:g('vend'),orig:g('orig'),veic:g('veic'),status:nrm(g('status')).toUpperCase(),obs:g('obs'),atu:g('atu'),
     chave:(a.aba+'|'+g('evento')+'|'+g('nome')+'|'+g('tel')).slice(0,300)});});
  }
  return out.sort((x,y)=>(y.iso||'').localeCompare(x.iso||''));
 }
 const diasDe=iso=>iso?Math.floor((Date.parse(hojeISO())-Date.parse(iso))/864e5):null;
 const fechou=st=>/^FECHOU|VENDID|SUCESSO/.test(st);
 const marca=l=>PLAN?.marcas?.[l.chave];
 const precisaLigar=l=>!fechou(l.status)&&!/^PERDID|DESIST/.test(l.status)&&diasDe(l.iso)>=2&&diasDe(l.iso)<=15&&!marca(l);   // só os últimos 15 dias (os mais antigos ficam na lista, sem cobrar)
 const pillSt=st=>`<span class="rcPill ${fechou(st)?'vd':/NEGOCI|ANDAMENTO|AGEND/.test(st)?'az':/NAO FECHOU|INSUCESSO|PERDID/.test(st)?'vm':'cz'}">${esc(st||'—')}</span>`;
 const syncTxt=()=>PLAN?.ultimo_em?`Atualizado da planilha ${esc(dh(PLAN.ultimo_em))}`:'A planilha ainda não enviou nada — falta instalar o script nela (o Vinicius faz uma vez).';
 const linkPlan=()=>PLAN?.url?`<a class="rcPri az lk" href="${esc(PLAN.url)}" target="_blank" rel="noopener">📄 Abrir a planilha</a>`:'';
 function tPassantes(){
  const todas=linhasPlan('pers'),l=todas.filter(x=>filtro==='todos'||!fechou(x.status));
  const nL=todas.filter(precisaLigar).length;
  const linhas=l.map(x=>{const d=diasDe(x.iso),m=marca(x),lig=precisaLigar(x);return `<tr class="${lig?'lig':fechou(x.status)?'ok':''}"><td>${esc(dm(x.iso))}<br><small>${d==null?'':d===0?'hoje':d+' d'}</small></td>
   <td><small>${esc(tit(x.orig))}</small>${x.evento?`<br><small class="rcCinza">ev. ${esc(x.evento)}</small>`:''}</td>
   <td><b>${esc(tit(x.nome))}</b>${x.placa?`<br><small>🔁 avaliação ${esc(x.placa)}</small>`:''}</td>
   <td>${x.tel?`<a href="${zap(x.tel)}" target="_blank" rel="noopener">${esc(fone(x.tel))}</a>`:'—'}</td><td><b>${esc(prim(x.vend))}</b></td><td>${esc(tit(x.veic))}</td>
   <td>${pillSt(x.status)}${x.obs?`<br><small>${esc(x.obs)}</small>`:''}</td>
   <td>${m?`<span class="rcPill vd">📞 ${esc(dh(m.ligacao_em))}</span>${m.ligacao_obs?`<br><small>${esc(m.ligacao_obs)}</small>`:''} <button class="rcMini" data-rc="lig" data-desf="1" data-k="${esc(x.chave)}">↩</button>`
     :fechou(x.status)?'':lig?`<button class="rcMini pri" data-rc="lig" data-k="${esc(x.chave)}">📞 Liguei</button>`:d!=null&&d>15?`<button class="rcMini" data-rc="lig" data-k="${esc(x.chave)}">📞 Liguei</button>`:`<small class="rcCinza">ligar a partir de ${esc(dm(new Date(Date.parse(x.iso||hojeISO())+1728e5).toISOString()))}</small>`}</td></tr>`;}).join('');
  return `<div class="rcTopo">${linkPlan()}<span class="rcCinza">${syncTxt()}</span>
   <span class="rcFil"><button class="${filtro==='abertos'?'on':''}" data-rc="filtro" data-f="abertos">Não fechou / negociando</button><button class="${filtro==='todos'?'on':''}" data-rc="filtro" data-f="todos">Todos do mês</button></span></div>
   <p class="rcDica">Vem direto da planilha <b>Perseguição / Autoavaliar</b> (passantes, preferência, avaliações). Continue lançando lá — aqui atualiza sozinho. Quem <b>não fechou</b> ou está <b>negociando</b> há 2 dias ou mais (até 15 dias) fica amarelo: ligue para saber se dá para fazer algo e o que o cliente achou da negociação, e toque em <b>📞 Liguei</b>.${nL?` <b class="rcVm">${nL} para ligar.</b>`:''}</p>
   ${l.length?`<div class="rcTabW"><table class="rcTab"><thead><tr><th>Data</th><th>Tipo</th><th>Cliente</th><th>Telefone</th><th>Vendedor</th><th>Carro</th><th>Status</th><th>Ligação da recepção</th></tr></thead><tbody>${linhas}</tbody></table></div>`:`<p class="rcVazio">${PLAN?.ultimo_em?'Nenhum em aberto.':'Aguardando a planilha.'}</p>`}`;
 }
 function tLeadsPlan(){
  const todas=linhasPlan('leads'),l=todas.filter(x=>filtroL==='todos'||!fechou(x.status));
  return `<h3>📣 Leads do mês (planilha) · ${l.length}</h3>
   <div class="rcTopo"><span class="rcFil"><button class="${filtroL==='abertos'?'on':''}" data-rc="filtroL" data-f="abertos">Em aberto</button><button class="${filtroL==='todos'?'on':''}" data-rc="filtroL" data-f="todos">Todos</button></span></div>
   ${l.length?`<div class="rcTabW"><table class="rcTab"><thead><tr><th>Data</th><th>Cliente</th><th>Telefone</th><th>Carro</th><th>Mídia</th><th>Vendedor</th><th>Status</th><th>Obs / atualização do vendedor</th></tr></thead><tbody>${l.map(x=>`<tr><td>${esc(dm(x.iso))}</td><td><b>${esc(tit(x.nome))}</b>${x.evento?`<br><small class="rcCinza">ev. ${esc(x.evento)}</small>`:''}</td>
    <td>${x.tel?`<a href="${zap(x.tel)}" target="_blank" rel="noopener">${esc(fone(x.tel))}</a>`:'—'}</td><td>${esc(tit(x.veic))}</td><td>${esc(x.orig)}</td><td>${esc(tit(x.vend))}</td><td>${pillSt(x.status)}</td><td>${esc(x.obs)}${x.atu?`<br><small>✍ ${esc(x.atu)}</small>`:''}</td></tr>`).join('')}</tbody></table></div>`:'<p class="rcVazio">Nenhum lead na planilha.</p>'}`;
 }
 function tSyonet(){
  const L=LEADS?.leads||[],vig=LEADS?.vigia_em,ok=vig&&Date.now()-new Date(vig)<5*60e3&&LEADS?.vigia_situacao==='ok';
  return `<div class="rcTopo"><a class="rcPri lk" href="${SYONET}" target="_blank" rel="noopener">🔔 Abrir a Central de Leads do Syonet</a></div>
   <div class="rcVig ${ok?'ok':'off'}">${ok?'👁 Vigia ligado — o AZZ NEX está lendo o bolsão a cada 1 minuto e avisando os vendedores.':`⚠ Vigia desligado${vig?' (último sinal '+esc(dh(vig))+')':''}. Para ligar: no computador da recepção abra o Syonet → <b>Central de Leads</b> e clique no favorito <b>👁 Vigia AZZ NEX</b>. Deixe essa aba aberta o dia todo.`}</div>
   <h3>Leads no bolsão agora · ${L.length}</h3>
   ${L.length?`<div class="rcTabW"><table class="rcTab"><thead><tr><th>Origem</th><th>Cliente</th><th>Central</th><th>No bolsão há</th></tr></thead><tbody>${L.map(l=>{const m=/montadora/i.test(l.central||'');const min=Math.round((Date.now()-new Date(l.incluso_em))/6e4);
     return `<tr class="${m?'atr':''}"><td>${m?'<span class="rcPill vm">🚨 MONTADORA</span>':esc(l.origem||'')}</td><td><b>${esc(tit(l.cliente))}</b><br><small>${esc(l.origem||'')}</small></td><td>${esc(l.central||'')}</td><td><b>${min<60?min+' min':Math.floor(min/60)+' h '+String(min%60).padStart(2,'0')}</b>${min>=30?' <span class="rcPill vm">passou 30 min</span>':''}</td></tr>`;}).join('')}</tbody></table></div>
     <p class="rcDica">O prazo para responder lead novo é de <b>30 minutos</b>. <b>Montadora é urgente</b> (conta para a fábrica): se nenhum vendedor pegar, avise o vendedor da vez ou o Vinicius.</p>`
    :`<p class="rcVazio">${ok?'Bolsão vazio ✓':'Sem leitura do bolsão — ligue o vigia (acima).'}</p>`}
   ${tLeadsPlan()}`;
 }
 function textoDia(){
  if(!DIA)return '';const P=DIA.pedidos||[],F=DIA.faturados||[];
  const lin=(v,i)=>`${i+1}. ${tit(v.cliente)} · ${String(v.modelo||'').toUpperCase()}${v.cor?' '+String(v.cor).toUpperCase():''} · ${prim(v.vendedor)}`;
  return `📊 *RENAULT AZZURRA CAXIAS · ${dm(DIA.dia)}*\n\n📝 *PEDIDOS DO DIA (${P.length})*\n${P.map(lin).join('\n')||'—'}\n\n✅ *FATURADOS DO DIA (${F.length})*\n${F.map((v,i)=>lin(v,i)+(v.nf?' · NF '+v.nf:'')).join('\n')||'—'}\n\n📈 Mês: ${DIA.mes_vendidos} vendidos · ${DIA.mes_faturados} faturados`;
 }
 function tDia(){
  const P=DIA?.pedidos||[],F=DIA?.faturados||[];
  const tab=(l,nf)=>l.length?`<div class="rcTabW"><table class="rcTab"><thead><tr><th>Nº</th><th>Cliente</th><th>Modelo</th><th>Cor</th><th>Vendedor</th><th>Pedido</th>${nf?'<th>NF</th>':''}</tr></thead><tbody>${l.map(v=>`<tr><td>${esc(v.numero)}</td><td><b>${esc(tit(v.cliente))}</b></td><td>${esc(v.modelo||'')}</td><td>${esc(v.cor||'')}</td><td>${esc(prim(v.vendedor))}</td><td>${esc(v.pedido||'')}</td>${nf?`<td><b>${esc(v.nf||'')}</b></td>`:''}</tr>`).join('')}</tbody></table></div>`:'<p class="rcVazio">Nenhum.</p>';
  return `<div class="rcTopo"><label class="rcData">Dia <input type="date" data-campo="dia" value="${esc(dia)}" max="${hojeISO()}"></label>
   <button class="rcPri" data-rc="copiar">📋 Copiar texto</button><a class="rcPri vd lk" href="https://wa.me/?text=${encodeURIComponent(textoDia())}" target="_blank" rel="noopener">📤 Enviar no WhatsApp</a></div>
   ${DIA?`<p class="rcDica">Mês: <b>${DIA.mes_vendidos} vendidos · ${DIA.mes_faturados} faturados</b>. O texto já sai pronto para colar no grupo.</p>
   <h3>📝 Pedidos do dia · ${P.length}</h3>${tab(P)}<h3>✅ Faturados do dia · ${F.length}</h3>${tab(F,true)}
   <details class="rcPrev"><summary>Ver o texto que vai</summary><pre>${esc(textoDia())}</pre></details>`:'<p class="rcVazio">Carregando…</p>'}`;
 }
 // 🔁 Liberação de saída do carro da troca (22/12, gerente): a Recepção pega a placa → RADAR (multas, IPVA, GRT) → Detran (baixa de gravame) → abre o HOMES
 function tTroca(){
  const l=[...TROCA].sort((a,b)=>(a.etapa==='entregue')-(b.etapa==='entregue')||String(a.dia+a.hora).localeCompare(String(b.dia+b.hora)));
  const ck=(e,k,t)=>e[k+'_em']?`<button class="rcMini ok" data-rc="lib" data-k="${k==='homes_saida'?'homes':k}" data-desf="1" data-id="${e.id}" title="Desfazer">✅ ${t}<br><small>${esc(dh(e[k+'_em']))}</small></button>`
    :`<button class="rcMini am" data-rc="lib" data-k="${k==='homes_saida'?'homes':k}" data-id="${e.id}">⬜ ${t}</button>`;
  return `<p class="rcDica">Carros com <b>carro na troca</b> que vão ser entregues. Com a placa: <b>1</b> consulte o <b>RADAR</b> (multas, IPVA, GRT) · <b>2</b> veja no <b>Detran</b> a baixa de gravame · <b>3</b> abra o <b>HOMES</b> pedindo a liberação de saída. Marque cada passo.</p>
  ${l.length?`<div class="rcTabW"><table class="rcTab"><thead><tr><th>Entrega</th><th>Cliente</th><th>Vendedor</th><th>Pedido</th><th>Placa da troca</th><th>1 · Radar</th><th>2 · Detran / gravame</th><th>3 · HOMES liberação</th></tr></thead><tbody>${l.map(e=>`<tr class="${libOk(e)?'ok':e.etapa==='entregue'?'':diasDe(e.dia)>=-1?'lig':''}">
   <td><b>${esc(dm(e.dia))}</b> ${esc(String(e.hora||'').slice(0,5))}${e.etapa==='entregue'?'<br><small>entregue</small>':''}</td><td><b>${esc(tit(e.cliente))}</b><br><small>${esc(e.modelo||'')}</small></td><td>${esc(prim(e.vendedor))}</td><td>${esc(e.pedido||'')}</td>
   <td><button class="rcMini placa" data-rc="copiar-placa" data-p="${esc(e.vu_placa)}" title="Copiar a placa">${esc(e.vu_placa)} 📋</button></td>
   <td>${ck(e,'radar','Radar')}</td><td>${ck(e,'detran','Detran')}</td><td>${ck(e,'homes_saida','HOMES')}</td></tr>`).join('')}</tbody></table></div>`:'<p class="rcVazio">Nenhuma entrega com carro na troca agora.</p>'}`;
 }
 function tPos(){
  const l=[...POS].sort((a,b)=>(!!a.lancado_em-!!b.lancado_em)||(new Date(b.entregue_em)-new Date(a.entregue_em)));
  return `<p class="rcDica">Carros que o Levy entregou (últimos 35 dias). Depois de lançar a documentação no sistema da fábrica, toque em <b>✅ Lancei na fábrica</b>.</p>
  ${l.length?`<div class="rcTabW"><table class="rcTab"><thead><tr><th>Entregue em</th><th>Cliente</th><th>Carro</th><th>Vendedor</th><th>Pedido</th><th>Fábrica</th></tr></thead><tbody>${l.map(e=>`<tr class="${e.lancado_em?'ok':horas(e.entregue_em)>=48?'lig':''}"><td>${esc(dh(e.entregue_em))}</td><td><b>${esc(tit(e.cliente))}</b>${e.recebedor?`<br><small>recebeu: ${esc(e.recebedor)}</small>`:''}</td>
   <td>${esc(e.modelo||'')}${e.cor?' · '+esc(e.cor):''}<br><small>${esc(e.chassi||'')}</small></td><td>${esc(prim(e.vendedor))}</td><td>${esc(e.pedido||'')}</td>
   <td>${e.lancado_em?`<span class="rcPill vd">✅ Lançado ${esc(dh(e.lancado_em))}</span> <button class="rcMini" data-rc="pos" data-desf="1" data-id="${e.id}">↩</button>`:`<button class="rcMini pri" data-rc="pos" data-id="${e.id}">✅ Lancei na fábrica</button>`}</td></tr>`).join('')}</tbody></table></div>`:'<p class="rcVazio">Nenhuma entrega nos últimos 35 dias.</p>'}`;
 }
 const msgRev=r=>`Olá, ${prim(r.cliente)}! Aqui é da Renault Azzurra Caxias 😊 Vimos que ${r.veiculo?'o seu '+tit(r.veiculo):'o seu carro'} tem revisão agendada conosco ${r.dia===hojeISO()?'hoje':'no dia '+dm(r.dia)}. Aproveitando a visita, que tal fazer uma avaliação gratuita do seu carro para troca por um 0 km? Este mês temos condições especiais. Posso pedir para um consultor te esperar?`;
 // 📣 Promoções (22/12, gerente): base única (passante, avaliação, revisão, lead, oportunidade) + promoção da semana (mensagem + até 10 fotos).
 // O WhatsApp pelo link (wa.me) só leva TEXTO: as fotos vão por um link (promo.html?c=<id>) que abre a página com as 10 fotos. No celular dá também para compartilhar as fotos.
 const PROMO_MSG='Olá, {nome}! Aqui é da Renault Azzurra Caxias 😊\nSeparamos as ofertas desta semana em 0 km Renault, com condições especiais e avaliação do seu usado na troca.\nVeja as fotos e me chame aqui se quiser uma proposta!';
 const linkPromo=c=>location.origin+location.pathname.replace(/[^/]*$/,'')+'promo.html?c='+c.id;
 const textoPromo=(c,p)=>String(c.mensagem||'').replace(/\{nome\}/gi,prim(p?.nome)||'')+'\n\n👉 Ofertas da semana: '+linkPromo(c)+'\n\n(Se não quiser mais receber, responda SAIR.)';
 const urlFoto=p=>AZZ_CONFIG.url+'/storage/v1/object/public/azz-nex-promocoes/'+String(p).split('/').map(encodeURIComponent).join('/');
 function reduzir(file){return new Promise(ok=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const k=Math.min(1,1600/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>ok(b),'image/jpeg',.85);};img.onerror=()=>{URL.revokeObjectURL(u);ok(null);};img.src=u;});}
 async function subirFoto(file,pasta){const b=await reduzir(file);if(!b)throw Error('Um arquivo não abre como foto.');const s=sessao(),path=pasta+'/'+Date.now()+'-'+Math.random().toString(36).slice(2,7)+'.jpg';
  const r=await fetch(AZZ_CONFIG.url+'/storage/v1/object/azz-nex-promocoes/'+path,{method:'POST',headers:{apikey:AZZ_CONFIG.publicKey,Authorization:'Bearer '+s.access_token,'Content-Type':'image/jpeg'},body:b});
  if(!r.ok)throw Error('A foto não subiu. Tente de novo.');return path;}
 function htmlCampanha(){
  const f=promoNovo;
  if(f)return `<div class="rcForm"><h3>${f.id?'✏️ Editar promoção':'➕ Nova promoção da semana'}</h3>
   <label>Título<input data-pm="titulo" value="${esc(f.titulo)}" placeholder="Ex.: Ofertas de Natal"></label>
   <label style="margin-top:8px">Mensagem (use {nome} para o primeiro nome do cliente)<textarea data-pm="mensagem" rows="5" style="font-size:15px;border-radius:10px;border:1px solid #94a3b8;padding:8px">${esc(f.mensagem)}</textarea></label>
   <p class="rcLbl">Fotos (até 10 — as postagens da semana) · ${f.fotos.length}/10</p>
   <div class="pmFotos">${f.fotos.map((p,i)=>`<div><img src="${esc(urlFoto(p))}" alt=""><button data-rc="pmTirarFoto" data-i="${i}">✕</button></div>`).join('')}
    ${f.fotos.length<10?`<label class="pmAdd">${f.subindo?'⏳ Enviando…':'➕ Fotos'}<input type="file" accept="image/*" multiple data-campo="pmFotos" hidden></label>`:''}</div>
   <div class="rcBts"><button class="rcPri" data-rc="pmSalvar">💾 Salvar promoção</button><button data-rc="pmCancelar">Cancelar</button></div></div>`;
  if(!camp)return `<div class="rcVazio">Nenhuma promoção ainda. <button class="rcPri" data-rc="pmNova">➕ Criar a promoção da semana</button></div>`;
  return `<div class="pmCamp"><div class="pmFotosMini">${(camp.fotos||[]).slice(0,10).map(p=>`<img src="${esc(urlFoto(p))}" alt="">`).join('')||'<span class="rcCinza">sem fotos</span>'}</div>
   <div class="pmTxt"><b>${esc(camp.titulo)}</b> · <small>${esc(dh(camp.criada_em))} · ${camp.enviados} enviados</small><pre>${esc(textoPromo(camp,{nome:'Fulano'}))}</pre></div>
   <div class="pmAc"><select data-campo="pmCamp">${PROMO.campanhas.map(c=>`<option value="${c.id}" ${c.id===camp.id?'selected':''}>${esc(c.titulo)} (${esc(dm(String(c.criada_em).slice(0,10)))})</option>`).join('')}</select>
    <button class="rcMini" data-rc="pmEditar">✏️ Editar</button><button class="rcMini pri" data-rc="pmNova">➕ Nova promoção</button>
    <a class="rcMini" href="${esc(linkPromo(camp))}" target="_blank" rel="noopener">👁 Ver página</a>${navigator.canShare?'<button class="rcMini" data-rc="pmShare">📲 Compartilhar fotos</button>':''}</div></div>`;
 }
 function tPromo(){
  if(!PROMO)return '<p class="rcVazio">Carregando a base de clientes…</p>';
  const C=PROMO.contatos||[],q=nrm(promoBusca);
  const ok=p=>!p.optout_em;
  const fil={falta:p=>ok(p)&&!p.enviado_em,enviado:p=>!!p.enviado_em,interesse:p=>!!p.interesse_em,optout:p=>!!p.optout_em,todos:()=>true};
  const ORIG=['passante','avaliação','revisão','lead','manual'];
  const l=C.filter(fil[promoFil]||fil.todos).filter(p=>ORIG.includes(promoFil)?p.origem===promoFil:true).filter(p=>!q||nrm(p.nome+' '+p.telefone+' '+(p.carro||'')+' '+(p.vendedor||'')).includes(q));
  const chip=(k,t,n)=>`<button class="${promoFil===k?'on':''}" data-rc="pmFil" data-f="${k}">${t} <b>${n}</b></button>`;
  return `${htmlCampanha()}
  <p class="rcDica">Todos os clientes ficam numa base só: <b>passantes e avaliações que não fecharam</b> e <b>leads</b> (da planilha), <b>revisões</b> que não quiseram ou não responderam e <b>avaliações</b> da oficina. Para cada um, toque em <b>📤 Enviar</b>: abre o WhatsApp com a mensagem e o link das fotos, e fica marcado como enviado nesta promoção. Se o cliente se interessar, toque em <b>⭐ Interessado</b> e ele vai para os vendedores.</p>
  <div class="rcTopo"><input class="pmBusca" data-campo="pmBusca" placeholder="🔎 Buscar nome, telefone, carro" value="${esc(promoBusca)}"><button class="rcMini" data-rc="pmAddCli">➕ Adicionar cliente</button></div>
  <div class="rcFil rcFilRev">${chip('falta','⬜ Falta enviar',C.filter(fil.falta).length)}${chip('enviado','📤 Enviados',C.filter(fil.enviado).length)}${chip('interesse','⭐ Interessados',C.filter(fil.interesse).length)}
   ${ORIG.map(o=>chip(o,tit(o),C.filter(p=>p.origem===o).length)).join('')}${chip('optout','🚫 Não querem',C.filter(fil.optout).length)}${chip('todos','Todos',C.length)}</div>
  ${l.length?`<div class="rcTabW"><table class="rcTab"><thead><tr><th>Cliente</th><th>Telefone</th><th>De onde veio</th><th>Carro</th><th>Vendedor</th><th>Envios</th><th>Esta promoção</th><th></th></tr></thead><tbody>${l.slice(0,300).map(p=>`<tr class="${p.interesse_em?'ok':p.optout_em?'':''}"><td><b>${esc(tit(p.nome))}</b>${p.obs?`<br><small>${esc(p.obs)}</small>`:''}</td><td>${esc(fone(p.telefone))}</td><td>${esc(tit(p.origem))}</td><td>${esc(p.carro||'')}</td><td>${esc(prim(p.vendedor))}</td>
   <td>${p.envios||0}${p.ultimo_envio?`<br><small>último ${esc(dh(p.ultimo_envio))}</small>`:''}</td>
   <td>${p.optout_em?'<span class="rcPill cz">🚫 não quer receber</span>':!camp?'—':p.enviado_em?`<span class="rcPill vd">✔ ${esc(dh(p.enviado_em))}</span> <button class="rcMini" data-rc="pm" data-a="desfazer" data-id="${p.id}">↩</button>`:`<a class="rcMini pri" data-rc="pm" data-a="enviado" data-id="${p.id}" href="${esc(zap(p.telefone,textoPromo(camp,p)))}" target="_blank" rel="noopener">📤 Enviar</a>`}</td>
   <td>${p.interesse_em?'<span class="rcPill vd">⭐</span>':`<button class="rcMini" data-rc="pmInteresse" data-id="${p.id}">⭐ Interessado</button>`}${p.optout_em?`<button class="rcMini" data-rc="pm" data-a="optin" data-id="${p.id}">↩ Voltar a receber</button>`:`<button class="rcMini" data-rc="pm" data-a="optout" data-id="${p.id}" title="Pediu para não receber (respondeu SAIR)">🚫</button>`}</td></tr>`).join('')}</tbody></table></div>${l.length>300?'<p class="rcCinza">Mostrando 300. Use a busca.</p>':''}`:'<p class="rcVazio">Ninguém neste filtro.</p>'}`;
 }
 // 🔧 Oficina (22/12, gerente): 1) cliente aceitou avaliação → oportunidade pisca para os vendedores (todos ou um) · 2) agenda de revisões com rastreio
 const stRev=r=>r.resultado==='interessado'?'aceitou':r.resultado==='sem_interesse'?'naoquis':r.resultado==='sem_resposta'?'semresp':r.msg_em?'enviada':'falta';
 const ST_REV={falta:['⬜ Falta enviar','cz'],enviada:['📤 Enviada · aguardando resposta','az'],aceitou:['✅ Quer avaliação → vendedor','vd'],naoquis:['✕ Não deseja avaliar → Promoções','cz'],semresp:['🔕 Não respondeu → Promoções','am']};
 const amanhaISO=()=>new Date(Date.now()-3*3600e3+864e5).toISOString().slice(0,10);
 function htmlOp(){
  const f=formOp,v=f.vend||'';const okPl=String(f.placa||'').replace(/[^A-Za-z0-9]/g,'').length>=7;
  return `<div class="rcForm"><h3>✅ Cliente quer avaliação · enviar para o vendedor</h3>
   <div class="rcGrid"><label>Nome do cliente<input data-op="cliente" value="${esc(f.cliente||'')}" placeholder="Nome e sobrenome"></label>
   <label>Telefone / WhatsApp<input data-op="telefone" inputmode="tel" value="${esc(f.telefone||'')}" placeholder="(21) 99999-9999"></label>
   <label>Placa do carro<input data-op="placa" value="${esc(f.placa||'')}" placeholder="ABC1D23" style="text-transform:uppercase"></label></div>
   ${okPl?`<div class="rcGrid"><label>Modelo<input data-op="modelo" value="${esc(f.modelo||'')}" placeholder="Ex.: Sandero, Kwid, Duster…"></label><label>Ano<input data-op="ano" inputmode="numeric" value="${esc(f.ano||'')}" placeholder="Ex.: 2019"></label>
    <label>Observação (opcional)<input data-op="obs" value="${esc(f.obs||'')}" placeholder="Ex.: quer trocar por Kardian"></label></div>
   <p class="rcLbl">Para quem vai?</p><div class="rcTog"><button data-rc="opdest" data-v="" class="${!v?'on':''}">📣 Bolsão (todos os vendedores)</button>${VEND.map(x=>`<button data-rc="opdest" data-v="${esc(x)}" class="${v===x?'on':''}">${esc(tit(x))}</button>`).join('')}</div>
   <div class="rcBts"><button class="rcPri" data-rc="opsalvar">🚀 Enviar ${v?'para '+esc(tit(v)):'para o bolsão (todos)'}</button><button data-rc="opcancelar">Cancelar</button></div>`
   :`<p class="rcDica">Digite a placa para abrir modelo, ano e para quem enviar.</p><div class="rcBts"><button data-rc="opcancelar">Cancelar</button></div>`}</div>`;
 }
 function tOps(){
  const l=OPS.slice(0,40);if(!l.length)return '';
  const sit=o=>o.resultado==='avaliado'?'<span class="rcPill vd">✅ Avaliado</span>':o.resultado==='vendeu'?'<span class="rcPill vd">🎉 Vendeu</span>':o.resultado==='sem_interesse'?`<span class="rcPill cz">✕ Não quis</span>${o.resultado_obs?'<br><small>'+esc(o.resultado_obs)+'</small>':''}`
   :o.pego_por?`<span class="rcPill az">✋ ${esc(tit(o.pego_por))} pegou</span><br><small>${esc(dh(o.pego_em))}</small>`:`<span class="rcPill ${horas(o.criado_em)>.5?'vm':'am'}">⏳ Ninguém pegou ainda</span>`;
  return `<h3>🚀 Enviados aos vendedores (quem pegou) · ${l.length}</h3><div class="rcTabW"><table class="rcTab"><thead><tr><th>Quando</th><th>Cliente</th><th>Telefone</th><th>Carro</th><th>Para</th><th>Situação</th><th></th></tr></thead><tbody>${l.map(o=>`<tr class="${o.resultado?'ok':!o.pego_por&&horas(o.criado_em)>.5?'atr':''}"><td>${esc(dh(o.criado_em))}</td><td><b>${esc(tit(o.cliente))}</b>${o.obs?`<br><small>${esc(o.obs)}</small>`:''}</td><td>${esc(fone(o.telefone))}</td>
   <td>${esc(tit(o.modelo||''))} ${esc(o.ano||'')}<br><small>${esc(o.placa||'')}</small></td><td>${o.destino?esc(tit(o.destino)):'Bolsão'}</td><td>${sit(o)}</td>
   <td>${o.pego_por&&!o.resultado?`<button class="rcMini" data-rc="opres" data-a="liberar" data-id="${o.id}" title="Devolver para os vendedores">↩ Liberar</button>`:''}${!o.resultado?`<button class="rcMini" data-rc="opres" data-a="cancelar" data-id="${o.id}">🗑</button>`:''}</td></tr>`).join('')}</tbody></table></div>`;
 }
 function htmlAg(){const f=formAg;
  return `<div class="rcForm"><h3>➕ Carro agendado para revisão</h3>
   <div class="rcGrid"><label>Dia da revisão<input type="date" data-ag="dia" value="${esc(f.dia)}"></label><label>Hora<input data-ag="hora" value="${esc(f.hora)}" placeholder="08:30"></label>
   <label>Nome do cliente<input data-ag="cliente" value="${esc(f.cliente)}" placeholder="Nome e sobrenome"></label><label>Telefone / WhatsApp<input data-ag="telefone" inputmode="tel" value="${esc(f.telefone)}" placeholder="(21) 99999-9999"></label>
   <label>Placa<input data-ag="placa" value="${esc(f.placa)}" placeholder="ABC1D23" style="text-transform:uppercase"></label><label>Modelo<input data-ag="modelo" value="${esc(f.modelo)}" placeholder="Ex.: Sandero"></label><label>Ano<input data-ag="ano" inputmode="numeric" value="${esc(f.ano)}" placeholder="2019"></label></div>
   <div class="rcBts"><button class="rcPri" data-rc="agSalvar">💾 Salvar e lançar o próximo</button><button data-rc="agFechar">Fechar</button></div></div>`;}
 function tRev(){
  const vis=REV.filter(r=>filtroRev==='todos'||stRev(r)===filtroRev);
  const cont=k=>REV.filter(r=>stRev(r)===k).length;
  const grupos={};for(const r of vis)(grupos[r.dia]=grupos[r.dia]||[]).push(r);
  const dias=Object.keys(grupos).sort().filter(d=>d>=hojeISO()).concat(Object.keys(grupos).sort().filter(d=>d<hojeISO()).reverse());
  const chip=(k,t)=>`<button class="${filtroRev===k?'on':''}" data-rc="filtroRev" data-f="${k}">${t} <b>${k==='todos'?REV.length:cont(k)}</b></button>`;
  return `<h3 style="margin-top:4px">📋 Carros agendados na oficina</h3>
  <div class="rcTopo"><button class="rcPri vd" data-rc="agNovo">➕ Lançar carro agendado</button><label class="rcMini up" style="cursor:pointer">📥 ou enviar a planilha do e-mail<input type="file" data-campo="planilha" accept=".xlsx,.xls,.csv" hidden></label></div>
  ${formAg?htmlAg():''}${formOp?htmlOp():''}
  <p class="rcDica">1 · Lance <b>todos os carros agendados para amanhã</b>. 2 · Toque em <b>📤 Enviar mensagem</b> em cada um. 3 · Quando o cliente responder: <b>✅ Quer avaliação</b> → escolha o vendedor ou o <b>bolsão</b> (vai para todos, piscando na tela deles) · <b>✕ Não deseja avaliar</b> ou <b>🔕 Não respondeu</b> → o cliente vai para a base de <b>📣 Promoções</b>.</p>
  <div class="rcFil rcFilRev">${chip('todos','Todas')}${chip('falta','⬜ Falta enviar')}${chip('enviada','📤 Aguardando resposta')}${chip('aceitou','✅ Querem avaliação')}${chip('naoquis','✕ Não desejam')}${chip('semresp','🔕 Não responderam')}</div>
  ${dias.length?dias.map(d=>`<h3>${d===hojeISO()?'HOJE':dm(d)} · ${grupos[d].length}</h3><div class="rcTabW"><table class="rcTab"><thead><tr><th>Hora</th><th>Cliente</th><th>Carro</th><th>Telefone</th><th>Mensagem</th><th>Resposta</th></tr></thead><tbody>${grupos[d].map(r=>{const st=stRev(r);return `<tr class="${st==='aceitou'?'ok':st==='enviada'&&horas(r.msg_em)>=24?'lig':''}"><td>${esc(r.hora||'')}</td><td><b>${esc(tit(r.cliente))}</b></td><td>${esc(r.veiculo||'')}${r.ano?' '+esc(r.ano):''}<br><small>${esc(r.placa||'')}</small></td><td>${esc(fone(r.telefone))||'—'}</td>
   <td>${r.msg_em?`<span class="rcPill vd">✔ enviada ${esc(dh(r.msg_em))}</span> <a class="rcMini" data-rc="rev" data-a="msg" data-id="${r.id}" href="${zap(r.telefone,msgRev(r))}" target="_blank" rel="noopener" title="Mandar de novo">↻</a> <button class="rcMini" data-rc="rev" data-a="msg_desfazer" data-id="${r.id}" title="Não foi enviada">↩</button>`:zap(r.telefone)?`<a class="rcMini pri" data-rc="rev" data-a="msg" data-id="${r.id}" href="${zap(r.telefone,msgRev(r))}" target="_blank" rel="noopener">📤 Enviar mensagem</a>`:'<small class="rcCinza">sem telefone</small>'}</td>
   <td><span class="rcPill ${ST_REV[st][1]}">${ST_REV[st][0]}</span>${st==='enviada'&&horas(r.msg_em)>=24?'<br><small>já passou 1 dia</small>':''}
    <div class="rcAcoes">${r.resultado?`<button class="rcMini" data-rc="rev" data-a="limpar" data-id="${r.id}">↩</button>`:`<button class="rcMini ok" data-rc="revaceitou" data-id="${r.id}">✅ Quer avaliação</button><button class="rcMini" data-rc="rev" data-a="sem_interesse" data-id="${r.id}">✕ Não deseja avaliar</button>${r.msg_em?`<button class="rcMini" data-rc="rev" data-a="sem_resposta" data-id="${r.id}">🔕 Não respondeu</button>`:''}`}</div></td></tr>`;}).join('')}</tbody></table></div>`).join('')
   :`<p class="rcVazio">${REV.length?'Nada neste filtro.':'Nenhum carro lançado. Toque em ➕ Lançar carro agendado.'}</p>`}
  ${tOps()}`;
 }
 function desenhar(){
  const box=document.getElementById('recApp');if(!box)return;box.dataset.ok='1';
  const corpo=aba==='promo'?tPromo():aba==='passantes'?tPassantes():aba==='syonet'?tSyonet():aba==='dia'?tDia():aba==='troca'?tTroca():aba==='pos'?tPos():tRev();
  let nome='';try{nome=prim(operacional.identidade()?.nome)}catch{}
  box.innerHTML=`${previa()?`<div class="rcPrevia">👁 <b>Prévia da tela da Recepção</b> — só você está vendo. <button data-rc="sair-previa">✕ Sair da prévia</button></div>`:''}
   <div class="rcCab"><h1>Recepção${nome&&!previa()?' · '+esc(nome):''}</h1><span class="rcCinza">${new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'2-digit'})}</span></div>
   <div class="rcTopo rcEnt"><button class="rcPri" data-rc="ent" data-e="agendar">📅 Agendar entrega</button><button class="rcPri az" data-rc="ent" data-e="agendados">📋 Agendados</button><button class="rcPri vd" data-rc="ent" data-e="abrir">🚗 Entregas e preparação</button></div>
   ${aviso?`<div class="rcAviso ${aviso.erro?'erro':''}">${esc(aviso.t)} <button data-rc="ok">OK</button></div>`:''}
   <nav class="rcAbas">${ABAS.map(([k,ic,t,n,c])=>{const q=n();return `<button data-rc="aba" data-k="${k}" class="${aba===k?'on':''}"><span>${ic}</span>${t}${q?`<b class="${c}">${q}</b>`:''}</button>`;}).join('')}</nav>
   <section class="rcCorpo">${corpo}</section>`;
 }
 // planilha de revisões: acha as colunas pelo nome do cabeçalho
 async function lerPlanilha(file){
  if(!window.XLSX)await new Promise((ok,er)=>{const s=document.createElement('script');s.src='lib/xlsx.full.min.js';s.onload=ok;s.onerror=()=>er(Error('Não carregou o leitor de planilhas.'));document.head.appendChild(s);});
  const wb=XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:true});const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:''});
  const n=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  let hi=rows.findIndex(r=>r.some(c=>/cliente|nome/.test(n(c))));if(hi<0)throw Error('Não achei a coluna do nome do cliente na planilha.');
  const H=rows[hi].map(n),col=re=>H.findIndex(h=>re.test(h));
  const c={cliente:col(/cliente|nome/),tel:col(/celular|telefone|fone|whats|contato/),veic:col(/modelo|veiculo|carro|descri/),placa:col(/placa/),ano:col(/^ano|ano mod|ano fab/),dia:col(/data|dia|agend/),hora:col(/hora/)};
  const iso=v=>{if(v instanceof Date)return new Date(v.getTime()-v.getTimezoneOffset()*6e4).toISOString().slice(0,10);const m=String(v||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);if(m)return (m[3].length===2?'20'+m[3]:m[3])+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');
   if(typeof v==='number'&&v>40000)return new Date(Math.round((v-25569)*864e5)).toISOString().slice(0,10);return '';};
  const hora=v=>{if(v instanceof Date)return v.toTimeString().slice(0,5);if(typeof v==='number'&&v<1){const m=Math.round(v*1440);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}const m=String(v||'').match(/(\d{1,2}):(\d{2})/);return m?m[1].padStart(2,'0')+':'+m[2]:'';};
  const amanha=new Date(Date.now()-3*3600e3+864e5).toISOString().slice(0,10);
  return rows.slice(hi+1).map(r=>{const d=c.dia>=0?r[c.dia]:'';return {cliente:String(r[c.cliente]||'').trim(),telefone:c.tel>=0?String(r[c.tel]||''):'',veiculo:c.veic>=0?String(r[c.veic]||''):'',placa:c.placa>=0?String(r[c.placa]||''):'',ano:c.ano>=0?String(r[c.ano]||''):'',dia:iso(d)||amanha,hora:c.hora>=0?hora(r[c.hora]):(d instanceof Date?hora(d):hora(d))};}).filter(x=>x.cliente);
 }
 document.addEventListener('click',async ev=>{
  const b=ev.target.closest('#recApp [data-rc]');if(!b)return;const a=b.dataset.rc,id=b.dataset.id;
  if(a==='ok'){aviso=null;desenhar();return;}
  if(a==='ent'){const E=window.AzzEntregas;if(!E){aviso={t:'A agenda ainda está carregando. Tente de novo.',erro:true};desenhar();return;}const k=b.dataset.e;if(k==='agendar')E.agendar();else if(k==='agendados')E.agendados();else E.abrir();return;}
  if(a==='sair-previa'){sessionStorage.removeItem('azz-ver-recepcao');history.replaceState(null,'',location.pathname+location.search.replace(/[?&]ver=recepcao\b/,'').replace(/^&/,'?'));go('inicio');return;}
  if(a==='aba'){aba=b.dataset.k;form=null;desenhar();carregar(aba==='rev'?'rev':aba==='pos'?'pos':aba,true);return;}
  if(a==='filtro'){filtro=b.dataset.f;desenhar();return;}
  if(a==='copiar-placa'){try{await navigator.clipboard.writeText(b.dataset.p);aviso={t:'📋 Placa '+b.dataset.p+' copiada.'};}catch{aviso={t:'Placa: '+b.dataset.p};}desenhar();return;}
  if(a==='lib'){b.disabled=true;try{await rpc('azz_ent_liberacao_marcar',{p_entrega:id,p_item:b.dataset.k,p_desfazer:!!b.dataset.desf});await carregar('troca',true);}catch(e){aviso={t:e.message,erro:true};desenhar();}return;}
  if(a==='pmFil'){promoFil=b.dataset.f;desenhar();return;}
  if(a==='pmNova'){promoNovo={id:null,titulo:'Ofertas da semana',mensagem:PROMO_MSG,fotos:[]};desenhar();return;}
  if(a==='pmEditar'){promoNovo={id:camp.id,titulo:camp.titulo,mensagem:camp.mensagem,fotos:[...(camp.fotos||[])]};desenhar();return;}
  if(a==='pmCancelar'){promoNovo=null;desenhar();return;}
  if(a==='pmTirarFoto'){promoNovo.fotos.splice(+b.dataset.i,1);desenhar();return;}
  if(a==='pmSalvar'){b.disabled=true;try{const nid=await rpc('azz_promo_campanha_salvar',{p_id:promoNovo.id,p_titulo:promoNovo.titulo,p_mensagem:promoNovo.mensagem,p_fotos:promoNovo.fotos,p_ativa:true});camp={id:nid};promoNovo=null;aviso={t:'✅ Promoção salva. Agora é só tocar em 📤 Enviar em cada cliente.'};await carregar('promo',true);}catch(e){b.disabled=false;aviso={t:e.message,erro:true};desenhar();}return;}
  if(a==='pmShare'){try{const fs=await Promise.all((camp.fotos||[]).map(async(p,i)=>new File([await (await fetch(urlFoto(p))).blob()],'oferta-'+(i+1)+'.jpg',{type:'image/jpeg'})));await navigator.share({files:fs,text:textoPromo(camp,{nome:''})});}catch(e){}return;}
  if(a==='pm'){const ac=b.dataset.a;if(ac!=='enviado')ev.preventDefault();if(ac==='optout'&&!confirm('Este cliente pediu para não receber mais promoções?'))return;
   try{await rpc('azz_promo_marcar',{p_contato:+id,p_acao:ac,p_campanha:camp?.id||null});await carregar('promo',true);}catch(e){aviso={t:e.message,erro:true};desenhar();}return;}
  if(a==='pmInteresse'){const p=PROMO.contatos.find(x=>x.id==id);try{await rpc('azz_promo_marcar',{p_contato:+id,p_acao:'interesse'});}catch{}
   const pl=(String(p?.carro||'').match(/\b[A-Z]{3}\d[A-Z0-9]\d{2}\b/)||[])[0]||'';aba='rev';formOp={cliente:tit(p?.nome),telefone:p?.telefone||'',placa:pl,modelo:String(p?.carro||'').replace(pl,'').trim(),ano:'',obs:'Interesse pela promoção',vend:''};await carregar('rev',true);document.querySelector('#recApp .rcForm')?.scrollIntoView({block:'center'});return;}
  if(a==='pmAddCli'){const n=prompt('Nome do cliente:');if(!n)return;const t=prompt('Telefone com DDD:');if(!t)return;const c=prompt('Carro (opcional):')||'';
   try{await rpc('azz_promo_importar',{p_lista:[{nome:n,telefone:t,carro:c,origem:'manual'}]});await carregar('promo',true);}catch(e){aviso={t:e.message,erro:true};desenhar();}return;}
  if(a==='filtroRev'){filtroRev=b.dataset.f;desenhar();return;}
  if(a==='agNovo'){formAg={dia:amanhaISO(),hora:'',cliente:'',telefone:'',placa:'',modelo:'',ano:''};formOp=null;desenhar();return;}
  if(a==='agFechar'){formAg=null;desenhar();return;}
  if(a==='agSalvar'){const f=formAg;if(!f.cliente.trim()||!f.dia){aviso={t:'Preencha pelo menos o dia e o nome do cliente.',erro:true};desenhar();return;}
   b.disabled=true;try{await rpc('azz_rec_revisoes_importar',{p_linhas:[{dia:f.dia,hora:f.hora,cliente:f.cliente,telefone:f.telefone,placa:f.placa,veiculo:f.modelo,ano:f.ano}]});
    aviso={t:'✅ '+tit(f.cliente)+' lançado. Pode lançar o próximo.'};formAg={dia:f.dia,hora:'',cliente:'',telefone:'',placa:'',modelo:'',ano:''};await carregar('rev',true);document.querySelector('#recApp [data-ag="hora"]')?.focus();}catch(e){b.disabled=false;aviso={t:e.message,erro:true};desenhar();}return;}
  if(a==='opnovo'){formOp={cliente:'',telefone:'',placa:'',modelo:'',ano:'',obs:'',vend:''};desenhar();return;}
  if(a==='opcancelar'){formOp=null;desenhar();return;}
  if(a==='opdest'){formOp.vend=b.dataset.v;desenhar();return;}
  if(a==='revaceitou'){formAg=null;const r=REV.find(x=>x.id==id);formOp={revisao:+id,cliente:tit(r?.cliente),telefone:r?.telefone||'',placa:r?.placa||'',modelo:tit(r?.veiculo||''),ano:r?.ano||'',obs:'',vend:''};desenhar();document.querySelector('#recApp .rcForm')?.scrollIntoView({block:'center'});return;}
  if(a==='opsalvar'){b.disabled=true;try{await rpc('azz_oport_criar',{p_cliente:formOp.cliente,p_telefone:formOp.telefone,p_placa:formOp.placa,p_modelo:formOp.modelo,p_ano:formOp.ano,p_obs:formOp.obs,p_vendedor:formOp.vend||null,p_revisao:formOp.revisao||null});
    aviso={t:'🚀 Enviado '+(formOp.vend?'para '+tit(formOp.vend):'para todos os vendedores')+'. Já está piscando na tela deles.'};formOp=null;await carregar('rev',true);}catch(e){b.disabled=false;aviso={t:e.message,erro:true};desenhar();}return;}
  if(a==='opres'){const ac=b.dataset.a;if(ac==='cancelar'&&!confirm('Apagar esta oportunidade? Ela some da tela dos vendedores.'))return;if(ac==='liberar'&&!confirm('Devolver para os vendedores pegarem de novo?'))return;
   b.disabled=true;try{await rpc('azz_oport_resultado',{p_id:+id,p_resultado:ac});await carregar('rev',true);}catch(e){aviso={t:e.message,erro:true};desenhar();}return;}
  if(a==='filtroL'){filtroL=b.dataset.f;desenhar();return;}
  if(a==='lig'){let obs=null;if(!b.dataset.desf){obs=prompt('Como foi a ligação? (o que o cliente achou da negociação, se dá para fechar)');if(obs===null)return;}
   b.disabled=true;try{await rpc('azz_rec_planilha_marcar',{p_chave:b.dataset.k,p_desfazer:!!b.dataset.desf,p_obs:obs});await carregar('passantes',true);}catch(e){aviso={t:e.message,erro:true};desenhar();}return;}
  if(a==='copiar'){try{await navigator.clipboard.writeText(textoDia());aviso={t:'📋 Texto copiado. Cole no grupo do WhatsApp (Ctrl+V).'};}catch{aviso={t:'Não deu para copiar. Use 📤 Enviar no WhatsApp.',erro:true};}desenhar();return;}
  if(a==='pos'){b.disabled=true;try{await rpc('azz_rec_pos_entrega_marcar',{p_entrega:id,p_desfazer:!!b.dataset.desf});await carregar('pos',true);}catch(e){aviso={t:e.message,erro:true};desenhar();}return;}
  if(a==='rev'){const ac=b.dataset.a;if(ac!=='msg')ev.preventDefault();try{await rpc('azz_rec_revisao_marcar',{p_id:+id,p_acao:ac});await carregar('rev',true);}catch(e){aviso={t:e.message,erro:true};desenhar();}return;}
 });
 document.addEventListener('input',ev=>{const ag=ev.target.dataset?.ag;if(ag&&formAg){formAg[ag]=ag==='placa'?ev.target.value.toUpperCase():ev.target.value;return;}const pm=ev.target.dataset?.pm;if(pm&&promoNovo){promoNovo[pm]=ev.target.value;return;}if(ev.target.dataset?.campo==='pmBusca'&&ev.target.closest?.('#recApp')){promoBusca=ev.target.value;const pos=ev.target.selectionStart;desenhar();const n=document.querySelector('#recApp [data-campo="pmBusca"]');if(n){n.focus();n.setSelectionRange(pos,pos);}return;}const o=ev.target.dataset?.op;if(o&&formOp&&ev.target.closest?.('#recApp')){const antes=String(formOp.placa||'').replace(/[^A-Za-z0-9]/g,'').length>=7;formOp[o]=o==='placa'?ev.target.value.toUpperCase():ev.target.value;if(o==='placa'&&(String(formOp.placa).replace(/[^A-Za-z0-9]/g,'').length>=7)!==antes){const pos=ev.target.selectionStart;desenhar();const n=document.querySelector('#recApp [data-op="placa"]');if(n){n.focus();n.setSelectionRange(pos,pos);}}return;}const k=ev.target.dataset?.campo;if(!ev.target.closest?.('#recApp')||!k)return;});
 document.addEventListener('change',async ev=>{const k=ev.target.dataset?.campo;if(!ev.target.closest?.('#recApp')||!k)return;
  if(k==='pmCamp'){camp={id:+ev.target.value};await carregar('promo',true);return;}
  if(k==='pmFotos'){const fs=[...(ev.target.files||[])].slice(0,10-promoNovo.fotos.length);if(!fs.length)return;promoNovo.subindo=true;desenhar();try{for(const f of fs)promoNovo.fotos.push(await subirFoto(f,'c'+Date.now()));}catch(e){aviso={t:e.message,erro:true};}promoNovo.subindo=false;desenhar();return;}
  if(k==='dia'){dia=ev.target.value||hojeISO();DIA=null;desenhar();carregar('dia',true);}
  if(k==='planilha'){const f=ev.target.files?.[0];if(!f)return;try{const l=await lerPlanilha(f);if(!l.length)throw Error('Não achei nenhum cliente na planilha.');
   if(!confirm(`Encontrei ${l.length} revisões (${[...new Set(l.map(x=>dm(x.dia)))].join(', ')}). Enviar?`))return;
   const r=await rpc('azz_rec_revisoes_importar',{p_linhas:l});aviso={t:`✅ ${r?.linhas||l.length} revisões carregadas.`};await carregar('rev',true);}catch(e){aviso={t:e.message,erro:true};desenhar();}finally{ev.target.value='';}}
 });
 const CSS=`#recApp{max-width:none;padding:10px 6px 40px;color:#0b1b2e;font-size:15px}
 #recApp .rcCab{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap}#recApp h1{margin:0;font-size:24px}#recApp h3{margin:18px 0 6px;font-size:17px}
 #recApp .rcCinza{color:#64748b}#recApp .rcVm{color:#b91c1c}
 #recApp .rcAbas{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin:12px 0}
 #recApp .rcAbas button{display:flex;align-items:center;gap:8px;min-height:58px;padding:8px 12px;border:2px solid #cbd5e1!important;border-radius:14px;background:#fff!important;color:#0b1b2e!important;font-weight:800;font-size:15px;text-align:left;width:auto!important;cursor:pointer}
 #recApp .rcAbas button span{font-size:22px}#recApp .rcAbas button.on{border-color:#2563eb!important;background:#eff6ff!important}
 #recApp .rcAbas b{margin-left:auto;min-width:26px;text-align:center;border-radius:999px;padding:2px 8px;color:#fff;background:#2563eb}#recApp .rcAbas b.vm{background:#dc2626}#recApp .rcAbas b.am{background:#d97706}
 #recApp .rcTopo{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:4px 0 8px}
 #recApp .rcPri,#recApp .rcBts button{min-height:48px;padding:0 16px;border-radius:12px;border:0!important;font-weight:800;font-size:15px;background:#2563eb!important;color:#fff!important;width:auto!important;cursor:pointer;display:inline-flex;align-items:center;text-decoration:none}
 #recApp .rcEnt .rcPri{background:#7c3aed!important}#recApp .rcEnt .rcPri.az{background:#334155!important}#recApp .rcEnt .rcPri.vd{background:#0f766e!important}
 #recApp .rcPri.az{background:#0e7490!important}#recApp .rcPri.vd{background:#16a34a!important}#recApp .rcBts button+button{background:#e2e8f0!important;color:#0b1b2e!important}
 #recApp .rcFil{margin-left:auto;display:flex;gap:4px}#recApp .rcFil button{min-height:40px;padding:0 12px;border-radius:10px;border:1px solid #cbd5e1!important;background:#fff!important;color:#0b1b2e!important;font-weight:700;width:auto!important}#recApp .rcFilRev{margin:6px 0;flex-wrap:wrap}#recApp .rcFil button b{margin-left:4px}#recApp .rcFil button.on{background:#0b1b2e!important;color:#fff!important}
 #recApp .rcDica{background:#f1f5f9;border-radius:10px;padding:8px 12px;margin:6px 0;color:#334155}
 #recApp .rcVazio{padding:18px;text-align:center;color:#64748b;background:#f8fafc;border-radius:12px}
 #recApp .rcTabW{overflow-x:auto;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
 #recApp .rcTab{width:100%;border-collapse:collapse;font-size:14px}#recApp .rcTab th{background:#0b1b2e;color:#fff;text-align:left;padding:8px 10px;font-size:13px;white-space:nowrap}
 #recApp .rcTab td{padding:7px 10px;border-bottom:1px solid #e2e8f0;vertical-align:top}#recApp .rcTab tr.atr td{background:#fef2f2}#recApp .rcTab tr.lig td{background:#fffbeb}#recApp .rcTab tr.ok td{background:#f0fdf4}
 #recApp .rcTab a{color:#1d4ed8;font-weight:700}
 #recApp .rcPill{display:inline-block;border-radius:999px;padding:2px 10px;font-weight:800;font-size:13px}.rcPill.vd{background:#dcfce7;color:#14532d}.rcPill.am{background:#fef3c7;color:#92400e}.rcPill.az{background:#dbeafe;color:#1e3a8a}.rcPill.vm{background:#fee2e2;color:#991b1b}.rcPill.cz{background:#e2e8f0;color:#334155}
 #recApp .rcMini{display:inline-block;min-height:34px;padding:4px 10px;border:1px solid #94a3b8!important;border-radius:9px;background:#fff!important;color:#0b1b2e!important;font-weight:800;font-size:13px;width:auto!important;cursor:pointer;text-decoration:none!important;margin:2px}
 #recApp .rcMini.pri{background:#2563eb!important;color:#fff!important;border-color:#2563eb!important}#recApp .rcMini.ok{background:#dcfce7!important;border-color:#16a34a!important;color:#14532d!important}#recApp .rcMini.placa{font-size:15px;letter-spacing:.05em;background:#fff7ed!important;border-color:#fdba74!important;color:#9a3412!important}
 #recApp .rcMini.am{background:#fef3c7!important;border-color:#d97706!important;color:#92400e!important}
 #recApp .rcAcoes{margin-top:4px}
 #recApp .rcForm{border:3px solid #2563eb;border-radius:16px;padding:12px;background:#eff6ff;margin:8px 0}#recApp .rcForm h3{margin-top:0}
 #recApp .rcGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px}#recApp label{display:flex;flex-direction:column;gap:4px;font-weight:700;font-size:14px}
 #recApp input:not([type=file]){min-height:44px;border:1px solid #94a3b8;border-radius:10px;padding:0 10px;font-size:16px;background:#fff;color:#0b1b2e}
 #recApp .rcObs{margin-top:8px}#recApp .rcLbl{margin:10px 0 0;font-weight:700}
 #recApp .rcTog{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0}#recApp .rcTog button{min-height:50px;padding:0 16px;border:2px solid #94a3b8!important;border-radius:12px;font-size:16px;font-weight:800;background:#fff!important;color:#0b1b2e!important;width:auto!important;cursor:pointer}
 #recApp .rcTog button.on{background:#dcfce7!important;border-color:#16a34a!important}
 #recApp .rcBts{display:flex;gap:8px;margin-top:10px}
 #recApp .rcVig{border-radius:12px;padding:10px 12px;font-weight:700;margin:6px 0}#recApp .rcVig.ok{background:#dcfce7;color:#14532d}#recApp .rcVig.off{background:#f1f5f9;color:#334155;border:2px dashed #94a3b8}
 #recApp .rcBreve{margin-top:16px;padding:10px 12px;border-radius:12px;background:#f8fafc;border:1px dashed #cbd5e1;color:#475569}
 #recApp .rcData{flex-direction:row;align-items:center}#recApp .rcPrev pre{white-space:pre-wrap;background:#f8fafc;border-radius:10px;padding:10px;font-size:14px}
 #recApp .rcAviso{display:flex;align-items:center;gap:10px;background:#dcfce7;color:#14532d;border-radius:12px;padding:10px 12px;font-weight:800;margin:8px 0}#recApp .rcAviso.erro{background:#fee2e2;color:#991b1b}
 #recApp .rcAviso button,#recApp .rcPrevia button{margin-left:auto;background:#0b1b2e!important;color:#fff!important;border:0;border-radius:9px;padding:6px 12px;font-weight:800;width:auto!important}
 #recApp .pmCamp{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:12px;background:#fff;border:2px solid #f59e0b;border-radius:14px;padding:10px;margin:6px 0}
 #recApp .pmFotosMini{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}#recApp .pmFotosMini img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:6px}
 #recApp .pmTxt pre{white-space:pre-wrap;font:13px Arial;background:#f8fafc;border-radius:8px;padding:6px;margin:4px 0;max-height:160px;overflow:auto}#recApp .pmAc{grid-column:1/-1;display:flex;gap:6px;flex-wrap:wrap;align-items:center}#recApp .pmAc select{min-height:36px;border-radius:9px}
 #recApp .pmFotos{display:flex;flex-wrap:wrap;gap:8px}#recApp .pmFotos div{position:relative}#recApp .pmFotos img{width:96px;height:96px;object-fit:cover;border-radius:8px}#recApp .pmFotos div button{position:absolute;top:2px;right:2px;background:#0b1b2e!important;color:#fff!important;border:0;border-radius:50%;width:24px!important;height:24px}
 #recApp .pmAdd{width:96px;height:96px;border:2px dashed #94a3b8;border-radius:8px;display:flex!important;align-items:center;justify-content:center;cursor:pointer;flex-direction:row!important}
 #recApp .pmBusca{flex:1 1 260px}
 #recApp .rcPrevia{display:flex;align-items:center;gap:8px;background:#fef3c7;border-radius:12px;padding:8px 12px;margin-bottom:8px}
 #recApp label.up{cursor:pointer;flex-direction:row}`;
 function vigiar(){const box=document.getElementById('recApp');if(box&&!box.dataset.ok){desenhar();carregarTudo(true);}}
 function iniciar(){
  if(/[?&]ver=recepcao\b/.test(location.search))sessionStorage.setItem('azz-ver-recepcao','1');
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  new MutationObserver(vigiar).observe(document.body,{childList:true,subtree:true});vigiar();
  setInterval(()=>{if(document.hidden||!document.getElementById('recApp')||form||formOp||formAg||promoNovo||document.activeElement?.closest?.('#recApp input'))return;carregarTudo(false);if(aba==='dia')carregar('dia');},60e3);
 }
 window.AzzRecepcao={ativo,previa,desenhar};
 document.readyState==='loading'?document.addEventListener('DOMContentLoaded',iniciar):iniciar();
})();
