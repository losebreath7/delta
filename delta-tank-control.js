/* Fuel storage tank: five local demo scenarios from the preserved DELTA draft.
 * All telemetry and actions are local simulations; no device connections or x-ray. */
const fleet=window.deltaFleetSelection;
const main=document.querySelector('main'),truck=document.querySelector('.truck');
const panel=document.getElementById('control'),start=document.getElementById('start');
const dialog=document.querySelector('dialog'),eventsBox=document.getElementById('events');
if(fleet&&main&&truck&&panel&&start&&dialog&&eventsBox){
 const defs=[['Уровень топлива','Уровень'],['Приём и выдача','Поток'],['Температура и плотность','Топливо'],['Люк','Люк'],['Насос','Насос']];
 const points=[[30,46],[96,78],[61,12],[72,13],[92,29]];
 const S={litres:16240,in:4200,out:1860,warm:false,lid:false,on:false,start:0,total:8040,stamp:'07:54'};
 const capacity=20000,initial=13900;
 const log=[],original=[...panel.childNodes];let active=false,index=0,detail=null,menu=null,timer=null;
 const fmt=n=>n.toLocaleString('ru-RU'),pad=n=>String(n).padStart(2,'0'),now=()=>new Date().toLocaleTimeString('ru-RU');
 const blue='#386bff',grey='#465465',warn='#ff997e';
 function record(msg){log.unshift(now()+' · Топливная ёмкость · '+msg);if(log.length>50)log.pop();}
 const css=document.createElement('style');css.textContent=`

 .tank-pins{position:absolute;bottom:0;pointer-events:none;z-index:5}
 .tank-pins .pin{pointer-events:auto}
 .tank-active #control{height:calc(100dvh - var(--top));min-height:0}
 .tank-active #sensors{min-width:0;overflow-x:auto;scrollbar-width:none;gap:clamp(9px,1.3vw,26px)}
 .tank-active #sensors button{flex:0 0 auto;white-space:nowrap}
 .tank-active #sensors::-webkit-scrollbar{display:none}
 .tank-active #detail{min-height:0;align-content:center;align-items:center;gap:clamp(12px,3.8vw,64px)}
 .tank-active #detail .tools{gap:clamp(8px,2.1dvh,26px)}
 .tank-active #detail .view{min-width:0;display:grid;align-content:center;gap:clamp(7px,1.3dvh,17px)}
 .tank-active #detail .options{flex-wrap:wrap}
 .tank-active #detail .tank-value{font-size:clamp(27px,min(5vw,7.8dvh),90px);line-height:1.04;font-weight:500;letter-spacing:-.05em;font-variant-numeric:tabular-nums}
 .tank-active #detail .tank-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #22262c}
 .tank-active #detail .tank-row b{font-weight:500;text-align:right}
 .tank-active #detail .tank-kicker{font-size:clamp(10px,1.3dvh,14px);line-height:1.3;letter-spacing:.085em;text-transform:uppercase;color:#8f9ba9;display:flex;gap:12px;align-items:center}
 .tank-active #detail .tank-kicker::before{content:"";width:6px;height:6px;border-radius:50%;background:#386bff;flex:0 0 auto}
 .tank-active #detail .tank-display{display:grid;gap:7px;min-width:0}
 .tank-active #detail .tank-visual{display:block;width:100%;max-height:28dvh;height:auto}
 .tank-active #detail .tank-tech{border-top:1px solid #242a33;border-bottom:1px solid #242a33;padding:clamp(5px,1.1dvh,14px) 0}
 .tank-active #detail .tank-tech .tank-visual{max-height:22dvh}
 .tank-active #detail .tank-status{font-size:clamp(13px,1.6dvh,17px);line-height:1.3;max-width:42em}
 .tank-active #detail .warning{color:#ff997e}
 .tank-active #detail .tank-foot{display:flex;justify-content:space-between;gap:8px;color:#8995a5;font-size:clamp(10px,1.3dvh,15px)}
 

 @media(orientation:landscape){
 .tank-active #control{grid-template-columns:minmax(95px,1fr) minmax(0,3fr) minmax(95px,1fr)}
 .tank-active #sensors{justify-content:safe center}
 }
 @media(orientation:portrait){
 .tank-pins .pin{width:30px;height:30px}
 .tank-active #control{grid-template-columns:1fr 1fr}
 .tank-active #sensors{grid-area:2/1/3/-1;justify-content:flex-start;gap:12px}
 .tank-active #detail{gap:8px}
 .tank-active #detail .tools{gap:7px}
 .tank-active #detail .view{gap:5px}
 .tank-active #detail .tank-visual{max-height:17dvh;height:clamp(72px,15dvh,145px)}
 .tank-active #detail .tank-tech .tank-visual{max-height:15dvh;height:clamp(64px,13dvh,126px)}
 .tank-active #detail .tank-row{padding:3px 0}
 .tank-active #detail .tank-value{font-size:clamp(26px,6dvh,54px)}

 }
 @media(max-width:370px) and (orientation:portrait){
 .tank-pins .pin{width:24px;height:24px}
 .tank-pins .pin span{width:18px;height:18px;font-size:9px}


 .tank-active #detail{font-size:12px;gap:6px}
 .tank-active #detail .tank-status{font-size:11px}
 .tank-active #detail .tools{gap:5px}
 .tank-active #detail button{min-height:30px;padding:5px 8px;font-size:12px}
 .tank-active #detail .tank-kicker{font-size:9px}
 .tank-active #detail .tank-tech{padding:3px 0}
 }
 
 .tank-active #detail .tank-value.long{font-size:clamp(23px,min(3.9vw,6.1dvh),68px)}
 .tank-active #detail .tank-chart{display:grid;grid-template-columns:1fr auto;column-gap:7px;align-items:stretch}
 .tank-active #detail .tank-axis{font-size:clamp(9px,1.3dvh,13px);color:#8291a7;display:flex;flex-direction:column;justify-content:space-between;font-variant-numeric:tabular-nums}
 .tank-active #detail .tank-legend{display:flex;gap:12px;align-items:center;font-size:clamp(10px,1.3dvh,13px);color:#9ba8ba}
 .tank-active #detail .tank-legend i{width:12px;height:7px;background:#346abf55;border:1px solid #6f9ee0;display:inline-block}
 @media(orientation:portrait){
 .tank-active #detail .tank-chart .tank-visual{height:clamp(48px,12dvh,110px);max-height:12dvh}
 .tank-active #detail .tank-display{gap:4px}
 }
 @media(max-width:370px) and (orientation:portrait){
 .tank-active #detail .tank-chart .tank-visual{height:46px;max-height:46px}
 .tank-active #detail .tank-visual{height:64px;max-height:64px}
 .tank-active #detail .tank-value.long{font-size:26px}
 .tank-active #detail .tank-row{gap:6px;padding:2px 0}
 .tank-active #detail .tank-legend{font-size:9px}
 .tank-active #detail .tank-display{gap:3px}

 }
 .tank-active #detail .tank-value.time{font-size:clamp(23px,min(4.3vw,6.7dvh),76px)}
 .tank-active #detail .tank-pump-rotor{transform-origin:200px 72px}
 .tank-active #detail .tank-pump-rotor.running{animation:tank-spin 2s linear infinite}
 @keyframes tank-spin{to{transform:rotate(360deg)}}
 @media(prefers-reduced-motion:reduce){.tank-active #detail .tank-pump-rotor.running{animation:none}}
 @media(max-width:370px) and (orientation:portrait){
 .tank-active #detail .tank-value.time{font-size:25px}
 }
 `;document.head.append(css);
 const pinLayer=document.createElement('div');pinLayer.className='tank-pins';pinLayer.hidden=true;truck.append(pinLayer);
 const row=(a,b)=>'<div class="tank-row"><span class="muted">'+a+'</span><b>'+b+'</b></div>';
 const val=(v,caption='',bad=false,long=false)=>'<div class="tank-display"><div class="tank-value '+(bad?'warning ':'')+(long?'long':'')+'">'+v+'</div>'+(caption?'<p class="muted">'+caption+'</p>':'')+'</div>';
 const kicker=t=>'<div class="tank-kicker">'+t+'</div>';
 const svg=(content,box='0 0 400 150',label='Техническая схема')=>'<svg class="tank-visual" viewBox="'+box+'" role="img" aria-label="'+label+'">'+content+'</svg>';
 const line=(d,c=grey,w=1.5,extra='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" fill="none" '+extra+'/>';
 const txt=(x,y,s,c='#c8d1df',size=11)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+c+'" font-family="Exo" font-size="'+size+'">'+s+'</text>';
 function make(parent,label,fn,o={}){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.tankKey=o.key||label;
  if(o.primary)b.classList.add('primary');if(typeof o.pressed==='boolean')b.setAttribute('aria-pressed',String(o.pressed));b.disabled=!!o.disabled;b.onclick=fn;parent.append(b);return b;
 }
 function select(i,scroll=true){
  window.deltaLinked?.selection(5);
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
  return '<div class="tank-chart">'+svg(grid+range+'<path d="'+d+'V116H0Z" fill="'+c+'" opacity=".10"/>'+line(d,c,2.7)+'<circle cx="397" cy="'+p.at(-1)[1]+'" r="3" fill="'+c+'" stroke="white"/>','0 0 400 126','Демонстрационный график').replace('<svg ','<svg preserveAspectRatio="none" ')+'<div class="tank-axis"><span>'+max+unit+'</span><span>'+fmt((min+max)/2)+'</span><span>'+min+'</span></div></div><div class="tank-foot"><span>−30 мин</span><span>Сейчас</span></div>'+(band?'<div class="tank-legend"><i></i>Допустимый диапазон</div>':'');
 }
 function elapsed(){
  const t=S.total+(S.on?Math.floor(Math.max(0,Date.now()-S.start)/1000):0);
  return Math.floor(t/3600)+' ч '+pad(Math.floor(t/60)%60)+' мин '+pad(t%60)+' с';
 }
 function tankArt(){
  const pct=S.litres/capacity,level=118-100*pct;
  return svg('<defs><clipPath id="tank-shell"><rect x="57" y="18" width="286" height="100" rx="43"/></clipPath><linearGradient id="tank-fill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#467ffc"/><stop offset="1" stop-color="#18376d"/></linearGradient></defs><rect x="57" y="18" width="286" height="100" rx="43" fill="#141e2e" stroke="#7186a4" stroke-width="2"/><g clip-path="url(#tank-shell)"><rect x="57" y="'+level+'" width="286" height="100" fill="url(#tank-fill)"/>'+line('M57 '+level+'H343','#97b5ff',2)+line('M83 18V118M317 18V118','#6d87aa',1)+' </g>'+line('M57 18H43M57 68H43M57 118H43M100 118V136H130V118M270 118V136H300V118','#7186a4',2)+txt(200,73,fmt(Math.round(pct*1000)/10)+' %','#e7efff',22)+txt(27,21,'100','#8798ad',9)+txt(27,71,'50','#8798ad',9)+txt(27,121,'0','#8798ad',9)+txt(200,150,'ЁМКОСТЬ 20 000 Л','#8b9bb1',10),'0 0 400 155','Заполнение топливной ёмкости');
 }
 function flowArt(){
  const max=Math.max(S.in,S.out,500);
  return svg(line('M90 69H366M90 127H366','#293445',1)+[S.in,S.out].map((n,j)=>{
   const y=42+58*j,c=j?'#7892b8':blue;
   return txt(44,y+4,j?'ВЫДАЧА':'ПРИЁМ','#91a3ba',10)+'<rect x="90" y="'+(y-10)+'" width="218" height="20" rx="2" fill="#263346"/><rect x="90" y="'+(y-10)+'" width="'+(218*n/max)+'" height="20" rx="2" fill="'+c+'"/>'+txt(350,y+5,(j?'−':'+')+fmt(n),'#f0f3f9',14);
  }).join('')+txt(200,147,'ОПЕРАЦИИ ЗА СУТКИ · Л','#8b9bb1',10),'0 0 400 155','Сравнение приёма и выдачи топлива');
 }
 function lidArt(){
  const c=S.lid?warn:blue;
  return svg(line('M32 130Q60 89 128 86H143V65H257V86H272Q340 89 368 130','#7388a5',3)+line('M144 86H256M135 65H265','#536780',2)+'<g transform="rotate('+(S.lid?-34:0)+' 139 62)"><rect x="139" y="56" width="122" height="12" rx="3" fill="#223955" stroke="'+c+'" stroke-width="3"/>'+line('M177 56V47H223V56',c,2)+'</g><circle cx="139" cy="62" r="5" fill="#b3c9f3"/><circle cx="259" cy="76" r="4" fill="'+c+'"/>'+line('M263 76H318V44','#516a8c',1,'stroke-dasharray="4 4"')+txt(318,36,'ДАТЧИК',c,11)+txt(200,146,S.lid?'ЛЮК ОТКРЫТ':'ЛЮК ЗАКРЫТ',c,10),'0 -10 400 165','Состояние люка и геркона');
 }
 function pumpArt(){
  const c=S.on?blue:'#526681';
  return svg(line('M18 54H143M18 90H143M257 54H382M257 90H382','#74869c',3)+line('M36 72H133M267 72H364',c,2,S.on?'stroke-dasharray="6 5"':'')+'<circle cx="200" cy="72" r="56" fill="#152133" stroke="'+c+'" stroke-width="3"/><circle cx="200" cy="72" r="43" fill="#101825" stroke="#465b7c" stroke-width="1"/><g class="tank-pump-rotor '+(S.on?'running':'')+'">'+Array.from({length:6},(_,j)=>'<g transform="rotate('+60*j+' 200 72)">'+line('M200 72Q229 53 205 35',c,7)+'</g>').join('')+'<circle cx="200" cy="72" r="7" fill="#9bb6df"/></g>'+txt(200,146,S.on?'НАСОС РАБОТАЕТ':'НАСОС ОСТАНОВЛЕН',S.on?'#7fa5ff':'#8e9db0',10),'0 0 400 153','Условная схема насоса');
 }
 function change(key){
  let msg='';
  if(key==='plus'||key==='minus'){const add=key==='plus',d=add?500:-500;if(S.litres+d>capacity||S.litres+d<0)return;S.litres+=d;S[add?'in':'out']+=500;msg=add?'Принято 500 л':'Выдано 500 л';}
  if(key==='warm'){S.warm=!S.warm;msg=S.warm?'Температура повышена · +28,6 °C':'Температура восстановлена · +18,6 °C';}
  if(key==='lid'){S.lid=!S.lid;S.stamp=now();msg=S.lid?'Люк открыт':'Люк закрыт';}
  if(key==='pump'){if(S.on)S.total+=Math.floor(Math.max(0,Date.now()-S.start)/1000);S.start=Date.now();S.on=!S.on;msg=S.on?'Насос включён':'Насос остановлен';}
  if(msg)record(msg);render();
 }
 function render(){
  const focus=detail.contains(document.activeElement)?document.activeElement.dataset.tankKey:null;
  detail.innerHTML='<div class="view"></div><div class="tools"><div class="between"><h2>'+defs[index][0]+'</h2><small class="muted">ДЕМО</small></div></div>';
  const view=detail.firstElementChild,tools=detail.lastElementChild;
  const add=html=>view.insertAdjacentHTML('beforeend',html),info=html=>tools.insertAdjacentHTML('beforeend',html);
  const group=()=>{const el=document.createElement('div');el.className='options';tools.append(el);return el};
  const action=(parent,label,key,o={})=>make(parent,label,()=>change(key),{key,...o});
  if(index===0||index===1){
   const balance=S.in-S.out;
   if(index===0){
    add(kicker('ЗАПОЛНЕНИЕ ЦИСТЕРНЫ')+val(fmt(S.litres)+' л','Остаток топлива')+'<div class="tank-tech">'+tankArt()+'</div>');
    info(row('Объём ёмкости','20 000 л')+row('Свободно',fmt(capacity-S.litres)+' л'));
   }else{
    add(kicker('БАЛАНС ЗА СУТКИ')+val((balance>=0?'+':'−')+fmt(Math.abs(balance))+' л','Приём минус выдача')+flowArt());
    info(row('На начало суток',fmt(initial)+' л')+row('Текущий остаток',fmt(S.litres)+' л'));
   }
   const g=group();action(g,'Принять 500 л','plus',{primary:true,disabled:S.litres>19500});action(g,'Выдать 500 л','minus',{disabled:S.litres<500});
  }else if(index===2){
   const t=S.warm?28.6:18.6;
   add(kicker('ТЕМПЕРАТУРА ТОПЛИВА')+val('+'+fmt(t)+' °C','Текущая температура')+trend([18.6,18.6,18.6,18.6,...(S.warm?[23,27,t]:[18.6,18.6,t])],0,35,null,false,'°'));
   info(row('Начальная температура','+18,6 °C')+row('Плотность топлива',(S.warm?'826':'833')+' кг/м³'));
   action(group(),S.warm?'Охладить топливо':'Повысить температуру','warm',{primary:true});
  }else if(index===3){
   add(kicker('КОНТРОЛЬ ДОСТУПА')+val(S.lid?'Открыт':'Закрыт','Люк',S.lid)+'<div class="tank-tech">'+lidArt()+'</div>');
   info(row('Последнее изменение',S.stamp)+row('Датчик люка',S.lid?'<span class="warning">Разомкнут</span>':'Замкнут'));
   action(group(),S.lid?'Закрыть люк':'Открыть люк','lid',{primary:true});
  }else{
   add(kicker('МОТОЧАСЫ НАСОСА')+'<div class="tank-display"><div class="tank-value time" data-pump-clock>'+elapsed()+'</div><p class="muted">Время работы за сутки</p></div><div class="tank-tech">'+pumpArt()+'</div>');
   info(row('Состояние',S.on?'Работает':'Остановлен')+row('Питание',S.on?'Включено':'Выключено'));
   action(group(),S.on?'Остановить насос':'Включить насос','pump',{primary:true,pressed:S.on});
  }
  pinLayer.querySelectorAll('.pin').forEach((p,k)=>{if(k===3&&S.lid)p.querySelector('span').style.borderColor=warn;else p.querySelector('span').style.removeProperty('border-color');});
  if(focus)Array.from(detail.querySelectorAll('[data-tank-key]')).find(el=>el.dataset.tankKey===focus)?.focus({preventScroll:true});
 }
 function placePins(){
  if(!active)return;const p=fleet.profile;pinLayer.style.left=p.offsetLeft+'px';pinLayer.style.width=p.offsetWidth+'px';pinLayer.style.height=p.offsetHeight+'px';
 }
 function enter(e){
  if(active||fleet.current!==5)return;e.preventDefault();e.stopImmediatePropagation();
  active=true;main.classList.add('active','tank-active');panel.hidden=false;
  panel.innerHTML='<div class="bar"><button id="back">← К выбору техники</button><button id="history"><i></i>Журнал событий</button></div><nav id="sensors" aria-label="Датчики топливной ёмкости"></nav><div id="detail" aria-live="polite"></div>';
  detail=panel.querySelector('#detail');menu=panel.querySelector('#sensors');panel.querySelector('#back').onclick=()=>leave(true);panel.querySelector('#history').onclick=history;
  defs.forEach(([label,short],i)=>{const tab=make(menu,'',()=>select(i));tab.className='row';tab.setAttribute('aria-label',label);tab.innerHTML='<small>'+pad(i+1)+'</small>'+short;});
  pinLayer.replaceChildren();points.forEach(([x,y],i)=>{const pin=make(pinLayer,'',()=>select(i));pin.className='pin';pin.setAttribute('aria-label',defs[i][0]);pin.style.cssText='--x:'+x+'%;--y:'+y+'%';pin.innerHTML='<span>'+pad(i+1)+'</span>';});
  pinLayer.hidden=false;fleet.refresh();placePins();select(0,false);window.deltaLinked?.enter(5,pinLayer);
  timer=setInterval(()=>{if(active&&index===4){const el=detail.querySelector("[data-pump-clock]");if(el)el.textContent=elapsed();}},250);
  if(!e.detail)panel.querySelector('#back').focus({preventScroll:true});
 }
 function leave(focus=false){
  if(!active)return;active=false;clearInterval(timer);timer=null;pinLayer.hidden=true;if(dialog.open)dialog.close();panel.replaceChildren(...original);panel.hidden=true;main.classList.remove('active','tank-active');fleet.refresh();if(focus)start.focus({preventScroll:true});
 }
 window.deltaLinked?.register(5,{name:'Топливная ёмкость',titles:defs.map(d=>d[0]),read:()=>[fmt(S.litres)+' л',(S.in>=S.out?'+':'')+fmt(S.in-S.out)+' л',S.warm?'+28,6 °C':'+18,6 °C',[S.lid?'Открыт':'Закрыт',S.lid],S.on?'Работает':'Остановлен'],select:i=>select(i),log:()=>log});
 start.addEventListener('click',enter,{capture:true});
 window.addEventListener('delta-fleet-profile-layout',placePins);
 window.addEventListener('delta-fleet-selection',e=>{if(e.detail.selected!==5)leave(false);});
 window.deltaTankControl={ready:true,leave};
 fleet.refreshAvailability();
}
