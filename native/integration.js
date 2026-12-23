import {i as gsap,r as ScrollTrigger} from './vendor-gsap-GRoENYFU.js';
import {Service} from './service.js';
import {FrameSequence} from './frame-sequence-DVzLzLQ6.js';
import {n as smoothScroll} from './lenis-_dxIi_hK.js';
import {c as viewport,t as toPx} from './helpers-1Wl9fi6w.js';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(reduced){
 document.documentElement.classList.add('reduced-motion');
 for(const btn of document.querySelectorAll('[data-scene]'))btn.addEventListener('click',()=>{
  const selector=btn.dataset.scene==='advantages'?'.home-service-text-wrap':btn.dataset.scene==='quarry'?'.home-service-sub-content .home-service-sub-item[data-background="quarry"]':'.home-service-sub-content';document.querySelector(selector).scrollIntoView({behavior:'instant'});
 });
 document.body.dataset.sceneReady='true';
}else{
window.smoothScroll=smoothScroll;
gsap.registerPlugin(ScrollTrigger);
const service=new Service();service.el=document.querySelector('.home-service-wrap');
// Set the exact state left by the preceding crane timeline, which is not part of DELTA 4–5.
gsap.set('.home-service-truck',{x:0,autoAlpha:1});
if(viewport.w>767)gsap.set('.home-service-stick.second-screen',{top:0});
gsap.set('.home-service-truck-cont,.home-service-main,.home-service-main-inner',{autoAlpha:1});
const images=[...document.querySelectorAll('.home-service-wrap img')];
await Promise.all(images.map(im=>im.decode().catch(()=>{})));
await document.fonts.ready;
smoothScroll.reInit();
let sequence, cityAnimation;
if(viewport.w>767){
 cityAnimation=gsap.context(()=>service.animationScrubDesktop());service.initSpeedometer();
 const names=await fetch('assets/frames.json').then(r=>r.json());
 sequence=new FrameSequence({canvas:document.querySelector('.home-service-truck-sq'),frames:names.map(name=>'assets/'+name),windowed:true,fit:'contain',clear:true,concurrency:6,progressive:true,lerp:1,scrollTrigger:{trigger:document.querySelector('.home-service-second-screen'),start:()=>`bottom-=${toPx(180,'vh')} bottom`,end:()=>`bottom-=${toPx(100,'vh')} bottom`,scrub:true}});
}else{
 // Exact end state of the crane phase before the mobile benefits begin.
 gsap.set('.home-service-mb-truck-stick',{y:toPx(107,'rem')});
 gsap.set('.home-service-mb-truck.truck-body',{autoAlpha:1});
 service.animationScrubMobile();
}
service.animationReveal();
ScrollTrigger.refresh();
if(viewport.w>767 && window.scrollY<=service.tlMoveTruckIn.scrollTrigger.start){
 gsap.set('.home-service-main,.home-service-truck-cont,.home-service-main-inner',{autoAlpha:1});
}
let previousWidth=innerWidth, previousHeight=innerHeight, resizeFrame;
const room=document.querySelector('#situation-center'),scroller=document.querySelector('.body-inner');
let anchor,lastStageHeight=room?.firstElementChild.offsetHeight;
function rememberPosition(){
 if(previousWidth!==innerWidth||!room||room.firstElementChild.offsetHeight!==lastStageHeight)return;
 const box=room.getBoundingClientRect();
 const length=room.offsetHeight-room.firstElementChild.offsetHeight;
 anchor=box.top>0?null:box.top>=-length?{fraction:-box.top/length}:{after:-box.top-length};
}
window.addEventListener('scroll',rememberPosition,{passive:true});
scroller.addEventListener('scroll',rememberPosition,{passive:true});
window.addEventListener('resize',()=>{
 cancelAnimationFrame(resizeFrame);
 resizeFrame=requestAnimationFrame(()=>{
   const changedLayout=(previousWidth>767)!==(innerWidth>767);
   if(innerWidth===previousWidth&&room?.firstElementChild.offsetHeight===lastStageHeight)return;
   const prior=anchor;
   if(changedLayout){
    smoothScroll.reInit();
    ScrollTrigger.defaults({scroller:innerWidth<=767?scroller:window});
   }
   if(cityAnimation && (previousWidth!==innerWidth || previousHeight!==innerHeight)){
     cityAnimation.revert();
     cityAnimation=gsap.context(()=>service.animationScrubDesktop());
   }
   previousWidth=innerWidth;previousHeight=innerHeight;lastStageHeight=room?.firstElementChild.offsetHeight;
   smoothScroll.resize?.();ScrollTrigger.refresh();
   if(prior&&room){
    const y=innerWidth<=767?scroller.scrollTop:scrollY;
    const length=room.offsetHeight-room.firstElementChild.offsetHeight;
    const travel=prior.after!=null?length+prior.after:length*prior.fraction;
    smoothScroll.scrollTo(y+room.getBoundingClientRect().top+travel,{immediate:true,force:true});
   }
 });
});
for(const btn of document.querySelectorAll('[data-scene]')) btn.addEventListener('click',()=>{
 let y;
 if(btn.dataset.scene==='quarry'){
  const prefix=viewport.w>767?'.home-service-sub-content':'.home-service-mb';
  const target=document.querySelector(prefix+' .home-service-sub-item[data-background="quarry"]');
  const current=viewport.w>767?window.scrollY:document.querySelector('.body-inner').scrollTop;
  y=target.getBoundingClientRect().top+current-innerHeight*.12;
 }else if(viewport.w>767){
  const move=service.tlMoveTruckIn.scrollTrigger,turn=service.tlTruckRot.scrollTrigger,road=service.tlRoadTransition.scrollTrigger;
  y=btn.dataset.scene==='advantages'?move.start+(move.end-move.start)*.50:btn.dataset.scene==='turn'?turn.start+(turn.end-turn.start)*.5:document.querySelector('.home-service-sub-content .home-service-title').getBoundingClientRect().top+window.scrollY-100;
 }else{
  const target=btn.dataset.scene==='advantages'?document.querySelector('.home-service-mb-second-screen'):document.querySelectorAll('.home-service-mb-text-wrap')[1];
  const scroller=document.querySelector('.body-inner');y=target.getBoundingClientRect().top+scroller.scrollTop-80;
 }
 smoothScroll.scrollTo(y,{immediate:true});ScrollTrigger.update();
});
document.body.dataset.sceneReady='true';

if(viewport.w>767){
 const third=document.querySelector('.home-service-third-screen');
 const items=[...document.querySelectorAll('.home-service-sub-content .home-service-sub-item')];
 const layoutIndustries=()=>{
  // offsetHeight ignores the absolutely positioned extension, avoiding a refresh feedback loop.
  third.style.setProperty('--delta-road-length',Math.ceil(third.offsetHeight+innerHeight*2)+'px');
  for(const photo of document.querySelectorAll('.delta-industry-background')){
   const item=items[Number(photo.dataset.sector)];
   // Walk layout offsets: reveal transforms must not shift the background boundaries.
   let top=0,node=item;
   while(node&&node!==third){top+=node.offsetTop;node=node.offsetParent;}
   photo.style.top=top+'px';photo.style.height=(Number(photo.dataset.sector)===items.length-1?item.offsetHeight+1:item.offsetHeight)+'px';
  }
 };
 layoutIndustries();ScrollTrigger.addEventListener('refresh',layoutIndustries);
 const industryResize=new ResizeObserver(layoutIndustries);
 industryResize.observe(document.querySelector('.home-service-sub-content'));
 industryResize.observe(document.querySelector('.delta-industries-heading'));
}else{
 const items=[...document.querySelectorAll('.home-service-mb .home-service-sub-item')];
 const layoutMobileIndustries=()=>items.forEach(item=>item.style.setProperty('--delta-mobile-offset',item.getBoundingClientRect().left+'px'));
 layoutMobileIndustries();ScrollTrigger.addEventListener('refresh',layoutMobileIndustries);
}

}

// Load backgrounds near their actual article, including the mobile scroller.
const desktop=innerWidth>767;
const articles=[...document.querySelectorAll((desktop?'.home-service-sub-content':'.home-service-mb')+' .home-service-sub-item')];
const observer=new IntersectionObserver(entries=>{
 for(const entry of entries){if(!entry.isIntersecting)continue;
  const article=entry.target,index=articles.indexOf(article);
  const layer=desktop?document.querySelector('.delta-industry-background[data-sector="'+index+'"]'):article;
  if(layer?.dataset.image){const image=new Image();image.src=layer.dataset.image;image.decode().then(()=>layer.style.setProperty('--sector-image','url("'+image.src+'")')).catch(()=>{});}
  observer.unobserve(article);
 }
},{root:desktop?null:document.querySelector('.body-inner'),rootMargin:'150% 0px'});
articles.forEach(article=>observer.observe(article));

window.addEventListener("delta:catalog-layout",()=>{if(!reduced){smoothScroll.resize?.();ScrollTrigger.refresh();}});
