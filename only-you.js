/* Coordinates measured in the original 1907 × 1708 print. */
window.TEKO_ONLY=(()=>{
 const id='only-you-photo',caption="IN YOUR ARMS, I'VE FOUND MY SAFE PLACE, AND IN YOUR HEART\nI'VE FOUND MY FOREVE ♥";
 const checkId='check-eyes-photo',isCheck=d=>d?.template===checkId;
 const accepts=value=>value===id||value===checkId;
 const active=d=>accepts(d?.template),cache=new WeakMap();
 const defaultCaption=d=>isCheck(d)?'MY EYES WILL LOVE YOU ALWAYES':caption;
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 function placement(d,im){
  const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height,cover=Math.max(1181/w,391/h);
  const W=w*cover*(d.zoom||1),H=h*cover*(d.zoom||1);
  const x=(d.panX??50)/100,y=(d.panY??50)/100;
  return {W,H,x:d.freeCrop?(1181+W)*x-W:(1181-W)*x,y:d.freeCrop?(391+H)*y-H:(391-H)*y,
   fit:Math.min(1181/w,391/h)/cover};
 }
 function freeAt(d,g,x,y){
  d.freeCrop=true;d.panX=clamp(100*(x+g.W)/(1181+g.W),0,100);d.panY=clamp(100*(y+g.H)/(391+g.H),0,100);
 }
 function tint(p,color,x,y,w,h){
  if(!/^#[0-9a-f]{6}$/i.test(color||''))return;
  p.save();p.globalCompositeOperation='source-in';p.beginPath();p.rect(x,y,w,h);p.clip();p.fillStyle=color;p.fillRect(x,y,w,h);p.restore();
 }
 function checkArt(d,base,photo,text){
  const c=document.createElement('canvas');c.width=1181;c.height=461;
  const p=c.getContext('2d');p.drawImage(base,0,0);
  if(photo){
   // Only the upper 391 rows are the photo mask. Keep all original alpha edges.
   const g=placement(d,photo);
   const mask=document.createElement('canvas');mask.width=1181;mask.height=391;
   const m=mask.getContext('2d');m.imageSmoothingQuality='high';
   m.fillStyle=d.checkFill==='#000000'?'#000000':'#ffffff';m.fillRect(0,0,1181,391);
   m.drawImage(photo,g.x,g.y,g.W,g.H);
   m.imageSmoothingEnabled=false;m.globalCompositeOperation='destination-in';m.drawImage(base,0,0,1181,391,0,0,1181,391);
   p.clearRect(0,0,1181,391);p.imageSmoothingEnabled=false;p.drawImage(mask,0,0);
  }
  if(text!==defaultCaption(d)){
   p.clearRect(0,398,1100,63);
   const line=String(text).replace(/\s+/g,' ').trim();
   if(line){
    p.direction=/[\u0600-\u06ff]/.test(line)?'rtl':'ltr';
    p.fillStyle='#fff';p.textAlign='center';p.textBaseline='middle';
    p.font='900 54px Georgia, serif';
    const size=Math.min(54,54*1088/Math.max(1,p.measureText(line).width));
    p.font='900 '+size+'px Georgia, serif';p.fillText(line,550,434,1088);
   }
  }
  tint(p,d.captionInk,0,398,1100,63);tint(p,d.heartInk,1100,398,81,63);
  return c;
 }
 function paintCaption(p,text){
  text=String(text||'').trim();if(!text)return;
  p.fillStyle='#fff';p.textAlign='center';p.textBaseline='middle';
  p.direction=/[\u0600-\u06ff]/.test(text)?'rtl':'ltr';
  for(let size=56;size>=8;size--){
   p.font='bold '+size+'px Arial, sans-serif';const lines=[];
   for(const para of text.split(/\n/)){
    let line='';
    for(const word of para.trim().split(/\s+/)){
     const next=line?line+' '+word:word;
     if(line&&p.measureText(next).width>1890){lines.push(line);line=word}else line=next;
    }
    lines.push(line);
   }
   if(lines.length*size*1.1>113&&size>8)continue;
   lines.forEach((line,i)=>p.fillText(line,953.5,1651+(i-(lines.length-1)/2)*size*1.1,1890));return;
  }
 }
 function art(d,base,photo){
  const original=defaultCaption(d),text=d.caption??original;
  if(!photo&&text===original&&!d.captionInk&&!d.heartInk&&!d.headingInk)return base;
  const key=[photo,text,d.zoom,d.panX,d.panY,d.freeCrop,d.captionInk,d.heartInk,d.headingInk,d.checkFill],prev=cache.get(d);
  if(prev&&key.every((v,i)=>v===prev.key[i]))return prev.c;
  if(isCheck(d)){const c=checkArt(d,base,photo,text);cache.set(d,{key,c});return c;}
  const c=document.createElement('canvas');c.width=1907;c.height=1708;
  const p=c.getContext('2d');p.drawImage(base,0,0);p.imageSmoothingQuality='high';
  if(photo){
   const w=photo.naturalWidth||photo.width,h=photo.naturalHeight||photo.height;
   const scale=Math.max(1907/w,624/h)*(d.zoom||1);
   const sw=1907/scale,sh=624/scale;
   p.clearRect(0,944,1907,624);
   p.drawImage(photo,(w-sw)*((d.panX??50)/100),(h-sh)*((d.panY??50)/100),sw,sh,0,944,1907,624);
  }
  if(text!==caption){p.clearRect(0,1568,1907,140);p.save();p.beginPath();p.rect(0,1568,1907,140);p.clip();paintCaption(p,text);p.restore();}
  tint(p,d.captionInk,0,1568,1907,140);tint(p,d.headingInk,0,0,1907,944);
  cache.set(d,{key,c});return c;
 }
 function sync(d,visible){
  const panel=document.getElementById('onlyTools');panel.hidden=!active(d)||!visible;
  if(panel.hidden)return;
  document.getElementById("photoTemplateTitle").textContent=isCheck(d)?"تخصيص علامة الصح":"تخصيص ONLY YOU";
  const checking=isCheck(d),crop=document.getElementById('eyeCropEditor'),zoom=document.getElementById('onlyZoom');
  crop.hidden=!checking||!d.onlyPhoto;
  if(checking&&d.onlyPhoto){
   const im=inkAsset(d.onlyPhoto),base=inkAsset(d.src);
   zoom.min=im?Math.min(.05,placement(d,im).fit):.01;
   if(im&&base){
    const can=document.getElementById('eyeCropCanvas'),ctx=can.getContext('2d');
    ctx.clearRect(0,0,1181,391);
    ctx.drawImage(art(d,base,im),0,0,1181,391,0,0,1181,391);
   }
  }else zoom.min=1;
  const fields={onlyCaption:d.caption??defaultCaption(d),onlyZoom:d.zoom||1,onlyX:d.panX??50,onlyY:d.panY??50};
  for(const [id,val] of Object.entries(fields)){const input=document.getElementById(id);if(input.value!==String(val))input.value=val;}
  document.getElementById('onlyCrop').hidden=!d.onlyPhoto;
 }
 function bind(){
  const get=id=>document.getElementById(id);
  for(const [id,key] of Object.entries({onlyCaption:'caption',onlyZoom:'zoom',onlyX:'panX',onlyY:'panY'})){
   const el=get(id);let session=null;
   el.addEventListener('input',()=>{const d=current();if(!active(d))return;if(d!==session){snapshot();session=d;}
    if(isCheck(d)&&d.onlyPhoto&&key!=='caption'){
     const im=inkAsset(d.onlyPhoto);if(!im)return;
     const g=placement(d,im);freeAt(d,g,g.x,g.y);
     if(key==='zoom'){d.zoom=Number(el.value);const next=placement(d,im);freeAt(d,next,g.x+(g.W-next.W)/2,g.y+(g.H-next.H)/2);}
     else d[key]=Number(el.value);
    }else d[key]=key==='caption'?el.value:Number(el.value);
    renderDesigns();
   });
   for(const evt of ['change','blur'])el.addEventListener(evt,()=>{session=null;});
  }
  const can=get('eyeCropCanvas');let grab=null;
  can.addEventListener('pointerdown',e=>{
   const d=current();if(grab||!isCheck(d)||!d.onlyPhoto||e.button!==0)return;
   const im=inkAsset(d.onlyPhoto);if(!im)return;
   snapshot();grab={d,id:e.pointerId,g:placement(d,im),x:e.clientX,y:e.clientY};can.setPointerCapture(e.pointerId);e.preventDefault();
  });
  can.addEventListener('pointermove',e=>{
   if(!grab||e.pointerId!==grab.id||current()!==grab.d)return;
   const {d,g,x,y}=grab,rect=can.getBoundingClientRect();
   freeAt(d,g,g.x+(e.clientX-x)*1181/rect.width,g.y+(e.clientY-y)*391/rect.height);renderDesigns();
  });
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])can.addEventListener(ev,e=>{if(grab?.id===e.pointerId)grab=null;});
  for(const id of ['eyeContain','eyeCover'])get(id).addEventListener('click',()=>{
   const d=current();if(!isCheck(d)||!d.onlyPhoto)return;
   const im=inkAsset(d.onlyPhoto);if(!im)return;snapshot();
   d.zoom=id==='eyeCover'?1:placement(d,im).fit;
   const g=placement(d,im);freeAt(d,g,id==='eyeContain'&&g.W<600?210-g.W/2:(1181-g.W)/2,(391-g.H)/2);renderDesigns();
  });
  get('onlyFile').addEventListener('change',async e=>{
   const d=current(),file=e.target.files[0];e.target.value='';if(!active(d)||!file)return;
   if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024){notify('اختار صورة JPG أو PNG أو WebP لحد 12 ميجابايت');return;}
   const url=URL.createObjectURL(file);
   try{
    const im=await loadAsset(url);if(current()!==d)return;
    const k=Math.min(1,3072/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));
    const p=c.getContext('2d');p.imageSmoothingQuality='high';p.drawImage(im,0,0,c.width,c.height);
    const data=c.toDataURL('image/webp',.95);snapshot();inkCache.set(data,{image:c,loaded:true});Object.assign(d,{freeCrop:isCheck(d),onlyPhoto:data,panX:50,panY:50,zoom:1});renderDesigns();
   }catch{notify('تعذر فتح الصورة. جرّب صورة تانية.');}finally{URL.revokeObjectURL(url);}
  });
  get('onlyReset').addEventListener('click',()=>{const d=current();if(active(d)){snapshot();delete d.onlyPhoto;d.zoom=1;d.panX=d.panY=50;renderDesigns();}});
 }
 return {tint,id,caption,accepts,defaultCaption,active,art,sync,bind};
})();
