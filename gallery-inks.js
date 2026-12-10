// Shared artwork stays untouched. Each design instance owns its color substitutions.
window.TEKO_INKS=(()=>{
 const palettes=new WeakMap(),renders=new WeakMap(),valid=s=>/^#[0-9a-f]{6}$/i.test(s);
 const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
 const hex=v=>'#'+v.map(n=>Math.round(n).toString(16).padStart(2,'0')).join('');
 const dist=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
 function palette(im){
  if(palettes.has(im))return palettes.get(im);
  const c=document.createElement('canvas'),k=Math.min(1,256/Math.max(im.naturalWidth||im.width,im.naturalHeight||im.height));
  c.width=Math.max(1,Math.round((im.naturalWidth||im.width)*k));c.height=Math.max(1,Math.round((im.naturalHeight||im.height)*k));
  const p=c.getContext('2d',{willReadFrequently:true});p.drawImage(im,0,0,c.width,c.height);
  const a=p.getImageData(0,0,c.width,c.height).data,bins=new Map();
  for(let i=0;i<a.length;i+=4){if(a[i+3]<32)continue;
   const key=(a[i]>>4)*256+(a[i+1]>>4)*16+(a[i+2]>>4),bin=bins.get(key)||[0,0,0,0];
   const weight=a[i+3]/255;for(let j=0;j<3;j++)bin[j]+=a[i+j]*weight;bin[3]+=weight;bins.set(key,bin);}
  const colors=[];for(const b of [...bins.values()].sort((x,y)=>y[3]-x[3])){
   const v=b.slice(0,3).map(x=>Math.round(x/b[3]));if(colors.every(t=>dist(v,t)>44**2))colors.push(v);if(colors.length===8)break;
  }
  const out=colors.map(hex);palettes.set(im,out);return out;
 }
 function art(d,im){
  const entries=Object.entries(d.inkMap||{}).filter(([a,b])=>valid(a)&&valid(b)&&a!==b);
  if(!entries.length)return im;
  const key=JSON.stringify(entries),cached=renders.get(d);if(cached?.key===key&&cached.im===im)return cached.c;
  const c=document.createElement('canvas');c.width=im.naturalWidth||im.width;c.height=im.naturalHeight||im.height;
  const p=c.getContext('2d',{willReadFrequently:true});p.drawImage(im,0,0);
  const data=p.getImageData(0,0,c.width,c.height),a=data.data;
  const list=palette(im).map(h=>({src:rgb(h),dst:valid(d.inkMap[h])?rgb(d.inkMap[h]):null}));
  const lookup=new Int16Array(32768);lookup.fill(-2);
  for(let i=0;i<a.length;i+=4){if(!a[i+3])continue;
   const r=a[i],g=a[i+1],b=a[i+2],idx=(r>>3)*1024+(g>>3)*32+(b>>3);let n=lookup[idx];
   if(n===-2){let best=58**2;n=-1;const v=[(r&248)+3,(g&248)+3,(b&248)+3];for(let j=0;j<list.length;j++){const dif=dist(v,list[j].src);if(dif<best){best=dif;n=j;}}lookup[idx]=n;}
   if(n<0||!list[n].dst)continue;const {src,dst}=list[n];
   for(let j=0;j<3;j++)a[i+j]=dst[j]+a[i+j]-src[j];
  }
  p.putImageData(data,0,0);renders.set(d,{key,c,im});return c;
 }
 return {art,palette};
})();
