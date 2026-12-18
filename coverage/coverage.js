import {i as gsap,r as ScrollTrigger} from '../native/vendor-gsap-GRoENYFU.js';
import {o as RevealText} from '../native/layout-BqW6AIsF.js';
const section=document.querySelector('#coverage');
if(innerWidth<=767)section.querySelector('.coverage-svg').setAttribute('viewBox','15.00 23.00 971.61 580.00');
const observer=new IntersectionObserver(entries=>{section.classList.toggle('is-active',entries.some(e=>e.isIntersecting)&&!document.hidden);},{root:innerWidth<=767?document.querySelector('.body-inner'):null,threshold:.08});observer.observe(section);
document.addEventListener('visibilitychange',()=>{if(document.hidden)section.classList.remove('is-active');else{const r=section.getBoundingClientRect();section.classList.toggle('is-active',r.top<innerHeight&&r.bottom>0);}});
function go(){const current=innerWidth>767?window.scrollY:document.querySelector('.body-inner').scrollTop;const y=section.getBoundingClientRect().top+current-65;if(window.smoothScroll)window.smoothScroll.scrollTo(y,{immediate:true});else section.scrollIntoView();}
for(const button of document.querySelectorAll('[data-coverage-nav]'))button.addEventListener('click',go);
if(location.hash==='#coverage'){if(document.body.dataset.sceneReady==='true')requestAnimationFrame(go);else{const ready=new MutationObserver(()=>{if(document.body.dataset.sceneReady==='true'){ready.disconnect();requestAnimationFrame(go);}});ready.observe(document.body,{attributes:true,attributeFilter:['data-scene-ready']});}}

function revealHeading(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 gsap.registerPlugin(ScrollTrigger);
 const heading=section.querySelector('#coverage-heading');
 const reveal=new RevealText({el:heading,paused:true});
 const animation=reveal.animation;
 animation.pause(0);
 ScrollTrigger.create({
   trigger:heading,start:'top 85%',
   onEnter:()=>animation.play(),
   onEnterBack:()=>animation.play(),
   onLeaveBack:()=>animation.reverse()
 });
 const rect=heading.getBoundingClientRect();
 if(rect.top<innerHeight*.85&&rect.bottom>0)animation.progress(1).pause();
 ScrollTrigger.refresh();
}
if(document.body.dataset.sceneReady==='true')revealHeading();
else{const ready=new MutationObserver(()=>{if(document.body.dataset.sceneReady==='true'){ready.disconnect();revealHeading();}});ready.observe(document.body,{attributes:true,attributeFilter:['data-scene-ready']});}
