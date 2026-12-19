const section=document.querySelector('#situation-center');
if(section){
 const stage=section.querySelector('.delta-center-stage'),frame=section.querySelector('iframe');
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
  if(force||Math.abs(lastProgress-current)>.00025||lastActive!==currentActive||lastX!==lookX||lastY!==lookY){
   frame.contentWindow?.postMessage({type:'delta-center-progress',progress:current,active:currentActive,lookX,lookY},location.origin);
   lastProgress=current;lastActive=currentActive;lastX=lookX;lastY=lookY;
  }
 }
 function update(){
  const rect=section.getBoundingClientRect(),rootTop=scrollRoot?.getBoundingClientRect().top||0;
  const span=Math.max(1,section.offsetHeight-stage.offsetHeight),travel=rootTop-rect.top;
  if(docRoot.classList.contains('delta-road-enabled')&&span>stage.offsetHeight){
   const oldSpan=span-.92*stage.offsetHeight,cut=roadEnd(),cutPx=oldSpan*cut;
   current=travel<=cutPx?clamp(travel/oldSpan):cut+(1-cut)*clamp((travel-cutPx)/(span-cutPx));
  }else current=clamp(travel/span);
  currentActive=rect.bottom>rootTop&&rect.top<rootTop+stage.clientHeight;
  // Do not cancel a drag on a few pixels of residual trackpad scrolling.
  if((drag||touch||lookX||lookY)&&(!canLook()||(!drag&&!touch&&Math.abs(current-lookProgress)>.012)))clearLook();
  surface.classList.toggle('is-available',canLook());
  const progress=enhanced&&currentActive&&painted!==null?painted:current;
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
   if(e.source!==frame.contentWindow||e.origin!==location.origin)return;
   if(e.data?.type==='delta-center-ready'){ready=true;stage.classList.add('is-ready');send(true);}
   if(e.data?.type==='delta-center-motion-ready'){enhanced=true;send(true);}
   if(e.data?.type==='delta-route-chapter'&&Number.isInteger(e.data.index)){showChapter(e.data.index);if(e.data.index>=0)docRoot.classList.add('delta-road-live');}
   if(e.data?.type==='delta-center-planet-ready')stage.classList.add('has-space-planet');
   if(e.data?.type==='delta-center-painted'&&Number.isFinite(e.data.progress))painted=clamp(e.data.progress);
   if(e.data?.type==='delta-center-unavailable'){
    failed=true;docRoot.classList.remove('delta-road-live','delta-road-enabled');showChapter(-1);clearLook();stage.classList.remove('is-ready');stage.classList.add('is-fallback');section.classList.add('center-static');
    window.smoothScroll?.resize?.();dispatchEvent(new Event('delta:catalog-layout'));
   }
  });
  frame.addEventListener('load',()=>{
   enhanced=false;painted=null;showChapter(-1);stage.classList.remove('has-space-planet');
   try {
    const doc=frame.contentDocument;
    if(doc&&frame.contentWindow.location.origin===location.origin&&frame.contentWindow.location.pathname.endsWith('/delta-situation-center.html')){
     const script=doc.createElement('script');
     script.src=new URL('delta-center-flight.js?v=15',document.baseURI).href;
     doc.head.append(script);
    }
   } catch {}
   send(true);
  });
  requestAnimationFrame(update);
 }else{stage.classList.add('is-fallback');}
}


