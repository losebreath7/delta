/* Integration of the linked prototype's parameter overview, live readings,
   bidirectional highlights and keyboard navigation. Original object controls
   remain the source of truth; no second iframe or duplicate simulation. */
(()=>{
 const panel=document.querySelector('#control'),main=document.querySelector('main'),dialog=document.querySelector('dialog'),registry=new Map();
 let current=null,overview=null,back=null,originalBack=null,history=null,originalHistory=null,nav=null,detail=null,layer=null,heading=null,right=null,arrowsBox=null;
 const fmt=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:2});
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
 // Original uploaded Line 51.svg: same geometry, mirrored for previous/back.
 const arrow=(direction=1)=>'<svg aria-hidden="true" focusable="false" class="delta-arrow '+(direction<0?'delta-arrow-left':'')+'" viewBox="0 0 44 23"><path d="M1.5 9.5459C0.671573 9.5459 7.24234e-08 10.2175 0 11.0459C-7.24234e-08 11.8743 0.671573 12.5459 1.5 12.5459L1.5 11.0459L1.5 9.5459ZM1.5 11.0459L1.5 12.5459L42.5 12.5459L42.5 11.0459L42.5 9.5459L1.5 9.5459L1.5 11.0459ZM43.5607 12.1066C44.1464 11.5208 44.1464 10.571 43.5607 9.98524L34.0147 0.4393C33.4289 -0.146487 32.4792 -0.146487 31.8934 0.439299C31.3076 1.02509 31.3076 1.97483 31.8934 2.56062L40.3787 11.0459L31.8934 19.5312C31.3076 20.117 31.3076 21.0667 31.8934 21.6525C32.4792 22.2383 33.4289 22.2383 34.0147 21.6525L43.5607 12.1066Z" fill="currentColor"/></svg>';
 const tips={
  0:['Воспроизведите историю маршрута и проверьте пересечение геозоны.','Блокировка действует только при следующем запуске.','Сравните показатели до и после слива.','Выберите дверь на схеме или в списке.','Отправьте демонстрационный сигнал SOS.','Проверьте резервное позиционирование при потере связи.','Запустите двигатель и проследите за счётчиком.','Смените водителя и проверьте журнал.'],
  1:['Измените наклон кузова.','Выберите объём операции.','Выберите колесо на схеме.','Выберите ось, чтобы изменить нагрузку.','Проверьте ремень и фары.','Выберите камеру и смоделируйте событие.'],
  2:['Выберите бак и объём операции.','Переключите камеры и смоделируйте торможение.','Выберите ось на графике нагрузки.','Нажмите на створку, чтобы открыть или закрыть её.','Проследите движение груза относительно геозоны.'],
  3:['Сравните остаток до и после заправки.','Допустимый диапазон: +2…+6 °C.','Допустимый диапазон: 65–80 %.','Освещение связано с состоянием дверей.','При открытии дверей включается освещение.','Проверьте пересечение границы геозоны.'],
  4:['Измените уровень топлива.','Выберите направление обзора.','Выберите положение ковша.','Сравните расход при разных режимах.'],
  5:['Измените остаток в ёмкости.','Сравните суточный баланс приёма и выдачи.','Проверьте изменение плотности при нагреве.','Датчик фиксирует открытие и закрытие.','Счётчик учитывает время работы насоса.'],
  6:['Сравните обороты при разных режимах тяги.','Выберите один из двух баков.','Измените режим работы двигателя.','Проверьте предупреждение при перегреве.','Переключите направление обзора.'],
  7:['Перемещайтесь между станциями.','Проверьте температуру колёсных пар.','Смоделируйте снижение давления.','Сравните загрузку с пределом 68 т.'],
  8:['Проследите изменение координат ошейника.']
 };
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
 /* Parameter detail: centered title, no duplicated tab strip or section heading. */
 .delta-arrow{display:block;width:100%;height:auto;flex-shrink:0}
 .delta-arrow-left{transform:rotate(180deg)}
 #back .delta-arrow{width:clamp(14px,1.05vw,21px)}
 #control #back{display:inline-flex;align-items:center;gap:7px;line-height:1.15;text-align:left}
 #control #history{white-space:nowrap;line-height:1.15}
 #control .delta-right{grid-column:3;grid-row:1;justify-self:end;display:flex;align-items:center;justify-content:flex-end;gap:clamp(8px,1.25vw,24px);min-width:0}
 #control .delta-right #history{grid-column:auto;grid-row:auto}
 #control .delta-right #history i{display:none}
 #control.delta-detail-mode{grid-template-columns:minmax(0,1fr) minmax(0,2.4fr) minmax(0,1fr)!important;grid-template-rows:clamp(76px,16dvh,186px) minmax(0,1fr)!important}
 #control.delta-detail-mode #sensors{display:none!important}
 #control .delta-param-heading{grid-column:2;grid-row:1;min-width:0;text-align:center;align-self:center;display:grid;gap:clamp(4px,.9dvh,12px);padding:4px 8px}
 #control .delta-param-heading h2{font-size:clamp(21px,2.0vw,38px);font-weight:500;line-height:1.1;margin:0;text-wrap:balance}
 #control .delta-param-heading p{font-size:clamp(12px,1.06vw,21px);line-height:1.25;color:#a7b2c2;max-width:48em;margin:0 auto;text-wrap:balance}
 #control .delta-param-arrows{display:inline-flex;align-items:center;gap:clamp(5px,.5vw,10px);flex-shrink:0}
 #control .delta-param-arrows button{display:grid;place-items:center;padding:0;min-height:0;width:clamp(32px,3vw,58px);height:clamp(32px,3vw,58px);border:1px solid #48505c;border-radius:50%;transition:background .16s,border-color .16s}
 #control .delta-param-arrows .delta-arrow{width:55%;color:white}
 #control .delta-param-arrows button:hover{background:#386bff;border-color:#386bff}
 #control.delta-detail-mode #detail{grid-row:2;grid-column:1/-1;min-height:0;align-items:center}
 #control.delta-detail-mode #detail .tools>.between:has(h2){display:none}
 #control.delta-detail-mode #detail [class$="-kicker"]{display:none}
 #control.delta-detail-mode #detail .primary{border-radius:999px}
 #control.delta-detail-mode #detail .tools .delta-facts,#control.delta-detail-mode #detail .tools .delta-operations{display:grid;min-width:0;align-content:center;gap:clamp(5px,1.25dvh,16px)}
 #control.delta-detail-mode #detail .delta-facts:empty,#control.delta-detail-mode #detail .delta-operations:empty{display:none}
 #control.delta-detail-mode #detail .delta-operations .options{flex-wrap:wrap}
 #control.delta-detail-mode #detail .delta-operations p:empty{display:none}
 #control.delta-detail-mode #detail .delta-operations .options:has(>button:only-child)>.primary{width:100%}
 #control.delta-detail-mode #detail .delta-facts .car-map-head{display:flex;gap:8px;align-items:center}
 #control.delta-detail-mode #detail .delta-facts .car-map-head [data-car-speed]{font-size:clamp(24px,2.6vw,48px)}
 @media(orientation:landscape) and (min-width:1180px) and (min-height:650px){
  #control.delta-detail-mode{padding-inline:4vw}
  #control.delta-detail-mode #detail{grid-template-columns:32.5% minmax(0,1fr)!important;gap:3%!important}
  #control.delta-detail-mode #detail .tools:has(.delta-facts:not(:empty)) {grid-template-columns:minmax(0,1.22fr) minmax(0,1fr);align-items:center;column-gap:3vw}
  #control.delta-detail-mode #detail .tools:has(.delta-facts:empty){grid-template-columns:1fr}
  #control.delta-detail-mode #detail .view .car-map-foot{display:none}
  #control.delta-detail-mode #detail .delta-operations .options:has(>button:not(:only-child)){gap:7px}
  #control.delta-detail-mode #detail .delta-operations .options button{font-size:.92em;padding:.6em .9em;min-height:42px}
  #control.delta-detail-mode #detail .delta-operations .car-door-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  #control.delta-detail-mode #detail .delta-facts [data-car-speed]{font-size:clamp(24px,2.6vw,48px)}
 }
 @media(orientation:portrait){
 #delta-overview{grid-row:2/4;gap:4px;padding:8px 0;grid-template-rows:auto minmax(0,1fr)}
 #delta-overview .overview-head{align-items:start;flex-direction:column;gap:3px}
 #delta-overview .overview-hint{text-align:left;font-size:12px}
 #delta-overview .overview-list{grid-template-columns:1fr}
 #delta-overview .overview-reading{min-height:clamp(29px,5.2dvh,48px);font-size:clamp(11px,3.55vw,16px);padding:3px 6px}
 #control .delta-right{grid-column:2;gap:8px}
 #control.delta-detail-mode{grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;grid-template-rows:clamp(36px,5.8dvh,62px) clamp(47px,9dvh,86px) minmax(0,1fr)!important}
 #control .delta-param-heading{grid-column:1/-1;grid-row:2;padding:0 2px;gap:3px}
 #control .delta-param-heading h2{font-size:clamp(17px,5vw,24px)}
 #control .delta-param-heading p{font-size:clamp(10px,2.9vw,13px)}
 #control.delta-detail-mode #detail{grid-row:3;gap:clamp(5px,1.25dvh,12px)!important}
 #control .delta-param-arrows button{width:30px;height:30px}
 #control .delta-right #history{font-size:clamp(10px,3vw,14px)}
 #control #back{font-size:clamp(10px,3vw,14px)}
 #control.delta-detail-mode #detail .tools{gap:5px!important}
 #control.delta-detail-mode #detail .tools .delta-facts,#control.delta-detail-mode #detail .tools .delta-operations{gap:4px}
 
 }
 @media(orientation:landscape) and (max-height:500px){
 main.active{--top:33dvh}
 main.active #detail .view svg{max-height:18dvh!important}
 main.active #detail .tools{gap:4px!important}
 main.active #detail .view{gap:4px!important}
 #delta-overview{padding:4px 0;gap:3px}
 #delta-overview h2{font-size:15px}
 #delta-overview .overview-reading{min-height:clamp(30px,8.4dvh,40px);font-size:11px;padding:2px 6px}
 #control.delta-detail-mode{grid-template-rows:clamp(47px,13dvh,64px) minmax(0,1fr)!important}
 #control .delta-param-heading h2{font-size:15px}
 #control .delta-param-heading p{font-size:10px}
 #control .delta-right{gap:6px}
 #control .delta-right #history{font-size:11px}
 #control .delta-param-arrows button{width:26px;height:26px}
 #control.delta-detail-mode #detail .tools .delta-facts,#control.delta-detail-mode #detail .tools .delta-operations{gap:3px}
 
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
 function setBack(label){
  back.innerHTML=arrow(-1)+'<span></span>';back.lastChild.textContent=label;back.setAttribute('aria-label','← '+label);
 }
 function mode(detailMode){
  if(!active()||!overview)return;
  overview.hidden=detailMode;detail.hidden=!detailMode;nav.hidden=true;
  heading.hidden=!detailMode;arrowsBox.hidden=!detailMode||a().titles.length<2;
  panel.classList.toggle('delta-overview-mode',!detailMode);
  panel.classList.toggle('delta-detail-mode',detailMode);
  if(!detailMode){setBack('К выбору техники');Array.from(layer.children).forEach(b=>b.setAttribute('aria-pressed','false'));highlight(-1);readout();}
  else{setBack('Все параметры');updateHeading();}
 }
 function step(delta){if(!active()||!overview.hidden)return;let n=a().titles.length,i=selected();if(i<0||n<2)return;a().select((i+delta+n)%n);queueMicrotask(()=>arrowsBox?.querySelector('[data-delta-step="'+delta+'"]')?.focus({preventScroll:true}));}
 function updateHeading(){
  if(!active()||!overview?.hidden)return;
  const i=selected();if(i<0)return;
  const title=a().titles[i],hint=a().hint?.(i)||tips[current]?.[i]||'';
  if(heading.firstChild.textContent!==title)heading.firstChild.textContent=title;
  if(heading.lastChild.textContent!==hint)heading.lastChild.textContent=hint;
  // Preserve the actual chart and all event handlers; only group existing nodes.
  // Detail views are rebuilt by the original controller after each action.
  const tools=detail.querySelector('.tools');if(!tools||tools.querySelector('.delta-facts'))return;
  if(!matchMedia('(orientation:landscape) and (min-width:1180px) and (min-height:650px)').matches)return;
  const facts=make('div','delta-facts'),ops=make('div','delta-operations');
  const mapHead=detail.querySelector('.view .car-map-head');
  if(mapHead){mapHead.classList.add('car-map-head');facts.append(mapHead);}
  for(const node of Array.from(tools.children)){
   if(node.matches('.between:has(h2)'))continue;
   if(node.matches('.options,label,button,.car-door-grid,[data-car-notice]')||node.matches('p.warning,p[class$="-status"]'))ops.append(node);
   else facts.append(node);
  }
  tools.append(facts,ops);
 }
 function journal(){const events=[];for(const [id,p] of registry)for(const e of p.log()){events.push({text:id===2?e.replace(' · ',' · Седельный тягач с прицепом · '):e,time:e.slice(0,8)});}events.sort((x,y)=>y.time.localeCompare(x.time));const box=document.querySelector('#events');box.replaceChildren();if(!events.length)box.append(make('p','','В журнале пока нет событий.'));else events.forEach(e=>box.append(make('p','',e.text)));dialog.showModal();}
 function cleanup(){
  if(current===null)return;
  if(back){back.onclick=originalBack;back.textContent='← К выбору техники';back.removeAttribute('aria-label');}
  if(history){history.onclick=originalHistory;if(right&&right.parentNode)right.replaceWith(history);}
  heading?.remove();if(detail)detail.hidden=false;if(nav)nav.hidden=false;overview?.remove();
  panel.classList.remove('delta-overview-mode','delta-detail-mode');
  current=overview=back=history=nav=detail=layer=heading=right=arrowsBox=null;
 }
 function enter(id,parts){
  cleanup();current=id;nav=panel.querySelector('#sensors');detail=panel.querySelector('#detail');back=panel.querySelector('#back');history=panel.querySelector('#history');layer=parts;
  const adapter=a();if(!adapter||!layer)return;
  originalBack=back.onclick;originalHistory=history.onclick;back.onclick=()=>{if(!overview.hidden){const action=originalBack;cleanup();action?.();}else mode(false);};history.onclick=journal;
  heading=make('div','delta-param-heading');heading.append(make('h2'),make('p'));heading.firstChild.tabIndex=-1;heading.hidden=true;panel.append(heading);
  right=make('div','delta-right');history.replaceWith(right);right.append(history);
  arrowsBox=make('div','delta-param-arrows');arrowsBox.hidden=true;
  for(const d of [-1,1]){const b=make('button');b.type='button';b.dataset.deltaStep=d;b.setAttribute('aria-label',d<0?'Предыдущий параметр':'Следующий параметр');b.innerHTML=arrow(d);b.onclick=()=>step(d);arrowsBox.append(b);}
  right.append(arrowsBox);
  overview=make('section');overview.id='delta-overview';overview.setAttribute('aria-label','Все параметры');
  const head=make('div','overview-head');head.append(make('h2','','Параметры · '+adapter.name),make('span','overview-hint','Демо-данные · выберите параметр или точку на объекте'));overview.append(head);
  const list=make('div','overview-list');list.style.setProperty('--columns',adapter.titles.length>6?3:adapter.titles.length===1?1:2);
  adapter.titles.forEach((title,i)=>{const b=make('button','overview-reading');b.type='button';b.append(make('small','',String(i+1).padStart(2,'0')),make('span','',title),make('strong','','—'),make('span','overview-arrow','›'));b.onclick=()=>{adapter.select(i);queueMicrotask(()=>heading?.querySelector("h2")?.focus({preventScroll:true}));};list.append(b);});
  overview.append(list);panel.append(overview);bind(nav);bind(layer);bind(list);mode(false);
 }
 window.deltaLinked={register(id,p){registry.set(id,p)},enter,selection(id){if(active()&&id===current){mode(true);queueMicrotask(updateHeading);}},refresh:readout};
 new MutationObserver(()=>{if(!active())cleanup();else{readout();updateHeading();}}).observe(panel,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
 // Observe detail rebuilds, but never reinsert arrows or replace interactive nodes.
 new MutationObserver(()=>{if(!main.classList.contains('active'))cleanup();}).observe(main,{attributes:true,attributeFilter:['class']});
 addEventListener('keydown',e=>{if(!active()||dialog.open||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();back.click();return;}if(!['ArrowLeft','ArrowRight'].includes(e.key)||!overview?.hidden||e.target.closest?.('input,textarea,select,[contenteditable],[role=slider]'))return;e.preventDefault();e.stopImmediatePropagation();step(e.key==='ArrowRight'?1:-1);},true);
 addEventListener('resize',()=>{if(active())updateHeading();});
 setInterval(()=>{if(active()&&(overview&&!overview.hidden))readout();},600);
})();
