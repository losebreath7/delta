/* Integration of the linked prototype's parameter overview, live readings,
   bidirectional highlights and keyboard navigation. Original object controls
   remain the source of truth; no second iframe or duplicate simulation. */
(()=>{
 const panel=document.querySelector('#control'),main=document.querySelector('main'),dialog=document.querySelector('dialog'),registry=new Map();
 let current=null,overview=null,back=null,originalBack=null,history=null,originalHistory=null,nav=null,detail=null,layer=null;
 const fmt=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:2});
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
 const css=make('style');css.textContent=`
 #control.delta-overview-mode{position:relative}
 #delta-overview{grid-column:1/-1;grid-row:2;min-height:0;align-self:stretch;border-top:1px solid #252a32;display:grid;grid-template-rows:auto minmax(0,1fr);align-content:center;gap:clamp(5px,1.3dvh,15px);padding:clamp(7px,2dvh,24px) 0}
 #delta-overview .overview-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
 #delta-overview h2{font-size:clamp(17px,2.1vw,36px);font-weight:500;line-height:1.15}
 #delta-overview .overview-hint{font-size:clamp(10px,1.1vw,17px);color:#a7b2c2;line-height:1.3;text-align:right}
 #delta-overview .overview-list{display:grid;grid-template-columns:repeat(var(--columns,2),minmax(0,1fr));gap:0 clamp(16px,3vw,60px);align-content:center;min-height:0}
 #delta-overview .overview-reading{display:grid;grid-template-columns:1.8em minmax(0,1fr) auto .6em;gap:.45em;align-items:center;text-align:left;border-bottom:1px solid #252a32;min-height:clamp(35px,8.2dvh,83px);padding:4px 8px;font-size:clamp(12px,min(1.25vw,2.3dvh),23px);line-height:1.2}
 #delta-overview .overview-reading small{color:#8294ad;font-size:.85em}
 #delta-overview .overview-reading strong{color:#98b8ff;font-size:.92em;line-height:1.15;font-weight:500;text-align:right;font-variant-numeric:tabular-nums}
 #delta-overview .overview-reading .overview-arrow{color:#8e9eb6}
 #delta-overview .overview-reading.is-risk strong{color:#ff997e}
 #delta-overview .overview-reading:is(:hover,:focus-visible,.is-linked){background:#101622;box-shadow:inset 3px 0 #386bff}
 .pin.is-linked span{background:#386bff;box-shadow:0 0 0 6px #386bff44}
 .pin.is-risk:not([aria-pressed=true]):not(.is-linked) span{background:#a83c46;border-color:#ffc1bf}
 #sensors .row.is-linked{color:white;border-color:#759aff}
 #sensors .row.is-risk small{color:#ff997e}
 #delta-overview .overview-reading.is-risk small{color:#ff997e}
 .delta-param-arrows{display:inline-flex;align-items:center;gap:5px;margin-left:8px;flex-shrink:0}
 #detail .delta-param-arrows button{padding:0;min-height:0;width:clamp(26px,2.25vw,42px);height:clamp(26px,2.25vw,42px);border-radius:50%;font-size:clamp(14px,1.45vw,24px);line-height:1}
 #detail .delta-param-arrows button:hover{background:#386bff;border-color:#386bff}
 @media(orientation:portrait){
 #delta-overview{grid-row:2/4;gap:4px;padding:8px 0;grid-template-rows:auto minmax(0,1fr)}
 #delta-overview .overview-head{align-items:start;flex-direction:column;gap:3px}
 #delta-overview .overview-hint{text-align:left;font-size:12px}
 #delta-overview .overview-list{grid-template-columns:1fr}
 #delta-overview .overview-reading{min-height:clamp(29px,5.2dvh,48px);font-size:clamp(11px,3.55vw,16px);padding:3px 6px}
 #detail .delta-param-arrows button{width:26px;height:26px}
 }
 @media(orientation:landscape) and (max-height:500px){
 main.active{--top:33dvh}
 main.active #detail .view svg{max-height:18dvh!important}
 main.active #detail .tools{gap:4px!important}
 main.active #detail .view{gap:4px!important}
 #delta-overview{padding:4px 0;gap:3px}
 #delta-overview h2{font-size:15px}
 #delta-overview .overview-reading{min-height:clamp(30px,8.4dvh,40px);font-size:11px;padding:2px 6px}
 #detail .delta-param-arrows button{width:23px;height:23px;font-size:13px}
 }
 @media(prefers-reduced-motion:reduce){.pin.is-linked span{transition:none}}
 `;document.head.append(css);
 const active=()=>current!==null&&!panel.hidden&&main.classList.contains('active');
 const a=()=>registry.get(current);
 const selected=()=>Array.from(nav?.children||[]).findIndex(b=>b.getAttribute('aria-pressed')==='true');
 const flag=(node,k,on)=>node?.classList.toggle(k,!!on);
 function highlight(i){if(!active())return;for(const list of [nav,layer,overview?.querySelector('.overview-list')])Array.from(list?.children||[]).forEach((el,k)=>flag(el,'is-linked',k===i));}
 function bind(list){if(!list)return;Array.from(list.children).forEach((b,k)=>{b.addEventListener('pointerenter',()=>highlight(k));b.addEventListener('pointerleave',()=>highlight(-1));b.addEventListener('focusin',()=>highlight(k));b.addEventListener('focusout',()=>highlight(-1));});}
 function readout(){if(!active()||!a())return;const data=a().read();const rows=overview?.querySelector('.overview-list')?.children||[];data.forEach((v,i)=>{const [value,risk]=Array.isArray(v)?v:[v,false];const row=rows[i];if(row){const st=row.querySelector('strong');if(st.textContent!==String(value))st.textContent=value;flag(row,'is-risk',risk);}
 flag(nav?.children[i],'is-risk',risk);flag(layer?.children[i],'is-risk',risk);});}
 function mode(detailMode){
  if(!active()||!overview)return;
  overview.hidden=detailMode;detail.hidden=!detailMode;nav.hidden=!detailMode;
  panel.classList.toggle('delta-overview-mode',!detailMode);
  if(!detailMode){back.textContent='← К выбору техники';Array.from(layer.children).forEach(b=>b.setAttribute('aria-pressed','false'));highlight(-1);readout();}
  else{back.textContent='← Все параметры';}
 }
 function step(delta){if(!active()||!overview.hidden)return;let n=a().titles.length,i=selected();if(i<0||n<2)return;a().select((i+delta+n)%n);queueMicrotask(()=>panel.querySelector('.delta-param-arrows [data-delta-step="'+delta+'"]')?.focus({preventScroll:true}));}
 function arrows(){if(!active()||!overview?.hidden||a().titles.length<2)return;const head=detail.querySelector('.tools>.between');if(!head||head.querySelector('.delta-param-arrows'))return;const box=make('span','delta-param-arrows');for(const d of [-1,1]){const b=make('button','',d<0?'←':'→');b.type='button';b.dataset.deltaStep=d;b.setAttribute('aria-label',d<0?'Предыдущий параметр':'Следующий параметр');b.onclick=()=>step(d);box.append(b);}head.append(box);}
 function journal(){const events=[];for(const [id,p] of registry)for(const e of p.log()){events.push({text:id===2?e.replace(' · ',' · Седельный тягач с прицепом · '):e,time:e.slice(0,8)});}events.sort((x,y)=>y.time.localeCompare(x.time));const box=document.querySelector('#events');box.replaceChildren();if(!events.length)box.append(make('p','','В журнале пока нет событий.'));else events.forEach(e=>box.append(make('p','',e.text)));dialog.showModal();}
 function cleanup(){if(current===null)return;if(back){back.onclick=originalBack;back.textContent='← К выбору техники';}if(history)history.onclick=originalHistory;if(detail)detail.hidden=false;if(nav)nav.hidden=false;overview?.remove();panel.classList.remove('delta-overview-mode');current=overview=back=history=nav=detail=layer=null;}
 function enter(id,parts){
  cleanup();current=id;nav=panel.querySelector('#sensors');detail=panel.querySelector('#detail');back=panel.querySelector('#back');history=panel.querySelector('#history');layer=parts;
  const adapter=a();if(!adapter||!layer)return;
  originalBack=back.onclick;originalHistory=history.onclick;back.onclick=()=>{if(!overview.hidden){const action=originalBack;cleanup();action?.();}else mode(false);};history.onclick=journal;
  overview=make('section');overview.id='delta-overview';overview.setAttribute('aria-label','Все параметры');
  const head=make('div','overview-head');head.append(make('h2','','Параметры · '+adapter.name),make('span','overview-hint','Выберите параметр или точку на объекте'));overview.append(head);
  const list=make('div','overview-list');list.style.setProperty('--columns',adapter.titles.length>6?3:adapter.titles.length===1?1:2);
  adapter.titles.forEach((title,i)=>{const b=make('button','overview-reading');b.type='button';b.append(make('small','',String(i+1).padStart(2,'0')),make('span','',title),make('strong','','—'),make('span','overview-arrow','›'));b.onclick=()=>{adapter.select(i);queueMicrotask(()=>nav?.children[i]?.focus({preventScroll:true}));};list.append(b);});
  overview.append(list);panel.append(overview);bind(nav);bind(layer);bind(list);mode(false);
 }
 window.deltaLinked={register(id,p){registry.set(id,p)},enter,selection(id){if(active()&&id===current){mode(true);queueMicrotask(arrows);}},refresh:readout};
 new MutationObserver(()=>{if(!active())cleanup();else{readout();arrows();}}).observe(panel,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
 // Observe detail rebuilds, but never reinsert arrows or replace interactive nodes.
 new MutationObserver(()=>{if(!main.classList.contains('active'))cleanup();}).observe(main,{attributes:true,attributeFilter:['class']});
 addEventListener('keydown',e=>{if(!active()||dialog.open||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();back.click();return;}if(!['ArrowLeft','ArrowRight'].includes(e.key)||!overview?.hidden||e.target.closest?.('input,textarea,select,[contenteditable],[role=slider]'))return;e.preventDefault();e.stopImmediatePropagation();step(e.key==='ArrowRight'?1:-1);},true);
 setInterval(()=>{if(active()&&(overview&&!overview.hidden))readout();},600);
})();
