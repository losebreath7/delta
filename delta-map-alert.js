// Shared incident data and artwork for the wall, desk and fallback canvas.
export const incident=Object.freeze({city:'Караганда',number:'№ 047',title:'Возможный слив топлива',before:218,after:200,minutes:3});
export function warning(c,x,y,r){
 c.save();c.translate(x,y);c.scale(r,r);
 c.lineJoin='round';c.lineCap='round';c.lineWidth=.13;c.strokeStyle='#ff7182';
 c.beginPath();c.moveTo(0,-.96);c.lineTo(.98,.77);c.lineTo(-.98,.77);c.closePath();
 c.fillStyle='#ff516629';c.fill();c.stroke();
 c.beginPath();c.moveTo(0,-.31);c.lineTo(0,.14);c.moveTo(0,.44);c.lineTo(0,.45);c.stroke();c.restore();
}
export function fuelCard(){
 const canvas=document.createElement('canvas');
 canvas.width=1120;canvas.height=368;
 const g=canvas.getContext('2d'),d=incident;
 g.scale(2,2);
 const bg=g.createLinearGradient(0,0,500,165);
 bg.addColorStop(0,'#2d162b');bg.addColorStop(.52,'#0b172c');bg.addColorStop(1,'#061223');
 g.beginPath();g.moveTo(2,2);g.lineTo(534,2);g.lineTo(558,26);g.lineTo(558,182);g.lineTo(26,182);g.lineTo(2,158);g.closePath();
 g.fillStyle=bg;g.fill();g.clip();g.lineWidth=3;g.strokeStyle='#6d87aa';g.stroke();
 g.fillStyle='#ff637c';g.fillRect(0,0,153,6);
 for(let i=0;i<5;i++)g.fillRect(166+i*9,0,4,6);
 function label(s,x,y,size,ink,max){
  g.font='bold '+size+'px "Exo 2",Arial,sans-serif';g.fillStyle=ink;g.fillText(s,x,y,max);
 }
 warning(g,39,35,16);
 label('ТРЕВОГА',68,43,23,'#ff8595',139);
 g.textAlign='right';label(d.city+'   /   '+d.number,529,43,24,'#c7def4',310);g.textAlign='left';
 label(d.title,24,94,37,'white',513);
 label('−'+(d.before-d.after)+' л',23,159,57,'#ff7388',157);
 label('за '+d.minutes+' минуты',190,155,27,'#deebff',172);
 for(let i=0;i<13;i++){
  const h=[40,39,40,40,39,36,28,21,14,10,10,10,10][i];
  g.fillStyle=i<5?'#5adfff':'#ff7182';g.fillRect(386+12*i,159-h,8,h);
 }
 return canvas;
}

export function alarmAt(x){
 const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
 const end=1-ease((x-.32)/.055);
 return {
  signal:ease((x-.096)/.014)*end,
  card:ease((x-.12)/.027)*end,
  waves:[(x-.104)/.075,(x-.148)/.075]
 };
}
