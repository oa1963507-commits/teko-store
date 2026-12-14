(()=>{
 const el=id=>document.getElementById(id),form=el('offerForm'),list=el('offerList'),msg=el('offerMessage');
 const egp=n=>Number(n).toLocaleString('ar-EG')+' ج.م';
 const date=t=>new Date(t).toLocaleString('ar-EG',{timeZone:'Africa/Cairo',dateStyle:'short',timeStyle:'short'});
 let serial=0,busy=false;
 function draw(rows){
  list.replaceChildren();
  if(!rows.length)list.textContent='لسه مفيش أكواد خصم. أنشئ أول كود من النموذج.';
  for(const c of rows){
   const card=document.createElement('article');
   const line=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;card.append(node);return node};
   line('strong',c.code).dir='ltr';
   const state=!c.enabled?'متوقف':Date.parse(c.starts)>Date.now()?'مجدول':c.ends&&Date.parse(c.ends)<=Date.now()?'منتهي':c.cap&&c.uses>=c.cap?'نفد العدد':'فعّال';
   line('b',state+' • '+(c.kind==='fixed'?egp(c.amount):c.amount+'٪'));
   line('div','الحد الأدنى '+egp(c.minimum)+' · الاستخدامات '+c.uses+' / '+(c.cap||'غير محدود'));
   line('div','من '+date(c.starts)+(c.ends?' حتى '+date(c.ends):' · بدون انتهاء'));
   line('div','قيمة الطلبات '+egp(c.orders)+' · التوفير '+egp(c.saved));
   line('b','قيمة الطلبات المسلّمة '+egp(c.sales));
   const actions=line('div','');
   const toggle=document.createElement('button');toggle.textContent=c.enabled?'إيقاف':'تفعيل';
   toggle.onclick=()=>send('switch',{code:c.code,enabled:!c.enabled});
   const copy=document.createElement('button');copy.className='alt';copy.textContent='نسخ الكود';
   copy.onclick=async()=>{try{await navigator.clipboard.writeText(c.code);msg.textContent='تم نسخ '+c.code}catch{msg.textContent=c.code}};
   actions.append(toggle,copy);
  }
 }
 async function send(op,payload={}){
  if(busy)return;
  busy=true;const seq=++serial;
  msg.textContent='جاري التحديث…';form.querySelector('fieldset').disabled=true;
  try{
   const rows=await TekoCoupons.admin(op,payload);
   if(seq!==serial)return;
   draw(rows);
   if(op==='create'){form.reset();limits()}
   msg.textContent=op==='list'?'':op==='create'?'تم إنشاء '+payload.code+(payload.enabled?' حسب المواعيد المحددة':' وهو متوقف'):'تم تحديث '+payload.code;
  }catch(e){
   if(seq===serial)msg.textContent=e.code==='23505'?'الكود مستخدم قبل كده. اختار اسم مختلف.':e.code==='23514'?'راجع القيمة وتاريخ الانتهاء.':'تعذّر تحديث الأكواد. راجع الاتصال وجلسة المالك ثم حدّث القائمة.';
  }finally{if(seq===serial){busy=false;form.querySelector('fieldset').disabled=false}}
 }
 function limits(){form.elements.amount.max=form.elements.kind.value==='percent'?100:99999999}
 form.elements.kind.onchange=limits;limits();
 form.onsubmit=e=>{
  e.preventDefault();const data=Object.fromEntries(new FormData(form));
  data.code=data.code.trim().toUpperCase();data.enabled=form.elements.enabled.checked;
  for(const k of ['starts','ends','cap','minimum'])if(!data[k])data[k]=null;
  if(data.ends&&data.starts&&data.ends<=data.starts){msg.textContent='النهاية لازم تكون بعد البداية';return}
  send('create',data);
 };
 el('offersRefresh').onclick=()=>send('list');
 el('tabCoupons').addEventListener('click',()=>send('list'));
 window.addEventListener('teko-owner-signout',()=>{serial++;busy=false;list.replaceChildren();msg.textContent='';form.reset();limits();form.querySelector('fieldset').disabled=false;el('couponsPanel').hidden=true});
})();
