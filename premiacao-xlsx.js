/* AZZ NEX · Planilha do escritório no MESMO formato da planilha do gerente (19/12: "precisa ser igual a que te mandei").
   Usa o modelo lib/modelo-premiacao.xlsx (a planilha dele, sem os dados) e só preenche as células. ExcelJS (lib/exceljs.min.js). */
(function(raiz){
 async function gerar(ExcelJS,modelo,d){
  const wb=new ExcelJS.Workbook();await wb.xlsx.load(modelo);
  const ws=n=>wb.worksheets.find(w=>w.name.trim()===n);
  const tit=(w,c)=>{const x=w.getCell(c);x.value=String(x.value||'').replace('{MES}',d.rot);};
  const V=d.vend;
  const P=ws('Planilha de pagamento');tit(P,'B1');
  V.filter(v=>v.total>0).forEach((v,i)=>{const r=4+i;P.getCell('B'+r).value=v.nome;P.getCell('C'+r).value=String(v.mat||'');
   P.getCell('D'+r).value=v.obj||null;P.getCell('E'+r).value=v.emp||null;P.getCell('F'+r).value=v.troca||null;P.getCell('H'+r).value=v.egvn||null;P.getCell('I'+r).value=v.total;});
  if(d.egGer){P.getCell('H11').value=d.egGer;P.getCell('I11').value=d.egGer;}
  const O=ws('Prêmio objetivo');tit(O,'A2');
  V.filter(v=>v.obj>0).forEach((v,i)=>{const r=5+i;O.getCell('A'+r).value=String(v.mat||'');O.getCell('B'+r).value=v.nome;O.getCell('C'+r).value=v.obj;
   O.getCell('D'+r).value='CAXIAS';O.getCell('E'+r).value='VN';O.getCell('F'+r).value=`${v.carros} CARROS / ${v.seguros} SEGUROS`;});
  const E=ws('Emplacamento Vendas');tit(E,'B2');
  V.filter(v=>v.emp>0).forEach((v,i)=>{const r=4+i;E.getCell('B'+r).value=d.d1;E.getCell('C'+r).value=String(v.mat||'');E.getCell('D'+r).value=v.nome;
   E.getCell('E'+r).value=v.emp;E.getCell('F'+r).value=v.empL.join(' // ');E.getCell('G'+r).value='CAXIAS';E.getCell('H'+r).value='VN';});
  const T=ws('Vu na troca');tit(T,'B3');
  V.filter(v=>v.troca>0).forEach((v,i)=>{const r=6+i;T.getCell('C'+r).value=String(v.mat||'');T.getCell('D'+r).value=v.nome;T.getCell('E'+r).value=v.troca;
   T.getCell('F'+r).value='CAXIAS';T.getCell('G'+r).value=v.trL.join(' // ');});
  const G=ws('EGVN Garantia Estendida');tit(G,'A1');
  V.filter(v=>v.egvn>0).forEach((v,i)=>{const r=4+i;G.getCell('A'+r).value=String(v.mat||'');G.getCell('B'+r).value=v.nome;G.getCell('C'+r).value=v.egL.join(' // ');G.getCell('D'+r).value=v.egvn;});
  if(d.egGer)G.getCell('D12').value=d.egGer;
  wb.worksheets.forEach(w=>{w.pageSetup.fitToPage=true;w.pageSetup.fitToWidth=1;w.pageSetup.fitToHeight=1;w.pageSetup.orientation='landscape';}); // igual ao modelo (1 página por aba)
  wb.calcProperties.fullCalcOnLoad=true;
  return wb.xlsx.writeBuffer();
 }
 raiz.AzzPremXlsx={gerar};
})(typeof window!=='undefined'?window:globalThis);
