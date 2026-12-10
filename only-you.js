/* Coordinates measured in the original 1907 × 1708 print. */
window.TEKO_ONLY=(()=>{
 const id='only-you-photo',caption="IN YOUR ARMS, I'VE FOUND MY SAFE PLACE, AND IN YOUR HEART\nI'VE FOUND MY FOREVE ♥";
 const checkId='check-eyes-photo',isCheck=d=>d?.template===checkId;
 const accepts=value=>value===id||value===checkId;
 const active=d=>accepts(d?.template),cache=new WeakMap();
 const defaultCaption=d=>isCheck(d)?'MY EYES WILL LOVE YOU ALWAYES':caption;
 function checkArt(d,base,photo,text){
  const c=document.createElement('canvas');c.width=1181;c.height=461;
  const p=c.getContext('2d');p.drawImage(base,0,0);
  if(photo){
   // Only the upper 391 rows are the photo mask. Keep all original alpha edges.
   const w=photo.naturalWidth||photo.width,h=photo.naturalHeight||photo.height;
   const k=Math.max(1181/w,391/h)*(d.zoom||1),sw=1181/k,sh=391/k;
   p.save();p.beginPath();p.rect(0,0,1181,391);p.clip();
   p.globalCompositeOperation='source-in';p.imageSmoothingQuality='high';
   p.drawImage(photo,(w-sw)*(d.panX??50)/100,(h-sh)*(d.panY??50)/100,sw,sh,0,0,1181,391);p.restore();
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
  if(!photo&&text===original)return base;
  const key=[photo,text,d.zoom,d.panX,d.panY],prev=cache.get(d);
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
  cache.set(d,{key,c});return c;
 }
 function sync(d,visible){
  const panel=document.getElementById('onlyTools');panel.hidden=!active(d)||!visible;
  if(panel.hidden)return;
  document.getElementById("photoTemplateTitle").textContent=isCheck(d)?"تخصيص علامة الصح":"تخصيص ONLY YOU";
  const fields={onlyCaption:d.caption??defaultCaption(d),onlyZoom:d.zoom||1,onlyX:d.panX??50,onlyY:d.panY??50};
  for(const [id,val] of Object.entries(fields)){const input=document.getElementById(id);if(input.value!==String(val))input.value=val;}
  document.getElementById('onlyCrop').hidden=!d.onlyPhoto;
 }
 function bind(){
  const get=id=>document.getElementById(id);
  for(const [id,key] of Object.entries({onlyCaption:'caption',onlyZoom:'zoom',onlyX:'panX',onlyY:'panY'})){
   const el=get(id);let session=null;
   el.addEventListener('input',()=>{const d=current();if(!active(d))return;if(d!==session){snapshot();session=d;}
    d[key]=key==='caption'?el.value:Number(el.value);renderDesigns();
   });
   for(const evt of ['change','blur'])el.addEventListener(evt,()=>{session=null;});
  }
  get('onlyFile').addEventListener('change',async e=>{
   const d=current(),file=e.target.files[0];e.target.value='';if(!active(d)||!file)return;
   if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024){notify('اختار صورة JPG أو PNG أو WebP لحد 12 ميجابايت');return;}
   const url=URL.createObjectURL(file);
   try{
    const im=await loadAsset(url);if(current()!==d)return;
    const k=Math.min(1,3072/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));
    const p=c.getContext('2d');p.imageSmoothingQuality='high';p.drawImage(im,0,0,c.width,c.height);
    const data=c.toDataURL('image/webp',.95);snapshot();Object.assign(d,{onlyPhoto:data,panX:50,panY:50,zoom:1});renderDesigns();
   }catch{notify('تعذر فتح الصورة. جرّب صورة تانية.');}finally{URL.revokeObjectURL(url);}
  });
  get('onlyReset').addEventListener('click',()=>{const d=current();if(active(d)){snapshot();delete d.onlyPhoto;d.zoom=1;d.panX=d.panY=50;renderDesigns();}});
 }
 return {id,caption,accepts,defaultCaption,active,art,sync,bind};
})();
