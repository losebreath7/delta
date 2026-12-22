/* Stage 1: make the approved nine-icon grid switch only the profile photo.
 * Eight branded, transparent profiles supplied in DELTA-opaque.zip.
 * The ninth branded profile is the native tractor slot; controls and handoff retained.
 * No x-ray image or scanning code is loaded here. */
const grid=document.querySelector('.fleet');
const scene=document.querySelector('.scene');
const truck=document.querySelector('.truck');
const title=scene?.querySelector('h1');
const start=document.getElementById('start');
const cells=Array.from(grid?.querySelectorAll('li')??[]);
if(grid&&scene&&truck&&title&&start&&cells.length===9){
 const photos=[
  {label:'Легковой автомобиль',file:'car.webp',size:[2094,635],bounds:[3,3,2091,632],w:.75,h:.64},
  {label:'Самосвал',file:'dump.webp',size:[2122,712],bounds:[3,3,2119,709],w:.84,h:.69},
  {label:'Седельный тягач с прицепом'},
  {label:'Рефрижератор',file:'reefer.webp',size:[1633,692],bounds:[3,3,1630,689],w:.81,h:.69},
  {label:'Гусеничный экскаватор',file:'excavator.webp',size:[1335,519],bounds:[3,3,1332,516],w:.84,h:.74},
  {label:'Топливная ёмкость',file:'tank.webp',size:[2126,700],bounds:[3,3,2123,697],w:.79,h:.68},
  {label:'Тепловоз',file:'locomotive.webp',size:[2067,526],bounds:[3,3,2064,523],w:.96,h:.72},
  {label:'Вагон',file:'wagon.webp',size:[2129,567],bounds:[3,3,2126,564],w:.93,h:.68},
  {label:'Животное',file:'animal.webp',size:[1202,1135],bounds:[3,3,1199,1132],w:.7,h:.73}
 ];
 const styles=document.createElement('style');styles.textContent=`
 .fleet li[role=button]{cursor:pointer;touch-action:manipulation;user-select:none}
 .fleet li[role=button]:hover{color:white}
 .fleet li[role=button]:focus-visible{outline:2px solid #85b1ff;outline-offset:5px;border-radius:4px}
 .truck[data-fleet-selected]:not([data-fleet-selected="2"])>img{visibility:hidden}
 .truck[data-fleet-selected]:not([data-fleet-selected="2"])::after{visibility:hidden}
 .truck .fleet-profile{position:absolute;bottom:0;overflow:hidden;pointer-events:none}
 .truck .fleet-profile img{position:absolute;max-width:none;max-height:none;display:block;object-fit:fill}
 .actions #start[disabled]{opacity:.5;cursor:default}
 `;document.head.append(styles);
 const profile=document.createElement('div');profile.className='fleet-profile';profile.hidden=true;truck.append(profile);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const imageCache=photos.map(p=>{
  if(!p.file)return null;
  const image=new Image();image.decoding='async';image.alt=p.label;
  image.src=new URL('delta-monitor-ready/opaque/'+p.file,document.baseURI).href;
  const decoded=image.decode().catch(()=>{});
  return {image,decoded};
 });
 let selected=2,request=0,animation=null,choosing=false;
 truck.dataset.fleetSelected='2';
 function place(){
  const p=photos[selected],cached=imageCache[selected];
  if(!cached||profile.hidden)return;
  // Measure the approved native-truck slot, never the active picture.
  // This keeps the white/black border, heading and entire lower grid stable.
  const sceneBox=scene.getBoundingClientRect(),truckBox=truck.getBoundingClientRect(),titleBox=title.getBoundingClientRect();
  const portrait=matchMedia('(orientation:portrait)').matches;
  const controlling=(selected===0&&document.querySelector('main').classList.contains('car-active'))||(selected===1&&document.querySelector('main').classList.contains('dump-active'))||(selected===3&&document.querySelector('main').classList.contains('reefer-active'))||(selected===4&&document.querySelector('main').classList.contains('exc-active'))||(selected===5&&document.querySelector('main').classList.contains('tank-active'))||(selected===6&&document.querySelector('main').classList.contains('loco-active'))||(selected===7&&document.querySelector('main').classList.contains('wagon-active'))||(selected===8&&document.querySelector('main').classList.contains('animal-active'));
  const whiteHeight=portrait?Math.max(1,sceneBox.bottom-titleBox.bottom-6):sceneBox.height*p.h;
  const maxHeight=Math.min(whiteHeight,sceneBox.height*p.h);
  const maxWidth=truck.clientWidth*(controlling?.9:p.w)+(portrait?truck.clientWidth*.04:0);
  const [x0,y0,x1,y1]=p.bounds;
  const margin=2;const l=Math.max(0,x0-margin),t=Math.max(0,y0-margin);
  const r=Math.min(p.size[0],x1+margin),b=Math.min(p.size[1],y1+margin);
  const cw=r-l,ch=b-t;const scale=Math.min(maxWidth/cw,maxHeight/ch);
  const w=cw*scale,h=ch*scale;
  profile.style.cssText='left:'+((truck.clientWidth-w)/2)+'px;width:'+w+'px;height:'+h+'px';
  const image=cached.image;
  image.style.cssText='width:'+(p.size[0]*scale)+'px;height:'+(p.size[1]*scale)+'px;left:'+(-l*scale)+'px;top:'+(-t*scale)+'px';
  window.dispatchEvent(new Event('delta-fleet-profile-layout'));
 }
 function mark(){
  cells.forEach((c,i)=>{
   c.setAttribute('aria-pressed',String(i===selected));
   if(i===selected)c.setAttribute('aria-current','true');else c.removeAttribute('aria-current');
  });
  const pending=selected!==2&&!(selected===0&&window.deltaCarControl?.ready)&&!(selected===1&&window.deltaDumpControl?.ready)&&!(selected===3&&window.deltaReeferControl?.ready)&&!(selected===4&&window.deltaExcControl?.ready)&&!(selected===5&&window.deltaTankControl?.ready)&&!(selected===6&&window.deltaLocoControl?.ready)&&!(selected===7&&window.deltaWagonControl?.ready)&&!(selected===8&&window.deltaAnimalControl?.ready);
  // Never show the tractor's sensor values for another subject. Its own
  // control interface will be added in the subsequent, separately approved stage.
  start.disabled=pending||choosing;
  if(choosing)start.title='Загрузка изображения объекта';
  else if(pending)start.title='Настройки этого объекта появятся на следующем этапе';
  else start.removeAttribute('title');
 }
 function show(i,animate=true){
  choosing=false;selected=i;truck.dataset.fleetSelected=String(i);
  if(animation){animation.cancel();animation=null;}
  const cached=imageCache[i];
  if(cached){
   profile.replaceChildren(cached.image);profile.hidden=false;place();
   if(animate&&!reduced.matches)animation=profile.animate([{opacity:.42,transform:'translateX(-6px)'},{opacity:1,transform:'translateX(0)'}],{duration:200,easing:'ease-out'});
  }else{
   profile.hidden=true;profile.replaceChildren();
   const native=truck.querySelector(':scope > img');
   if(animate&&!reduced.matches&&native)animation=native.animate([{opacity:.55},{opacity:1}],{duration:180,easing:'ease-out'});
  }
  mark();window.dispatchEvent(new CustomEvent('delta-fleet-selection',{detail:{selected}}));
 }
 async function choose(i){
  if(i===selected){request++;choosing=false;mark();return;}
  const ticket=++request,cached=imageCache[i];
  if(cached){
   choosing=true;mark();
   await cached.decoded;
   if(ticket!==request)return;
   if(!cached.image.naturalWidth){choosing=false;mark();return;}
  }
  if(ticket===request)show(i);
 }
 cells.forEach((c,i)=>{
  c.tabIndex=0;c.setAttribute('role','button');c.setAttribute('aria-label',photos[i].label);
  c.addEventListener('click',()=>choose(i));
  c.addEventListener('keydown',e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(i);}
   else if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault();e.stopPropagation();
    cells[(i+({ArrowRight:1,ArrowLeft:8,ArrowDown:3,ArrowUp:6}[e.key]))%9].focus();
   }
  });
 });
 mark();const resizeObserver=new ResizeObserver(place);resizeObserver.observe(scene);resizeObserver.observe(truck);
 window.deltaFleetSelection={get current(){return selected},get profile(){return profile},refresh:place,refreshAvailability:mark};
 addEventListener('resize',place,{passive:true});
 // As the original story is rewound to the truck handoff, the arriving
 // vehicle must always be the DELTA tractor, never the viewer's last selection.
 const bridge=window.deltaMonitorHandoff;
 if(bridge?.paint){
  const paint=bridge.paint.bind(bridge);
  bridge.paint=(...args)=>{
   if(selected!==2){request++;show(2,false);}
   return paint(...args);
  };
 }
}
