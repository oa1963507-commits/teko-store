const test=require('node:test'),assert=require('node:assert/strict');
const {sampleBorder,mask,bounds}=require('../artwork-cutout.js');
test('Burgundy fabric disappears while red and white print remains inside the selected area',()=>{
 const w=12,h=9,a=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)a.set(x>=3&&x<=8&&y>=2&&y<=6?(x%2?[241,32,42,255]:[245,240,242,255]):[36+x,5,14,255],(y*w+x)*4);
 const out=mask(a,sampleBorder(a,w,h),25);
 assert.deepEqual(bounds(out,w,h),{x:3,y:2,w:6,h:5});assert.equal(out[(3*w+3)*4+3],255);assert.equal(a[3],255);
});
test('Original alpha survives and a fully removed image has no printable bounds',()=>{
 const a=Uint8ClampedArray.from([0,0,0,0,10,100,200,128,255,255,255,255]);const out=mask(a,[[255,255,255]],10);
 assert.deepEqual([...out].filter((_,i)=>i%4===3),[0,128,0]);assert.deepEqual(bounds(out,3,1),{x:1,y:0,w:1,h:1});
 assert.equal(bounds(mask(a,[[255,255,255],[10,100,200]],10),3,1),null);
});
