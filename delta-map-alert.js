// The same artwork is used on the 3D wall and in the low-power canvas view.
export function fuelCard(){
 const canvas=document.createElement('canvas');
 canvas.width=1120;canvas.height=368;
 const g=canvas.getContext('2d');
 g.scale(2,2);
 g.fillStyle='#051326';g.fillRect(0,0,560,184);
 g.strokeStyle='#db536d';g.lineWidth=2;g.strokeRect(1,1,558,182);
 g.fillStyle='#ff5266';g.fillRect(0,0,7,184);
 function label(s,x,y,size,ink,max){
  g.font='bold '+size+'px "Exo 2",Arial,sans-serif';g.fillStyle=ink;g.fillText(s,x,y,max);
 }
 label('Караганда    /    № 047',25,39,26,'#bacde4',503);
 label('Возможный слив топлива',25,91,36,'white',509);
 label('−18 л',25,156,54,'#ff7381',155);
 label('за 3 минуты',191,152,28,'#edf5ff',177);
 g.beginPath();g.moveTo(388,119);g.lineTo(451,119);g.lineTo(475,151);g.lineTo(534,151);
 g.lineWidth=5;g.strokeStyle='#ff7381';g.stroke();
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
