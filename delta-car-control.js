/* The first migrated object. The eight scenarios and their baseline values
 * are from the saved draft; all actions affect this browser's demo data only.
 * The existing tractor panel is retained and restored without rebuilding it. */
const selectAPI=window.deltaFleetSelection;
const main=document.querySelector('main'),truck=document.querySelector('.truck');
const panel=document.getElementById('control'),start=document.getElementById('start');
const dialog=document.querySelector('dialog'),eventsBox=document.getElementById('events');
if(selectAPI&&main&&truck&&panel&&start&&dialog&&eventsBox){
 const defs=[['GPS-трекер','GPS'],['Реле блокировки','Реле'],['CAN-шина','CAN'],['Датчики открытия','Двери'],['Тревожная кнопка','SOS'],['Противоугонный маяк','Маяк'],['Моточасы','Моточасы'],['Идентификация водителя','Водитель']];
 // Coordinates on the new branded DELTA-opaque car profile.
 const points=[[58,25],[91,49],[72,53],[42,57],[66,42],[10,56],[84,83],[48,30]];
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
 .car-active #detail{min-height:0;align-content:center;align-items:center;gap:clamp(12px,3.8vw,64px)}
 .car-active #detail .tools{gap:clamp(9px,2.1dvh,26px)}
 .car-active #detail .view{min-width:0;display:grid;align-content:center;gap:clamp(8px,1.3dvh,17px)}
 .car-active #detail .options{flex-wrap:wrap}
 .car-active #detail .car-value{font-size:clamp(26px,min(5vw,7.8dvh),90px);line-height:1.04;font-weight:500;letter-spacing:-.05em;font-variant-numeric:tabular-nums}
 .car-active #detail .car-metric{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #22262c}
 .car-active #detail .car-metric b{font-weight:500;text-align:right}
 .car-active #detail .car-visual{display:block;width:100%;max-height:28dvh;height:auto}
 .car-active #detail .car-kicker{font-size:clamp(10px,1.3dvh,14px);line-height:1.3;letter-spacing:.085em;text-transform:uppercase;color:#8f9ba9;display:flex;gap:12px;align-items:center}
 .car-active #detail .car-kicker::before{content:"";width:6px;height:6px;border-radius:50%;background:#386bff;flex:0 0 auto}
 .car-active #detail .car-display{display:grid;gap:7px;min-width:0}
 .car-active #detail .car-display p{line-height:1.15}
 .car-active #detail .car-map-head{display:flex;align-items:flex-end;justify-content:space-between;gap:10px}
 .car-active #detail .car-map-head [data-car-speed]{font-size:clamp(23px,5.6dvh,62px);letter-spacing:-.05em;font-weight:500;line-height:1}
 .car-active #detail .car-map-foot{display:flex;justify-content:space-between;gap:8px;color:#8995a5;font-size:clamp(10px,1.3dvh,15px)}
 .car-active #detail .car-tech{border-top:1px solid #242a33;border-bottom:1px solid #242a33;padding:clamp(5px,1.1dvh,14px) 0}
 .car-active #detail .car-tech .car-visual{max-height:20dvh}
 .car-active #detail .car-telemetry{display:grid;grid-template-columns:1.35fr 1fr 1fr;gap:clamp(10px,2.3vw,30px);align-items:end}
 .car-active #detail .car-telemetry>div{border-left:1px solid #252b34;padding-left:clamp(8px,1.4vw,16px);min-width:0;display:grid;gap:6px}
 .car-active #detail .car-telemetry>div:first-child{border:0;padding:0}
 .car-active #detail .car-telemetry strong{font-size:clamp(22px,min(4.6vw,6.3dvh),56px);font-weight:500;line-height:1;letter-spacing:-.05em;white-space:nowrap}
 .car-active #detail .car-telemetry>div:first-child strong{font-size:clamp(34px,min(6vw,9.2dvh),96px)}
 .car-active #detail .car-graph .car-visual{max-height:16dvh}
 .car-active #detail .car-door-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}
 .car-active #detail .car-door-grid button{white-space:normal;line-height:1.1;border-radius:4px;padding-block:12px}
 .car-active #detail .car-door-grid button[aria-pressed=true]{color:#ff997e;border-color:#99564b;background:#291713}
 .car-active #detail .car-zone{cursor:pointer;outline:none}
 .car-active #detail .car-zone:hover,.car-active #detail .car-zone:focus-visible{stroke:#fff;stroke-width:2}
 .car-active #detail .car-signal{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:12px}
 .car-active #detail .car-signal .car-visual{max-height:21dvh}
 .car-active #detail .car-clock-rule{height:clamp(16px,3.7dvh,38px);position:relative;margin:3px 0;background:repeating-linear-gradient(90deg,#26313f 0 1px,transparent 1px calc(100% / 60));border-bottom:1px solid #303846}
 .car-active #detail .car-clock-rule::before{content:"";position:absolute;inset:auto 0 0;height:40%;background:repeating-linear-gradient(90deg,#596779 0 1px,transparent 1px calc(100% / 12))}
 .car-active #detail .car-clock-rule [data-car-track]{height:100%;position:absolute;left:0;top:0;background:repeating-linear-gradient(90deg,#487aff 0 2px,transparent 2px calc(100% / 60))}
 .car-active #detail .car-identity{display:grid;grid-template-columns:1.1fr .9fr;gap:12px;align-items:center;border-top:1px solid #242a33;border-bottom:1px solid #242a33;padding:clamp(10px,2.6dvh,30px) 0}
 .car-active #detail .car-identity .car-value{font-size:clamp(26px,min(4.3vw,7dvh),74px);overflow-wrap:anywhere}
 .car-active #detail .car-identity .car-visual{max-height:20dvh}
 .car-active #detail .warning{color:#ff997e}
 .car-active #detail .car-ok{color:#81dabc}
 .car-active #detail .car-status{font-size:clamp(13px,1.6dvh,17px);line-height:1.4;max-width:42em}
 @media(orientation:landscape){
 .car-active #control{grid-template-columns:minmax(95px,1fr) minmax(0,3fr) minmax(95px,1fr)}
 .car-active #sensors{justify-content:safe center}
 .car-active #detail .car-door-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
 }
 @media(orientation:portrait){
 .car-pins .pin{width:30px;height:30px}
 .car-active #control{grid-template-columns:1fr 1fr}
 .car-active #sensors{grid-area:2/1/3/-1;justify-content:flex-start;gap:12px}
 .car-active #detail .car-visual{max-height:17dvh;height:clamp(72px,15dvh,145px)}
 .car-active #detail .car-tech .car-visual{max-height:14dvh;height:clamp(65px,12dvh,120px)}
 .car-active #detail .car-graph .car-visual{max-height:12dvh;height:clamp(52px,10dvh,105px)}
 .car-active #detail .car-telemetry{gap:5px}
 .car-active #detail .car-telemetry>div{padding-left:6px;gap:3px}
 .car-active #detail .car-telemetry>div:first-child{padding:0}
 .car-active #detail .car-telemetry strong{font-size:clamp(19px,4.4dvh,34px)}
 .car-active #detail .car-telemetry>div:first-child strong{font-size:clamp(30px,6dvh,54px)}
 .car-active #detail .car-door-grid button{min-height:31px;padding-block:7px}
 .car-active #detail .car-metric{padding:3px 0}
 .car-active #detail .car-value{font-size:clamp(26px,6dvh,54px)}
 .car-active #detail .car-identity{grid-template-columns:1.55fr .75fr}
 .car-active #detail .car-identity .car-value{font-size:clamp(20px,7vw,31px);overflow-wrap:normal;word-break:normal}
 .car-active #detail .car-signal .car-visual,.car-active #detail .car-identity .car-visual{max-height:12dvh;height:clamp(65px,12dvh,110px)}
 .car-active #detail .tools{gap:7px}
 .car-active #detail .view{gap:6px}
 .car-active #detail{gap:8px}
 }
 @media(max-width:370px) and (orientation:portrait){
 .car-pins .pin{width:22px;height:22px}
 .car-pins .pin span{width:17px;height:17px;font-size:8px}
 .car-active #detail{font-size:12px;gap:6px}
 .car-active #detail .car-status{font-size:11px}
 .car-active #detail .tools{gap:5px}
 .car-active #detail .view{gap:5px}
 .car-active #detail button{min-height:30px;padding:5px 8px;font-size:12px}
 .car-active #detail .car-door-grid{gap:4px}
 .car-active #detail .car-visual{max-height:15dvh}
 .car-active #detail .car-tech{padding:3px 0}
 .car-active #detail .car-kicker{font-size:9px}
 .car-active #detail .car-map-head [data-car-speed]{font-size:26px}
 }
 @media(orientation:landscape) and (max-height:500px){
 .car-active #detail .car-door-grid button{height:30px;min-height:30px;padding:3px 4px;line-height:1.05;font-size:11px}
 .car-active #detail .tools{gap:4px}
 .car-active #detail .car-door-grid{gap:4px}
 }
 `;document.head.append(style);
 const pinLayer=document.createElement('div');pinLayer.className='car-pins';pinLayer.hidden=true;truck.append(pinLayer);
 const row=(a,b)=>'<div class="car-metric"><span class="muted">'+a+'</span><b>'+b+'</b></div>';
 const val=(v,caption='')=>'<div class="car-value">'+v+'</div>'+(caption?'<p class="muted">'+caption+'</p>':'');
 const svg=(content,box='0 0 400 150')=>'<svg class="car-visual" viewBox="'+box+'" role="img">'+content+'</svg>';
 const kicker=(text)=>'<div class="car-kicker">'+text+'</div>';
 function map(beacon=false){
  // Schematic demo map, not a claim about a surveyed real-world street grid.
  const minor=['M-20 142L188 -12','M-10 175L216 8','M28 178L252 16','M72 180L285 23','M117 185L332 27','M162 190L373 39','M211 191L420 52','M269 195L430 78','M-26 20L190 185','M10 -7L246 178','M65 -20L310 171','M109 -26L357 163','M164 -29L409 157','M225 -32L431 120','M283 -30L430 77'];
  return svg('<defs><clipPath id="car-map-clip"><rect width="400" height="150" rx="4"/></clipPath></defs><g clip-path="url(#car-map-clip)"><rect width="400" height="150" rx="4" fill="#0b1017"/><g stroke="#242c37" stroke-width="1" fill="none">'+minor.map(d=>'<path d="'+d+'"/>').join('')+'</g><g stroke="#303b4b" stroke-width="4" fill="none"><path d="M-25 16L151 84 426 12"/><path d="M247 -20L300 171"/><path d="M-10 132L170 110 420 146"/></g><rect x="28" y="16" width="270" height="118" fill="#386bff0e" stroke="#5487e8" stroke-dasharray="4 5"/><text x="34" y="28" font-size="7" letter-spacing="1" fill="#86a4d5">ГЕОЗОНА</text><path data-car-path d="M48 113L130 89 119 53 214 26 232 92 353 57" fill="none" stroke="#386bff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="353" cy="57" r="3" fill="#e1e9ff"/><text x="359" y="48" font-size="7" fill="#a2afbf">ФИНИШ</text><g data-car-dot transform="translate('+(beacon?'232 92':'48 113')+')"><circle r="12" fill="#386bff35"/><circle r="7" fill="#386bff" stroke="#d7e4ff" stroke-width="1.5"/><circle r="2" fill="white"/></g>'+(beacon&&S.lost?'<g fill="none" stroke="#7ea5ff" opacity=".8"><circle cx="232" cy="92" r="24" stroke-dasharray="2 3"/><circle cx="232" cy="92" r="43" stroke-dasharray="3 5"/><path d="M232 49V135M189 92H275" opacity=".4"/></g>':'')+'</g>').replace('<svg ','<svg preserveAspectRatio="none" ');
 }
 function meter(){
  const c=S.fuel===51?'#ff8b79':'#386bff',d='M0 25L35 25 43 26 80 25 99 27 170 27 190 28 222 28 247 29 280 29 301 30 '+(S.fuel===51?'307 68 400 68':'307 30 400 30');
  return kicker('БОРТОВЫЕ ПОКАЗАНИЯ')+'<div class="car-telemetry"><div><strong style="color:'+c+'">'+S.fuel+'%</strong><small class="muted">Уровень топлива</small></div><div><strong>'+(S.run?850:0)+'</strong><small class="muted">Обороты · об/мин</small></div><div><strong>89°C</strong><small class="muted">Двигатель</small></div></div><div class="car-graph">'+svg('<g stroke="#242b35" stroke-width=".8" stroke-dasharray="3 5"><path d="M0 12H400M0 42H400M0 72H400"/></g><path d="'+d+'V86H0Z" fill="'+c+'" opacity=".08"/><path d="'+d+'" stroke="'+c+'" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle cx="397" cy="'+(S.fuel===51?68:30)+'" r="3.3" fill="'+c+'" stroke="#e1e7f2"/>','0 0 400 88').replace('<svg ','<svg preserveAspectRatio="none" ')+'<div class="car-map-foot"><span>−30 мин</span><span>−15 мин</span><span>Сейчас</span></div></div>';
 }
 function relayArt(){
  const c=S.blocked?'#ff997e':'#6793ff';return svg('<g stroke="#34404d" fill="none" stroke-width="1.2"><path d="M72 50H169M231 50H328"/><rect x="28" y="24" width="44" height="52" rx="6"/><rect x="169" y="24" width="62" height="52" rx="6"/><rect x="328" y="24" width="44" height="52" rx="6"/></g><g fill="none" stroke="'+c+'" stroke-width="2" stroke-linecap="round"><path d="M72 50H169" stroke-dasharray="3 3"/><circle cx="183" cy="50" r="3"/><circle cx="217" cy="50" r="3"/><path d="M186 50L214 '+(S.blocked?'35':'50')+'"/><path d="M231 50H328" '+(S.blocked?'stroke="#36414e" stroke-dasharray="3 4"':'')+'/><path d="M50 34L43 49H50L46 66L60 46H53Z" /><path d="M340 43H360V59H340ZM349 38V43M333 50H340M360 50H367"/></g><g fill="#a9b5c5" font-size="9" text-anchor="middle" font-family="Exo"><text x="50" y="91">ЗАЖИГАНИЕ</text><text x="200" y="91" fill="'+c+'">РЕЛЕ</text><text x="350" y="91">ДВИГАТЕЛЬ</text></g>','0 0 400 104');
 }
 function chassis(){
  // Horizontal top-view schematic, aligned with the right-facing photo.
  const paths=['M276 50Q307 56 313 71V99Q305 116 276 120L267 105V65Z','M224 48H264L255 65H224Z','M224 105H255L264 122H224Z','M170 48H215V65H162Z','M162 105H215V122H170Z','M88 60Q99 49 129 49L145 68V102L129 121Q99 121 88 111Z'];
  const callouts=[[303,85,354,85],[245,55,245,21],[245,115,245,149],[186,55,186,21],[186,115,186,149],[107,85,45,85]];
  return svg('<g stroke="#3b4959" stroke-width="1.2" fill="none"><path d="M75 64Q80 41 125 39H273Q313 42 323 66V104Q313 128 273 131H125Q80 129 75 106Z" fill="#121923"/><rect x="106" y="34" width="36" height="9" rx="3" fill="#202c39"/><rect x="106" y="127" width="36" height="9" rx="3" fill="#202c39"/><rect x="268" y="34" width="36" height="9" rx="3" fill="#202c39"/><rect x="268" y="127" width="36" height="9" rx="3" fill="#202c39"/><path d="M153 62L171 68H251L267 62V108L251 102H171L153 108Z" fill="#080d14"/><path d="M181 74H218V96H181Z" stroke="#293542"/><path d="M316 67V78M316 93V104M82 65V75M82 95V105" stroke="#b5c6e0" stroke-width="2.2"/></g>'+paths.map((d,i)=>'<path class="car-zone" tabindex="0" role="button" aria-label="На схеме: '+doors[i]+'" data-door-zone="'+i+'" d="'+d+'" fill="'+(S.opened.has(i)?'#ff997e':'#426aa155')+'" stroke="'+(S.opened.has(i)?'#ff997e':'#6185b8')+'" stroke-width="1.4"/>').join('')+callouts.map(([x,y,a,b],i)=>'<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="'+(S.opened.has(i)?'#ff997e':'#465465')+'" stroke-width=".8" fill="none"/><circle cx="'+a+'" cy="'+b+'" r="9" fill="#0b1017" stroke="'+(S.opened.has(i)?'#ff997e':'#465465')+'"/><text x="'+a+'" y="'+(b+3)+'" font-size="8" text-anchor="middle" fill="#e1e9f2">'+pad(i+1)+'</text>').join(''),'0 0 400 170');
 }
 function sosArt(){
  const c=S.sos?'#ff997e':'#628cff';return svg('<g transform="translate(200 66)" fill="none" stroke="'+c+'"><path d="M-180 0H-89L-77 -16 -68 25 -57 -8 -44 0H-37M37 0H57L65 -8 75 13 83 0H180" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle r="48" stroke-dasharray="2 5" opacity=".45"/><circle r="34" stroke-width="1.5"/><circle r="31" opacity=".2" stroke-width="5"/><text y="8" text-anchor="middle" font-size="20" fill="'+c+'" stroke="none" font-family="Exo">SOS</text></g>','0 0 400 132');
 }
 function badgeArt(){
  const id=S.driver?'00196':'00482';return svg('<g fill="none" stroke="#43546b" stroke-width="1.2"><rect x="82" y="22" width="236" height="116" rx="7"/><rect x="94" y="34" width="69" height="91" rx="3" fill="#101722"/><circle cx="128" cy="67" r="14"/><path d="M106 109Q128 79 150 109"/><rect x="181" y="36" width="116" height="17" rx="2" fill="#152237"/><path d="M181 82H291M181 94H285M181 106H255"/></g><g fill="#8ba5c6" font-family="Exo"><text x="189" y="48" font-size="8" letter-spacing="1">DRIVER ID</text><text x="181" y="72" font-size="16" fill="#eef4ff">'+id+'</text></g><path d="M281 111L288 118L300 104" stroke="#81dabc" stroke-width="2.5" fill="none" stroke-linecap="round"/>','70 12 260 136');
 }
 function makeButton(parent,label,fn,opts={}){
  const b=document.createElement('button');b.textContent=label;b.type='button';b.dataset.carKey=opts.key||label;
  if(opts.primary)b.classList.add('primary');if(typeof opts.pressed==='boolean')b.setAttribute('aria-pressed',String(opts.pressed));
  if(opts.disabled)b.disabled=true;b.onclick=fn;parent.append(b);return b;
 }
 function stopRoute(){if(routeTimer)clearInterval(routeTimer);routeTimer=null;S.speed=0;}
 function select(i,scroll=true){
  window.deltaLinked?.selection(0);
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
  const button=(label,action,options={})=>{let box=options.withPrevious?tools.querySelector('.options:last-child'):null;if(!box){box=document.createElement('div');box.className='options';tools.append(box);}return makeButton(box,label,action,options);};
  const action=(fn)=>()=>{fn();render();};
  if(selected===0){
   add('<div class="car-map-head"><div>'+kicker('МЕСТОПОЛОЖЕНИЕ')+'<span class="muted">Алматы · '+(S.history?'История поездки':'Стоянка')+'</span></div><b data-car-speed>'+S.speed+' км/ч</b></div>'+map()+'<div class="car-map-foot"><span>● Маршрут</span><span>— Схема геозоны</span></div>');
   info(row('Пробег','128 450 км')+row('Маршрут за день','124 км'));
   if(S.lost)button('К маяку',()=>select(5),{primary:true});else button(S.history?'К текущей позиции':'История маршрута',S.history?action(()=>{stopRoute();S.history=false;S.route=0;S.notice='';S.warning=false;}):runRoute,{primary:true});
   info('<p class="car-status '+(S.warning?'warning':'')+'" data-car-notice aria-live="polite">'+S.notice+'</p>');
  }else if(selected===1){
   add(kicker('ЦЕПЬ ЗАЖИГАНИЯ')+'<div class="car-display"><div class="car-value '+(S.blocked?'warning':'')+'">'+(S.blocked?'Запуск запрещён':'Запуск разрешён')+'</div><p class="muted">Состояние реле</p></div><div class="car-tech">'+relayArt()+'</div>');
   info(row('Зажигание',S.run?'Включено':'Выключено'));
   note('Команда действует на следующий запуск. Работающий двигатель продолжит работу.');
   button(S.blocked?'Разрешить запуск':'Заблокировать запуск',action(()=>{S.blocked=!S.blocked;record(S.blocked?'Следующий запуск запрещён':'Запуск разрешён',S.blocked)}),{primary:true});
   button('Двигатель',()=>select(6),{withPrevious:true});
  }else if(selected===2){
   add(meter());note('Набор параметров зависит от модели автомобиля.');
   if(S.notice)note(S.notice,S.warning);
   button(S.fuel===76?'Показать слив топлива':'Восстановить уровень',action(()=>{S.fuel=S.fuel===76?51:76;record(S.fuel===51?'Уровень топлива снизился с 76 до 51 %':'Уровень восстановлен',S.fuel===51)}),{primary:true});
  }else if(selected===3){
   add(kicker('СОСТОЯНИЕ КУЗОВА')+chassis());
   function toggleDoor(i){const o=!S.opened.has(i);if(o)S.opened.add(i);else S.opened.delete(i);S.lastDoor=time()+' · '+doors[i];record(doors[i]+' · '+(o?'открытие':'закрытие'))}
   view.querySelectorAll('[data-door-zone]').forEach(zone=>{const toggle=action(()=>toggleDoor(+zone.dataset.doorZone));zone.onclick=toggle;zone.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle()}}});
   info(row('Открыто',S.opened.size+' из 6')+row('Последнее событие',S.lastDoor));
   const box=document.createElement('div');box.className='car-door-grid';tools.append(box);
   doors.forEach((d,i)=>makeButton(box,d,action(()=>toggleDoor(i)),{pressed:S.opened.has(i),key:'door-'+i}));
  }else if(selected===4){
   add(kicker('КАНАЛ ТРЕВОГИ')+'<div class="car-signal"><div class="car-display"><div class="car-value '+(S.sos?'warning':'')+'">'+(S.sos?'Тревога':'Ожидание')+'</div><p class="muted">Сигнал водителя</p></div>'+sosArt()+'</div><div class="car-tech"><p class="muted">'+(S.sos?'Демонстрационный сигнал зарегистрирован':'Канал готов к демонстрации')+'</p></div>');
   info(row('Координаты',S.sos?'43,2389° · 76,8897°':'—'));
   button(S.sos?'Снять тревогу':'SOS',action(()=>{S.sos=!S.sos;record(S.sos?'SOS · Алматы · 43,2389° · 76,8897°':'Тревога снята',S.sos)}),{primary:true});
  }else if(selected===5){
   add(kicker(S.lost?'РЕЗЕРВНЫЙ КАНАЛ АКТИВЕН':'РЕЗЕРВНОЕ ПОЗИЦИОНИРОВАНИЕ')+map(true)+'<div class="car-map-foot"><span>● GPS-маяк</span><span>'+(S.lost?'Координаты из резерва':'Маяк в резерве')+'</span></div>');info(row('Трекер',S.lost?'Нет питания':'Подключён')+row('Маяк',S.lost?'43,2389° · 76,8897°':'В резерве'));
   button(S.lost?'Восстановить питание':'Отключить питание трекера',action(()=>{S.lost=!S.lost;record(S.lost?'Питание трекера отключено · координаты получены от маяка':'Связь с трекером восстановлена',S.lost)}),{primary:true});
  }else if(selected===6){
   add(kicker('СЧЁТЧИК МОТОЧАСОВ')+'<div class="car-display"><div class="car-value" data-car-clock>'+clock()+'</div><p class="muted">Время работы двигателя</p><div class="car-clock-rule"><span data-car-track style="width:'+(S.seconds%60)/60*100+'%"></span></div><div class="car-map-foot"><span>Часы</span><span>Минуты</span><span>Секунды</span></div></div>');
   info(row('Двигатель',S.run?'Работает':'Остановлен')+row('Холостой ход','Входит в общее время'));
   if(S.notice)note(S.notice,S.warning);
   button(S.run?'Остановить двигатель':'Запустить двигатель',action(()=>{if(S.blocked&&!S.run)record('Запуск запрещён. Снимите блокировку в разделе 02.',true);else{S.run=!S.run;record(S.run?'Двигатель запущен':'Двигатель остановлен')}}),{primary:true});
   if(S.blocked)button('Реле',()=>select(1));
  }else{
   add(kicker('ИДЕНТИФИКАЦИЯ ДОСТУПА')+'<div class="car-identity"><div class="car-display">'+val(drivers[S.driver],'Сейчас за рулём')+'</div>'+badgeArt()+'</div>');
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
  pinLayer.hidden=false;selectAPI.refresh();placePins();select(0,false);window.deltaLinked?.enter(0,pinLayer);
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
 window.deltaLinked?.register(0,{name:'Легковой автомобиль',titles:defs.map(d=>d[0]),hint:i=>i===0&&S.history?'История поездки · ограничение 60 км/ч. Пунктиром отмечена геозона.':null,read:()=>[ [S.lost?'Нет связи':S.speed?S.speed+' км/ч':'Стоянка',S.lost||S.speed>60],[S.blocked?'Запрет запуска':'Разрешён',S.blocked],[S.fuel+' %',S.fuel<30],[S.opened.size?'Открыто · '+S.opened.size:'Закрыто',S.opened.size>0],[S.sos?'SOS':'Ожидание',S.sos],[S.lost?'Активен':'В резерве',S.lost],S.run?'Работает':'Остановлен',drivers[S.driver]],select:i=>select(i),log:()=>log});
 start.addEventListener('click',enter,{capture:true});
 window.addEventListener('delta-fleet-profile-layout',placePins);
 window.addEventListener('delta-fleet-selection',e=>{if(e.detail.selected!==0)leave(false);});
 window.deltaCarControl={ready:true,leave};
 selectAPI.refreshAvailability();
}
