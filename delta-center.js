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
  const end=clamp((current-.91)/.09);
  stage.style.setProperty('--center-copy-opacity',String(1-clamp(current/.17)));
  stage.style.setProperty('--center-globe-opacity',String(clamp((current-.9)/.045)));
  stage.style.setProperty('--center-globe-scale',String(.04+end*2.7));
  stage.style.setProperty('--center-globe-fade',String(1-clamp((current-.98)/.02)));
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
  frame.addEventListener('load',()=>send(true));
  requestAnimationFrame(update);
 }else{stage.classList.add('is-fallback');}
}
