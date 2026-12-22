const section=document.querySelector('#coverage');
if(innerWidth<=767)section.querySelector('.coverage-svg').setAttribute('viewBox','15.00 23.00 971.61 580.00');
const observer=new IntersectionObserver(entries=>{section.classList.toggle('is-active',entries.some(e=>e.isIntersecting)&&!document.hidden);},{root:innerWidth<=767?document.querySelector('.body-inner'):null,threshold:.08});observer.observe(section);
document.addEventListener('visibilitychange',()=>{if(document.hidden)section.classList.remove('is-active');else{const r=section.getBoundingClientRect();section.classList.toggle('is-active',r.top<innerHeight&&r.bottom>0);}});
function go(){const current=innerWidth>767?window.scrollY:document.querySelector('.body-inner').scrollTop;const y=section.getBoundingClientRect().top+current-65;if(window.smoothScroll)window.smoothScroll.scrollTo(y,{immediate:true});else section.scrollIntoView();}
for(const button of document.querySelectorAll('[data-coverage-nav]'))button.addEventListener('click',go);
if(location.hash==='#coverage'){if(document.body.dataset.sceneReady==='true')requestAnimationFrame(go);else{const ready=new MutationObserver(()=>{if(document.body.dataset.sceneReady==='true'){ready.disconnect();requestAnimationFrame(go);}});ready.observe(document.body,{attributes:true,attributeFilter:['data-scene-ready']});}}

// The original coverage heading and office text remain readable at every scroll position.
