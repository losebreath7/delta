// Demonstration values shared by the five locomotive instruments.
const locomotivePanel=(()=>{
 const m=machines[6],capacity=3500
 const modes=['Холостой ход','Рабочий режим','Высокая тяга']
 const cameras=['Путь','Кабина','Состав','Сбоку']
 const rates=[32,126,198],rpm=[380,740,980],temp=[65,78,86]
 const history=[92,108,124,126,126,126,126]
 const delta=[0,0]
 let mode=1,amount=150,recording=true,zoom=false
 const fmt=v=>v.toLocaleString('ru-RU')
 const log=msg=>events.unshift(time()+' · Тепловоз · '+msg)
 const style=document.createElement('style')
 style.textContent=`
 #summary .rail .line{padding:8px 0}
 #summary .rail .control{display:flex;gap:7px;margin:12px 0}
 #summary .rail .control button{flex:1;padding:9px 5px;font-size:14px;min-height:40px}
 #summary .rail .control button[aria-pressed=true]{background:#214888;border-color:#629cff;color:white}
 #summary .rail button:disabled{opacity:.42;cursor:default}
 #summary .rail .camera{margin:10px 0;position:relative;overflow:hidden;border-radius:9px;aspect-ratio:16/9;width:100%;max-height:min(29dvh,310px);background:#101622}
 .rail .scene-photo{position:absolute;inset:0;background-size:202% 202%;background-image:url("media/locomotive-views.webp")}
 .rail .zoomed{transform:scale(1.7)}
 .rail input{display:block;width:100%;height:24px;accent-color:#578dff;cursor:pointer;margin:4px 0}
 .rail .pair{display:flex;gap:10px;justify-content:space-between;margin:10px 0}
 .rail .pair>*{flex:1;min-width:0}
 #summary .rail .pair svg{display:block;width:100%;height:clamp(90px,16dvh,160px);margin:0}
 #summary .rail .tank{position:relative;isolation:isolate;overflow:hidden;padding:15px 6px;border-radius:10px;background:#0e1725;border:1px solid #354560;color:white;font-size:14px}
 #summary .rail .tank[aria-pressed=true]{border-color:#77aaff}
 .rail .tank i{position:absolute;inset:auto 0 0;background:#234b89;z-index:-1}
 .rail .tank b{display:block;font:500 clamp(20px,1.8vw,32px) Exo;margin:5px 0}
 .rail .fault{color:#ff9098}
 .rail .screen{border:1px solid #304662;border-radius:10px;background:#0d1521;padding:12px 16px}
 #summary .rail .screen strong{color:#87beff;font:500 19px Exo,sans-serif}
 .rail .screen .line:last-child{border:0}
 @media(max-width:820px),(max-height:680px){
 #summary .rail .line{padding:5px 0;font-size:13px}
 #summary .rail .control{margin:6px 0;gap:4px}
 #summary .rail .control button{min-height:34px;font-size:12px;padding:6px 3px}
 #summary .rail .camera{max-height:20dvh}
 #summary .rail h2{margin:4px 0 8px}
 #summary .rail .pair{margin:5px 0}
 #summary .rail .tank{padding:6px 3px;font-size:12px}
 #summary .rail .pair svg{height:12dvh}
 .rail .screen{padding:7px 10px}
 }
 `
 document.head.append(style)
 const button=(title,key,j=0,on,cls='')=>`<button class="${cls}" data-key="${key}" data-j="${j}" ${on==null?'':'aria-pressed="'+on+'"'}>${title}</button>`
 const group=html=>'<div class="control">'+html+'</div>'
 const modesUI=()=>group(modes.map((v,j)=>button(v,'mode',j,mode===j)).join(''))
 const total=()=>m.tanks[0]+m.tanks[1]
 const degrees=()=>m.warning?106:temp[mode]
 const hours=()=>{const min=Math.floor(total()*60/rates[mode]);return Math.floor(min/60)+' ч '+min%60+' мин'}
 function dial(value,max,label,alarm=false){
  const color=alarm?'#ff808c':'#619cff'
  return `<svg viewBox="0 0 180 120" role="img" aria-label="${value} ${label}">
   <path d="M18 94a72 72 0 0 1 144 0" fill="none" stroke="#1b2b42" stroke-width="9"/>
   <path d="M18 94a72 72 0 0 1 144 0" fill="none" stroke="${color}" stroke-width="9" stroke-dasharray="${226*value/max} 227"/>
   <g transform="rotate(${180*value/max} 90 94)"><path d="M26 94H41" stroke="white" stroke-width="3"/></g>
   <text x="90" y="85" fill="${alarm?color:'white'}" font-size="33" text-anchor="middle">${value}</text>
   <text x="90" y="111" fill="#abc0dd" font-size="14" text-anchor="middle">${label}</text></svg>`
 }
 function can(){
  return '<div class="pair">'+dial(rpm[mode],1200,'об/мин')+dial(degrees(),120,'°C',m.warning)+'</div>'+
   row('Охлаждающая жидкость',m.warning?'<span class="fault">Перегрев</span>':'В норме')+
   row('Расход топлива',rates[mode]+' л/ч')+modesUI()
 }
 function fuel(){
  const tanks=m.tanks.map((v,j)=>button(`<i style="height:${v/35}%;${delta[j]<0?'background:#783841':''}"></i>Бак № ${j+1}<b>${fmt(v)} л</b>${Math.round(v/35)} %`,'tank',j,m.tank===j,'tank')).join('')
  const d=delta[m.tank]
  return '<div class="pair">'+tanks+'</div>'+row('В двух баках',fmt(total())+' л')+
   row('Бак № '+(m.tank+1)+' · операция',d?(d<0?'Слив −':'Заправка +')+Math.abs(d)+' л':'—')+
   row('Объём операции','<output>'+amount+' л</output>')+
   `<input type="range" min="10" max="500" step="10" value="${amount}" aria-label="Объём операции в литрах">`+
   group(button('Показать слив','fuel',-1)+button('Заправить','fuel',1))
 }
 function flow(){
  return '<div class="value">'+rates[mode]+' л/ч</div><svg viewBox="0 0 400 125" aria-label="Изменение расхода">'+trend(history,235,'#609aff')+'</svg>'+
   row('Остаток топлива',fmt(total())+' л')+row('Хватит примерно на',hours())+modesUI()
 }
 function dashboard(){
  const alerts=delta.flatMap((v,j)=>v<0?['Слив из бака № '+(j+1)+' · '+(-v)+' л']:[])
  if(m.warning)alerts.unshift('Перегрев охлаждающей жидкости')
  return '<div class="screen"><strong>'+modes[mode]+'</strong>'+
   row('Обороты двигателя',rpm[mode]+' об/мин')+row('Температура',degrees()+' °C')+
   row('Топливо',fmt(total())+' л')+row('Расход',rates[mode]+' л/ч')+'</div>'+
   (alerts.length?alerts.map(a=>'<div class="row line fault">'+a+'</div>').join(''):row('Состояние','В норме'))+
   group(button(m.warning?'Вернуть температуру в норму':'Показать перегрев','warn')+(m.loss?button('К бакам','inspect'):''))
 }
 function camera(){
  const pos=['0% 0%','100% 0%','0% 100%','100% 100%'][m.cam]
  const captions=['Путь впереди','Кабина машиниста','Сцепка с вагоном','Боковой обзор']
  return '<div class="views">'+cameras.map((v,j)=>button(v,'cam',j,j===m.cam)).join('')+'</div>'+
   `<div class="camera"><div class="scene-photo ${zoom?'zoomed':''}" role="img" aria-label="${captions[m.cam]}" style="background-position:${pos}"></div>
   <div class="osd"><span>CAM ${num(m.cam+1)}</span><span id="railClock">${clockFeed()}</span></div>
   <div class="osd rec"><span>${recording?'<i></i> REC':'ПАУЗА'}</span><span>${zoom?'×1.7':''}</span></div></div>`+
   row('В поле зрения',captions[m.cam])+group(button(zoom?'Общий план':'Увеличить','zoom')+button(recording?'Остановить запись':'Возобновить запись','record'))
 }
 setInterval(()=>{const el=document.getElementById('railClock');if(el)el.textContent=clockFeed()},1000)
 return (n,box,foot)=>{
  box.className='rail dplus'
  drawPanel(box,`<div class="row head"><span>${num(n+1)} / 05</span><button aria-label="Закрыть" class="round" onclick="showMenu()">×</button></div><h2>${rigs[6][n]}</h2>`+[can,fuel,flow,dashboard,camera][n]())
  foot.lastElementChild.textContent=rigs[6][(n+1)%5]+' →'
  const slider=box.querySelector('input')
  if(slider){
   slider.oninput=()=>{
    amount=slider.valueAsNumber
    box.querySelector('output').textContent=amount+' л'
    box.querySelectorAll('[data-key="fuel"]').forEach(b=>{const next=m.tanks[m.tank]+amount*Number(b.dataset.j);b.disabled=next<0||next>capacity})
   }
   slider.oninput()
  }
  for(const b of box.querySelectorAll('[data-key]'))b.onclick=()=>{
   const j=Number(b.dataset.j)
   switch(b.dataset.key){
    case 'mode':if(mode===j)return;mode=j;history.push(rates[mode]);history.shift();log(modes[j]+' · '+rates[j]+' л/ч');break
    case 'tank':m.tank=j;break
    case 'fuel':delta[m.tank]=j*amount;m.tanks[m.tank]+=delta[m.tank];m.loss=delta.some(v=>v<0);log('Бак № '+(m.tank+1)+(j<0?' · слив ':' · заправка ')+amount+' л');break
    case 'inspect':m.tank=delta.findIndex(v=>v<0);go3(1);return
    case 'warn':m.warning=!m.warning;log(m.warning?'Перегрев охлаждающей жидкости':'Температура в норме');break
    case 'cam':m.cam=j;log('Камера · '+cameras[j]);break
    case 'zoom':zoom=!zoom;break
    case 'record':recording=!recording;log(recording?'Запись возобновлена':'Запись остановлена');break
   }
   paint3();fitPanels()
  }
 }
})()
