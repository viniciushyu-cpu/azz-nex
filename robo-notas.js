/* ROBÔ DE NOTAS — roda inteiro dentro da aba do Dealernet (16/12, gerente: "não faz sentido demorar esse tempo todo").
   Antes o robô clicava tela por tela (40–50 min). Agora o robô só injeta este arquivo e chama:
       await AzzRoboNotas.rodar()        → devolve um resumo (objeto) em poucos minutos.
   Regras (as mesmas de sempre):
   - Dealernet SÓ LEITURA: abre a tela de NFe escondida, filtra, lê a lista e o PDF (DANFE). Nunca clica em nada que altere.
   - Nota de venda: liga à venda só com correspondência ÚNICA (chassi da nota = chassi da planilha ou do pedido, e cliente confere).
   - Nota de transferência do seminovo: só se a PLACA bater (ignora espaço/hífen e O↔0, I↔1). Placa errada NÃO é aceita (gerente 16/12).
   - Os PDFs vão para a nuvem pela janela vendas.html (login do gerente) — robo-ponte.js. Nenhuma chave aqui. */
(function(){
  const AZZ='https://viniciushyu-cpu.github.io';
  const esperar=ms=>new Promise(r=>setTimeout(r,ms));
  const k=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/O/g,'0').replace(/I/g,'1');
  const nome=s=>String(s||'').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Z ]/g,' ').replace(/\s+/g,' ').trim();
  const dataBR=d=>String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear();
  const LIMITE=new Date(2026,10,1);   // nunca antes de 01/11/2026
  // 16/12 (gerente): procurar só as notas dos últimos 2 dias — o robô roda todo dia, não precisa reler o mês inteiro.
  // Se cair no fim de semana, volta até a sexta (segunda-feira pega a nota de sexta à noite).
  function inicio2dias(hoje){const d=new Date(hoje.getFullYear(),hoje.getMonth(),hoje.getDate()-2);while(d.getDay()===0||d.getDay()===6)d.setDate(d.getDate()-1);return d;}

  /* ---------- ponte com o AZZ NEX (janela vendas.html do gerente) ---------- */
  let ponte=null,seq=0;const espera={};
  window.addEventListener('message',e=>{
    if(e.origin!==AZZ||!e.data)return;
    if(e.data.tipo==='azzRoboPronto')ponte.pronta=true;
    if(e.data.tipo==='azzRoboResp'&&espera[e.data.id]){espera[e.data.id](e.data);delete espera[e.data.id];}
  });
  async function abrirPonte(){
    const w=window.open(AZZ+'/azz-nex/vendas.html?robo=1&t='+Date.now(),'azzRoboPonte');
    if(!w)throw new Error('POPUP BLOQUEADO: o Chrome não deixou abrir o AZZ NEX');
    ponte={w,pronta:false};
    for(let i=0;i<40&&!ponte.pronta;i++)await esperar(500);
    if(!ponte.pronta)throw new Error('O AZZ NEX (vendas.html) não respondeu — verifique se está logado como gerente');
  }
  function pedir(acao,dados,tempo=60000){
    return new Promise((ok,erro)=>{const id=++seq;espera[id]=r=>r.ok?ok(r.dados):erro(new Error(r.erro));
      ponte.w.postMessage({tipo:'azzRobo',id,acao,dados},AZZ);setTimeout(()=>{if(espera[id]){delete espera[id];erro(new Error('sem resposta: '+acao));}},tempo);});
  }

  /* ---------- tela de NFe escondida (lista de notas) ---------- */
  let fr=null;
  async function telaNFe(){
    if(fr&&fr.isConnected)return fr.contentDocument;
    fr=document.createElement('iframe');fr.id='azzRoboNFe';fr.style.cssText='position:fixed;left:-3000px;top:0;width:1400px;height:900px;visibility:hidden';
    fr.src='/wwnotafiscaleletronica.aspx';document.body.appendChild(fr);
    await new Promise(r=>fr.onload=r);await esperar(800);
    const d=fr.contentDocument;if(!d.getElementById('GridContainerTbl'))throw new Error('Tela de NFe não abriu (o Dealernet pode ter pedido login)');
    return d;
  }
  const linhasGrade=d=>[...d.querySelectorAll('#GridContainerTbl tr')].map(tr=>[...tr.cells].map(c=>c.innerText.trim())).filter(r=>r.length>15&&/^\d+$/.test(r[9]||''));
  async function listarNotas(ini,fim,natureza){
    const d=await telaNFe();
    const set=(n,v)=>{const e=d.querySelector('[name='+n+']');e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));};
    set('vNOTAFISCALELETRONICA_DATAEMISSAOINI',dataBR(ini));set('vNOTAFISCALELETRONICA_DATAEMISSAOFIM',dataBR(fim));set('vNOTAFISCALELETRONICA_NATUREZAOPERACAODES',natureza);
    const assinatura=()=>d.getElementById('GridContainerTbl').innerText;
    let antes=assinatura();d.getElementById('IMGATUALIZAR').click();
    for(let i=0;i<30&&assinatura()===antes;i++)await esperar(400);await esperar(600);
    const vistas={},out=[];
    for(let pag=0;pag<30;pag++){
      let novas=0;
      for(const r of linhasGrade(d)){if(vistas[r[9]])continue;vistas[r[9]]=1;novas++;
        out.push({id:r[9],numero:r[10],emissao:r[14],natureza:r[15],total:r[16],destinatario:r[17],status:r[20]});}
      const prox=d.getElementById('PROXIMA');
      if(!novas||!prox||prox.offsetParent===null||prox.disabled)break;
      antes=assinatura();prox.click();for(let i=0;i<25&&assinatura()===antes;i++)await esperar(400);await esperar(500);
      if(assinatura()===antes)break;
    }
    return out.filter(n=>/emitida/i.test(n.status));
  }

  /* ---------- PDF da DANFE (método M1: lê cada stream pelo /Length exato) ---------- */
  async function pdfBlob(id){const r=await fetch('/aprc_nfeemitirdanfe.aspx?'+id+',false',{credentials:'include'});return new Blob([await r.arrayBuffer()],{type:'application/pdf'});}
  async function pdfTexto(blob){
    const buf=new Uint8Array(await blob.arrayBuffer());const s=new TextDecoder('latin1').decode(buf);
    async function inf(b){const ds=new DecompressionStream('deflate');const w=ds.writable.getWriter();w.write(b).catch(()=>{});w.close().catch(()=>{});const rd=ds.readable.getReader();const ch=[];try{for(;;){const {value,done}=await rd.read();if(done)break;ch.push(value);}}catch(e){}let n=0;ch.forEach(c=>n+=c.length);const o=new Uint8Array(n);let p=0;ch.forEach(c=>{o.set(c,p);p+=c.length});return new TextDecoder('latin1').decode(o);}
    let out='';const re=/<<([^]*?)>>\s*stream\r?\n/g;let m;
    while((m=re.exec(s))){const d=m[1];if(!/FlateDecode/.test(d))continue;const L=+(d.match(/\/Length (\d+)/)||[])[1];if(!L)continue;const st=m.index+m[0].length;const t=await inf(buf.slice(st,st+L));
      const parts=t.match(/\((?:\\.|[^\\)])*\)\s*Tj|\[(?:[^\]])*\]\s*TJ/g)||[];out+=parts.map(x=>x.endsWith('TJ')?(x.match(/\((?:\\.|[^\\)])*\)/g)||[]).map(y=>y.slice(1,-1)).join(''):x.replace(/\)\s*Tj$/,'').slice(1)).join(' ')+' ';}
    return out;
  }
  const brData=s=>{const m=String(s).match(/(\d\d)\/(\d\d)\/(\d{4})\s*(\d\d):(\d\d)/);return m?`${m[3]}-${m[2]}-${m[1]}T${m[4]}:${m[5]}:00-03:00`:null;};
  const brValor=s=>Number(String(s).replace(/\./g,'').replace(',','.'))||null;
  function baixar(blob,arquivo){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=arquivo;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);}

  /* ---------- a rodada ---------- */
  async function rodar(opcoes={}){
    const t0=Date.now(),R={ok:true,vus_anexadas:[],vus_sem_nota:[],vendas_ligadas:[],vendas_sem_nota:[],nuvem:[],pasta_baixados:[],avisos:[],remessas_lidas:[]};
    try{
      await abrirPonte();
      const P=await pedir('pendencias');
      R.pendencias={vus:P.vus.length,sem_nota:P.sem_nota.length,sem_nuvem:P.sem_nuvem.length,sem_pasta:P.sem_pasta.length};
      const hoje=new Date();
      /* 1) Nota de transferência do seminovo (REMESSA P/CONSERTO) */
      if(P.vus.length){
        const ini=new Date(Math.max(LIMITE,inicio2dias(hoje)));
        const notas=await listarNotas(ini,hoje,'REMESSA P/CONSERTO');
        const textos={};
        for(const n of notas){try{const b=await pdfBlob(n.id);const t=await pdfTexto(b);if(!t.trim())R.avisos.push('PDF não lido: NF '+n.numero);textos[n.id]={b,t};
          const m=t.match(/PRODUTO\s*-\s*VEICULO\s*-\s*([^]{0,30})/);R.remessas_lidas.push(n.numero+' · '+n.emissao.slice(0,10)+' · '+(m?m[1].trim():'?'));}catch(e){R.avisos.push('NF '+n.numero+': '+e.message);}}
        for(const u of P.vus){
          const achadas=notas.filter(n=>textos[n.id]&&k(textos[n.id].t).includes(k(u.placa)));
          if(!achadas.length){R.vus_sem_nota.push(u.placa+' ('+(u.modelo||'')+', recebido '+String(u.recebido_em||'').slice(0,10)+')');continue;}
          const n=achadas[0];   // a lista vem da mais recente para a mais antiga
          if(achadas.length>1)R.avisos.push(u.placa+': '+achadas.length+' notas ('+achadas.map(x=>x.numero).join(', ')+') — usei a '+n.numero);
          if(opcoes.simular){R.vus_anexadas.push(u.placa+' → NF '+n.numero+' (simulado)');continue;}
          const r=await pedir('pdfVU',{placa:u.placa,numero:n.numero,blob:textos[n.id].b},90000);
          const ok=(r||[]).some(x=>/ok/.test(x)&&!/erro/.test(x));
          if(ok){R.vus_anexadas.push(u.placa+' → NF '+n.numero);baixar(textos[n.id].b,'VU-'+u.placa+'-NF'+n.numero+'.pdf');R.pasta_baixados.push({tipo:'vu',placa:u.placa,numero:n.numero,arquivo:'VU-'+u.placa+'-NF'+n.numero+'.pdf',mes:hoje.toISOString().slice(0,7)});}
          else R.avisos.push(u.placa+' NF '+n.numero+': '+(r||[]).join(' | '));
        }
      }
      /* 2) Notas de venda: ligar (sem_nota), nuvem (sem_nuvem) e pasta do PC (sem_pasta) */
      if(P.sem_nota.length||P.sem_nuvem.length||P.sem_pasta.length){
        // 2 dias; se alguma nota já ligada ainda falta na nuvem/pasta, alarga só até a data dela
        let ini=inicio2dias(hoje);
        [...P.sem_nuvem,...P.sem_pasta].forEach(v=>{if(v.nf_emissao){const e=new Date(v.nf_emissao);const d=new Date(e.getFullYear(),e.getMonth(),e.getDate());if(d<ini)ini=d;}});
        ini=new Date(Math.max(LIMITE,ini));
        const notas=await listarNotas(ini,hoje,'VENDA DE VEICULOS NOVOS');
        const porNumero={};notas.forEach(n=>porNumero[n.numero]=n);
        const cache={};const pegar=async n=>cache[n.id]||(cache[n.id]=(async()=>{const b=await pdfBlob(n.id);return {b,t:await pdfTexto(b)};})());
        // 2a) ligar: só correspondência única chassi + cliente
        const candidatas=[];
        for(const v of P.sem_nota){
          const ch=[v.chassi,v.dn_chassi].filter(Boolean).map(c=>k(c).slice(-7));
          const primeiro=nome(v.cliente).split(' ')[0];
          const possiveis=notas.filter(n=>primeiro&&nome(n.destinatario).split(' ')[0]===primeiro);
          const ok=[];
          for(const n of possiveis){const {t}=await pegar(n);const m=t.match(/CHASSI\W{0,3}([A-Z0-9]{17})/i);const chn=m?k(m[1]).slice(-7):'';
            if(chn&&ch.includes(chn)&&nome(n.destinatario).includes(nome(v.cliente).split(' ').slice(0,2).join(' ')))ok.push(n);}
          if(ok.length===1)candidatas.push({v,n:ok[0]});
          else if(ok.length>1||v.situacao==='FAT'||v.dn_status==='Faturado')R.vendas_sem_nota.push((v.pedido||'')+' '+(v.cliente||'')+(ok.length>1?' (mais de uma nota possível — o gerente confere)':' (faturada, nota não achada)'));   // VNF sem nota ainda é normal
        }
        const usadas={};candidatas.forEach(c=>usadas[c.n.numero]=(usadas[c.n.numero]||0)+1);
        for(const {v,n} of candidatas){
          if(usadas[n.numero]>1){R.vendas_sem_nota.push(v.cliente+' (nota '+n.numero+' serve para mais de uma venda)');continue;}
          if(opcoes.simular){R.vendas_ligadas.push(v.cliente+' → NF '+n.numero+' (simulado)');continue;}
          const r=await pedir('ligar',{venda:v.id,numero:n.numero,emissao:brData(n.emissao),valor:brValor(n.total),destinatario:n.destinatario,natureza:n.natureza});
          if(r&&r.ok){R.vendas_ligadas.push(v.cliente+' → NF '+n.numero);P.sem_nuvem.push({id:v.id,nf_numero:n.numero,cliente:v.cliente});P.sem_pasta.push({id:v.id,nf_numero:n.numero,cliente:v.cliente,competencia:v.competencia});}
          else R.avisos.push(v.cliente+': '+(r&&r.motivo||'não ligou'));
        }
        // 2b) nuvem
        for(const v of P.sem_nuvem){const n=porNumero[v.nf_numero];if(!n){R.avisos.push('NF '+v.nf_numero+' não está na lista de NFe do período');continue;}
          if(opcoes.simular){R.nuvem.push('NF '+n.numero+' (simulado)');continue;}
          const {b}=await pegar(n);const r=await pedir('pdfVenda',{numero:n.numero,blob:b},90000);
          if((r||[]).some(x=>/ok/.test(x)))R.nuvem.push('NF '+n.numero);else R.avisos.push('Nuvem NF '+n.numero+': '+(r||[]).join(' | '));}
        // 2c) pasta do PC: baixa para Downloads; o robô move para AZZ NEX\Notas\<AAAA-MM>\ e grava nf_caminho
        for(const v of P.sem_pasta){const n=porNumero[v.nf_numero];if(!n){R.avisos.push('Pasta: NF '+v.nf_numero+' fora do período');continue;}
          const arq='NF '+n.numero+' - '+nome(v.cliente)+'.pdf';
          if(!opcoes.simular){const {b}=await pegar(n);baixar(b,arq);await esperar(1500);}
          R.pasta_baixados.push({tipo:'venda',venda:v.id,numero:n.numero,arquivo:arq,mes:v.competencia});}
      }
    }catch(e){R.ok=false;R.erro=e.message;}
    finally{try{fr&&fr.remove();}catch(x){} try{ponte&&ponte.w&&ponte.w.close();}catch(x){}}
    R.segundos=Math.round((Date.now()-t0)/1000);
    window.__azzRoboResultado=R;return R;
  }
  /* ---------- OS de acessórios dos carros agendados (16/12) — só leitura no Dealernet ---------- */
  const KW=['TAPETE','INSULFILM','INSULFIME','PELICULA','MULTIMIDIA','CENTRAL MULTIMIDIA','CALHA','PROTETOR DE CARTER','P.CARTER','CARTER','ENGATE','SENSOR','CAMERA','ALARME','FRISO','SOLEIRA','BAGAGEIRO','RACK','CAPOTA','ANTIVANDALISMO','VITRIFICACAO','ACESSORIO'];
  async function frameAbrir(url){const f=document.createElement('iframe');f.style.cssText='position:fixed;left:-3000px;top:0;width:1400px;height:900px;visibility:hidden';f.src=url;document.body.appendChild(f);await new Promise(r=>f.onload=r);await esperar(700);return f;}
  async function clicarEsperar(d,id,ms=12000){const sig=()=>d.body?d.body.innerText.length:0;const a=sig();d.getElementById(id).click();for(let i=0;i*400<ms&&sig()===a;i++)await esperar(400);await esperar(700);}
  async function osDoCarro(chassi,cliente){
    const ch=k(chassi).slice(-7),primeiro=nome(cliente).split(' ')[0];
    const fv=await frameAbrir('/sel_veiculo.aspx');let cod=null;
    try{const d=fv.contentDocument;const c=d.querySelector('[name=vVEICULO_CHASSI]');c.value=ch;c.dispatchEvent(new Event('change',{bubbles:true}));await clicarEsperar(d,'IMGCONSULTAR');
      const linhas=[...d.querySelectorAll('tr')].filter(tr=>tr.cells.length>=8).map(tr=>[...tr.cells].map(x=>x.innerText.trim())).filter(r=>k(r[4]).endsWith(ch)||k(r[5])===ch);
      const minhas=linhas.filter(r=>nome(r[7]).split(' ')[0]===primeiro);cod=(minhas.length===1?minhas[0]:null)?.[1]||null;
      if(!cod)return {erro:linhas.length?'veículo com esse chassi não é do cliente':'veículo não encontrado'};}finally{fv.remove();}
    const fo=await frameAbrir('/wp_oficinaconsulta.aspx');
    try{const d=fo.contentDocument;const v=d.querySelector('[name=vVEICULO_CODIGO]');v.value=cod;v.dispatchEvent(new Event('change',{bubbles:true}));await clicarEsperar(d,'IMAGE1');
      const os=[...d.querySelectorAll('tr')].filter(tr=>tr.cells.length>20).map(tr=>[...tr.cells].map(x=>x.innerText.trim())).filter(r=>/^\d+$/.test(r[6]||'')&&/^\d+$/.test(r[7]||''))
        .map(r=>({os:r[6],numero:r[7],tipo:r[8],status:r[11]})).filter(o=>!/cancel/i.test(o.status));
      return {cod,os};}finally{fo.remove();}
  }
  async function osPdf(osId){
    const antes=new Set([...document.querySelectorAll('iframe')]);
    const fi=await frameAbrir('/wp_osimpressao.aspx?UPD,'+osId);
    try{fi.contentDocument.getElementById('IMGCONFIRMA').click();
      for(let i=0;i<50;i++){await esperar(400);
        const novo=[...document.querySelectorAll('iframe')].find(x=>!antes.has(x)&&x!==fi&&(()=>{try{return /PublicTempStorage/i.test(x.contentWindow.location.href)}catch(e){return false}})());
        if(novo){const u=novo.contentWindow.location.href;novo.remove();const b=await (await fetch(u,{credentials:'include'})).blob();return new Blob([b],{type:'application/pdf'});}}
      throw new Error('PDF da OS não apareceu');}finally{fi.remove();}
  }
  async function rodarOS(opcoes={}){
    const t0=Date.now(),R={ok:true,os_anexadas:[],os_sem:[],avisos:[]};
    try{
      if(!ponte||!ponte.w||ponte.w.closed)await abrirPonte();
      const lista=await pedir('osPendencias');R.pendentes=lista.length;
      for(const e of lista){
        try{
          const r=await osDoCarro(e.chassi,e.cliente);
          if(r.erro){R.os_sem.push(e.cliente+' ('+e.dia+'): '+r.erro);continue;}
          let achou=0;
          for(const o of r.os){
            const b=await osPdf(o.os);const t=await pdfTexto(b);const T=nome(t).replace(/ /g,' ');
            const itens=KW.filter(w=>T.includes(w.replace('.',' ').replace(/\s+/g,' ')));
            const ehAcc=/^(AS|AC)$/i.test(o.tipo)||itens.length>0;
            if(!ehAcc)continue;achou++;
            const lista=[...new Set(itens.filter(x=>x!=='ACESSORIO'))];
            if(opcoes.simular){R.os_anexadas.push(e.cliente+' → OS '+o.numero+' '+o.tipo+' ('+lista.join(', ')+') (simulado)');continue;}
            const resp=await pedir('pdfOS',{numero:o.numero,chassi:k(e.chassi).slice(-7),blob:b,itens:lista.length?[lista.join(' + ')]:[]},90000);
            if((resp||[]).some(x=>/: ok/.test(x)))R.os_anexadas.push(e.cliente+' → OS '+o.numero+' '+o.tipo+' ('+lista.join(', ')+')');else R.avisos.push(e.cliente+' OS '+o.numero+': '+(resp||[]).join(' | '));
          }
          if(!achou)R.os_sem.push(e.cliente+' ('+e.dia+'): OS de acessórios ainda não aberta');
        }catch(err){R.avisos.push(e.cliente+': '+err.message);}
      }
    }catch(err){R.ok=false;R.erro=err.message;}
    finally{try{ponte&&ponte.w&&ponte.w.close();}catch(x){}}
    R.segundos=Math.round((Date.now()-t0)/1000);window.__azzRoboOS=R;return R;
  }
  /* ---------- 23/12 gerente: modelo/ano/cor do carro da troca pela placa — Veículo › Atendimento › Avaliação Usado (só leitura) ---------- */
  async function rodarVU(opcoes={}){
    const t0=Date.now(),R={ok:true,gravados:0,achados:[],sem:[]};let fa=null;
    try{
      if(!ponte||!ponte.w||ponte.w.closed)await abrirPonte();
      const lista=await pedir('vuPendentes');R.pendentes=lista.length;if(!lista.length)return R;
      fa=await frameAbrir('/wp_avaliacaousadoconsulta.aspx');const d=fa.contentDocument,dados=[];
      for(const u of lista){const raw=String(u.placa||'').toUpperCase().replace(/[^A-Z0-9]/g,''),pl=k(raw);
        const p=d.querySelector('[name=vAVALIACAOUSADO_PLACA]');p.value=raw;p.dispatchEvent(new Event('change',{bubbles:true}));
        const g=()=>[...d.querySelectorAll('tr')].filter(t=>t.cells.length>=20).map(t=>t.innerText).join('#');const a=g();d.getElementById('IMGATUALIZAR').click();
        for(let i=0;i<40&&g()===a;i++)await esperar(400);await esperar(800);
        const rows=[...d.querySelectorAll('tr')].filter(t=>t.cells.length>=20).map(t=>[...t.cells].map(c=>c.innerText.trim().replace(/\s+/g,' '))).filter(r=>/^\d+$/.test(r[5])&&k(r[13])===pl);
        rows.sort((x,y)=>{const q=s=>s.split('/').reverse().join('');return q(y[19]).localeCompare(q(x[19]));});
        if(!rows.length){R.sem.push(raw+' (sem avaliação no Dealernet)');dados.push({placa:raw});continue;}
        const r=rows[0];dados.push({placa:raw,ano:r[15],modelo:r[16],cor:r[18]});R.achados.push(raw+': '+r[16]+' '+r[15]+' '+r[18]);}
      if(!opcoes.simular){const resp=await pedir('vuGravar',{dados});R.gravados=resp&&resp.gravados||0;}
    }catch(err){R.ok=false;R.erro=err.message;}
    finally{try{fa&&fa.remove();}catch(x){} try{ponte&&ponte.w&&ponte.w.close();}catch(x){}}
    R.segundos=Math.round((Date.now()-t0)/1000);window.__azzRoboVU=R;return R;
  }
  window.AzzRoboNotas={rodar,rodarOS,rodarVU,listarNotas,pdfTexto,pdfBlob,osDoCarro};
})();
