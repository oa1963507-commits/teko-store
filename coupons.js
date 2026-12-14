// The database checks the final discount atomically when the order is registered.
const TekoCoupons=(()=>{
 const origin='https://kopsyfhpcilafuesgjti.supabase.co';
 const key='sb_publishable_-Oea1-ooIBXP2pzTiZiXSw_nHjqjNKd';
 async function rpc(name,body,token){
  const headers={apikey:key,'Content-Type':'application/json'};
  if(token)headers.Authorization='Bearer '+token;
  const r=await fetch(origin+'/rest/v1/rpc/teko_coupon_'+name,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(12000)});
  const data=await r.json();
  if(!r.ok)throw Object.assign(new Error('Coupon request failed'),{code:data?.code});
  return data;
 }
 async function lookup(value){
  const code=value.trim().toUpperCase();
  if(!/^[A-Z0-9_-]{3,32}$/.test(code))return null;
  const rule=await rpc('quote',{p_code:code});
  if(!rule||rule.code!==code||!['percent','fixed'].includes(rule.kind)||!(rule.amount>0)||!Number.isFinite(rule.amount)||rule.kind==='percent'&&rule.amount>100)return null;
  return rule;
 }
 function calculate(subtotal,rule){
  let savings=0;
  if(rule&&subtotal>=rule.minimum)savings=Math.min(subtotal,rule.kind==='fixed'?rule.amount:Math.round(subtotal*rule.amount)/100);
  return {subtotal,savings,total:Math.round((subtotal-savings)*100)/100};
 }
 async function describe(order){
  const p=order.order_payload?.coupon;
  if(!p)return '';
  if(!/^[A-Z0-9_-]{3,32}$/.test(p.code)||p.total!==Number(order.total_quote_egp)||!(p.savings>0))return 'راجع الكود والسعر';
  return p.code+' • توفير '+p.savings+' ج.م • قبل الخصم '+p.subtotal+' ج.م';
 }
 return {lookup,calculate,describe,admin:async(op,payload)=>rpc('admin',{op,payload},await window.TEKO_OWNER_AUTH.getToken())};
})();
