const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const js=fs.readFileSync(require.resolve('../app.js'),'utf8');
function harness(){
 const d={w:13,h:26,x:.32,y:.39,rotation:-34},nodes=new Map();
 function $(id){if(!nodes.has(id))nodes.set(id,{style:{},offsetHeight:70,listeners:{},setAttribute(){},addEventListener(e,f){this.listeners[e]=f}});return nodes.get(id);}
 const e={d,current:()=>d,$,window:$('window'),layer:{clientWidth:340,clientHeight:425},PRINT_LIMITS:{width:40,height:60},rotationOf:d=>d.rotation,
 size:'M',SIZES:{M:[60]},quickMenuOpen:false,closeQuickMenu(){},snapshot(){e.count++},count:0,scheduleInk(){},renderDesigns(){e.syncAdjust(d);e.positionQuickDock()}};
 vm.createContext(e);
 vm.runInContext(js.slice(js.indexOf('function scaleW'),js.indexOf('function insideSurface'))+js.slice(js.indexOf('let nearGesture='),js.indexOf('function renderQuickDock()')),e);
 return e;
}
test('Scale keeps center, proportions and rotation, with one undo per gesture',()=>{
 const e=harness(),d=e.d,center=()=>{const b=e.getBounds(d);return [b.x+b.w/2,b.y+b.h/2]},orig=center();
 e.renderDesigns();const field=e.$('nearSize'),dock=e.$('quickDesignDock'),pos={...dock.style};
 assert.equal(+field.max,30);field.listeners.pointerdown();for(const w of [22,30]){field.value=w;field.listeners.input()}
 assert.equal(e.count,1);assert.ok(Math.abs(d.h-60)<1e-10);assert.equal(d.rotation,-34);assert.deepEqual(dock.style,pos);
 assert.ok(center().every((x,i)=>Math.abs(x-orig[i])<1e-10));field.listeners.change();
 const angle=e.$('nearAngle');angle.value=92;angle.listeners.input();assert.equal(d.rotation,92);assert.equal(d.w,30);assert.equal(e.count,2);
});
test('Toolbar fits the preview and clears selected artwork near the top and bottom',()=>{
 const e=harness();
 for(const w of [275,340,700])for(const y of [.02,.7]){
  const h=w*1.25,b={x:.84,y,w:.14,h:.16},width=Math.min(w-8,276),height=70,p=e.placeAdjust(w,h,b,width,height);
  assert.ok(p.x>=0&&p.x+width<=w&&p.y>=0&&p.y+height<=h);
  assert.ok(p.y>=h*(b.y+b.h)||p.y+height<=b.y*h);
 }
});
