/* Rail wagon: four local demo scenarios from the preserved DELTA draft.
 * All telemetry and actions are local simulations; no device connections or x-ray. */
const fleet=window.deltaFleetSelection;
const main=document.querySelector('main'),truck=document.querySelector('.truck');
const panel=document.getElementById('control'),start=document.getElementById('start');
const dialog=document.querySelector('dialog'),eventsBox=document.getElementById('events');
if(fleet&&main&&truck&&panel&&start&&dialog&&eventsBox){
 const defs=[['GPS-трекер','GPS'],['Температура букс','Буксы'],['Тормозная система','Тормоза'],['Загрузка вагона','Вес']];
 const points=[[84,26],[80,87],[56,72],[46,38]];
 const S={station:0,hot:false,brake:false,weight:54.2};
 const stops=['Алматы-1','Жетыген','Конаев'],coords=['43,34° · 76,95°','43,68° · 77,12°','43,86° · 77,06°'],temps=[38,39,37,41,38,42,39,40];
 const log=[],original=[...panel.childNodes];let active=false,index=0,detail=null,menu=null;
 const fmt=n=>n.toLocaleString('ru-RU'),pad=n=>String(n).padStart(2,'0'),now=()=>new Date().toLocaleTimeString('ru-RU');
 const blue='#386bff',grey='#465465',warn='#ff997e';
 function record(msg){log.unshift(now()+' · Вагон · '+msg);if(log.length>50)log.pop();}
 const css=document.createElement('style');css.textContent=`

 .wagon-pins{position:absolute;bottom:0;pointer-events:none;z-index:5}
 .wagon-pins .pin{pointer-events:auto}
 .wagon-active #control{height:calc(100dvh - var(--top));min-height:0}
 .wagon-active #sensors{min-width:0;overflow-x:auto;scrollbar-width:none;gap:clamp(9px,1.3vw,26px)}
 .wagon-active #sensors button{flex:0 0 auto;white-space:nowrap}
 .wagon-active #sensors::-webkit-scrollbar{display:none}
 .wagon-active #detail{min-height:0;align-content:center;align-items:center;gap:clamp(12px,3.8vw,64px)}
 .wagon-active #detail .tools{gap:clamp(8px,2.1dvh,26px)}
 .wagon-active #detail .view{min-width:0;display:grid;align-content:center;gap:clamp(7px,1.3dvh,17px)}
 .wagon-active #detail .options{flex-wrap:wrap}
 .wagon-active #detail .wagon-value{font-size:clamp(27px,min(5vw,7.8dvh),90px);line-height:1.04;font-weight:500;letter-spacing:-.05em;font-variant-numeric:tabular-nums}
 .wagon-active #detail .wagon-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #22262c}
 .wagon-active #detail .wagon-row b{font-weight:500;text-align:right}
 .wagon-active #detail .wagon-kicker{font-size:clamp(10px,1.3dvh,14px);line-height:1.3;letter-spacing:.085em;text-transform:uppercase;color:#8f9ba9;display:flex;gap:12px;align-items:center}
 .wagon-active #detail .wagon-kicker::before{content:"";width:6px;height:6px;border-radius:50%;background:#386bff;flex:0 0 auto}
 .wagon-active #detail .wagon-display{display:grid;gap:7px;min-width:0}
 .wagon-active #detail .wagon-visual{display:block;width:100%;max-height:28dvh;height:auto}
 .wagon-active #detail .wagon-tech{border-top:1px solid #242a33;border-bottom:1px solid #242a33;padding:clamp(5px,1.1dvh,14px) 0}
 .wagon-active #detail .wagon-tech .wagon-visual{max-height:22dvh}
 .wagon-active #detail .wagon-status{font-size:clamp(13px,1.6dvh,17px);line-height:1.3;max-width:42em}
 .wagon-active #detail .warning{color:#ff997e}
 .wagon-active #detail .wagon-foot{display:flex;justify-content:space-between;gap:8px;color:#8995a5;font-size:clamp(10px,1.3dvh,15px)}
 

 @media(orientation:landscape){
 .wagon-active #control{grid-template-columns:minmax(95px,1fr) minmax(0,3fr) minmax(95px,1fr)}
 .wagon-active #sensors{justify-content:safe center}
 }
 @media(orientation:portrait){
 .wagon-pins .pin{width:30px;height:30px}
 .wagon-active #control{grid-template-columns:1fr 1fr}
 .wagon-active #sensors{grid-area:2/1/3/-1;justify-content:flex-start;gap:12px}
 .wagon-active #detail{gap:8px}
 .wagon-active #detail .tools{gap:7px}
 .wagon-active #detail .view{gap:5px}
 .wagon-active #detail .wagon-visual{max-height:17dvh;height:clamp(72px,15dvh,145px)}
 .wagon-active #detail .wagon-tech .wagon-visual{max-height:15dvh;height:clamp(64px,13dvh,126px)}
 .wagon-active #detail .wagon-row{padding:3px 0}
 .wagon-active #detail .wagon-value{font-size:clamp(26px,6dvh,54px)}

 }
 @media(max-width:370px) and (orientation:portrait){
 .wagon-pins .pin{width:24px;height:24px}
 .wagon-pins .pin span{width:18px;height:18px;font-size:9px}


 .wagon-active #detail{font-size:12px;gap:6px}
 .wagon-active #detail .wagon-status{font-size:11px}
 .wagon-active #detail .tools{gap:5px}
 .wagon-active #detail button{min-height:30px;padding:5px 8px;font-size:12px}
 .wagon-active #detail .wagon-kicker{font-size:9px}
 .wagon-active #detail .wagon-tech{padding:3px 0}
 }
 
 .wagon-active #detail .wagon-value.long{font-size:clamp(23px,min(3.9vw,6.1dvh),68px)}
 .wagon-active #detail .wagon-chart{display:grid;grid-template-columns:1fr auto;column-gap:7px;align-items:stretch}
 .wagon-active #detail .wagon-axis{font-size:clamp(9px,1.3dvh,13px);color:#8291a7;display:flex;flex-direction:column;justify-content:space-between;font-variant-numeric:tabular-nums}
 .wagon-active #detail .wagon-legend{display:flex;gap:12px;align-items:center;font-size:clamp(10px,1.3dvh,13px);color:#9ba8ba}
 .wagon-active #detail .wagon-legend i{width:12px;height:7px;background:#346abf55;border:1px solid #6f9ee0;display:inline-block}
 @media(orientation:portrait){
 .wagon-active #detail .wagon-chart .wagon-visual{height:clamp(48px,12dvh,110px);max-height:12dvh}
 .wagon-active #detail .wagon-display{gap:4px}
 }
 @media(max-width:370px) and (orientation:portrait){
 .wagon-active #detail .wagon-chart .wagon-visual{height:46px;max-height:46px}
 .wagon-active #detail .wagon-visual{height:64px;max-height:64px}
 .wagon-active #detail .wagon-value.long{font-size:26px}
 .wagon-active #detail .wagon-row{gap:6px;padding:2px 0}
 .wagon-active #detail .wagon-legend{font-size:9px}
 .wagon-active #detail .wagon-display{gap:3px}

 }
 .wagon-active #detail .wagon-visual{max-height:29dvh}
 .wagon-active #detail .wagon-route{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;font-size:clamp(10px,1.3dvh,15px);color:#8292a8;text-align:center}
 .wagon-active #detail .wagon-route .current{color:#8cafff}
 .wagon-active #detail .wagon-route span{display:grid;gap:4px;justify-items:center}
 .wagon-active #detail .wagon-route i{width:7px;height:7px;border:1px solid #728bb0;border-radius:50%}
 .wagon-active #detail .wagon-route .current i{background:#386bff;border-color:#becfff}
 @media(orientation:portrait){
 .wagon-active #detail .wagon-visual{max-height:17dvh}
 }
 @media(max-width:370px) and (orientation:portrait){
 .wagon-active #detail .wagon-visual{max-height:64px;height:64px}
 .wagon-active #detail .wagon-route{font-size:10px;gap:4px}
 }
 `;document.head.append(css);
 const pinLayer=document.createElement('div');pinLayer.className='wagon-pins';pinLayer.hidden=true;truck.append(pinLayer);
 const row=(a,b)=>'<div class="wagon-row"><span class="muted">'+a+'</span><b>'+b+'</b></div>';
 const val=(v,caption='',bad=false,long=false)=>'<div class="wagon-display"><div class="wagon-value '+(bad?'warning ':'')+(long?'long':'')+'">'+v+'</div>'+(caption?'<p class="muted">'+caption+'</p>':'')+'</div>';
 const kicker=t=>'<div class="wagon-kicker">'+t+'</div>';
 const svg=(content,box='0 0 400 150',label='Техническая схема')=>'<svg class="wagon-visual" viewBox="'+box+'" role="img" aria-label="'+label+'">'+content+'</svg>';
 const line=(d,c=grey,w=1.5,extra='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" fill="none" '+extra+'/>';
 const txt=(x,y,s,c='#c8d1df',size=11)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+c+'" font-family="Exo" font-size="'+size+'">'+s+'</text>';
 function make(parent,label,fn,o={}){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.wagonKey=o.key||label;
  if(o.primary)b.classList.add('primary');if(typeof o.pressed==='boolean')b.setAttribute('aria-pressed',String(o.pressed));b.disabled=!!o.disabled;b.onclick=fn;parent.append(b);return b;
 }
 function select(i,scroll=true){
  window.deltaLinked?.selection(7);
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
  return '<div class="wagon-chart">'+svg(grid+range+'<path d="'+d+'V116H0Z" fill="'+c+'" opacity=".10"/>'+line(d,c,2.7)+'<circle cx="397" cy="'+p.at(-1)[1]+'" r="3" fill="'+c+'" stroke="white"/>','0 0 400 126','Демонстрационный график').replace('<svg ','<svg preserveAspectRatio="none" ')+'<div class="wagon-axis"><span>'+max+unit+'</span><span>'+fmt((min+max)/2)+'</span><span>'+min+'</span></div></div><div class="wagon-foot"><span>−30 мин</span><span>Сейчас</span></div>'+(band?'<div class="wagon-legend"><i></i>Допустимый диапазон</div>':'');
 }
 function mapArt(){
  const pts=[[59,111],[201,64],[340,35]],active=pts[S.station];
  return svg('<rect x="1" y="1" width="398" height="148" rx="4" fill="#121c28" stroke="#304157"/><path d="M325 0Q306 26 329 43L354 48 382 33 400 38V0Z" fill="#234365" stroke="#3b5d85"/>'+line('M0 22L83 38 116 6M0 70L56 52 117 74 164 30 242 46 307 10M0 145L107 118 142 140 234 109 400 110M41 0L82 150M151 0L215 150M285 0L311 150','#33465d',1.5)+line('M59 111L116 98L162 80L201 64L268 49L340 35','#678cbd',2.4,'stroke-dasharray="6 4"')+line(S.station===0?'M59 111H59':S.station===1?'M59 111L116 98L162 80L201 64':'M59 111L116 98L162 80L201 64L268 49L340 35',blue,3.2)+pts.map(([x,y],j)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(j===S.station?6:4)+'" fill="'+(j===S.station?blue:'#1a2636')+'" stroke="#b3c9f0" stroke-width="1.5"/>'+txt(x,y+(j===2?18:-12),stops[j],j===S.station?'#b4ceff':'#8c9fb9',11)).join('')+'<circle cx="'+active[0]+'" cy="'+active[1]+'" r="14" fill="#386bff" opacity=".18"/>'+txt(350,140,'СХЕМА МАРШРУТА','#7c8da4',9),'0 0 400 150','Условная карта железнодорожных станций');
 }
 function axleArt(){
  const xs=[60,143,257,340];
  const body=line('M32 43H368V107H32ZM47 75H353M41 47V101M359 47V101','#526680',1.5)+line('M60 75H340','#6482af',2);
  return svg(body+xs.map((x,j)=>line('M'+x+' 34V116','#6c80a0',2)+[0,1].map(k=>{
   const n=j*2+k,y=k?116:34,v=n===5&&S.hot?96:temps[n],c=n===5&&S.hot?warn:n===5?'#7b9fff':'#627b9f';
   return '<rect x="'+(x-23)+'" y="'+(y-14)+'" width="46" height="28" rx="4" fill="'+(n===5&&S.hot?'#40292a':'#152235')+'" stroke="'+c+'" stroke-width="1.7"/>'+txt(x,y+5,v+'°',n===5&&S.hot?warn:'#e2ebfb',13)+txt(x,y+(k?27:-20),pad(n+1),'#879bb7',9);
  }).join('')).join('')+txt(200,80,'4 ОСИ · 8 ДАТЧИКОВ','#a6b8cf',10),'0 0 400 150','Температура восьми букс на четырёх осях');
 }
 function loadArt(){
  const v=S.weight,max=85,ratio=v/max,c=v>68?warn:blue;
  const level=106-66*Math.min(ratio,1),limit=106-66*68/max;
  return svg('<defs><clipPath id="wagon-hopper"><path d="M39 22H361L329 107H71Z"/></clipPath></defs><path d="M39 22H361L329 107H71Z" fill="#172333" stroke="#7087ac" stroke-width="2"/><rect x="39" y="'+level+'" width="322" height="85" fill="'+c+'" opacity=".60" clip-path="url(#wagon-hopper)"/>'+line('M45 '+limit+'H355','#d3e2f9',1.5,'stroke-dasharray="5 4"')+line('M95 108H305M90 107V118M310 107V118M67 124H333','#647d9f',2)+[96,125,275,304].map(x=>'<circle cx="'+x+'" cy="123" r="10" fill="#121e2e" stroke="#7b90b1" stroke-width="2"/>').join('')+txt(200,76,Math.round(v/68*100)+' %','#f0f3ff',19)+txt(200,15,'ПРЕДЕЛ · 68 Т','#91a3bd',10)+txt(200,149,'МАССА ГРУЗА','#91a3bd',10),'0 0 400 153','Загрузка вагона и предел грузоподъёмности');
 }
 function change(key){
  let msg='';
  if(key==='station'){S.station=(S.station+1)%3;msg='Прибытие · '+stops[S.station];}
  if(key==='axle'){S.hot=!S.hot;msg=S.hot?'Обнаружен перегрев буксы № 6 · 96 °C':'Температура букс в норме';}
  if(key==='brake'){S.brake=!S.brake;msg=S.brake?'Падение давления в магистрали · 3,1 бар':'Давление восстановлено · 5 бар';}
  if(key==='load'||key==='unload'){const add=key==='load';if(add&&S.weight>68||!add&&S.weight<15)return;S.weight=Math.round((S.weight+(add?15:-15))*10)/10;msg=(add?'Загружено 15 т':'Выгружено 15 т')+(S.weight>68?' · перегруз':'');}
  if(msg)record(msg);render();
 }
 function render(){
  const focus=detail.contains(document.activeElement)?document.activeElement.dataset.wagonKey:null;
  detail.innerHTML='<div class="view"></div><div class="tools"><div class="between"><h2>'+defs[index][0]+'</h2><small class="muted">ДЕМО</small></div></div>';
  const view=detail.firstElementChild,tools=detail.lastElementChild;
  const add=html=>view.insertAdjacentHTML('beforeend',html),info=html=>tools.insertAdjacentHTML('beforeend',html);
  const group=()=>{const el=document.createElement('div');el.className='options';tools.append(el);return el};
  const action=(parent,label,key,o={})=>make(parent,label,()=>change(key),{key,...o});
  if(index===0){
   add(kicker('GPS · ЖЕЛЕЗНОДОРОЖНЫЙ МАРШРУТ')+val(stops[S.station],'Местоположение',false,true)+mapArt()+'<div class="wagon-route">'+stops.map((v,j)=>'<span class="'+(j===S.station?'current':'')+'"><i></i>'+pad(j+1)+' · '+v+'</span>').join('')+'</div>');
   info(row('Остановка',(S.station+1)+' из 3')+row('Координаты',coords[S.station]));
   action(group(),S.station===2?'К началу маршрута':'Следующая станция','station',{primary:true});
  }else if(index===1){
   add(kicker('ТЕМПЕРАТУРА · 8 БУКС')+val((S.hot?'96':'42')+' °C','Максимальная температура',S.hot)+'<div class="wagon-tech">'+axleArt()+'</div>');
   info(row('Контроль букс','8 датчиков')+row('Букса № 6',S.hot?'<span class="warning">Перегрев</span>':'В норме'));
   action(group(),S.hot?'Охладить буксу':'Показать перегрев','axle',{primary:true});
  }else if(index===2){
   add(kicker('ТОРМОЗНАЯ МАГИСТРАЛЬ')+val(S.brake?'3,1 бар':'5 бар','Давление',S.brake)+trend([5,5,5,5,...(S.brake?[4.2,3.8,3.1]:[5,5,5])],0,6,null,S.brake,''));
   info(row('Состояние',S.brake?'<span class="warning">Требуется проверка</span>':'Исправна')+row('Нормальное давление','5 бар'));
   action(group(),S.brake?'Восстановить давление':'Показать неисправность','brake',{primary:true});
  }else{
   add(kicker('КОНТРОЛЬ МАССЫ')+val(fmt(S.weight)+' т','Вес груза',S.weight>68)+'<div class="wagon-tech">'+loadArt()+'</div>');
   info(row('Грузоподъёмность','68 т')+row(S.weight>68?'Перегруз':'Можно загрузить',fmt(Math.round(Math.abs(68-S.weight)*10)/10)+' т'));
   const g=group();action(g,'Загрузить 15 т','load',{primary:true,disabled:S.weight>68});action(g,'Выгрузить 15 т','unload',{disabled:S.weight<15});
  }
  const alerts=[false,S.hot,S.brake,S.weight>68];
  pinLayer.querySelectorAll('.pin').forEach((p,k)=>{if(alerts[k])p.querySelector('span').style.borderColor=warn;else p.querySelector('span').style.removeProperty('border-color');});
  if(focus)Array.from(detail.querySelectorAll('[data-wagon-key]')).find(el=>el.dataset.wagonKey===focus)?.focus({preventScroll:true});
 }
 function placePins(){
  if(!active)return;const p=fleet.profile;pinLayer.style.left=p.offsetLeft+'px';pinLayer.style.width=p.offsetWidth+'px';pinLayer.style.height=p.offsetHeight+'px';
 }
 function enter(e){
  if(active||fleet.current!==7)return;e.preventDefault();e.stopImmediatePropagation();
  active=true;main.classList.add('active','wagon-active');panel.hidden=false;
  panel.innerHTML='<div class="bar"><button id="back">← К выбору техники</button><button id="history"><i></i>Журнал событий</button></div><nav id="sensors" aria-label="Датчики вагона"></nav><div id="detail" aria-live="polite"></div>';
  detail=panel.querySelector('#detail');menu=panel.querySelector('#sensors');panel.querySelector('#back').onclick=()=>leave(true);panel.querySelector('#history').onclick=history;
  defs.forEach(([label,short],i)=>{const tab=make(menu,'',()=>select(i));tab.className='row';tab.setAttribute('aria-label',label);tab.innerHTML='<small>'+pad(i+1)+'</small>'+short;});
  pinLayer.replaceChildren();points.forEach(([x,y],i)=>{const pin=make(pinLayer,'',()=>select(i));pin.className='pin';pin.setAttribute('aria-label',defs[i][0]);pin.style.cssText='--x:'+x+'%;--y:'+y+'%';pin.innerHTML='<span>'+pad(i+1)+'</span>';});
  pinLayer.hidden=false;fleet.refresh();placePins();select(0,false);window.deltaLinked?.enter(7,pinLayer);
  if(!e.detail)panel.querySelector('#back').focus({preventScroll:true});
 }
 function leave(focus=false){
  if(!active)return;active=false;pinLayer.hidden=true;if(dialog.open)dialog.close();panel.replaceChildren(...original);panel.hidden=true;main.classList.remove('active','wagon-active');fleet.refresh();if(focus)start.focus({preventScroll:true});
 }
 window.deltaLinked?.register(7,{name:'Вагон',titles:defs.map(d=>d[0]),read:()=>[stops[S.station],[S.hot?'96 °C':'42 °C',S.hot],[S.brake?'3,1 бар':'5 бар',S.brake],[fmt(S.weight)+' т',S.weight>68]],select:i=>select(i),log:()=>log});
 start.addEventListener('click',enter,{capture:true});
 window.addEventListener('delta-fleet-profile-layout',placePins);
 window.addEventListener('delta-fleet-selection',e=>{if(e.detail.selected!==7)leave(false);});
 window.deltaWagonControl={ready:true,leave};
 fleet.refreshAvailability();
}
