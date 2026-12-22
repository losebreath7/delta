// The same artwork is used on the 3D wall and in the low-power canvas view.
export function fuelCard(){
 const canvas=document.createElement('canvas');
 canvas.width=1120;canvas.height=368;
 const g=canvas.getContext('2d');
 g.scale(2,2);
 g.beginPath();g.roundRect(2,2,556,180,16);
 g.fillStyle='#08192c';g.fill();
 g.lineWidth=3;g.strokeStyle='#ff626c';g.stroke();
 g.fillStyle='#ff5763';g.beginPath();g.arc(42,44,19,0,Math.PI*2);g.fill();
 function label(value,x,y,font,color){
  g.font=font+'px Arial, sans-serif';g.fillStyle=color;g.fillText(value,x,y,532-x);
 }
 label('!',37,55,'bold 30','#fff');
 label('Возможный слив топлива',78,56,'bold 35','#fff');
 label('Объект № 047  ·  Караганда',26,106,'31','#c5dcf4');
 label('−18 л за 3 минуты',26,157,'bold 36','#ff7b82');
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
