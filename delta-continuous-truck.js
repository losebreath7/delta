/* Overhead photo for the approved industries. The exit, original junction,
 * road morph, angle and benefits are exclusively rendered by the native scene. */
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=t=>t*t*(3-2*t);
export function continuousTruck(stage){
 const canvas=stage.querySelector('.delta-unified-truck');
 if(!canvas)return null;
 const ctx=canvas.getContext('2d',{alpha:true});
 const photo=new Image(),logo=new Image();
 photo.src=new URL('./assets/turn-044.avif',import.meta.url);
 logo.src=new URL('./assets/delta.svg',import.meta.url);
 let ready=false,badge=false,last='';
 photo.decode().then(()=>{ready=true;stage.dispatchEvent(new Event('delta-unified-ready'));}).catch(()=>{});
 logo.decode().then(()=>{badge=true;}).catch(()=>{});
 function paint(distance){
  if(!ready)return;
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h)return;
  const dp=Math.min(devicePixelRatio||1,1.45,Math.sqrt(2350000/(w*h)));
  const key=[w,h,dp,badge,distance>=44?44:distance.toFixed(3)].join(':');
  if(key===last)return;last=key;
  const pw=Math.round(w*dp),ph=Math.round(h*dp);
  if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}
  ctx.setTransform(dp,0,0,dp,0,0);ctx.clearRect(0,0,w,h);
  if(distance<=0)return;
  const ppm=Math.min(w*(w<h?.28:.17),h*.255)/16*(1-.21*smooth(clamp(distance/44)));
  const length=17.2*ppm/.952,depth=length*809/2880;
  ctx.save();
  ctx.translate(w/2-3.65*ppm,h/2+6*ppm);ctx.rotate(Math.PI/2);
  ctx.drawImage(photo,-length*.5,-depth*.525,length,depth);
  if(badge){
   const width=.31*length,height=width*82/421;
   ctx.drawImage(logo,(.392-.5)*length-width/2,-.02*depth-height/2,width,height);
  }
  ctx.restore();
 }
 return {get ready(){return ready},paint};
}
