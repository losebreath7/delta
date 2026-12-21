// The scanner and the photo share one coordinate system. The contours are
// computed once per selected image, never on a pointer or animation frame.
const fleetArt=['car','dump','tractor','fridge','excavator','tank','diesel','wagon','horse'];
const fleetRatio=[16/9,1216/823,1216/823,1216/823,1.5,1.5,16/9,1.5,1.5];
const carProfile='M43 219L42 189L46 167Q65 147 116 142L205 133C235 126 261 99 298 98Q337 91 431 118L477 130L521 129L526 138L523 145L529 166L537 195L533 209L475 220C466 252 411 250 399 221L160 220C150 250 99 250 84 224L48 223Z';
const library=new Map();
function inspectPhoto(n){
 if(library.has(n))return library.get(n);
 const source=new Image();
 source.src='fleet/'+fleetArt[n]+'.webp';
 const job=source.decode().then(()=>{
  const diagram=document.createElement('canvas');
  const w=diagram.width=source.naturalWidth,h=diagram.height=source.naturalHeight;
  const ctx=diagram.getContext('2d',{willReadFrequently:true});
  ctx.save();
  if(n===0)ctx.clip(new Path2D(carProfile));
  ctx.drawImage(source,0,0);
  ctx.restore();
  const raw=ctx.getImageData(0,0,w,h),pixels=raw.data;
  const luma=new Uint8Array(w*h);
  for(let i=0,j=0;i<luma.length;i++,j+=4)
   luma[i]=(pixels[j]*2+pixels[j+1]*5+pixels[j+2])>>3;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const i=x+y*w,j=i*4;
   const edge=Math.abs(luma[i-1]-luma[i+1])+Math.abs(luma[i-w]-luma[i+w]);
   const line=Math.min(1,edge/86),f=luma[i]/255;
   const wire=(x%32===0||y%32===0)?.17:0;
   pixels[j]=16+line*93;
   pixels[j+1]=68+f*46+line*112;
   pixels[j+2]=185+f*70+line*70;
   pixels[j+3]=255*Math.min(1,Math.max(0,luma[i]-5)/110+line*1.6+wire*Math.min(f*3,1));
  }
  ctx.putImageData(raw,0,0);
  ctx.clearRect(0,0,w,1);ctx.clearRect(0,h-1,w,1);
  ctx.clearRect(0,0,1,h);ctx.clearRect(w-1,0,1,h);
  return diagram;
 });
 library.set(n,job);
 if(library.size>3)library.delete(library.keys().next().value);
 return job;
}
function attachScan(n,layer,load){
 inspectPhoto(n).then(image=>{
  if(!layer.isConnected)return;
  layer.width=image.width;layer.height=image.height;
  layer.getContext('2d').drawImage(image,0,0);
  load(image);
 }).catch(()=>library.delete(n));
}
// Pass vertical navigation back to the main site, keeping native horizontal
// gestures in the fleet strip and native scroll in the dialog.
function forward(dy){
 if(dy&&Number.isFinite(dy))parent.postMessage({type:'delta-hero-scroll',dy},location.origin);
}
function localScroll(event){
 return document.querySelector('dialog[open]') || event.target.closest?.('.fleet')&&Math.abs(event.deltaX)>Math.abs(event.deltaY);
}
addEventListener('wheel',e=>{
 if(e.ctrlKey||localScroll(e))return;
 e.preventDefault();
 forward(e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1));
},{passive:false});
let touch=null;
addEventListener('touchstart',e=>{
 touch=!localScroll(e)&&e.touches.length===1?e.touches[0]:null;
},{passive:true});
addEventListener('touchmove',e=>{
 if(!touch||e.touches.length!==1)return;
 const t=e.touches[0],dy=touch.clientY-t.clientY,dx=t.clientX-touch.clientX;
 touch=t;
 if(Math.abs(dx)>Math.abs(dy))return;
 if(e.cancelable)e.preventDefault();
 forward(dy);
},{passive:false});
addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.metaKey||e.altKey||e.ctrlKey||document.querySelector('dialog[open]'))return;
 const distance={PageDown:innerHeight*.9,PageUp:-innerHeight*.9,ArrowUp:-60,ArrowDown:60}[e.key];
 if(distance){e.preventDefault();forward(distance)}
});
