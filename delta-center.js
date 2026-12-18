const section=document.querySelector('#situation-center');
if(section){
 const stage=section.querySelector('.delta-center-stage'),frame=section.querySelector('iframe');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const scrollRoot=innerWidth<=767?document.querySelector('.body-inner'):null;
 let ready=false,failed=false,loaded=false,lastProgress=-1,lastActive=null;
 const clamp=x=>Math.min(1,Math.max(0,x));
 let current=0,currentActive=false;
 let drag=null,touchDrag=null,lookX=0,lookY=0,lastX=Infinity,lastY=Infinity,lookProgress=0;
 const surface=stage;
 const lookEnabled=()=>ready&&!failed&&currentActive&&current>.23&&current<.59;
 const cap=(n,limit)=>Math.max(-limit,Math.min(limit,n));
 function cancelDrag(reset=false){
  if(drag){const id=drag.id;drag=null;if(surface.hasPointerCapture?.(id))surface.releasePointerCapture(id);}
  if(reset){touchDrag=null;lookX=lookY=0;}
  surface.classList.remove('delta-looking');
 }
 if(!reduced){
  surface.style.touchAction='pan-y pinch-zoom';
  surface.addEventListener('pointerdown',e=>{
   if(e.pointerType==='touch'||!lookEnabled()||!e.isPrimary||e.button!==0||e.target.closest?.('button,a,input'))return;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,touch:e.pointerType==='touch',moving:false};
   lookProgress=current;
  });
  surface.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId||!lookEnabled())return;
   const absX=Math.abs(e.clientX-drag.startX),absY=Math.abs(e.clientY-drag.startY);
   if(!drag.moving){
    if(drag.touch&&absY>8&&absY>absX*1.12){cancelDrag();return;}
    if(drag.touch?absX<8||absX<absY*1.18:Math.max(absX,absY)<3)return;
    drag.moving=true;
    surface.setPointerCapture?.(e.pointerId);
    surface.classList.add('delta-looking');
   }
   const k=drag.touch ? .007 : .0045;
   lookX=cap(lookX+(drag.x-e.clientX)*k,1.05);
   lookY=cap(lookY+(drag.y-e.clientY)*k,.34);
   drag.x=e.clientX;drag.y=e.clientY;
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture']){
   surface.addEventListener(name,e=>{
    if(drag?.id!==e.pointerId)return;
    if(name==='pointerup'&&drag.moving&&lookEnabled()&&e.clientX>0&&e.clientY>0){
     const k=drag.touch ? .007 : .0045;
     lookX=cap(lookX+(drag.x-e.clientX)*k,1.05);
     lookY=cap(lookY+(drag.y-e.clientY)*k,.34);
    }
    cancelDrag(name==='pointercancel');
   });
  }
  surface.addEventListener('pointerleave',()=>{if(drag&&!drag.moving)cancelDrag();});
  surface.addEventListener('touchstart',e=>{
   if(!lookEnabled()||e.touches.length!==1){touchDrag=null;return;}
   const t=e.touches[0];
   touchDrag={id:t.identifier,x:t.clientX,y:t.clientY,startX:t.clientX,startY:t.clientY,horizontal:false};
   lookProgress=current;
  },{passive:true});
  surface.addEventListener('touchmove',e=>{
   if(!touchDrag||!lookEnabled()||e.touches.length!==1)return;
   const t=e.touches[0];
   if(t.identifier!==touchDrag.id)return;
   const dx=Math.abs(t.clientX-touchDrag.startX),dy=Math.abs(t.clientY-touchDrag.startY);
   if(!touchDrag.horizontal){
    if(dy>7&&dy>dx){touchDrag=null;return;}
    if(dx<8||dx<dy*1.12)return;
    touchDrag.horizontal=true;surface.classList.add('delta-looking');
   }
   if(e.cancelable)e.preventDefault();
   lookX=cap(lookX+(touchDrag.x-t.clientX)*.007,1.05);
   lookY=cap(lookY+(touchDrag.y-t.clientY)*.007,.34);
   touchDrag.x=t.clientX;touchDrag.y=t.clientY;
  },{passive:false});
  for(const name of ['touchend','touchcancel'])surface.addEventListener(name,()=>{
   touchDrag=null;surface.classList.remove('delta-looking');
  },{passive:true});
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
  current=clamp((rootTop-rect.top)/Math.max(1,section.offsetHeight-stage.offsetHeight));
  currentActive=rect.bottom>rootTop&&rect.top<rootTop+stage.clientHeight;
  if((drag||touchDrag||lookX||lookY)&&(!lookEnabled()||Math.abs(current-lookProgress)>.004))cancelDrag(true);
  surface.classList.toggle('delta-look-available',lookEnabled());
  const end=clamp((current-.94)/.06);
  stage.style.setProperty('--center-copy-opacity',String(1-clamp(current/.17)));
  stage.style.setProperty('--center-globe-opacity',String(clamp((current-.94)/.035)));
  stage.style.setProperty('--center-globe-scale',String(.04+end*2.7));
  stage.style.setProperty('--center-globe-fade',String(1-clamp((current-.99)/.01)));
  stage.style.setProperty('--center-end',String(clamp((current-.985)/.015)));
  send();
  requestAnimationFrame(update);
 }
 if(!reduced){
  const preload=new IntersectionObserver(entries=>{
   if(entries.some(e=>e.isIntersecting)&&!loaded){loaded=true;frame.src=frame.dataset.src;preload.disconnect();}
  },{root:scrollRoot,rootMargin:'110% 0px'});
  preload.observe(section);
  addEventListener('message',e=>{
   if(e.source!==frame.contentWindow||e.origin!==location.origin)return;
   if(e.data?.type==='delta-center-ready'){ready=true;stage.classList.add('is-ready');send(true);}
   if(e.data?.type==='delta-center-unavailable'){failed=true;stage.classList.remove('is-ready');stage.classList.add('is-fallback');section.classList.add('center-static');window.smoothScroll?.resize?.();dispatchEvent(new Event('delta:catalog-layout'));}
  });
  frame.addEventListener('load',()=>{
   // The scene and its controller are same-origin. A failed enhancement leaves V15 usable.
   try {
    const doc=frame.contentDocument;
    if(doc&&frame.contentWindow.location.origin===location.origin&&frame.contentWindow.location.pathname.endsWith('/delta-situation-center.html')){
     const script=doc.createElement('script');
     script.src=new URL('delta-center-flight.js?v=3',document.baseURI).href;
     doc.head.append(script);
    }
   } catch {}
   send(true);
  });
  requestAnimationFrame(update);
 }else{stage.classList.add('is-fallback');}
}

