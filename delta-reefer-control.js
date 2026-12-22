/* Refrigerator demonstration, based on the six original DELTA draft sensors.
 * All telemetry and actions are local simulations; no device connections or x-ray. */
const fleet=window.deltaFleetSelection;
const main=document.querySelector('main'),truck=document.querySelector('.truck');
const panel=document.getElementById('control'),start=document.getElementById('start');
const dialog=document.querySelector('dialog'),eventsBox=document.getElementById('events');
if(fleet&&main&&truck&&panel&&start&&dialog&&eventsBox){
 const defs=[['Уровень топлива','Топливо'],['Температура','Температура'],['Влажность','Влажность'],['Освещение','Свет'],['Двери фургона','Двери'],['Маяк груза','Маяк']];
 const points=[[53,80],[80,11],[48,33],[31,20],[5,46],[70,48]];
 const S={litres:64,delta:0,hot:false,wet:false,light:false,door:false,away:false,when:'10:18'};
 const log=[],original=[...panel.childNodes];let active=false,index=0,detail=null,menu=null;
 const fmt=n=>n.toLocaleString('ru-RU'),pad=n=>String(n).padStart(2,'0'),now=()=>new Date().toLocaleTimeString('ru-RU');
 const blue='#386bff',grey='#465465',warn='#ff997e';
 function record(msg){log.unshift(now()+' · Рефрижератор · '+msg);if(log.length>50)log.pop();}
 const css=document.createElement('style');css.textContent=`

 .reef-pins{position:absolute;bottom:0;pointer-events:none;z-index:5}
 .reef-pins .pin{pointer-events:auto}
 .reefer-active #control{height:calc(100dvh - var(--top));min-height:0}
 .reefer-active #sensors{min-width:0;overflow-x:auto;scrollbar-width:none;gap:clamp(9px,1.3vw,26px)}
 .reefer-active #sensors button{flex:0 0 auto;white-space:nowrap}
 .reefer-active #sensors::-webkit-scrollbar{display:none}
 .reefer-active #detail{min-height:0;align-content:center;align-items:center;gap:clamp(12px,3.8vw,64px)}
 .reefer-active #detail .tools{gap:clamp(8px,2.1dvh,26px)}
 .reefer-active #detail .view{min-width:0;display:grid;align-content:center;gap:clamp(7px,1.3dvh,17px)}
 .reefer-active #detail .options{flex-wrap:wrap}
 .reefer-active #detail .reef-value{font-size:clamp(27px,min(5vw,7.8dvh),90px);line-height:1.04;font-weight:500;letter-spacing:-.05em;font-variant-numeric:tabular-nums}
 .reefer-active #detail .reef-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #22262c}
 .reefer-active #detail .reef-row b{font-weight:500;text-align:right}
 .reefer-active #detail .reef-kicker{font-size:clamp(10px,1.3dvh,14px);line-height:1.3;letter-spacing:.085em;text-transform:uppercase;color:#8f9ba9;display:flex;gap:12px;align-items:center}
 .reefer-active #detail .reef-kicker::before{content:"";width:6px;height:6px;border-radius:50%;background:#386bff;flex:0 0 auto}
 .reefer-active #detail .reef-display{display:grid;gap:7px;min-width:0}
 .reefer-active #detail .reef-visual{display:block;width:100%;max-height:28dvh;height:auto}
 .reefer-active #detail .reef-tech{border-top:1px solid #242a33;border-bottom:1px solid #242a33;padding:clamp(5px,1.1dvh,14px) 0}
 .reefer-active #detail .reef-tech .reef-visual{max-height:22dvh}
 .reefer-active #detail .reef-status{font-size:clamp(13px,1.6dvh,17px);line-height:1.3;max-width:42em}
 .reefer-active #detail .warning{color:#ff997e}
 .reefer-active #detail .reef-foot{display:flex;justify-content:space-between;gap:8px;color:#8995a5;font-size:clamp(10px,1.3dvh,15px)}
 

 @media(orientation:landscape){
 .reefer-active #control{grid-template-columns:minmax(95px,1fr) minmax(0,3fr) minmax(95px,1fr)}
 .reefer-active #sensors{justify-content:safe center}
 }
 @media(orientation:portrait){
 .reef-pins .pin{width:30px;height:30px}
 .reefer-active #control{grid-template-columns:1fr 1fr}
 .reefer-active #sensors{grid-area:2/1/3/-1;justify-content:flex-start;gap:12px}
 .reefer-active #detail{gap:8px}
 .reefer-active #detail .tools{gap:7px}
 .reefer-active #detail .view{gap:5px}
 .reefer-active #detail .reef-visual{max-height:17dvh;height:clamp(72px,15dvh,145px)}
 .reefer-active #detail .reef-tech .reef-visual{max-height:15dvh;height:clamp(64px,13dvh,126px)}
 .reefer-active #detail .reef-row{padding:3px 0}
 .reefer-active #detail .reef-value{font-size:clamp(26px,6dvh,54px)}

 }
 @media(max-width:370px) and (orientation:portrait){
 .reef-pins .pin{width:24px;height:24px}
 .reef-pins .pin span{width:18px;height:18px;font-size:9px}


 .reefer-active #detail{font-size:12px;gap:6px}
 .reefer-active #detail .reef-status{font-size:11px}
 .reefer-active #detail .tools{gap:5px}
 .reefer-active #detail button{min-height:30px;padding:5px 8px;font-size:12px}
 .reefer-active #detail .reef-kicker{font-size:9px}
 .reefer-active #detail .reef-tech{padding:3px 0}
 }
 
 .reefer-active #detail .reef-value.long{font-size:clamp(23px,min(3.9vw,6.1dvh),68px)}
 .reefer-active #detail .reef-chart{display:grid;grid-template-columns:1fr auto;column-gap:7px;align-items:stretch}
 .reefer-active #detail .reef-axis{font-size:clamp(9px,1.3dvh,13px);color:#8291a7;display:flex;flex-direction:column;justify-content:space-between;font-variant-numeric:tabular-nums}
 .reefer-active #detail .reef-legend{display:flex;gap:12px;align-items:center;font-size:clamp(10px,1.3dvh,13px);color:#9ba8ba}
 .reefer-active #detail .reef-legend i{width:12px;height:7px;background:#346abf55;border:1px solid #6f9ee0;display:inline-block}
 @media(orientation:portrait){
 .reefer-active #detail .reef-chart .reef-visual{height:clamp(48px,12dvh,110px);max-height:12dvh}
 .reefer-active #detail .reef-display{gap:4px}
 }
 @media(max-width:370px) and (orientation:portrait){
 .reefer-active #detail .reef-chart .reef-visual{height:46px;max-height:46px}
 .reefer-active #detail .reef-visual{height:64px;max-height:64px}
 .reefer-active #detail .reef-value.long{font-size:26px}
 .reefer-active #detail .reef-row{gap:6px;padding:2px 0}
 .reefer-active #detail .reef-legend{font-size:9px}
 .reefer-active #detail .reef-display{gap:3px}
 }
 `;document.head.append(css);
 const pinLayer=document.createElement('div');pinLayer.className='reef-pins';pinLayer.hidden=true;truck.append(pinLayer);
 const row=(a,b)=>'<div class="reef-row"><span class="muted">'+a+'</span><b>'+b+'</b></div>';
 const val=(v,caption='',bad=false,long=false)=>'<div class="reef-display"><div class="reef-value '+(bad?'warning ':'')+(long?'long':'')+'">'+v+'</div>'+(caption?'<p class="muted">'+caption+'</p>':'')+'</div>';
 const kicker=t=>'<div class="reef-kicker">'+t+'</div>';
 const svg=(content,box='0 0 400 150',label='Техническая схема')=>'<svg class="reef-visual" viewBox="'+box+'" role="img" aria-label="'+label+'">'+content+'</svg>';
 const line=(d,c=grey,w=1.5,extra='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" fill="none" '+extra+'/>';
 const txt=(x,y,s,c='#c8d1df',size=11)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+c+'" font-family="Exo" font-size="'+size+'">'+s+'</text>';
 function make(parent,label,fn,o={}){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.reefKey=o.key||label;
  if(o.primary)b.classList.add('primary');if(typeof o.pressed==='boolean')b.setAttribute('aria-pressed',String(o.pressed));b.disabled=!!o.disabled;b.onclick=fn;parent.append(b);return b;
 }
 function select(i,scroll=true){
  window.deltaLinked?.selection(3);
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
  return '<div class="reef-chart">'+svg(grid+range+'<path d="'+d+'V116H0Z" fill="'+c+'" opacity=".10"/>'+line(d,c,2.7)+'<circle cx="397" cy="'+p.at(-1)[1]+'" r="3" fill="'+c+'" stroke="white"/>','0 0 400 126','Демонстрационный график').replace('<svg ','<svg preserveAspectRatio="none" ')+'<div class="reef-axis"><span>'+max+unit+'</span><span>'+fmt((min+max)/2)+'</span><span>'+min+'</span></div></div><div class="reef-foot"><span>−30 мин</span><span>Сейчас</span></div>'+(band?'<div class="reef-legend"><i></i>Допустимый диапазон</div>':'');
 }
 function lightArt(){
  const c=S.light?'#9bbcff':'#657990';
  return svg('<defs><linearGradient id="reef-light" x2="0" y2="1"><stop stop-color="#90b3ff" stop-opacity=".55"/><stop offset="1" stop-color="#90b3ff" stop-opacity=".03"/></linearGradient></defs>'+line('M30 127V12H370V127ZM30 12L96 39H304L370 12M96 39V101H304V39M30 127L96 101M304 101L370 127M96 69H304','#526680',2)+[124,184,244].map(x=>(S.light?'<path d="M'+x+' 27h32l36 99h-104Z" fill="url(#reef-light)"/>':'')+line('M'+x+' 27h32',c,4)).join('')+txt(200,145,'ГРУЗОВОЙ ОТСЕК',c,10),'0 0 400 150','Схема освещения фургона');
 }
 function doorArt(){
  const c=S.door?warn:blue;
  return svg(line('M90 128V12H310V128ZM79 132H321M104 136V145M296 136V145','#62748c',2.5)+[0,1].map(j=>{
   const x=j?309:91,dx=(j?-1:1)*(S.door?-71:108);
   return '<path d="M'+x+' 16h'+dx+'v106h'+(-dx)+'Z" fill="#192638" stroke="'+c+'" stroke-width="2.5"/>'+line('M'+(x+dx*.74)+' 27v83',c,1.8)+'<circle cx="'+(x+dx*.89)+'" cy="69" r="3" fill="'+c+'"/>';
  }).join('')+line('M194 8H206',S.door?warn:'#83a3ff',4)+txt(200,146,S.door?'ДАТЧИК РАЗОМКНУТ':'ДАТЧИК ЗАМКНУТ',c,10),'0 0 400 153','Вид задних дверей фургона');
 }
 function mapArt(){
  const c=S.away?warn:blue,x=S.away?350:214,y=S.away?42:91;
  return svg('<rect x="1" y="1" width="398" height="148" rx="4" fill="#111923" stroke="#29394e"/>'+line('M0 43L105 19 170 62 244 24 400 56M0 103L65 67 132 108 183 71 313 139 400 112M40 0L91 150M151 0L215 150M278 0L340 150','#334255',2)+line('M0 75H400M0 20H400M0 125H400','#283444',.7)+'<path d="M73 33H259V124H73Z" fill="#386bff16" stroke="#6584b6" stroke-dasharray="5 5"/>'+txt(164,27,'ГЕОЗОНА','#8ca3c8',10)+line('M102 113L148 65L214 91L282 69L350 42','#567dbb',2,'stroke-dasharray="5 5"')+'<circle cx="'+x+'" cy="'+y+'" r="15" fill="'+c+'" opacity=".18"/><circle cx="'+x+'" cy="'+y+'" r="6" fill="'+c+'" stroke="#e1edff" stroke-width="1.5"/>'+txt(325,142,'АЛМАТЫ','#91a3ba',10),'0 0 400 150','Условная карта геозоны и груза');
 }
 function change(key){
  let msg='';
  if(key==='drain'||key==='fill'){const d=key==='fill'?10:-10;if(S.litres+d>90||S.litres+d<0)return;S.litres+=d;S.delta=d;msg=(d>0?'Заправка':'Слив')+' 10 л';}
  if(key==='temp'){S.hot=!S.hot;msg=S.hot?'Температура выше нормы · +8,2 °C':'Температура восстановлена · +3,4 °C';}
  if(key==='humidity'){S.wet=!S.wet;msg=S.wet?'Влажность выше нормы · 92 %':'Влажность восстановлена · 74 %';}
  if(key==='light'){S.light=!S.light;msg=S.light?'Освещение включено':'Освещение выключено';}
  if(key==='door'){S.door=!S.door;S.light=S.door;S.when=now();msg=S.door?'Двери открыты · освещение включено':'Двери закрыты · освещение выключено';}
  if(key==='away'){S.away=!S.away;msg=S.away?'Груз покинул геозону':'Груз вернулся в геозону';}
  if(msg)record(msg);render();
 }
 function render(){
  const focus=detail.contains(document.activeElement)?document.activeElement.dataset.reefKey:null;
  detail.innerHTML='<div class="view"></div><div class="tools"><div class="between"><h2>'+defs[index][0]+'</h2><small class="muted">ДЕМО</small></div></div>';
  const view=detail.firstElementChild,tools=detail.lastElementChild;
  const add=html=>view.insertAdjacentHTML('beforeend',html),info=html=>tools.insertAdjacentHTML('beforeend',html);
  const group=()=>{const el=document.createElement('div');el.className='options';tools.append(el);return el};
  const action=(parent,label,key,o={})=>make(parent,label,()=>change(key),{key,...o});
  if(index===0){
   const prev=S.litres-S.delta;
   add(kicker('ТОПЛИВНЫЙ БАЛАНС')+val(S.litres+' л','Остаток в баке',S.delta<0)+trend([prev,prev,prev,prev,S.litres,S.litres],0,90,null,S.delta<0,' л'));
   info(row('Объём бака','90 л')+row('Заполнено',Math.round(S.litres/90*100)+' %')+row('Последняя операция',S.delta?(S.delta>0?'Заправка':'Слив')+' 10 л':'—'));
   const g=group();action(g,'Заправить 10 л','fill',{primary:true,disabled:S.litres>80});action(g,'Слив 10 л','drain',{disabled:S.litres<10});
  }else if(index===1||index===2){
   const temp=index===1,bad=temp?S.hot:S.wet;
   const values=temp?[3,3.2,3.1,3.5,3.4,bad?6:3.3,bad?8.2:3.4]:[71,72,74,73,74,bad?84:72,bad?92:74];
   add(kicker(temp?'ТЕМПЕРАТУРНЫЙ РЕЖИМ':'ВЛАЖНОСТЬ ВОЗДУХА')+val(temp?(bad?'+8,2 °C':'+3,4 °C'):(bad?'92 %':'74 %'),'Грузовой отсек',bad)+trend(values,temp?0:50,temp?10:100,temp?[2,6]:[65,80],bad,temp?'°':'%'));
   info(row('Заданный диапазон',temp?'+2…+6 °C':'65–80 %')+row('Состояние',bad?'<span class="warning">Превышение</span>':'В норме'));
   action(group(),bad?'Восстановить режим':temp?'Повысить температуру':'Повысить влажность',temp?'temp':'humidity',{primary:true});
  }else if(index===3){
   add(kicker('СВЕТ ВНУТРИ ФУРГОНА')+val(S.light?'320 лк':'2 лк','Уровень освещения')+'<div class="reef-tech">'+lightArt()+'</div>');
   info(row('Освещение',S.light?'Включено':'Выключено')+row('Двери',S.door?'Открыты':'Закрыты'));
   action(group(),S.light?'Выключить свет':'Включить свет','light',{primary:true,pressed:S.light});
  }else if(index===4){
   add(kicker('КОНТРОЛЬ ДОСТУПА')+val(S.door?'Открыты':'Закрыты','Задние двери',S.door)+'<div class="reef-tech">'+doorArt()+'</div>');
   info(row('Последнее '+(S.door?'открытие':'закрытие'),S.when)+row('Датчик дверей',S.door?'<span class="warning">Разомкнут</span>':'Замкнут')+row('Освещение',S.light?'Включено':'Выключено'));
   const g=group();action(g,S.door?'Закрыть двери':'Открыть двери','door',{primary:true});make(g,'К освещению →',()=>select(3));
  }else{
   add(kicker('ГЕОЗОНА · МАЯК ГРУЗА')+val(S.away?'За пределами зоны':'В геозоне','Положение груза',S.away,true)+mapArt());
   info(row('Груз','Алматы')+row('Координаты',S.away?'43,2641° · 77,0421°':'43,2520° · 76,9430°'));
   action(group(),S.away?'Вернуться в зону':'Выехать из зоны','away',{primary:true});
  }
  const alerts=[S.delta<0,S.hot,S.wet,false,S.door,S.away];
  pinLayer.querySelectorAll('.pin').forEach((p,k)=>{if(alerts[k])p.querySelector('span').style.borderColor=warn;else p.querySelector('span').style.removeProperty('border-color');});
  if(focus)Array.from(detail.querySelectorAll('[data-reef-key]')).find(el=>el.dataset.reefKey===focus)?.focus({preventScroll:true});
 }
 function placePins(){
  if(!active)return;const p=fleet.profile;pinLayer.style.left=p.offsetLeft+'px';pinLayer.style.width=p.offsetWidth+'px';pinLayer.style.height=p.offsetHeight+'px';
 }
 function enter(e){
  if(active||fleet.current!==3)return;e.preventDefault();e.stopImmediatePropagation();
  active=true;main.classList.add('active','reefer-active');panel.hidden=false;
  panel.innerHTML='<div class="bar"><button id="back">← К выбору техники</button><button id="history"><i></i>Журнал событий</button></div><nav id="sensors" aria-label="Датчики рефрижератора"></nav><div id="detail" aria-live="polite"></div>';
  detail=panel.querySelector('#detail');menu=panel.querySelector('#sensors');panel.querySelector('#back').onclick=()=>leave(true);panel.querySelector('#history').onclick=history;
  defs.forEach(([label,short],i)=>{const tab=make(menu,'',()=>select(i));tab.className='row';tab.setAttribute('aria-label',label);tab.innerHTML='<small>'+pad(i+1)+'</small>'+short;});
  pinLayer.replaceChildren();points.forEach(([x,y],i)=>{const pin=make(pinLayer,'',()=>select(i));pin.className='pin';pin.setAttribute('aria-label',defs[i][0]);pin.style.cssText='--x:'+x+'%;--y:'+y+'%';pin.innerHTML='<span>'+pad(i+1)+'</span>';});
  pinLayer.hidden=false;fleet.refresh();placePins();select(0,false);window.deltaLinked?.enter(3,pinLayer);
  if(!e.detail)panel.querySelector('#back').focus({preventScroll:true});
 }
 function leave(focus=false){
  if(!active)return;active=false;pinLayer.hidden=true;if(dialog.open)dialog.close();panel.replaceChildren(...original);panel.hidden=true;main.classList.remove('active','reefer-active');fleet.refresh();if(focus)start.focus({preventScroll:true});
 }
 window.deltaLinked?.register(3,{name:'Рефрижератор',titles:defs.map(d=>d[0]),read:()=>[[S.litres+' л',S.delta<0],[S.hot?'+8,2 °C':'+3,4 °C',S.hot],[S.wet?'92 %':'74 %',S.wet],S.light?'320 лк':'2 лк',[S.door?'Открыты':'Закрыты',S.door],[S.away?'Вне зоны':'В геозоне',S.away]],select:i=>select(i),log:()=>log});
 start.addEventListener('click',enter,{capture:true});
 window.addEventListener('delta-fleet-profile-layout',placePins);
 window.addEventListener('delta-fleet-selection',e=>{if(e.detail.selected!==3)leave(false);});
 window.deltaReeferControl={ready:true,leave};
 fleet.refreshAvailability();
}
