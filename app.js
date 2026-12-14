'use strict';
const ASSETS={front:'assets/hoodie-front.png',back:'assets/hoodie-back.png',left:'assets/hoodie-left.png',right:'assets/hoodie-right.png'};
// Photographic mockups for all colors. Olive continues using the original PNGs.
// Each color has real product photos for front, back and both side views.
const COLOR_SLUGS={'أبيض':'white','أسود':'black','برجندي':'burgundy','كحلي':'navy','رمادي':'gray','بيج':'beige','بني':'brown'};
const colorPhotoCache={};
const colorPhotoRequests={};
const olivePhotoRequests={};
function realPhotoKey(colorName,targetView){return colorName+':'+targetView}
function realPhotoPath(colorName,targetView){return 'assets/hoodie-'+COLOR_SLUGS[colorName]+'-'+targetView+'.webp'}
function loadRealPhoto(colorName,targetView,priority='auto'){
 if(colorName==='زيتي')return loadOlivePhoto(targetView,priority);
 const key=realPhotoKey(colorName,targetView);
 if(colorPhotoCache[key])return Promise.resolve(colorPhotoCache[key]);
 if(colorPhotoRequests[key])return colorPhotoRequests[key];
 return colorPhotoRequests[key]=new Promise(resolve=>{
  const image=new Image();
  image.decoding='async';
   image.fetchPriority=priority;
  image.onload=()=>{
   delete colorPhotoRequests[key];
   colorPhotoCache[key]=image;
   resolve(image);
   if(color[0]===colorName&&view===targetView)drawBackground();
  };
  image.onerror=()=>{
   delete colorPhotoRequests[key]; // Allow retry instead of storing a failed request forever.
   resolve(null);
   if(color[0]===colorName&&view===targetView)drawBackground(true);
  };
  image.src=realPhotoPath(colorName,targetView);
 });
}
function prefetchSelectedColor(colorName,targetView=view){
 // Prioritize the photo currently visible in the studio.
 void loadRealPhoto(colorName,targetView,'high');
 // Warm lightweight WebP angles later, not all four multi-MB olive PNGs.
 if(colorName==='زيتي')return;
 let delay=350;
 for(const angle of Object.keys(ASSETS)){
  if(angle===targetView)continue;
  setTimeout(()=>{
   if(color[0]===colorName)void loadRealPhoto(colorName,angle,'low');
  },delay);
  delay+=220;
 }
}

