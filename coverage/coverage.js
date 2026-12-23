const section=document.querySelector('#coverage');
const map=section.querySelector('.coverage-svg');
const phone=matchMedia('(max-width:767px)');
const compact=matchMedia('(max-aspect-ratio:7/5),(max-width:1000px),(max-height:560px),(min-aspect-ratio:5/2)');
function fitMap(){
 map.setAttribute('viewBox',phone.matches?'5 23 990 580':compact.matches?'0 23 1010 580':'-150 35 1300 615');
}
fitMap();
for(const query of [phone,compact])query.addEventListener('change',fitMap);
// Connect the Almaty marker to the office rule even after fonts or viewport change.
const office=section.querySelector('.coverage-office');
const leader=map.querySelector('.coverage-office-leader');
function alignOffice(){
 if(compact.matches)return;
 const matrix=map.getScreenCTM();
 if(!matrix||!matrix.a)return;
 const box=office.getBoundingClientRect();
 const end=new DOMPoint(box.left,box.top+.5).matrixTransform(matrix.inverse());
 const bend=Math.max(499,end.y);
 leader.setAttribute('d','M762.1 464.3 L810.1 '+bend+' H'+(end.x-10)+' L'+end.x+' '+end.y);
}
const layout=new ResizeObserver(alignOffice);
layout.observe(map);
layout.observe(office);
compact.addEventListener('change',alignOffice);
const observer=new IntersectionObserver(entries=>{section.classList.toggle('is-active',entries.some(e=>e.isIntersecting)&&!document.hidden);},{root:innerWidth<=767?document.querySelector('.body-inner'):null,threshold:.08});observer.observe(section);
document.addEventListener('visibilitychange',()=>{if(document.hidden)section.classList.remove('is-active');else{const r=section.getBoundingClientRect();section.classList.toggle('is-active',r.top<innerHeight&&r.bottom>0);}});
function go(){const current=innerWidth>767?window.scrollY:document.querySelector('.body-inner').scrollTop;const y=section.getBoundingClientRect().top+current;if(window.smoothScroll)window.smoothScroll.scrollTo(y,{immediate:true});else section.scrollIntoView();}
for(const button of document.querySelectorAll('[data-coverage-nav]'))button.addEventListener('click',go);
if(location.hash==='#coverage'){if(document.body.dataset.sceneReady==='true')requestAnimationFrame(go);else{const ready=new MutationObserver(()=>{if(document.body.dataset.sceneReady==='true'){ready.disconnect();requestAnimationFrame(go);}});ready.observe(document.body,{attributes:true,attributeFilter:['data-scene-ready']});}}

// The original coverage heading and office text remain readable at every scroll position.
