for(const form of document.querySelectorAll('[data-inquiry-form]')){
 form.addEventListener('submit',event=>{
  event.preventDefault();
  form.querySelector('.inquiry-note').textContent='Отправка пока не подключена. Данные остались только в этой форме.';
 });
}
const target=document.getElementById(location.hash.slice(1));
if(target?.classList.contains('delta-inquiry')){
 const go=()=>{const current=innerWidth>767?scrollY:document.querySelector('.body-inner').scrollTop;const orbit=target.closest('#delta-orbit-v8');
 const y=orbit?orbit.getBoundingClientRect().bottom+current-orbit.querySelector('.orbit-stage').offsetHeight:target.getBoundingClientRect().top+current;if(window.smoothScroll)window.smoothScroll.scrollTo(y,{immediate:true});else target.scrollIntoView();};
 if(document.body.dataset.sceneReady==='true')requestAnimationFrame(go);
 else{const ready=new MutationObserver(()=>{if(document.body.dataset.sceneReady==='true'){ready.disconnect();requestAnimationFrame(go);}});ready.observe(document.body,{attributes:true,attributeFilter:['data-scene-ready']});}
}