const VIEW_NAMES={front:'الأمام',back:'الخلف',left:'الجانب 1',right:'الجانب 2'};
const SIZES={M:[60,70,58],L:[62,72,60],XL:[64,74,62],'2XL':[66,76,64],'3XL':[68,78,66]};
const COLORS=[['أبيض','#f2efeb'],['أسود','#18181a'],['زيتي','#66744a'],['برجندي','#743043'],['كحلي','#273851'],['رمادي','#83888c'],['بيج','#c9b79c'],['بني','#79543f']];
const DEFAULT_GALLERY=[{id:'g1',name:'TEKO BOLD',text:'TEKO'},{id:'g2',name:'STREET ENERGY',text:'STREET'},{id:'g3',name:'YOUR STYLE',text:'YOUR STYLE'},{id:'g4',name:'NO LIMITS',text:'NO LIMITS'}];
const PRINT_LIMITS={width:40,height:60};
const DEFAULT={price:650,discount:0,gallery:DEFAULT_GALLERY,orders:[]};
const $=id=>document.getElementById(id);
let store;try{store={...DEFAULT,...JSON.parse(localStorage.getItem('teko-store-demo')||'{}')}}catch{store={...DEFAULT}};
let view='front',color=COLORS[2],size='M',designs=[],selectedId=null,history=[],future=[],showTools=true,photoCache={},lastFile=null,dragging=null,toastTimer=null;
const canvas=$('hoodCanvas'),ctx=canvas.getContext('2d',{willReadFrequently:true}),layer=$('designLayer');
const printCanvas=$('printCanvas'),printCtx=printCanvas.getContext('2d');
function persist(){try{localStorage.setItem('teko-store-demo',JSON.stringify(store));return true}catch{notify('مساحة حفظ المتصفح امتلأت. معرض التصميمات هنا محلي ولا يستخدم Supabase؛ قلّل حجم الصور أو عددها.');return false}}
function notify(s){$('toast').textContent=s;$('toast').style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').style.display='none',3500)}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))}
function id(){return 'd'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
// V5: photo-calibrated approximation of printable parts (torso and sleeves).
// These guides are deliberately conservative; precise production calibration is still required.
const PRINT_SURFACES={
 front:[
  [[.25,.255],[.75,.255],[.77,.43],[.76,.79],[.24,.79],[.23,.44]],
  [[.17,.305],[.265,.335],[.287,.48],[.261,.68],[.266,.80],[.226,.844],[.119,.844],[.064,.786],[.065,.62],[.105,.43]],
  [[.83,.305],[.735,.335],[.713,.48],[.739,.68],[.734,.80],[.774,.844],[.881,.844],[.936,.786],[.935,.62],[.895,.43]]
 ],
 back:[
  [[.25,.265],[.75,.265],[.77,.43],[.76,.79],[.24,.79],[.23,.44]],
  [[.17,.305],[.265,.335],[.287,.48],[.261,.68],[.266,.80],[.226,.844],[.119,.844],[.064,.786],[.065,.62],[.105,.43]],
  [[.83,.305],[.735,.335],[.713,.48],[.739,.68],[.734,.80],[.774,.844],[.881,.844],[.936,.786],[.935,.62],[.895,.43]]
 ],
 left:[
  [[.435,.255],[.605,.275],[.658,.44],[.660,.63],[.613,.805],[.55,.848],[.44,.841],[.408,.748],[.419,.53]],
  [[.315,.36],[.422,.36],[.415,.53],[.408,.72],[.32,.73],[.284,.65]]
 ],
 right:[
  [[.395,.275],[.565,.255],[.581,.53],[.592,.748],[.56,.841],[.45,.848],[.387,.805],[.34,.63],[.342,.44]],
  [[.578,.36],[.685,.36],[.716,.65],[.68,.73],[.592,.72],[.585,.53]]
 ]
};
const areas={
 front:[
  {x:.284,y:.558,w:.433,h:.237,label:'الجيب الأمامي'},
  {x:.382,y:.208,w:.237,h:.051,label:'خياطة الرقبة'},
  {x:.240,y:.806,w:.520,h:.071,label:'حياكة أسفل الهودي'},
  {x:.090,y:.810,w:.170,h:.062,label:'كفة الكم'},
  {x:.740,y:.810,w:.170,h:.062,label:'كفة الكم'},
  {x:.158,y:.330,w:.124,h:.024,label:'خياطة الكتف'},
  {x:.718,y:.330,w:.124,h:.024,label:'خياطة الكتف'}
 ],
 back:[
  {x:.305,y:.080,w:.392,h:.201,label:'الكابيشو'},
  {x:.396,y:.277,w:.208,h:.067,label:'خياطة أسفل الكابيشو'},
  {x:.245,y:.807,w:.510,h:.070,label:'حياكة أسفل الهودي'},
  {x:.096,y:.811,w:.166,h:.063,label:'كفة الكم'},
  {x:.740,y:.811,w:.166,h:.063,label:'كفة الكم'}
 ],
 left:[
  {x:.403,y:.309,w:.257,h:.041,label:'خياطة أعلى الكم'},
  {x:.405,y:.822,w:.210,h:.071,label:'كفة الكم'},
  {x:.266,y:.558,w:.154,h:.196,label:'الجيب'}
 ],
 right:[
  {x:.338,y:.309,w:.259,h:.041,label:'خياطة أعلى الكم'},
  {x:.385,y:.822,w:.210,h:.071,label:'كفة الكم'},
  {x:.588,y:.558,w:.156,h:.196,label:'الجيب'}
 ]
};
function scaleW(){return .66/SIZES[size][0]}
function getBounds(d){const w=d.w*scaleW(),h=d.h*scaleW()*(1122/1402);return{x:d.x,y:d.y,w,h}}
function rotationOf(d){return Number.isFinite(d?.rotation)?d.rotation:0}
function rotatedPoint(b,r,u,v){
 const t=r*Math.PI/180,c=Math.cos(t),s=Math.sin(t),x=(u-.5)*b.w*1122,y=(v-.5)*b.h*1402;
 return [b.x+b.w/2+(x*c-y*s)/1122,b.y+b.h/2+(x*s+y*c)/1402];
}
function rotatedBox(b,r){
 if(!r)return b;
 const pts=[[0,0],[0,1],[1,0],[1,1]].map(([u,v])=>rotatedPoint(b,r,u,v));
 const x=Math.min(...pts.map(p=>p[0])),y=Math.min(...pts.map(p=>p[1]));
 return {x,y,w:Math.max(...pts.map(p=>p[0]))-x,h:Math.max(...pts.map(p=>p[1]))-y};
}
function insideSurface(b,r,poly){
 for(let i=0;i<=6;i++)for(let j=0;j<=6;j++)if(!pointInPoly(...rotatedPoint(b,r,i/6,j/6),poly))return false;
 return true;
}
function hitsZone(b,r,z){
 if(!r)return overlaps(b,z);
 const a=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>rotatedPoint(b,r,u,v));
 const q=[[z.x,z.y],[z.x+z.w,z.y],[z.x+z.w,z.y+z.h],[z.x,z.y+z.h]];
 return [[1,0],[0,1],[a[1][1]-a[0][1],a[0][0]-a[1][0]],[a[2][1]-a[1][1],a[1][0]-a[2][0]]].every(([x,y])=>{
  const p=a.map(v=>v[0]*x+v[1]*y),t=q.map(v=>v[0]*x+v[1]*y);
  return Math.min(...p)<Math.max(...t)&&Math.min(...t)<Math.max(...p);
 });
}
function textSize(d,displayWidth){const b=getBounds(d),boxW=b.w*displayWidth,boxH=b.h*displayWidth*1402/1122,chars=Array.from(d.text||'A').length;return Math.max(8,Math.min(boxH*.74,boxW/Math.max(1,chars*.62)))}
function overlaps(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function pointInPoly(x,y,polygon){
 let inside=false;
 for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const xi=polygon[i][0],yi=polygon[i][1],xj=polygon[j][0],yj=polygon[j][1];
  if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))inside=!inside;
 }
 return inside;
}
function onPrintablePart(b,targetView){
 return PRINT_SURFACES[targetView].some(poly=>{
  // Check all corners plus intermediate points so the artwork cannot cross a curved edge.
  for(let ix=0;ix<=4;ix++)for(let iy=0;iy<=4;iy++){
   if(!pointInPoly(b.x+b.w*ix/4,b.y+b.h*iy/4,poly))return false;
  }
  return true;
 });
}
function violations(d){
 const base=getBounds(d),r=rotationOf(d),b=rotatedBox(base,r);
 // Approved extra islands override ONLY their named former restriction.
 // Legacy torso/sleeve surfaces and all other stitch restrictions are preserved.
 const extraZone=r?window.TEKO_EXTRA_PRINT?.zones[d.view]?.find(z=>insideSurface(base,r,z.polygon)):window.TEKO_EXTRA_PRINT?.match(d.view,b)||null;
 const crossesHoodAndBack=d.view==='back'&&!extraZone&&
   b.y<areas.back[0].y+areas.back[0].h&&b.y+b.h>.294&&
   hitsZone(base,r,areas.back[0]);
 const result=crossesHoodAndBack?
   [{...b,label:'التصميم عابر بين قماش الكابيشو والظهر؛ انقله بالكامل لإحدى المنطقتين أو صغّره'}]:[];
 result.push(...areas[d.view].filter(zone=>hitsZone(base,r,zone)&&
   !(extraZone&&extraZone.unblocks.includes(zone.label))));
 if(!extraZone&&!(r?PRINT_SURFACES[d.view].some(poly=>insideSurface(base,r,poly)):onPrintablePart(b,d.view)))result.push({...b,label:'خارج القماش أو مساحة الطباعة المتاحة'});
 if(d.w>PRINT_LIMITS.width+.001||d.h>PRINT_LIMITS.height+.001)result.push({...b,label:'تجاوز مقاس الطباعة 40 × 60 سم'});
 return result;
}
function hasErrors(){return designs.some(d=>violations(d).length>0)}
function snapshot(){history.push(JSON.stringify(designs));if(history.length>40)history.shift();future=[]}
function current(){return designs.find(d=>d.id===selectedId)}
// Only use the uploaded photo for the chosen color and angle.
// Never fall back to olive recoloring or to a different color while an image loads.
function drawBackground(failed=false){
 const chosen=color[0]==='زيتي'?photoCache[view]:colorPhotoCache[realPhotoKey(color[0],view)];
 const loading=$('photoLoading');
 ctx.clearRect(0,0,1122,1402);
 printCtx.clearRect(0,0,1122,1402);
 if(!chosen){
  if(loading){
   loading.hidden=false;
   loading.textContent=failed
    ?'تعذر تحميل صورة '+color[0]+' — اختر اللون مرة أخرى لإعادة المحاولة'
    :'جاري تحميل صورة الهودي '+color[0]+'...';
  }
  $('photo').setAttribute('aria-busy',String(!failed));
  return;
 }
 ctx.drawImage(chosen,0,0,1122,1402);
 if(loading)loading.hidden=true;
 $('photo').setAttribute('aria-busy','false');
 scheduleInk();
}
// V6: composite print as part of the cloth, not as a flat DOM image.
const inkCache=new Map();
let inkScheduled=false;
function inkAsset(src){
 if(!src)return null;
 let cached=inkCache.get(src);
 if(!cached){
  const image=new Image();cached={image,loaded:false};inkCache.set(src,cached);
  image.onload=()=>{cached.loaded=true;scheduleInk();const d=current();if(d?.src===src)syncInkControls(d);if(d?.template==='check-eyes-photo'&&(src===d.src||src===d.onlyPhoto))window.TEKO_ONLY.sync(d,showTools)};
  image.onerror=()=>inkCache.delete(src);
  image.src=src;
 }
 return cached.loaded||cached.image.complete&&cached.image.naturalWidth?cached.image:null;
}
function artFor(d,sampling=1){
 const box=getBounds(d);
 const w=Math.max(4,Math.round(box.w*1122*sampling)),h=Math.max(4,Math.round(box.h*1402*sampling));
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const p=c.getContext('2d');
 if(d.kind==='image'){
  const im=inkAsset(d.src);if(!im)return null;
  p.drawImage(im,0,0,w,h);
 }else{
  p.fillStyle=d.color||'#ffffff';
  p.textAlign='center';p.textBaseline='middle';
  p.direction=/[\u0600-\u06FF]/.test(d.text||'')?'rtl':'ltr';
  p.font=(Number(d.fontWeight)||900)+' '+Math.round(textSize(d,1122)*(Number(d.fontScale)||1)*sampling)+'px "'+(d.font||'Impact')+'",Arial,sans-serif';
  p.fillText(d.text||'',w*.5,h*.5,w*.97);
 }
 return c;
}
const heartAsset='assets/design-gallery/001-25-10-2026.png';
const heartPreview='assets/templates/heart-initial.webp';
const dateHeartAsset='assets/design-gallery/heart-date.png';
const defaultHeartDate='22/3/2000';
function hasInitial(d){return (d?.src===heartAsset||d?.src===dateHeartAsset)&&typeof d.initials==='string';}
const heartFonts=new Map();
function loadInitialFont(src=heartAsset){
 if(!heartFonts.has(src)){
  const dateHeart=src===dateHeartAsset;
  const font=new FontFace(dateHeart?'TekoArial':'TekoMagneto',dateHeart?'url("assets/templates/heart-arial-bold.woff")':'url("assets/templates/magneto-initials.woff")');
  const promise=font.load().then(loaded=>{
   document.fonts.add(loaded);scheduleInk();
  }).catch(error=>{heartFonts.delete(src);throw error;});
  heartFonts.set(src,{font,promise});
 }
 return heartFonts.get(src).promise;
}
function heartDetails(d){
 const inks=Object.fromEntries(inkFields.filter(k=>d[k]).map(k=>[k,d[k]]));
 if(window.TEKO_ONLY.active(d))return {...inks,template:d.template,caption:d.caption??window.TEKO_ONLY.defaultCaption(d),customPhoto:!!d.onlyPhoto,freeCrop:!!d.freeCrop,zoom:d.zoom||1,panX:d.panX??50,panY:d.panY??50};
 if(!hasInitial(d))return d.inkMap?{inkMap:{...d.inkMap}}:{};
 const data={...inks,initials:d.initials,initialSize:d.initialSize,font:'Magneto Bold'};
 if(d.src===dateHeartAsset)Object.assign(data,{font:'Arial Bold',separator:d.separator,date:d.hideDate?'':d.heartDate});
 return data;
}
function drawFittedText(ctx,text,x,y,width,height,size,ink){
 if(!text)return;
 ctx.save();ctx.font='160px TekoArial';ctx.fillStyle=ink||'#fff';
 const m=ctx.measureText(text);
 const scale=Math.min(width/Math.max(1,m.actualBoundingBoxLeft+m.actualBoundingBoxRight),height/Math.max(1,m.actualBoundingBoxAscent+m.actualBoundingBoxDescent))*size;
 ctx.translate(x,y);ctx.scale(scale,scale);
 ctx.fillText(text,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
 ctx.restore();
}
// Use the full opening between the two vessels for paired initials.
function drawHeartPair(ctx,letters,separator,size,ink){
 ctx.save();ctx.font='160px TekoArial';ctx.fillStyle=ink||'#fff';
 const glyphs=[letters[0],separator,letters[1]].map((ch,i)=>{
  const m=ctx.measureText(ch),factor=i===1 ? .62 : 1;
  return {ch,m,factor,w:(m.actualBoundingBoxLeft+m.actualBoundingBoxRight)*factor,
   h:(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)*factor};
 });
 const gap=7,width=glyphs.reduce((w,g)=>w+g.w,2*gap);
 const scale=Math.min(216/width,110/Math.max(...glyphs.map(g=>g.h)))*size;
 ctx.translate(456,441);ctx.scale(scale,scale);
 let left=-width/2;
 for(const g of glyphs){
  ctx.save();ctx.translate(left,0);ctx.scale(g.factor,g.factor);
  ctx.fillText(g.ch,g.m.actualBoundingBoxLeft,(g.m.actualBoundingBoxAscent-g.m.actualBoundingBoxDescent)/2);
  ctx.restore();left+=g.w+gap;
 }
 ctx.restore();
}
const initialArtCache=new WeakMap();
const inkFields=['checkFill','heartInk','captionInk','headingInk','letterInk','dateInk'];
function heartArt(d,image){
 if(heartFonts.get(d.src)?.font.status!=='loaded'){loadInitialFont(d.src).catch(()=>notify('تعذر تحميل خط الحروف'));return image;}
 const cached=initialArtCache.get(d);
 const colors=[d.heartInk,d.letterInk,d.dateInk].join();
 if(cached&&cached.colors===colors&&cached.text===d.initials&&cached.size===d.initialSize&&cached.separator===d.separator&&cached.date===d.heartDate&&cached.hidden===d.hideDate)return cached.art;
 const art=document.createElement('canvas');art.width=image.naturalWidth;art.height=image.naturalHeight;
 const p=art.getContext('2d');p.drawImage(image,0,0);
 window.TEKO_ONLY.tint(p,d.heartInk,0,0,art.width,d.src===dateHeartAsset?800:art.height);
 if(d.src===dateHeartAsset){
  // Restore the separate, embedded default letter before applying its own ink.
  p.clearRect(380,384,123,114);p.drawImage(image,380,384,123,114,380,384,123,114);
  const separateLetter=d.initials!=='A'||d.initialSize!==100;
  if(d.initials!=='A'||d.initialSize!==100){
   p.clearRect(380,384,123,114);
   const letters=Array.from(d.initials);
   if(letters.length===2)drawHeartPair(p,letters,d.separator,d.initialSize/100,d.letterInk);
   else drawFittedText(p,d.initials,441.5,441,123,114,d.initialSize/100,d.letterInk);
  }
  if(d.letterInk&&!separateLetter)window.TEKO_ONLY.tint(p,d.letterInk,380,384,123,114);
  if(d.hideDate||d.heartDate!==defaultHeartDate){
   p.clearRect(0,800,art.width,art.height-800);
   if(!d.hideDate)drawFittedText(p,d.heartDate,279,852,art.width*.91,65,1);
  }
  window.TEKO_ONLY.tint(p,d.dateInk,0,800,art.width,art.height-800);
  initialArtCache.set(d,{colors,text:d.initials,size:d.initialSize,separator:d.separator,date:d.heartDate,hidden:d.hideDate,art});
  return art;
 }
 p.font='180px TekoMagneto';p.fillStyle=d.letterInk||'#fff';
 const m=p.measureText(d.initials);
 // Match the lettering box measured on the supplied 680 x 772 reference.
 const w=m.actualBoundingBoxLeft+m.actualBoundingBoxRight;
 const h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
 const reference=p.measureText('A');
 const sx=277/(reference.actualBoundingBoxLeft+reference.actualBoundingBoxRight);
 const sy=146/(reference.actualBoundingBoxAscent+reference.actualBoundingBoxDescent);
 const scale=Math.min(1,277/Math.max(1,w*sx),146/Math.max(1,h*sy))*d.initialSize/100;
 p.translate(313.5,370);p.scale(sx*scale,sy*scale);
 p.fillText(d.initials,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
 initialArtCache.set(d,{colors,text:d.initials,size:d.initialSize,art});return art;
}
function drawInk(target,photo,targetView,quality,density=1){
 const sampling=Math.min(3,Math.max(1.5,density*1.5));
 for(const d of designs.filter(item=>item.view===targetView)){
  const art=d.kind==='image'?inkAsset(d.src):artFor(d,sampling);
  if(!art)continue;
  let source=hasInitial(d)?heartArt(d,art):art;
  if(window.TEKO_ONLY.active(d))source=window.TEKO_ONLY.art(d,art,d.onlyPhoto?inkAsset(d.onlyPhoto):null);
  else if(!hasInitial(d)&&d.kind==='image'&&d.inkMap)source=window.TEKO_INKS.art(d,art);
  const base=getBounds(d),r=rotationOf(d),box=rotatedBox(base,r);
  if(r){
   const c=document.createElement('canvas');
   c.width=Math.max(1,Math.ceil(box.w*1122*sampling));c.height=Math.max(1,Math.ceil(box.h*1402*sampling));
   const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';
   ctx.scale(c.width/(box.w*1122),c.height/(box.h*1402));
   ctx.translate(box.w*561,box.h*701);ctx.rotate(r*Math.PI/180);
   ctx.drawImage(source,-base.w*561,-base.h*701,base.w*1122,base.h*1402);
   source=c;
  }
  window.TEKO_FABRIC.print(target,photo,source,box,quality,density);
 }
}
function editorInkWidth(cssWidth,pixelRatio){
 return Math.min(2244,Math.max(1122,Math.ceil(cssWidth*(pixelRatio||1))));
}
function paintInk(){
 const displayWidth=printCanvas.getBoundingClientRect().width;
 if(!displayWidth)return;
 const w=editorInkWidth(displayWidth,window.devicePixelRatio),h=Math.round(w*1402/1122);
 if(printCanvas.width!==w||printCanvas.height!==h){printCanvas.width=w;printCanvas.height=h;}
 printCtx.setTransform(w/1122,0,0,h/1402,0,0);
 printCtx.clearRect(0,0,1122,1402);
 if(!(color[0]==='زيتي'?photoCache[view]:colorPhotoCache[realPhotoKey(color[0],view)]))return;
 drawInk(printCtx,canvas,view,!dragging&&!nearGesture,w/1122);
}
function scheduleInk(){
 if(inkScheduled)return;inkScheduled=true;
 requestAnimationFrame(()=>{inkScheduled=false;paintInk()});
}
if('ResizeObserver' in window)new ResizeObserver(scheduleInk).observe($('photo'));
window.addEventListener('resize',scheduleInk);
function hex(h){h=h.slice(1);return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]}
function loadOlivePhoto(targetView,priority='auto'){
 if(photoCache[targetView])return Promise.resolve(photoCache[targetView]);
 if(olivePhotoRequests[targetView])return olivePhotoRequests[targetView];
 // Original PNG is unchanged; no recoloring or replacement of fabric details.
 const path=(window.TEKO_HOODIE_IMAGES&&window.TEKO_HOODIE_IMAGES[targetView])||ASSETS[targetView];
 if(!path)return Promise.resolve(null);
 olivePhotoRequests[targetView]=new Promise(resolve=>{
  const im=new Image();
  im.decoding='async';
  im.fetchPriority=priority;
  im.onload=()=>{
   delete olivePhotoRequests[targetView];
   photoCache[targetView]=im;
   resolve(im);
   if(color[0]==='زيتي'&&view===targetView)drawBackground();
  };
  im.onerror=()=>{
   delete olivePhotoRequests[targetView];
   resolve(null);
   if(color[0]==='زيتي'&&view===targetView)drawBackground(true);
  };
  im.src=path;
 });
 return olivePhotoRequests[targetView];
}
function loadImages(){
 // Avoid downloading ~11 MB of olive hoodie photos all at initial page load.
 const warm=()=>prefetchSelectedColor(color[0],view);
 if(location.hash.startsWith('#studio'))warm();
 else if('requestIdleCallback' in window)
  requestIdleCallback(warm,{timeout:2800});
 else setTimeout(warm,1800);
 window.addEventListener('hashchange',()=>{
  if(location.hash.startsWith('#studio'))warm();
 });
}
function renderColors(){window.TEKO_DRAFT?.changed();$('colors').innerHTML=COLORS.map((c,i)=>`<button class="swatch ${color[0]===c[0]?'selected':''}" data-color="${i}"><i style="background:${c[1]}"></i>${c[0]}</button>`).join('')}
function renderSizes(){$('sizes').innerHTML=Object.keys(SIZES).map(s=>`<button class="chip ${s===size?'selected':''}" data-size="${s}">${s}</button>`).join('');let q=SIZES[size];$('sizeInfo').textContent=`عرض الصدر ${q[0]} سم · طول الهودي ${q[1]} سم · طول الكم ${q[2]} سم`}
// Public catalog entries join the original local demo library without
// modifying browser-stored designs, cart data, or saved customer drafts.
function availableGallery(){
 const publicItems=Array.isArray(window.TEKO_GALLERY_ITEMS)?window.TEKO_GALLERY_ITEMS:[];
 const publicIds=new Set(publicItems.map(item=>item.id));
 return [...publicItems,...store.gallery.filter(item=>!publicIds.has(item.id)&&!window.TEKO_GALLERY_REMOVED?.has(item.id)&&(window.TEKO_GALLERY_REMOVED||!DEFAULT_GALLERY.some(g=>g.id===item.id)))];
}
function renderGallery(){
 $('gallery').innerHTML=availableGallery().map(g=>{
  const name=String(g.title||g.name||'تصميم');
  const preview=g.src?`<img alt="" loading="lazy" src="${escapeHTML(g.src===heartAsset?heartPreview:g.src)}">`:
    `<span>${escapeHTML(g.text||name)}</span>`;
  return `<div class="gitem"><div class="gpreview">${preview}</div><button data-gallery="${escapeHTML(g.id)}">+ أضف ${escapeHTML(name)}</button></div>`;
 }).join('');
}
function addDesign(d){
 snapshot();
 const aspect=Number(d.ratio)>0&&Number.isFinite(Number(d.ratio))?Number(d.ratio):1.5;
 const sleeve=view==='left'||view==='right',w=sleeve?11:15,h=Math.min(PRINT_LIMITS.height,w/aspect);
 const newItem={
  id:id(),view,kind:d.kind||'image',src:d.src||null,
  sourceName:d.sourceName||'تصميم',text:d.text||'',font:d.font||'Impact',fontWeight:Number(d.fontWeight)||900,fontScale:Number(d.fontScale)||1,color:d.color||'#ffffff',
  x:sleeve?.435:.425,y:sleeve?.415:.355,w,h,ratio:aspect,keepRatio:true
 };
 if(newItem.kind==='text')newItem.initialInk=newItem.color;
 if(window.TEKO_ONLY.accepts(d.template))newItem.template=d.template;
 if(d.src===dateHeartAsset)Object.assign(newItem,{heartDate:defaultHeartDate,hideDate:false,separator:'&'});
 if(d.src===heartAsset||d.src===dateHeartAsset){newItem.initials='A';newItem.initialSize=100;}
 designs.push(newItem);
 selectedId=newItem.id;
 renderAll();
 notify('تمت إضافة التصميم؛ حرّكه بالسحب أو حدّد مقاسه بالسنتيمتر');
}
// Shared entrypoint for the public catalog and original editor sidebar.
// Adds to the existing draft; never deletes edits or alters cart/checkout.
window.TEKO_GALLERY_USE=async galleryItem=>{
 if(!galleryItem||typeof galleryItem!=='object')return false;
 const label=String(galleryItem.title||galleryItem.name||'تصميم').slice(0,80);
 if(galleryItem.kind==='image'||galleryItem.src){
  const src=String(galleryItem.src||'');
  if(!src)return false;
  if(src===heartAsset||src===dateHeartAsset)await loadInitialFont(src);
  const image=await loadAsset(src);
  addDesign({kind:'image',template:window.TEKO_ONLY.accepts(galleryItem.id)?galleryItem.id:undefined,src,sourceName:label,ratio:image.naturalWidth/image.naturalHeight});
 }else{
  addDesign({kind:'text',text:String(galleryItem.text||label),
   font:galleryItem.font||'Impact',color:galleryItem.color||'#ffffff',sourceName:label});
 }
 return true;
};
window.addEventListener('teko-gallery-updated',renderGallery);
function renderDesigns(){
 window.TEKO_DRAFT?.changed();
 layer.innerHTML='';
 designs.filter(d=>d.view===view).forEach(d=>{
  const b=getBounds(d),el=document.createElement('div');
  el.className='design'+(selectedId===d.id&&showTools?' selected':'');
  el.dataset.id=d.id;el.style.direction='ltr';el.style.transformOrigin='center';el.style.transform='rotate('+rotationOf(d)+'deg)';
  el.setAttribute('aria-label','تحريك تصميم '+(d.sourceName||d.text||''));
  el.style.left=(b.x*100)+'%';el.style.top=(b.y*100)+'%';
  el.style.width=(b.w*100)+'%';el.style.height=(b.h*100)+'%';
  if(!showTools)el.style.pointerEvents='none';
  const handle=document.createElement('span');handle.className='resize';el.appendChild(handle);
  const remove=document.createElement('button');remove.type='button';remove.className='delete-design';
  remove.dataset.deleteId=d.id;remove.title='حذف العنصر';remove.textContent='×';
  remove.setAttribute('aria-label','حذف '+(d.sourceName||d.text||'التصميم'));
  el.appendChild(remove);layer.appendChild(el);
 });
 renderZones();renderEditTools();renderQuickDock();scheduleInk();
}
let showAdditionalZoneGuides=false;
function renderZones(){
 const container=$('zones');container.innerHTML='';container.style.pointerEvents='none';
 if(showTools&&showAdditionalZoneGuides&&window.TEKO_EXTRA_PRINT){
  const svgNS='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(svgNS,'svg');
  svg.classList.add('additional-zone-guides');
  svg.setAttribute('viewBox','0 0 1000 1000');
  svg.setAttribute('preserveAspectRatio','none');
  svg.setAttribute('aria-hidden','true');
  for(const zone of (window.TEKO_EXTRA_PRINT.zones[view]||[])){
   const polygon=document.createElementNS(svgNS,'polygon');
   polygon.setAttribute('points',zone.polygon.map(([x,y])=>(x*1000)+','+(y*1000)).join(' '));
   const title=document.createElementNS(svgNS,'title');
   title.textContent=zone.label;
   polygon.appendChild(title);
   svg.appendChild(polygon);
  }
  container.appendChild(svg);
 }
 // Show the exact artwork that needs moving/resizing, not the entire old
 // prohibited zone (which made a large red rectangle obscure the hood).
 const currentErrors=showTools?designs.filter(d=>d.view===view)
   .map(d=>({bounds:rotatedBox(getBounds(d),rotationOf(d)),issue:violations(d)[0]}))
   .filter(item=>item.issue):[];
 for(const {bounds,issue} of currentErrors){
  const box=document.createElement('div');
  box.className='invalid-outline';
  box.title=issue.label;
  box.style.left=(bounds.x*100)+'%';box.style.top=(bounds.y*100)+'%';
  box.style.width=(bounds.w*100)+'%';box.style.height=(bounds.h*100)+'%';
  container.appendChild(box);
 }
 const invalidDesign=designs.find(d=>violations(d).length);
 const validation=$('validation');
 if(invalidDesign){
  const issue=violations(invalidDesign)[0];
  validation.className='notice danger';
  validation.textContent='⚠ '+VIEW_NAMES[invalidDesign.view]+' — '+issue.label+'. حرّك التصميم أو صغّره حتى يختفي الخط الأحمر، وبعدها تقدر تكمل الطلب.';
 }else{
  validation.className='notice';
  validation.textContent='اسحب التصميم على المساحات المعتادة أو المناطق الخمس الجديدة بالكابيشو والصدر والجيب الأمامي وأعلى الظهر. الخياطة والأطراف خارج المناطق المحددة تظل ممنوعة؛ وقت التعارض يظهر خط أحمر.';
 }
 $('whatsappBtn').disabled=$('downloadBtn').disabled=Boolean(invalidDesign);
}
$('additionalPrintZonesBtn')?.addEventListener('click',()=>{
 showAdditionalZoneGuides=!showAdditionalZoneGuides;
 $('additionalPrintZonesBtn').setAttribute('aria-pressed',String(showAdditionalZoneGuides));
 $('additionalPrintZonesBtn').textContent=showAdditionalZoneGuides?'إخفاء المناطق الجديدة':'إظهار المناطق الجديدة';
 renderZones();
});
function syncInkControls(d){
 const check=d?.template==='check-eyes-photo',only=d?.template==='only-you-photo',heart=hasInitial(d);
 $('templateInks').hidden=!showTools||!d;
 const text=d?.kind==='text',generic=d?.kind==='image'&&!check&&!only&&!heart;
 $('generalTextInk').parentElement.hidden=!text;
 if(text)$('generalTextInk').value=d.color||'#ffffff';
 const box=$('generalInkList');box.hidden=!generic;
 if(generic){
  const im=inkAsset(d.src),colors=im?window.TEKO_INKS.palette(im):[];
  const signature=JSON.stringify([d.id,colors]);
  if(box.dataset.signature!==signature){
   box.dataset.signature=signature;box.replaceChildren();
   const hint=document.createElement('small');hint.textContent=im?'اختار اللون اللي عايز تغيّره من ألوان الرسمة.':'جاري قراءة ألوان التصميم…';box.append(hint);
   for(const h of colors){const label=document.createElement('label');label.style.cssText='display:inline-flex;align-items:center;gap:4px;margin:6px';
    const chip=document.createElement('span');chip.style.cssText='width:16px;height:16px;border-radius:50%;border:1px solid #999;background:'+h;
    const input=document.createElement('input');input.type='color';input.dataset.original=h;input.setAttribute('aria-label','تغيير اللون '+h);
    label.append(chip,input);box.append(label);}
  }
  box.querySelectorAll('[data-original]').forEach(el=>el.value=d.inkMap?.[el.dataset.original]||el.dataset.original);
 }

 const visible={checkFill:check,heartInk:check||heart,letterInk:heart,dateInk:heart&&d.src===dateHeartAsset,captionInk:check||only,headingInk:only};
 for(const key of inkFields){
  const el=$(key);el.parentElement.hidden=!visible[key];
  if(visible[key])el.value=d[key]||(key==='heartInk'&&check?'#e94128':'#ffffff');
 }
}
$('generalInkList').addEventListener('change',e=>{
 const d=current(),h=e.target.dataset.original;if(!d||!h)return;snapshot();
 const map={...d.inkMap,[h]:e.target.value};if(h===e.target.value)delete map[h];
 if(Object.keys(map).length)d.inkMap=map;else delete d.inkMap;renderDesigns();
});
$('generalTextInk').addEventListener('input',e=>{const d=current();if(d?.kind!=='text')return;
 if(!d.initialInk)d.initialInk=d.color||'#ffffff';snapshot();d.color=e.target.value;renderDesigns();
});
$('resetSelectedInks').addEventListener('click',()=>{
 const d=current();if(!d)return;snapshot();
 for(const k of inkFields)delete d[k];delete d.inkMap;if(d.kind==='text')d.color=d.initialInk||'#ffffff';renderDesigns();
});
for(const key of inkFields){
 const field=$(key);let session=null;
 field.addEventListener('input',()=>{const d=current();if(!d)return;if(d!==session){snapshot();session=d;}
  d[key]=field.value;renderDesigns();
 });
 for(const event of ['change','blur'])field.addEventListener(event,()=>{session=null;});
}
function renderEditTools(){
 const d=current(),selected=!!d,textSelected=!!d&&d.kind==='text';
 syncInkControls(d);window.TEKO_ONLY.sync(d,showTools);
 const dated=hasInitial(d)&&d.src===dateHeartAsset;
 $('dateHeartTools').hidden=!dated;
 if(dated){
  $('heartSeparator').value=d.separator;
  $('heartDate').value=d.heartDate;
  $('heartDate').disabled=d.hideDate;
  $('toggleHeartDate').textContent=d.hideDate?'إظهار التاريخ':'إزالة التاريخ';
 }
 $('heartInitialTools').hidden=!hasInitial(d)||!showTools;
 if(hasInitial(d)){
  $('heartInitials').value=d.initials;
  $('heartInitialSize').value=d.initialSize;
  $('heartSizeValue').textContent=d.initialSize+'%';
 }
 $('designAngle').disabled=!selected;$('angleReset').disabled=!selected||!rotationOf(d);
 $('designAngle').value=rotationOf(d);$('angleValue').textContent=rotationOf(d)+'°';
 $('editTools').style.opacity=selected?'1':'.5';
 for(const name of ['designWidth','designHeight','removeSelected','lockRatio','duplicateSelected','bringFront','sendBack'])$(name).disabled=!selected;
 $('designWidth').value=selected?Number(d.w.toFixed(1)):'';
 $('designHeight').value=selected?Number(d.h.toFixed(1)):'';
 $('lockRatio').textContent=selected&&d.keepRatio===false?'🔓 تعديل حر':'🔒 تناسب الأبعاد';
 $('selectedLabel').textContent=selected?
  'المختار: '+(d.sourceName||d.text)+' — '+VIEW_NAMES[d.view]+' · '+d.w.toFixed(1)+' × '+d.h.toFixed(1)+' سم'
  :'اختار تصميمًا للتحكم فيه.';
 $('selectedTextTools').hidden=!textSelected;
 if(textSelected){
  $('selectedTextContent').value=d.text||'';
  $('selectedFont').value=d.font||'Impact';
  $('selectedTextColor').value=d.color||'#ffffff';
  $('selectedFontWeight').value=String(d.fontWeight||900);
  const percent=Math.round((Number(d.fontScale)||1)*100);
  $('selectedFontScale').value=String(percent);
  $('selectedFontScaleValue').textContent=percent+'%';
 }
 $('clearDesigns').disabled=designs.length===0;
}
let angleSession=null;
$('designAngle').addEventListener('input',e=>{
 const d=current();if(!d)return;
 if(angleSession!==d){snapshot();angleSession=d;}
 d.rotation=Number(e.target.value);renderDesigns();
});
for(const event of ['change','blur','pointercancel'])$('designAngle').addEventListener(event,()=>{angleSession=null;});
$('angleReset').addEventListener('click',()=>{const d=current();if(d&&rotationOf(d)){snapshot();d.rotation=0;renderDesigns();}});
for(const id of ['heartInitials','heartInitialSize']){
 const field=$(id);
 field.addEventListener('focus',()=>{if(hasInitial(current()))snapshot();});
 field.addEventListener('input',()=>{
  const d=current();if(!hasInitial(d))return;
  if(id==='heartInitials'){
   field.value=field.value.replace(/[^a-z]/gi,'').slice(0,2);
   d.initials=field.value;
  }else{
   d.initialSize=Number(field.value);
   $('heartSizeValue').textContent=d.initialSize+'%';
  }
  scheduleInk();window.TEKO_DRAFT?.changed();
 });
}
$('heartSeparator').addEventListener('change',event=>{
 const d=current();if(d?.src!==dateHeartAsset)return;
 snapshot();d.separator=event.target.value;scheduleInk();window.TEKO_DRAFT?.changed();
});
$('heartDate').addEventListener('focus',()=>snapshot());
$('heartDate').addEventListener('input',event=>{
 const d=current();if(d?.src!==dateHeartAsset)return;
 d.heartDate=event.target.value;scheduleInk();window.TEKO_DRAFT?.changed();
});
$('toggleHeartDate').addEventListener('click',()=>{
 const d=current();if(d?.src!==dateHeartAsset)return;
 snapshot();d.hideDate=!d.hideDate;renderDesigns();
});
function price(){return Math.round(store.price*(1-store.discount/100))}
function renderPrice(){$('unitPrice').textContent=price().toLocaleString('ar-EG')+' ج.م';$('originalPrice').textContent=store.discount>0?`بدلًا من ${store.price} جنيه · خصم ${store.discount}%`:'';$('adminPrice').value=store.price;$('adminDiscount').value=store.discount;renderSummary()}
function renderSummary(){const qty=Math.max(1,parseInt($('quantity').value)||1),amount=TekoQuote.quote(qty*price()).total;$('summary').innerHTML=`<div><span>المنتج</span><b>هودي Oversize</b></div><div><span>اللون</span><b>${color[0]}</b></div><div><span>مقاس الهودي</span><b>${size}</b></div><div><span>الكمية</span><b>${qty}</b></div><div><span>عناصر الطباعة</span><b>${designs.length}</b></div>${TekoQuote.applied?'<div>'+TekoQuote.line(qty*price())+'</div>':''}<hr style="border:0;border-top:1px solid #e5e5e8"><div><span>الإجمالي قبل الشحن</span><b style="color:#d8172a;font-size:16px">${amount.toLocaleString('ar-EG')} ج.م</b></div>`;window.TEKO_CART?.updateCheckoutSummary?.()}
function renderAll(){renderColors();renderSizes();renderDesigns();renderSummary();}
function selectView(v){view=v;selectedId=null;document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('on',b.dataset.view===view));drawBackground();prefetchSelectedColor(color[0],v);renderDesigns()}
function clampPrintSize(d,w,h){
 w=Math.max(2,Number(w)||2);h=Math.max(2,Number(h)||2);
 if(d.keepRatio===false){return {w:Math.min(PRINT_LIMITS.width,w),h:Math.min(PRINT_LIMITS.height,h)};}
 const scale=Math.min(1,PRINT_LIMITS.width/w,PRINT_LIMITS.height/h);
 return {w:w*scale,h:h*scale};
}
function applyMeasure(axis,n){const d=current();if(!d)return;
 const requested=Number(n)||2;const input=Math.max(2,requested);
 snapshot();let w=axis==='w'?input:d.w,h=axis==='h'?input:d.h;
 if(d.keepRatio!==false){if(axis==='w')h=w/d.ratio;else w=h*d.ratio;}
 const result=clampPrintSize(d,w,h);d.w=+result.w.toFixed(2);d.h=+result.h.toFixed(2);
 if(Math.abs(d.w-w)>.02||Math.abs(d.h-h)>.02)notify('الحد الأقصى للطباعة 40 سم عرض × 60 سم ارتفاع مع الحفاظ على تناسب الأبعاد');
 renderDesigns();renderSummary();
}
// DOM events
$('colors').addEventListener('click',e=>{const b=e.target.closest('[data-color]');if(!b)return;color=COLORS[+b.dataset.color];renderColors();drawBackground();prefetchSelectedColor(color[0]);renderSummary()});
$('sizes').addEventListener('click',e=>{const b=e.target.closest('[data-size]');if(!b)return;size=b.dataset.size;renderSizes();renderDesigns();renderSummary()});
$('viewButtons').addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(b)selectView(b.dataset.view)});
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',t===b));for(const name of ['Gallery','Upload','Text'])$('tab'+name).hidden=(name.toLowerCase()!==b.dataset.tab)}));
$('gallery').addEventListener('click',e=>{
 const button=e.target.closest('[data-gallery]');if(!button)return;
 const item=availableGallery().find(x=>x.id===button.dataset.gallery);
 if(!item)return;
 button.disabled=true;
 window.TEKO_GALLERY_USE(item).catch(()=>notify('تعذر تحميل التصميم'))
  .finally(()=>{button.disabled=false});
});
function fileData(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)})}
$('uploadFile').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;if(f.size>6*1024*1024){notify('حجم الملف كبير. الحد التجريبي 6 ميجابايت');return}lastFile=f;const src=await fileData(f);try{const im=await loadAsset(src);addDesign({kind:'image',src,sourceName:f.name,ratio:im.naturalWidth/im.naturalHeight});}catch{notify('ملف الصورة غير صالح')}e.target.value=''});
$('addText').addEventListener('click',()=>{const text=$('textContent').value.trim();if(!text){notify('اكتب الجملة أولًا');return}addDesign({kind:'text',text,font:$('font').value,color:$('textColor').value,sourceName:'كتابة: '+text.slice(0,25)})});
$('designWidth').addEventListener('change',e=>applyMeasure('w',e.target.value));$('designHeight').addEventListener('change',e=>applyMeasure('h',e.target.value));
$('lockRatio').addEventListener('click',()=>{const d=current();if(!d)return;d.keepRatio=d.keepRatio===false;d.ratio=d.w/d.h;window.TEKO_DRAFT?.changed();$('lockRatio').textContent=d.keepRatio?'🔒 تناسب الأبعاد':'🔓 تعديل حر';notify(d.keepRatio?'تم قفل تناسب الأبعاد':'تم فتح تناسب الأبعاد')});
function deleteDesign(designId){
 if(!designs.some(d=>d.id===designId))return;
 snapshot();
 designs=designs.filter(d=>d.id!==designId);
 if(selectedId===designId)selectedId=null;
 renderAll();notify('تم حذف العنصر. يمكنك التراجع عن الحذف.');
}
$('removeSelected').addEventListener('click',()=>{if(current())deleteDesign(selectedId)});
layer.addEventListener('click',e=>{
 const button=e.target.closest('.delete-design');
 if(!button)return;
 e.preventDefault();e.stopPropagation();
 deleteDesign(button.dataset.deleteId);
});
$('duplicateSelected').addEventListener('click',()=>{
 const d=current();if(!d)return;
 snapshot();
 const copy={...d,id:id(),x:Math.min(.91,d.x+.025),y:Math.min(.91,d.y+.025)};
 designs.push(copy);selectedId=copy.id;renderAll();notify('تم نسخ العنصر');
});
$('bringFront').addEventListener('click',()=>{
 const d=current();if(!d)return;
 const index=designs.indexOf(d);
 if(index===designs.length-1)return;
 snapshot();designs.splice(index,1);designs.push(d);renderAll();
});
$('sendBack').addEventListener('click',()=>{
 const d=current();if(!d)return;
 const index=designs.indexOf(d);
 if(index===0)return;
 snapshot();designs.splice(index,1);designs.unshift(d);renderAll();
});
$('clearDesigns').addEventListener('click',()=>{
 if(!designs.length)return;
 if(!window.confirm('مسح كل التصميمات والكتابة من زوايا الهودي الأربع؟ تقدر تتراجع بعد المسح.'))return;
 snapshot();designs=[];selectedId=null;renderAll();notify('تم مسح التصميمات كلها. التراجع متاح.');
});
// Only the selected text is edited. Newly added text continues to use the text tab defaults.
let editSession=null;
function applyTextSetting(prop,value){
 const d=current();if(!d||d.kind!=='text')return;
 if(prop==='text'&&!(value||'').trim())return;
 const key=d.id+':'+prop;
 if(editSession!==key){snapshot();editSession=key}
 d[prop]=value;
 if(prop==='text')d.sourceName='كتابة: '+value.slice(0,25);
 if(prop==='font'){$('selectedFont').value=value;$('font').value=value}
 if(prop==='color'){$('selectedTextColor').value=value;$('textColor').value=value}
 if(prop==='fontScale'){$('selectedFontScaleValue').textContent=Math.round(value*100)+'%'}
 if(prop==='text')$('selectedLabel').textContent='المختار: '+d.sourceName+' — '+VIEW_NAMES[d.view];
 scheduleInk();window.TEKO_DRAFT?.changed();
}
function bindTextInput(id,property,convert){
 const element=$(id);
 element.addEventListener('input',e=>applyTextSetting(property,convert?convert(e.target.value):e.target.value));
 element.addEventListener('change',()=>{editSession=null});
 element.addEventListener('blur',()=>{editSession=null});
}
bindTextInput('selectedTextContent','text');
bindTextInput('selectedFont','font');
bindTextInput('font','font');
bindTextInput('selectedTextColor','color');
bindTextInput('textColor','color');
bindTextInput('selectedFontWeight','fontWeight',value=>Number(value));
bindTextInput('selectedFontScale','fontScale',value=>Number(value)/100);
if(document.fonts)document.fonts.ready.then(scheduleInk).catch(()=>{});
$('undoBtn').addEventListener('click',()=>{if(!history.length)return;future.push(JSON.stringify(designs));designs=JSON.parse(history.pop());selectedId=null;renderAll()});$('redoBtn').addEventListener('click',()=>{if(!future.length)return;history.push(JSON.stringify(designs));designs=JSON.parse(future.pop());selectedId=null;renderAll()});
function toggleCleanPreview(){
 showTools=!showTools;
 selectedId=null;
 $('previewBtn').textContent=showTools?'معاينة نهائية بدون إطار':'إظهار أدوات التحديد';
 const quick=$('cleanPreviewBtn');
 if(quick)quick.textContent=showTools?'معاينة بدون إطار':'العودة للتعديل';
 renderDesigns();
}
$('previewBtn').addEventListener('click',toggleCleanPreview);
if($('cleanPreviewBtn'))$('cleanPreviewBtn').addEventListener('click',toggleCleanPreview);
$('quantity').addEventListener('input',()=>{renderSummary();window.TEKO_DRAFT?.changed()});
// V9: compact three-dot menu follows the selected object without replacing the full side controls.
let quickMenuOpen=false,quickMenuSelected=null;
let nearGesture=null;
function sizeLimits(d){
 const ratio=d.h/d.w,max=Math.min(PRINT_LIMITS.width,PRINT_LIMITS.height/ratio);
 return {min:Math.min(max,d.w,Math.max(2,2/ratio)),max};
}
function scaleAroundCenter(d,width){
 const b=getBounds(d),factor=width/d.w;
 d.w=width;d.h*=factor;
 d.x+=b.w*(1-factor)/2;d.y+=b.h*(1-factor)/2;
}
function syncAdjust(d){
 const range=$('nearSize'),limit=sizeLimits(d);
 range.min=limit.min;range.max=limit.max;range.value=d.w;
 $('nearSizeValue').textContent=d.w.toFixed(1)+' سم';
 range.setAttribute('aria-valuetext','عرض '+d.w.toFixed(1)+' وارتفاع '+d.h.toFixed(1)+' سم');
 $('nearAngle').value=rotationOf(d);$('nearAngleValue').textContent=rotationOf(d)+'°';
}
function placeAdjust(w,h,box,width,height){
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const bottom=(box.y+box.h)*h,top=box.y*h;
 const above=top-12-height,below=bottom+12;
 return {x:clamp((box.x+box.w/2)*w-width/2,4,w-width-4),
  y:clamp(below+height<=h-4?below:above>=4?above:(top>h-bottom?above:below),4,h-height-4)};
}
function positionQuickDock(){
 const d=current(),dock=$('quickDesignDock'),menu=$('quickDesignMenu');
 if(!d||dock.hidden||nearGesture)return;
 const w=layer.clientWidth,h=layer.clientHeight;
 if(!w||!h)return;
 const bar=$('designAdjust'),width=Math.min(276,w-8);bar.style.width=width+'px';
 const height=bar.offsetHeight;
 const {x,y}=placeAdjust(w,h,rotatedBox(getBounds(d),rotationOf(d)),width,height);
 dock.style.left=x+'px';dock.style.top=y+'px';
 if(quickMenuOpen&&!menu.hidden){
  menu.style.width=Math.min(236,width)+'px';menu.style.left='0px';
  const below=h-y-height-6,above=y-6,down=below>=above;
  menu.style.maxHeight=Math.max(48,Math.max(below,above)-4)+'px';
  menu.style.top=(down?height+4:-menu.offsetHeight-4)+'px';
 }
}
function endNear(){
 if(!nearGesture)return;
 nearGesture=null;positionQuickDock();scheduleInk();
}
for(const id of ['nearAngle','nearSize']){
 const field=$(id);
 const begin=()=>{const d=current();if(d&&nearGesture!==d){closeQuickMenu();snapshot();nearGesture=d;}};
 field.addEventListener('pointerdown',begin);
 field.addEventListener('input',()=>{
  const d=current();if(!d)return;begin();
  if(id==='nearAngle')d.rotation=Number(field.value);
  else scaleAroundCenter(d,Number(field.value));
  renderDesigns();
 });
 for(const name of ['change','blur','pointercancel','lostpointercapture'])field.addEventListener(name,endNear);
}
window.addEventListener('pointerup',endNear);
function renderQuickDock(){
 const d=current(),dock=$('quickDesignDock'),menu=$('quickDesignMenu'),toggle=$('quickDesignToggle');
 if(!d||d.view!==view||!showTools){
  nearGesture=null;quickMenuOpen=false;quickMenuSelected=null;dock.hidden=true;menu.hidden=true;return;
 }
 if(quickMenuSelected!==d.id){quickMenuSelected=d.id;quickMenuOpen=false;}
 syncAdjust(d);dock.hidden=false;toggle.setAttribute('aria-expanded',String(quickMenuOpen));
 menu.hidden=!quickMenuOpen;
 if(quickMenuOpen){
  menu.innerHTML='<div class="quick-design-heading">إعدادات التصميم</div>'+
   '<div class="quick-design-actions">'+
   '<button class="quick-action" type="button" data-quick="duplicate">⧉ تكرار</button>'+
   '<button class="quick-action" type="button" data-quick="ratio">'+(d.keepRatio===false?'🔓 قفل التناسب':'🔒 فتح التناسب')+'</button>'+
   '<button class="quick-action" type="button" data-quick="front">↑ للأمام</button>'+
   '<button class="quick-action" type="button" data-quick="back">↓ للخلف</button>'+
   '</div>'+
   '<div class="quick-dimensions">'+
   '<label>العرض (سم)<input aria-label="عرض التصميم بالسنتيمتر" data-quick-dim="w" type="number" step="0.5" min="2" max="40" value="'+d.w.toFixed(1)+'"></label>'+
   '<label>الارتفاع (سم)<input aria-label="ارتفاع التصميم بالسنتيمتر" data-quick-dim="h" type="number" step="0.5" min="2" max="60" value="'+d.h.toFixed(1)+'"></label>'+
   '</div>'+
   (d.kind==='text'?'<div class="quick-design-sep"></div><button class="quick-action" type="button" data-quick="text" style="width:100%">✎ تعديل العبارة والخط</button>':'')+
   '<div class="quick-design-sep"></div>'+
   '<div class="quick-design-actions">'+
   '<button class="quick-action quick-danger" type="button" data-quick="delete">× حذف العنصر</button>'+
   '<button class="quick-action quick-danger" type="button" data-quick="clear">مسح كل التصميمات</button>'+
   '</div>';
 }else menu.innerHTML='';
 positionQuickDock();
}
function closeQuickMenu(){
 if(!quickMenuOpen)return;
 quickMenuOpen=false;
 renderQuickDock();
}
$('quickDesignToggle').addEventListener('click',e=>{
 e.preventDefault();e.stopPropagation();
 quickMenuOpen=!quickMenuOpen;renderQuickDock();
});
$('quickDesignMenu').addEventListener('click',e=>{
 const btn=e.target.closest('[data-quick]');if(!btn)return;
 e.preventDefault();e.stopPropagation();
 const action=btn.dataset.quick;
 const d=current();if(!d)return;
 if(action==='text'){
  closeQuickMenu();
  $('selectedTextTools').scrollIntoView({behavior:'smooth',block:'center'});
  $('selectedTextContent').focus({preventScroll:true});
  return;
 }
 closeQuickMenu();
 const mapped={duplicate:'duplicateSelected',ratio:'lockRatio',front:'bringFront',back:'sendBack',delete:'removeSelected',clear:'clearDesigns'};
 if(mapped[action])$(mapped[action]).click();
 renderQuickDock();
});
$('quickDesignMenu').addEventListener('change',e=>{
 const input=e.target.closest('[data-quick-dim]');if(!input)return;
 const axis=input.dataset.quickDim;
 if(axis!=='w'&&axis!=='h')return;
 const number=Number(input.value);
 if(!Number.isFinite(number)||number<2){renderQuickDock();return;}
 applyMeasure(axis,number);
});
document.addEventListener('pointerdown',e=>{
 if(quickMenuOpen&&!e.target.closest('#quickDesignDock'))closeQuickMenu();
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&quickMenuOpen){closeQuickMenu();$('quickDesignToggle').focus();}
});
window.addEventListener('resize',positionQuickDock);
// Drag to position; resize from the lower-right corner. Both stay in real-centimeter units.
layer.addEventListener('pointerdown',e=>{
 if(e.target.closest('.delete-design'))return;
 const el=e.target.closest('.design');if(!showTools)return;
 if(!el){if(selectedId){selectedId=null;renderDesigns();}return;}
 const d=designs.find(x=>x.id===el.dataset.id);if(!d)return;
 closeQuickMenu();
 e.preventDefault();
 const mode=e.target.classList.contains('resize')?'resize':'move';
 if(selectedId!==d.id){selectedId=d.id;renderDesigns()}
 snapshot();
 dragging={id:d.id,mode,startX:e.clientX,startY:e.clientY,x:d.x,y:d.y,w:d.w,h:d.h,ratio:d.ratio};
});
window.addEventListener('pointermove',e=>{
 if(!dragging)return;
 const d=designs.find(x=>x.id===dragging.id);if(!d)return;
 e.preventDefault();
 const rect=layer.getBoundingClientRect();
 const dx=(e.clientX-dragging.startX)/rect.width,dy=(e.clientY-dragging.startY)/rect.height;
 if(dragging.mode==='move'){
  d.x=Math.max(-.12,Math.min(1.08,dragging.x+dx));
  d.y=Math.max(-.12,Math.min(1.08,dragging.y+dy));
 }else{
  const a=rotationOf(d)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const cmX=(dx*c+dy*1402/1122*s)/scaleW(),cmY=(-dx*s+dy*1402/1122*c)/scaleW();
  let w,h;
  if(d.keepRatio===false){w=dragging.w+cmX;h=dragging.h+cmY}
  else{
   const change=Math.abs(cmX)>=Math.abs(cmY*d.ratio)?cmX:cmY*d.ratio;
   w=dragging.w+change;h=w/dragging.ratio;
  }
  const measured=clampPrintSize(d,Math.max(2,w),Math.max(2,h));
  d.w=measured.w;d.h=measured.h;
  const dw=(d.w-dragging.w)*scaleW()/2,dh=(d.h-dragging.h)*scaleW()/2;
  d.x=dragging.x+(c-1)*dw-s*dh;d.y=dragging.y+(s*dw+(c-1)*dh)*1122/1402;
 }
 const el=layer.querySelector('[data-id="'+d.id+'"]');
 if(el){
  const b=getBounds(d);
  el.style.left=(b.x*100)+'%';el.style.top=(b.y*100)+'%';
  el.style.width=(b.w*100)+'%';el.style.height=(b.h*100)+'%';
  scheduleInk();
 }
 renderZones();renderEditTools();renderSummary();positionQuickDock();
});
function finishPointer(){if(dragging){dragging=null;renderDesigns()}}
window.addEventListener('pointerup',finishPointer);
window.addEventListener('pointercancel',finishPointer);
// Export actual source image + graphics via canvas (no HTML capture dependency).
// Export without mutating global view: preview and saved PNG remain on the correct angle.
async function makePreview(targetView=view,format='image/png',quality=0.92){
 const im=await loadRealPhoto(color[0],targetView,'high');
 if(!im)throw new Error('صورة اللون لم تُحمّل بعد');
 for(const d of designs.filter(x=>x.view===targetView&&x.kind==='image')){
  if(window.TEKO_ONLY.active(d)&&d.onlyPhoto&&!inkAsset(d.onlyPhoto))inkCache.set(d.onlyPhoto,{image:await loadAsset(d.onlyPhoto),loaded:true});
  if(hasInitial(d))await loadInitialFont(d.src);
  if(!inkAsset(d.src))inkCache.set(d.src,{image:await loadAsset(d.src),loaded:true});
 }
 const photo=document.createElement('canvas');photo.width=1122;photo.height=1402;
 const base=photo.getContext('2d');base.drawImage(im,0,0,1122,1402);
 const exportCanvas=document.createElement('canvas');exportCanvas.width=1122;exportCanvas.height=1402;
 const p=exportCanvas.getContext('2d');p.drawImage(photo,0,0);
 drawInk(p,photo,targetView,true);
 return new Promise((resolve,reject)=>exportCanvas.toBlob(blob=>blob?resolve(blob):reject(Error('Export failed')),format,quality));
}
function loadAsset(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src})}
function saveBlob(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.style.display='none';document.body.appendChild(a);a.click();a.remove();const url=a.href;setTimeout(()=>URL.revokeObjectURL(url),60000)}
$('exportBtn').addEventListener('click',async()=>{try{const blob=await makePreview();saveBlob(blob,'TEKO-hoodie-'+view+'.png');notify('تم تجهيز معاينة PNG للتنزيل')}catch{notify('المعاينة غير جاهزة بعد')}});
// The artwork original is distinct from the rendered mockup: never flatten the source.
const ART_EXT={'image/png':'.png','image/jpeg':'.jpg','image/webp':'.webp','image/gif':'.gif','image/svg+xml':'.svg','image/avif':'.avif'};
function originalFilename(label,mime,index){
 const type=(mime||'').split(';')[0].toLowerCase(),ext=ART_EXT[type]||'.png';
 let name=cleanFilename(label||'design');
 if(/\.(png|jpg|jpeg|webp|gif|svg|avif)$/i.test(name)){
  const supplied=name.match(/\.[^.]+$/)[0].toLowerCase();
  if(supplied!==ext&&!(type==='image/jpeg'&&supplied==='.jpeg'))name=name.replace(/\.[^.]+$/,ext);
 }else name+=ext;
 return String(index).padStart(2,'0')+'-'+name;
}
async function collectOriginalArtworks(){
 const originals=[],seen=new Set();
 for(let i=0;i<designs.length;i++){
  const d=designs[i];
  if(d.kind==='image'&&d.src){
   if(window.TEKO_ONLY.active(d)){
    const base=inkAsset(d.src)||await loadAsset(d.src),photo=d.onlyPhoto?(inkAsset(d.onlyPhoto)||await loadAsset(d.onlyPhoto)):null;
    const art=window.TEKO_ONLY.art(d,base,photo);
    const c=document.createElement('canvas');c.width=base.naturalWidth||base.width;c.height=base.naturalHeight||base.height;c.getContext('2d').drawImage(art,0,0);
    const blob=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('تعذر تجهيز قالب الصورة')),'image/png'));
    originals.push({name:originalFilename(d.template==='check-eyes-photo'?'check-eyes':'only-you','image/png',i+1),blob});continue;
   }
   if(hasInitial(d)){
    await loadInitialFont(d.src);
    const art=heartArt(d,inkAsset(d.src)||await loadAsset(d.src));
    const blob=await new Promise((resolve,reject)=>art.toBlob(b=>b?resolve(b):reject(Error('تعذر تجهيز ملف القلب')),'image/png'));
    originals.push({name:originalFilename('heart-'+(d.initials||'blank'),'image/png',i+1),blob});
    continue;
   }
   if(d.inkMap){
    const art=window.TEKO_INKS.art(d,inkAsset(d.src)||await loadAsset(d.src));
    if(art.toBlob){
     const blob=await new Promise((resolve,reject)=>art.toBlob(b=>b?resolve(b):reject(Error('تعذر تصدير ألوان التصميم')),'image/png'));
     originals.push({name:originalFilename('colored-'+(d.sourceName||'design'),'image/png',i+1),blob});continue;
    }
   }
   if(seen.has(d.src))continue;
   seen.add(d.src);
   let response,blob;
   try{response=await fetch(d.src);if(!response.ok)throw Error('فشل');blob=await response.blob()}
   catch{throw new Error('تعذر قراءة الملف الأصلي '+(d.sourceName||'تصميم'))}
   originals.push({name:originalFilename(d.sourceName,blob.type,i+1),blob});
  }else if(d.kind==='text'){
   // Custom text has no uploaded file; rasterize on a transparent PNG canvas.
   if(document.fonts){try{await document.fonts.load((d.fontWeight||900)+' 28px "'+(d.font||'Impact')+'"')}catch{}}
   const art=artFor(d);
   if(!art)throw new Error('تعذر تجهيز الكتابة');
   const blob=await new Promise((resolve,reject)=>art.toBlob(x=>x?resolve(x):reject(Error('فشل تصدير الكتابة')),'image/png'));
   originals.push({name:String(i+1).padStart(2,'0')+'-text-transparent.png',blob});
  }
 }
 return originals;
}
async function collectFiles(){
 const files=[],views=[...new Set(designs.map(d=>d.view))];
 for(const v of (views.length?views:[view])){
  const blob=await makePreview(v);
  files.push(new File([blob],'TEKO-mockup-'+v+'.png',{type:'image/png'}));
 }
 const originals=await collectOriginalArtworks();
 for(const original of originals){
  files.push(new File([original.blob],'ORIGINAL-'+original.name,{type:original.blob.type||'application/octet-stream'}));
 }
 return files;
}
$('downloadOriginalsBtn').addEventListener('click',async()=>{
 if(!designs.length){notify('أضف تصميم أو كتابة أولًا');return}
 const button=$('downloadOriginalsBtn'),label=button.textContent;button.disabled=true;button.textContent='جاري تجهيز الأصول...';
 try{
  const files=await collectOriginalArtworks();
  if(files.length===1)saveBlob(files[0].blob,files[0].name);
  else if(files.length>1)saveBlob(await window.TEKO_PACKAGE.bundle(files),'TEKO-ORIGINAL-ARTWORK.zip');
  else{notify('لا توجد تصميمات أصلية');return}
  notify('تم تنزيل التصميمات الأصلية بدون إضافة خلفية بيضاء');
 }catch(e){notify('تعذر تجهيز التصميمات الأصلية: '+(e.message||'خطأ'))}
 finally{button.disabled=false;button.textContent=label}
});
$('downloadBtn').addEventListener('click',async()=>{if(hasErrors()){notify('صحح مكان التصميم أولًا');return}try{const files=await collectFiles();files.forEach((f,i)=>setTimeout(()=>saveBlob(f,f.name),150*i));notify('الملفات جاهزة للتنزيل؛ اسمح بتنزيل الملفات المتعددة لو طلب المتصفح')}catch{notify('تعذر تجهيز الملفات')}});
// V10: preview all four angles and package mockups, original art and a production sheet.
const REVIEW_VIEWS=['front','back','left','right'];
let orderDraftCode=null,packageBusy=false,reviewGeneration=0;
let reviewUrls=[];
const orderCode=()=>orderDraftCode||(orderDraftCode='TK-'+Date.now().toString().slice(-8));
function cleanFilename(str){
 return String(str||'artwork').replace(/[\\/:*?"<>|\x00-\x1F]/g,'_').replace(/^\.+/,'').slice(0,78)||'artwork';
}
function orderObject(code){
 const quantity=Math.max(1,parseInt($('quantity').value)||1);
 return {
  code,created:new Date().toISOString(),
  customer:{name:$('customerName').value.trim(),phone:$('customerPhone').value.trim(),address:$('address').value.trim(),notes:$('notes').value.trim()},
  item:{name:'Oversize Hoodie',color:color[0],size,quantity,unitPrice:price(),basePrice:store.price,discountPercent:store.discount,totalBeforeShipping:TekoQuote.quote(quantity*price()).total},
  ...TekoQuote.data(quantity*price()),
  print:{maxWidthCm:PRINT_LIMITS.width,maxHeightCm:PRINT_LIMITS.height,warning:'Preview measurements and printable areas are approximate and must be confirmed for production.'},
  designs:designs.map((d,index)=>({
   ...heartDetails(d),
   rotationDegrees:rotationOf(d),number:index+1,view:d.view,viewArabic:VIEW_NAMES[d.view],kind:d.kind,
   name:d.sourceName||null,text:d.kind==='text'?d.text:null,font:d.kind==='text'?d.font:null,
   fontWeight:d.kind==='text'?(d.fontWeight||900):null,
   fontScale:d.kind==='text'?(d.fontScale||1):null,color:d.kind==='text'?d.color:null,
   widthCm:Number(d.w.toFixed(2)),heightCm:Number(d.h.toFixed(2)),
   relativePosition:{x:Number(d.x.toFixed(5)),y:Number(d.y.toFixed(5))}
  }))
 };
}
function orderSheetText(code){
 const data=orderObject(code);
 const lines=[
  'TEKO STORE | ملخص طلب الطباعة', 'رقم الطلب: '+code,
  'التاريخ: '+new Date(data.created).toLocaleString('ar-EG'),
  'العميل: '+(data.customer.name||'لم يكتب'),
  'الموبايل: '+(data.customer.phone||'لم يكتب'),
  'عنوان الاستلام: '+(data.customer.address||'غير محدد'),
  'اللون: '+data.item.color,
  'مقاس الهودي: '+data.item.size,
  'الكمية: '+data.item.quantity,
  ...(data.coupon?[TekoQuote.line(data.coupon.subtotal)]:[]),
  'سعر القطعة: '+data.item.unitPrice+' جنيه',
  'الإجمالي قبل الشحن: '+data.item.totalBeforeShipping+' جنيه',
  'ملاحظات العميل: '+(data.customer.notes||'لا يوجد'),
  '', 'تفاصيل التصميمات:'
 ];
 for(const d of data.designs){
  lines.push(d.number+') '+d.viewArabic+' | '+(d.kind==='text'?'نص: '+d.text:'ملف: '+d.name)+
    ' | '+d.widthCm+' × '+d.heightCm+' سم'+
    (d.kind==='text'?' | خط: '+d.font+' | لون: '+d.color:'')+
    ' | دوران: '+d.rotationDegrees+'° | X: '+(d.relativePosition.x*100).toFixed(1)+'% Y: '+(d.relativePosition.y*100).toFixed(1)+'%');
 }
 if(!data.designs.length)lines.push('بدون طباعة');
 lines.push('', 'تنبيه: مساحات الطباعة المعروضة تقريبية ويجب تأكيدها قبل الإنتاج.',
  'الملفات الأصلية داخل artwork-original تحفظ شفافية PNG أو الخلفية الأصلية دون تعديل.',
  'أرفق ZIP على واتساب كمستند Document وليس صورة من المعرض.',
  'هذه الحزمة تم تجهيزها محليًا ولم يتم إرسالها تلقائيًا إلى واتساب.');
 return '\ufeff'+lines.join('\r\n');
}
// Fast cloud package: high-quality JPEG mockups have a dramatically smaller
// transfer footprint than PNG photographic mockups. Customer originals remain
// byte-for-byte unchanged, including transparency. Manual downloads stay PNG.
// Export two views at a time to avoid saturating memory on smaller devices.
async function buildOrderPackage(code,{fastCloud=false,onStage=()=>{}}={}){
 const pack=[];
 const began=performance.now();
 onStage('جاري تجهيز موكابات الهودي...');
 for(let index=0;index<REVIEW_VIEWS.length;index+=fastCloud?2:1){
  const selected=REVIEW_VIEWS.slice(index,index+(fastCloud?2:1));
  const files=await Promise.all(selected.map(async v=>{
   const requestedFormat=fastCloud?'image/jpeg':'image/png';
   const rendered=await makePreview(v,requestedFormat,0.92);
   // Browsers without JPEG encoding may fall back to PNG. Match file extensions to reality.
   const ext=rendered.type==='image/jpeg'?'jpg':'png';
   return {name:'mockups/TEKO-'+v+'.'+ext,blob:rendered};
  }));
  pack.push(...files);
  onStage('تجهيز الموكابات '+Math.min(index+selected.length,REVIEW_VIEWS.length)+' من '+REVIEW_VIEWS.length+'...');
 }
 onStage('جاري إضافة ملفات التصميم الأصلية...');
 const originals=await collectOriginalArtworks();
 for(const original of originals){
  pack.push({name:'artwork-original/'+original.name,blob:original.blob});
 }
 pack.push({name:'order/README-ar.txt',blob:new Blob([orderSheetText(code)],{type:'text/plain;charset=utf-8'})});
 pack.push({name:'order/details.json',blob:new Blob([JSON.stringify(orderObject(code),null,2)],{type:'application/json'})});
 onStage('جاري تجميع ملف ZIP...');
 const zip=await window.TEKO_PACKAGE.bundle(pack);
 if(fastCloud){
  const mb=(zip.size/(1024*1024)).toFixed(1);
  onStage('ZIP جاهز: '+mb+' MB خلال '+Math.round((performance.now()-began)/1000)+' ثانية؛ جاري الإرسال...');
 }
 return zip;
}
async function saveOrderPackage(){
 if(hasErrors()){notify('صحح مكان الطباعة الممنوع أولًا');return;}
 if(packageBusy)return;
 packageBusy=true;
 const buttons=[$('downloadPackageBtn'),$('reviewDownload')];
 buttons.forEach(b=>{b.disabled=true;b.dataset.oldLabel=b.textContent;b.textContent='جاري تجهيز ملف الطلب...'});
 $('reviewStatus').textContent='جاري تجهيز الصور الأربع والملفات الأصلية. لا تقفل الصفحة أثناء تجهيز الملف.';
 try{
  const code=orderCode();
  const zip=await buildOrderPackage(code);
  saveBlob(zip,'TEKO-ORDER-'+code+'.zip');
  $('reviewStatus').textContent='تم تجهيز الملف. أرسل ZIP على واتساب كمستند Document، وليس صورة، للحفاظ على شفافية PNG.';
  notify('تم تجهيز ملف الطلب '+code+' للتحميل');
 }catch(error){
  $('reviewStatus').textContent='تعذر تجهيز الملف: '+error.message;
  notify('تعذر تجهيز ملف ZIP: '+error.message);
 }finally{
  buttons.forEach(b=>{b.disabled=false;b.textContent=b.dataset.oldLabel});
  packageBusy=false;
 }
}
$('downloadPackageBtn').addEventListener('click',saveOrderPackage);
$('reviewDownload').addEventListener('click',saveOrderPackage);
const reviewModal=$('reviewModal');
let reviewFocus=null;
function closeReview(){
 reviewGeneration++;
 reviewModal.hidden=true;
 for(const u of reviewUrls)URL.revokeObjectURL(u);
 reviewUrls=[];
 if(reviewFocus&&document.contains(reviewFocus))reviewFocus.focus();
}
function renderReviewFacts(){
 const facts=[
  ['اللون',color[0]],['مقاس الهودي',size],['الكمية',String(Math.max(1,parseInt($('quantity').value)||1))],
  ['إجمالي الطلب قبل الشحن',TekoQuote.quote(Math.max(1,parseInt($('quantity').value)||1)*price()).total.toLocaleString('ar-EG')+' ج.م']
 ];
 const factsWrap=$('reviewFacts');factsWrap.replaceChildren();
 for(const [title,value] of facts){
  const cell=document.createElement('div');cell.className='review-fact';
  const small=document.createElement('span');small.textContent=title;
  const bold=document.createElement('b');bold.textContent=value;
  cell.append(small,bold);factsWrap.append(cell);
 }
 $('reviewDetails').textContent=orderSheetText(orderCode()).replace(/^\ufeff/,'');
}
async function openOrderReview(){
 if(hasErrors()){notify('صحح منطقة الطباعة أولًا لمراجعة الموكاب');return;}
 reviewFocus=document.activeElement;
 reviewModal.hidden=false;
 $('reviewClose').focus();
 renderReviewFacts();
 const token=++reviewGeneration;
 const row=$('reviewPhotos');row.replaceChildren();
 $('reviewStatus').textContent='جاري تجهيز معاينات الأربع زوايا...';
 for(const v of REVIEW_VIEWS){
  const card=document.createElement('div');card.className='review-photo';
  const image=document.createElement('img');image.alt='معاينة الهودي — '+VIEW_NAMES[v];
  image.loading='lazy';
  const caption=document.createElement('b');caption.textContent=VIEW_NAMES[v];
  card.append(image,caption);row.append(card);
  try{
   const blob=await makePreview(v);
   if(token!==reviewGeneration){return}
   const url=URL.createObjectURL(blob);reviewUrls.push(url);image.src=url;
  }catch(error){
   caption.textContent=VIEW_NAMES[v]+' — المعاينة غير متاحة';
  }
 }
 if(token===reviewGeneration)$('reviewStatus').textContent='الموكابات تُظهر الهودي بخلفيته، بينما ملفات artwork-original تحفظ صور التصميمات كما رفعها العميل. أرسل ZIP كمستند.';
}
$('reviewOrderBtn').addEventListener('click',openOrderReview);
$('reviewClose').addEventListener('click',closeReview);
reviewModal.addEventListener('click',e=>{if(e.target===reviewModal)closeReview()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!reviewModal.hidden)closeReview()});
$('reviewWhatsapp').addEventListener('click',()=>{closeReview();$('whatsappBtn').click()});

function orderMessage(code, downloadUrl=''){
 const qty=Math.max(1,parseInt($('quantity').value)||1);
 const artwork=designs.map((d,i)=>(
  (i+1)+'. '+VIEW_NAMES[d.view]+' — '+(d.kind==='text'?'عبارة: '+d.text:'تصميم: '+d.sourceName)+
  ' — عرض '+(+d.w).toFixed(1)+' سم × ارتفاع '+(+d.h).toFixed(1)+' سم'+
  ' — دوران '+rotationOf(d)+'° — الموضع النسبي ('+(d.x*100).toFixed(1)+'%, '+(d.y*100).toFixed(1)+'%)'+
  (d.kind==='text'?' — الخط '+d.font+' — اللون '+d.color:'')
 )).join('\n')||'بدون طباعة';
 const attachment=downloadUrl
  ?'\n\n📦 رابط تحميل ملف الطلب ZIP (يشمل الصور الأصلية والموكابات والمقاسات):\n'+downloadUrl+
   '\nالرابط مؤقت ومخصص لهذا الطلب؛ لا تشاركه خارج فريق المتجر.'
   : '\n\n📎 ملف الطلب: TEKO-ORDER-'+code+'.zip\nأرفق ZIP كمستند (Document) مع الطلب حتى تظل ملفات PNG شفافة.';
 return '🛍️ طلب جديد — TEKO STORE\n'+
  'رقم الطلب: '+code+'\n'+
  'العميل: '+($('customerName').value.trim()||'غير محدد')+'\n'+
  'هاتف: '+($('customerPhone').value.trim()||'غير محدد')+'\n'+
  'المنتج: Oversize Hoodie\n'+
  'اللون: '+color[0]+'\nالمقاس: '+size+'\nالكمية: '+qty+'\n'+
  'سعر القطعة: '+price()+' جنيه'+(store.discount?' (خصم '+store.discount+'%)':'')+'\n'+
  (TekoQuote.applied?TekoQuote.line(qty*price())+'\n':'')+'الإجمالي قبل الشحن: '+TekoQuote.quote(qty*price()).total+' جنيه\n\n'+
  'تفاصيل الطباعة:\n'+artwork+'\n\n'+
  'العنوان: '+($('address').value.trim()||'لم يُحدد')+'\n'+
  'الملاحظات: '+($('notes').value.trim()||'لا يوجد')+attachment;
}
function validateOrder(){if(hasErrors()){notify('ممنوع تأكيد طلب داخل منطقة الطباعة المحظورة');return false}if(!$('customerName').value.trim()){notify('اكتب اسم العميل أولًا');$('customerName').focus();return false}if(!/^01\d{9}$/.test($('customerPhone').value.trim())){notify('اكتب رقم موبايل مصري صحيح (11 رقم)');$('customerPhone').focus();return false}return true}
function recordOrder(code){
 const item={code,date:new Date().toISOString(),name:$('customerName').value.trim(),phone:$('customerPhone').value.trim(),qty:Math.max(1,+$('quantity').value||1),color:color[0],size,total:TekoQuote.quote(price()*Math.max(1,+$('quantity').value||1)).total,views:[...new Set(designs.map(d=>d.view))]};
 const found=store.orders.findIndex(o=>o.code===code);
 if(found>=0)store.orders[found]=item;else store.orders.unshift(item);
 persist();renderOrders();
}
// V13: upload ZIP first; add a real signed download URL to the owner WhatsApp message.
const ORDER_CLOUD=window.TEKO_CLOUD||{};
const ORDER_DB_TEST=ORDER_CLOUD.databaseOrdersPreview===true&&
  new URLSearchParams(window.location.search).get('tekoDbTest')==='1';
const ORDER_DB_REGISTRATION=ORDER_CLOUD.databaseOrdersEnabled===true||ORDER_DB_TEST;
const CLOUD_URL=String(ORDER_CLOUD.functionUrl||ORDER_CLOUD.workerUrl||'').replace(/\/+$/,'');
const CLOUD_ACTIVE=(()=>{
 try{
  const url=new URL(CLOUD_URL);
  const preview=ORDER_CLOUD.previewEnabled===true&&new URLSearchParams(window.location.search).get('tekoCloudTest')==='1';
  return (ORDER_CLOUD.enabled===true||preview)&&url.protocol==='https:'&&!!ORDER_CLOUD.turnstileSiteKey;
 }catch{return false}
})();
let turnstileToken=null,turnstileWidget=null,cloudUploading=false;
let activeCloudXHR=null,cloudCancelRequested=false,cloudDeadlineAt=0,cloudPreparedZip=null;
function cloudRemainingMs(){return cloudDeadlineAt?Math.max(0,cloudDeadlineAt-Date.now()):55000}
function requireCloudTime(reserveMs=0){
 if(cloudRemainingMs()<reserveMs+1000)throw new Error('تجاوز تجهيز الطلب الوقت المستهدف (دقيقة واحدة). لم يتم إرسال رابط غير مكتمل.');
}
function assertCloudNotCancelled(){
 if(cloudCancelRequested)throw new Error('تم إلغاء الرفع. لم يتم إرسال الطلب على واتساب.');
}
function cloudMessage(text){
 const el=$('cloudStatus');
 if(el){el.textContent=text;if(CLOUD_ACTIVE)el.hidden=false}
}
function refreshChallenge(){
 turnstileToken=null;
 if(window.turnstile&&turnstileWidget!==null){
  try{window.turnstile.reset(turnstileWidget)}catch{}
 }
}
function setupOrderCloud(){
 if(!CLOUD_ACTIVE){
  cloudMessage('التخزين السحابي لم يُفعّل بعد؛ يتم تنزيل ZIP وإرفاقه كمستند.');
  return;
 }
 $('cloudSecurity').hidden=false;
 const notice=$('cloudNotice');
 if(notice)notice.innerHTML='بعد الضغط على الزر، سيتم رفع ملف الطلب ZIP لمساحة تخزين خاصة وإضافة <b>رابط تحميل آمن إلى رسالة واتساب</b>. الرابط صالح لمدة 7 أيام. اضغط إرسال داخل واتساب لإتمام الطلب.';
 cloudMessage('أكمل التحقق الأمني لرفع ملف ZIP وتوليد رابط التحميل.');
 // Storefront opens on Home; load the Turnstile challenge only when studio
 // becomes visible. Rendering it inside a display:none parent can leave a blank widget.
 window.TEKO_START_SECURITY=()=>{
  if(document.querySelector('script[data-teko-turnstile]'))return;
  const script=document.createElement('script');
  script.dataset.tekoTurnstile='1';
 script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
 script.async=true;
 script.onload=()=>{
  if(!window.turnstile){cloudMessage('تعذر تحميل التحقق الأمني. جرّب تحديث الصفحة أو تعطيل مانع الإعلانات.');return}
  try{
   turnstileWidget=window.turnstile.render('#cloudTurnstile',{
    sitekey:ORDER_CLOUD.turnstileSiteKey,
    callback(token){turnstileToken=token;cloudMessage('✓ التحقق جاهز. اضغط تجهيز ومشاركة الطلب للرفع على Supabase.')},
    'expired-callback'(){turnstileToken=null;cloudMessage('انتهت صلاحية التحقق؛ أكمله مرة أخرى.')},
    'error-callback'(code){
     turnstileToken=null;
     const errorCode=String(code||'').trim();
     const host=window.location.hostname;
     if(errorCode==='110200'||errorCode==='400021'){
      cloudMessage('تعذّر التحقق: الدومين '+host+' غير مُصرّح له في إعدادات Cloudflare Turnstile. افتح Turnstile → Widget Settings → Hostname Management وأضف الدومين. رمز الخطأ: '+errorCode);
     }else if(errorCode==='110100'||errorCode==='110110'||errorCode==='400020'||errorCode==='400070'){
      cloudMessage('تعذّر التحقق بسبب إعداد مفتاح Cloudflare Turnstile. راجع حالة ومفتاح الـWidget في لوحة Cloudflare. رمز الخطأ: '+errorCode);
     }else if(errorCode==='200500'){
      cloudMessage('تعذّر تحميل نافذة التحقق من Cloudflare. جرّب شبكة أخرى أو تعطيل إضافات حجب الإعلانات. رمز الخطأ: '+errorCode);
     }else{
      cloudMessage('تعذّر التحقق الأمني من Cloudflare'+(errorCode?' (رمز '+errorCode+')':'')+'. جرّب تحديث الصفحة، ثم اضغط Troubleshoot لمعرفة السبب. لم يتم رفع ملف الطلب.');
     }
    }
   });
  }catch(error){cloudMessage('تعذر إعداد التحقق الأمني: '+(error.message||'خطأ'))}
 };
 script.onerror=()=>cloudMessage('تعذر تحميل خدمة التحقق الأمني. راجع الاتصال بالإنترنت.');
  document.head.appendChild(script);
 };
 if(!$('studioView')?.hidden)window.TEKO_START_SECURITY();
}
async function supabaseAction(action,body){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),Math.min(12000,Math.max(1000,cloudRemainingMs()-1500)));
 let response;
 try{
  response=await fetch(CLOUD_URL,{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({action,...body}),
   cache:'no-store',
   signal:controller.signal
  });
 }catch(error){
  if(error.name==='AbortError')throw new Error('انتهت مهلة الاتصال بخدمة Supabase. لم يتم إرسال الطلب؛ حاول مرة أخرى.');
  throw new Error('تعذر الاتصال بخدمة Supabase: راجع الإنترنت أو إعدادات الأمان.');
 }finally{clearTimeout(timer)}
 let data;
 try{data=await response.json()}catch{throw new Error('خدمة التخزين أرجعت رد غير صالح.')}
 if(!response.ok)throw new Error(data.error||'تعذر التواصل مع تخزين Supabase (HTTP '+response.status+')');
 return data;
}
// Explicit upload progress and bounded waiting instead of an indefinitely pending fetch.
// Signed ZIP URLs are private bearer links; NEVER print or expose them in error messages.
function uploadZipWithProgress(url,zip){
 return new Promise((resolve,reject)=>{
  const request=new XMLHttpRequest();
  activeCloudXHR=request;
  let finished=false,lastActivity=Date.now();
  const totalTimeoutMs=Math.max(1000,Math.min(55000,cloudRemainingMs()-6500)),stallTimeoutMs=18000;
  const watchdog=setInterval(()=>{
   if(finished)return;
   const idleMs=Date.now()-lastActivity;
   if(idleMs>stallTimeoutMs){
    finish(new Error('توقف نقل البيانات لمدة دقيقة تقريبًا. راجع الاتصال وحاول إعادة الرفع.'));
    request.abort();
   }
  },5000);
  function finish(error){
   if(finished)return;
   finished=true;clearInterval(watchdog);
   if(activeCloudXHR===request)activeCloudXHR=null;
   if(error)reject(error);else resolve();
  }
  request.upload.onprogress=event=>{
   lastActivity=Date.now();
   if(event.lengthComputable&&zip.size>0){
    const pct=Math.min(99,Math.floor(event.loaded/zip.size*100));
    const mb=(event.loaded/(1024*1024)).toFixed(1);
    const total=(zip.size/(1024*1024)).toFixed(1);
    cloudMessage('جاري رفع ZIP إلى Supabase: '+pct+'% ('+mb+' من '+total+' MB)');
   }else cloudMessage('جاري رفع ملف ZIP إلى Supabase... يمكنك إلغاء الرفع.');
  };
  request.onload=()=>{
   if(request.status>=200&&request.status<300){
    cloudMessage('✓ اكتمل نقل ملف ZIP، جاري تأكيد وصوله للخادم...');
    finish();
    return;
   }
   let message='';
   try{
    const details=JSON.parse(request.responseText||'{}');
    message=details.message||details.error||'';
   }catch{}
   finish(new Error('رفض Supabase عملية الرفع (HTTP '+request.status+'). '+String(message).slice(0,180)));
  };
  request.onerror=()=>finish(new Error('تعذّر اتصال الرفع بـ Supabase. افحص الإنترنت وإعداد CORS من Network في أدوات المطور.'));
  request.ontimeout=()=>finish(new Error('انتهت مهلة الرفع؛ لم يتم إرسال الطلب. جرّب ملفًا أصغر أو اتصالًا أسرع.'));
  request.onabort=()=>finish(new Error(cloudCancelRequested?'تم إلغاء الرفع.':'توقفت عملية رفع الملف.'));
  try{
   if(cloudCancelRequested){finish(new Error('تم إلغاء الرفع.'));return}
   request.open('PUT',url,true);
   request.timeout=totalTimeoutMs;
   request.setRequestHeader('Content-Type','application/zip');
   request.send(zip);
  }catch(error){
   finish(new Error('تعذّر بدء الرفع: '+(error.message||'خطأ في المتصفح')));
  }
 });
}
async function uploadZipForSupabase(code,testingZip=null,orderOverride=null){
 cloudPreparedZip=testingZip||await buildOrderPackage(code,{fastCloud:true,onStage:cloudMessage});
 assertCloudNotCancelled();
 requireCloudTime(10000);
 const zip=cloudPreparedZip;
 const maxBytes=40*1024*1024;
 if(zip.size>maxBytes)throw new Error('ملف الطلب أكبر من 40 ميجابايت؛ قلّل الصور قبل الإرسال.');
 cloudMessage('جاري تجهيز رابط رفع آمن من Supabase...');
 const request=await supabaseAction('init',{size:zip.size,turnstileToken});
 assertCloudNotCancelled();
 requireCloudTime(6500);
 const expectedOrigin=new URL(ORDER_CLOUD.supabaseOrigin).origin;
 const upload=new URL(request.uploadUrl||'');
 if(upload.protocol!=='https:'||upload.origin!==expectedOrigin||
    !upload.pathname.startsWith('/storage/v1/object/upload/sign/teko-orders/orders/')||
    !upload.searchParams.get('token')||
    typeof request.path!=='string'||!/^orders\/[a-f0-9-]{36}\.zip$/.test(request.path)||
    Number(request.size)!==zip.size||!request.proof||!request.expires){
  throw new Error('خدمة التخزين أرجعت بيانات رفع غير صالحة.');
 }
 cloudMessage('جاري رفع ملف ZIP إلى التخزين الخاص (0%)...');
 await uploadZipWithProgress(upload.toString(),zip);
 assertCloudNotCancelled();
 requireCloudTime(800);
 cloudMessage('تم رفع الملف، جاري إصدار رابط التحميل...');
 const finishPayload={
  path:request.path,size:zip.size,expires:request.expires,proof:request.proof
 };
 // Central order registration stays off until the private database table
 // and updated Edge Function are both deployed and tested.
 if(ORDER_DB_REGISTRATION){
  finishPayload.order=orderOverride||orderObject(code);
  if(ORDER_DB_TEST){
   finishPayload.order.test=true;
   finishPayload.order.customer.name='[اختبار] '+finishPayload.order.customer.name;
  }
 }
 // Retry final registration once against the same uploaded ZIP and order code.
 // The server prevents duplicate rows by enforcing the storage path uniqueness.
 let result;
 try{result=await supabaseAction('finish',finishPayload);}
 catch(error){
  if(cloudCancelRequested||cloudRemainingMs()<14000)throw error;
  cloudMessage('جاري إعادة محاولة تأكيد تسجيل الأوردر...');
  result=await supabaseAction('finish',finishPayload);
 }
 if(ORDER_DB_REGISTRATION&&result.registered!==true)
  throw new Error('الملف اتّرفع لكن تسجيل الطلب في قاعدة البيانات لم يتأكد. لم تُرسل رسالة ببيانات غير مكتملة.');
 assertCloudNotCancelled();
 requireCloudTime(0);
 const link=new URL(result.downloadUrl||'');
 if(link.protocol!=='https:'||link.origin!==expectedOrigin||
    !link.pathname.startsWith('/storage/v1/object/sign/teko-orders/orders/')||
    !link.searchParams.get('token')){
  throw new Error('تم الرفع، لكن رابط التنزيل غير صالح. لا تُرسل الطلب قبل معالجة الخطأ.');
 }
 // Register a private customer tracking key only after order registration.
 // Notification service errors never prevent an already valid WhatsApp order.
 if(ORDER_DB_REGISTRATION&&result.registered===true&&window.TEKO_CUSTOMER_NOTIFICATIONS){
  try{
   const tracked=await window.TEKO_CUSTOMER_NOTIFICATIONS.bind({
    path:request.path,size:zip.size,expires:request.expires,
    proof:request.proof,code
   });
   if(tracked)cloudMessage('✓ تم تسجيل الأوردر وتفعيل متابعته من صفحة «طلباتي».');
  }catch{
   cloudMessage('تم تسجيل الأوردر؛ إشعارات العميل غير متاحة حاليًا. أكمل على واتساب.');
  }
 }
 return link.toString();
}
async function uploadZipForOrder(code){
 if(ORDER_CLOUD.provider==='supabase')return uploadZipForSupabase(code);
 // Legacy Cloudflare Worker path remains available only when explicitly configured.
 const zip=await buildOrderPackage(code);
 if(zip.size>20*1024*1024)throw new Error('ملف الطلب أكبر من 20 ميجابايت.');
 cloudMessage('جاري رفع ملف ZIP...');
 const response=await fetch(CLOUD_URL+'/upload',{
  method:'POST',headers:{'Content-Type':'application/zip','X-TEKO-Turnstile':turnstileToken},body:zip
 });
 let data;
 try{data=await response.json()}catch{throw new Error('الرد من التخزين غير صالح')}
 if(!response.ok)throw new Error(data.error||'تعذر رفع الملف');
 const link=new URL(data.downloadUrl||'');
 if(link.protocol!=='https:'||link.origin!==new URL(CLOUD_URL).origin||
    !link.pathname.startsWith('/download/'))throw new Error('رابط تحميل غير صالح');
 return link.toString();
}
$('whatsappBtn').addEventListener('click',async()=>{
 if(window.TEKO_CART?.isCheckoutActive?.()){
  await window.TEKO_CART.submit();
  return;
 }
 if(cloudUploading){
  cloudCancelRequested=true;
  cloudMessage('جاري إلغاء رفع ZIP...');
  if(activeCloudXHR)activeCloudXHR.abort();
  return;
 }
 if(!TekoQuote.valid(Math.max(1,parseInt($('quantity').value)||1)*price())||!validateOrder()||packageBusy)return;
 const code=orderCode();
 if(!CLOUD_ACTIVE){
  await prepareTemporaryCheckout(code);
  return;
 }
 if(!turnstileToken){
  notify('أكمل التحقق الأمني أسفل زر واتساب قبل إرسال الطلب.');
  $('cloudSecurity').scrollIntoView({behavior:'smooth',block:'center'});
  return;
 }
 // Don't open WhatsApp during a database-registration test.
 // Normal customers retain the existing automatic WhatsApp handoff.
 const tab=ORDER_DB_TEST?null:window.open('about:blank','_blank');
 if(tab){
  try{
   tab.opener=null;
   tab.document.title='TEKO STORE — جاري تجهيز الطلب';
   tab.document.body.innerHTML='<p style="font:18px Tahoma,sans-serif;text-align:center;margin-top:15vh" dir="rtl">جاري رفع ملفات الطلب وإعداد رسالة واتساب... يمكن الرجوع للمتجر حتى يكتمل الرفع.</p>';
  }catch{}
 }
 cloudUploading=true;cloudCancelRequested=false;
 cloudDeadlineAt=Date.now()+55000;cloudPreparedZip=null;
 const startedAt=Date.now();
 const button=$('whatsappBtn'),oldLabel=button.textContent;
 button.disabled=false;button.textContent='إلغاء رفع الطلب';
 try{
  if(TekoQuote.applied)await TekoQuote.recheck(orderObject(code));
  const link=await uploadZipForOrder(code);
  recordOrder(code);
  if(ORDER_DB_TEST){
   cloudMessage('✓ تم تسجيل طلب الاختبار رقم '+code+' في قاعدة بيانات Supabase خلال '+
    Math.round((Date.now()-startedAt)/1000)+' ثانية. افتح لوحة المالك واضغط بحث / تحديث. لم يتم فتح واتساب.');
   notify('نجح تسجيل طلب تجريبي في قاعدة البيانات: '+code);
  }else{
   const wa='https://wa.me/201557229102?text='+encodeURIComponent(orderMessage(code,link));
   cloudMessage('✓ تم الرفع وربط ملف الطلب بواتساب خلال '+Math.round((Date.now()-startedAt)/1000)+' ثانية.');
   if(tab&&!tab.closed)tab.location.replace(wa);
   else window.location.href=wa;
   notify('تم تسجيل الطلب. تقدر تتابع حالته من «طلباتي» بعد إرسال رسالة واتساب.');
  }
 }catch(error){
  // On the production route only, honor the one-minute budget with an honest
  // downloadable local ZIP fallback. In preview mode expose the cloud failure
  // instead of claiming a successful private cloud upload.
  if(ORDER_CLOUD.enabled===true&&!ORDER_DB_TEST&&!cloudCancelRequested&&cloudPreparedZip){
   try{
    saveBlob(cloudPreparedZip,'TEKO-ORDER-'+code+'.zip');
    if(tab&&!tab.closed)tab.close();
    cloudMessage('الأوردر غير مسجّل في قاعدة البيانات، لذلك لم نفتح واتساب تلقائيًا. نزّلنا ZIP كنسخة احتياطية وحافظنا على تصميمك. أعد محاولة تأكيد الأوردر. السبب: '+(error.message||'خطأ مؤقت'));
    notify('الأوردر لم يتسجّل بعد؛ حاول مرة تانية، وملف ZIP محفوظ احتياطيًا.');
   }catch(fallbackError){
    if(tab&&!tab.closed)tab.close();
    cloudMessage('فشل الرفع والتجهيز البديل: '+(fallbackError.message||''));
   }
  }else{
   if(tab&&!tab.closed)tab.close();
   cloudMessage('لم يكتمل رفع الملف؛ لم تُرسل رسالة برابط غير صالح. '+(error.message||''));
   notify('فشل رفع ملف الطلب: '+(error.message||'جرّب مرة أخرى'));
  }
 }finally{
  refreshChallenge();
  cloudUploading=false;cloudCancelRequested=false;cloudDeadlineAt=0;cloudPreparedZip=null;
  button.disabled=false;button.textContent=oldLabel;
 }
});
setupOrderCloud();
if(CLOUD_ACTIVE&&ORDER_DB_TEST){
 const banner=document.createElement('div');
 banner.className='notice';
 banner.setAttribute('role','status');
 banner.style.marginTop='9px';
 banner.textContent='🧪 وضع اختبار قاعدة البيانات: هذا الطلب سيتم رفعه وتسجيله كطلب تجريبي. لن تُفتح رسالة واتساب، ولن تتأثر طلبات العملاء على الرابط العادي.';
 const cloudNotice=$('cloudNotice');
 if(cloudNotice)cloudNotice.replaceChildren(banner);
 cloudMessage('وضع اختبار تسجيل طلب في Supabase: أكمل تحقق Cloudflare، واملأ بيانات تجريبية غير حساسة، ثم اضغط زر تجهيز الطلب.');
}
if(CLOUD_ACTIVE&&ORDER_CLOUD.enabled!==true){
 cloudMessage('وضع اختبار Supabase — الطلبات الحقيقية على الرابط العادي لم تتغير. أكمل التحقق وجرب ملف ZIP صغيرًا.');
 const tester=$('testCloudZipBtn'),report=$('cloudTestReport'),download=$('testCloudDownload');
 $('cloudTestPanel').hidden=false;
 tester.addEventListener('click',async()=>{
  if(cloudUploading)return;
  if(!turnstileToken){
   report.textContent='أكمل تحقق Cloudflare الموجود فوق الزر، ثم اضغط الاختبار.';
   $('cloudSecurity').scrollIntoView({block:'center',behavior:'smooth'});
   return;
  }
  cloudUploading=true;
  cloudCancelRequested=false;
  cloudDeadlineAt=Date.now()+55000;
  cloudPreparedZip=null;
  const began=performance.now();
  const checkout=$('whatsappBtn');
  checkout.disabled=true;
  tester.disabled=true;tester.textContent='جاري اختبار الرفع...';
  download.hidden=true;download.removeAttribute('href');
  report.textContent='1/4 — تجهيز ZIP تجريبي صغير (بدون بيانات عملاء)...';
  const stages=[];
  try{
   const zip=await window.TEKO_PACKAGE.bundle([{
    name:'test/teko-storage-check.txt',
    blob:new Blob(['TEKO STORE — Supabase private ZIP test (no customer information).'],{type:'text/plain;charset=utf-8'})
   }]);
   if(zip.size<22||zip.size>1024*1024)throw new Error('حجم ملف اختبار ZIP غير متوقع.');
   stages.push({stage:'zip',seconds:Math.round((performance.now()-began)/100)/10});
   report.textContent='2/4 — جاري رفع ملف ZIP صغير إلى مساحة Supabase الخاصة...';
   const link=await uploadZipForSupabase('TK-SMOKE-TEST',zip);
   stages.push({stage:'upload-and-sign',seconds:Math.round((performance.now()-began)/100)/10});
   // Downloading is the only definitive end-to-end validation that the link
   // works from another HTTP client. Never log the signed bearer URL or token.
   const checked=new URL(link);
   if(checked.origin!==new URL(ORDER_CLOUD.supabaseOrigin).origin||
      !checked.pathname.startsWith('/storage/v1/object/sign/teko-orders/orders/'))
     throw new Error('تم استلام رابط غير متوقع من Supabase.');
   download.href=link;
   download.hidden=false;
   report.textContent='3/4 — تم الرفع وإنشاء رابط. جاري فحص تنزيل ZIP...';
   const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),10000);
   let fileResponse;
   try{fileResponse=await fetch(link,{method:'GET',cache:'no-store',signal:ctrl.signal})}
   finally{clearTimeout(timeout)}
   if(!fileResponse.ok)throw new Error('فشل تنزيل الرابط الموقّع (HTTP '+fileResponse.status+').');
   const received=new Uint8Array(await fileResponse.arrayBuffer());
   if(received.byteLength!==zip.size||received[0]!==80||received[1]!==75||
      received[2]!==3||received[3]!==4){
    throw new Error('تم التنزيل لكن ملف ZIP مختلف عن الملف الذي رفعناه.');
   }
   const elapsed=Math.round((performance.now()-began)/100)/10;
   stages.push({stage:'download-verified',seconds:elapsed});
   report.textContent='✅ نجح اختبار الرفع + رابط التحميل + تنزيل ZIP في '+elapsed+' ثانية. الرابط متاح للتحميل التجريبي لمدة تصل إلى 7 أيام؛ الحذف التلقائي لم يُفعّل بعد.';
   cloudMessage('اختبار Supabase ناجح. لم يتم إرسال أي رسالة واتساب ولم تُستخدم بيانات عميل.');
   notify('نجح اختبار رفع وتحميل ZIP من Supabase');
  }catch(error){
   const elapsed=Math.round((performance.now()-began)/100)/10;
   report.textContent='❌ لم يكتمل الاختبار بعد '+elapsed+' ثانية: '+(error.message||'خطأ غير معروف')+
    (download.hidden?'':' — رابط الملف متاح للاختبار اليدوي بزر التحميل بالأسفل.');
   cloudMessage('فشل الاختبار التجريبي؛ رابط المتجر العادي لم يتأثر.');
  }finally{
   refreshChallenge();
   cloudUploading=false;cloudDeadlineAt=0;cloudPreparedZip=null;cloudCancelRequested=false;
   tester.disabled=false;tester.textContent='إعادة اختبار التخزين السحابي';
   checkout.disabled=false;
  }
 });
}
// V15: one checkout button, without additional sharing controls.
// WhatsApp links cannot attach local files directly: ZIP downloads, then the owner message opens.
async function prepareTemporaryCheckout(code=orderCode()){
 if(!validateOrder()||packageBusy||cloudUploading)return;
 packageBusy=true;
 const button=$('whatsappBtn'),label=button.textContent;
 button.disabled=true;button.textContent='جاري تجهيز الطلب...';
 // Open during the click, before asynchronous ZIP work, to avoid popup blockers.
 let tab=null;
 try{
  tab=window.open('about:blank','_blank');
  if(tab){
   tab.opener=null;
   tab.document.title='TEKO STORE — تجهيز الطلب';
   tab.document.body.innerHTML='<p dir="rtl" style="font:16px Tahoma,Arial,sans-serif;text-align:center;margin:12vh auto;max-width:460px;padding:20px">جاري تجهيز ملفات طلبك... سيتم فتح رسالة واتساب بعد تنزيل ZIP.</p>';
  }
 }catch(error){tab=null}
 try{
  const message=orderMessage(code);
  const zip=await buildOrderPackage(code);
  const filename='TEKO-ORDER-'+code+'.zip';
  saveBlob(zip,filename);
  recordOrder(code);
  const whatsappUrl='https://wa.me/201557229102?text='+encodeURIComponent(message);
  if(tab&&!tab.closed)tab.location.replace(whatsappUrl);
  else window.location.href=whatsappUrl;
  notify('تم تنزيل ZIP وفتح واتساب بالتفاصيل. أرفق الملف كمستند واضغط إرسال.');
 }catch(error){
  if(tab&&!tab.closed)tab.close();
  notify('تعذر تجهيز ZIP: '+(error.message||'أعد المحاولة'));
 }finally{
  button.disabled=false;button.textContent=label;packageBusy=false;
 }
}
function renderOrders(){$('orders').innerHTML=store.orders.length?store.orders.map(o=>`<div class="order"><b>${escapeHTML(o.code)}</b> · ${escapeHTML(o.name)} · ${o.total} ج.م<br>${escapeHTML(o.color)} · ${escapeHTML(o.size)} · ${o.qty} قطعة · محفوظ محليًا</div>`).join(''):'لا توجد طلبات محلية حتى الآن.'}
$('adminToggle').addEventListener('click',()=>{$('admin').classList.toggle('show');if($('admin').classList.contains('show'))$('admin').scrollIntoView({behavior:'smooth'})});
$('savePrice').addEventListener('click',()=>{store.price=Math.max(0,Number($('adminPrice').value)||650);store.discount=Math.max(0,Math.min(95,Number($('adminDiscount').value)||0));persist();renderPrice();notify('تم تحديث السعر محليًا في هذه التجربة')});
$('adminAddDesign').addEventListener('click',async()=>{const name=$('adminDesignName').value.trim(),file=$('adminDesignFile').files[0];if(!name||!file){notify('أدخل الاسم واختر ملف التصميم');return}if(file.size>2*1024*1024){notify('حد الصورة في المعرض المحلي 2 ميجابايت. رفع تصميمات المعرض لا يستخدم Supabase.');return}const src=await fileData(file);store.gallery.unshift({id:id(),name,src});if(!persist()){store.gallery.shift();return}renderGallery();$('adminDesignName').value='';$('adminDesignFile').value='';notify('تمت إضافة التصميم محليًا لهذا المتصفح فقط — بدون استخدام Supabase')});
// Initialize
window.TEKO_ONLY.bind();renderAll();renderPrice();renderGallery();renderOrders();loadImages();
