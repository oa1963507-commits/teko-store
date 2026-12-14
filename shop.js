/* Browse all real variants without changing the draft until the customer confirms. */
(()=>{
 const grid=document.querySelector('#winterPage .home-grid');
 const src=(name,side)=>COLOR_SLUGS[name]?realPhotoPath(name,side):ASSETS[side];
 const money=()=>price().toLocaleString('ar-EG')+' ج.م';
 const order=[1,0,3,2,4,5,6,7];
 const modal=document.createElement('dialog');
 modal.id='variant';modal.setAttribute('aria-labelledby','variantName');
 modal.innerHTML=`<div class="vtop"><strong id="variantName"></strong><button aria-label="إغلاق" data-close>×</button></div>
 <div class="vbody"><div><img id="variantPic" alt=""><div class="vrow" id="vSides"></div></div>
 <div><div class="vline"><b>هودي أوفر سايز</b><b id="vPrice"></b></div>
 <div id="vColors"></div><div class="vline"><b>اختار مقاسك</b><small>القياسات بالسم</small></div>
 <table><thead><tr><th>المقاس</th><th>عرض الصدر</th><th>الطول</th><th>الكم</th></tr></thead><tbody></tbody></table>
 <button id="wear">ابدأ التصميم ←</button></div></div>`;
 document.body.append(modal);
 let picked,side,fit;
 const pic=$('variantPic');
 function refresh(){
  const name=COLORS[picked][0];
  $('variantName').textContent='هودي • '+name;
  $('vPrice').textContent=money();
  pic.alt='هودي '+name+' — '+VIEW_NAMES[side];pic.src=src(name,side);
  modal.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.choice===String(picked)));
  modal.querySelectorAll('[data-side]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.side===side));
  modal.querySelectorAll('[data-fit]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.fit===fit);b.closest('tr').classList.toggle('chosen',b.dataset.fit===fit)});
  $('wear').textContent='صمّم الهودي • '+fit+' ←';
 }
 $('vColors').innerHTML=COLORS.map(([name,hex],i)=>`<button data-choice="${i}" aria-label="${name}" style="--sw:${hex}"></button>`).join('');
 $('vSides').innerHTML=Object.entries(VIEW_NAMES).map(([k,v])=>`<button data-side="${k}">${v}</button>`).join('');
 modal.querySelector('tbody').innerHTML=Object.entries(SIZES).map(([key,vals])=>`<tr><td><button data-fit="${key}">${key}</button></td>${vals.map(n=>'<td>'+n+'</td>').join('')}</tr>`).join('');
 modal.onclick=e=>{
  const t=e.target.closest('button,tr');
  if(!t)return;
  if(t.hasAttribute('data-close'))return modal.close();
  if(t.id==='wear'){
   modal.close();size=fit;
   if(document.body.classList.contains('studio-mode')){color=COLORS[picked];renderAll();drawBackground();prefetchSelectedColor(color[0]);return;}
   grid.querySelector('[data-product-color="'+COLORS[picked][0]+'"]').click();
   selectView('front');return;
  }
  if(t.dataset.choice!==undefined)picked=+t.dataset.choice;
  if(t.dataset.side)side=t.dataset.side;
  const row=t.closest('tbody tr');if(row)fit=row.querySelector('button').dataset.fit;
  refresh();
 };
 function show(i){picked=i;fit=size;side='front';refresh();modal.showModal();modal.scrollTop=0}
 const sample=grid.firstElementChild;
 const cards=order.map(i=>{
  const card=sample.cloneNode(true),[name,hex]=COLORS[i];
  const open=document.createElement('button');open.className='variant-open';
  open.setAttribute('aria-label','صور ومقاسات الهودي '+name);
  open.innerHTML=`<img loading="lazy" src="${src(name,'front')}" alt="هودي ${name}"><span>الصور والمقاسات</span>`;
  open.onclick=()=>show(i);card.querySelector('.home-product-art').replaceChildren(open);
  card.querySelector('.home-product-footer').innerHTML=`<div><strong><i style="background:${hex}"></i>${name}</strong><small>${money()}</small></div><a href="#studio" data-product-color="${name}">صمّمه ←</a>`;
  return card;
 });
 grid.replaceChildren(...cards);
 const bar=document.createElement('div');bar.className='studioShortcuts';
 bar.innerHTML='<button>اللون والمقاس</button><button>رفع صورة</button><button>كتابة</button><button>تعديل</button>';
 const views=$('viewButtons'),original=views.previousElementSibling;views.after(bar);
 const jump=el=>el.scrollIntoView({block:'start',behavior:'instant'});
 const [variant,upload,write,edit]=bar.children;
 variant.onclick=()=>show(COLORS.findIndex(c=>c[0]===color[0]));
 for(const [btn,key] of [[upload,'upload'],[write,'text']])btn.onclick=()=>{
  document.querySelector('[data-tab="'+key+'"]').click();jump($('designs'));
 };
 edit.onclick=()=>{
  if(!current())return notify('اختار رسمة أو كتابة على الهودي الأول');
  const target=[$('templateInks'),$('onlyTools'),$('heartInitialTools'),$('selectedTextTools')].find(el=>el.getClientRects().length);
  if(!target)$('printAdvanced').open=true;
  jump(target||$('printAdvanced'));
 };
 const more=document.createElement('details');more.id='printAdvanced';
 more.innerHTML='<summary>المقاسات الدقيقة وترتيب الطبقات</summary>';
 const tools=$('editTools');tools.before(more);
 const txt=$('selectedTextTools');more.after(txt);more.append(tools);
 const mobile=matchMedia('(max-width:850px)');
 function sync(){more.open=!mobile.matches;if(mobile.matches)$('photo').closest('.stagewrap').after(views,bar);else original.after(views,bar)}
 sync();mobile.addEventListener('change',sync);
 const back=document.createElement('button');back.className='studioBack';back.textContent='↑ رجوع لمعاينة الهودي';
 back.onclick=()=>jump(document.querySelector('.stagepanel'));document.querySelector('#editor .controls').append(back);
 new ResizeObserver(()=>positionQuickDock()).observe($('photo'));
})();
