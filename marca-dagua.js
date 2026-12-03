/* AZZ NEX · Marca d'água na foto do momento especial (entrega).
   Faixa discreta no rodapé: "GRUPO AZZURRA · RENAULT CAXIAS". Se algo falhar, devolve a foto original. */
'use strict';
window.azzMarca=async function(blob){
 try{
  const img=await createImageBitmap(blob);
  const max=2048,esc=Math.min(1,max/Math.max(img.width,img.height));
  const w=Math.round(img.width*esc),h=Math.round(img.height*esc);
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');
  g.drawImage(img,0,0,w,h);
  const base=Math.min(w,h),fz=Math.max(18,Math.round(base*0.045)),pad=Math.round(fz*0.9),faixa=fz*2+pad*2;
  const gr=g.createLinearGradient(0,h-faixa*1.6,0,h);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.62)');
  g.fillStyle=gr;g.fillRect(0,h-faixa*1.6,w,faixa*1.6);
  g.textBaseline='alphabetic';g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=fz*0.25;
  g.font=`800 ${fz}px "Schibsted Grotesk",Arial,sans-serif`;g.fillStyle='#ffcc33';
  g.fillText('GRUPO AZZURRA',pad,h-pad-fz*1.15);
  g.font=`600 ${Math.round(fz*0.8)}px "Schibsted Grotesk",Arial,sans-serif`;g.fillStyle='#ffffff';
  g.fillText('Renault Caxias',pad,h-pad);
  return await new Promise(r=>cv.toBlob(b=>r(b||blob),'image/jpeg',0.9));
 }catch(e){return blob;}
};
