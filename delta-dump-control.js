/* The dump truck's six demo scenarios from the preserved DELTA draft.
 * No x-ray textures, service calls, real equipment connections or commands. */
const fleet=window.deltaFleetSelection;
const main=document.querySelector('main'),truck=document.querySelector('.truck');
const panel=document.getElementById('control'),start=document.getElementById('start');
const dialog=document.querySelector('dialog'),eventsBox=document.getElementById('events');
if(fleet&&main&&truck&&panel&&start&&dialog&&eventsBox){
 const defs=[['Подъём кузова','Кузов'],['Уровень топлива','Топливо'],['Давление в шинах','Шины'],['Нагрузка на оси','Оси'],['Кабина водителя','Кабина'],['Видеоконтроль','Камеры']];
 // Sensor positions on the branded right-facing DELTA-opaque profile.
 const points=[[33,35],[60,75],[18,82],[34,82],[88,39],[95,17]];
 const S={angle:0,stamp:'',litres:218,volume:0,qty:30,tyre:0,press:[82,82,82,82,85,85,85,85],ax:0,load:[64,66,80,80],limit:[80,80,100,100],belt:true,light:false,cam:3,alert:0,sound:false};
 const minLoad=[34,36,17,17],views=['Спереди','Слева','Справа','Сзади','Кабина'],warnings=['Тревога снята','Препятствие позади','Усталость водителя','Водитель отвлёкся'];
 const log=[],original=[...panel.childNodes];let active=false,index=0,detail=null,menu=null,clockTimer=null,soundCtx=null;
 const fmt=n=>Number(n.toFixed(1)).toLocaleString('ru-RU'),pad=n=>String(n).padStart(2,'0'),now=()=>new Date().toLocaleTimeString('ru-RU');
 const baseColor='#386bff',muted='#465465',warnColor='#ff997e';
 function record(text){log.unshift(now()+' · Самосвал · '+text);if(log.length>50)log.pop();}
 const css=document.createElement('style');css.textContent=`
 .dump-pins{position:absolute;bottom:0;pointer-events:none;z-index:5}
 .dump-pins .pin{pointer-events:auto}
 .dump-active #control{height:calc(100dvh - var(--top));min-height:0}
 .dump-active #sensors{min-width:0;overflow-x:auto;scrollbar-width:none;gap:clamp(9px,1.3vw,26px)}
 .dump-active #sensors button{flex:0 0 auto;white-space:nowrap}
 .dump-active #sensors::-webkit-scrollbar{display:none}
 .dump-active #detail{min-height:0;align-content:center;align-items:center;gap:clamp(12px,3.8vw,64px)}
 .dump-active #detail .tools{gap:clamp(8px,2.1dvh,26px)}
 .dump-active #detail .view{min-width:0;display:grid;align-content:center;gap:clamp(7px,1.3dvh,17px)}
 .dump-active #detail .options{flex-wrap:wrap}
 .dump-active #detail .dump-value{font-size:clamp(27px,min(5vw,7.8dvh),90px);line-height:1.04;font-weight:500;letter-spacing:-.05em;font-variant-numeric:tabular-nums}
 .dump-active #detail .dump-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #22262c}
 .dump-active #detail .dump-row b{font-weight:500;text-align:right}
 .dump-active #detail .dump-kicker{font-size:clamp(10px,1.3dvh,14px);line-height:1.3;letter-spacing:.085em;text-transform:uppercase;color:#8f9ba9;display:flex;gap:12px;align-items:center}
 .dump-active #detail .dump-kicker::before{content:"";width:6px;height:6px;border-radius:50%;background:#386bff;flex:0 0 auto}
 .dump-active #detail .dump-display{display:grid;gap:7px;min-width:0}
 .dump-active #detail .dump-visual{display:block;width:100%;max-height:28dvh;height:auto}
 .dump-active #detail .dump-tech{border-top:1px solid #242a33;border-bottom:1px solid #242a33;padding:clamp(5px,1.1dvh,14px) 0}
 .dump-active #detail .dump-tech .dump-visual{max-height:22dvh}
 .dump-active #detail .dump-status{font-size:clamp(13px,1.6dvh,17px);line-height:1.3;max-width:42em}
 .dump-active #detail .warning{color:#ff997e}
 .dump-active #detail .dump-foot{display:flex;justify-content:space-between;gap:8px;color:#8995a5;font-size:clamp(10px,1.3dvh,15px)}
 .dump-active #detail .dump-range{display:grid;grid-template-columns:1fr auto;align-items:center;gap:6px 12px;color:#aab6c5}
 .dump-active #detail .dump-range output{color:white;font-variant-numeric:tabular-nums}
 .dump-active #detail .dump-range input{grid-column:1/-1;width:100%;accent-color:#386bff;margin:3px 0;cursor:pointer}
 .dump-active #detail .dump-range input{-webkit-appearance:none;appearance:none;height:5px;border:0;border-radius:20px;background:linear-gradient(to right,#386bff 0 var(--position,0%),#303746 var(--position,0%) 100%)}
 .dump-active #detail .dump-range input::-webkit-slider-thumb{-webkit-appearance:none;width:15px;height:15px;background:#386bff;border:1px solid #8eacff;border-radius:50%}
 .dump-active #detail .dump-range input::-moz-range-thumb{width:15px;height:15px;background:#386bff;border:1px solid #8eacff;border-radius:50%}
 @media(orientation:landscape) and (min-height:850px){
 .dump-active #detail[data-dump-index="0"] .dump-tech .dump-visual{max-height:27dvh}
 }

 .dump-active #detail .dump-choice{cursor:pointer;outline:none}
 .dump-active #detail .dump-choice:focus-visible .surface,.dump-active #detail .dump-choice:hover .surface{stroke:white;stroke-width:1.5}
 .dump-active #detail .dump-cams{display:flex;flex-wrap:wrap;gap:5px}
 .dump-active #detail .dump-cams button{font-size:.77em;padding:.35em .65em;min-height:30px}
 .dump-active #detail .dump-camera{position:relative;width:min(100%,calc(27dvh * 16 / 9));margin:auto;aspect-ratio:16/9;background-size:200% 200%;background-repeat:no-repeat;border:1px solid #283241;border-radius:4px;overflow:hidden}
 .dump-active #detail .dump-osd{position:absolute;inset:10px 12px auto;display:flex;justify-content:space-between;gap:4px;font-size:clamp(9px,1.3dvh,14px);font-variant-numeric:tabular-nums;text-shadow:0 1px 5px #000;background:#080b1077;padding:4px 6px}
 .dump-active #detail .dump-alert-box{position:absolute;inset:26% 25% 19%;border:1.5px dashed #ff997e;color:#ffe2dc;background:#ff704316;display:grid;place-items:end center;font-size:clamp(9px,1.2dvh,13px);padding:4px;text-shadow:0 1px 3px #000}
 @media(orientation:landscape){
 .dump-active #control{grid-template-columns:minmax(95px,1fr) minmax(0,3fr) minmax(95px,1fr)}
 .dump-active #sensors{justify-content:safe center}
 }
 @media(orientation:portrait){
 .dump-pins .pin{width:30px;height:30px}
 .dump-active #control{grid-template-columns:1fr 1fr}
 .dump-active #sensors{grid-area:2/1/3/-1;justify-content:flex-start;gap:12px}
 .dump-active #detail{gap:8px}
 .dump-active #detail .tools{gap:7px}
 .dump-active #detail .view{gap:5px}
 .dump-active #detail .dump-visual{max-height:17dvh;height:clamp(72px,15dvh,145px)}
 .dump-active #detail .dump-tech .dump-visual{max-height:15dvh;height:clamp(64px,13dvh,126px)}
 .dump-active #detail .dump-row{padding:3px 0}
 .dump-active #detail .dump-value{font-size:clamp(26px,6dvh,54px)}
 .dump-active #detail .dump-camera{width:min(100%,calc(18dvh * 16 / 9))}
 .dump-active #detail[data-dump-index="1"] .track{height:clamp(10px,2.1dvh,20px);margin:2px 0}
 .dump-active #detail[data-dump-index="1"] .dump-visual{height:clamp(45px,9dvh,85px);max-height:9dvh}

 .dump-active #detail .dump-cams{justify-content:center;gap:4px}
 }
 @media(max-width:370px) and (orientation:portrait){
 .dump-pins .pin{width:24px;height:24px}
 .dump-pins .pin span{width:18px;height:18px;font-size:9px}
 .dump-active #detail[data-dump-index="0"] .dump-tech .dump-visual{height:min(10dvh,80px);max-height:10dvh}
 .dump-active #detail[data-dump-index="1"] .view{gap:3px}
 .dump-active #detail[data-dump-index="1"] .dump-value{font-size:29px}
 .dump-active #detail[data-dump-index="1"] .dump-visual{height:34px;max-height:34px}
 .dump-active #detail[data-dump-index="1"] .track{height:6px;margin:0}


 .dump-active #detail{font-size:12px;gap:6px}
 .dump-active #detail .dump-status{font-size:11px}
 .dump-active #detail .tools{gap:5px}
 .dump-active #detail button{min-height:30px;padding:5px 8px;font-size:12px}
 .dump-active #detail .dump-kicker{font-size:9px}
 .dump-active #detail .dump-tech{padding:3px 0}
 .dump-active #detail .dump-camera{width:min(100%,calc(16dvh * 16 / 9))}
 .dump-active #detail .dump-cams button{min-height:24px;padding:4px 5px;font-size:10px}
 }
 `;document.head.append(css);
 const pinLayer=document.createElement('div');pinLayer.className='dump-pins';pinLayer.hidden=true;truck.append(pinLayer);
 const row=(a,b)=>'<div class="dump-row"><span class="muted">'+a+'</span><b>'+b+'</b></div>';
 const val=(v,caption='',bad=false)=>'<div class="dump-display"><div class="dump-value '+(bad?'warning':'')+'">'+v+'</div>'+(caption?'<p class="muted">'+caption+'</p>':'')+'</div>';
 const kicker=t=>'<div class="dump-kicker">'+t+'</div>';
 const svg=(content,box='0 0 400 150')=>'<svg class="dump-visual" viewBox="'+box+'" role="img">'+content+'</svg>';
 const line=(d,c=muted,w=1.5)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
 const txt=(x,y,s,c='#c8d1df',size=11)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+c+'" font-family="Exo" font-size="'+size+'">'+s+'</text>';
 function make(parent,label,fn,o={}){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.dumpKey=o.key||label;
  if(o.primary)b.classList.add('primary');if(typeof o.pressed==='boolean')b.setAttribute('aria-pressed',String(o.pressed));b.disabled=!!o.disabled;b.onclick=fn;parent.append(b);return b;
 }
 function chooseArt(key,k,label,body){return '<g class="dump-choice" role="button" aria-label="'+label+'" tabindex="0" data-art="'+key+'" data-k="'+k+'">'+body+'</g>'}
 function select(i,scroll=true){
  window.deltaLinked?.selection(1);
  index=i;[...menu.children].forEach((el,k)=>el.setAttribute('aria-pressed',String(k===i)));[...pinLayer.children].forEach((el,k)=>el.setAttribute('aria-pressed',String(k===i)));
  if(scroll)menu.children[i]?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'});render();
 }
 function history(){
  eventsBox.replaceChildren();if(!log.length){const p=document.createElement('p');p.textContent='В журнале пока нет событий.';eventsBox.append(p);}
  else for(const event of log){const p=document.createElement('p');p.textContent=event;eventsBox.append(p);}
  dialog.showModal();
 }
 function beep(){
  try{soundCtx??=new AudioContext();soundCtx.resume();for(let i=0;i<2;i++){const o=soundCtx.createOscillator(),g=soundCtx.createGain(),t=soundCtx.currentTime+i*.22;o.frequency.value=740;o.connect(g);g.connect(soundCtx.destination);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.045,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+.16);o.start(t);o.stop(t+.17)}}catch{}
 }
 const bedState=()=>S.angle===0?'Опущен':S.angle===42?'Поднят':'Промежуточное';
 function bedRam(){
  const q=-S.angle*Math.PI/180,dx=130,dy=-30;
  return 'M190 99L'+(68+dx*Math.cos(q)-dy*Math.sin(q)).toFixed(2)+' '+(90+dx*Math.sin(q)+dy*Math.cos(q)).toFixed(2);
 }
 function bedArt(){
  return svg(line('M24 134H376','#2b3541',1)+line('M270 104V57L294 36H347L365 65V104Z M281 58L299 43H332L346 58Z M64 94H270V104H64Z','#697e98',2)+[96,157,257,334].map(x=>'<circle cx="'+x+'" cy="116" r="13" fill="#141d28" stroke="#7186a4" stroke-width="2"/><circle cx="'+x+'" cy="116" r="4" fill="#7186a4"/>').join('')+'<g data-dump-bed transform="rotate('+(-S.angle)+' 68 90)">'+line('M68 90L47 50H249L263 90ZM94 50L107 90M137 50L148 90M180 50L189 90M224 50L231 90',baseColor,2.8)+'</g><path data-dump-ram d="'+bedRam()+'" stroke="#83a6f1" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="68" cy="90" r="4" fill="#bdd2ff"/>'+txt(60,160,'ШАРНИР')+txt(207,160,'ГИДРАВЛИКА')+txt(334,160,'КАБИНА'),'0 -72 400 245');
 }
 function previewBed(v,done=false){
  S.angle=Math.max(0,Math.min(42,+v));
  if(done){S.stamp=now();record('Наклон кузова · '+S.angle+'°');render();return;}
  detail.querySelector('[data-dump-angle]').textContent=S.angle+'°';
  detail.querySelector('[data-dump-bed]').setAttribute('transform','rotate('+(-S.angle)+' 68 90)');
  detail.querySelector('[data-dump-ram]').setAttribute('d',bedRam());
  detail.querySelector('[data-dump-position]').textContent=bedState();
  detail.querySelector('[data-dump-output]').textContent=S.angle+'°';
 }
 function fuelGraph(){
  const a=350,prev=S.litres-S.volume,y0=77-68*prev/a,y1=77-68*S.litres/a,c=S.volume<0?warnColor:baseColor,d='M0 '+y0+'H254L280 '+y1+'H400';
  return svg(line('M0 10H400M0 42H400M0 77H400','#293445',.9)+'<path d="'+d+'V88H0Z" fill="'+c+'" opacity=".10"/>'+line(d,c,2.5)+'<circle cx="397" cy="'+y1+'" r="3" fill="'+c+'" stroke="#fafafa"/>','0 0 400 88').replace('<svg ','<svg preserveAspectRatio="none" ');
 }
 function tyreArt(){
  const xs=[55,151,247,343];
  return svg(line('M48 75H351 M55 52V98M151 52V98M247 52V98M343 52V98','#465366',2)+xs.map((x,j)=>txt(x,79,'0'+(j+1),'#73859e',10)).join('')+S.press.map((n,k)=>{
   const x=xs[k>>1],y=k%2?109:41,c=n<70?warnColor:k===S.tyre?baseColor:'#40516a';
   return chooseArt('tyre',k,'Ось '+((k>>1)+1)+(k%2?' справа':' слева'),'<rect class="surface" x="'+(x-28)+'" y="'+(y-14)+'" width="56" height="28" rx="4" fill="'+(k===S.tyre?'#163365':'#151d29')+'" stroke="'+c+'"/>'+txt(x,y+4,fmt(n/10),n<70?warnColor:'#f0f3f9',13));
  }).join('')+txt(200,13,'ЛЕВАЯ СТОРОНА','#8392a5',9)+txt(200,143,'ПРАВАЯ СТОРОНА','#8392a5',9));
 }
 function axleArt(){
  return svg(line('M17 119H383','#34404f',1)+S.load.map((n,k)=>{
   const x=50+100*k,y=116-n*.62,limitY=116-S.limit[k]*.62,c=n>S.limit[k]?warnColor:k===S.ax?baseColor:'#43546b';
   return chooseArt('axis',k,'Ось '+(k+1),'<rect class="surface" x="'+(x-43)+'" y="2" width="86" height="145" rx="5" fill="transparent"/><rect x="'+(x-25)+'" y="'+y+'" width="50" height="'+(116-y)+'" rx="2" fill="'+c+'"/>'+line('M'+(x-32)+' '+limitY+'h64','#e1e9f2',1.5)+txt(x,17,fmt(n/10)+' т',n>S.limit[k]?warnColor:'white',13)+txt(x,139,'Ось '+(k+1),k===S.ax?'#7ea5ff':'#a0b0c5',12));
  }).join(''));
 }
 function cabinArt(){
  const b=S.belt?baseColor:warnColor,l=S.light?'#9dbaff':'#465465';
  return svg(chooseArt('belt',0,'Ремень',line('M40 118V90Q40 65 93 65T146 90V118M56 115H132','#748aa6',3)+'<circle cx="93" cy="47" r="16" stroke="#748aa6" stroke-width="2" fill="none"/>'+line(S.belt?'M54 57L140 118':'M54 57L67 72',b,4)+txt(93,143,'РЕМЕНЬ',S.belt?'#829eff':warnColor,10)+'<rect class="surface" x="10" y="10" width="169" height="145" rx="6" fill="transparent"/>')+line('M200 12V143','#293440',1)+chooseArt('light',0,'Фары',line('M294 40Q360 75 294 110H277V40Z',l,3)+[48,65,82,99].map(y=>line('M230 '+(y+10)+'L266 '+y,l,2)).join('')+txt(295,143,'БЛИЖНИЙ СВЕТ',l,10)+'<rect class="surface" x="221" y="10" width="169" height="145" rx="6" fill="transparent"/>'));
 }
 function change(key,k=0){
  if(key==='bed'){previewBed(k,true);return;}
  if(key==='fuel'){const d=S.qty*k;if(S.litres+d>350||S.litres+d<0)return;S.litres+=d;S.volume=d;record((d<0?'Слив ':'Заправка ')+Math.abs(d)+' л');}
  if(key==='tyre')S.tyre=k;
  if(key==='pressure'){const j=S.tyre;S.press[j]=S.press[j]<70?(j<4?82:85):56;record('Ось '+((j>>1)+1)+(j%2?' справа':' слева')+' · '+fmt(S.press[j]/10)+' бар');}
  if(key==='axis')S.ax=k;
  if(key==='cargo'){const j=S.ax,v=S.load[j]+10*k;if(S.angle||v<minLoad[j]||v>140)return;S.load[j]=v;record('Ось '+(j+1)+' · '+fmt(v/10)+' т'+(v>S.limit[j]?' · перегруз':''));}
  if(key==='belt'){S.belt=!S.belt;record(S.belt?'Ремень пристёгнут':'Ремень отстёгнут');}
  if(key==='light'){S.light=!S.light;record(S.light?'Фары включены':'Фары выключены');}
  if(key==='cam')S.cam=k;
  if(key==='alert'){S.alert=k;if(k===1)S.cam=3;if(k===2||k===3)S.cam=4;record(warnings[k]);if(k&&S.sound)beep();}
  if(key==='sound'){S.sound=!S.sound;if(S.sound)beep();record(S.sound?'Звуковые предупреждения включены':'Звуковые предупреждения отключены');}
  render();
 }
 function render(){
  const focus=detail.contains(document.activeElement)?document.activeElement.dataset.dumpKey:null;
  detail.dataset.dumpIndex=index;detail.innerHTML='<div class="view"></div><div class="tools"><div class="between"><h2>'+defs[index][0]+'</h2><small class="muted">ДЕМО</small></div></div>';
  const view=detail.firstElementChild,tools=detail.lastElementChild;
  const add=html=>view.insertAdjacentHTML('beforeend',html),info=html=>tools.insertAdjacentHTML('beforeend',html);
  const note=(s,w=false)=>info('<p class="dump-status '+(w?'warning':'')+'">'+s+'</p>');
  const group=()=>{const el=document.createElement('div');el.className='options';tools.append(el);return el};
  const button=(parent,label,key,k=0,o={})=>make(parent,label,()=>change(key,k),o);
  function range(label,lo,hi,value,unit,onInput,onChange){
   const el=document.createElement('label');el.className='dump-range';const name=document.createElement('span');name.textContent=label;const out=document.createElement('output');out.dataset.dumpOutput='';out.textContent=value+unit;const input=document.createElement('input');input.type='range';input.min=lo;input.max=hi;input.value=value;input.setAttribute('aria-label',label);input.style.setProperty('--position',(value-lo)/(hi-lo)*100+'%');
   input.oninput=()=>{out.textContent=input.value+unit;input.style.setProperty('--position',(+input.value-lo)/(hi-lo)*100+'%');onInput(+input.value);};input.onchange=()=>onChange?.(+input.value);el.append(name,out,input);tools.append(el);
  }
  if(index===0){
   add(kicker('ГИДРАВЛИЧЕСКАЯ СИСТЕМА')+'<div class="dump-display"><div class="dump-value" data-dump-angle>'+S.angle+'°</div><p class="muted">Наклон кузова</p></div><div class="dump-tech">'+bedArt()+'</div>');
   info(row('Положение','<span data-dump-position>'+bedState()+'</span>')+row('Последнее изменение',S.stamp||'—'));
   range('Наклон кузова',0,42,S.angle,'°',v=>previewBed(v),v=>previewBed(v,true));
   const g=group();button(g,'Поднять','bed',42,{primary:true,disabled:S.angle===42});button(g,'Опустить','bed',0,{disabled:S.angle===0});
  }else if(index===1){
   add(kicker('ТОПЛИВНЫЙ БАЛАНС')+val(S.litres+' л','Остаток в баке',S.volume<0)+'<div class="track"><div style="width:'+S.litres/350*100+'%"></div></div>'+fuelGraph()+'<div class="dump-foot"><span>−30 мин</span><span>Сейчас</span></div>');
   info(row('Бак 350 л',Math.round(S.litres/3.5)+' %')+row('Последняя операция',S.volume?(S.volume<0?'Слив ':'Заправка ')+Math.abs(S.volume)+' л':'—'));
   let up,down;range('Объём операции',1,150,S.qty,' л',v=>{S.qty=v;if(up)up.disabled=S.litres+v>350;if(down)down.disabled=v>S.litres;});
   const g=group();up=button(g,'Заправить','fuel',1,{primary:true,disabled:S.litres+S.qty>350});down=button(g,'Слив','fuel',-1,{disabled:S.qty>S.litres});
  }else if(index===2){
   const j=S.tyre,low=S.press[j]<70;
   add(kicker('ДАВЛЕНИЕ · ВОСЕМЬ КОЛЁС')+val(fmt(S.press[j]/10)+' бар','Ось '+((j>>1)+1)+(j%2?' · справа':' · слева'),low)+tyreArt());
   info(row('Давление',low?'Падение давления':'В норме')+row('Отклонение',low?(j<4?'−2,6 бар':'−2,9 бар'):'0 бар'));note('Выбери колесо на схеме.');
   button(group(),low?'Восстановить давление':'Снизить давление','pressure',0,{primary:true});
  }else if(index===3){
   const j=S.ax,total=S.load.reduce((x,y)=>x+y,0),bad=S.load[j]>S.limit[j];
   add(kicker('НАГРУЗКА · ЧЕТЫРЕ ОСИ')+val(fmt(S.load[j]/10)+' т','Ось '+(j+1)+' · предел '+fmt(S.limit[j]/10)+' т',bad)+axleArt());
   info(row('Масса груза / с машиной',fmt((total-104)/10)+' / '+fmt(total/10)+' т')+row(bad?'Перегруз':'Запас по оси',fmt(Math.abs(S.load[j]-S.limit[j])/10)+' т'));
   if(S.angle)make(group(),'Сначала опустите кузов →',()=>select(0),{primary:true});
   else{const g=group();button(g,'Добавить 1 т','cargo',1,{primary:true,disabled:S.load[j]>130});button(g,'Снять 1 т','cargo',-1,{disabled:S.load[j]-10<minLoad[j]});}
  }else if(index===4){
   add(kicker('СОСТОЯНИЕ ВОДИТЕЛЯ')+val(S.belt?'Пристёгнут':'Не пристёгнут','Ремень водителя',!S.belt)+'<div class="dump-tech">'+cabinArt()+'</div>');
   info(row('Ближний свет',S.light?'Включён':'Выключен'));
   const g=group();button(g,S.belt?'Отстегнуть ремень':'Пристегнуться','belt',0,{primary:true});button(g,S.light?'Выключить фары':'Включить фары','light',0,{pressed:S.light});
  }else{
   const source=S.cam<3?'9cc86e8b36390980.webp':'19479b3eb4baa428.webp',part=S.cam<3?S.cam:S.cam===3?(S.alert===1?1:0):S.alert===2?3:2;
   const cams=document.createElement('div');cams.className='dump-cams';view.append(cams);
   views.forEach((v,i)=>button(cams,v,'cam',i,{pressed:i===S.cam}));
   add('<div class="dump-camera" role="img" aria-label="Демонстрационный кадр: '+views[S.cam]+'" style="background-image:url(delta-monitor-ready/media/'+source+');background-position:'+(part%2?'100%':'0%')+' '+(part>1?'100%':'0%')+'"><div class="dump-osd"><span>CAM '+pad(S.cam+1)+' · ДЕМО</span><span data-dump-time>'+now()+'</span></div>'+((S.alert===1&&S.cam===3||S.alert>=2&&S.cam===4)?'<div class="dump-alert-box">'+warnings[S.alert]+'</div>':'')+'</div>');
   info(row('Обстановка',S.alert===1?'<span class="warning">Препятствие позади</span>':'Путь свободен')+row('Водитель',S.alert===2?'<span class="warning">Усталость</span>':S.alert===3?'<span class="warning">Отвлечение</span>':'Внимателен'));
   const g=group(),next=S.alert===0?1:S.alert===1?3:S.alert===3?2:0;
   button(g,['Снять тревогу','Препятствие','Усталость','Отвлечение'][next],'alert',next,{primary:true});button(g,S.sound?'Звук включён':'Включить звук','sound',0,{pressed:S.sound});
  }
  view.querySelectorAll('[data-art]').forEach(el=>{
   const invoke=()=>change(el.dataset.art,+el.dataset.k);el.onclick=invoke;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();invoke();}};
  });
  const alerts=[false,S.volume<0,S.press.some(n=>n<70),S.load.some((n,k)=>n>S.limit[k]),!S.belt,!!S.alert];
  pinLayer.querySelectorAll('.pin').forEach((p,k)=>{if(alerts[k])p.querySelector('span').style.borderColor=warnColor;else p.querySelector('span').style.removeProperty('border-color');});
  if(focus)Array.from(detail.querySelectorAll('[data-dump-key]')).find(el=>el.dataset.dumpKey===focus)?.focus({preventScroll:true});
 }
 function placePins(){
  if(!active)return;const p=fleet.profile;pinLayer.style.left=p.offsetLeft+'px';pinLayer.style.width=p.offsetWidth+'px';pinLayer.style.height=p.offsetHeight+'px';
 }
 function enter(e){
  if(active||fleet.current!==1)return;e.preventDefault();e.stopImmediatePropagation();
  active=true;main.classList.add('active','dump-active');panel.hidden=false;
  panel.innerHTML='<div class="bar"><button id="back">← К выбору техники</button><button id="history"><i></i>Журнал событий</button></div><nav id="sensors" aria-label="Датчики самосвала"></nav><div id="detail" aria-live="polite"></div>';
  detail=panel.querySelector('#detail');menu=panel.querySelector('#sensors');panel.querySelector('#back').onclick=()=>leave(true);panel.querySelector('#history').onclick=history;
  defs.forEach(([label,short],i)=>{const tab=make(menu,'',()=>select(i));tab.className='row';tab.setAttribute('aria-label',label);tab.innerHTML='<small>'+pad(i+1)+'</small>'+short;});
  pinLayer.replaceChildren();points.forEach(([x,y],i)=>{const pin=make(pinLayer,'',()=>select(i));pin.className='pin';pin.setAttribute('aria-label',defs[i][0]);pin.style.cssText='--x:'+x+'%;--y:'+y+'%';pin.innerHTML='<span>'+pad(i+1)+'</span>';});
  pinLayer.hidden=false;fleet.refresh();placePins();select(0,false);window.deltaLinked?.enter(1,pinLayer);
  clockTimer=setInterval(()=>{if(active&&index===5){const t=detail.querySelector('[data-dump-time]');if(t)t.textContent=now();}},1000);
  if(!e.detail)panel.querySelector('#back').focus({preventScroll:true});
 }
 function leave(focus=false){
  if(!active)return;active=false;clearInterval(clockTimer);clockTimer=null;pinLayer.hidden=true;if(dialog.open)dialog.close();panel.replaceChildren(...original);panel.hidden=true;main.classList.remove('active','dump-active');fleet.refresh();if(focus)start.focus({preventScroll:true});
 }
 window.deltaLinked?.register(1,{name:'Самосвал',titles:defs.map(d=>d[0]),read:()=>[S.angle+'°',[S.litres+' л',S.volume<0],[fmt(Math.min(...S.press)/10)+' бар',S.press.some(n=>n<70)],[fmt(S.load.reduce((a,b)=>a+b,0)/10)+' т',S.load.some((n,k)=>n>S.limit[k])],[S.belt?'Пристёгнут':'Без ремня',!S.belt],[S.alert?'Тревога':views[S.cam],!!S.alert]],select:i=>select(i),log:()=>log});
 start.addEventListener('click',enter,{capture:true});
 window.addEventListener('delta-fleet-profile-layout',placePins);
 window.addEventListener('delta-fleet-selection',e=>{if(e.detail.selected!==1)leave(false);});
 window.deltaDumpControl={ready:true,leave};
 fleet.refreshAvailability();
}
