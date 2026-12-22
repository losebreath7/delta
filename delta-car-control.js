/* The first migrated object. The eight scenarios and their baseline values
 * are from the saved draft; all actions affect this browser's demo data only.
 * The existing tractor panel is retained and restored without rebuilding it. */
const selectAPI=window.deltaFleetSelection;
const main=document.querySelector('main'),truck=document.querySelector('.truck');
const panel=document.getElementById('control'),start=document.getElementById('start');
const dialog=document.querySelector('dialog'),eventsBox=document.getElementById('events');
if(selectAPI&&main&&truck&&panel&&start&&dialog&&eventsBox){
 const defs=[['GPS-трекер','GPS'],['Реле блокировки','Реле'],['CAN-шина','CAN'],['Датчики открытия','Двери'],['Тревожная кнопка','SOS'],['Противоугонный маяк','Маяк'],['Моточасы','Моточасы'],['Идентификация водителя','Водитель']];
 const origCoords=[[62.27,36.36],[24.05,49.73],[47.57,54.19],[90.94,55.06],[55.8,43.88],[94.9,39.69],[28.17,67.63],[74.03,38.69]];
 // Convert the draft's viewport pin coordinates to its original image,
 // then into the cropped, mirrored photo's coordinate system.
 const points=origCoords.map(([x,y])=>[100-(1672*(x+9.642562)/169.272727-113)/1456*100,(941*(y+24.714876)/142.899793-272)/441*100]);
 const doors=['Капот','Левая передняя','Правая передняя','Левая задняя','Правая задняя','Багажник'];
 const drivers=['Александр К.','Дана М.'];
 const S={blocked:false,fuel:76,run:false,seconds:0,opened:new Set(),sos:false,lost:false,driver:0,swap:'',lastDoor:'Нет событий',route:0,speed:0,history:false,notice:'',warning:false};
 const log=[],original=[...panel.childNodes];
 let active=false,selected=0,routeTimer=null,engineTimer=null,detail=null,menu=null;
 const time=()=>new Date().toLocaleTimeString('ru-RU'),pad=n=>String(n).padStart(2,'0');
 const clock=()=>{const t=1248*3600+32*60+S.seconds;return Math.floor(t/3600).toLocaleString('ru-RU')+':'+pad(Math.floor(t/60)%60)+':'+pad(t%60)};
 function record(text,warn=false){S.notice=text;S.warning=warn;log.unshift(time()+' · Легковой автомобиль · '+text);if(log.length>50)log.pop();}
 const style=document.createElement('style');style.textContent=`
 .car-pins{position:absolute;bottom:0;pointer-events:none;z-index:5}
 .car-pins .pin{pointer-events:auto}
 .car-active #control{height:calc(100dvh - var(--top));min-height:0}
 .car-active #sensors{min-width:0;overflow-x:auto;scrollbar-width:none;gap:clamp(9px,1.3vw,26px)}
 .car-active #sensors button{flex:0 0 auto;white-space:nowrap}
 .car-active #sensors::-webkit-scrollbar{display:none}
 .car-active #detail{min-height:0;align-content:center;gap:clamp(8px,2dvh,25px)}
 .car-active #detail .tools{gap:clamp(8px,1.65dvh,24px)}
 .car-active #detail .options{flex-wrap:wrap}
 .car-active #detail .car-value{font-size:clamp(25px,min(5vw,7.8dvh),92px);line-height:1.04;font-weight:500;letter-spacing:-.04em;font-variant-numeric:tabular-nums}
 .car-active #detail .car-metric{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:4px 0}
 .car-active #detail .car-metric b{font-weight:500;text-align:right}
 .car-active #detail .car-visual{display:block;width:100%;max-height:28dvh;height:auto}
 .car-active #detail .car-dials{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:clamp(7px,1.7dvh,18px)}
 .car-active #detail .car-dial{border:1px solid #293745;border-radius:10px;padding:clamp(4px,1dvh,12px);text-align:center;min-width:0}
 .car-active #detail .car-dial strong{display:block;font-size:clamp(18px,3.8dvh,43px);font-weight:500;line-height:1.2}
 .car-active #detail .car-door-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}
 .car-active #detail .car-door-grid button{white-space:normal;line-height:1.1}
 .car-active #detail .warning{color:#ff997e}
 .car-active #detail .car-ok{color:#81dabc}
 .car-active #detail .car-card{border:1px solid #2d3949;border-radius:12px;padding:clamp(8px,2dvh,24px);background:#101723;display:grid;gap:8px}
 .car-active #detail .car-status{font-size:clamp(13px,1.6dvh,17px)}
 @media(orientation:landscape){
 .car-active #control{grid-template-columns:minmax(95px,1fr) minmax(0,3fr) minmax(95px,1fr)}
 .car-active #sensors{justify-content:safe center}
 .car-active #detail .car-door-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
 }
 @media(orientation:portrait){
 .car-pins .pin{width:30px;height:30px}
 /* GPS is mounted high inside the cabin; move the small-screen marker
    toward the roof to separate it from SOS without leaving the vehicle. */
 .car-pins .pin:first-child{--y:15%!important}
 .car-active #control{grid-template-columns:1fr 1fr}
 .car-active #sensors{grid-area:2/1/3/-1;justify-content:flex-start;gap:12px}
 .car-active #detail .car-visual{max-height:18dvh;height:clamp(76px,16dvh,145px)}
 .car-active #detail .car-dials{gap:5px;margin-bottom:5px}
 .car-active #detail .car-dial{padding:5px}
 .car-active #detail .car-dial strong{font-size:clamp(17px,2.7dvh,24px)}
 .car-active #detail .car-door-grid button{min-height:30px}
 .car-active #detail .car-card{padding:7px;gap:3px}
 .car-active #detail .car-metric{padding:1px 0}
 .car-active #detail .car-value{font-size:clamp(25px,6dvh,54px)}
 .car-active #detail .tools{gap:6px}
 .car-active #detail{gap:7px}
 }
 @media(max-width:370px) and (orientation:portrait){
 .car-pins .pin{width:22px;height:22px}
 .car-pins .pin span{width:17px;height:17px;font-size:8px}
 .car-active #detail{font-size:12px}
 .car-active #detail .car-status{font-size:11px}
 .car-active #detail button{min-height:30px;padding:5px 8px;font-size:12px}
 .car-active #detail .car-door-grid{gap:4px}
 .car-active #detail .car-visual{max-height:16dvh}
 .car-active #detail .car-card{padding:5px}
 }
 `;document.head.append(style);
 const pinLayer=document.createElement('div');pinLayer.className='car-pins';pinLayer.hidden=true;truck.append(pinLayer);
 const row=(a,b)=>'<div class="car-metric"><span class="muted">'+a+'</span><b>'+b+'</b></div>';
 const val=(v,caption='')=>'<div class="car-value">'+v+'</div>'+(caption?'<p class="muted">'+caption+'</p>':'');
 const svg=(content,box='0 0 400 150')=>'<svg class="car-visual" viewBox="'+box+'" role="img">'+content+'</svg>';
 function map(beacon=false){
  return svg('<defs><pattern id="car-map-grid" width="49" height="32" patternUnits="userSpaceOnUse" patternTransform="rotate(-16)"><rect width="49" height="32" stroke="#29394d" stroke-width="3" fill="#111a27"/></pattern></defs><rect width="400" height="150" rx="8" fill="url(#car-map-grid)"/><path d="M0 25L155 85 400 13M255 0L295 150" fill="none" stroke="#354254" stroke-width="6"/><rect x="28" y="16" width="270" height="118" fill="#347aff13" stroke="#548bd5" stroke-dasharray="5 6"/><path data-car-path d="M48 113L130 89 119 53 214 26 232 92 353 57" fill="none" stroke="#629eff" stroke-width="3"/><g data-car-dot transform="translate('+(beacon?'232 92':'48 113')+')"><circle r="14" fill="#468eff55"/><circle r="6" fill="#70adff" stroke="white"/></g>'+(beacon&&S.lost?'<circle cx="232" cy="92" r="44" fill="none" stroke="#78afff" opacity=".7"/>':''));
 }
 function meter(){const c=S.fuel===51?'#ff808c':'#559aff',d='M0 25L35 25 43 26 80 25 99 27 170 27 190 28 222 28 247 29 280 29 301 30 '+(S.fuel===51?'307 68 400 68':'307 30 400 30');return '<div class="car-dials"><div class="car-dial"><small class="muted">Топливо</small><strong>'+S.fuel+'%</strong></div><div class="car-dial"><small class="muted">Обороты</small><strong>'+(S.run?850:0)+'</strong><small class="muted">об/мин</small></div><div class="car-dial"><small class="muted">Двигатель</small><strong>89°C</strong></div></div>'+svg('<path d="M0 12H400M0 42H400M0 72H400" stroke="#273448" stroke-dasharray="3 4"/><path d="'+d+'V86H0Z" fill="'+c+'" opacity=".12"/><path d="'+d+'" stroke="'+c+'" stroke-width="2.5" fill="none"/><circle cx="397" cy="'+(S.fuel===51?68:30)+'" r="4" fill="'+c+'"/>','0 0 400 88')+'<small class="muted">Уровень топлива · последние 30 мин</small>';}
 function chassis(){
  const paths=['M43 47V30Q47 11 80 11T117 30V47Q80 37 43 47','M37 67L50 93V119H37Z','M123 67L110 93V119H123Z','M37 125H50V155L37 180Z','M123 125H110V155L123 180Z','M44 195Q80 204 116 195Q112 219 80 219T44 195'];
  return svg('<g stroke="#6587b0" stroke-width="1.3"><rect x="34" y="4" width="92" height="222" rx="34" fill="#142439"/><path fill="#06101f" d="M42 59Q80 41 118 59L107 88H53ZM52 159H108L118 186Q80 197 42 186Z"/>'+paths.map((d,i)=>'<path d="'+d+'" fill="'+(S.opened.has(i)?'#ff656e':'#254a78')+'"/>').join('')+'</g>','0 0 160 230');
 }
 function statusRing(symbol,color){return svg('<g transform="translate(200 75)" stroke="'+color+'" stroke-width="2" fill="none"><circle r="61" opacity=".18" stroke-width="14"/><circle r="50" stroke-dasharray="3 5"/><text y="8" text-anchor="middle" fill="'+color+'" stroke="none" font-size="27" font-family="Exo">'+symbol+'</text></g>');}
 function makeButton(parent,label,fn,opts={}){
  const b=document.createElement('button');b.textContent=label;b.type='button';b.dataset.carKey=opts.key||label;
  if(opts.primary)b.classList.add('primary');if(typeof opts.pressed==='boolean')b.setAttribute('aria-pressed',String(opts.pressed));
  if(opts.disabled)b.disabled=true;b.onclick=fn;parent.append(b);return b;
 }
 function stopRoute(){if(routeTimer)clearInterval(routeTimer);routeTimer=null;S.speed=0;}
 function select(i,scroll=true){
  if(selected!==i){stopRoute();S.notice='';S.warning=false;}selected=i;
  [...menu.children].forEach((el,k)=>el.setAttribute('aria-pressed',String(k===i)));
  [...pinLayer.children].forEach((el,k)=>el.setAttribute('aria-pressed',String(k===i)));
  if(scroll)menu.children[i]?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'});
  render();
 }
 function history(){
  eventsBox.replaceChildren();
  if(!log.length){const p=document.createElement('p');p.textContent='В журнале пока нет событий.';eventsBox.append(p);}
  else for(const event of log){const p=document.createElement('p');p.textContent=event;eventsBox.append(p);}
  dialog.showModal();
 }
 function runRoute(){
  stopRoute();S.history=true;S.route=0;S.notice='';S.warning=false;render();
  let zone=false;
  routeTimer=setInterval(()=>{
   if(!active||selected!==0){stopRoute();return;}
   const path=detail.querySelector('[data-car-path]'),dot=detail.querySelector('[data-car-dot]');
   if(!path||!dot){stopRoute();return;}
   S.route++;const pt=path.getPointAtLength(path.getTotalLength()*S.route/100);
   dot.setAttribute('transform','translate('+pt.x+' '+pt.y+')');
   S.speed=S.route>42&&S.route<65?78:48;
   if(S.route===43)record('Превышение скорости · 78 км/ч при лимите 60',true);
   if(pt.x>298&&!zone){zone=true;record('Выезд за границу геозоны',true);}
   if(S.route>=100)stopRoute();
   const speed=detail.querySelector('[data-car-speed]');if(speed)speed.textContent=S.speed+' км/ч';
   const note=detail.querySelector('[data-car-notice]');if(note){note.textContent=S.notice;note.classList.toggle('warning',S.warning);}
  },55);
 }
 function render(){
  const focus=detail.contains(document.activeElement)?document.activeElement.dataset.carKey:null;
  detail.innerHTML='<div class="view"></div><div class="tools"><div class="between"><h2>'+defs[selected][0]+'</h2><small class="muted">ДЕМО</small></div></div>';
  const view=detail.firstElementChild,tools=detail.lastElementChild;
  const add=html=>view.insertAdjacentHTML('beforeend',html);
  const info=html=>tools.insertAdjacentHTML('beforeend',html);
  const note=(s,w=false)=>info('<p class="car-status '+(w?'warning':'')+'">'+s+'</p>');
  const button=(label,action,options={})=>{const box=document.createElement('div');box.className='options';tools.append(box);return makeButton(box,label,action,options);};
  const action=(fn)=>()=>{fn();render();};
  if(selected===0){
   add('<div class="between"><span class="muted">Алматы · '+(S.history?'История поездки':'Стоянка')+'</span><b data-car-speed>'+S.speed+' км/ч</b></div>'+map());
   info(row('Пробег','128 450 км')+row('Маршрут за день','124 км'));
   if(S.lost)button('К маяку',()=>select(5),{primary:true});else button('История маршрута',runRoute,{primary:true});
   info('<p class="car-status '+(S.warning?'warning':'')+'" data-car-notice aria-live="polite">'+S.notice+'</p>');
  }else if(selected===1){
   add('<div class="car-card">'+val(S.blocked?'Запуск запрещён':'Запуск разрешён','Состояние реле')+statusRing(S.blocked?'LOCK':'ON',S.blocked?'#ff818b':'#67debc')+'</div>');
   info(row('Зажигание',S.run?'Включено':'Выключено'));
   note('Команда действует на следующий запуск. Работающий двигатель продолжит работу.');
   button(S.blocked?'Разрешить запуск':'Заблокировать запуск',action(()=>{S.blocked=!S.blocked;record(S.blocked?'Следующий запуск запрещён':'Запуск разрешён',S.blocked)}),{primary:true});
   button('Двигатель',()=>select(6));
  }else if(selected===2){
   add(meter());note('Набор параметров зависит от модели автомобиля.');
   if(S.notice)note(S.notice,S.warning);
   button(S.fuel===76?'Показать слив топлива':'Восстановить уровень',action(()=>{S.fuel=S.fuel===76?51:76;record(S.fuel===51?'Уровень топлива снизился с 76 до 51 %':'Уровень восстановлен',S.fuel===51)}),{primary:true});
  }else if(selected===3){
   add(chassis());
   info(row('Открыто',S.opened.size+' из 6')+row('Последнее событие',S.lastDoor));
   const box=document.createElement('div');box.className='car-door-grid';tools.append(box);
   doors.forEach((d,i)=>makeButton(box,d,action(()=>{const o=!S.opened.has(i);if(o)S.opened.add(i);else S.opened.delete(i);S.lastDoor=time()+' · '+d;record(d+' · '+(o?'открытие':'закрытие'))}),{pressed:S.opened.has(i),key:'door-'+i}));
  }else if(selected===4){
   add('<div class="car-card">'+val(S.sos?'Тревога':'Ожидание','Сигнал водителя')+statusRing('SOS',S.sos?'#ff818b':'#679fff')+'</div>');
   info(row('Координаты',S.sos?'43,2389° · 76,8897°':'—'));
   button(S.sos?'Снять тревогу':'SOS',action(()=>{S.sos=!S.sos;record(S.sos?'SOS · Алматы · 43,2389° · 76,8897°':'Тревога снята',S.sos)}),{primary:true});
  }else if(selected===5){
   add(map(true));info(row('Трекер',S.lost?'Нет питания':'Подключён')+row('Маяк',S.lost?'43,2389° · 76,8897°':'В резерве'));
   button(S.lost?'Восстановить питание':'Отключить питание трекера',action(()=>{S.lost=!S.lost;record(S.lost?'Питание трекера отключено · координаты получены от маяка':'Связь с трекером восстановлена',S.lost)}),{primary:true});
  }else if(selected===6){
   add('<div class="car-card"><div class="car-value" data-car-clock>'+clock()+'</div><p class="muted">Время работы двигателя</p><div class="track"><div data-car-track style="width:'+(S.seconds%60)/60*100+'%"></div></div></div>');
   info(row('Двигатель',S.run?'Работает':'Остановлен')+row('Холостой ход','Входит в общее время'));
   if(S.notice)note(S.notice,S.warning);
   button(S.run?'Остановить двигатель':'Запустить двигатель',action(()=>{if(S.blocked&&!S.run)record('Запуск запрещён. Снимите блокировку в разделе 02.',true);else{S.run=!S.run;record(S.run?'Двигатель запущен':'Двигатель остановлен')}}),{primary:true});
   if(S.blocked)button('Реле',()=>select(1));
  }else{
   add('<div class="car-card">'+val(drivers[S.driver],'Сейчас за рулём')+statusRing('ID','#67debc')+'</div>');
   info(row('Идентификатор',S.driver?'00196':'00482')+row('Начало смены',S.swap||'08:15')+row('Предыдущий водитель',drivers[1-S.driver]));
   button('Сменить водителя',action(()=>{S.driver=1-S.driver;S.swap=time();record('За рулём · '+drivers[S.driver])}),{primary:true});
  }
  if(focus)Array.from(detail.querySelectorAll('[data-car-key]')).find(el=>el.dataset.carKey===focus)?.focus({preventScroll:true});
 }
 function placePins(){
  if(!active)return;
  const p=selectAPI.profile;
  pinLayer.style.left=p.offsetLeft+'px';pinLayer.style.width=p.offsetWidth+'px';pinLayer.style.height=p.offsetHeight+'px';
 }
 function enter(e){
  if(active||selectAPI.current!==0)return;
  e.preventDefault();e.stopImmediatePropagation();
  active=true;main.classList.add('active','car-active');panel.hidden=false;
  panel.innerHTML='<div class="bar"><button id="back">← К выбору техники</button><button id="history"><i></i>Журнал событий</button></div><nav id="sensors" aria-label="Датчики легкового автомобиля"></nav><div id="detail" aria-live="polite"></div>';
  detail=panel.querySelector('#detail');menu=panel.querySelector('#sensors');
  panel.querySelector('#back').onclick=()=>leave(true);panel.querySelector('#history').onclick=history;
  defs.forEach(([label,short],i)=>{
   const tab=makeButton(menu,'',()=>select(i));tab.className='row';tab.setAttribute('aria-label',label);
   tab.innerHTML='<small>'+pad(i+1)+'</small>'+short;
  });
  pinLayer.replaceChildren();
  points.forEach(([x,y],i)=>{
   const pin=makeButton(pinLayer,'',()=>select(i));pin.className='pin';pin.setAttribute('aria-label',defs[i][0]);
   pin.style.cssText='--x:'+x+'%;--y:'+y+'%';pin.innerHTML='<span>'+pad(i+1)+'</span>';
  });
  pinLayer.hidden=false;selectAPI.refresh();placePins();select(0,false);
  if(!e.detail)panel.querySelector('#back').focus({preventScroll:true});
 }
 function leave(focus=false){
  if(!active)return;
  active=false;stopRoute();pinLayer.hidden=true;
  if(dialog.open)dialog.close();
  panel.replaceChildren(...original);panel.hidden=true;main.classList.remove('active','car-active');
  selectAPI.refresh();if(focus)start.focus({preventScroll:true});
 }
 engineTimer=setInterval(()=>{if(!S.run)return;S.seconds++;if(active&&selected===6){const t=detail.querySelector('[data-car-clock]');if(t)t.textContent=clock();const g=detail.querySelector('[data-car-track]');if(g)g.style.width=(S.seconds%60)/60*100+'%';}},1000);
 start.addEventListener('click',enter,{capture:true});
 window.addEventListener('delta-fleet-profile-layout',placePins);
 window.addEventListener('delta-fleet-selection',e=>{if(e.detail.selected!==0)leave(false);});
 window.deltaCarControl={ready:true,leave};
 selectAPI.refreshAvailability();
}
