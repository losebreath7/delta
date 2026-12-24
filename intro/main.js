import './space.js';
import {createPlanet} from './planet/createPlanet.js?v=phone4';
import {initScrollScenes} from './journey.js?v=type1';
import {r as ScrollTrigger} from '../native/vendor-gsap-GRoENYFU.js';
if(document.body.dataset.sceneReady!=='true')await new Promise(resolve=>{const observer=new MutationObserver(()=>{if(document.body.dataset.sceneReady==='true'){observer.disconnect();resolve();}});observer.observe(document.body,{attributes:true,attributeFilter:['data-scene-ready']});});
await document.fonts.ready;
const canvas=document.querySelector('#planet');
if(matchMedia('(max-width:767px)').matches){
 document.querySelector('#planet-note').textContent='СМАХНИТЕ ВБОК, ЧТОБЫ ВРАЩАТЬ';
 canvas.setAttribute('aria-label','Интерактивная планета DELTA. Смахните вбок для вращения, вверх или вниз для прокрутки страницы.');
}
const planet=createPlanet(canvas,{errorEl:document.querySelector('#planet-error')});
planet.resize();
window.addEventListener('resize',()=>planet.resize());
canvas.addEventListener('pointerdown',()=>{document.querySelector('#planet-note').style.opacity=0;});
const heroWatch=new IntersectionObserver(([entry])=>{const covered=document.querySelector('#hero-rise')?.dataset.covered==='1';if(entry.isIntersecting&&!covered&&!document.hidden)planet.resume();else planet.pause();},{root:innerWidth<=767?document.querySelector('.body-inner'):null,threshold:.15});
heroWatch.observe(document.querySelector('.hero'));
document.addEventListener('visibilitychange',()=>{const r=canvas.getBoundingClientRect();if(document.hidden||r.bottom<=0||r.top>=innerHeight||document.querySelector('#hero-rise').dataset.covered==='1')planet.pause();else planet.resume();});
initScrollScenes();
window.deltaLoaded?.("layout");
ScrollTrigger.refresh();
const dialog=document.querySelector('#certificates');
for(const link of document.querySelectorAll('.delta-intro a[href^="#"]'))link.addEventListener('click',event=>{
 const target=document.querySelector(link.getAttribute('href'));if(!target)return;
 event.preventDefault();
 if(link.hasAttribute('data-certificates')){dialog.showModal();dialog.focus({preventScroll:true});window.smoothScroll?.stop();return;}
 // Use the existing catalog gate rather than scrolling to a hidden section.
 if(innerWidth<=767&&target.id==='catalog'){
  const gate=document.getElementById('delta-open-catalog');
  if(gate){gate.click();return;}
 }
 const current=innerWidth>767?scrollY:document.querySelector('.body-inner').scrollTop;const y=target.getBoundingClientRect().top+current;
 if(window.smoothScroll)window.smoothScroll.scrollTo(y,{immediate:true});else target.scrollIntoView();
});
dialog.querySelector('button').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>window.smoothScroll?.start());
window.addEventListener('pagehide',()=>planet.pause());
window.addEventListener('pageshow',event=>{if(event.persisted){const r=canvas.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)planet.resume();}});
document.body.dataset.introReady='true';
