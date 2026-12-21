/*
 * Photographic industry plates use the same metre-to-pixel projection as
 * the road renderer. The real road and truck remain visible in the gap;
 * titles and photos travel together, including the last plate's exit.
 */
const order=['marine','car-finance','taxi','equipment-rental','quarry','freight','agriculture','municipal','rail','special-cargo','private','energy','emergency','insurance','livestock'];
const photos={
 marine:'delta-route/port-and-leasing.webp',
 'car-finance':'car-finance.webp',taxi:'taxi.webp','equipment-rental':'equipment-rental.webp',
 quarry:'quarry.webp',freight:'freight.webp',municipal:'municipal.webp',rail:'rail.webp',
 'special-cargo':'special-cargo.webp',private:'private.webp',
};
const liveWorld=new Set(['marine','car-finance']);
const atlas={energy:0,emergency:1,insurance:2,livestock:3};
const asset=name=>new URL(`./assets/${name}`,import.meta.url).href;
const step=112,first=83,origin=first-step/2,lastStop=first+step*14+44;

export function createSectorPanels(stage,labels){
 const track=stage.querySelector('.delta-sector-track');
 if(!track||!labels.length)return null;
 const images=new Map(),plates=new Map();
 let layout='',prefetched=-2;
 function load(src){
  if(images.has(src))return images.get(src);
  const image=new Image(),r={image,ready:false};
  images.set(src,r);image.src=asset(src);
  image.decode().then(()=>{r.ready=true;}).catch(()=>{});
  return r;
 }
 function prepare(i){
  if(i<0||i>=order.length)return;
  const key=order[i];
  if(liveWorld.has(key))return;
  if(key==='agriculture'){load('agriculture-left.jpg');load('agriculture-right.jpg');}
  else load(photos[key]??'delta-route/industry-atlas.webp');
 }
 function el(tag,css,into){
  const n=document.createElement(tag); n.className=css;into?.append(n);return n;
 }
 function create(i){
  const key=order[i],source=labels.find(n=>n.dataset.routeKey===key);
  if(!source)return;
  const root=el('section','delta-sector-plate',track);
  root.dataset.sector=key;
  const art=el('div','delta-sector-photo',root);
  const left=key==='agriculture'?el('div','delta-sector-farm-left',art):null;
  const right=key==='agriculture'?el('div','delta-sector-farm-right',art):null;
  const copy=el('div','delta-sector-copy',root);
  el('h2','delta-sector-heading',copy).textContent=source.querySelector('strong').textContent;
  const lines=(source.querySelector('span')?.textContent??'').split(' • ').filter(Boolean);
  if(lines.length){
   const list=el('ul','delta-sector-points',copy);
   lines.forEach(line=>el('li','',list).textContent=line);
  }
  const plate={root,art,copy,left,right,key,loaded:false,dimensions:'',y:NaN,h:NaN};
  plates.set(i,plate);
  return plate;
 }
 function fit(plate,w,h){
  const key=plate.key;
  const dim=`${w}/${Math.round(h)}`;
  if(plate.loaded&&plate.dimensions===dim)return true;
  if(liveWorld.has(key)){
   plate.art.hidden=true;
  } else if(key==='agriculture'){
   const a=load('agriculture-left.jpg'),b=load('agriculture-right.jpg');
   if(!a.ready||!b.ready)return false;
   plate.left.style.backgroundImage=`url("${a.image.src}")`;
   plate.right.style.backgroundImage=`url("${b.image.src}")`;
  } else if(photos[key]){
   const src=load(photos[key]);if(!src.ready)return false;
   plate.art.style.backgroundImage=`url("${src.image.src}")`;
  } else{
   const src=load('delta-route/industry-atlas.webp');if(!src.ready)return false;
   const cell=atlas[key],iw=src.image.naturalWidth*.5,ih=src.image.naturalHeight*.5;
   const scale=Math.max(w/iw,h/ih),dx=(w-iw*scale)*.22,dy=(h-ih*scale)*.5;
   plate.art.style.backgroundImage=`url("${src.image.src}")`;
   plate.art.style.backgroundSize=`${iw*2*scale}px ${ih*2*scale}px`;
   plate.art.style.backgroundPosition=`${dx-(cell%2)*iw*scale}px ${dy-Math.floor(cell/2)*ih*scale}px`;
  }
  plate.loaded=true;plate.dimensions=dim;
  return true;
 }
 function paint(distance,departure){
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h||distance<=0){
   if(layout!=='off'){track.hidden=true;stage.classList.remove('has-sector-composition');layout='off';}
   return;
  }
  const ppm=Math.min(w*(w<h?.28:.17),h*.255)/16*(1-.21*smooth(Math.min(1,distance/44)));
  const d=Math.min(lastStop,distance);
  const rawIndex=Math.max(0,Math.min(order.length-1,Math.floor((d-origin)/step)));
  const mobile=w<=767;
  // Do not announce leasing until the last visible corner of the water has
  // moved above the taller phone view. The shore itself never fades out.
  const dryEdge=98+h/(2*ppm);
  const current=mobile&&rawIndex===1&&d<dryEdge?0:rawIndex;
  if(prefetched!==current){
   for(let i=current-1;i<=current+3;i++)prepare(i);
   prefetched=current;
  }
  const lane=8*ppm,core=step*ppm;
  const lo=Math.max(0,Math.floor((d-h/(2*ppm)-origin)/step));
  const hi=Math.min(order.length-1,Math.floor((d+h/(2*ppm)-origin)/step));
  const sig=[w,h,Math.round(d*100),Math.round(departure*1000),lo,hi].join(':');
  let showCurrent=false;
  track.hidden=false;
  if(layout!==sig){
   layout=sig;
   track.style.setProperty('--sector-left',`${w/2-lane}px`);
   track.style.setProperty('--sector-right',`${w/2+lane}px`);
   track.style.setProperty('--sector-core',`${core}px`);
   track.style.translate=`0 ${-h*departure}px`;
  }
  for(const [i,p] of plates)if((i<lo||i>hi)&&!p.root.hidden)p.root.hidden=true;
  for(let i=lo;i<=hi;i++){
   const p=plates.get(i)??create(i);
   if(!p)continue;
   p.root.classList.toggle('is-current',i===current);
   if(liveWorld.has(p.key))p.copy.hidden=i!==current;
   const y=h/2+(origin+i*step-d)*ppm;
   if(liveWorld.has(p.key)){
    const captionTop=i===current?(mobile?`${Math.min(h*.70,h-155)-y}px`:`${h*.52-y}px`):'';
    if(p.copy.style.top!==captionTop)p.copy.style.top=captionTop;
   }
   const height=core+(i===order.length-1?h*.55:0)+1;
   if(Math.abs(y-p.y)>.05||!Number.isFinite(p.y)){p.root.style.translate=`0 ${y}px`;p.y=y;}
   if(height!==p.h){p.root.style.height=`${height}px`;p.h=height;}
   const ok=fit(p,w,height);
   if(p.root.hidden===ok)p.root.hidden=!ok;
   if(i===current&&ok&&d>=origin)showCurrent=true;
  }
  stage.classList.toggle('has-sector-composition',showCurrent);
  track.dataset.activeSector=showCurrent?order[current]:'';
 }
 return {paint};
}
const smooth=x=>x*x*(3-2*x);
