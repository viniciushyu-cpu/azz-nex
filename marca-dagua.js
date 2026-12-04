/* AZZ NEX · Marca d'água na foto do momento especial (entrega).
   Modelo "centro" (escolhido para teste em 03/12): logo Grupo Azzurra + losango Renault no meio do rodapé, linha fina de cada lado,
   "RENAULT CAXIAS" em amarelo embaixo. Se algo falhar, devolve a foto original. */
'use strict';
(function(){
 const cache={};
 function carregar(src){ if(!cache[src]) cache[src]=new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src;}); return cache[src]; }
 window.azzMarca=async function(blob){
  try{
   const img=await createImageBitmap(blob), L=await carregar('azz-logo-branco.png?v=1'), R=await carregar('renault-losango-branco.png?v=1');
   const esc=Math.min(1,2048/Math.max(img.width,img.height)), w=Math.round(img.width*esc), h=Math.round(img.height*esc), u=Math.min(w,h);
   const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');
   g.drawImage(img,0,0,w,h);
   const fh=u*0.36, gr=g.createLinearGradient(0,h-fh,0,h);
   gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(0.45,'rgba(0,0,0,.22)');gr.addColorStop(1,'rgba(0,0,0,.78)');
   g.fillStyle=gr;g.fillRect(0,h-fh,w,fh);
   const lw=u*0.26, lh=L?lw*L.height/L.width:u*0.08, rh=lh*1.23, rw=R?rh*R.width/R.height:0, gap=R?u*0.035:0;
   const tot=lw+(R?gap*2+rw:0), x0=(w-tot)/2, yl=h-u*0.15+lh/2, yL=yl-lh/2, m=u*0.05;
   if(L) g.drawImage(L,x0,yL,lw,lh);
   else{ g.font=`800 ${Math.round(lh*0.8)}px Arial,sans-serif`;g.fillStyle='#fff';g.textAlign='left';g.textBaseline='middle';g.fillText('AZZURRA',x0,yl); }
   g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=Math.max(2,u/400);g.beginPath();
   if(R){ g.moveTo(x0+lw+gap,yl-rh*0.42);g.lineTo(x0+lw+gap,yl+rh*0.42); g.drawImage(R,x0+lw+gap*2,yl-rh/2,rw,rh); }
   g.moveTo(m,yl);g.lineTo(x0-u*0.04,yl);g.moveTo(x0+tot+u*0.04,yl);g.lineTo(w-m,yl);g.stroke();
   const yT=yl+rh/2+u*0.038;
   if('letterSpacing' in g) g.letterSpacing=Math.round(u*0.006)+'px';
   g.font=`700 ${Math.round(u*0.027)}px "Schibsted Grotesk",Arial,sans-serif`;g.fillStyle='#ffcc33';g.textAlign='center';g.textBaseline='middle';
   g.fillText('RENAULT CAXIAS',w/2,yT);
   return await new Promise(r=>cv.toBlob(b=>r(b||blob),'image/jpeg',0.9));
  }catch(e){return blob;}
 };
})();
