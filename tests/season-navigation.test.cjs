const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../cart.js'),'utf8'),html=fs.readFileSync(require.resolve('../index.html'),'utf8');
test('Season deep links open their own pages; studio and cart routes still work',()=>{
 const nodes={},win={scrollTo(){}},g={window:win,document:{body:{classList:{toggle(){}}},querySelectorAll:()=>[]},location:{},buyingCart:false,renderCart(){},renderSummary(){},$:id=>nodes[id]??={},setTimeout(){}};
 vm.createContext(g);vm.runInContext(source.slice(source.indexOf('function navigate('),source.indexOf('function designInfo(')),g);
 for(const [route,id] of [['summer','summerPage'],['winter','winterPage'],['studio','studioView'],['gallery','galleryPage'],['checkout','studioView'],['cart','cartPage'],['home','home']]){
  g.location.hash='#'+route;g.route();assert.deepEqual(Object.keys(nodes).filter(k=>!nodes[k].hidden),[id]);
 }
 const summer=html.match(/<section[^>]+id="summerPage"[^>]*>([\s\S]*?)<\/section>/)[1];assert.match(summer,/قريبًا/);assert.doesNotMatch(summer,/data-product-color|data-start-fresh|href="#checkout"/);
});
