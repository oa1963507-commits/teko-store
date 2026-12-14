const TekoQuote=(()=>{
 let active=null,waiting=false;
 const boxes=[];
 function quote(sum){return TekoCoupons.calculate(sum,active)}
 function data(sum){
  if(!active||sum<active.minimum)return {};
  return {coupon:{...active,...quote(sum)}};
 }
 function line(sum){
  if(!active)return '';
  if(sum<active.minimum)return 'الحد الأدنى للكود '+active.minimum+' ج.م. زوّد الكمية أو شيل الكود';
  return 'كود الخصم '+active.code+' • وفّرت '+quote(sum).savings+' ج.م';
 }
 function valid(sum){
  if(active&&sum<active.minimum){notify(line(sum));return false}
  if(waiting){notify('استنى التحقق من الكود');return false}
  if(active&&((active.until&&Date.parse(active.until)<=Date.now())||store.discount>0)){
   active=null;refresh('الكود لم يعد متاحًا. راجع الإجمالي قبل التأكيد.');notify('راجع السعر بعد إلغاء الخصم');return false;
  }
  return true;
 }
 function refresh(msg){
  orderDraftCode=null;
  for(const box of boxes){
   const input=box.querySelector('input');
   input.readOnly=!!active;
   input.value=active?.code||'';
   box.querySelector('button').textContent=active?'إزالة':'تطبيق';
   box.querySelector('output').textContent=msg;
   if(active)box.open=true;
  }
  window.TEKO_CART?.refreshQuote();
  renderPrice();
 }
 function mount(anchor){
  const box=document.createElement('details');box.className='promo-box';
  box.innerHTML='<summary>عندك كود خصم؟</summary><div class="promo-line"><input aria-label="كود الخصم" dir="ltr" maxlength="32" autocomplete="off" autocapitalize="characters" placeholder="CODE"><button type="button">تطبيق</button></div><output aria-live="polite"></output>';
  anchor.before(box);boxes.push(box);
  const input=box.querySelector('input'),btn=box.querySelector('button'),msg=box.querySelector('output');
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();btn.click()}};
  btn.onclick=async()=>{
   if(waiting||cloudUploading||packageBusy)return;
   if(active){active=null;refresh('تمت إزالة الكود');return}
   if(store.discount>0){msg.textContent='مينفعش تجمع بين خصمين';return}
   waiting=true;btn.disabled=true;input.disabled=true;
   try{
    active=await TekoCoupons.lookup(input.value);
    if(active){
     const sum=box.closest('#cartPage')||window.TEKO_CART?.isCheckoutActive()?window.TEKO_CART.subtotal():Math.max(1,parseInt($('quantity').value)||1)*price();
     if(sum<active.minimum){msg.textContent='الحد الأدنى للكود '+active.minimum+' ج.م';active=null;return}
     refresh('الكود '+active.code+' • الخصم قبل الشحن');
    }
    else msg.textContent='الكود غير صحيح أو انتهت صلاحيته';
   }catch{msg.textContent='تعذّر التحقق من الكود. حاول تاني'}
   finally{waiting=false;btn.disabled=false;input.disabled=false}
  };
 }
 async function recheck(order){
  const p=order?.coupon;if(!p)return;
  const rule=await TekoCoupons.lookup(p.code);
  if(!rule||rule.amount!==p.amount||rule.kind!==p.kind||p.subtotal<rule.minimum||p.total!==TekoCoupons.calculate(p.subtotal,rule).total){
   active=null;refresh('الكود لم يعد متاحًا. راجع الإجمالي قبل التأكيد.');
   throw Error('الكود متوقف أو انتهت صلاحيته أو نفد عدد الاستخدامات. راجع الإجمالي.');
  }
 }
 return {quote,data,line,valid,mount,recheck,get applied(){return !!active}};
})();
