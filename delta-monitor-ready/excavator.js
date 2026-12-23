// The four panels share one simulated tank and the existing event log.
const excavatorPanel=(()=>{
 const m=machines[4], capacity=320, rates=[4.2,17.8,24.6]
 const names=['Набор грунта','Подъём','Разгрузка']
 const degrees=[38,75,125]
 const history=[238,237,236]
 const state={amount:40,angle:38,unloaded:false,record:true,zoom:false}
 const css=document.createElement('style')
 css.textContent=`
 #summary .exc .control{display:flex;gap:7px;margin:12px 0;flex-wrap:wrap}
 #summary .exc .control button{flex:1;padding:10px 6px;font-size:14px;min-height:40px}
 #summary .exc button[aria-pressed=true]{background:#214888;border-color:#629cff;color:white}
 #summary .exc button:disabled{opacity:.42;cursor:default}
 #summary .exc .views button[aria-pressed=true]{background:transparent}
 #summary .exc .camera{margin:9px 0;position:relative;overflow:hidden;border-radius:9px;aspect-ratio:16/9;width:100%;max-height:min(29dvh,310px);background:#101622}
 .exc .photo{position:absolute;inset:0;background-size:202% 202%;background-image:url("media/excavator-views.webp")}
 .exc .zoomed{transform:scale(1.7)}
 .exc input{display:block;width:100%;height:25px;accent-color:#578dff;cursor:pointer;margin:4px 0}
 #summary .exc .line{padding:8px 0}
 .exc .track{height:12px;background:#1a293e;border-radius:6px;overflow:hidden;margin:16px 0}
 .exc .track div{height:100%;background:#518dff}
 .exc .bars{display:flex;align-items:end;gap:8px;height:clamp(75px,14dvh,135px);margin:14px 0}
 #summary .exc .bars button{flex:1;align-self:stretch;display:flex;align-items:center;justify-content:end;flex-direction:column;gap:4px;padding:0 6px;border:0;background:transparent;color:#9daec4;font-size:13px}
 .exc .bars b{display:block;width:85%;background:#263b57;border-radius:4px 4px 0 0}
 .exc .bars [aria-pressed=true] b{background:#5089ff}
 #summary .exc .bars [aria-pressed=true]{color:#87baff}
 .exc .bars span{min-height:2.2em;line-height:1.1;display:grid;place-items:center}
 .exc .angle-art{display:block;width:100%;height:clamp(92px,17dvh,175px)}
 @media(max-width:820px),(max-height:650px){
  #summary .exc .line{padding:5px 0;font-size:13px}
  #summary .exc .camera{max-height:20dvh}
  #summary .exc .control{margin:6px 0;gap:4px}
  #summary .exc .control button{min-height:34px;font-size:12px;padding:6px 3px}
  #summary .exc h2{margin:4px 0 8px}
  #summary .exc .angle-art{height:12dvh}
 }
 `
 document.head.append(css)
 const record=msg=>events.unshift(time()+' · '+fleet[4]+' · '+msg)
 const format=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:1})
 const button=(label,action,index=0,pressed,disabled=false)=>
  `<button data-action="${action}" data-index="${index}" ${pressed==null?'':'aria-pressed="'+pressed+'"'} ${disabled?'disabled':''}>${label}</button>`
 const controls=html=>'<div class="control">'+html+'</div>'
 const range=(label,min,max,val,step=1)=>`<input type="range" min="${min}" max="${max}" step="${step}" value="${val}" aria-label="${label}">`
 const phase=d=>d<60?0:d<100?1:2
 function fuel(){
  const v=m.f[0],pct=Math.round(v/capacity*100)
  return `<div class="value">${v} л</div><svg aria-label="Изменение уровня топлива" viewBox="0 0 400 125" style="height:clamp(54px,9dvh,98px);width:100%;margin:0">${trend(history,capacity,m.delta<0?'#ff808c':'#559aff')}</svg><div class="track"><div style="width:${100*v/capacity}%;${m.delta<0?'background:#ff808c':''}"></div></div>`+
   row('Бак на 320 л',pct+' %')+row('Последнее изменение',m.delta?(m.delta>0?'Заправка +':'Слив −')+Math.abs(m.delta)+' л':'—')+
   row('Объём операции','<output>'+state.amount+' л</output>')+range('Объём операции в литрах',5,80,state.amount,5)+
   controls(button('Показать слив','fuel',-1,null,v<state.amount)+button('Заправить','fuel',1,null,v+state.amount>capacity))
 }
 function cameras(){
  const pos=['0% 0%','100% 0%','0% 100%','100% 100%'][m.cam]
  const captions=['Траншея и ковш','Самосвал','Подъездная дорога','Зона складирования']
  return '<div class="views">'+views.map((v,j)=>button(v,'cam',j,j===m.cam)).join('')+'</div>'+
   `<div class="camera"><div class="photo ${state.zoom?'zoomed':''}" role="img" aria-label="${captions[m.cam]}" style="background-position:${pos}"></div>
   <div class="osd"><span>CAM ${num(m.cam+1)}</span><span id="exc-clock">${clockFeed()}</span></div>
   <div class="osd rec"><span>${!state.record?'ПАУЗА':'<i></i> REC'}</span><span>${state.zoom?'×1.7':''}</span></div></div>`+
   row('В поле зрения',captions[m.cam])+controls(button(state.zoom?'Общий план':'Увеличить','zoom')+button(state.record?'Остановить запись':'Возобновить запись','record'))
 }
 function bucket(){
  const a=state.angle
  return `<div class="value"><output>${a}°</output></div>
  <svg class="angle-art" viewBox="0 0 380 155" aria-label="Положение ковша">
   <path d="M22 149H358 M190 60H55 M190 60V148" stroke="#43516a" stroke-dasharray="4 5"/>
   <path d="M190 60L274 6H325L209 73Z" stroke="#718aa9" stroke-width="2" fill="#19283c"/>
   <path d="M210 59L295 21" stroke="#9eb8d9" stroke-width="6"/>
   <path d="M108 60A82 82 0 0 0 272 60" fill="none" stroke="#31517b" stroke-dasharray="2 6" stroke-width="8"/>
   <g data-bucket transform="rotate(${38-a} 190 60)">
    <path d="M189 55Q221 91 175 117L110 124L126 113L151 67Z" fill="#183d77" stroke="#77aefe" stroke-width="2.5"/>
    <path d="M123 119L170 109Q191 103 189 80L171 68M141 110L159 76" fill="none" stroke="#649dea" stroke-width="2"/>
   </g><circle cx="190" cy="60" r="7" stroke="#accdff" fill="#284c7b" stroke-width="3"/>
  </svg>`+range('Угол ковша в градусах',38,125,a)+row('Положение','<output>'+names[phase(a)]+'</output>')+
   row('Циклов за смену','<output>'+m.cycles+'</output>')+controls(names.map((v,j)=>button(v,'angle',j,phase(a)===j)).join(''))
 }
 function flow(){
  const mins=Math.floor(m.f[0]*60/rates[m.power])
  return '<div class="value">'+format(rates[m.power])+' л/ч</div><div class="bars">'+modes.map((v,j)=>
   button(format(rates[j])+'<b style="height:'+rates[j]*2+'%"></b><span>'+v+'</span>','mode',j,m.power===j)).join('')+'</div>'+
   row('Остаток топлива',m.f[0]+' л')+row('Хватит примерно на',Math.floor(mins/60)+' ч '+mins%60+' мин')
 }
 function setAngle(d){
  state.angle=d
  if(d===125)state.unloaded=true
  if(d===38&&state.unloaded){m.cycles++;state.unloaded=false;record('Цикл завершён · '+m.cycles)}
 }
 setInterval(()=>{const el=document.getElementById('exc-clock');if(el)el.textContent=clockFeed()},1000)
 return (n,box,foot)=>{
  box.className='exc dplus'
  drawPanel(box,`<div class="row head"><span>${num(n+1)} / 04</span><button aria-label="Закрыть" class="round" onclick="showMenu()">×</button></div><h2>${rigs[4][n]}</h2>`+[fuel,cameras,bucket,flow][n]())
  foot.lastElementChild.textContent=rigs[4][(n+1)%4]+' →'
  const slider=box.querySelector('input')
  // Manual input takes priority over an unfinished preset animation.
  let manual=false
  if(slider)slider.oninput=()=>{
   const v=slider.valueAsNumber,out=box.querySelectorAll('output')
   if(n===0){
    state.amount=v;out[0].textContent=v+' л'
    box.querySelectorAll('[data-action="fuel"]').forEach(b=>{const next=m.f[0]+v*Number(b.dataset.index);b.disabled=next<0||next>capacity})
   }else{
    setAngle(v)
    out[0].textContent=v+'°';out[1].textContent=names[phase(v)];out[2].textContent=m.cycles
    let part=box.querySelector('[data-bucket]')
    if(!manual){const copy=part.cloneNode(true);part.replaceWith(copy);part=copy;manual=true}
    part.setAttribute('transform','rotate('+(38-v)+' 190 60)')
    box.querySelectorAll('[data-action="angle"]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.index===phase(v)))
   }
  }
  if(n===2)slider.onchange=()=>record('Угол ковша · '+state.angle+'°')
  for(const b of box.querySelectorAll('[data-action]'))b.onclick=()=>{
   const j=Number(b.dataset.index)
   switch(b.dataset.action){
    case 'fuel':m.delta=j*state.amount;m.f[0]+=m.delta;history.push(m.f[0]);if(history.length>10)history.shift();record((j>0?'Заправка ':'Слив ')+state.amount+' л');break
    case 'cam':m.cam=j;record('Камера · '+views[j]);break
    case 'zoom':state.zoom=!state.zoom;break
    case 'record':state.record=!state.record;record(state.record?'Запись возобновлена':'Запись остановлена');break
    case 'angle':setAngle(degrees[j]);record(names[j]+' · '+state.angle+'°');break
    case 'mode':m.power=j;record(modes[j]+' · '+format(rates[j])+' л/ч');break
   }
   paint3();fitPanels()
  }
 }
})()
