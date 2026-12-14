/* Quote-only campaigns. Add {hash: SHA-256 of uppercase code, percent: integer,
   until: ISO timestamp or null} via a reviewed release. No stacking. */
const TekoCoupons=(()=>{
 const campaigns=[];
 async function lookup(value){
  const code=value.trim().toUpperCase();
  if(!/^[A-Z0-9_-]{3,32}$/.test(code)||!campaigns.length)return null;
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code));
  const hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  const rule=campaigns.find(c=>c.hash===hash);
  if(!rule||!Number.isInteger(rule.percent)||rule.percent<1||rule.percent>100)return null;
  if(rule.until!=null&&!(Date.parse(rule.until)>Date.now()))return null;
  return {code,percent:rule.percent,until:rule.until};
 }
 function calculate(subtotal,rule){
  const savings=rule?Math.round(subtotal*rule.percent)/100:0;
  return {subtotal,savings,total:Math.round((subtotal-savings)*100)/100};
 }
 async function describe(order){
  const promo=order.order_payload?.coupon;
  if(!promo)return '';
  const rule=await lookup(String(promo.code));
  const expected=calculate(650*Number(order.quantity),rule);
  if(!rule||expected.total!==Number(order.total_quote_egp)||promo.savings!==expected.savings||promo.percent!==rule.percent)
   return 'راجع صلاحية الكود والسعر قبل تأكيد الطلب';
  return rule.code+' • '+rule.percent+'% • توفير '+expected.savings+' ج.م (عرض مبدئي)';
 }
 return {lookup,calculate,describe};
})();
