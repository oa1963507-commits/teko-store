const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../coupons.js'),'utf8');
function rules(kind,amount,minimum=0){
 const fetch=async(url,opts)=>({ok:true,json:async()=>JSON.parse(opts.body).p_code==='EXAMPLE'?{code:'EXAMPLE',kind,amount,minimum}:null});
 return vm.runInNewContext(source+';TekoCoupons',{fetch,AbortSignal});
}
test('Percent codes ignore case, discount merchandise only and round to piastres',async()=>{
 const r=rules('percent',15),code=await r.lookup(' example ');
 assert.equal(r.calculate(650,code).total,552.5);
 assert.equal(r.calculate(1300,code).total,1105);
 assert.equal(r.calculate(1300,null).total,1300);
 assert.equal(await r.lookup('INVALID'),null);
});
test('Fixed discounts apply once, enforce minimum and never go negative',async()=>{
 const r=rules('fixed',90,1000),code=await r.lookup('EXAMPLE');
 assert.equal(r.calculate(650,code).total,650);
 assert.equal(r.calculate(1300,code).total,1210);
 assert.equal(r.calculate(1000,code).total,910);
 assert.equal(r.calculate(50,{...code,minimum:0}).total,0);
});
test('Malformed campaigns are refused',async()=>{
 for(const r of [rules('percent',-1),rules('fixed',0),rules('percent',101),rules('bad',10)])
  assert.equal(await r.lookup('EXAMPLE'),null);
});
test('Owner detail uses historical quote even after a campaign ends',async()=>{
 const r=rules('percent',15),coupon={...await r.lookup('EXAMPLE'),savings:195,total:1105,subtotal:1300};
 const o={order_payload:{coupon},quantity:2,total_quote_egp:1105};
 assert.match(await r.describe(o),/EXAMPLE/);
 assert.match(await r.describe({...o,total_quote_egp:100}),/راجع/);
});
