// Client-side color masking of an explicitly selected region. No upload service.
(()=>{
'use strict';
function sampleBorder(data,w,h){
 const bins=new Map(),step=Math.max(1,Math.ceil((w+h)/500));
 function vote(x,y){
  const i=(y*w+x)*4;if(data[i+3]<64)return;
  const r=data[i],g=data[i+1],b=data[i+2],key=(r>>5)*64+(g>>5)*8+(b>>5);
  const v=bins.get(key)||[0,0,0,0];v[0]+=r;v[1]+=g;v[2]+=b;v[3]++;bins.set(key,v);
 }
 for(let x=0;x<w;x+=step){vote(x,0);vote(x,h-1);}
 for(let y=0;y<h;y+=step){vote(0,y);vote(w-1,y);}
 const top=[...bins.values()].sort((a,b)=>b[3]-a[3])[0];
 return top?[top.slice(0,3).map(n=>Math.round(n/top[3]))]:[];
}
function mask(data,colors,tolerance){
 const out=new Uint8ClampedArray(data.length);
 for(let i=0;i<data.length;i+=4){
  let min=Infinity;
  for(const c of colors){
   const r=data[i]-c[0],g=data[i+1]-c[1],b=data[i+2]-c[2];
   const d=.30*r*r+.50*g*g+.20*b*b;if(d<min)min=d;
  }
  out[i]=data[i];out[i+1]=data[i+1];out[i+2]=data[i+2];
  out[i+3]=Math.round(data[i+3]*Math.max(0,Math.min(1,(Math.sqrt(min)-tolerance)/8)));
 }return out;
}
function bounds(a,w,h){
 let l=w,t=h,r=-1,b=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>0){if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;b=y;}
 return r<l?null:{x:l,y:t,w:r-l+1,h:b-t+1};
}
if(typeof module!=='undefined'&&module.exports){module.exports={mask,bounds,sampleBorder};return;}
const $=id=>document.getElementById(id),dialog=$('cutDialog'),can=$('cutCanvas'),ctx=can.getContext('2d',{willReadFrequently:true});
const buffer=()=>document.createElement('canvas');
let full=null,src=null,pixels=null,rect=null,start=null,drag=null,colors=[],tool='erase',mode='',fileName='',seq=0,timer=0;
function message(t){$('cutMessage').textContent=t;}
function release(){++seq;clearTimeout(timer);timer=0;full=src=pixels=rect=start=drag=null;colors=[];can.width=1;can.height=1;$('cutShow').checked=false;}
dialog.addEventListener('close',release);
$('cutCancel').onclick=()=>dialog.close();
function stage(crop){
 $('cutRegion').hidden=!crop;$('cutEdit').hidden=crop;$('cutBack').hidden=crop||mode!=='print';
 $('cutApply').hidden=crop;$('cutConfirm').disabled=!rect;
}
function drawCrop(){
 if(can.width!==full.width||can.height!==full.height){can.width=full.width;can.height=full.height;}
 ctx.drawImage(full,0,0);if(rect){const {x,y,w,h}=rect;ctx.save();ctx.fillStyle='#0008';
 ctx.beginPath();ctx.rect(0,0,can.width,can.height);ctx.rect(x,y,w,h);ctx.fill('evenodd');
 ctx.lineWidth=Math.max(2,can.width/300);ctx.strokeStyle='#ff3456';ctx.strokeRect(x,y,w,h);ctx.restore();}
 $('cutConfirm').disabled=!rect||rect.w<3||rect.h<3;
}
function paint(){if(!src)return;ctx.putImageData($('cutShow').checked?src:pixels,0,0);}
function recalc(){
 if(!src)return;pixels=new ImageData(mask(src.data,colors,+$('cutTolerance').value),src.width,src.height);paint();
}
function chooseTool(next){
 tool=next;$('cutShow').checked=tool==='pick';
 for(const el of dialog.querySelectorAll('[data-cut-tool]'))el.setAttribute('aria-pressed',String(el.dataset.cutTool===tool));paint();
}
function edit(){
 clearTimeout(timer);timer=0;const box=rect||{x:0,y:0,w:full.width,h:full.height};
 can.width=box.w;can.height=box.h;ctx.drawImage(full,box.x,box.y,box.w,box.h,0,0,box.w,box.h);
 src=ctx.getImageData(0,0,box.w,box.h);colors=sampleBorder(src.data,src.width,src.height);
 $('cutTolerance').value=mode==='print'?34:18;stage(false);$('cutShow').checked=false;recalc();chooseTool('erase');
 message('راجع الحواف. لو فضل لون من الخلفية، اختار «التقاط لون» والمس اللون في الصورة.');
}
$('cutConfirm').onclick=edit;
$('cutBack').onclick=()=>{clearTimeout(timer);src=pixels=null;stage(true);drawCrop();message('حدّد الطبعة من جديد وسيب حواليها حافة صغيرة من القماش.');};
for(const el of dialog.querySelectorAll('[data-cut-tool]'))el.onclick=()=>chooseTool(el.dataset.cutTool);
$('cutShow').onchange=paint;
$('cutTolerance').oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{timer=0;recalc();message('اتحسبت الشفافية من جديد. استخدم الفرشة للّمسات الأخيرة.');},90);};
function point(e){
 const r=can.getBoundingClientRect();return {x:Math.min(can.width-1,Math.max(0,Math.floor((e.clientX-r.left)*can.width/r.width))),y:Math.min(can.height-1,Math.max(0,Math.floor((e.clientY-r.top)*can.height/r.height)))};
}
function stamp(a,b){
 const radius=Math.max(1,+$('cutBrush').value*can.width/Math.max(can.clientWidth,1)/2);
 const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/Math.max(1,radius*.6)));
 for(let s=1;s<=steps;s++){const x=a.x+(b.x-a.x)*s/steps,y=a.y+(b.y-a.y)*s/steps;
  for(let yy=Math.max(0,Math.floor(y-radius));yy<=Math.min(can.height-1,y+radius);yy++){
   const d=Math.sqrt(Math.max(0,radius*radius-(yy-y)**2));
   for(let xx=Math.max(0,Math.ceil(x-d));xx<=Math.min(can.width-1,x+d);xx++){const i=(yy*can.width+xx)*4+3;pixels.data[i]=tool==='restore'?src.data[i]:0;}
  }
 }
 const l=Math.max(0,Math.floor(Math.min(a.x,b.x)-radius)),t=Math.max(0,Math.floor(Math.min(a.y,b.y)-radius));
 ctx.putImageData(pixels,0,0,l,t,Math.ceil(Math.max(a.x,b.x)+radius)-l+1,Math.ceil(Math.max(a.y,b.y)+radius)-t+1);
}
can.onpointerdown=e=>{
 if(!full||drag!==null||e.button!==0)return;e.preventDefault();const p=point(e);
 if(src&&tool==='pick'){
  const i=(p.y*src.width+p.x)*4;if(src.data[i+3]){if(colors.length>=8)colors.pop();colors.push(Array.from(src.data.slice(i,i+3)));recalc();}
  chooseTool('erase');message('اتشال اللون المختار. تقدر تضيف درجة تانية أو تصحّح بالفرشة.');return;
 }
 can.setPointerCapture(e.pointerId);drag=e.pointerId;start=p;
 if(!src){rect=null;drawCrop();}else{if($('cutShow').checked){$('cutShow').checked=false;paint();}stamp(p,p);}
};
function move(e){if(drag!==e.pointerId||!start)return;const p=point(e);
 if(!src){rect={x:Math.min(start.x,p.x),y:Math.min(start.y,p.y),w:Math.abs(start.x-p.x)+1,h:Math.abs(start.y-p.y)+1};drawCrop();}
 else{stamp(start,p);start=p;}
}
can.onpointermove=move;can.onpointerup=e=>{if(e.pointerId===drag){move(e);drag=start=null;}};
can.onlostpointercapture=can.onpointercancel=()=>{drag=start=null;};
$('cutApply').onclick=()=>{
 if(!src)return;if(timer){clearTimeout(timer);timer=0;recalc();}
 const b=bounds(pixels.data,src.width,src.height);if(!b){message('كل الصورة بقت شفافة. قلّل الحساسية أو رجّع جزء بالفرشة.');return;}
 const out=buffer();out.width=b.w;out.height=b.h;out.getContext('2d').putImageData(pixels,-b.x,-b.y);
 try{const url=out.toDataURL('image/png');if(!url.startsWith('data:image/png'))throw Error();
 addDesign({kind:'image',src:url,sourceName:fileName.replace(/\.[^.]+$/,'')+'-طبعة.png',ratio:b.w/b.h});dialog.close();}
 catch{message('تعذّر تجهيز الصورة. جرّب تحديد مساحة أصغر.');}
};
const input=$('cutFile');for(const btn of document.querySelectorAll('[data-cut-mode]'))btn.onclick=()=>{mode=btn.dataset.cutMode;input.value='';input.click();};
input.onchange=async()=>{
 const f=input.files[0];if(!f)return;const serial=++seq;
 if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>12*1024*1024){notify('اختار JPG أو PNG أو WebP لحد 12 ميجابايت');return;}
 const url=URL.createObjectURL(f);try{
  const im=await loadAsset(url);if(serial!==seq)return;
  // Bound decoded working buffers on mobile; preserve aspect and never upscale.
  const k=Math.min(1,3072/Math.max(im.naturalWidth,im.naturalHeight),Math.sqrt(4500000/(im.naturalWidth*im.naturalHeight)));
  full=buffer();full.width=Math.max(1,Math.round(im.naturalWidth*k));full.height=Math.max(1,Math.round(im.naturalHeight*k));
  full.getContext('2d').drawImage(im,0,0,full.width,full.height);fileName=f.name;rect=null;src=null;
  $('cutTitle').textContent=mode==='print'?'استخراج الطبعة من صورة هودي':'إزالة خلفية الرسمة';dialog.showModal();
  if(mode==='print'){stage(true);drawCrop();message('اسحب مستطيل حوالين طبعة واحدة، وسيب حافة صغيرة من القماش حواليها.');}else edit();
 }catch{notify('تعذر فتح الصورة. جرّب ملف تاني.');if(dialog.open)dialog.close();}
 finally{URL.revokeObjectURL(url);input.value='';}
};
})();
