import {i as gsap,r as ScrollTrigger} from './native/vendor-gsap-GRoENYFU.js';
import {Service} from './native/service.js';
import {FrameSequence} from './native/frame-sequence-DVzLzLQ6.js';
import {n as smoothScroll} from './native/lenis-_dxIi_hK.js';
import {c as viewport,t as toPx} from './native/helpers-1Wl9fi6w.js';
window.smoothScroll=smoothScroll;
gsap.registerPlugin(ScrollTrigger);
const service=new Service();
const desktop=viewport.w>767;
const copyOnly=new URLSearchParams(location.search).has('copy');
if(copyOnly)document.documentElement.classList.add('source-copy-only');
service.el=document.querySelector(desktop?'.home-service-wrap':'.home-service-mb');
gsap.set('.home-service-stick.second-screen',{top:0});
gsap.set('.home-service-truck-cont,.home-service-main,.home-service-main-inner',{autoAlpha:1});
await Promise.all([...service.el.querySelectorAll('img')].map(im=>im.decode().catch(()=>{})));
await document.fonts.ready;
smoothScroll.reInit();
if(desktop){
 service.animationScrubDesktop();
 service.initSpeedometer();
 if(!copyOnly){
 const names=await fetch('./assets/frames.json').then(r=>r.json());
 new FrameSequence({
  canvas:document.querySelector('.home-service-truck-sq'),
  frames:names.map(name=>'assets/'+name),
  windowed:true,fit:'contain',clear:true,concurrency:6,progressive:true,lerp:1,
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
document.documentElement.dataset.sourceReady='true';

const clamp=x=>Math.max(0,Math.min(1,x));
const phase=(p,a,b)=>clamp((p-a)/(b-a));
const ease=x=>x*x*(3-2*x);
const html=document.documentElement;
const moveRange=tr('tlMoveTruckIn'),rotateRange=tr('tlTruckRot');
const seed=.21;
const finish=()=>clamp((rotateRange.start-moveRange.start-200)/(moveRange.end-moveRange.start));
let last=-1;
window.deltaSource.play=function(p){
 if(!desktop||!moveRange||!rotateRange||Math.abs(last-p)<1e-5)return;
 last=p;
 const rotEnd=.38;
 const turning=p<rotEnd;
 html.classList.toggle('source-reverse',turning);
 html.dataset.sourcePhase=turning?'turn':p>.86?'exit':'benefits';
 const align=turning?0:1-ease(phase(p,rotEnd,.475));
 const leave=ease(phase(p,.855,.985));
 html.style.setProperty('--source-truck-x',`${align*6.8+leave*117}vw`);
 html.style.setProperty('--source-truck-scale',String(1-.055*align));
 // Drive the existing DELTA scroll triggers, not replacement tweens.
 // Their rotation is reversed; their advantages timeline runs forward.
 const y=turning
   ? rotateRange.end-15-(rotateRange.end-rotateRange.start-24)*phase(p,.125,rotEnd)
   : moveRange.start+(moveRange.end-moveRange.start)*(seed+(finish()-seed)*phase(p,rotEnd,.823));
 go(y);
 html.dataset.sourceTime=String(y);
};
if(parent!==window)parent.postMessage({type:'delta-native-benefits-ready'},location.origin);

// The parent supplies the only vehicle. Preserve all original DESKTOP text and
// road tweens while rendering no second set of cab/container pixels.
window.deltaSource.playBenefits=function(q){
 if(!desktop||!moveRange||!rotateRange)return;
 html.classList.add('source-copy-only');
 html.classList.remove('source-reverse');
 html.dataset.sourcePhase='benefits';
 const v=clamp(q);
 const y=moveRange.start+(moveRange.end-moveRange.start)*(seed+(finish()-seed)*v);
 if(Math.abs(y-(+html.dataset.sourceTime||-100))<.055)return;
 html.dataset.sourceTime=String(y);
 go(y);
};
