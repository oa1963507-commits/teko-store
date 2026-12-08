/* Read rendered mockups from the store's private, uncompressed ZIP format. */
(()=>{
"use strict";
const MAX_ZIP_BYTES=40*1024*1024;
const ZIP_MOCKUP=/^(?:mockups\/TEKO-|hoodies\/\d{2,3}-[a-z0-9]+\/mockups\/)(front|back|left|right)\.(jpg|png)$/i;
function readMockups(zip,buffer){
 const bytes=new DataView(buffer);
 const decoder=new TextDecoder();
 const images=[];
 for(let offset=0;offset+30<=bytes.byteLength;){
  if(bytes.getUint32(offset,true)!==0x04034b50)break;
  const flags=bytes.getUint16(offset+6,true);
  const method=bytes.getUint16(offset+8,true);
  const size=bytes.getUint32(offset+18,true);
  const nameLength=bytes.getUint16(offset+26,true);
  const dataOffset=offset+30+nameLength+bytes.getUint16(offset+28,true);
  const next=dataOffset+size;
  if((flags&9)||next>bytes.byteLength)throw Error("ملف الطلب بصيغة ZIP غير مدعومة.");
  const name=decoder.decode(new Uint8Array(buffer,offset+30,nameLength));
  const match=name.match(ZIP_MOCKUP);
  if(match&&method===0&&size>0){
   const type=match[2].toLowerCase()==="jpg"?"image/jpeg":"image/png";
   images.push({name,angle:match[1].toLowerCase(),blob:zip.slice(dataOffset,next,type)});
  }
  offset=next;
 }
 return images;
}
async function load(url,signal){
 const response=await fetch(url,{signal,cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"});
 if(!response.ok||!response.body)throw Error("ملف الطلب غير متاح.");
 const reader=response.body.getReader();
 const chunks=[];
 let size=0;
 try{
  for(;;){
   const {done,value}=await reader.read();
   if(done)break;
   size+=value.byteLength;
   if(size>MAX_ZIP_BYTES)throw Error("ملف الطلب أكبر من الحد المتاح للمعاينة.");
   chunks.push(value);
  }
 }finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
 const zip=new Blob(chunks);
 return readMockups(zip,await zip.arrayBuffer());
}
window.TEKO_ORDER_PREVIEWS={load};
})();
