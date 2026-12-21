import {i as gsap,r as ScrollTrigger} from './native/vendor-gsap-GRoENYFU.js';
import {Service} from './native/service.js';
import {FrameSequence} from './native/frame-sequence-DVzLzLQ6.js';
import {n as smoothScroll} from './native/lenis-_dxIi_hK.js';
import {c as viewport,t as toPx} from './native/helpers-1Wl9fi6w.js';
window.smoothScroll=smoothScroll;
gsap.registerPlugin(ScrollTrigger);
const service=new Service();
const desktop=viewport.w>767;
const flags=new URLSearchParams(location.search);
const reordered=flags.has('reordered');
let framesReady=Promise.resolve(),sequence;
if(reordered)document.documentElement.classList.add('source-reordered');
if(reordered&&flags.has('singletruck'))document.documentElement.classList.add('source-single-truck');
if(reordered&&flags.has('narrow'))document.documentElement.classList.add('source-narrow');
service.el=document.querySelector(desktop?'.home-service-wrap':'.home-service-mb');
gsap.set('.home-service-stick.second-screen',{top:0});
gsap.set('.home-service-truck-cont,.home-service-main,.home-service-main-inner',{autoAlpha:1});
await Promise.all([...service.el.querySelectorAll('img')].map(im=>im.decode().catch(()=>{})));
await document.fonts.ready;
smoothScroll.reInit();
if(desktop){
 service.animationScrubDesktop();
 service.initSpeedometer();
 {
 const names=await fetch('./assets/frames.json').then(r=>r.json());
 let ready;
 if(reordered)framesReady=new Promise(r=>{ready=r});
 sequence=new FrameSequence({
  canvas:document.querySelector('.home-service-truck-sq'),
  frames:names.map(name=>'assets/'+name),
  windowed:!reordered,onReady:ready,onProgress:loaded=>{document.documentElement.dataset.sourceFrames=String(loaded);},fit:'contain',clear:true,concurrency:6,progressive:true,lerp:1,
  scrollTrigger:{trigger:document.querySelector('.home-service-second-screen'),start:()=>`bottom-=${toPx(180,'vh')} bottom`,end:()=>`bottom-=${toPx(100,'vh')} bottom`,scrub:true}
 });
 }
}else{
 gsap.set('.home-service-mb-truck-stick',{y:toPx(107,'rem')});
 gsap.set('.home-service-mb-truck.truck-body',{autoAlpha:1});
 service.animationScrubMobile();
}
service.animationReveal();
ScrollTrigger.refresh();
const tr=k=>service[k]?.scrollTrigger;
const go=y=>{
 smoothScroll.scrollTo(y,{immediate:true,force:true});
 ScrollTrigger.update();
};
window.deltaSource={
 desktop,
 range:k=>({start:tr(k)?.start,end:tr(k)?.end}),
 go,
};
await framesReady;
if(desktop&&reordered){
 const {bindSourceOutro}=await import('./delta-source-outro.js?v=20.4.1');
 sequence._st?.disable(false);
 // The source junction already wears the white DELTA roof mark. Keep
 // that same decal on the nearly overhead frames until the roof tilts away.
 const roof=new Image();roof.src='./assets/delta.svg';
 await roof.decode().catch(()=>{});
 let painted=-1;
 const renderSourceFrame=i=>{
  const frame=Math.round(i*(sequence.totalFrames-1));
  if(frame!==painted||sequence._lastRenderedRawFrame!==frame){
   sequence._lastRenderedRawFrame=-1;
   sequence._renderFrame(frame);
   const still=sequence.images[frame],opacity=Math.min(1,Math.max(0,(frame-35)/8));
   if(still?.naturalWidth&&roof.naturalWidth&&opacity){
    const c=sequence.ctx,fit=sequence._computeDrawParams(still.naturalWidth,still.naturalHeight,sequence._displayWidth,sequence._displayHeight);
    const w=fit.dw*.31,h=w*82/421;
    c.save();c.globalAlpha=opacity;c.drawImage(roof,fit.dx+fit.dw*.392-w/2,fit.dy+fit.dh*.505-h/2,w,h);c.restore();
   }
   painted=frame;
  }
  document.documentElement.dataset.sourceFrame=String(frame);
 };
 window.deltaSource.play=bindSourceOutro({service,go,renderSourceFrame});
 window.deltaSource.play(0);
}
document.documentElement.dataset.sourceReady='true';
if(parent!==window)parent.postMessage({type:'delta-native-benefits-ready'},location.origin);
