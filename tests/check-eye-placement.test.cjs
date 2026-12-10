const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
test('Fit, drag, fill and zoom keep the photo editable in both axes',()=>{
 const d={template:'check-eyes-photo',onlyPhoto:'test',zoom:1},elements={};
 function get(id){return elements[id]??={on:{},addEventListener(k,f){this.on[k]=f},setPointerCapture(){},getBoundingClientRect(){return {width:590.5,height:195.5}}}}
 const g={document:{getElementById:get},window:{},current:()=>d,inkAsset:()=>({width:640,height:960}),snapshot(){},renderDesigns(){}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../only-you.js'),'utf8'),g);g.window.TEKO_ONLY.bind();
 get('eyeContain').on.click();assert(d.zoom<1&&d.freeCrop);
 const c=get('eyeCropCanvas'),before=[d.panX,d.panY];c.on.pointerdown({pointerId:2,clientX:10,clientY:10,button:0,preventDefault(){}});c.on.pointermove({pointerId:2,clientX:60,clientY:40});assert(d.panX>before[0]&&d.panY>before[1]);c.on.pointerup({pointerId:2});
 get('eyeCover').on.click();assert.equal(d.zoom,1);assert.equal(d.panX,50);assert.equal(d.panY,50);
 const z=get('onlyZoom');z.value='.3';z.on.input();assert.equal(d.zoom,.3);
});
