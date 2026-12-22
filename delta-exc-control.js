/* Excavator demonstration, based on the four original DELTA draft sensors.
 * All telemetry and actions are local simulations; no device connections or x-ray. */
const fleet=window.deltaFleetSelection;
const main=document.querySelector('main'),truck=document.querySelector('.truck');
const panel=document.getElementById('control'),start=document.getElementById('start');
const dialog=document.querySelector('dialog'),eventsBox=document.getElementById('events');
if(fleet&&main&&truck&&panel&&start&&dialog&&eventsBox){
 const defs=[['Уровень топлива','Топливо'],['Видеокамеры','Камеры'],['Наклон ковша','Ковш'],['Расход топлива','Расход']];
 const points=[[12,51],[36,25],[92,80],[24,70]];
 const S={litres:236,delta:0,cam:0,angle:0,cycles:142,power:1};
 const views=['Спереди','Справа','Сзади','Слева'],modes=['Холостой ход','Рабочий режим','Под нагрузкой'],angles=[38,75,125],bucketModes=['Набор грунта','Подъём','Разгрузка'],rates=[4.2,17.8,24.6];
 const log=[],original=[...panel.childNodes];let active=false,index=0,detail=null,menu=null;
 const fmt=n=>n.toLocaleString('ru-RU'),pad=n=>String(n).padStart(2,'0'),now=()=>new Date().toLocaleTimeString('ru-RU');
 const blue='#386bff',grey='#465465',warn='#ff997e';
 function record(msg){log.unshift(now()+' · Экскаватор · '+msg);if(log.length>50)log.pop();}
 const css=document.createElement('style');css.textContent=`

 .exc-pins{position:absolute;bottom:0;pointer-events:none;z-index:5}
 .exc-pins .pin{pointer-events:auto}
 .exc-active #control{height:calc(100dvh - var(--top));min-height:0}
 .exc-active #sensors{min-width:0;overflow-x:auto;scrollbar-width:none;gap:clamp(9px,1.3vw,26px)}
 .exc-active #sensors button{flex:0 0 auto;white-space:nowrap}
 .exc-active #sensors::-webkit-scrollbar{display:none}
 .exc-active #detail{min-height:0;align-content:center;align-items:center;gap:clamp(12px,3.8vw,64px)}
 .exc-active #detail .tools{gap:clamp(8px,2.1dvh,26px)}
 .exc-active #detail .view{min-width:0;display:grid;align-content:center;gap:clamp(7px,1.3dvh,17px)}
 .exc-active #detail .options{flex-wrap:wrap}
 .exc-active #detail .exc-value{font-size:clamp(27px,min(5vw,7.8dvh),90px);line-height:1.04;font-weight:500;letter-spacing:-.05em;font-variant-numeric:tabular-nums}
 .exc-active #detail .exc-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #22262c}
 .exc-active #detail .exc-row b{font-weight:500;text-align:right}
 .exc-active #detail .exc-kicker{font-size:clamp(10px,1.3dvh,14px);line-height:1.3;letter-spacing:.085em;text-transform:uppercase;color:#8f9ba9;display:flex;gap:12px;align-items:center}
 .exc-active #detail .exc-kicker::before{content:"";width:6px;height:6px;border-radius:50%;background:#386bff;flex:0 0 auto}
 .exc-active #detail .exc-display{display:grid;gap:7px;min-width:0}
 .exc-active #detail .exc-visual{display:block;width:100%;max-height:28dvh;height:auto}
 .exc-active #detail .exc-tech{border-top:1px solid #242a33;border-bottom:1px solid #242a33;padding:clamp(5px,1.1dvh,14px) 0}
 .exc-active #detail .exc-tech .exc-visual{max-height:22dvh}
 .exc-active #detail .exc-status{font-size:clamp(13px,1.6dvh,17px);line-height:1.3;max-width:42em}
 .exc-active #detail .warning{color:#ff997e}
 .exc-active #detail .exc-foot{display:flex;justify-content:space-between;gap:8px;color:#8995a5;font-size:clamp(10px,1.3dvh,15px)}
 

 @media(orientation:landscape){
 .exc-active #control{grid-template-columns:minmax(95px,1fr) minmax(0,3fr) minmax(95px,1fr)}
 .exc-active #sensors{justify-content:safe center}
 }
 @media(orientation:portrait){
 .exc-pins .pin{width:30px;height:30px}
 .exc-active #control{grid-template-columns:1fr 1fr}
 .exc-active #sensors{grid-area:2/1/3/-1;justify-content:flex-start;gap:12px}
 .exc-active #detail{gap:8px}
 .exc-active #detail .tools{gap:7px}
 .exc-active #detail .view{gap:5px}
 .exc-active #detail .exc-visual{max-height:17dvh;height:clamp(72px,15dvh,145px)}
 .exc-active #detail .exc-tech .exc-visual{max-height:15dvh;height:clamp(64px,13dvh,126px)}
 .exc-active #detail .exc-row{padding:3px 0}
 .exc-active #detail .exc-value{font-size:clamp(26px,6dvh,54px)}

 }
 @media(max-width:370px) and (orientation:portrait){
 .exc-pins .pin{width:24px;height:24px}
 .exc-pins .pin span{width:18px;height:18px;font-size:9px}


 .exc-active #detail{font-size:12px;gap:6px}
 .exc-active #detail .exc-status{font-size:11px}
 .exc-active #detail .tools{gap:5px}
 .exc-active #detail button{min-height:30px;padding:5px 8px;font-size:12px}
 .exc-active #detail .exc-kicker{font-size:9px}
 .exc-active #detail .exc-tech{padding:3px 0}
 }
 
 .exc-active #detail .exc-value.long{font-size:clamp(23px,min(3.9vw,6.1dvh),68px)}
 .exc-active #detail .exc-chart{display:grid;grid-template-columns:1fr auto;column-gap:7px;align-items:stretch}
 .exc-active #detail .exc-axis{font-size:clamp(9px,1.3dvh,13px);color:#8291a7;display:flex;flex-direction:column;justify-content:space-between;font-variant-numeric:tabular-nums}
 .exc-active #detail .exc-legend{display:flex;gap:12px;align-items:center;font-size:clamp(10px,1.3dvh,13px);color:#9ba8ba}
 .exc-active #detail .exc-legend i{width:12px;height:7px;background:#346abf55;border:1px solid #6f9ee0;display:inline-block}
 @media(orientation:portrait){
 .exc-active #detail .exc-chart .exc-visual{height:clamp(48px,12dvh,110px);max-height:12dvh}
 .exc-active #detail .exc-display{gap:4px}
 }
 @media(max-width:370px) and (orientation:portrait){
 .exc-active #detail .exc-chart .exc-visual{height:46px;max-height:46px}
 .exc-active #detail .exc-visual{height:64px;max-height:64px}
 .exc-active #detail .exc-value.long{font-size:26px}
 .exc-active #detail .exc-row{gap:6px;padding:2px 0}
 .exc-active #detail .exc-legend{font-size:9px}
 .exc-active #detail .exc-display{gap:3px}

 }
 .exc-active #detail .exc-views{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
 .exc-active #detail .exc-views button{min-width:0}
 .exc-active #detail .exc-views button[aria-pressed=true]{border-color:#386bff;background:#386bff;color:white}
 .exc-active #detail .exc-camera-art{display:grid;grid-template-columns:1fr;gap:4px}
 .exc-active #detail .exc-camera-art .exc-visual{max-height:34dvh}
 .exc-active #detail .exc-mode{display:flex;flex-wrap:wrap;gap:6px}
 .exc-active #detail .exc-mode button[aria-pressed=true]{border-color:#386bff;color:#a8c0ff}
 @media(orientation:portrait){
 .exc-active #detail .exc-camera-art .exc-visual{height:clamp(75px,18dvh,155px);max-height:18dvh}
 .exc-active #detail .exc-views{gap:4px}
 }
 @media(max-width:370px) and (orientation:portrait){
 .exc-active #detail .exc-camera-art .exc-visual{height:72px;max-height:72px}
 .exc-active #detail .exc-views button{min-height:26px;padding:3px 4px;font-size:11px}
 .exc-active #detail .exc-mode{gap:4px}
 .exc-active #detail .exc-mode button{font-size:11px;padding:4px 6px;min-height:26px}
 }
 `;document.head.append(css);
 const pinLayer=document.createElement('div');pinLayer.className='exc-pins';pinLayer.hidden=true;truck.append(pinLayer);
 const row=(a,b)=>'<div class="exc-row"><span class="muted">'+a+'</span><b>'+b+'</b></div>';
 const val=(v,caption='',bad=false,long=false)=>'<div class="exc-display"><div class="exc-value '+(bad?'warning ':'')+(long?'long':'')+'">'+v+'</div>'+(caption?'<p class="muted">'+caption+'</p>':'')+'</div>';
 const kicker=t=>'<div class="exc-kicker">'+t+'</div>';
 const svg=(content,box='0 0 400 150',label='Техническая схема')=>'<svg class="exc-visual" viewBox="'+box+'" role="img" aria-label="'+label+'">'+content+'</svg>';
 const line=(d,c=grey,w=1.5,extra='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" fill="none" '+extra+'/>';
 const txt=(x,y,s,c='#c8d1df',size=11)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+c+'" font-family="Exo" font-size="'+size+'">'+s+'</text>';
 function make(parent,label,fn,o={}){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.excKey=o.key||label;
  if(o.primary)b.classList.add('primary');if(typeof o.pressed==='boolean')b.setAttribute('aria-pressed',String(o.pressed));b.disabled=!!o.disabled;b.onclick=fn;parent.append(b);return b;
 }
 function select(i,scroll=true){
  window.deltaLinked?.selection(4);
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
  return '<div class="exc-chart">'+svg(grid+range+'<path d="'+d+'V116H0Z" fill="'+c+'" opacity=".10"/>'+line(d,c,2.7)+'<circle cx="397" cy="'+p.at(-1)[1]+'" r="3" fill="'+c+'" stroke="white"/>','0 0 400 126','Демонстрационный график').replace('<svg ','<svg preserveAspectRatio="none" ')+'<div class="exc-axis"><span>'+max+unit+'</span><span>'+fmt((min+max)/2)+'</span><span>'+min+'</span></div></div><div class="exc-foot"><span>−30 мин</span><span>Сейчас</span></div>'+(band?'<div class="exc-legend"><i></i>Допустимый диапазон</div>':'');
 }
 function cameraArt(){
  const cx=200,cy=102;
  const markers=[[200,26],[279,102],[200,178],[121,102]];
  const field='<path d="M200 102L144 24A96 96 0 0 1 256 24Z" fill="#386bff35" stroke="#719aff" stroke-width="1.5" transform="rotate('+(S.cam*90)+' 200 102)"/>';
  const grid=[30,57,88].map(r=>'<circle cx="200" cy="102" r="'+r+'" fill="none" stroke="#2b3b50" stroke-dasharray="3 5"/>').join('');
  return svg(grid+line('M88 102H312M200 4V200','#324156',.8)+field+'<g stroke="#7f93ad" stroke-width="2" fill="#1b2839"><rect x="177" y="71" width="46" height="70" rx="8"/><rect x="165" y="64" width="13" height="77" rx="5"/><rect x="222" y="64" width="13" height="77" rx="5"/><rect x="186" y="63" width="28" height="38" rx="3"/><path d="M198 65V38H211V65M188 38H221V28H188Z"/></g>'+markers.map(([x,y],j)=>'<circle cx="'+x+'" cy="'+y+'" r="7" fill="'+(j===S.cam?blue:'#151f2c')+'" stroke="'+(j===S.cam?'#c5d5ff':'#637892')+'" stroke-width="1.5"/>'+txt(x+(j===1?20:j===3?-20:0),y+(j===0?-12:j===2?18:4),pad(j+1),j===S.cam?'#a5bfff':'#8291a7',10)).join(''),'0 0 400 205','Схематический обзор четырёх камер; активна '+views[S.cam]);
 }
 function bucketArt(){
  const states=[{el:[210,54],end:[302,114],rot:0},{el:[198,24],end:[292,50],rot:-35},{el:[222,42],end:[326,87],rot:48}];
  const a=states[S.angle],p=a.el,e=a.end;
  // A single, articulated right-facing schematic; joints and cylinders change together.
  return svg(line('M29 142H371','#344355',1)+'<rect x="42" y="111" width="151" height="24" rx="12" fill="#192434" stroke="#7186a4" stroke-width="2"/>'+[62,91,120,149,174].map(x=>'<circle cx="'+x+'" cy="123" r="8" fill="#131d29" stroke="#536780" stroke-width="1.5"/>').join('')+line('M63 109V74H109V37H145L165 62V111Z M118 45H140L153 62H118Z','#7186a4',2.4)+line('M151 77L'+p.join(' ')+'L'+e.join(' '),'#153568',14)+line('M151 77L'+p.join(' ')+'L'+e.join(' '),blue,3)+line('M131 95L'+(p[0]-7)+' '+(p[1]+13),'#8eacd0',4)+line('M'+(p[0]+5)+' '+(p[1]+13)+'L'+(e[0]-17)+' '+(e[1]-9),'#8eacd0',3)+'<g transform="translate('+e.join(' ')+') rotate('+a.rot+')"><path d="M0 -8L24 -4 33 21 3 28 -12 12 0 -8Z" fill="#1b345f" stroke="#82a8ff" stroke-width="2.6"/><path d="M3 28l4 4 5 -5m5 -2 5 5 5 -8" fill="none" stroke="#82a8ff" stroke-width="2"/></g>'+[p,e,[151,77]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="#cadbff" stroke="#235aca"/>').join('')+txt(320,22,angles[S.angle]+'°','#a3bfff',16)+txt(111,157,'ХОДОВАЯ ЧАСТЬ','#8193a9',10)+txt(273,157,'РАБОЧЕЕ ОБОРУДОВАНИЕ','#8193a9',10),'0 -4 400 170','Схема стрелы, рукояти и ковша');
 }
 function change(key,k=0){
  let msg='';
  if(key==='drain'||key==='fill'){const d=key==='fill'?40:-40;if(S.litres+d>320||S.litres+d<0)return;S.litres+=d;S.delta=d;msg=(d>0?'Заправка':'Слив')+' 40 л';}
  if(key==='cam'){S.cam=k;msg='Камера · '+views[k];}
  if(key==='bucket'){S.angle=(S.angle+1)%3;if(!S.angle)S.cycles++;msg=['Цикл завершён','Ковш поднят','Разгрузка'][S.angle]+' · '+angles[S.angle]+'°';}
  if(key==='power'){S.power=k;msg=modes[k]+' · '+fmt(rates[k])+' л/ч';}
  if(msg)record(msg);render();
 }
 function render(){
  const focus=detail.contains(document.activeElement)?document.activeElement.dataset.excKey:null;
  detail.innerHTML='<div class="view"></div><div class="tools"><div class="between"><h2>'+defs[index][0]+'</h2><small class="muted">ДЕМО</small></div></div>';
  const view=detail.firstElementChild,tools=detail.lastElementChild;
  const add=html=>view.insertAdjacentHTML('beforeend',html),info=html=>tools.insertAdjacentHTML('beforeend',html);
  const group=(className='options')=>{const el=document.createElement('div');el.className=className;tools.append(el);return el};
  const action=(parent,label,key,k=0,o={})=>make(parent,label,()=>change(key,k),{key:key+'-'+k,...o});
  if(index===0){
   const prev=S.litres-S.delta;
   add(kicker('ТОПЛИВНЫЙ БАЛАНС')+val(S.litres+' л','Остаток в баке',S.delta<0)+trend([prev,prev,prev,prev,S.litres,S.litres],0,320,null,S.delta<0,' л'));
   info(row('Объём бака','320 л')+row('Заполнено',Math.round(S.litres/320*100)+' %')+row('Последняя операция',S.delta?(S.delta>0?'Заправка':'Слив')+' 40 л':'—'));
   const g=group();action(g,'Заправить 40 л','fill',0,{primary:true,disabled:S.litres>280});action(g,'Слив 40 л','drain',0,{disabled:S.litres<40});
  }else if(index===1){
   add(kicker('КРУГОВОЙ ОБЗОР · 360°')+val(views[S.cam],'Выбранная камера',false,true)+'<div class="exc-camera-art">'+cameraArt()+'</div>');
   info(row('Камера',pad(S.cam+1)+' / 04')+row('Видеоконтроль','4 камеры')+'<p class="exc-status muted">Условная схема зоны обзора.</p>');
   const g=group('exc-views');views.forEach((v,j)=>action(g,v,'cam',j,{pressed:j===S.cam}));
  }else if(index===2){
   add(kicker('ПОЛОЖЕНИЕ КОВША')+val(angles[S.angle]+'°','Угол наклона')+'<div class="exc-tech">'+bucketArt()+'</div>');
   info(row('Ковш',bucketModes[S.angle])+row('Циклов за смену',S.cycles));
   action(group(),['Поднять ковш','Разгрузить','Вернуть ковш'][S.angle],'bucket',0,{primary:true});
  }else{
   const rate=rates[S.power];
   add(kicker('РАСХОД ТОПЛИВА · ДВС')+val(fmt(rate)+' л/ч','Текущий расход')+trend([12,18,16,19,18,rate,rate],0,28,null,false,''));
   info(row('Режим',modes[S.power])+row('Остаток топлива',S.litres+' л')+row('За смену (демо)','89 л'));
   const g=group('options exc-mode');modes.forEach((v,j)=>action(g,v,'power',j,{pressed:j===S.power,primary:j===S.power}));
  }
  pinLayer.querySelectorAll('.pin').forEach((p,k)=>{if(k===0&&S.delta<0)p.querySelector('span').style.borderColor=warn;else p.querySelector('span').style.removeProperty('border-color');});
  if(focus)Array.from(detail.querySelectorAll('[data-exc-key]')).find(el=>el.dataset.excKey===focus)?.focus({preventScroll:true});
 }
 function placePins(){
  if(!active)return;const p=fleet.profile;pinLayer.style.left=p.offsetLeft+'px';pinLayer.style.width=p.offsetWidth+'px';pinLayer.style.height=p.offsetHeight+'px';
 }
 function enter(e){
  if(active||fleet.current!==4)return;e.preventDefault();e.stopImmediatePropagation();
  active=true;main.classList.add('active','exc-active');panel.hidden=false;
  panel.innerHTML='<div class="bar"><button id="back">← К выбору техники</button><button id="history"><i></i>Журнал событий</button></div><nav id="sensors" aria-label="Датчики экскаватора"></nav><div id="detail" aria-live="polite"></div>';
  detail=panel.querySelector('#detail');menu=panel.querySelector('#sensors');panel.querySelector('#back').onclick=()=>leave(true);panel.querySelector('#history').onclick=history;
  defs.forEach(([label,short],i)=>{const tab=make(menu,'',()=>select(i));tab.className='row';tab.setAttribute('aria-label',label);tab.innerHTML='<small>'+pad(i+1)+'</small>'+short;});
  pinLayer.replaceChildren();points.forEach(([x,y],i)=>{const pin=make(pinLayer,'',()=>select(i));pin.className='pin';pin.setAttribute('aria-label',defs[i][0]);pin.style.cssText='--x:'+x+'%;--y:'+y+'%';pin.innerHTML='<span>'+pad(i+1)+'</span>';});
  pinLayer.hidden=false;fleet.refresh();placePins();select(0,false);window.deltaLinked?.enter(4,pinLayer);
  if(!e.detail)panel.querySelector('#back').focus({preventScroll:true});
 }
 function leave(focus=false){
  if(!active)return;active=false;pinLayer.hidden=true;if(dialog.open)dialog.close();panel.replaceChildren(...original);panel.hidden=true;main.classList.remove('active','exc-active');fleet.refresh();if(focus)start.focus({preventScroll:true});
 }
 window.deltaLinked?.register(4,{name:'Гусеничный экскаватор',titles:defs.map(d=>d[0]),read:()=>[S.litres+' л',views[S.cam],angles[S.angle]+'°',fmt(rates[S.power])+' л/ч'],select:i=>select(i),log:()=>log});
 start.addEventListener('click',enter,{capture:true});
 window.addEventListener('delta-fleet-profile-layout',placePins);
 window.addEventListener('delta-fleet-selection',e=>{if(e.detail.selected!==4)leave(false);});
 window.deltaExcControl={ready:true,leave};
 fleet.refreshAvailability();
}
