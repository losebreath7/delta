const recipient=window.deltaPublic?.contacts.email||'info@deltacs.kz';
import {categories as initialCategories,products as initialProducts} from './products.js?v=catalog38';
let categories=initialCategories, products=initialProducts;
if(window.deltaPublic){categories=["Всё",...window.deltaPublic.categories];products=window.deltaPublic.products;}
try {
  const response=window.deltaPublic?null:await fetch('/admin/api.php?action=public',{cache:'no-store',signal:AbortSignal.timeout(6000)});
  const data=window.deltaPublic||(response.ok && response.headers.get('content-type')?.includes('application/json') ? await response.json() : null);
  if(data){
    const grid=document.querySelector('#certificates .cert-grid');
    const template=grid.querySelector('a');
    const links=data.certificates.map(({name,image})=>{
      const a=template.cloneNode(true);
      a.href=image;
      a.setAttribute('aria-label',name+' — открыть в новой вкладке');
      a.querySelector('img').src=image;
      a.querySelector('span').firstChild.textContent=name;
      return a;
    });
    grid.replaceChildren(...links);
    document.querySelectorAll('[data-certificates]').forEach(a=>a.style.display=links.length?'':'none');
    categories=['Всё',...data.categories];
    products=data.products;
  }
} catch(error){console.warn('DELTA: используется встроенный каталог',error);}
const section=document.querySelector('#catalog');
const filters=section.querySelector('.catalog-filters'),grid=section.querySelector('.catalog-grid'),search=section.querySelector('input[type=search]'),empty=section.querySelector('.catalog-empty'),result=section.querySelector('.catalog-result');
const productDialog=document.querySelector('#catalog-product-dialog'),cartDialog=document.querySelector('#catalog-cart-dialog');
const amounts=new Map(products.map(p=>[p.id,1])),known=new Map(products.map(p=>[p.id,p]));
const MAX=999,STORAGE='delta-catalog-cart-v1';
const clampQty=value=>Math.max(1,Math.min(MAX,Math.floor(Number(value)||1)));
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let cart=new Map(),category='Всё',query='',selected=null,toastTimer;
let rememberCart=false;
try{rememberCart=localStorage.getItem('delta-save-cart-v1')==='yes';
if(!rememberCart)localStorage.removeItem(STORAGE);
const data=JSON.parse(localStorage.getItem(STORAGE)||'[]');if(Array.isArray(data))for(const entry of data){if(Array.isArray(entry)&&known.has(entry[0])&&Number.isFinite(entry[1])&&entry[1]>0)cart.set(entry[0],clampQty(entry[1]));}}catch{}
const bag='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14v14H5zM9 10V5a3 3 0 0 1 6 0v5"/></svg>';
function qtyMarkup(q,prefix=''){return `<div class="catalog-quantity"><button type="button" data-${prefix}dec aria-label="Уменьшить количество">−</button><output aria-label="Количество">${q}</output><button type="button" data-${prefix}inc aria-label="Увеличить количество">+</button></div>`;}
function countCart(){return [...cart.values()].reduce((a,b)=>a+b,0);}
function updateCart(){try{if(rememberCart&&cart.size)localStorage.setItem(STORAGE,JSON.stringify([...cart]));else localStorage.removeItem(STORAGE);}catch{}section.querySelector('[data-cart-count]').textContent=countCart();if(cartDialog.open)renderCart();}
function toast(text){const el=section.querySelector('.catalog-toast');el.textContent=text;el.classList.add('is-visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('is-visible'),2200);}
function add(id,qty){cart.set(id,clampQty((cart.get(id)||0)+qty));updateCart();toast(`${known.get(id).name} — добавлено в корзину`);}
function render(){const list=products.filter(p=>(category==='Всё'||p.category===category)&&(`${p.name} ${p.category} ${p.description}`).toLocaleLowerCase('ru').includes(query));
 grid.innerHTML=list.map(p=>`<article class="catalog-card" data-product="${escape(p.id)}" aria-label="${escape(p.name)}"><div class="catalog-card-image"><img src="${escape(p.image)}" alt="${escape(p.name)}" loading="lazy" decoding="async" width="260" height="180"></div><h3>${window.deltaPublic?'<a href="/product.php?id='+encodeURIComponent(p.id)+'">'+escape(p.name)+'</a>':escape(p.name)}</h3><p class="catalog-card-description">${escape(p.description)}</p><div class="catalog-card-controls"><button type="button" class="catalog-round" data-info aria-label="Характеристики ${escape(p.name)}">i</button>${qtyMarkup(amounts.get(p.id))}<button type="button" class="catalog-round" data-add aria-label="Добавить ${escape(p.name)} в корзину">${bag}</button></div></article>`).join('');
 empty.hidden=list.length>0;result.textContent=`Найдено товаров: ${list.length}`;
 requestAnimationFrame(()=>{window.dispatchEvent(new Event('delta:catalog-layout'));});
}
filters.innerHTML=categories.map(c=>`<button type="button" data-category="${escape(c)}" aria-pressed="${c===category}">${escape(c)}</button>`).join('');
filters.addEventListener('click',e=>{const btn=e.target.closest('[data-category]');if(!btn)return;category=btn.dataset.category;filters.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));render();});
search.addEventListener('input',()=>{query=search.value.trim().toLocaleLowerCase('ru');render();});
section.querySelector('[data-reset]').addEventListener('click',()=>{category='Всё';query='';search.value='';filters.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category==='Всё')));render();search.focus();});
function openDialog(dialog){document.querySelector('.catalog-toast').classList.remove('is-visible');dialog.showModal();dialog.focus({preventScroll:true});dialog.querySelector('.catalog-scroll').scrollTop=0;window.smoothScroll?.stop?.();}
for(const dialog of [productDialog,cartDialog]){dialog.querySelector('.catalog-dialog-close').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>window.smoothScroll?.start?.());dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();});}
const strip=productDialog.querySelector('.photo-strip');
const controls=productDialog.querySelector('.photo-controls');
const counter=controls.querySelector('output');
const formatIndex=n=>String(n).padStart(2,'0');
let currentPhoto=0;
function updateCounter(i){
  currentPhoto=i;
  const label=formatIndex(i+1)+' / '+formatIndex(strip.childElementCount);
  if(counter.textContent!==label)counter.textContent=label;
}
function showGallery(product){
  const files=product.gallery?.length?product.gallery:[product.image];
  controls.hidden=files.length===1;
  strip.replaceChildren(...files.map((src,i)=>{
    const image=new Image();
    image.alt=product.name+' — фото '+(i+1)+' из '+files.length;
    image.draggable=false;
    image.decoding='async';
    image.addEventListener('error',()=>{ image.src=product.image; },{once:true});
    image.src=src;
    return image;
  }));
  updateCounter(0);
}
function changePhoto(step){
  const total=strip.childElementCount;
  const next=(currentPhoto+step+total)%total;
  updateCounter(next);
  strip.scrollTo({left:next*strip.clientWidth,behavior:Math.abs(strip.scrollLeft/strip.clientWidth-next)>1.1||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
strip.addEventListener('scroll',()=>{
  if(strip.clientWidth)updateCounter(Math.max(0,Math.min(strip.childElementCount-1,Math.round(strip.scrollLeft/strip.clientWidth))));
},{passive:true});
controls.querySelector('[data-prev]').onclick=()=>changePhoto(-1);
controls.querySelector('[data-next]').onclick=()=>changePhoto(1);
productDialog.addEventListener('keydown',e=>{
  if(controls.hidden||e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  changePhoto(e.key==='ArrowRight'?1:-1);
});
function openProduct(id){selected=id;const p=known.get(id);showGallery(p);productDialog.querySelector('.catalog-detail-category').textContent=p.category;productDialog.querySelector('h2').textContent=p.name;const description=productDialog.querySelector('.catalog-detail-description');description.textContent=p.details;description.hidden=!p.details;const specs=productDialog.querySelector('.catalog-detail-specs');specs.replaceChildren();for(const s of p.specs||[]){const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=s.name;dd.textContent=s.value;row.append(dt,dd);specs.append(row);}specs.hidden=!specs.children.length;productDialog.querySelector('[data-modal-add]').textContent=`Добавить в корзину · ${amounts.get(id)} шт.`;openDialog(productDialog);strip.scrollLeft=0;}
grid.addEventListener('click',e=>{const card=e.target.closest('[data-product]');if(!card)return;const id=card.dataset.product;if(e.target.closest('[data-info]'))openProduct(id);if(e.target.closest('[data-inc]'))amounts.set(id,clampQty(amounts.get(id)+1));if(e.target.closest('[data-dec]'))amounts.set(id,Math.max(1,amounts.get(id)-1));if(e.target.closest('[data-add]')){add(id,amounts.get(id));const b=card.querySelector('[data-add]');b.classList.add('is-added');setTimeout(()=>b.classList.remove('is-added'),900);}card.querySelector('output').textContent=amounts.get(id);});
productDialog.querySelector('[data-modal-add]').addEventListener('click',()=>{if(!selected)return;add(selected,amounts.get(selected));productDialog.querySelector('[data-modal-add]').textContent='Добавлено ✓';});
const checkout=cartDialog.querySelector('[data-checkout]');
const permission=cartDialog.querySelector('.delta-permission input');
const orderNote=cartDialog.querySelector('.catalog-order-note');
const copyOrder=orderNote.querySelector('[data-copy-order]');
const orderText=orderNote.querySelector('textarea');
function orderBody(){
 return ['Здравствуйте! Хочу купить оборудование:', '', ...Array.from(cart,([id,q])=>known.get(id).name+' — '+q+' шт.'),'','Всего: '+countCart()+' шт.','','ФИО: ','','Даю согласие ИП Габдулину Т. Р. на сбор и обработку моих персональных данных по условиям от 29.12.2026 https://deltacs.kz/privacy.html#consent'].join('\r\n');
}
const buyer=document.querySelector('#buyer'), statusNote=document.querySelector('#order-status');
checkout.addEventListener('click',async()=>{
 if(!cart.size||!permission.reportValidity())return;
 if(window.deltaInbox){
   const [name,phone]=buyer.querySelectorAll('input');
   if(!name.reportValidity()||!phone.reportValidity())return;
   checkout.disabled=true;statusNote.textContent='Отправляем…';
   try{
     const res=await fetch('/request.php',{method:'POST',headers:{'X-Delta':'1'},body:new URLSearchParams({name:name.value,phone:phone.value,consent:'yes',cart:JSON.stringify(Object.fromEntries(cart))})});
     if(!res.ok||await res.json()!==true)throw Error(res.status);
     cart.clear();updateCart();renderCart();name.value=phone.value='';permission.checked=false;
     statusNote.textContent='Заказ принят. Мы свяжемся с вами.';
   }catch(e){statusNote.textContent=e.message==='429'?'Подождите минуту и попробуйте снова.':'Проверьте имя и телефон или напишите на '+recipient;checkout.disabled=false}
   return;
 }
 const link='mailto:'+recipient+'?subject='+encodeURIComponent('DELTA — Покупка оборудования')+'&body='+encodeURIComponent(orderBody());
 orderNote.hidden=false;
 orderNote.querySelector('a').href=link;
 orderNote.scrollIntoView({block:'nearest'});
 window.location.href=link;
});
copyOrder.addEventListener('click',async()=>{
 const body=orderBody();
 try{await navigator.clipboard.writeText(body);copyOrder.textContent='Заказ скопирован';}
 catch{orderText.value=body;orderText.hidden=false;orderText.focus();orderText.select();}
});
function renderCart(){
 buyer.hidden=!window.deltaInbox||!cart.size;
 if(cart.size)statusNote.textContent='';
 checkout.disabled=!cart.size;
 permission.closest('label').hidden=!cart.size;
 if(!cart.size)permission.checked=false;
 orderNote.hidden=true;
 orderText.hidden=true;
 copyOrder.textContent='Скопировать заказ';
const container=cartDialog.querySelector('.catalog-cart-items');container.innerHTML=cart.size?[...cart].map(([id,q])=>{const p=known.get(id);return `<article class="catalog-cart-row" data-cart-product="${escape(id)}"><img src="${escape(p.image)}" alt="${escape(p.name)}"><div><h3>${escape(p.name)}</h3><p>${escape(p.category)}</p>${qtyMarkup(q,'cart-')}</div><button type="button" class="catalog-cart-remove" data-remove aria-label="Удалить ${escape(p.name)}">Удалить</button></article>`;}).join(''):'<p>В корзине пока пусто</p>';cartDialog.querySelector('.catalog-cart-total').textContent=cart.size?`Товаров: ${countCart()} · Наименований: ${cart.size}`:'';}
section.querySelector('.catalog-cart-open').addEventListener('click',()=>{renderCart();openDialog(cartDialog);});
cartDialog.querySelector('[data-continue]').addEventListener('click',()=>cartDialog.close());
cartDialog.querySelector('.catalog-cart-items').addEventListener('click',e=>{const row=e.target.closest('[data-cart-product]');if(!row)return;const id=row.dataset.cartProduct;if(e.target.closest('[data-remove]'))cart.delete(id);else if(e.target.closest('[data-cart-inc]'))cart.set(id,clampQty(cart.get(id)+1));else if(e.target.closest('[data-cart-dec]'))cart.set(id,Math.max(1,cart.get(id)-1));else return;const action=e.target.closest('button')?.getAttribute('aria-label');updateCart();const next=cartDialog.querySelector(`[data-cart-product="${escape(id)}"]`);if(next&&action)[...next.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')===action)?.focus();});
window.addEventListener('delta-save-cart',event=>{rememberCart=event.detail==='yes';updateCart()});
window.addEventListener('storage',event=>{
if(event.key==='delta-save-cart-v1'||event.key===null){rememberCart=event.newValue==='yes';return}
if(!rememberCart||event.key!==STORAGE)return;try{const next=JSON.parse(event.newValue||'[]');cart=new Map(Array.isArray(next)?next.filter(x=>Array.isArray(x)&&known.has(x[0])&&Number.isFinite(x[1])&&x[1]>0).map(([id,q])=>[id,clampQty(q)]):[]);section.querySelector('[data-cart-count]').textContent=countCart();if(cartDialog.open)renderCart();}catch{}});
function revealCatalog(){
 if(section.hidden){
  section.hidden=false;
  document.getElementById('delta-open-catalog')?.setAttribute('aria-expanded','true');
  requestAnimationFrame(()=>{window.smoothScroll?.resize?.();window.ScrollTrigger?.refresh?.();window.dispatchEvent(new Event('delta:catalog-layout'));});
 }
}
document.getElementById('delta-open-catalog')?.addEventListener('click',()=>{revealCatalog();requestAnimationFrame(goToCatalog);});
// Collapse returns to the previous screen before removing the tall catalog
// from layout, preventing a large scroll-position jump.
document.getElementById('delta-collapse-catalog')?.addEventListener('click',()=>{
 if(section.hidden)return;
 const hero=document.getElementById('delta-hero-reveal-section');
 const scroller=innerWidth>767?window:document.querySelector('.body-inner');
 const current=innerWidth>767?window.scrollY:scroller.scrollTop;
 const y=hero?hero.getBoundingClientRect().top+current:Math.max(0,current-innerHeight);
 // Dismiss open dialogs so focus cannot remain inside hidden content.
 for(const dialog of [productDialog,cartDialog]){if(dialog?.open)dialog.close();}
 if(window.smoothScroll?.scrollTo)window.smoothScroll.scrollTo(y,{immediate:true,force:true});
 else if(innerWidth>767)window.scrollTo({top:y,behavior:'instant'});
 else scroller.scrollTop=y;
 section.hidden=true;
 document.getElementById('delta-open-catalog')?.setAttribute('aria-expanded','false');
 if(location.hash==='#catalog')history.replaceState(null,'',location.pathname+location.search+'#delta-hero-reveal-section');
 requestAnimationFrame(()=>{window.smoothScroll?.resize?.();window.ScrollTrigger?.refresh?.();window.dispatchEvent(new Event('delta:catalog-layout'));});
});
function goToCatalog(){revealCatalog();const current=innerWidth>767?window.scrollY:document.querySelector('.body-inner').scrollTop;const y=section.getBoundingClientRect().top+current-70;if(window.smoothScroll)window.smoothScroll.scrollTo(y,{immediate:true});else section.scrollIntoView();}
let pendingCatalog=location.hash==='#catalog';
for(const btn of document.querySelectorAll('[data-catalog-nav]'))btn.addEventListener('click',()=>{if(document.body.dataset.sceneReady==='true')goToCatalog();else pendingCatalog=true;});
const readyObserver=new MutationObserver(()=>{if(document.body.dataset.sceneReady!=='true')return;readyObserver.disconnect();if(pendingCatalog){pendingCatalog=false;requestAnimationFrame(goToCatalog);}});readyObserver.observe(document.body,{attributes:true,attributeFilter:['data-scene-ready']});
if(document.body.dataset.sceneReady==='true'&&pendingCatalog){pendingCatalog=false;requestAnimationFrame(goToCatalog);}
render();updateCart();section.dataset.catalogReady='true';
// Load the fluid renderer independently from the existing driving scenes.
let fluidLoaded=false;
const fluidObserver=new IntersectionObserver(entries=>{if(!entries.some(e=>e.isIntersecting)||fluidLoaded)return;fluidLoaded=true;fluidObserver.disconnect();import('./liquid-ether.js').then(({mountLiquidEther})=>{const container=section.querySelector('.liquid-ether');mountLiquidEther(container,{colors:['#5687f4','#0e2a57','#5687f4'],mouseForce:18,cursorSize:160,persistence:0.48,autoDemo:true,autoSpeed:0.5,autoIntensity:4.2,intensity:1.55,viscosity:0.22,resolution:0.55,clickBurst:true,bounceEdges:true,intro:true,lightMode:false});if(['webgl2-unavailable','float-unavailable'].includes(container.dataset.liquidState))import('./liquid-fallback.js').then(({mountFallback})=>mountFallback(container));}).catch(error=>{section.dataset.liquidError=error.message;console.error('Liquid Ether:',error);fluidLoaded=false;});},{root:innerWidth<=767?document.querySelector('.body-inner'):null,rootMargin:'300px 0px'});
fluidObserver.observe(section);

const deepId=new URLSearchParams(location.search).get('item');
if(known.has(deepId))openProduct(deepId);
