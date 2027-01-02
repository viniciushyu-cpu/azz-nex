/* AZZ NEX · Condições do mês (condicoes.html) — 22/12 gerente.
   Mesmo funcionamento do painel de condições Renault do Grupo (abas Condições gerais · Simulador · Negociação).
   Os dados vêm do banco (RPC azz_condicoes_ver, só com login); o robô copia do painel original quando ele muda. */
(async function(){
 function $(id){ return document.getElementById(id); }
 function sessao(){ try { return JSON.parse(localStorage.getItem('azz-nex-sessao-unica') || 'null'); } catch(e) { return null; } }
 var R;
 try {
  var s0 = sessao(); if (!s0 || !s0.access_token) throw Error('Entre no AZZ NEX para ver as condições do mês.');
  var r = await fetch(AZZ_CONFIG.url + '/rest/v1/rpc/azz_condicoes_ver', {method:'POST', headers:{apikey:AZZ_CONFIG.publicKey, Authorization:'Bearer ' + s0.access_token, 'Content-Type':'application/json'}, body:'{}'});
  R = await r.json(); if (!r.ok) throw Error(R && R.message || 'Não consegui abrir as condições.');
  if (!R || !R.dados) throw Error('As condições do mês ainda não foram carregadas.');
 } catch(e) { $('carregando').textContent = e.message; return; }
 var D = new Function(R.dados + '\n;return {CAB:CAB,V:V,VD:VD,MODELS:MODELS,promos:promos,cfgs:cfgs,vds:vds,CQCARS:CQCARS,NICARS:NICARS,PVR_EST:PVR_EST};')();
 var V = D.V, VD = D.VD, MODELS = D.MODELS, CQCARS = D.CQCARS, NICARS = D.NICARS, PVR_EST = D.PVR_EST;
 $('eyebrow').textContent = D.CAB.eyebrow; $('rodape').textContent = D.CAB.footer;
 var atu = R.atualizado_em ? new Date(R.atualizado_em).toLocaleString('pt-BR', {day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit'}) : '';
 $('status').textContent = D.CAB.status + (atu ? ' · Copiado para o AZZ NEX em ' + atu + '.' : '');
 $('pendente').hidden = !R.pendente;
 $('carregando').hidden = true; $('app').hidden = false;

 // ---- a partir daqui: o mesmo cálculo do painel original ----
 function vOp(i){ return i.vv != null ? i.vv : i.v; }
 function cqList(v){ return v.m === 'Niagara' ? NICARS : CQCARS; }
 (function(){
  var hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  var dias = function(d){ return Math.round((hoje - new Date(d + 'T00:00:00')) / 864e5); };
  V.forEach(function(v){
   if (v.de) v.ano += ' · máx. ' + dias(v.de) + ' dias de estoque';
   if (!v.fat) return;
   var min = dias(v.fat[v.fat.length - 1]);
   v.ano += ' · ' + (v.fat.length > 1 ? min + ' a ' + dias(v.fat[0]) + ' dias de estoque' : 'mín. ' + min + ' dias de estoque');
  });
 })();
 var CANAIS = [['rd','Renault Direct'],['varejo','Varejo'],['tn','Troca Nota']];
 function finTxt(c){ return (c.t ? c.t.toLocaleString('pt-BR') : '0') + '% | ' + c.n + 'x | ' + c.e + '%'; }
 function conds(v){
  var ops = v.k.opts, multi = ops.length > 1, semTaxa = ops.some(function(o){ return !o.fin; });
  var best = function(u){ var b = null; ops.forEach(function(o, i){ if (semTaxa && o.fin) return; var d = (o.bv||0) + (u ? (o.ti||0) : 0), bd = b ? (b.o.bv||0) + (u ? (b.o.ti||0) : 0) : -1; if (d > bd) b = {o:o, i:i}; }); return b; };
  var lbl = function(b){ return b && multi ? 'Opção ' + (b.i+1) + ' da carta' + (b.o.fin ? '' : ' · sem taxa subsidiada') : ''; };
  var list = [{key:'vista', nome:'À vista', pick:function(u){ return best(u); }, sub:function(u){ return lbl(best(u)) || (ops.length ? 'Condição da carta' : 'Sem oferta na carta'); }}];
  ops.forEach(function(o, i){
   if (o.fin) list.push({key:'f'+i, nome:'Financiado ' + o.fin.map(finTxt).join(' ou '), pick:function(){ return {o:o, i:i}; }, sub:function(){ return multi ? 'Opção ' + (i+1) + ' da carta' : 'Taxa da chamada'; }});
  });
  list.push({key:'net', nome:'Financiado taxa NET', pick:function(u){ return best(u); }, sub:function(){ return 'Sem taxa subsidiada'; }});
  return list;
 }
 function ded(v, c, u){
  var b = c.pick(u), o = b ? b.o : {}, ti = u ? (o.ti||0) : 0, tc = u === 2 ? (v.k.tic||0) : 0, bv = o.bv||0, br = v.k.br||0;
  return {bv:bv, br:br, ti:ti, tc:tc, total:bv + br + ti + tc};
 }
 var promos = D.promos, cfgs = D.cfgs, vds = D.vds, draft = null, draftCfg = null, vdBase = {nota:0, ti:0};
 var s = {m:'Kardian', id:'k27evo', pay:'vista', usado:0, paint:null, opc:{}, canal:'varejo', flex:0, vdUsado:false, pol:0};
 if (!V.some(function(v){ return v.id === s.id; })) { s.id = V[0].id; s.m = V[0].m; }
 try { var sv = JSON.parse(localStorage.getItem('azzCondSel') || 'null'); if (sv && V.some(function(v){ return v.id === sv.id && !v.rdOnly; })) { s.id = sv.id; s.m = V.filter(function(v){ return v.id === sv.id; })[0].m; } } catch(e) {}
 function brl(v){ var neg = v < -0.004, a = Math.abs(v), c = Math.abs(a - Math.round(a)) >= 0.005; return (neg ? '− ' : '') + 'R$ ' + (c ? a.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}) : Math.round(a).toLocaleString('pt-BR')); }
 function pct(v){ return v.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1}) + '%'; }
 function pctD(x){ return x.toLocaleString('pt-BR',{maximumFractionDigits:2}) + '%'; }
 function num(t){ var d = String(t||'').replace(/\D/g,'').slice(0,8); return d ? parseInt(d,10) : 0; }
 function esc(t){ return String(t).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
 function base(v){ return v.pvc - (v.eq || 0); }
 function cur(){ return V.filter(function(v){ return v.id === s.id; })[0]; }
 function cfgKey(items){ return items.map(function(i){ return i.c; }).sort().join('+') || 'BASE'; }
 function cfgPrice(v, items){ if (v.id === s.id && draftCfg != null) return draftCfg; var m = cfgs[v.id]; return m && m[cfgKey(items)] != null ? m[cfgKey(items)] : null; }
 function flexOf(id, canal, i){ var m = vds[id]; return m && m[canal + i] != null ? m[canal + i] : 0; }
 function loadFlex(){ s.flex = flexOf(s.id, s.canal, s.pol); }
 function preco(v){ if (v.id === s.id && draft != null) return draft; return promos[v.id] != null ? promos[v.id] : base(v); }
 function selItems(v){ return v.op.filter(function(i){ return i.paint ? i.c === s.paint : !!s.opc[i.c]; }); }
 function ln(a, b, cls){ return '<div class="ln' + (cls ? ' ' + cls : '') + '"><span>' + esc(a) + '</span><b>' + b + '</b></div>'; }
 function vis(){ return V.filter(function(x){ return s.canal === 'varejo' ? !x.rdOnly : !!(VD[x.id] && VD[x.id][s.canal]); }); }
 function renderPick(){
  $('tabs').innerHTML = MODELS.filter(function(m){ return vis().some(function(x){ return x.m === m; }); }).map(function(m){ var on = m === s.m; return '<button type="button" class="tab' + (on?' on':'') + '" data-m="' + m + '" aria-pressed="' + on + '">' + m + '</button>'; }).join('');
  var v = cur(), seen = [];
  vis().forEach(function(x){ if (x.m === s.m && seen.indexOf(x.vn) < 0) seen.push(x.vn); });
  $('versions').innerHTML = seen.map(function(n){ var on = n === v.vn; return '<button type="button" class="ver' + (on?' on':'') + '" data-vn="' + esc(n) + '" aria-pressed="' + on + '">' + esc(n) + '</button>'; }).join('');
  $('anos').innerHTML = vis().filter(function(x){ return x.m === s.m && x.vn === v.vn; }).map(function(x){ var on = x.id === s.id; return '<button type="button" class="ano' + (on?' on':'') + '" data-id="' + x.id + '" aria-pressed="' + on + '">' + esc(x.ano) + '</button>'; }).join('');
 }
 function renderCanal(){
  var isVd = s.canal !== 'varejo';
  $('canal').innerHTML = CANAIS.map(function(c){ var on = c[0] === s.canal; return '<button type="button" class="ano' + (on?' on':'') + '" data-canal="' + c[0] + '" aria-pressed="' + on + '">' + c[1] + '</button>'; }).join('');
  ['secPreco','secUso','secCond','secRes'].forEach(function(id){ $(id).hidden = isVd; });
  $('secVD').hidden = !isVd; $('cfgBox').hidden = isVd;
  $('stOpc').textContent = isVd ? '5' : '6'; $('stVD').textContent = '6';
  $('tVD').textContent = s.canal === 'tn' ? 'Troca Nota' : 'Renault Direct';
 }
 function renderVD(){
  var v = cur(), tb = VD[v.id] && VD[v.id][s.canal], items = selItems(v), ox = items.reduce(function(a, i){ return a + i.v; }, 0), tabela = v.pvc + ox;
  $('vdBody').hidden = !tb; $('vdBody').style.display = tb ? 'flex' : 'none';
  if (!tb) { $('vdMsg').innerHTML = '<div class="warn">Esta versão não tem condição neste canal na carta do mês.</div>'; $('optSum').innerHTML = '<div><span>Tabela</span><b>' + brl(tabela) + '</b></div>'; return; }
  $('vdMsg').innerHTML = '';
  var pol = tb.pol[s.pol] || tb.pol[0], cn = CANAIS.filter(function(c){ return c[0] === s.canal; })[0][1];
  var x = (1 - pol.nota / v.pvc) * 100, tiMod = pol.ti || 0;
  var desc = tabela * x / 100, nota = tabela - desc, fl = s.flex, ti = s.vdUsado ? tiMod : 0, cliente = nota - fl - ti;
  vdBase = {nota:nota, ti:ti};
  $('vDesc').textContent = pctD(x); $('vDescS').textContent = cn + ' · ' + brl(desc);
  $('vNota').textContent = brl(nota); $('vCli').textContent = brl(cliente); $('vCliS').textContent = 'Valor da nota' + (fl ? ' menos desconto Azzurra' : '') + (ti ? ' menos trade-in' : '');
  $('vdPol').innerHTML = tb.pol.length > 1 ? tb.pol.map(function(q, i){ var on = q === pol; return '<button type="button" class="opt' + (on ? ' on' : '') + '" data-pol="' + i + '" aria-pressed="' + on + '">' + esc(q.n) + '<small>Nota ' + brl(q.nota) + ' na versão base' + (q.ti ? ' · trade-in ' + brl(q.ti) : '') + '</small></button>'; }).join('') : '';
  $('vdTi').innerHTML = tiMod ? '<button type="button" class="opt' + (s.vdUsado ? ' on' : '') + '" id="vdUsado" aria-pressed="' + s.vdUsado + '">Com usado na troca<small>Trade-in de ' + brl(tiMod) + '</small></button>' : '';
  $('vdTax').textContent = pol.txt || '';
  $('vdVenda').innerHTML = '<h3>Venda</h3>' + ln('Preço público', brl(v.pvc)) + (ox ? ln('Pintura e opcionais', '+ ' + brl(ox)) : '') + ln('Desconto da carta (' + pctD(x) + ')', brl(-desc)) + ln('Valor da nota', brl(nota)) + (fl ? ln('Desconto Azzurra', brl(-fl)) : '') + (ti ? ln('Trade-in', brl(-ti)) : '') + ln('Cliente paga', brl(cliente), 'tot');
  $('optSum').innerHTML = '<div><span>Tabela</span><b>' + brl(tabela) + '</b></div><div><span>Valor da nota</span><b>' + brl(nota) + '</b></div><div><span>Cliente paga</span><b>' + brl(cliente) + '</b></div>';
 }
 function renderPrice(){
  var v = cur(), p = preco(v), has = promos[v.id] != null, b = base(v);
  $('fPvc').textContent = brl(v.pvc); $('fPvcS').textContent = (v.eq ? v.eqn + ' ' + brl(v.eq) + ' · tabela ' + brl(b) : 'Tabela Renault do mês') + (v.src ? ' · ' + v.src : '');
  $('fPromB').textContent = brl(p);
  $('fProm').textContent = has ? 'Desconto Azzurra ' + brl(b - p) + ' (' + pct((b - p) / b * 100) + ') sobre a tabela' + (v.eq ? ' com ' + v.eqn.toLowerCase() : '') : 'Sem promoção: vale a tabela' + (v.eq ? ' com ' + v.eqn.toLowerCase() : '');
 }
 function renderOpts(){
  var v = cur(), paints = v.op.filter(function(i){ return i.paint; }), others = v.op.filter(function(i){ return !i.paint; });
  var chip = function(i, on, attr, off){ return '<button type="button" class="opt' + (on ? ' on' : '') + (off ? ' off' : '') + '" ' + attr + '="' + i.c + '" aria-pressed="' + on + '">' + esc(i.n) + '<small>' + i.c + ' · + ' + (s.canal === 'varejo' ? brl(vOp(i)) : brl(i.v)) + '</small></button>'; };
  $('paints').innerHTML = '<button type="button" class="opt' + (s.paint ? '' : ' on') + '" data-pt="" aria-pressed="' + !s.paint + '">Sem custo<small>Cor sem adicional</small></button>' + paints.map(function(i){ return chip(i, s.paint === i.c, 'data-pt'); }).join('');
  $('opcBox').hidden = !others.length;
  $('opcs').innerHTML = others.map(function(i){
   var blocked = others.some(function(z){ return s.opc[z.c] && (z.x.indexOf(i.c) >= 0 || i.x.indexOf(z.c) >= 0); });
   return chip(i, !!s.opc[i.c], 'data-oc', blocked);
  }).join('');
 }
 var simAtual = null;
 function renderCond(){
  var v = cur(), list = conds(v), items = selItems(v), ox = items.reduce(function(a, i){ return a + vOp(i); }, 0), oxT = items.reduce(function(a, i){ return a + i.v; }, 0), tic = v.k.tic || 0;
  if (!tic && s.usado === 2) s.usado = 1;
  var pb = preco(v), pc = cfgPrice(v, items), p = pc != null ? pc : pb + ox;
  if (!list.some(function(c){ return c.key === s.pay; })) s.pay = 'vista';
  var c = list.filter(function(x){ return x.key === s.pay; })[0], d = ded(v, c, s.usado);
  [['uNao',!s.usado],['uSim',!!s.usado]].forEach(function(b){ $(b[0]).className = 'yn' + (b[1] ? ' on' : ''); $(b[0]).setAttribute('aria-pressed', b[1]); });
  $('cqBox').hidden = !tic || !s.usado;
  var cqOn = function(n){ return s.usado === 2 && s.cqCar === n; };
  $('cqCars').innerHTML = cqList(v).map(function(n){ var on = cqOn(n); return '<button type="button" class="opt' + (on ? ' on' : '') + '" data-cq="' + esc(n) + '" aria-pressed="' + on + '">' + esc(n) + '</button>'; }).join('') +
   '<button type="button" class="opt' + (s.usado === 1 ? ' on' : '') + '" data-cq="" aria-pressed="' + (s.usado === 1) + '">Outro modelo<small>Só o bônus trade-in</small></button>';
  $('uCqS').textContent = 'Toque no modelo do usado. Se estiver na lista, entra o Trade-in Conquista de ' + brl(tic) + (s.usado === 2 && !s.cqCar ? '. Escolha o modelo para confirmar.' : '.');
  $('pays').innerHTML = list.map(function(x){ var on = x.key === s.pay, t = ded(v, x, s.usado).total; return '<button type="button" class="pay' + (on?' on':'') + '" data-p="' + x.key + '" aria-pressed="' + on + '"><b>' + esc(x.nome) + '</b><small>' + esc(x.sub(s.usado)) + '</small><small>' + (t ? 'Abate ' + brl(t) : 'Nada a abater') + '</small></button>'; }).join('');
  $('obs').innerHTML = v.k.obs ? '<div class="warn">' + esc(v.k.obs) + '</div>' : '';
  $('cVenda').innerHTML = '<h3>Venda</h3>' + ln('Preço "a partir de"', brl(pb)) + (ox ? ln('Pintura e opcionais', '+ ' + brl(ox)) : '') + (pc != null ? ln('Ajuste desta configuração', (pc - pb - ox >= 0 ? '+ ' : '') + brl(pc - pb - ox)) + ln('= Preço promocional da configuração', brl(p)) : (ox ? ln('= Preço com opcionais', brl(p)) : '')) +
   (d.bv ? ln('Bônus varejo', brl(-d.bv)) : '') + (d.br ? ln('Bônus regional', brl(-d.br)) : '') +
   ln('Valor de nota', brl(p - d.bv - d.br), 'tot nota') +
   (d.ti ? ln('Trade-in (fora da nota)', brl(-d.ti)) : '') + (d.tc ? ln('Trade-in Conquista (fora da nota)', brl(-d.tc)) : '') +
   ln('Cliente paga', brl(p - d.total), 'tot');
  $('optSum').innerHTML = '<div><span>Tabela</span><b>' + brl(base(v) + oxT) + '</b></div>';
  $('cfgPrecoB').textContent = brl(p);
  $('cfgPrecoS').textContent = pc != null ? 'Preço definido pela gerência para esta configuração.' : '"A partir de" ' + brl(pb) + (ox ? ' + pintura e opcionais ' + brl(ox) : '') + '.';
  simAtual = {v:v, p:p, d:d, items:items, usado:s.usado, cq:s.usado === 2 ? s.cqCar : null, net:c.key === 'net', fin:(c.key.charAt(0) === 'f' ? c.pick(s.usado).o.fin : null)};
  if (s.canal !== 'varejo') renderVD();
 }
 var gMod = 'TODOS';
 try { gMod = localStorage.getItem('azzCondMod') || 'TODOS'; } catch(e) {}
 function vdMin(v, canal){
  var tb = VD[v.id] && VD[v.id][canal]; if (!tb) return null;
  var r = {n:null, u:null}; tb.pol.forEach(function(q, i){ var n = q.nota - flexOf(v.id, canal, i); if (r.n == null || n < r.n) r.n = n; var w = n - (q.ti || 0); if (r.u == null || w < r.u) r.u = w; });
  return r;
 }
 function renderGeral(){
  if (gMod !== 'TODOS' && MODELS.indexOf(gMod) < 0) gMod = 'TODOS';
  $('gFil').innerHTML = ['TODOS'].concat(MODELS).map(function(m){ var on = m === gMod; return '<button type="button" class="opt' + (on ? ' on' : '') + '" data-gm="' + m + '" aria-pressed="' + on + '">' + (m === 'TODOS' ? 'Todos' : m) + '</button>'; }).join('');
  var h = '', cel = function(val, sub){ return '<td>' + (val == null ? '<span class="note">—</span>' : '<b>' + brl(val) + '</b>') + (sub ? '<small>' + esc(sub).replace(/R\$ /g, 'R$$\u00a0').replace(/[\d,]+% \| \d+x \| \d+%/g, '<span style="white-space:nowrap">$&</span>') + '</small>' : '') + '</td>'; };
  var det = function(e){ var a = []; if (e.bv) a.push('BV ' + brl(e.bv)); if (e.br) a.push('regional ' + brl(e.br)); if (e.ti) a.push('TI ' + brl(e.ti)); return a.join(' + ') || 'sem bônus'; };
  MODELS.filter(function(m){ return gMod === 'TODOS' || m === gMod; }).forEach(function(m){
   h += '<tr class="grp"><td colspan="8">' + m + '</td></tr>';
   V.filter(function(v){ return v.m === m; }).forEach(function(v){
    var has = promos[v.id] != null, p = has ? promos[v.id] : base(v), list = conds(v);
    var vista = list[0], ev = ded(v, vista, 0), evu = ded(v, vista, 1);
    var bestFin = function(u){ var b = null; list.forEach(function(x){ if (x.key.charAt(0) !== 'f') return; var e = ded(v, x, u); if (!b || e.total > b.e.total) b = {x:x, e:e}; }); return b; };
    var f0 = bestFin(0), f1 = bestFin(1), rd = vdMin(v, 'rd'), tn = vdMin(v, 'tn'), go = v.rdOnly ? '' : ' data-go="' + v.id + '"';
    var cq = v.k.tic ? 'conquista + ' + brl(v.k.tic) : '';
    h += '<tr class="go"' + go + '><td><b>' + esc(v.vn) + '</b><small>' + esc(v.ano) + '</small></td>' +
     (v.rdOnly ? cel(null, VD[v.id] && VD[v.id].tn ? 'só Renault Direct ou Troca Nota' : 'só Renault Direct') + cel(null) + cel(null) + cel(null) + cel(null) :
     cel(p, has ? 'promocional · tabela ' + brl(base(v)) : 'tabela' + (v.eq ? ' com ' + v.eqn.toLowerCase() : '')) +
     cel(p - ev.total, det(ev)) + cel(p - evu.total, [det(evu), cq].filter(Boolean).join(' · ')) +
     (f0 ? cel(p - f0.e.total, f0.x.nome.replace('Financiado ', '') + ' · ' + det(f0.e)) : cel(null)) +
     (f1 ? cel(p - f1.e.total, f1.x.nome.replace('Financiado ', '') + ' · ' + det(f1.e)) : cel(null))) +
     cel(rd ? rd.n : null, rd && rd.u < rd.n ? 'com usado ' + brl(rd.u) : '') +
     cel(tn ? tn.n : null, tn && tn.u < tn.n ? 'com usado ' + brl(tn.u) : '') + '</tr>';
   });
  });
  $('geral').innerHTML = h;
 }
 function setAba(a){
  document.body.classList.toggle('ab-geral', a === 'geral'); document.body.classList.toggle('ab-neg', a === 'neg');
  [].forEach.call(document.querySelectorAll('[data-aba]'), function(b){ var on = b.dataset.aba === a; b.className = 'tab' + (on ? ' on' : ''); b.setAttribute('aria-pressed', on); });
  try { localStorage.setItem('azzCondAba', a); } catch(e) {}
 }
 function render(){ renderPick(); renderCanal(); renderPrice(); renderOpts(); renderCond(); renderGeral(); }
 function pick(id){ draftCfg = null; if (id !== s.id) { s.paint = null; s.opc = {}; s.flex = 0; s.vdUsado = false; s.pol = 0; } s.id = id; s.m = cur().m; loadFlex(); draft = null; try { localStorage.setItem('azzCondSel', JSON.stringify({id:id})); } catch(e) {} render(); }
 // IPVA e Tabela de preços: abrem as telas do AZZ NEX (janela de fora)
 function externo(q){
  var P = window.parent && window.parent !== window ? window.parent : null;
  try { if (P && P.AzzCondicoes) P.AzzCondicoes.fechar(); } catch(e) {}
  try { if (q === 'ipva' && P && P.AzzIpva) return P.AzzIpva.abrir(); if (q === 'tabela' && P && P.AzzTabelaPrecos) return P.AzzTabelaPrecos.abrir(); } catch(e) {}
  alert(q === 'ipva' ? 'Abra o 🧾 IPVA 2027 pela tela de Vendas.' : 'Abra a Tabela de preços pela tela de Vendas.');
 }
 document.addEventListener('click', function(e){
  var t = e.target.closest('[data-m],[data-vn],[data-id],[data-p],[data-go],[data-pt],[data-oc],[data-canal],[data-pol],[data-aba],[data-gm],[data-uu],[data-cq],[data-ext],#vdUsado'); if (!t) return;
  if (t.dataset.ext) externo(t.dataset.ext);
  else if (t.dataset.m) pick(vis().filter(function(v){ return v.m === t.dataset.m; })[0].id);
  else if (t.dataset.vn) pick(vis().filter(function(v){ return v.m === s.m && v.vn === t.dataset.vn; })[0].id);
  else if (t.dataset.id) pick(t.dataset.id);
  else if (t.dataset.go) { s.canal = 'varejo'; setAba('sim'); pick(t.dataset.go); window.scrollTo(0, 0); }
  else if (t.dataset.aba) setAba(t.dataset.aba);
  else if (t.dataset.gm) { gMod = t.dataset.gm; try { localStorage.setItem('azzCondMod', gMod); } catch(e) {} renderGeral(); }
  else if (t.dataset.canal) { s.canal = t.dataset.canal; s.vdUsado = false; s.pol = 0; loadFlex(); if (vis().some(function(v){ return v.id === s.id; })) render(); else pick(vis()[0].id); }
  else if (t.dataset.pol) { s.pol = parseInt(t.dataset.pol, 10); s.vdUsado = false; loadFlex(); renderVD(); renderGeral(); }
  else if (t.id === 'vdUsado') { s.vdUsado = !s.vdUsado; renderVD(); }
  else if (t.dataset.pt != null) { s.paint = t.dataset.pt && t.dataset.pt !== s.paint ? t.dataset.pt : null; renderOpts(); renderCond(); }
  else if (t.dataset.oc) { var oc = t.dataset.oc, liga = !s.opc[oc], it = cur().op.filter(function(i){ return i.c === oc; })[0]; s.opc[oc] = liga; if (liga) it.x.forEach(function(z){ s.opc[z] = false; }); renderOpts(); renderCond(); }
  else if (t.dataset.p) { s.pay = t.dataset.p; renderCond(); }
  else if (t.dataset.uu != null) { s.usado = parseInt(t.dataset.uu, 10); s.cqCar = null; renderCond(); }
  else if (t.dataset.cq != null) { s.cqCar = t.dataset.cq || null; s.usado = s.cqCar ? 2 : 1; renderCond(); }
 });

 // ---------- Negociação: parte do resultado do simulador; nada é salvo
 var N = null, nR = null;
 var nInt = function(t){ return num(String(t || '').split(',')[0]); };
 function nFmt(v){ return v ? Math.round(v).toLocaleString('pt-BR') : ''; }
 function encaminhar(){
  var a = simAtual, o = N || {aval:0, quit:0, out:0, nm:null, nv:0};
  N = {a:a, min:Math.round(a.p - a.d.bv - a.d.br), bonus:a.d.ti + a.d.tc, fins:a.net ? [{net:true, e:0}] : a.fin || [], fi:0, aval:o.aval, quit:o.quit, out:o.out, nm:o.nm, nv:o.nv, usa:null, troco:null};
  N.preco = N.nota = N.min;
  nCampos(); setAba('neg'); renderNeg(); window.scrollTo(0, 0);
 }
 function nCampos(){ [['nPreco','preco'],['nNota','nota'],['nAval','aval'],['nQuit','quit'],['nOut','out']].forEach(function(x){ $(x[0]).value = nFmt(N[x[1]]); }); }
 function nConta(n){
  var f = n.fins[n.fi] || null, com = n.a.usado > 0, r = {f:f, com:com, net:!!f && !!f.net};
  r.cred = com ? n.aval - n.quit + n.bonus : 0; r.bonus = com ? n.bonus : 0; r.ent = r.cred + n.out;
  r.def = !r.net || n.nm != null; r.dif = Math.max(0, n.preco - n.nota);
  if (r.net) { var e = n.nm === 'pct' ? Math.round(n.nota * n.nv / 100) : n.nm === 'ent' ? n.nv : n.nm === 'fin' ? n.nota - n.nv : 0; r.min = Math.max(0, Math.min(n.nota, e)); }
  else r.min = f ? Math.ceil(n.nota * f.e / 100) : n.preco;
  r.teto = f ? n.nota - r.min : 0;
  r.alvo = Math.max(0, r.min - r.cred); r.alvo2 = Math.max(0, n.preco - r.teto - r.cred);
  r.falta = r.def ? Math.max(0, r.min - r.ent) : 0;
  r.receber = r.def ? Math.max(0, n.preco - r.ent - r.teto) : 0;
  r.sobra = r.def && !r.receber ? Math.max(0, r.ent + r.teto - n.nota) : 0;
  r.tMin = r.ent > n.preco ? r.ent - n.nota : 0;
  r.usa = r.sobra > 0 && (r.tMin > 0 || (n.usa == null ? r.net || r.dif > 0 : n.usa));
  r.sug = r.net || !r.dif ? r.sobra : Math.min(r.sobra, Math.max(r.dif, r.tMin));
  r.troco = r.usa ? Math.min(r.sobra, Math.max(r.tMin, n.troco == null ? r.sug : n.troco)) : 0;
  r.alem = Math.max(0, r.troco - r.dif);
  r.fin = f ? Math.min(r.teto, Math.max(0, n.preco + r.alem - r.ent)) : 0;
  r.entNota = n.nota - r.fin;
  r.ok = r.def && !r.receber && n.nota >= n.min && n.preco >= n.nota;
  return r;
 }
 function nNome(){ var a = N.a; return a.v.m + ' ' + a.v.vn + ' ' + a.v.ano.split(' · ')[0]; }
 function nPint(){ var l = N.a.items.map(function(i){ return i.n; }); if (!N.a.items.some(function(i){ return i.paint; })) l.unshift('Cor sem adicional'); return l.join(' + '); }
 function nPag(r){ return r.net ? 'Financiado taxa NET (sem taxa subsidiada)' : r.f ? 'Financiado ' + finTxt(r.f) + ' de entrada' : 'À vista'; }
 function nBox(el, ok, t, d){ el.className = 'nst ' + (ok ? 'ok' : 'no'); el.innerHTML = '<b>' + esc(t) + '</b><span>' + esc(d) + '</span>'; }
 function renderNeg(){
  $('nVazio').hidden = !!N; $('nCorpo').hidden = !N; if (!N) return;
  var n = N, r = nR = nConta(n), f = r.f, baixa = n.nota < n.min, menor = n.preco < n.nota;
  $('nCarro').textContent = nNome();
  $('nCond').textContent = nPint() + ' · ' + nPag(r) + ' · ' + (n.a.usado === 2 ? 'com usado conquista' + (n.a.cq ? ' (' + n.a.cq + ')' : '') : r.com ? 'com usado na troca' : 'sem usado na troca');
  $('nNota').className = baixa ? 'err' : ''; $('nPreco').className = menor ? 'err' : ''; $('nNotaS').className = baixa ? 'err' : '';
  $('nNotaS').textContent = (baixa ? 'Abaixo do mínimo: ' : 'Mínimo: ') + brl(n.min);
  $('nDif').textContent = menor ? 'O valor negociado não pode ser menor que o valor de nota.' : r.dif ? 'Gera ' + brl(r.dif) + ' de troco (negociado menos nota).' : 'Negociado igual à nota: não gera troco.';
  $('nSemUsado').hidden = r.com; $('nComUsado').hidden = !r.com; $('nUsadoS').hidden = !r.com;
  $('nUsadoS').textContent = (r.bonus ? 'Com o bônus trade-in de ' + brl(r.bonus) + ', o' : 'O') + ' usado vale ' + brl(r.cred) + ' na negociação.';
  $('nEntSec').hidden = !r.net; if (r.net) nNetCampos(r);
  $('nStOut').textContent = r.net ? '4' : '3'; $('nStSob').textContent = r.net ? '5' : '4';
  var tx = r.net ? '' : n.fins.map(function(x, i){ var on = i === n.fi; return '<button type="button" class="opt' + (on ? ' on' : '') + '" data-nfi="' + i + '" aria-pressed="' + on + '">' + (x.t ? x.t.toLocaleString('pt-BR') : '0') + '% em ' + x.n + 'x<small>Entrada mínima de ' + x.e + '%</small></button>'; }).join('');
  if (N.txh !== tx) { $('nTaxas').innerHTML = tx; N.txh = tx; } $('nTaxas').hidden = !tx;
  var nomeMin = r.net ? 'a entrada definida' : 'a entrada mínima', base0 = !f ? '' : (r.net ? 'Entrada' : f.e + '% da nota') + ' = ' + brl(r.min) + (r.cred > 0 ? '. O usado já cobre ' + brl(Math.min(r.cred, r.min)) : '') + '.';
  if (!r.def) nBox($('nFalta'), false, 'Defina a entrada na etapa 3', 'Depois disso mostro quanto falta.');
  else if (!f) nBox($('nFalta'), !r.falta, r.falta ? 'Faltam ' + brl(r.falta) : 'Valor completo', r.falta ? 'para fechar os ' + brl(n.preco) + ' negociados.' : 'O cliente já cobre os ' + brl(n.preco) + ' negociados.');
  else nBox($('nFalta'), !r.falta, (r.net ? 'Entrada definida: ' : 'Entrada mínima: ') + (r.falta ? 'faltam ' + brl(r.falta) : 'completa'), base0);
  $('nFecha').hidden = !f || !r.def;
  if (f && r.def) nBox($('nFecha'), !r.receber, 'Valor negociado: ' + (r.receber ? 'faltam ' + brl(r.receber) : 'completo'), (r.receber ? 'Para fechar os ' + brl(n.preco) + ', financiando o máximo de ' + brl(r.teto) : 'Os ' + brl(n.preco) + ' estão cobertos') + '.');
  $('nCompleta2').hidden = !f || !r.receber || r.alvo2 === r.alvo && r.falta > 0;
  $('nCompleta').hidden = !r.falta; $('nCompleta').textContent = f ? 'Preencher só a entrada' : 'Preencher o que falta';
  $('nSobraSec').hidden = !r.sobra; $('nSobraL').textContent = f ? 'Passou da entrada ' + (r.net ? 'definida' : 'mínima') + ' em' : 'Passou do valor de nota em'; $('nSobra').textContent = brl(r.sobra);
  $('nChk').checked = r.usa; $('nChk').disabled = r.tMin > 0;
  $('nChkS').textContent = r.tMin ? 'O cliente está pagando mais que o valor negociado, então parte precisa virar troco.' : '';
  $('nTrocoBox').hidden = !r.usa; if (document.activeElement !== $('nTroco')) $('nTroco').value = nFmt(r.troco);
  $('nTrocoS').textContent = r.tMin ? 'De ' + brl(r.tMin) + ' até ' + brl(r.sobra) : 'Até ' + brl(r.sobra);
  var resto = r.sobra - r.troco, mgr = Math.min(resto, Math.max(0, r.dif - r.troco));
  r.mgr = mgr; $('nResto').hidden = !resto; $('nNotaOk').textContent = '';
  $('nSobeNota').hidden = !mgr; $('nSobeNota').textContent = 'Somar ' + brl(mgr) + ' no valor de nota';
  $('nResto').innerHTML = resto ? '<span class="lbl">' + (r.usa ? 'Os ' + brl(resto) + ' que não viram troco' : 'Sem usar como troco') + '</span>' + (mgr ? ln('Aumentar valor de nota', brl(mgr)) : '') + (resto - mgr ? ln('Diminuem o financiamento', brl(resto - mgr)) : '') : '';
  var st = $('nStatus');
  if (baixa) nBox(st, false, 'Valor de nota abaixo do mínimo', 'O mínimo desta condição é ' + brl(n.min) + '.');
  else if (menor) nBox(st, false, 'Valor negociado menor que a nota', 'Suba para ' + brl(n.nota) + ' ou mais.');
  else if (!r.def) nBox(st, false, 'Falta definir a entrada', 'Preencha um dos campos da etapa 3.');
  else if (r.falta) nBox(st, false, 'Faltam ' + brl(r.falta), f ? 'para ' + nomeMin + '.' : 'para fechar o valor negociado.');
  else if (r.receber) nBox(st, false, 'Faltam ' + brl(r.receber) + ' do valor negociado', 'A entrada está completa, mas a taxa só financia até ' + brl(r.teto) + '. Aumente os outros pagamentos ou baixe o valor negociado.');
  else if (f && r.fin <= 0) nBox(st, false, 'Não sobra nada para financiar', 'O cliente já paga o carro todo. Volte e escolha "À vista".');
  else nBox(st, true, f ? 'Financiar ' + brl(r.fin) : 'Negociação fechada', (r.troco ? 'Com ' + brl(r.troco) + ' de troco para serviços adicionais.' : 'Sem troco.') + (r.net ? ' Confirme a taxa com o banco.' : ''));
  var h = ln('Valor de nota', brl(n.nota));
  if (r.com) h += ln('Avaliação do usado', brl(-n.aval)) + (n.quit ? ln('Quitação do usado', '+ ' + brl(n.quit)) : '') + (r.bonus ? ln('Bônus trade-in', brl(-r.bonus)) : '');
  h += ln('Outros pagamentos', brl(-n.out));
  var tl = r.sobra ? r.troco : r.dif;
  if (tl) h += ln('Troco para serviços adicionais', '+ ' + brl(tl));
  if (mgr) h += ln('Diferença a somar na nota', '+ ' + brl(mgr));
  if (r.def) h += (f && r.receber ? ln('Ainda falta receber', brl(-r.receber)) : '') + (f ? ln('Valor a financiar', brl(r.fin), 'tot') : ln('Falta receber', brl(r.receber), 'tot'));
  h += '<div style="margin-top:14px">' + ln('Valor negociado', brl(n.preco)) + (f && r.def && !r.receber ? ln('Entrada sobre a nota', brl(r.entNota) + ' (' + pct(r.entNota / n.nota * 100) + ')') : '') + '</div>';
  $('nLinhas').innerHTML = h;
  $('nObs').hidden = !n.a.v.k.obs; $('nObs').textContent = n.a.v.k.obs || '';
  $('nCopS').textContent = ''; $('nTxt').hidden = true;
 }
 function nNetCampos(r){
  var z = function(v){ return Math.round(v).toLocaleString('pt-BR'); };
  [['nPct', (r.min / N.nota * 100).toLocaleString('pt-BR', {maximumFractionDigits:2})], ['nEnt', z(r.min)], ['nFin', z(r.teto)]].forEach(function(x){ if (document.activeElement !== $(x[0])) $(x[0]).value = r.def ? x[1] : ''; });
 }
 function nResumo(){
  var n = N, r = nR, f = r.f, l = ['NEGOCIAÇÃO RENAULT', nNome(), nPint(), nPag(r), '', 'Valor negociado: ' + brl(n.preco), 'Valor de nota: ' + brl(n.nota), ''];
  if (r.com) { l.push('Avaliação do usado: ' + brl(n.aval)); if (n.quit) l.push('Quitação do usado: ' + brl(n.quit)); if (r.bonus) l.push('Bônus trade-in: ' + brl(r.bonus)); }
  l.push('Outros pagamentos: ' + brl(n.out));
  if (r.ok && f) l.push('Valor a financiar: ' + brl(r.fin), 'Entrada sobre a nota: ' + brl(r.entNota) + ' (' + pct(r.entNota / n.nota * 100) + ')');
  if (r.troco) l.push('Troco para serviços adicionais: ' + brl(r.troco));
  if (!r.ok) l.push('', 'ATENÇÃO: ' + (!r.def ? 'falta definir a entrada' : r.falta ? 'faltam ' + brl(r.falta) + (f ? ' para a entrada' : ' para fechar o valor') : r.receber ? 'faltam ' + brl(r.receber) + ' do valor negociado' : 'revise o valor do carro'));
  return l.join('\n').replace(/\u2212 /g, '-');
 }
 function nCopiar(){
  var tx = $('nTxt'); tx.value = nResumo(); tx.hidden = false;
  var man = function(){ tx.focus(); tx.select(); var ok = false; try { ok = document.execCommand('copy'); } catch(e) {} $('nCopS').textContent = ok ? 'Resumo copiado. É só colar no WhatsApp.' : 'Selecione o texto abaixo e copie.'; };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(tx.value).then(function(){ $('nCopS').textContent = 'Resumo copiado. É só colar no WhatsApp.'; }, man); else man();
 }
 document.addEventListener('click', function(e){
  var t = e.target.closest('[data-nact],[data-nfi],#bNeg'); if (!t) return;
  if (t.id === 'bNeg') { encaminhar(); return; }
  if (t.dataset.nfi != null) { N.fi = parseInt(t.dataset.nfi, 10); N.troco = null; renderNeg(); return; }
  var k = t.dataset.nact;
  if (k === 'voltar') { setAba('sim'); window.scrollTo(0, 0); }
  else if (k === 'limpar') { N.preco = N.nota = N.min; N.aval = N.quit = N.out = N.nv = 0; N.nm = N.usa = N.troco = null; nCampos(); renderNeg(); }
  else if (k === 'comUsado') { var a = N.a, fi = N.fi; s.usado = 1; s.cqCar = null; if (simAtual.v === a.v && s.canal === 'varejo') { renderCond(); encaminhar(); N.fi = Math.min(fi, Math.max(0, N.fins.length - 1)); renderNeg(); $('nAval').focus(); } else setAba('sim'); }
  else if (k === 'sobeNota') { N.usa = nR.usa; N.troco = nR.usa ? nR.troco : null; N.nota += nR.mgr; nCampos(); renderNeg(); $('nNotaOk').textContent = 'Valor de nota atualizado para ' + brl(N.nota) + '.'; }
  else if (k === 'fechar') { N.out = nR.alvo2; N.troco = null; nCampos(); renderNeg(); }
  else if (k === 'completar') { N.out = nR.alvo; N.troco = null; nCampos(); renderNeg(); }
  else if (k === 'copiar') nCopiar();
 });
 [['nPreco','preco'],['nNota','nota'],['nAval','aval'],['nQuit','quit'],['nOut','out'],['nTroco','troco']].forEach(function(x){
  var el = $(x[0]);
  el.addEventListener('input', function(){ N[x[1]] = nInt(el.value); if (x[1] !== 'troco') N.troco = null; if (x[1] === 'preco' || x[1] === 'nota') N.usa = null; renderNeg(); });
  el.addEventListener('focus', function(){ el.select(); });
  el.addEventListener('keydown', function(e){ if (e.key === 'Enter') el.blur(); });
  el.addEventListener('blur', function(){ if (!N) return; if (x[1] === 'nota') { N.nota = Math.max(N.nota, N.min); N.preco = Math.max(N.preco, N.nota); } if (x[1] === 'preco') N.preco = Math.max(N.preco, N.nota); if (x[1] === 'troco' && N.troco != null) N.troco = nR.troco; nCampos(); renderNeg(); });
 });
 $('nChk').addEventListener('change', function(){ N.usa = this.checked; N.troco = null; renderNeg(); });
 [['nPct','pct'],['nEnt','ent'],['nFin','fin']].forEach(function(x){
  var el = $(x[0]);
  el.addEventListener('input', function(){ var v = x[1] === 'pct' ? parseFloat(el.value.replace(/[^\d,.]/g, '').replace(',', '.')) : nInt(el.value), tem = /\d/.test(el.value); N.nm = tem ? x[1] : null; N.nv = !tem ? 0 : x[1] === 'pct' ? Math.min(100, v || 0) : v; N.troco = null; renderNeg(); });
  el.addEventListener('focus', function(){ el.select(); });
  el.addEventListener('keydown', function(e){ if (e.key === 'Enter') el.blur(); });
  el.addEventListener('blur', function(){ if (N) renderNeg(); });
 });
 renderNeg();
 var abaIni = 'geral'; try { abaIni = localStorage.getItem('azzCondAba') || 'geral'; } catch(e) {}
 if (abaIni === 'neg') abaIni = 'geral';
 setAba(abaIni);
 render();
})();
