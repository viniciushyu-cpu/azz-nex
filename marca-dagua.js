/* AZZ NEX · Marca d'água na foto do momento especial (entrega).
   Modelo "centro" (escolhido para teste em 03/12): logo Grupo Azzurra no meio do rodapé, linha fina de cada lado,
   "RENAULT CAXIAS" em amarelo embaixo. Se algo falhar, devolve a foto original. */
'use strict';
(function(){
 let logoP=null;
 function logo(){ if(!logoP) logoP=new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src='azz-logo-branco.png?v=1';}); return logoP; }
 window.azzMarca=async function(blob){
  try{
   const img=await createImageBitmap(blob), L=await logo();
   const esc=Math.min(1,2048/Math.max(img.width,img.height)), w=Math.round(img.width*esc), h=Math.round(img.height*esc), u=Math.min(w,h);
   const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');
   g.drawImage(img,0,0,w,h);
   const fh=u*0.48, gr=g.createLinearGradient(0,h-fh,0,h);
   gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(0.5,'rgba(0,0,0,.25)');gr.addColorStop(1,'rgba(0,0,0,.84)');
   g.fillStyle=gr;g.fillRect(0,h-fh,w,fh);
   const lw=u*0.32, lh=L?lw*L.height/L.width:u*0.08, yL=h-u*0.2, m=u*0.05, yl=yL+lh/2;
   if(L) g.drawImage(L,(w-lw)/2,yL,lw,lh);
   else{ g.font=`800 ${Math.round(lh*0.8)}px Arial,sans-serif`;g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText('AZZURRA',w/2,yl); }
   g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=Math.max(2,u/400);
   g.beginPath();g.moveTo(m,yl);g.lineTo((w-lw)/2-u*0.04,yl);g.moveTo((w+lw)/2+u*0.04,yl);g.lineTo(w-m,yl);g.stroke();
   g.font=`700 ${Math.round(u*0.034)}px "Schibsted Grotesk",Arial,sans-serif`;g.fillStyle='#ffcc33';g.textAlign='center';g.textBaseline='middle';
   g.fillText('RENAULT CAXIAS',w/2,yL+lh+u*0.045);
   return await new Promise(r=>cv.toBlob(b=>r(b||blob),'image/jpeg',0.9));
  }catch(e){return blob;}
 };
})();
