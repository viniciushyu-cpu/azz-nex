/* Ponte do robô (16/12, gerente: "não faz sentido demorar esse tempo todo").
   O programa robo-notas.js roda dentro do Dealernet (Chrome da loja) e conversa com esta página (vendas.html, login do gerente)
   por postMessage. Só aceita mensagens vindas do Dealernet e só faz o que o robô já fazia: ler pendências, ligar nota à venda
   (correspondência única feita no programa) e guardar PDFs na nuvem. Nenhuma chave sai daqui. */
(function(){
  const ORIGEM='https://grupoazzurra.dealernetworkflow.com.br';
  async function rpc(nome,corpo){ return api('rpc/'+nome,{method:'POST',body:corpo||{}}); }
  const acoes={
    async ping(){ return {papel:papel()}; },
    async pendencias(){ return rpc('azz_robo_notas_pendencias'); },
    async ligar(d){ return rpc('azz_robo_ligar_nf',{p_venda:d.venda,p_numero:String(d.numero),p_emissao:d.emissao,p_valor:d.valor,p_destinatario:d.destinatario||null,p_natureza:d.natureza||null}); },
    async pdfVenda(d){ return window.receberNotas([new File([d.blob],'NF-'+d.numero+'.pdf',{type:'application/pdf'})]); },
    async pdfVU(d){ return window.receberNotasVU([new File([d.blob],'VU-'+d.placa+'-NF'+d.numero+'.pdf',{type:'application/pdf'})]); },
    async osPendencias(){ return rpc('azz_robo_os_pendencias'); },
    async vuPendentes(){ return rpc('azz_robo_vu_pendentes'); },
    async vuGravar(d){ return rpc('azz_robo_vu_gravar',{p_dados:d.dados||[]}); },
    async pdfOS(d){ const t=document.getElementById('roboOSTexto'); if(t) t.value=JSON.stringify({[d.numero]:d.itens||[]}); return window.receberOS([new File([d.blob],'OS-'+d.numero+'-'+d.chassi+'.pdf',{type:'application/pdf'})]); },
    async pasta(d){ return api('vendas?id=eq.'+d.venda,{method:'PATCH',body:{nf_caminho:d.caminho},prefer:'return=minimal'}).then(()=>({ok:true})); }
  };
  window.addEventListener('message',async e=>{
    if(e.origin!==ORIGEM||!e.data||e.data.tipo!=='azzRobo'||!acoes[e.data.acao])return;
    let r;
    try{ if(papel()!=='gerente')throw new Error('Esta janela não está no login do gerente.'); r={ok:true,dados:await acoes[e.data.acao](e.data.dados||{})}; }
    catch(err){ r={ok:false,erro:String(err&&err.message||err)}; }
    try{ e.source.postMessage({tipo:'azzRoboResp',id:e.data.id,...r},ORIGEM); }catch(x){}
  });
  // avisa quem abriu esta janela que a ponte está pronta (depois do login carregar)
  const avisar=()=>{ try{ if(window.opener&&typeof papel==='function'&&papel())window.opener.postMessage({tipo:'azzRoboPronto',papel:papel()},ORIGEM); }catch(x){} };
  if(/[?&]robo=1/.test(location.search)){ let n=0; const t=setInterval(()=>{ avisar(); if(++n>40)clearInterval(t); },1000); }
})();
