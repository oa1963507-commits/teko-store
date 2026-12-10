const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=f=>fs.readFileSync(require.resolve('../'+f),'utf8');
test('Backing resolution follows device pixels with a memory ceiling',()=>{
 const js=source('app.js'),g={};vm.runInNewContext(js.slice(js.indexOf('function editorInkWidth('),js.indexOf('function paintInk(')),g);
 assert.equal(g.editorInkWidth(320,1),1122);assert.equal(g.editorInkWidth(525,3),1575);assert.equal(g.editorInkWidth(1200,4),2244);
});
test('Dragging keeps screen-density artwork and normalized placement without CPU readback',()=>{
 const sizes=[],draws=[];
 const context=()=>({save(){},restore(){},drawImage(...args){draws.push(args)},getImageData(){throw Error('drag must not read pixels')}});
 const doc={createElement(){const c={getContext:context};sizes.push(c);return c}};
 const g={window:{},document:doc};vm.runInNewContext(source('fabric.js'),g);g.window.TEKO_FABRIC.print(context(),{},{},{x:.25,y:.25,w:.5,h:.25},false,1.5);
 assert.ok(sizes[0].width>=561*1.5);assert.deepEqual(draws.at(-1).slice(1),[280.5,350.5,561,350.5]);
});
