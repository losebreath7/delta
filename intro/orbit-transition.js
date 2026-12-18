import {i as gsap,r as ScrollTrigger} from '../native/vendor-gsap-GRoENYFU.js';
gsap.registerPlugin(ScrollTrigger);
const section=document.querySelector('.delta-orbit-scroll');
if(section){
 const q=s=>section.querySelector(s);
 const tl=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:section,start:'top top',end:'bottom bottom',scrub:1.15,invalidateOnRefresh:true}});
 tl.to(q('.delta-orbit-truck'),{y:'-15vh',duration:1},0)
 .to(q('.delta-orbit-ocean'),{scale:0.75,duration:2.5},0)
 .to(q('.delta-orbit-bridge'),{scale:.018,duration:2.5},0)
 .to(q('.delta-orbit-truck'),{scale:.018,duration:2.5},0)
 .to(q('.delta-orbit-clouds'),{opacity:.94,scale:1.4,duration:1.1},1.2)
 .to(q('.delta-orbit-clouds'),{opacity:0,scale:2.3,duration:1.4},2.5)
 .to(q('.delta-orbit-space'),{opacity:1,duration:1.3},2.25)
 .to(q('.delta-orbit-earth'),{opacity:1,y:'-12vh',duration:1.5},2.5)
 .to(q('.delta-orbit-earth'),{scale:.72,y:'7vh',duration:1.5},3.8)
 .to(q('.delta-orbit-satellite'),{opacity:1,duration:.3},3.45)
 .fromTo(q('.delta-orbit-satellite'),{x:'80vw',y:'35vh',scale:.35,rotation:-12},{x:'-92vw',y:'-48vh',scale:1.4,rotation:4,duration:1.55,immediateRender:false},3.45)
 .to(q('.delta-orbit-satellite'),{opacity:0,duration:.3},4.7);
}
