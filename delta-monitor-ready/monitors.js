// Simulated instruments. Keep readings when navigating between objects.
const monitors=(()=>{
 const fridge=machines[3], tank=machines[5], wagon=machines[7], horse=machines[8]
 const cold={temp:3.4,humidity:74,fuel:10,doors:[false,false],light:false}
 const temps=[39,41,38,40,41,42,39,40]
 const bearings=temps.slice()
 const cargoPath=[[64,104],[158,79],[238,90],[354,39]]
 const paddock=[[74,108],[172,47],[242,76],[344,35]]
 const stations=[[42,113],[199,74],[354,36]]
 let bearing=5,pressure=5,tonnes=15,volume=500,temperature=18.6,zone=true
 const fmt=v=>v.toLocaleString('ru-RU',{maximumFractionDigits:1})
 const open=()=>cold.doors.some(Boolean)
 const hot=()=>cold.temp<2||cold.temp>6
 const wet=()=>cold.humidity<65||cold.humidity>80
 const outside=()=>horse.point===3
 function alerts(i){
  if(i===3)return [fridge.delta<0,hot(),wet(),false,open(),fridge.away]
  if(i===5)return [tank.litres===0,false,false,tank.lid,false]
  if(i===7)return [false,bearings.includes(96),pressure<4,wagon.weight>68]
  return [outside()&&zone]
 }
 const mark=(v,bad=false)=>`<span class="${bad?'alarm':'ok'}">${v}</span>`
 const value=(v,bad=false)=>`<div class="value ${bad?'alarm':''}">${v}</div>`
 const photo=(id,alt,inside='')=>`<div role="img" aria-label="${alt}" class="photo" style="background-position:${id%2*100}% ${id>1?100:0}%">${inside}</div>`
 const meter=(v,limit)=>`<div class="meter ${v>limit?'over':''}"><span style="width:${Math.min(100,v/limit*100)}%"></span></div>`
 const svg=(g,cls='')=>`<svg class="${cls}" viewBox="0 0 400 150" aria-hidden="true">${g}</svg>`
 const axis=(v,max)=>svg(trend(v,max,'#669aff'))
 const record=(i,msg)=>events.unshift(time()+' · '+fleet[i]+' · '+msg)
 function route(points,j,fence=false){
  const [x,y]=points[j],line=points.map(p=>p.join(',')).join(' ')
  return svg(`<defs><pattern id="teleGrid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="#1b3049"/></pattern></defs>
  <rect width="400" height="150" fill="url(#teleGrid)"/>
  <path d="M0 49L110 0M0 132L163 150M202 0L216 37L268 52L308 150M400 87L301 115" stroke="#24374c" stroke-width="6" fill="none"/>
  ${fence?'<path d="M24 28L254 13L281 112L51 137Z" stroke="#689fff" fill="#3972ed22" stroke-dasharray="6 4"/>':''}
  <polyline points="${line}" stroke="#58708c" stroke-width="3" stroke-dasharray="5 5" fill="none"/>
  <polyline points="${points.slice(0,j+1).map(p=>p.join(',')).join(' ')}" stroke="#5197ff" stroke-width="4" fill="none"/>
  ${points.map(([a,b],k)=>`<circle cx="${a}" cy="${b}" r="5" fill="#89adcf"/><text x="${a}" y="${b-16}" fill="#b5c9e6" font-family="Exo" font-size="13" text-anchor="middle">${points===stations?stops[k]:num(k+1)}</text>`).join('')}
  <g transform="translate(${x} ${y})" fill="${fence&&j===3?'#ff808c':'#559aff'}"><circle r="15" opacity=".28"/><circle r="7" stroke="white" stroke-width="2"/></g>`,'route')
 }
 function render(i,n,box,foot){
  box.className='monitor dplus'
  const handlers=[],ranges=[]
  function button(text,run,pressed=null,cls='',disabled=false){
   const id=handlers.push(run)-1
   return `<button class="action ${cls}" data-id="${id}" ${pressed===null?'':'aria-pressed="'+pressed+'"'} ${disabled?'disabled':''}>${text}</button>`
  }
  const group=(...items)=>'<div class="buttons">'+items.join('')+'</div>'
  const main=(text,run)=>button(text,run,null,'primary')
  const go=(text,k)=>button(text,()=>{go3(k);return false})
  function slider(label,v,min,max,step,unit,apply){
   const id=ranges.push({apply,unit})-1
   return row(label,'<output>'+fmt(v)+' '+unit+'</output>')+`<input class="amount" data-range="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${v}" aria-label="${label}">`
  }
  function transfer(v,cap,amount,labels,apply){
   return group(...[-1,1].map((sign,k)=>button(labels[k],()=>apply(sign*amount),null,k?'primary':'',v+sign*amount<0||v+sign*amount>cap)))
  }
  function cargo(){
   const f=fridge
   if(n===0)return value(f.f[0]+' л')+meter(f.f[0],90)+row('Бак на 90 л',Math.round(f.f[0]/.9)+' %')+
    row('Последняя операция',f.delta?mark((f.delta<0?'Слив −':'Заправка +')+Math.abs(f.delta)+' л',f.delta<0):'—')+
    slider('Объём операции',cold.fuel,1,30,1,'л',v=>{cold.fuel=v})+
    transfer(f.f[0],90,cold.fuel,['Показать слив','Заправить'],d=>{f.f[0]+=d;f.delta=d;return (d<0?'Слив ':'Заправка ')+Math.abs(d)+' л'})
   if(n===1||n===2){
    const t=n===1,key=t?'temp':'humidity',v=cold[key],unit=t?'°C':'%',bad=t?hot():wet()
    const change=x=>{cold[key]=x;return rigs[i][n]+' · '+fmt(x)+' '+unit+( (t?hot():wet())?' · вне диапазона':'')}
    return value(fmt(v)+' '+unit,bad)+axis([...(t?[3.5,3.2,3.3,3.4]:[71,73,74,74]),v],t?12:100)+
     row('Заданный диапазон',t?'+2…+6 °C':'65–80 %')+row('Грузовой отсек',mark(bad?'Вне диапазона':'В норме',bad))+
     slider('Показание датчика',v,t?0:40,t?12:100,t ? .1 : 1,unit,change)+group(main(bad?'Вернуть в норму':'Показать превышение',()=>change(bad?(t?3.4:74):(t?8.2:92))),go('К дверям',4))
   }
   if(n===3||n===4){
    const lit=cold.light||open()
    const leaves=cold.doors.map((v,k)=>v?'':'<span class="doorleaf '+(k?'right':'')+'"></span>').join('')
    const shot=photo(0,'Грузовой отсек',n===4?leaves:lit?'':'<div style="position:absolute;inset:0;background:#020916de"></div>')
    if(n===3)return shot+row('Освещённость',lit?'320 лк':'2 лк')+row('Режим',cold.light?'Постоянный':open()?'Включён от двери':'Автоматический')+
     group(main(cold.light?'Автоматический свет':'Включить постоянно',()=>{cold.light=!cold.light;return cold.light?'Свет включён постоянно':'Автоматический свет'}),go('К дверям',4))
    return shot+row('Двери',mark(open()?'Открыты':'Закрыты',open()))+row('Освещение',lit?'Включено':'Выключено')+
     row('Климат',fmt(cold.temp)+' °C · '+cold.humidity+' %')+
     group(...['Левая','Правая'].map((side,k)=>button(side+' · '+(cold.doors[k]?'закрыть':'открыть'),()=>{
      const wasOpen=open();cold.doors[k]=!cold.doors[k];f.when=time()
      if(wasOpen!==open()){cold.temp=open()?8.2:3.4;cold.humidity=open()?92:74}
      return side+' дверь '+(cold.doors[k]?'открыта':'закрыта')+' · '+fmt(cold.temp)+' °C · '+cold.humidity+' %'
     },cold.doors[k])))+group(go('Температура',1),go('Влажность',2))
   }
   return route(cargoPath,f.away?3:2,true)+row('Груз',mark(f.away?'Вне геозоны':'В геозоне',f.away))+row('Координаты',f.away?'43,2641° · 77,0421°':'43,2389° · 76,8897°')+
    group(main(f.away?'Вернуться в зону':'Выехать из зоны',()=>{f.away=!f.away;return f.away?'Груз покинул зону':'Груз вернулся в зону'}))
  }
  function storage(){
   const m=tank
   if(n<2){
    const fill=m.litres/20000
    const level=svg(`<defs><clipPath id="cistern"><rect x="44" y="23" width="312" height="110" rx="50"/></clipPath></defs>
     <rect x="44" y="23" width="312" height="110" rx="50" fill="#13243b" stroke="#7192b7" stroke-width="2"/>
     <rect clip-path="url(#cistern)" x="44" y="${133-fill*110}" width="312" height="110" fill="#285ab9"/>
     <text x="200" y="88" text-anchor="middle" fill="white" font-size="29" font-family="Exo">${Math.round(fill*100)} %</text>`)
    const body=n===0?value(fmt(m.litres)+' л')+level+row('Свободно из 20 000 л',fmt(20000-m.litres)+' л'):
     value((m.in>=m.out?'+':'')+fmt(m.in-m.out)+' л')+row('На начало суток',fmt(m.litres-m.in+m.out)+' л')+row('Принято',fmt(m.in)+' л')+row('Выдано',fmt(m.out)+' л')+row('Сейчас',fmt(m.litres)+' л')
    return body+slider('Объём операции',volume,100,2000,100,'л',v=>{volume=v})+
     transfer(m.litres,20000,volume,['Выдать','Принять'],d=>{m.litres+=d;m[d>0?'in':'out']+=Math.abs(d);return (d>0?'Принято ':'Выдано ')+fmt(Math.abs(d))+' л'})+
     group(go(n?'Уровень топлива':'Баланс за сутки',1-n),go('Насос',4))
   }
   if(n===2){
    const change=v=>{temperature=v;return 'Температура · '+fmt(v)+' °C'}
    return value(fmt(temperature)+' °C')+axis([18.6,18.6,18.6,(temperature+18.6)/2,temperature],42)+
     row('Расчётная плотность',fmt(833-(temperature-18.6)*.7)+' кг/м³')+
     slider('Температура топлива',temperature,5,40,.1,'°C',change)+group(button('Охладить',()=>change(8.6)),button('Исходная',()=>change(18.6)),button('Нагреть',()=>change(28.6)))
   }
   if(n===3)return value(m.lid?'Открыт':'Закрыт',m.lid)+svg(`<path d="M25 136Q50 91 135 88V71H265V88Q350 91 375 136Z" stroke="#719bc9" fill="#132138" stroke-width="3"/><g transform="rotate(${m.lid?-27:0} 135 65)"><rect x="127" y="55" width="146" height="13" rx="6" fill="${m.lid?'#fc8892':'#70adff'}"/><path d="M178 55V44H222V55" stroke="#7ea7d7" fill="none" stroke-width="4"/></g><circle cx="135" cy="65" r="7" fill="white"/>`)+
    row('Датчик люка',m.lid?'Разомкнут':'Замкнут')+row('Последнее изменение',m.stamp)+group(main(m.lid?'Закрыть люк':'Открыть люк',()=>{m.lid=!m.lid;m.stamp=time();return m.lid?'Люк открыт':'Люк закрыт'}))
   return svg(`<path d="M25 57H150V93H25M250 57H375V93H250" stroke="#516781" fill="#122036" stroke-width="2"/>
    <path d="M25 75H375" stroke="#619eff" stroke-width="3" stroke-dasharray="14 12" opacity="${m.on?1:0}" class="${m.on?'flowing':''}"/>
    <circle cx="200" cy="75" r="60" fill="#0d1929" stroke="#58799c" stroke-width="3"/>
    <g class="${m.on?'rotating':''}">${Array.from({length:6},(_,k)=>`<path d="M200 65Q180 40 206 25Q227 41 207 66Z" transform="rotate(${k*60} 200 75)" fill="${m.on?'#569aff':'#465b73'}"/>`).join('')}</g>
    <circle cx="200" cy="75" r="8" fill="#afc7e4"/>`)+row('Насос',mark(m.on?'Работает':'Остановлен'))+row('Наработка за сутки','<b class="pumpclock">'+elapsed(m)+'</b>')+
    row('Выдано за сутки',fmt(m.out)+' л')+group(main(m.on?'Остановить':'Запустить',()=>{
     const now=Date.now();if(m.on)m.total+=Math.floor((now-m.start)/1000);else m.start=now
     m.on=!m.on;return m.on?'Насос запущен':'Насос остановлен'
    }),go('Приём и выдача',1))
  }
  function train(){
   const m=wagon
   if(n===0){
    const move=j=>{m.station=j;return 'Станция · '+stops[j]}
    return route(stations,m.station)+row('Текущая станция',stops[m.station])+row('Остановка',(m.station+1)+' из 3')+
     group(...stops.map((s,k)=>button(s,()=>move(k),k===m.station)))+group(main(m.station===2?'К началу маршрута':'Следующая станция',()=>move((m.station+1)%3)))
   }
   if(n===1){
    const alarm=bearings[bearing]===96
    return svg(`<rect x="17" y="46" width="366" height="58" rx="10" fill="#112239" stroke="#526982" stroke-width="2"/>
     ${[50,150,250,350].map((x,j)=>`<path d="M${x} 23V127" stroke="#7186a1" stroke-width="4"/>`+[0,1].map(side=>{
      const k=j*2+side,y=side?123:27
      return `<rect x="${x-29}" y="${y-17}" width="58" height="34" rx="9" stroke="${k===bearing?'#bedbff':'#446188'}" stroke-width="2" fill="${bearings[k]===96?'#a83846':k===bearing?'#275fc1':'#162a42'}"/><text x="${x}" y="${y+6}" fill="white" text-anchor="middle" font-family="Exo" font-size="17">${num(k+1)}</text>`
     }).join('')).join('')}`)+'<div class="sensors">'+[0,2,4,6,1,3,5,7].map(k=>button('<small>№ '+(k+1)+'</small>'+bearings[k]+' °C',()=>{bearing=k},k===bearing,bearings[k]===96?'alarm':'')).join('')+'</div>'+
     row('Букса № '+(bearing+1),mark(alarm?'Перегрев':'В норме',alarm))+row('Максимум по вагону',Math.max(...bearings)+' °C')+
     group(main(alarm?'Охладить буксу':'Показать перегрев',()=>{bearings[bearing]=alarm?temps[bearing]:96;return 'Букса № '+(bearing+1)+(alarm?' · температура в норме':' · перегрев')}))
   }
   if(n===2){
    const change=v=>{pressure=v;return 'Тормозная магистраль · '+fmt(v)+' бар'}
    return value(fmt(pressure)+' бар',pressure<4)+axis([5,5,5,5,(5+pressure)/2,pressure],6)+row('Давление',mark(pressure<4?'Падение давления':'В норме',pressure<4))+
     slider('Тормозная магистраль',pressure,2,5,.1,'бар',change)+group(button('Показать падение',()=>change(3.1)),button('Восстановить',()=>change(5)))
   }
   const v=m.weight
   return value(fmt(v)+' т',v>68)+meter(v,68)+row('Загрузка',fmt(v/68*100)+' %')+row('Грузоподъёмность','68 т')+row(v>68?'Перегруз':'Можно загрузить',mark(fmt(Math.abs(68-v))+' т',v>68))+
    slider('Масса партии',tonnes,.1,20,.1,'т',v=>{tonnes=v})+
    group(...[-1,1].map(d=>button(d<0?'Выгрузить':'Загрузить',()=>{m.weight=Math.round((v+d*tonnes)*10)/10;return (d<0?'Выгружено ':'Загружено ')+fmt(tonnes)+' т'+(m.weight>68?' · перегруз':'')},null,'',d<0?v<tonnes:v>=68)))+
    (v>68?group(main('Снять перегруз',()=>{m.weight=68;return 'Перегруз устранён'})):'')
  }
  function collar(){
   const m=horse
   const move=k=>{m.point=k;m.stamp=time();return 'GPS · '+locations[k]+(k===3&&zone?' · выход за границу выпаса':'')}
   const toggle=button(zone?'Контроль включён':'Контроль выключен',()=>{
    zone=!zone
    return zone?'Контроль зоны включён':'Контроль зоны отключён'
   },zone,'zone-toggle')
   const status=mark(outside()?'За границей':'Внутри зоны',outside()&&zone)
   const points=paddock.map((_,k)=>button(num(k+1),()=>move(k),k===m.point)).join('')
   return '<div class="collar">'+route(paddock,m.point,zone)+
    '<div class="waypoints" role="group" aria-label="Точки маршрута"><span>Маршрут</span>'+points+'</div>'+
    row('Координаты',locations[m.point])+row('Последний сигнал GPS',m.stamp)+
    row('Зона выпаса',status)+group(toggle,button(outside()?'Вернуть в зону':'Показать выход',()=>move(outside()?0:3)))+
    group(main('Обновить координаты',()=>move((m.point+1)%4)))+'</div>'

  }
  const body=({3:cargo,5:storage,7:train,8:collar})[i]()
  const titles=rigs[i]
  if(i===8){
   drawPanel(box,'<div class="row collar-title"><h2>GPS-ошейник</h2><button aria-label="К выбору объекта" class="round" onclick="exitScanner()">×</button></div>'+body)
  }else drawPanel(box,`<div class="row head"><span>${num(n+1)} / ${num(titles.length)}</span><button aria-label="Закрыть" class="round" onclick="showMenu()">×</button></div><h2>${titles[n]}</h2>`+body)
  foot.lastElementChild.textContent=titles[(n+1)%titles.length]+' →'
  const finish=msg=>{if(msg===false)return;if(msg)record(i,msg);paint3();fitPanels()}
  box.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>finish(handlers[b.dataset.id]()))
  box.querySelectorAll('input[data-range]').forEach(input=>{
   const {apply,unit}=ranges[input.dataset.range]
   input.oninput=()=>{box.querySelector('output').textContent=fmt(input.valueAsNumber)+' '+unit}
   input.onchange=()=>{
    finish(apply(input.valueAsNumber))
    const next=box.querySelector('input')
    next?.focus({preventScroll:true})
   }
  })
 }
 return {alerts,render}
})()
