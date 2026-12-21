import {continuousTruck} from './delta-continuous-truck.js?v=19';
import {originalTruckTurn} from './delta-original-turn.js?v=17';
const section=document.querySelector('#situation-center');
if(section){
 const stage=section.querySelector('.delta-center-stage'),frame=section.querySelector('iframe');
 const nativeOutro=stage.querySelector('.delta-native-outro-frame');
 const unified=continuousTruck(stage);
 stage.addEventListener('delta-unified-ready',()=>send(true));
 let nativeReady=false,nativeStarted=false,nativeW=0,nativeH=0;
 function sizeNative(){
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h||w===nativeW&&h===nativeH)return;
  nativeW=w;nativeH=h;
  const scale=Math.min(1,w/1024);
  nativeOutro.style.width=`${Math.round(w/scale)}px`;
  nativeOutro.style.height=`${Math.round(h/scale)}px`;
  nativeOutro.style.transform=`scale(${scale})`;
 }
 function loadNative(){
  if(!nativeOutro||nativeStarted)return;
  nativeStarted=true;sizeNative();
  // It must have layout while preloading, but stays transparent until the join.
  nativeOutro.hidden=false;
  nativeOutro.src=nativeOutro.dataset.src;
 }
 const outroLayer=stage.querySelector('.delta-outro'),outroTruck=outroLayer?.querySelector('.delta-outro-truck');
 const outroCards=outroLayer?.querySelector('.delta-outro-cards'),outroWindow=outroLayer?.querySelector('.delta-outro-card-window');
 const turnCanvas=outroLayer?.querySelector('.delta-outro-original-frame');
 const sourceTurn=turnCanvas?originalTruckTurn(turnCanvas):null;
 let outroArt=false,outroPrevious=-1,outroWidth=0,outroOffset=0,outroTruckWidth=0;

 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const docRoot=document.documentElement;
 const panel=stage.querySelector('.delta-route-caption'),counter=panel.querySelector('.delta-route-label span');
 const routeTitle=panel.querySelector('.delta-route-title'),routeCopy=panel.querySelector('.delta-route-points');
 const routeLabels=[...document.querySelectorAll('.delta-route-index [data-route-key]')];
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
 if(!reduced&&outroLayer){
  // If the original art cannot load, leave the original static advantages in place.
  const art=[...outroLayer.querySelectorAll('img')];
  Promise.all(art.map(i=>i.decode())).then(()=>{
   outroArt=art.every(i=>i.naturalWidth>0);
   docRoot.classList.toggle('delta-outro-enabled',outroArt);
   if(outroArt)send(true);
  }).catch(()=>{});
 }
 function paintOutro(progress){
  if(unified?.ready&&ready&&enhanced&&stage.classList.contains('has-space-planet')){
   const p=span01(progress,roadEnd(),1), split=storySplit();
   const distance=span01(progress,split,1)*1797;
   if(p>0)docRoot.classList.add('delta-road-live');
   if(outroLayer)outroLayer.hidden=true;
   // Reuse the native heading and rail untouched. Timeline stays paused until
   // the one vehicle finishes its overhead turn and its separate camera move.
   const showNative=nativeReady?ramp(p,.632,.663):0;
   if(nativeReady){
    sizeNative();
    nativeOutro.style.setProperty('--native-outro-opacity',String(showNative));
    nativeOutro.contentWindow?.deltaSource?.playBenefits(span01(p,.638,.858));
   }
   unified.paint(distance,p,showNative);
   if(p>.17)unified.prepare();
   return;
  }
  if(!outroLayer)return;
  const p=span01(progress,roadEnd(),1);
  const visible=outroArt&&ready&&enhanced&&stage.classList.contains('has-space-planet')&&p>.105;
  if(visible)docRoot.classList.add('delta-road-live');
  if(outroLayer.hidden===visible){outroLayer.hidden=!visible;outroPrevious=-1;}
  if(!visible)return;
  const w=outroWindow.clientWidth;
  if(w!==outroWidth||outroTruck.offsetWidth!==outroTruckWidth||outroPrevious<0){
   outroWidth=w;outroOffset=Math.max(0,outroCards.scrollWidth-w);
   outroTruckWidth=outroTruck.offsetWidth;outroPrevious=-1;
  }
  const frameNumber=44-Math.round(44*span01(p,.157,.315));
  const needsFrame=p<.357;
  const plateReady=!needsFrame||sourceTurn?.paint(frameNumber);
  if(!plateReady){outroLayer.style.setProperty('--outro-reveal','0');outroPrevious=-1;return;}
  if(Math.abs(p-outroPrevious)<.00015)return;
  outroPrevious=p;
  const peel=ramp(p,.105,.17),follow=span01(p,.358,.805),leave=span01(p,.845,.978);
  const trail=leave*leave*(2-leave),truckX=(innerWidth<=767?.50:.42)+(innerWidth<=767?0:.055)*follow;
  const heading=ramp(p,.353,.4)*(1-ramp(p,.449,.496)),cards=ramp(p,.465,.52);
  // Side movement continues independently from the cards. The card rail is already
  // at its final stop before the truck accelerates beyond the right edge.
  const cardProgress=span01(p,.525,.807);
  const legalCardProgress=cardProgress<=.06?cardProgress*cardProgress/(.12*.94):
   cardProgress>=.94?1-(1-cardProgress)*(1-cardProgress)/(.12*.94):(cardProgress-.03)/.94;
  const truckFinish=1.07+outroTruckWidth/(2*Math.max(1,w));
  const moving=span01(p,.155,.98), flatten=ramp(p,.15,.317);
  const skyHeight=24+19*flatten;
  const stageHeight=outroLayer.clientHeight||stage.clientHeight;
  const sheetHeight=outroTruckWidth*1.038*809/2880;
  const sideY=.43-(sheetHeight*.437/Math.max(1,stageHeight));
  const sheetY=.58+(sideY-.58)*flatten;
  const sideIn=ramp(p,.323,.357);
  const values={
   '--outro-reveal':peel,'--outro-art':sideIn,'--outro-type-alpha':ramp(p,.34,.414),
   '--outro-split-now':`${skyHeight}%`,'--outro-sheet-y':`${sheetY*100}%`,
   '--outro-sheet-alpha':1-sideIn,'--outro-lane-alpha':1-ramp(p,.19,.319),
   '--outro-lower-white':`${(1-flatten)*15}%`,'--outro-top-logo':1-ramp(p,.158,.19),
   '--outro-heading':heading,'--outro-heading-y':`${(1-heading)*17}px`,
   '--outro-type-x':`${79-245*moving}%`,'--outro-road-x':`${-1150*moving}px`,
   '--outro-wheel-angle':`${2870*moving}deg`,'--outro-truck-x':`${100*(truckX+(truckFinish-truckX)*trail)}%`,
   '--outro-cards':cards,'--outro-cards-y':`${(1-cards)*16}px`,
   '--outro-cards-x':`${-outroOffset*clamp(legalCardProgress)}px`
  };
  Object.entries(values).forEach(([key,value])=>outroLayer.style.setProperty(key,String(value)));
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
  if(current>roadEnd()-.18){loadNative();unified?.prepare();if(!unified?.ready&&!nativeReady)sourceTurn?.prepare();}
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
    nativeOutro.contentWindow?.deltaSource?.playBenefits(0);
    send(true);
    return;
   }
   if(e.source!==frame.contentWindow||e.origin!==location.origin)return;
   if(e.data?.type==='delta-center-ready'){ready=true;stage.classList.add('is-ready');send(true);}
   if(e.data?.type==='delta-center-motion-ready'){enhanced=true;send(true);}
   if(e.data?.type==='delta-route-chapter'&&Number.isInteger(e.data.index)){showChapter(e.data.index);if(e.data.index>=10)sourceTurn?.prepare();if(e.data.index>=0)docRoot.classList.add('delta-road-live');}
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


