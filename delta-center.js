import {updateEdges} from './delta-edges.js?v=2';
import {phoneDrive} from './delta-phone-drive.js?v=5';
import * as mapAlert from './delta-map-alert.js?v=3';
import {monitorHandoff} from './delta-monitor-handoff.js?v=4';
import {junction} from './delta-junction.js?v=32';
import {createSectorPanels,routeDistance} from './delta-sector-panels.js?v=28';
import {continuousTruck} from './delta-continuous-truck.js?v=26';
const section=document.querySelector('#situation-center');
if(section){
 const stage=section.querySelector('.delta-center-stage'),frame=section.querySelector('iframe');
 const underlay=stage.querySelector('.delta-native-underlay');
 const nativeOutro=underlay.querySelector('.delta-native-outro-frame');
 const compact=innerWidth<=767||matchMedia('(pointer:coarse)').matches;
 const phone=compact?phoneDrive(underlay,stage):null;
 if(phone)underlay.classList.add('phone-drive');
 const handoff=monitorHandoff(stage,nativeOutro,phone);
 const unified=continuousTruck(stage);
 stage.addEventListener('delta-unified-ready',()=>send(true));
 let nativeReady=false,nativeStarted=false,nativeW=0,nativeH=0;
 function sizeNative(){
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h||w===nativeW&&h===nativeH)return;
  nativeW=w;nativeH=h;
  const narrow=w<768, virtualWidth=narrow?1440:Math.max(w,1024);
  const scale=w/virtualWidth,height=narrow?810:h/scale;
  nativeOutro.style.width=`${virtualWidth}px`;
  nativeOutro.style.height=`${height}px`;
  nativeOutro.style.top=narrow?`${Math.round(h*.54-height*scale/2)}px`:'0';
  nativeOutro.style.transform=`scale(${scale})`;
 }
 function loadNative(){
  if(!nativeOutro||nativeStarted)return;
  nativeStarted=true;
  if(phone){
   nativeReady=outroArt=true;
   docRoot.classList.add('delta-outro-enabled');
   phone.prepare();return;
  }
  sizeNative();
  // It must have layout while preloading, but stays transparent until the join.
  nativeOutro.hidden=false;
  const url=new URL(nativeOutro.dataset.src,location.href);
  if(stage.clientWidth<768)url.searchParams.set('narrow','1');
  url.searchParams.set('singletruck','1');
  nativeOutro.src=url.href;
 }
 const matte=stage.querySelector('.delta-native-matte');
 const bend=junction(underlay,nativeOutro,phone);
 let outroArt=false;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const docRoot=document.documentElement;
 const routeLabels=[...document.querySelectorAll('.delta-route-index [data-route-key]')];
 const sectors=createSectorPanels(stage,routeLabels,compact);
 if(!reduced){
  docRoot.classList.add('delta-road-enabled');
  // Reserve the final layout before swipe momentum or anchors are calculated.
  if(phone)docRoot.classList.add('delta-road-live','delta-outro-enabled','delta-compact-drive');
 }
 const storySplit=()=>innerWidth<=767?.365:.413;
 const roadEnd=()=>storySplit()+(1-storySplit())*1094/1196;
 function projection(w,h){return w<h?Math.max(w/77,h/184):Math.max(w/161,h/95)}
 const scrollRoot=innerWidth<=767?document.querySelector('.body-inner'):null;
 const clamp=x=>Math.min(1,Math.max(0,x));
 const span01=(x,a,b)=>clamp((x-a)/(b-a));
 const smooth=x=>x*x*(3-2*x);
 const ramp=(x,a,b)=>smooth(span01(x,a,b));
 function paintOutro(progress,view){
  if(!(unified?.ready&&ready&&enhanced&&stage.classList.contains('has-space-planet')))return;
  const p=span01(progress,roadEnd(),1), split=storySplit();
  const distance=span01(progress,split,1)*1196;
  if(view)docRoot.classList.add('delta-road-live');
  if(!view){bend.reset();sectors.paint(0,0,null);unified.paint(0);underlay.hidden=true;stage.classList.remove('is-source-joining');return}
  if(p>0&&outroArt)docRoot.classList.add('delta-road-live');
  const ppm=projection(stage.clientWidth,stage.clientHeight);
  let truckPose=null;
  if(nativeReady){
   if(!phone)sizeNative();

   // Begin the overhead-to-profile sequence as the trailer clears the curve.
   // Preserve the original timing from the first benefit onwards.
   const camera=p<.331?.435+.07*ramp(p,.285,.331)
    :p<.65?.505+.145*(p-.331)/(.65-.331):p;
   matte.style.setProperty('--native-surround',String(ramp(camera,.569,.624)));
   if(p>0){
    if(phone)phone.paint(camera);
    else nativeOutro.contentWindow?.deltaSource?.play?.(camera);
   }
   truckPose=bend(p,ppm,distance,view,camera);
   const joining=p>0||!!truckPose;
   underlay.hidden=!joining;
   stage.classList.toggle('is-source-joining',joining);
  }
  // The field and its mask share the junction's world coordinates.
  // On the bend the camera tracks right, carrying the field off the left edge.
  let fieldLift=0;
  if(nativeReady && (p>0||truckPose)){
   const h=stage.clientHeight,w=stage.clientWidth;
   let dx=-2*w,dy=0,zoom=1,edge='none';
   if(truckPose){
    const {left,up,scale}=truckPose;
    const base=14*projection(w,h)/244;
    if(p>0){
     zoom=scale/base;
    dx=left+251*scale-w*.5*zoom;
    // Tuck the image under the road. Only the canvas draws the visible shoulder.
    dy=up+449*scale-h*zoom;
    }else dx=0;
    const spine=(left+251*scale-dx)/zoom;
    const top=(up+205*scale-dy)/zoom,bottom=(up+448*scale-dy)/zoom;
    edge='polygon(0 0,100% 0,100% '+bottom+'px,'+spine+'px '+bottom+'px,'+spine+'px '+top+'px,0 '+top+'px)';
   }
   fieldLift=truckPose?clamp(-dy/h):1;
   // Feather only the right edge before it scrolls into the viewport.
   stage.style.setProperty('--junction-cover',truckPose&&p<.435?'block':'none');
   stage.style.setProperty('--field-white',String(ramp(p,.065,.153)));
   stage.style.setProperty('--field-edge',edge);
   stage.style.setProperty('--field-motion','translate3d('+dx+'px,'+dy+'px,0) scale('+zoom+')');
   stage.style.setProperty('--delta-outgoing-y',(-fieldLift*h)+'px');
  }
  sectors.paint(distance,fieldLift,view);
  if(p<=0||!nativeReady){
   const w=stage.clientWidth,h=stage.clientHeight,ppm=view.scale*w;
   truckPose={x:w*view.anchorX-3.3*ppm,y:h*view.anchorY+view.lead*ppm,
     length:17.2*ppm/.952,heading:Math.PI/2,cabYaw:0,trailerYaw:0};
  }
  const overhead=truckPose&&!truckPose.inSequence;
  unified.paint(overhead?Math.max(1,distance):0,overhead?truckPose:null);
  stage.style.setProperty('--delta-industry-truck-opacity',overhead?'1':'0');
 }
 let exitView=null,flatRoute=null;
 async function useCanvas(){
  if(failed)return;
  failed=true;clearLook();
  try{
   const {canvasRoute}=await import('./delta-route-canvas.js?v=31');
   flatRoute=await canvasRoute(stage);lastInset=-1;
   frame.hidden=true;frame.onDeltaPaint=null;
   section.style.height=innerWidth<=767?'3000svh':'2700svh';
   stage.classList.add('is-ready','has-space-planet');
   ready=enhanced=true;exitView=null;
   // Avoid building both embedded scenes in the same frame.
   setTimeout(()=>{
    if(currentActive||nativeStarted)return;
    if(window.requestIdleCallback)requestIdleCallback(loadNative);
    else loadNative();
   },1200);
  }catch{
   docRoot.classList.remove('delta-road-live','delta-road-enabled','delta-outro-enabled');
   stage.classList.add('is-fallback');section.classList.add('center-static');
  }
  window.smoothScroll?.resize?.();dispatchEvent(new Event('delta:catalog-layout'));
 }
 let current=0,currentActive=false,painted=null,ready=false,enhanced=false,failed=false,loaded=false;
 let lastProgress=-1,lastActive=null,lastX=Infinity,lastY=Infinity,lookProgress=0;
 let drag=null,touch=null,lookX=0,lookY=0;
 const surface=document.createElement('div');
 surface.className='delta-center-grab-zone';
 surface.setAttribute('aria-hidden','true');
 const hint=document.createElement('span');
 hint.className='delta-center-grab-hint';
 hint.textContent=matchMedia('(pointer:coarse)').matches?'Проведи вбок, чтобы оглядеться':'Потяни мышью, чтобы оглядеться';
 const lookKey='delta.cameraLooked.v1';
 let looked=false;
 try{looked=localStorage.getItem(lookKey)==='1'}catch{}
 if(!looked)surface.append(hint);
 if(!reduced)stage.append(surface);
 const canLook=()=>enhanced&&ready&&!failed&&currentActive&&current/storySplit()>.045&&section.getBoundingClientRect().top<=1&&current/storySplit()<.635;
 const cap=(n,limit)=>Math.max(-limit,Math.min(limit,n));
 function clearLook(){
  drag=touch=null;lookX=lookY=0;surface.classList.remove('delta-looking');
 }
 function offset(dx,dy,k){
  if(!looked&&(dx||dy)){
   looked=true;
   hint.classList.add('is-dismissed');
   try{localStorage.setItem(lookKey,'1')}catch{}
  }
  lookX=cap(lookX+dx*k,1.05);lookY=cap(lookY+dy*k,.34);
 }
 function covers(e){
  const r=stage.getBoundingClientRect();
  return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
 }
 if(!reduced){
  // Capture desktop drags before the site's presentation layers can intercept them.
  addEventListener('pointerdown',e=>{
   if(e.pointerType==='touch'||!e.isPrimary||e.button!==0||!canLook()||!covers(e))return;
   if(e.target.closest?.('button,a,input,select,textarea,[role="button"],[contenteditable]'))return;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};lookProgress=current;
  },true);
  addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return;
   if(!canLook()||!(e.buttons&1)){drag=null;surface.classList.remove('delta-looking');return;}
   const dx=drag.x-e.clientX,dy=drag.y-e.clientY;
   if(!drag.moved&&Math.hypot(dx,dy)<3)return;
   drag.moved=true;surface.classList.add('delta-looking');
   offset(dx,dy,.0048);drag.x=e.clientX;drag.y=e.clientY;
   if(e.cancelable)e.preventDefault();
  },{capture:true,passive:false});
  addEventListener('pointerup',e=>{if(drag?.id===e.pointerId){drag=null;surface.classList.remove('delta-looking');}},true);
  addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId)clearLook();},true);
  addEventListener('blur',clearLook);
  addEventListener('wheel',()=>{if(drag||touch||lookX||lookY)clearLook();},{capture:true,passive:true});
  stage.addEventListener('touchstart',e=>{
   if(!canLook()||e.touches.length!==1){touch=null;return;}
   const t=e.touches[0];lookProgress=current;
   touch={id:t.identifier,x:t.clientX,y:t.clientY,sx:t.clientX,sy:t.clientY,moved:false};
  },{passive:true});
  stage.addEventListener('touchmove',e=>{
   if(!touch||!canLook()||e.touches.length!==1)return;
   const t=e.touches[0];if(t.identifier!==touch.id)return;
   const ax=Math.abs(t.clientX-touch.sx),ay=Math.abs(t.clientY-touch.sy);
   if(!touch.moved){
    if(ay>7&&ay>ax){clearLook();return;}
    if(ax<8||ax<ay*1.12)return;
    touch.moved=true;surface.classList.add('delta-looking');
   }
   if(ay>ax){clearLook();return;}
   offset(touch.x-t.clientX,touch.y-t.clientY,.007);touch.x=t.clientX;touch.y=t.clientY;
  },{passive:true});
  stage.addEventListener('touchend',()=>{touch=null;surface.classList.remove('delta-looking');},{passive:true});
  stage.addEventListener('touchcancel',clearLook,{passive:true});
 }
 function storyLengths(h){
   const base=(flatRoute?1.55:phone?4.24:5.18)*h;
   // Match the extra 245svh in delta-outro.css only inside the operator pass.
   const extra=flatRoute?0:2.45*h;
   const intro=flatRoute?4*h:base+1.35*h+extra;
   const orbit=flatRoute?base:.85*base+extra;
   const route=(phone?16.8:15)*h;
   return {base,extra,intro,orbit,route};
 }
 section.navigationOffset=key=>{
  const h=stage.offsetHeight,span=section.offsetHeight-h;
  if(!docRoot.classList.contains('delta-road-enabled')||span<=h)return null;
  const {intro,route}=storyLengths(h);
  if(key==='industries')return intro+route*.055;
  if(key==='advantages')return intro+route+(span-intro-route)*(phone?.63:.74);
  return null;
 };
 function send(force=false){
  if(!loaded||failed)return;
  const precision=.000001;
  if(force||Math.abs(lastProgress-current)>precision||lastActive!==currentActive||lastX!==lookX||lastY!==lookY){
   if(enhanced&&frame.contentWindow?.deltaRoomInput){
    frame.contentWindow.deltaRoomInput(current,currentActive,lookX,lookY);
   }else frame.contentWindow?.postMessage({type:'delta-center-progress',progress:current,active:currentActive,lookX,lookY,outroArt,unifiedArt:unified?.ready===true},location.origin);
   lastProgress=current;lastActive=currentActive;lastX=lookX;lastY=lookY;
  }
 }
 // The room is already behind the departing white section. Move the
 // picture only, leaving the scroll range and pointer surface untouched.
 const poster=stage.querySelector('.delta-center-poster');
 let lastInset=-1;
 function revealRoom(travel,height){
  const inset=clamp(-travel/height);
  if(inset===lastInset)return;
  lastInset=inset;
  const offset=inset?'translate3d(0,'+(-inset*32)+'%,0)':'';
  poster.style.transform=offset;
  frame.style.transform=offset;
  const canvas=stage.querySelector('canvas.delta-center-frame');
  if(canvas)canvas.style.transform=offset;
 }
 function update(){
  const rect=section.getBoundingClientRect(),rootTop=innerWidth<=767?(document.querySelector(".body-inner")?.getBoundingClientRect().top||0):0;
  const span=Math.max(1,section.offsetHeight-stage.offsetHeight),travel=rootTop-rect.top;
  if(docRoot.classList.contains('delta-road-enabled')&&span>stage.offsetHeight){
   revealRoom(travel,stage.offsetHeight);
   const h=stage.offsetHeight;
   const {base,extra,intro,orbit,route}=storyLengths(h);
   const cut=roadEnd(), start=storySplit();
   // Hermite ramp from rest to the original camera speed. Past the join
   // the map, portrait, orbit and driving distances are unchanged.
   const lead=(flatRoute ? .16 : .32)*h, join=(flatRoute ? .44 : .72)*h;
   const u=clamp((travel+lead)/(join+lead));
   const camera=travel<join ? u*u*(join+(join-lead)*(1-u)) : travel;
   let room=.85*camera/(orbit-extra);
   if(extra&&camera>.33*base){
    if(camera>=.64*base+extra)room=(camera-extra)/base;
    else{
     // Invert the smooth distance ramp, preserving speed at both ends.
     let lo=.33,hi=.64;
     for(let i=0;i<18;i++){
      const mid=(lo+hi)/2,t=(mid-.33)/.31;
      if(mid*base+extra*t*t*(3-2*t)<camera)lo=mid;else hi=mid;
     }
     room=(lo+hi)/2;
    }
   }
   current=travel<orbit?start*room
    :travel<intro?start*(.85+.15*(travel-orbit)/(intro-orbit))
    :travel<intro+route?start+(cut-start)*routeDistance((travel-intro)/route)/1094
    :cut+(1-cut)*clamp((travel-intro-route)/Math.max(1,span-intro-route));
   currentActive=rect.bottom>rootTop&&travel>=-lead-.08*h;
  }else{
   current=clamp(travel/span);
   currentActive=rect.bottom>rootTop&&travel>-stage.clientHeight;
  }
  // Use more of the mobile exit for reading the six advantages.
  if(phone&&current>roadEnd()){
   const p=span01(current,roadEnd(),1);
   const mapped=p<.49?p*.65/.49:p<.91?.65+(p-.49)*.235/.42:.885+(p-.91)*.115/.09;
   current=roadEnd()+(1-roadEnd())*mapped;
  }
  // Do not cancel a drag on a few pixels of residual trackpad scrolling.
  if((drag||touch||lookX||lookY)&&(!canLook()||(!drag&&!touch&&Math.abs(current-lookProgress)>.012)))clearLook();
  surface.classList.toggle('is-available',canLook());
  if(flatRoute){
   if(currentActive||painted!==current){
    painted=current;
    const view=flatRoute(Math.min(current/storySplit(),1),1094*span01(current,storySplit(),roadEnd()),projection(stage.clientWidth,stage.clientHeight));
    paintOutro(current,view);
   }
  }else if(exitView){
   // A translated iframe can be throttled out of view. The outer page
   // owns the white-background turn, even during a fast reverse scroll.
   paintOutro(Math.max(roadEnd(),current),exitView);
   if(current<roadEnd())exitView=null;
  }
  const progress=enhanced&&currentActive&&painted!==null?painted:current;
  if(current>storySplit()+.16&&!reduced&&!nativeStarted)loadNative();
  stage.style.setProperty('--center-copy-opacity',String(1-clamp(progress/storySplit()/(flatRoute?.85:.17))));
  const outro=enhanced?clamp((progress-(1-(1-roadEnd())*.032))/((1-roadEnd())*.032)):clamp((progress-.94)/.035);
  stage.style.setProperty('--center-globe-opacity',String(outro));


  stage.style.setProperty('--center-end',String(clamp((progress-.985)/.015)));
  if(!reduced){const p=span01(current,roadEnd(),1);handoff.update(p,nativeReady,rootTop);updateEdges(progress/storySplit(),1196*span01(progress,storySplit(),1),p);}
  send();requestAnimationFrame(update);
 }
 if(!reduced){
  // Prepare the expensive first WebGL frame during a quiet moment.
  // Never wait for idle if the reader is already nearing the room.
  function warmRoom(){
   if(loaded)return;
   loaded=true;
   preload.disconnect();
   if(!window.WebGL2RenderingContext)useCanvas();
   else frame.src=frame.dataset.src;
  }
  const preload=new IntersectionObserver(entries=>{
   if(entries.some(e=>e.isIntersecting))warmRoom();
  },{root:scrollRoot,rootMargin:'300% 0px'});
  preload.observe(section);
  function idleStart(){
   if(loaded||document.hidden||navigator.connection?.saveData)return;
   if(window.requestIdleCallback)requestIdleCallback(warmRoom,{timeout:1600});
   else setTimeout(warmRoom,250);
  }
  if(document.readyState==='complete')idleStart();
  else addEventListener('load',idleStart,{once:true});
  addEventListener('message',e=>{
   if(e.source===nativeOutro?.contentWindow&&e.origin===location.origin&&e.data?.type==='delta-native-benefits-ready'){
    // The projected shoulder already fills the viewport by the time the
    // benefits scene takes over. Its lower mask must match the asphalt.
    const bottom=nativeOutro.contentDocument.querySelector('.home-service-main-road.bot');
    if(bottom)bottom.style.backgroundColor='#0c0c0c';
    nativeReady=true;
    outroArt=true;
    docRoot.classList.add('delta-outro-enabled');
    nativeOutro.contentWindow?.deltaSource?.play(.435);
    send(true);
    return;
   }
   if(e.source!==frame.contentWindow||e.origin!==location.origin)return;
   if(e.data?.type==='delta-center-ready'){ready=true;send(true);}
   if(e.data?.type==='delta-center-motion-ready'){enhanced=true;send(true);}
 
   if(e.data?.type==='delta-center-planet-ready')stage.classList.add('has-space-planet');
   if(e.data?.type==='delta-center-painted'&&Number.isFinite(e.data.progress))painted=clamp(e.data.progress);
   if(e.data?.type==='delta-center-unavailable')useCanvas();
  });
  frame.addEventListener('load',()=>{
   if(failed)return;
   enhanced=false;painted=null;stage.classList.remove('has-space-planet');
   try {
    const doc=frame.contentDocument;
    if(doc&&frame.contentWindow.location.origin===location.origin&&frame.contentWindow.location.pathname.endsWith('/delta-situation-center.html')){
     frame.contentWindow.deltaMapAlert=mapAlert;
     const script=doc.createElement('script');
     script.src=new URL('delta-center-flight.js?v=40',document.baseURI).href;
     script.onerror=useCanvas;
     doc.head.append(script);
    }
   } catch {}
   send(true);
  });
  // Same-origin callback keeps the truck and captions on the very frame
  // rendered by the camera, including slow wheel input and rapid reversals.
  frame.onDeltaPaint=(progress,view)=>{painted=progress;
   if(!stage.classList.contains('is-ready'))stage.classList.add('is-ready');
   if(view&&progress>=roadEnd()&&current>=roadEnd())exitView=view;
   if(!exitView)paintOutro(progress,view)};
  requestAnimationFrame(update);
 }else{stage.classList.add('is-fallback');}
}


