/* Animal GPS collar, a local demonstration from the preserved DELTA draft.
 * All telemetry and actions are local simulations; no device connections or x-ray. */
const fleet=window.deltaFleetSelection;
const main=document.querySelector('main'),truck=document.querySelector('.truck');
const panel=document.getElementById('control'),start=document.getElementById('start');
const dialog=document.querySelector('dialog'),eventsBox=document.getElementById('events');
if(fleet&&main&&truck&&panel&&start&&dialog&&eventsBox){
 const defs=[['GPS-ошейник','GPS-ошейник']];
 const points=[[77,26]];
 const S={point:0,stamp:'08:15'};
 const coords=['43,31° · 77,12°','43,32° · 77,13°','43,33° · 77,15°','43,32° · 77,16°'];
 const log=[],original=[...panel.childNodes];let active=false,index=0,detail=null,menu=null;
 const fmt=n=>n.toLocaleString('ru-RU'),pad=n=>String(n).padStart(2,'0'),now=()=>new Date().toLocaleTimeString('ru-RU');
 const blue='#386bff',grey='#465465',warn='#ff997e';
 function record(msg){log.unshift(now()+' · Животное · '+msg);if(log.length>50)log.pop();}
 const css=document.createElement('style');css.textContent=`

 .animal-pins{position:absolute;bottom:0;pointer-events:none;z-index:5}
 .animal-pins .pin{pointer-events:auto}
 .animal-active #control{height:calc(100dvh - var(--top));min-height:0}
 .animal-active #sensors{min-width:0;overflow-x:auto;scrollbar-width:none;gap:clamp(9px,1.3vw,26px)}
 .animal-active #sensors button{flex:0 0 auto;white-space:nowrap}
 .animal-active #sensors::-webkit-scrollbar{display:none}
 .animal-active #detail{min-height:0;align-content:center;align-items:center;gap:clamp(12px,3.8vw,64px)}
 .animal-active #detail .tools{gap:clamp(8px,2.1dvh,26px)}
 .animal-active #detail .view{min-width:0;display:grid;align-content:center;gap:clamp(7px,1.3dvh,17px)}
 .animal-active #detail .options{flex-wrap:wrap}
 .animal-active #detail .animal-value{font-size:clamp(27px,min(5vw,7.8dvh),90px);line-height:1.04;font-weight:500;letter-spacing:-.05em;font-variant-numeric:tabular-nums}
 .animal-active #detail .animal-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #22262c}
 .animal-active #detail .animal-row b{font-weight:500;text-align:right}
 .animal-active #detail .animal-kicker{font-size:clamp(10px,1.3dvh,14px);line-height:1.3;letter-spacing:.085em;text-transform:uppercase;color:#8f9ba9;display:flex;gap:12px;align-items:center}
 .animal-active #detail .animal-kicker::before{content:"";width:6px;height:6px;border-radius:50%;background:#386bff;flex:0 0 auto}
 .animal-active #detail .animal-display{display:grid;gap:7px;min-width:0}
 .animal-active #detail .animal-visual{display:block;width:100%;max-height:28dvh;height:auto}
 .animal-active #detail .animal-tech{border-top:1px solid #242a33;border-bottom:1px solid #242a33;padding:clamp(5px,1.1dvh,14px) 0}
 .animal-active #detail .animal-tech .animal-visual{max-height:22dvh}
 .animal-active #detail .animal-status{font-size:clamp(13px,1.6dvh,17px);line-height:1.3;max-width:42em}
 .animal-active #detail .warning{color:#ff997e}
 .animal-active #detail .animal-foot{display:flex;justify-content:space-between;gap:8px;color:#8995a5;font-size:clamp(10px,1.3dvh,15px)}
 

 @media(orientation:landscape){
 .animal-active #control{grid-template-columns:minmax(95px,1fr) minmax(0,3fr) minmax(95px,1fr)}
 .animal-active #sensors{justify-content:safe center}
 }
 @media(orientation:portrait){
 .animal-pins .pin{width:30px;height:30px}
 .animal-active #control{grid-template-columns:1fr 1fr}
 .animal-active #sensors{grid-area:2/1/3/-1;justify-content:flex-start;gap:12px}
 .animal-active #detail{gap:8px}
 .animal-active #detail .tools{gap:7px}
 .animal-active #detail .view{gap:5px}
 .animal-active #detail .animal-visual{max-height:17dvh;height:clamp(72px,15dvh,145px)}
 .animal-active #detail .animal-tech .animal-visual{max-height:15dvh;height:clamp(64px,13dvh,126px)}
 .animal-active #detail .animal-row{padding:3px 0}
 .animal-active #detail .animal-value{font-size:clamp(26px,6dvh,54px)}

 }
 @media(max-width:370px) and (orientation:portrait){
 .animal-pins .pin{width:24px;height:24px}
 .animal-pins .pin span{width:18px;height:18px;font-size:9px}


 .animal-active #detail{font-size:12px;gap:6px}
 .animal-active #detail .animal-status{font-size:11px}
 .animal-active #detail .tools{gap:5px}
 .animal-active #detail button{min-height:30px;padding:5px 8px;font-size:12px}
 .animal-active #detail .animal-kicker{font-size:9px}
 .animal-active #detail .animal-tech{padding:3px 0}
 }
 
 .animal-active #detail .animal-value.long{font-size:clamp(23px,min(3.9vw,6.1dvh),68px)}
 .animal-active #detail .animal-chart{display:grid;grid-template-columns:1fr auto;column-gap:7px;align-items:stretch}
 .animal-active #detail .animal-axis{font-size:clamp(9px,1.3dvh,13px);color:#8291a7;display:flex;flex-direction:column;justify-content:space-between;font-variant-numeric:tabular-nums}
 .animal-active #detail .animal-legend{display:flex;gap:12px;align-items:center;font-size:clamp(10px,1.3dvh,13px);color:#9ba8ba}
 .animal-active #detail .animal-legend i{width:12px;height:7px;background:#346abf55;border:1px solid #6f9ee0;display:inline-block}
 @media(orientation:portrait){
 .animal-active #detail .animal-chart .animal-visual{height:clamp(48px,12dvh,110px);max-height:12dvh}
 .animal-active #detail .animal-display{gap:4px}
 }
 @media(max-width:370px) and (orientation:portrait){
 .animal-active #detail .animal-chart .animal-visual{height:46px;max-height:46px}
 .animal-active #detail .animal-visual{height:64px;max-height:64px}
 .animal-active #detail .animal-value.long{font-size:26px}
 .animal-active #detail .animal-row{gap:6px;padding:2px 0}
 .animal-active #detail .animal-legend{font-size:9px}
 .animal-active #detail .animal-display{gap:3px}

 }
 .animal-active #detail .animal-coord{font-size:clamp(24px,min(3.9vw,6.1dvh),70px);letter-spacing:-.045em;line-height:1.04;font-variant-numeric:tabular-nums}
 .animal-active #detail .animal-map .animal-visual{max-height:26dvh}
 .animal-active #detail .animal-link{display:flex;align-items:center;gap:12px;padding:8px 0;color:#a6bad6}
 .animal-active #detail .animal-link svg{height:34px;width:34px;flex-shrink:0}
 .animal-active #detail .animal-link span{display:grid;gap:4px}
 .animal-active #detail .animal-link b{font-weight:500;color:#eef3ff}
 @media(orientation:portrait){
 .animal-active #detail .animal-coord{font-size:clamp(24px,5.6dvh,44px)}
 .animal-active #detail .animal-map .animal-visual{height:min(19dvh,165px);max-height:19dvh}
 .animal-active #detail .animal-link{padding:3px 0;gap:8px}
 .animal-active #detail .animal-link svg{height:25px;width:25px}
 }
 @media(max-width:370px) and (orientation:portrait){
 .animal-active #detail .animal-coord{font-size:25px}
 .animal-active #detail .animal-map .animal-visual{height:85px;max-height:85px}
 .animal-active #detail .animal-link svg{height:22px;width:22px}
 }
 `;document.head.append(css);
 const pinLayer=document.createElement('div');pinLayer.className='animal-pins';pinLayer.hidden=true;truck.append(pinLayer);
 const row=(a,b)=>'<div class="animal-row"><span class="muted">'+a+'</span><b>'+b+'</b></div>';
 const val=(v,caption='',bad=false,long=false)=>'<div class="animal-display"><div class="animal-value '+(bad?'warning ':'')+(long?'long':'')+'">'+v+'</div>'+(caption?'<p class="muted">'+caption+'</p>':'')+'</div>';
 const kicker=t=>'<div class="animal-kicker">'+t+'</div>';
 const svg=(content,box='0 0 400 150',label='Техническая схема')=>'<svg class="animal-visual" viewBox="'+box+'" role="img" aria-label="'+label+'">'+content+'</svg>';
 const line=(d,c=grey,w=1.5,extra='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" fill="none" '+extra+'/>';
 const txt=(x,y,s,c='#c8d1df',size=11)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+c+'" font-family="Exo" font-size="'+size+'">'+s+'</text>';
 function make(parent,label,fn,o={}){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.animalKey=o.key||label;
  if(o.primary)b.classList.add('primary');if(typeof o.pressed==='boolean')b.setAttribute('aria-pressed',String(o.pressed));b.disabled=!!o.disabled;b.onclick=fn;parent.append(b);return b;
 }
 function select(i,scroll=true){
  window.deltaLinked?.selection(8);
  index=i;[...menu.children].forEach((el,k)=>el.setAttribute('aria-pressed',String(k===i)));[...pinLayer.children].forEach((el,k)=>el.setAttribute('aria-pressed',String(k===i)));
  if(scroll)menu.children[i]?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'});render();
 }
 function history(){
  eventsBox.replaceChildren();if(!log.length){const p=document.createElement('p');p.textContent='В журнале пока нет событий.';eventsBox.append(p);}
  else for(const event of log){const p=document.createElement('p');p.textContent=event;eventsBox.append(p);}
  dialog.showModal();
 }
 function mapArt(){
  const pts=[[55,131],[142,67],[247,99],[345,31]],p=pts[S.point];
  const d=pts.map(([x,y],j)=>(j?'L':'M')+x+' '+y).join('');
  const done=pts.slice(0,S.point+1).map(([x,y],j)=>(j?'L':'M')+x+' '+y).join('');
  const contour=[
   'M0 15Q80 48 141 17T280 15T400 7','M0 25Q80 58 141 27T280 25T400 17','M0 35Q80 68 141 37T280 35T400 27',
   'M0 155Q81 106 156 146T305 144T400 138','M0 168Q81 119 156 159T305 157T400 151','M0 180Q81 131 156 171T305 169T400 163',
   'M0 80Q34 51 77 82T148 95Q198 72 218 45T306 54T400 76'
  ].map(d=>line(d,'#2d4258',.8)).join('');
  return svg('<rect x="1" y="1" width="398" height="178" rx="4" fill="#121e2b" stroke="#30455b"/><path d="M8 47L95 20 154 52 126 116 38 116Z M219 20L283 9 325 63 259 108 208 81Z M161 124L249 116 328 146 277 178 148 178Z" fill="#213746" stroke="#324d62" stroke-width="1"/>'+contour+line('M0 114Q96 100 160 55T400 56','#354d65',1.6)+line(d,'#5577a4',2,'stroke-dasharray="5 6"')+line(done,blue,3.1)+pts.map(([x,y],j)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(j===S.point?6:3.5)+'" fill="'+(j<=S.point?blue:'#1a2636')+'" stroke="#b3c9f0" stroke-width="1.5"/>'+txt(x,y+(j===3?17:-12),pad(j+1),j===S.point?'#d9e7ff':'#8fa6c3',10)).join('')+'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="14" fill="#386bff" opacity=".19"/><circle cx="'+p[0]+'" cy="'+p[1]+'" r="20" fill="none" stroke="#6b91ed" stroke-dasharray="3 5" opacity=".65"/>'+line('M18 37V14M18 14L14 23M18 14L22 23','#9eb0c8',1.5)+txt(18,10,'N','#a6bbd4',9)+txt(330,168,'СХЕМА МАРШРУТА','#8499b4',10),'0 0 400 180','Условная карта перемещений животного, точка '+(S.point+1));
 }
 function satellite(){
  return '<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="#8ba9ed" stroke-width="1.7" stroke-linejoin="round"><path d="M13 18L21 10 29 18 21 26ZM10 15L5 10 13 2 18 7M24 29L29 34 37 26 32 21M19 24L15 28M6 24Q7 34 17 35M2 25Q3 38 16 39"/></g></svg>';
 }
 function render(){
  const focus=detail.contains(document.activeElement)?document.activeElement.dataset.animalKey:null;
  detail.innerHTML='<div class="view"></div><div class="tools"><div class="between"><h2>GPS-ошейник</h2><small class="muted">ДЕМО</small></div></div>';
  const view=detail.firstElementChild,tools=detail.lastElementChild;
  view.insertAdjacentHTML('beforeend',kicker('МЕСТОПОЛОЖЕНИЕ · GPS')+'<div class="animal-display"><div class="animal-coord">'+coords[S.point]+'</div><p class="muted">Текущие координаты</p></div><div class="animal-map">'+mapArt()+'</div><div class="animal-foot"><span>Маршрут животного</span><span>Точка '+(S.point+1)+' / 4</span></div>');
  tools.insertAdjacentHTML('beforeend','<div class="animal-link">'+satellite()+'<span><b>Спутниковая связь</b><small class="muted">Демонстрационные данные</small></span></div>'+row('Координаты получены',S.stamp));
  const g=document.createElement('div');g.className='options';tools.append(g);
  make(g,'Обновить координаты',()=>{S.point=(S.point+1)%coords.length;S.stamp=now();record('Координаты обновлены · '+coords[S.point]);render();},{primary:true,key:'locate'});
  if(focus)Array.from(detail.querySelectorAll('[data-animal-key]')).find(el=>el.dataset.animalKey===focus)?.focus({preventScroll:true});
 }
 function placePins(){
  if(!active)return;const p=fleet.profile;pinLayer.style.left=p.offsetLeft+'px';pinLayer.style.width=p.offsetWidth+'px';pinLayer.style.height=p.offsetHeight+'px';
 }
 function enter(e){
  if(active||fleet.current!==8)return;e.preventDefault();e.stopImmediatePropagation();
  active=true;main.classList.add('active','animal-active');panel.hidden=false;
  panel.innerHTML='<div class="bar"><button id="back">← К выбору техники</button><button id="history"><i></i>Журнал событий</button></div><nav id="sensors" aria-label="Датчики животного"></nav><div id="detail" aria-live="polite"></div>';
  detail=panel.querySelector('#detail');menu=panel.querySelector('#sensors');panel.querySelector('#back').onclick=()=>leave(true);panel.querySelector('#history').onclick=history;
  defs.forEach(([label,short],i)=>{const tab=make(menu,'',()=>select(i));tab.className='row';tab.setAttribute('aria-label',label);tab.innerHTML='<small>'+pad(i+1)+'</small>'+short;});
  pinLayer.replaceChildren();points.forEach(([x,y],i)=>{const pin=make(pinLayer,'',()=>select(i));pin.className='pin';pin.setAttribute('aria-label',defs[i][0]);pin.style.cssText='--x:'+x+'%;--y:'+y+'%';pin.innerHTML='<span>'+pad(i+1)+'</span>';});
  pinLayer.hidden=false;fleet.refresh();placePins();select(0,false);window.deltaLinked?.enter(8,pinLayer);
  if(!e.detail)panel.querySelector('#back').focus({preventScroll:true});
 }
 function leave(focus=false){
  if(!active)return;active=false;pinLayer.hidden=true;if(dialog.open)dialog.close();panel.replaceChildren(...original);panel.hidden=true;main.classList.remove('active','animal-active');fleet.refresh();if(focus)start.focus({preventScroll:true});
 }
 window.deltaLinked?.register(8,{name:'Животное',titles:defs.map(d=>d[0]),read:()=>['Точка '+(S.point+1)+' · '+coords[S.point]],select:i=>select(i),log:()=>log});
 start.addEventListener('click',enter,{capture:true});
 window.addEventListener('delta-fleet-profile-layout',placePins);
 window.addEventListener('delta-fleet-selection',e=>{if(e.detail.selected!==8)leave(false);});
 window.deltaAnimalControl={ready:true,leave};
 fleet.refreshAvailability();
}
