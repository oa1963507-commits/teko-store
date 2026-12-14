const TekoQuote=(()=>{
 let active=null,waiting=false;
 const boxes=[];
 function quote(sum){return TekoCoupons.calculate(sum,active)}
 function data(sum){
  if(!active)return {};
  return {coupon:{...active,...quote(sum)}};
 }
 function line(sum){return active?'كود الخصم '+active.code+' ('+active.percent+'%) • وفّرت '+quote(sum).savings+' ج.م':'نظام الأسعار العادي'}
 function valid(){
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
    if(active)refresh('تم تطبيق خصم '+active.percent+'٪ على المنتجات قبل الشحن');
    else msg.textContent='الكود غير صحيح أو انتهت صلاحيته';
   }catch{msg.textContent='تعذّر التحقق من الكود. حاول تاني'}
   finally{waiting=false;btn.disabled=false;input.disabled=false}
  };
 }
 return {quote,data,line,valid,mount,get applied(){return !!active}};
})();
