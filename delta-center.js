const section=document.querySelector('#situation-center');
if(section){
 const stage=section.querySelector('.delta-center-stage'),frame=section.querySelector('iframe');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const scrollRoot=innerWidth<=767?document.querySelector('.body-inner'):null;
 let ready=false,failed=false,loaded=false,lastProgress=-1,lastActive=null;
 const clamp=x=>Math.min(1,Math.max(0,x));
 let current=0,currentActive=false;
 function send(force=false){
  if(!loaded||failed)return;
  if(force||Math.abs(lastProgress-current)>.00025||lastActive!==currentActive){
   frame.contentWindow?.postMessage({type:'delta-center-progress',progress:current,active:currentActive},location.origin);
   lastProgress=current;lastActive=currentActive;
  }
 }
 function update(){
  const rect=section.getBoundingClientRect(),rootTop=scrollRoot?.getBoundingClientRect().top||0;
  current=clamp((rootTop-rect.top)/Math.max(1,section.offsetHeight-stage.offsetHeight));
  currentActive=rect.bottom>rootTop&&rect.top<rootTop+stage.clientHeight;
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
     script.src=new URL('delta-center-flight.js?v=2',document.baseURI).href;
     doc.head.append(script);
    }
   } catch {}
   send(true);
  });
  requestAnimationFrame(update);
 }else{stage.classList.add('is-fallback');}
}
