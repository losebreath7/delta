import {i as e,r as c} from '../native/vendor-gsap-GRoENYFU.js';
import {c as t,t as f} from '../native/helpers-1Wl9fi6w.js';
import {a as i,o as m,s as h} from '../native/layout-BqW6AIsF.js';
e.registerPlugin(c);
class Partners {
setup(){$(this.el).find(".home-partners-item[data-partners-placeholder]").remove();let e=5;t.w<=767?e=2:t.w<=991&&(e=4);const a=$(this.el).find(".home-partners-item.is-empty").first();a.length&&$(this.el).find(".home-partners-list").each(function(){const c=$(this).find(".home-partners-item:not(.is-empty)").length%e;if(0!==c){const t=e-c;for(let e=0;e<t;e++){const e=a.clone();e.attr("data-partners-placeholder",""),$(this).append(e)}}})}animationReveal(){new h({triggerInit:this.el,scrollTrigger:{trigger:$(this.el).find(".home-partners")},tweenArr:()=>[new m({el:$(this.el).find(".home-partners-label .txt").get(0)}),new m({el:$(this.el).find(".home-partners-cate .txt").get(0)})]}),e.set($(this.el).find(".home-partners-item"),{autoAlpha:0}),c.batch($(this.el).find(".home-partners-item"),{start:"top 85%",batchMax:t.w>991?5:4,once:!0,onEnter:a=>{a.forEach((a,c)=>{e.set(a,{autoAlpha:1}),new h({triggerInit:a,timeline:e.timeline({delay:.15*c}),tweenArr:()=>[new i({el:a,from:{y:f(10,"rem")}})]})})}})}
}

const el=document.querySelector('.delta-partners-wrap');
let initialized=false;
function init(){if(initialized)return;initialized=true;const instance=new Partners();instance.el=el;instance.setup();if(!matchMedia('(prefers-reduced-motion: reduce)').matches)instance.animationReveal();c.refresh();}
if(document.body.dataset.sceneReady==='true')init();else{const observer=new MutationObserver(()=>{if(document.body.dataset.sceneReady==='true'){observer.disconnect();init();}});observer.observe(document.body,{attributes:true,attributeFilter:['data-scene-ready']});}
for(const button of document.querySelectorAll('[data-partners-nav]'))button.addEventListener('click',()=>{const current=innerWidth>767?window.scrollY:document.querySelector('.body-inner').scrollTop;const y=document.querySelector('#partners').getBoundingClientRect().top+current-70;if(window.smoothScroll)window.smoothScroll.scrollTo(y,{immediate:true});else el.scrollIntoView();});
