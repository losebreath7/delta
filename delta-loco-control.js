/* Locomotive: five local demo scenarios from the preserved DELTA draft.
 * All telemetry and actions are local simulations; no device connections or x-ray. */
const fleet=window.deltaFleetSelection;
const main=document.querySelector('main'),truck=document.querySelector('.truck');
const panel=document.getElementById('control'),start=document.getElementById('start');
const dialog=document.querySelector('dialog'),eventsBox=document.getElementById('events');
if(fleet&&main&&truck&&panel&&start&&dialog&&eventsBox){
 const defs=[['CAN-шина S7','CAN S7'],['Топливные баки','Баки'],['Расход топлива','Расход'],['Дисплей машиниста','Дисплей'],['Видеоконтроль','Камеры']];
 const points=[[58,42],[43,83],[34,61],[91,29],[80,20]];
 const S={high:false,tanks:[2840,2710],tank:0,losses:[false,false],warning:false,cam:0};
 const views=['Обзор пути','Кабина'];
 const log=[],original=[...panel.childNodes];let active=false,index=0,detail=null,menu=null;
 const fmt=n=>n.toLocaleString('ru-RU'),pad=n=>String(n).padStart(2,'0'),now=()=>new Date().toLocaleTimeString('ru-RU');
 const blue='#386bff',grey='#465465',warn='#ff997e';
 function record(msg){log.unshift(now()+' · Тепловоз · '+msg);if(log.length>50)log.pop();}
 const css=document.createElement('style');css.textContent=`

 .loco-pins{position:absolute;bottom:0;pointer-events:none;z-index:5}
 .loco-pins .pin{pointer-events:auto}
 .loco-active #control{height:calc(100dvh - var(--top));min-height:0}
 .loco-active #sensors{min-width:0;overflow-x:auto;scrollbar-width:none;gap:clamp(9px,1.3vw,26px)}
 .loco-active #sensors button{flex:0 0 auto;white-space:nowrap}
 .loco-active #sensors::-webkit-scrollbar{display:none}
 .loco-active #detail{min-height:0;align-content:center;align-items:center;gap:clamp(12px,3.8vw,64px)}
 .loco-active #detail .tools{gap:clamp(8px,2.1dvh,26px)}
 .loco-active #detail .view{min-width:0;display:grid;align-content:center;gap:clamp(7px,1.3dvh,17px)}
 .loco-active #detail .options{flex-wrap:wrap}
 .loco-active #detail .loco-value{font-size:clamp(27px,min(5vw,7.8dvh),90px);line-height:1.04;font-weight:500;letter-spacing:-.05em;font-variant-numeric:tabular-nums}
 .loco-active #detail .loco-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #22262c}
 .loco-active #detail .loco-row b{font-weight:500;text-align:right}
 .loco-active #detail .loco-kicker{font-size:clamp(10px,1.3dvh,14px);line-height:1.3;letter-spacing:.085em;text-transform:uppercase;color:#8f9ba9;display:flex;gap:12px;align-items:center}
 .loco-active #detail .loco-kicker::before{content:"";width:6px;height:6px;border-radius:50%;background:#386bff;flex:0 0 auto}
 .loco-active #detail .loco-display{display:grid;gap:7px;min-width:0}
 .loco-active #detail .loco-visual{display:block;width:100%;max-height:28dvh;height:auto}
 .loco-active #detail .loco-tech{border-top:1px solid #242a33;border-bottom:1px solid #242a33;padding:clamp(5px,1.1dvh,14px) 0}
 .loco-active #detail .loco-tech .loco-visual{max-height:22dvh}
 .loco-active #detail .loco-status{font-size:clamp(13px,1.6dvh,17px);line-height:1.3;max-width:42em}
 .loco-active #detail .warning{color:#ff997e}
 .loco-active #detail .loco-foot{display:flex;justify-content:space-between;gap:8px;color:#8995a5;font-size:clamp(10px,1.3dvh,15px)}
 

 @media(orientation:landscape){
 .loco-active #control{grid-template-columns:minmax(95px,1fr) minmax(0,3fr) minmax(95px,1fr)}
 .loco-active #sensors{justify-content:safe center}
 }
 @media(orientation:portrait){
 .loco-pins .pin{width:30px;height:30px}
 .loco-active #control{grid-template-columns:1fr 1fr}
 .loco-active #sensors{grid-area:2/1/3/-1;justify-content:flex-start;gap:12px}
 .loco-active #detail{gap:8px}
 .loco-active #detail .tools{gap:7px}
 .loco-active #detail .view{gap:5px}
 .loco-active #detail .loco-visual{max-height:17dvh;height:clamp(72px,15dvh,145px)}
 .loco-active #detail .loco-tech .loco-visual{max-height:15dvh;height:clamp(64px,13dvh,126px)}
 .loco-active #detail .loco-row{padding:3px 0}
 .loco-active #detail .loco-value{font-size:clamp(26px,6dvh,54px)}

 }
 @media(max-width:370px) and (orientation:portrait){
 .loco-pins .pin{width:24px;height:24px}
 .loco-pins .pin span{width:18px;height:18px;font-size:9px}


 .loco-active #detail{font-size:12px;gap:6px}
 .loco-active #detail .loco-status{font-size:11px}
 .loco-active #detail .tools{gap:5px}
 .loco-active #detail button{min-height:30px;padding:5px 8px;font-size:12px}
 .loco-active #detail .loco-kicker{font-size:9px}
 .loco-active #detail .loco-tech{padding:3px 0}
 }
 
 .loco-active #detail .loco-value.long{font-size:clamp(23px,min(3.9vw,6.1dvh),68px)}
 .loco-active #detail .loco-chart{display:grid;grid-template-columns:1fr auto;column-gap:7px;align-items:stretch}
 .loco-active #detail .loco-axis{font-size:clamp(9px,1.3dvh,13px);color:#8291a7;display:flex;flex-direction:column;justify-content:space-between;font-variant-numeric:tabular-nums}
 .loco-active #detail .loco-legend{display:flex;gap:12px;align-items:center;font-size:clamp(10px,1.3dvh,13px);color:#9ba8ba}
 .loco-active #detail .loco-legend i{width:12px;height:7px;background:#346abf55;border:1px solid #6f9ee0;display:inline-block}
 @media(orientation:portrait){
 .loco-active #detail .loco-chart .loco-visual{height:clamp(48px,12dvh,110px);max-height:12dvh}
 .loco-active #detail .loco-display{gap:4px}
 }
 @media(max-width:370px) and (orientation:portrait){
 .loco-active #detail .loco-chart .loco-visual{height:46px;max-height:46px}
 .loco-active #detail .loco-visual{height:64px;max-height:64px}
 .loco-active #detail .loco-value.long{font-size:26px}
 .loco-active #detail .loco-row{gap:6px;padding:2px 0}
 .loco-active #detail .loco-legend{font-size:9px}
 .loco-active #detail .loco-display{gap:3px}

 }
 .loco-active #detail .loco-tanks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
 .loco-active #detail .loco-tank-button{min-width:0;border:1px solid #29374a;border-radius:4px;padding:8px 10px;display:grid;gap:8px;background:#101721;color:#a6b3c5;text-align:left}
 .loco-active #detail .loco-tank-button[aria-pressed=true]{border-color:#5c88ff;color:white;background:#162034}
 .loco-active #detail .loco-tank-button .loco-visual{height:min(14dvh,110px)}
 .loco-active #detail .loco-tank-caption{display:flex;justify-content:space-between;font-size:clamp(10px,1.35dvh,15px);gap:8px}
 .loco-active #detail .loco-camera{position:relative}
 .loco-active #detail .loco-camera .loco-visual{max-height:29dvh}
 .loco-active #detail .loco-views{display:flex;flex-wrap:wrap;gap:6px}
 .loco-active #detail .loco-views button[aria-pressed=true]{border-color:#386bff;background:#386bff;color:white}
 @media(orientation:portrait){
 .loco-active #detail .loco-tank-button .loco-visual{height:clamp(35px,8dvh,64px)}
 .loco-active #detail .loco-tanks{gap:6px}
 .loco-active #detail .loco-tank-button{padding:5px 6px;gap:3px}
 .loco-active #detail .loco-camera .loco-visual{max-height:16dvh}
 }
 @media(max-width:370px) and (orientation:portrait){
 .loco-active #detail .loco-tank-caption{font-size:10px}
 .loco-active #detail .loco-tank-button .loco-visual{height:36px}
 .loco-active #detail .loco-tank-button{padding:4px}
 .loco-active #detail .loco-views button{min-height:28px;font-size:11px}
 }
 `;document.head.append(css);
 const pinLayer=document.createElement('div');pinLayer.className='loco-pins';pinLayer.hidden=true;truck.append(pinLayer);
 const row=(a,b)=>'<div class="loco-row"><span class="muted">'+a+'</span><b>'+b+'</b></div>';
 const val=(v,caption='',bad=false,long=false)=>'<div class="loco-display"><div class="loco-value '+(bad?'warning ':'')+(long?'long':'')+'">'+v+'</div>'+(caption?'<p class="muted">'+caption+'</p>':'')+'</div>';
 const kicker=t=>'<div class="loco-kicker">'+t+'</div>';
 const svg=(content,box='0 0 400 150',label='Техническая схема')=>'<svg class="loco-visual" viewBox="'+box+'" role="img" aria-label="'+label+'">'+content+'</svg>';
 const line=(d,c=grey,w=1.5,extra='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" fill="none" '+extra+'/>';
 const txt=(x,y,s,c='#c8d1df',size=11)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+c+'" font-family="Exo" font-size="'+size+'">'+s+'</text>';
 function make(parent,label,fn,o={}){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.locoKey=o.key||label;
  if(o.primary)b.classList.add('primary');if(typeof o.pressed==='boolean')b.setAttribute('aria-pressed',String(o.pressed));b.disabled=!!o.disabled;b.onclick=fn;parent.append(b);return b;
 }
 function select(i,scroll=true){
  window.deltaLinked?.selection(6);
  index=i;[...menu.children].forEach((el,k)=>el.setAttribute('aria-pressed',String(k===i)));[...pinLayer.children].forEach((el,k)=>el.setAttribute('aria-pressed',String(k===i)));
  if(scroll)menu.children[i]?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'});render();
 }
 function history(){
  eventsBox.replaceChildren();if(!log.length){const p=document.createElement('p');p.textContent='В журнале пока нет событий.';eventsBox.append(p);}
  else for(const event of log){const p=document.createElement('p');p.textContent=event;eventsBox.append(p);}
  dialog.showModal();
 }
 function trend(values,min,max,band,bad,unit){
  const y=v=>116-(v-min)/(max-min)*106;
  const p=values.map((v,i)=>[i*400/(values.length-1),y(v)]);
  const d=p.map(([x,y],i)=>(i?'L':'M')+x+' '+y).join(''),c=bad?warn:blue;
  const grid=[10,45,81,116].map(y=>line('M0 '+y+'H400','#293445',.8)).join('');
  const range=band?'<rect x="0" y="'+y(band[1])+'" width="400" height="'+(y(band[0])-y(band[1]))+'" fill="#214880" opacity=".38"/>'+line('M0 '+y(band[0])+'H400M0 '+y(band[1])+'H400','#6b94cc',1,'stroke-dasharray="4 5"'):'';
  return '<div class="loco-chart">'+svg(grid+range+'<path d="'+d+'V116H0Z" fill="'+c+'" opacity=".10"/>'+line(d,c,2.7)+'<circle cx="397" cy="'+p.at(-1)[1]+'" r="3" fill="'+c+'" stroke="white"/>','0 0 400 126','Демонстрационный график').replace('<svg ','<svg preserveAspectRatio="none" ')+'<div class="loco-axis"><span>'+max+unit+'</span><span>'+fmt((min+max)/2)+'</span><span>'+min+'</span></div></div><div class="loco-foot"><span>−30 мин</span><span>Сейчас</span></div>'+(band?'<div class="loco-legend"><i></i>Допустимый диапазон</div>':'');
 }
 const rpm=()=>S.high?980:740,rate=()=>S.high?198:126,temp=()=>S.warning?106:S.high?86:78;
 function motorArt(){
  function gauge(x,y,value,max,label,unit,c){
   const ratio=value/max,angle=Math.PI*(1-ratio),nx=x+52*Math.cos(angle),ny=y-52*Math.sin(angle);
   return '<path d="M'+(x-60)+' '+y+'A60 60 0 0 1 '+(x+60)+' '+y+'" stroke="#2b384b" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M'+(x-60)+' '+y+'A60 60 0 0 1 '+(x+60*Math.cos(angle))+' '+(y-60*Math.sin(angle))+'" stroke="'+c+'" stroke-width="9" stroke-linecap="round" fill="none"/>'+line('M'+x+' '+y+'L'+nx+' '+ny,'#b4c9ed',2)+'<circle cx="'+x+'" cy="'+y+'" r="4" fill="#b4c9ed"/>'+txt(x,y+21,value+' '+unit,'#eef4ff',14)+txt(x,y+40,label,'#8e9eb3',10);
  }
  return svg(gauge(105,100,rpm(),1200,'ОБОРОТЫ','об/мин',blue)+line('M200 25V140','#263647',1)+gauge(295,100,temp(),120,'ОХЛАЖДЕНИЕ','°C',S.warning?warn:blue),'0 15 400 145','Датчики CAN: обороты и температура охлаждающей жидкости');
 }
 function tankVisual(v,j){
  const level=78-(v/3500)*62,c=S.losses[j]?warn:blue;
  return svg('<defs><clipPath id="loco-tank-'+j+'"><rect x="15" y="16" width="170" height="62" rx="8"/></clipPath></defs><rect x="15" y="16" width="170" height="62" rx="8" fill="#131d2b" stroke="#6984a6" stroke-width="1.5"/><rect x="15" y="'+level+'" width="170" height="70" clip-path="url(#loco-tank-'+j+')" fill="'+c+'" opacity=".65"/>'+line('M15 '+level+'H185','#b5ccff',1.8)+line('M30 7V16M28 7H65M147 78V87M54 78V87','#6881a3',2)+txt(100,50,Math.round(v/35)+' %','#e0e9fb',15),'0 0 200 90','Бак '+(j+1)+' · '+fmt(v)+' л');
 }
 function dashboardArt(){
  const c=S.warning?warn:blue;
  return svg('<rect x="45" y="11" width="310" height="123" rx="7" fill="#122033" stroke="#536985" stroke-width="2"/><rect x="59" y="23" width="282" height="98" rx="3" fill="#0b1019" stroke="#30455b"/>'+line('M69 43H331M216 48V111','#293b54',1)+txt(108,36,'S7 · ДЕМО','#7c9dd4',10)+txt(288,36,S.warning?'ALERT':'NORMAL',c,10)+(S.warning?line('M104 94L137 53 170 94ZM137 66V80M137 86V88',c,3):'<circle cx="137" cy="79" r="24" stroke="'+c+'" stroke-width="2" fill="#162745"/>'+line('M124 79L134 88L151 68','#9dbdff',3))+txt(276,72,temp()+' °C',c,18)+txt(276,92,'ОХЛАЖДЕНИЕ','#899cb8',10)+txt(276,108,rpm()+' об/мин','#b0bfd5',11)+'<circle cx="341" cy="128" r="2" fill="'+c+'"/>','0 0 400 150','Демонстрационный дисплей машиниста');
 }
 function cameraArt(){
  const cab=S.cam===1;
  const scene=cab?line('M64 120V31H336V120M64 31L112 13H288L336 31M112 13V68H288V13M200 13V68M45 120L112 91H288L355 120','#5b708d',2)+[130,270].map(x=>'<circle cx="'+x+'" cy="64" r="15" fill="#192a42" stroke="#8ca7d1" stroke-width="2"/>'+line('M'+(x-30)+' 116V101Q'+x+' 83 '+(x+30)+' 101V116','#7890b4',2)).join(''):line('M31 54H369M41 126L181 46M359 126L219 46','#516883',2)+line('M112 126L189 46M288 126L211 46','#a7b9d1',2.2)+Array.from({length:7},(_,i)=>{const y=53+i*i*1.8,x=13+(y-46)*1.1;return line('M'+(200-x)+' '+y+'H'+(200+x),'#596e90',1.4)}).join('');
  return svg('<rect x="4" y="4" width="392" height="142" rx="3" fill="#101a29" stroke="#445a76"/>'+scene+line('M16 32V16H39M361 16H384V32M16 118V134H39M361 134H384V118','#6f95ce',2)+txt(62,26,'CAM '+pad(S.cam+1),'#a6c1ec',10)+txt(332,26,'СХЕМА','#a6c1ec',10),'0 0 400 150','Схематическое изображение: '+views[S.cam]);
 }
 function change(key,k=0){
  let msg='';
  if(key==='mode'){S.high=!S.high;msg=S.high?'Повышенная тяга · 980 об/мин':'Обычный режим · 740 об/мин';}
  if(key==='tank'){S.tank=k;}
  if(key==='refuel'||key==='loss'){const d=key==='refuel'?150:-150,j=S.tank;if(S.tanks[j]+d>3500||S.tanks[j]+d<0)return;S.tanks[j]+=d;S.losses[j]=d<0;msg='Бак '+(j+1)+' · '+(d>0?'заправка':'слив')+' 150 л';}
  if(key==='warning'){S.warning=!S.warning;msg=S.warning?'Перегрев охлаждающей жидкости · 106 °C':'Температура в норме · '+temp()+' °C';}
  if(key==='cam'){S.cam=k;msg='Камера · '+views[k];}
  if(msg)record(msg);render();
 }
 function render(){
  const focus=detail.contains(document.activeElement)?document.activeElement.dataset.locoKey:null;
  detail.innerHTML='<div class="view"></div><div class="tools"><div class="between"><h2>'+defs[index][0]+'</h2><small class="muted">ДЕМО</small></div></div>';
  const view=detail.firstElementChild,tools=detail.lastElementChild;
  const add=html=>view.insertAdjacentHTML('beforeend',html),info=html=>tools.insertAdjacentHTML('beforeend',html);
  const group=(className='options')=>{const el=document.createElement('div');el.className=className;tools.append(el);return el};
  const action=(parent,label,key,k=0,o={})=>make(parent,label,()=>change(key,k),{key:key+'-'+k,...o});
  if(index===0){
   add(kicker('ДАННЫЕ ДВИГАТЕЛЯ · CAN S7')+val(rpm()+' об/мин','Обороты двигателя')+'<div class="loco-tech">'+motorArt()+'</div>');
   info(row('Режим',S.high?'Повышенная тяга':'Обычный')+row('Охлаждающая жидкость',S.warning?'<span class="warning">'+temp()+' °C</span>':temp()+' °C')+row('Расход топлива',rate()+' л/ч'));
   action(group(),S.high?'Снизить тягу':'Увеличить тягу','mode',0,{primary:true});
  }else if(index===1){
   const j=S.tank,v=S.tanks[j];
   add(kicker('ТОПЛИВНЫЙ БАЛАНС · ДВА БАКА')+val(fmt(v)+' л','Бак № '+(j+1),S.losses[j]));
   const g=document.createElement('div');g.className='loco-tanks';view.append(g);
   S.tanks.forEach((v,k)=>{const b=make(g,'',()=>change('tank',k),{key:'tank-'+k,pressed:j===k});b.className='loco-tank-button';b.setAttribute('aria-label','Бак '+(k+1));b.innerHTML='<div class="loco-tank-caption"><span>Бак '+(k+1)+'</span><span>'+fmt(v)+' л</span></div>'+tankVisual(v,k);});
   info(row('Объём бака','3 500 л')+row('Общий остаток',fmt(S.tanks[0]+S.tanks[1])+' л')+row('Состояние',S.losses[j]?'<span class="warning">Слив зафиксирован</span>':'В норме'));
   const controls=group();action(controls,'Заправить 150 л','refuel',0,{primary:true,disabled:v>3350});action(controls,'Слив 150 л','loss',0,{disabled:v<150});
  }else if(index===2){
   add(kicker('РАСХОДОМЕРЫ · ДВС')+val(rate()+' л/ч','Текущий расход')+trend([92,108,124,126,126,rate(),rate()],0,235,null,false,''));
   info(row('Режим',S.high?'Повышенная тяга':'Обычный')+row('За смену (демо)','640 л')+row('Остаток в баках',fmt(S.tanks[0]+S.tanks[1])+' л'));
   action(group(),S.high?'Снизить тягу':'Увеличить тягу','mode',0,{primary:true});
  }else if(index===3){
   add(kicker('ДИСПЛЕЙ МАШИНИСТА')+val(S.warning?'Перегрев':'Нет предупреждений','Состояние систем',S.warning,true)+'<div class="loco-tech">'+dashboardArt()+'</div>');
   info(row('Охлаждающая жидкость',S.warning?'<span class="warning">'+temp()+' °C</span>':temp()+' °C')+row('Обороты двигателя',rpm()+' об/мин'));
   action(group(),S.warning?'Восстановить режим':'Показать перегрев','warning',0,{primary:true});
  }else{
   add(kicker('ВИДЕОКОНТРОЛЬ БРИГАДЫ')+val(views[S.cam],'Выбранная камера',false,true)+'<div class="loco-camera">'+cameraArt()+'</div>');
   info(row('Камера',pad(S.cam+1)+' / 02')+row('Демонстрация','Схема обзора'));
   const g=group('loco-views');views.forEach((v,j)=>action(g,v,'cam',j,{pressed:j===S.cam}));
  }
  const alerts=[S.warning,S.losses.some(Boolean),false,S.warning,false];
  pinLayer.querySelectorAll('.pin').forEach((p,k)=>{if(alerts[k])p.querySelector('span').style.borderColor=warn;else p.querySelector('span').style.removeProperty('border-color');});
  if(focus)Array.from(detail.querySelectorAll('[data-loco-key]')).find(el=>el.dataset.locoKey===focus)?.focus({preventScroll:true});
 }
 function placePins(){
  if(!active)return;const p=fleet.profile;pinLayer.style.left=p.offsetLeft+'px';pinLayer.style.width=p.offsetWidth+'px';pinLayer.style.height=p.offsetHeight+'px';
 }
 function enter(e){
  if(active||fleet.current!==6)return;e.preventDefault();e.stopImmediatePropagation();
  active=true;main.classList.add('active','loco-active');panel.hidden=false;
  panel.innerHTML='<div class="bar"><button id="back">← К выбору техники</button><button id="history"><i></i>Журнал событий</button></div><nav id="sensors" aria-label="Датчики тепловоза"></nav><div id="detail" aria-live="polite"></div>';
  detail=panel.querySelector('#detail');menu=panel.querySelector('#sensors');panel.querySelector('#back').onclick=()=>leave(true);panel.querySelector('#history').onclick=history;
  defs.forEach(([label,short],i)=>{const tab=make(menu,'',()=>select(i));tab.className='row';tab.setAttribute('aria-label',label);tab.innerHTML='<small>'+pad(i+1)+'</small>'+short;});
  pinLayer.replaceChildren();points.forEach(([x,y],i)=>{const pin=make(pinLayer,'',()=>select(i));pin.className='pin';pin.setAttribute('aria-label',defs[i][0]);pin.style.cssText='--x:'+x+'%;--y:'+y+'%';pin.innerHTML='<span>'+pad(i+1)+'</span>';});
  pinLayer.hidden=false;fleet.refresh();placePins();select(0,false);window.deltaLinked?.enter(6,pinLayer);
  if(!e.detail)panel.querySelector('#back').focus({preventScroll:true});
 }
 function leave(focus=false){
  if(!active)return;active=false;pinLayer.hidden=true;if(dialog.open)dialog.close();panel.replaceChildren(...original);panel.hidden=true;main.classList.remove('active','loco-active');fleet.refresh();if(focus)start.focus({preventScroll:true});
 }
 window.deltaLinked?.register(6,{name:'Тепловоз',titles:defs.map(d=>d[0]),read:()=>[[ (S.high?980:740)+' об/мин',S.warning],[fmt(S.tanks[0]+S.tanks[1])+' л',S.losses.some(Boolean)],(S.high?198:126)+' л/ч',[S.warning?'Перегрев':'В норме',S.warning],views[S.cam]],select:i=>select(i),log:()=>log});
 start.addEventListener('click',enter,{capture:true});
 window.addEventListener('delta-fleet-profile-layout',placePins);
 window.addEventListener('delta-fleet-selection',e=>{if(e.detail.selected!==6)leave(false);});
 window.deltaLocoControl={ready:true,leave};
 fleet.refreshAvailability();
}
