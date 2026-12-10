/* TEKO STORE V7 — garment-aware ink compositing.
   This is a photographic mockup simulation, not a 3D material/UV solver.
   It preserves original artwork while responding to folds, studio light and fabric relief. */
(function(){
 'use strict';
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const makeCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
 const luma=(data,i)=>data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722;
 let workingBlur;
 // Some canvases accept filter assignments without applying them. Verify pixels once.
 function hasWorkingBlur(){
  if(workingBlur!==undefined)return workingBlur;
  const a=makeCanvas(24,24),b=makeCanvas(24,24);
  try{
   const p=a.getContext('2d'),q=b.getContext('2d',{willReadFrequently:true});
   if(!q||!('filter' in q))return workingBlur=false;
   p.fillStyle='#fff';p.fillRect(10,10,4,4);q.filter='blur(2px)';q.drawImage(a,0,0);
   const d=q.getImageData(0,0,24,24).data;
   return workingBlur=d[(11*24+8)*4+3]>2&&d[(11*24+11)*4+3]>20&&d[(11*24+11)*4+3]<250;
  }catch{return workingBlur=false;}
  finally{a.width=0;b.width=0;}
 }
 // Retain the original ink edges, using only broad hoodie shadows when blur is unavailable.
 function smoothLight(output,hoodie,src,p,x,y,w,h,W,H){
  const light=makeCanvas(Math.max(2,Math.min(32,Math.ceil(w/14))),Math.max(2,Math.min(32,Math.ceil(h/14))));
  const q=light.getContext('2d');
  if(q){
   q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';
   q.drawImage(hoodie,x,y,w,h,0,0,light.width,light.height);
   p.save();p.imageSmoothingEnabled=true;p.imageSmoothingQuality='high';
   p.globalCompositeOperation='source-atop';p.globalAlpha=.075;p.drawImage(light,0,0,W,H);p.restore();
  }
  output.drawImage(src,x,y,w,h);light.width=0;src.width=0;
 }
 function print(output,hoodie,artwork,bounds,highQuality=true,density=1){
  const x=bounds.x*1122,y=bounds.y*1402,w=bounds.w*1122,h=bounds.h*1402;
  if(!artwork||!(w>1&&h>1))return;
  // Sample the original artwork above the final display density even while moving.
  const scale=Math.min(3,Math.max(1.5,density*1.5),1800/Math.max(w,h));
  output.imageSmoothingEnabled=true;output.imageSmoothingQuality='high';
  const W=Math.max(3,Math.round(w*scale)),H=Math.max(3,Math.round(h*scale));
  const source=makeCanvas(W,H),sourceCtx=source.getContext('2d',{willReadFrequently:true});
  sourceCtx.imageSmoothingQuality="high";
  sourceCtx.drawImage(artwork,0,0,W,H);
  if(!hasWorkingBlur()){smoothLight(output,hoodie,source,sourceCtx,x,y,w,h,W,H);return;}
  if(!highQuality){
   // During a pointer gesture use canvas compositing instead of a JS pixel loop.
   // source-atop keeps the artwork alpha and never paints outside its silhouette.
   sourceCtx.save();sourceCtx.globalCompositeOperation='source-atop';
   sourceCtx.filter='grayscale(1)';sourceCtx.globalAlpha=.10;
   sourceCtx.drawImage(hoodie,-x*W/w,-y*H/h,1122*W/w,1402*H/h);sourceCtx.restore();
   output.drawImage(source,x,y,w,h);return;
  }
  const pad=Math.max(16,Math.round(Math.min(W,H)*.09));
  const pw=W+pad*2,ph=H+pad*2,sx=W/w,sy=H/h;
  // Include a padded area of the actual hoodie to prevent blur halos along print edges.
  const fabricCanvas=makeCanvas(pw,ph);
  const fabricCtx=fabricCanvas.getContext('2d',{willReadFrequently:true});
  fabricCtx.drawImage(hoodie,pad-x*sx,pad-y*sy,1122*sx,1402*sy);
  const small=makeCanvas(pw,ph),smallCtx=small.getContext('2d',{willReadFrequently:true});
  smallCtx.filter='blur('+1.2*scale+'px)';
  smallCtx.drawImage(fabricCanvas,0,0);smallCtx.filter='none';
  const large=makeCanvas(pw,ph),largeCtx=large.getContext('2d',{willReadFrequently:true});
  largeCtx.filter='blur('+Math.max(6*scale,Math.round(Math.min(W,H)*.06))+'px)';
  largeCtx.drawImage(fabricCanvas,0,0);largeCtx.filter='none';
  try{
   const ink=sourceCtx.getImageData(0,0,W,H).data;
   const cloth=fabricCtx.getImageData(pad,pad,W,H).data;
   const fine=smallCtx.getImageData(pad,pad,W,H).data;
   const folds=largeCtx.getImageData(pad,pad,W,H).data;
   const result=makeCanvas(W,H),resultCtx=result.getContext('2d');
   const resultImg=resultCtx.createImageData(W,H),dst=resultImg.data;
   const shadeLum=new Float32Array(W*H);
   let avg=0,count=0;
   for(let i=0;i<W*H;i++){
    const val=luma(folds,i*4);shadeLum[i]=val;
    if(i%5===0){avg+=val;count++;}
   }
   avg=count?avg/count:130;
   const radius=clamp(Math.round(W*.016),Math.round(2*scale),Math.round(8*scale));
   for(let yy=0;yy<H;yy++){
    const up=Math.max(0,yy-radius),down=Math.min(H-1,yy+radius);
    for(let xx=0;xx<W;xx++){
     const p=yy*W+xx,i=p*4;
     const l=shadeLum[p];
     const lX=shadeLum[yy*W+Math.min(W-1,xx+radius)]-shadeLum[yy*W+Math.max(0,xx-radius)];
     const lY=shadeLum[down*W+xx]-shadeLum[up*W+xx];
     // Inverse-map the ink over the photograph's local fold gradients.
     const ox=clamp(lX*.27,-5.5,5.5)*scale,oy=clamp(lY*.22,-4.5,4.5)*scale;
     // Interpolate premultiplied colors to keep transparent edges free of halos.
     const ax=xx+ox,ay=yy+oy;
     if(ax<=-1||ay<=-1||ax>=W||ay>=H)continue;
     const x0=Math.floor(ax),y0=Math.floor(ay);
     const fx=ax-x0,fy=ay-y0;
     let alpha=0,red=0,green=0,blue=0;
     for(let row=0;row<2;row++){
      const sy=y0+row;
      if(sy<0||sy>=H)continue;
      for(let col=0;col<2;col++){
       const sx=x0+col;
       if(sx<0||sx>=W)continue;
       const source=(sy*W+sx)*4;
       const weight=(col?fx:1-fx)*(row?fy:1-fy)*ink[source+3];
       alpha+=weight;
       red+=weight*ink[source];
       green+=weight*ink[source+1];
       blue+=weight*ink[source+2];
      }
     }
     if(alpha<.5)continue;
     const mid=luma(fine,i),hi=luma(cloth,i);
     // Distinguish broad folds, draping shadows, middle-frequency folds and fine weave.
     const foldStrength=clamp((l-avg)*.020,-.39,.23);
     const midStrength=clamp((mid-l)*.017,-.13,.13);
     const knitStrength=clamp((hi-mid)*.046,-.15,.15);
     const shade=clamp(1+foldStrength+midStrength+knitStrength,.53,1.24);
     // Tiny pigment/fiber highlights keep dark photographic blacks from looking like stickers.
     const fiberHighlight=clamp((hi-mid)*.20,0,7);
     dst[i]=clamp((red/alpha)*shade+fiberHighlight,0,255);
     dst[i+1]=clamp((green/alpha)*shade+fiberHighlight,0,255);
     dst[i+2]=clamp((blue/alpha)*shade+fiberHighlight,0,255);
     dst[i+3]=Math.round(alpha*clamp(.965+(hi-mid)*.002,.91,.985));
    }
   }
   resultCtx.putImageData(resultImg,0,0);
   output.drawImage(result,x,y,w,h);
  }catch(error){
   // Canvas security or unsupported filter: never discard the customer's artwork.
   output.drawImage(artwork,x,y,w,h);
  }
 }
 window.TEKO_FABRIC={print,version:10};
})();