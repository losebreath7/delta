/* One live monitoring iframe, promoted above the sticky story only during
 * its final camera reframe. It never reloads or creates a duplicate truck. */
export function monitorHandoff(stage,nativeFrame,phone){
 const section=document.getElementById('delta-hero-reveal-section');
 const frame=document.getElementById('delta-hero-reveal-frame');
 if(!section||!frame)return {update(){},preload(){}};
 const dock=phone?section.closest('.delta-dock'):null;
 const clamp=t=>Math.max(0,Math.min(1,t));
 let available=false,previous='',nativeHidden=false,api=null,final=false;
 const preload=()=>{if(phone&&frame.loading==='lazy')frame.loading='eager';if(!frame.getAttribute('src'))frame.src=frame.dataset.src;};
 function hideNativeTruck(yes){
  if(phone){phone.hide(yes);return;}
  let truck;
  try{truck=nativeFrame.contentDocument?.querySelector('.home-service-truck')}catch{}
  if(!truck||nativeHidden===yes)return;
  nativeHidden=yes;
  if(yes)truck.style.setProperty('opacity','0','important');
  else truck.style.removeProperty('opacity');
 }
 function getApi(){
  try{return frame.contentWindow?.deltaMonitorHandoff}catch{return null}
 }
 frame.addEventListener('load',()=>{available=false;api=null;previous='';hideNativeTruck(false);});
 function nativeBounds(){
  if(phone)return phone.bounds();
  try{
   const sprite=nativeFrame.contentDocument?.querySelector('.home-service-truck-car');
   if(!sprite)return null;
   const spriteBox=sprite.getBoundingClientRect(),nativeBox=nativeFrame.getBoundingClientRect();
   const k=nativeBox.width/nativeFrame.contentWindow.innerWidth;
   if(!(k>0&&spriteBox.width>0))return null;
   return {x:nativeBox.x+spriteBox.x*k,y:nativeBox.y+spriteBox.y*k,w:spriteBox.width*k};
  }catch{return null;}
 }
 function update(p,nativeReady,rootTop=0){
  if(p>.25&&!available)preload();
  const next=section.getBoundingClientRect();
  const remaining=dock?dock.getBoundingClientRect().bottom-next.height-rootTop:next.top-rootTop;
  const screen=stage.getBoundingClientRect();
  api=getApi();available=!!api?.ready;
  const phase=dock?clamp(1-remaining/(1.68*next.height)):clamp((p-.885)/.115);
  // From the pinned story all the way to the following section's natural
  // top, the very same iframe is drawn at viewport coordinates.
  const overlay=available&&nativeReady&&p>=.885&&remaining>1&&screen.bottom>rootTop;
  if(dock&&dock.classList.contains('is-present')!==(overlay||remaining<=1)){
   dock.classList.toggle('is-present',overlay||remaining<=1);
   window.dispatchEvent(new Event('delta:edge-change'));
  }
  if(!overlay){
   if(section.classList.contains('monitor-handoff')){
    section.classList.remove('monitor-handoff');
    frame.style.removeProperty('translate');
    frame.style.removeProperty('pointer-events');
    api?.settle();
    frame.removeAttribute('tabindex');
   }
   final=false;
   hideNativeTruck(false);previous='';
   return;
  }
  const b=nativeBounds();
  if(!b){hideNativeTruck(false);return;}
  section.classList.add('monitor-handoff');
  if(!dock)frame.style.translate='0 '+(rootTop-next.top)+'px';
  // Once controls appear, stop the camera from resetting user selections.
  if(phase>=.86||(final&&phase>.48)||api.engaged&&phase>.45){
   if(!final){api.settle();final=true;previous='';}
   // At the exact docked frame the visitor may interact immediately, even
   // while the following document section is catching up.
   frame.style.pointerEvents='auto';frame.removeAttribute('tabindex');
   hideNativeTruck(true);return;
  }
  final=false;
  frame.style.pointerEvents=phase>=.45?'auto':'none';
  if(phase>=.45)frame.removeAttribute('tabindex');else frame.tabIndex=-1;
  const smooth=phase*phase*(3-2*phase);
  const position=phase>=.91?1:clamp(phase/.91);
  const key=[phase.toFixed(5),b.x,b.y,b.w,next.top,rootTop].join(':');
  if(key!==previous){
   previous=key;
   // The exact same side profile as the native animation is drawn once;
   // camera motion reframes its measured starting box to the approved layout.
   api.paint({x:b.x-frame.getBoundingClientRect().x,y:b.y-rootTop-(dock?frame.offsetTop:0),w:b.w,phase,position,smooth});
  }
  hideNativeTruck(true);
  // At the end retain the painted frame, not the native truck, while the
  // normal document scroll brings the monitor section under that frame.
 }
 return {update,preload};
}
