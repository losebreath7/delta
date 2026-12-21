import {createSectorPanels} from './delta-sector-panels.js?v=21.1';
import {continuousTruck} from './delta-continuous-truck.js?v=20.4.1';
const section=document.querySelector('#situation-center');
if(section){
 const stage=section.querySelector('.delta-center-stage'),frame=section.querySelector('iframe');
 const underlay=stage.querySelector('.delta-native-underlay');
 const nativeOutro=underlay.querySelector('.delta-native-outro-frame');
 const unified=continuousTruck(stage);
 stage.addEventListener('delta-unified-ready',()=>send(true));
 let nativeReady=false,nativeStarted=false,nativeW=0,nativeH=0;
 function sizeNative(){
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h||w===nativeW&&h===nativeH)return;
  nativeW=w;nativeH=h;
  const narrow=w<768, virtualWidth=narrow?1440:Math.max(w,1024);
  const scale=w/virtualWidth,height=narrow?900:h;
  nativeOutro.style.width=`${virtualWidth}px`;
  nativeOutro.style.height=`${height}px`;
  nativeOutro.style.top=narrow?`${Math.round(h*.54-height*scale/2)}px`:'0';
  nativeOutro.style.transform=`scale(${scale})`;
 }
 function loadNative(){
  if(!nativeOutro||nativeStarted)return;
  nativeStarted=true;sizeNative();
  // It must have layout while preloading, but stays transparent until the join.
  nativeOutro.hidden=false;
  const url=new URL(nativeOutro.dataset.src,location.href);
  if(stage.clientWidth<768)url.searchParams.set('narrow','1');
  url.searchParams.set('singletruck','1');
  nativeOutro.src=url.href;
 }
 const matte=stage.querySelector('.delta-native-matte');
 const roadExtension=matte.querySelector('.delta-native-road-extension');
 const bottomExtension=matte.querySelector('.delta-native-road-extension--bottom');
 let outroArt=false;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const docRoot=document.documentElement;
 const panel=stage.querySelector('.delta-route-caption'),counter=panel.querySelector('.delta-route-label span');
 const routeTitle=panel.querySelector('.delta-route-title'),routeCopy=panel.querySelector('.delta-route-points');
 const routeLabels=[...document.querySelectorAll('.delta-route-index [data-route-key]')];
 const sectors=createSectorPanels(stage,routeLabels);
 if(!reduced)docRoot.classList.add('delta-road-enabled');
 const storySplit=()=>innerWidth<=767?.365:.413;
 // Add scroll room only after the final industry; preceding scenes keep their pacing.
 const roadEnd=()=>storySplit()+(1-storySplit())*1695/1797;
 function showChapter(i){
  const entry=routeLabels[i];
  panel.hidden=!entry;
  if(!entry)return;
  counter.textContent=String(i+1).padStart(2,'0')+' / '+routeLabels.length;
  routeTitle.textContent=entry.querySelector('strong').textContent;
  routeCopy.textContent=entry.querySelector('span')?.textContent||'';
  panel.animate?.([{opacity:0,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:190,easing:'ease-out'});
 }
 const scrollRoot=innerWidth<=767?document.querySelector('.body-inner'):null;
 const clamp=x=>Math.min(1,Math.max(0,x));
 const span01=(x,a,b)=>clamp((x-a)/(b-a));
 const smooth=x=>x*x*(3-2*x);
 const ramp=(x,a,b)=>smooth(span01(x,a,b));
 function paintOutro(progress){
  if(!(unified?.ready&&ready&&enhanced&&stage.classList.contains('has-space-planet')))return;
  const p=span01(progress,roadEnd(),1), split=storySplit();
  const distance=span01(progress,split,1)*1797;
  if(p>0&&outroArt)docRoot.classList.add('delta-road-live');
  const cover=nativeReady?ramp(p,.008,.113):0;
  let truckPose=null;
  if(nativeReady){
   sizeNative();
   // Stack the next scene below the opaque industry image. The latter
   // travels out through the top edge; the backgrounds are never blended.
   underlay.hidden=p<=0;
   stage.classList.toggle('is-source-joining',p>0);
   stage.style.setProperty('--delta-outgoing-y',`${-stage.clientHeight*cover}px`);
   matte.style.setProperty('--native-surround',String(ramp(p,.569,.624)));
   const play=nativeOutro.contentWindow?.deltaSource?.play;
   if(p>0&&play){
    const w=stage.clientWidth,h=stage.clientHeight,view=nativeOutro.contentWindow;
    const frameScale=w/view.innerWidth,frameTop=parseFloat(nativeOutro.style.top)||0;
    const ppm=Math.min(w*(w<h?.28:.17),h*.255)/16*.79;
    // Feed the exact upstream projection, in the source renderer's pixels.
    // The white scene starts with the same road width, axis and truck anchor.
    const roadWidth=16*ppm;
    stage.style.setProperty('--delta-entry-left',`${(w-roadWidth)/2}px`);
    stage.style.setProperty('--delta-entry-right',`${(w+roadWidth)/2}px`);
    play.setEntryLayout({
     center:w*.5/frameScale,width:16*ppm/frameScale,
     x:(w*.5-3.65*ppm)/frameScale,y:(h*.5+6*ppm-frameTop)/frameScale,
     length:17.2*ppm/.952/frameScale,lift:(1-cover)*h/frameScale,
    });
    play(p);
    const pose=play.truckPose?.();
    if(pose)truckPose={...pose,x:pose.x*frameScale,y:frameTop+pose.y*frameScale,length:pose.length*frameScale};

   }
   const edge=p>0&&stage.clientWidth<768?play?.entryRoad():null;
   roadExtension.hidden=!(edge&&edge.top<=0&&edge.bottom>0);
   bottomExtension.hidden=true;
   if(edge){
    const scale=stage.clientWidth/edge.viewport,top=parseFloat(nativeOutro.style.top);
    const frameHeight=nativeOutro.contentWindow.innerHeight,frameEnd=top+frameHeight*scale;
    const sourceCrossesBottom=edge.top<frameHeight&&edge.bottom>=frameHeight;
    if(sourceCrossesBottom&&p<.113){
     bottomExtension.hidden=false;
     bottomExtension.style.top=`${frameEnd-1}px`;
     bottomExtension.style.height=`${stage.clientHeight-frameEnd+1}px`;
    }
    for(const extension of [roadExtension,bottomExtension]){
     extension.style.left=`${edge.left*scale}px`;
     extension.style.width=`${edge.width*scale}px`;
     extension.style.backgroundPosition=`50% ${top+edge.bottom*scale}px`;
     extension.style.setProperty('--entry-stripe',String(edge.match));
    }
    roadExtension.style.height=`${top+1}px`;
   }
  }
  sectors?.paint(distance,cover);
  unified.paint(distance,truckPose);
  stage.style.setProperty('--delta-industry-truck-opacity',nativeReady&&p>0&&!truckPose?'0':'1');
 }
 let current=0,currentActive=false,painted=null,ready=false,enhanced=false,failed=false,loaded=false;
 let lastProgress=-1,lastActive=null,lastX=Infinity,lastY=Infinity,lookProgress=0;
 let drag=null,touch=null,lookX=0,lookY=0;
 const surface=document.createElement('div');
 surface.className='delta-center-grab-zone';
 surface.setAttribute('aria-hidden','true');
 const hint=document.createElement('span');
 hint.className='delta-center-grab-hint';
 hint.textContent='Потяни, чтобы оглядеться';
 surface.append(hint);
 if(!reduced)stage.append(surface);
 const canLook=()=>enhanced&&ready&&!failed&&currentActive&&current/storySplit()>.045&&current/storySplit()<.635;
 const cap=(n,limit)=>Math.max(-limit,Math.min(limit,n));
 function clearLook(){
  drag=touch=null;lookX=lookY=0;surface.classList.remove('delta-looking');
 }
 function offset(dx,dy,k){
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
   if(e.cancelable)e.preventDefault();
   offset(touch.x-t.clientX,touch.y-t.clientY,.007);touch.x=t.clientX;touch.y=t.clientY;
  },{passive:false});
  stage.addEventListener('touchend',()=>{touch=null;surface.classList.remove('delta-looking');},{passive:true});
  stage.addEventListener('touchcancel',clearLook,{passive:true});
 }
 function send(force=false){
  if(!loaded||failed)return;
  const precision=outroArt&&current>=roadEnd()-.001?.00002:.00025;
  if(force||Math.abs(lastProgress-current)>precision||lastActive!==currentActive||lastX!==lookX||lastY!==lookY){
   frame.contentWindow?.postMessage({type:'delta-center-progress',progress:current,active:currentActive,lookX,lookY,outroArt,unifiedArt:unified?.ready===true},location.origin);
   lastProgress=current;lastActive=currentActive;lastX=lookX;lastY=lookY;
  }
 }
 function update(){
  const rect=section.getBoundingClientRect(),rootTop=scrollRoot?.getBoundingClientRect().top||0;
  const span=Math.max(1,section.offsetHeight-stage.offsetHeight),travel=rootTop-rect.top;
  if(docRoot.classList.contains('delta-road-enabled')&&span>stage.offsetHeight){
   const extra=outroArt?(innerWidth<=767?6.02:3.77):.92;
   const oldSpan=span-extra*stage.offsetHeight,cut=roadEnd(),cutPx=oldSpan*cut;
   current=travel<=cutPx?clamp(travel/oldSpan):cut+(1-cut)*clamp((travel-cutPx)/(span-cutPx));
  }else current=clamp(travel/span);
  currentActive=rect.bottom>rootTop&&rect.top<rootTop+stage.clientHeight;
  // Do not cancel a drag on a few pixels of residual trackpad scrolling.
  if((drag||touch||lookX||lookY)&&(!canLook()||(!drag&&!touch&&Math.abs(current-lookProgress)>.012)))clearLook();
  surface.classList.toggle('is-available',canLook());
  const progress=enhanced&&currentActive&&painted!==null?painted:current;
  if(current>roadEnd()-.30&&!reduced)loadNative();
  paintOutro(progress);
  stage.style.setProperty('--center-copy-opacity',String(1-clamp(progress/storySplit()/.17)));
  const outro=enhanced?clamp((progress-(1-(1-roadEnd())*.032))/((1-roadEnd())*.032)):clamp((progress-.94)/.035);
  stage.style.setProperty('--center-globe-opacity',String(outro));


  stage.style.setProperty('--center-end',String(clamp((progress-.985)/.015)));
  send();requestAnimationFrame(update);
 }
 if(!reduced){
  const preload=new IntersectionObserver(entries=>{
   if(entries.some(e=>e.isIntersecting)&&!loaded){loaded=true;frame.src=frame.dataset.src;preload.disconnect();}
  },{root:scrollRoot,rootMargin:'110% 0px'});
  preload.observe(section);
  addEventListener('message',e=>{
   if(e.source===nativeOutro?.contentWindow&&e.origin===location.origin&&e.data?.type==='delta-native-benefits-ready'){
    nativeReady=true;
    outroArt=true;
    docRoot.classList.add('delta-outro-enabled');
    nativeOutro.contentWindow?.deltaSource?.play(0);
    send(true);
    return;
   }
   if(e.source!==frame.contentWindow||e.origin!==location.origin)return;
   if(e.data?.type==='delta-center-ready'){ready=true;stage.classList.add('is-ready');send(true);}
   if(e.data?.type==='delta-center-motion-ready'){enhanced=true;send(true);}
   if(e.data?.type==='delta-route-chapter'&&Number.isInteger(e.data.index)){showChapter(e.data.index);if(e.data.index>=0)docRoot.classList.add('delta-road-live');}
   if(e.data?.type==='delta-center-planet-ready')stage.classList.add('has-space-planet');
   if(e.data?.type==='delta-center-painted'&&Number.isFinite(e.data.progress))painted=clamp(e.data.progress);
   if(e.data?.type==='delta-center-unavailable'){
    failed=true;outroArt=false;docRoot.classList.remove('delta-road-live','delta-road-enabled','delta-outro-enabled');showChapter(-1);clearLook();stage.classList.remove('is-ready');stage.classList.add('is-fallback');section.classList.add('center-static');
    window.smoothScroll?.resize?.();dispatchEvent(new Event('delta:catalog-layout'));
   }
  });
  frame.addEventListener('load',()=>{
   enhanced=false;painted=null;showChapter(-1);stage.classList.remove('has-space-planet');
   try {
    const doc=frame.contentDocument;
    if(doc&&frame.contentWindow.location.origin===location.origin&&frame.contentWindow.location.pathname.endsWith('/delta-situation-center.html')){
     const script=doc.createElement('script');
     script.src=new URL('delta-center-flight.js?v=19',document.baseURI).href;
     doc.head.append(script);
    }
   } catch {}
   send(true);
  });
  requestAnimationFrame(update);
 }else{stage.classList.add('is-fallback');}
}


