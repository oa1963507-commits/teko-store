const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const source=fs.readFileSync(require.resolve('../coupons.js'),'utf8');
const hash=crypto.createHash('sha256').update('EXAMPLE').digest('hex');
function rules(percent,until){
 const replacement='const campaigns='+JSON.stringify([{hash,percent,until}])+';';
 return vm.runInNewContext(source.replace('const campaigns=[];',replacement)+';TekoCoupons',{crypto:crypto.webcrypto,TextEncoder});
}
test('A coupon discounts only merchandise and tolerates case and whitespace',async()=>{
 const r=rules(15,null),code=await r.lookup(' example ');
 assert.equal(r.calculate(650,code).total,552.5);
 assert.equal(r.calculate(1300,code).total,1105);
 assert.equal(r.calculate(1300,null).total,1300);
 assert.equal(await r.lookup('INVALID'),null);
});
test('Expired and malformed campaigns are refused',async()=>{
 for(const r of [rules(15,'2000-01-01T00:00:00Z'),rules(10,'bad'),rules(-1,null),rules(101,null)])
  assert.equal(await r.lookup('EXAMPLE'),null);
});
test('Owner details flag mismatched quote totals',async()=>{
 const r=rules(15,null),coupon={...await r.lookup('EXAMPLE'),savings:195};
 const o={order_payload:{coupon},quantity:2,total_quote_egp:1105};
 assert.match(await r.describe(o),/EXAMPLE/);
 assert.match(await r.describe({...o,total_quote_egp:100}),/راجع/);
});
