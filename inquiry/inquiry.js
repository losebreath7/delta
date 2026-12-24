for(const form of document.querySelectorAll('[data-inquiry-form]')){
 form.addEventListener('submit',event=>{
  event.preventDefault();
  const data=new FormData(form);
  const body=['Здравствуйте! Хочу получить консультацию.\r\n','ФИО: '+data.get('name').trim(),'Телефон: '+data.get('phone').trim(),data.get('task').trim(),'\r\nДаю согласие ИП Габдулину Т. Р. на сбор и обработку моих персональных данных по условиям от 24.12.2026 https://delta-losebreath.vercel.app/privacy.html#consent'].filter(Boolean).join('\r\n');
  form.querySelector('.inquiry-note').textContent='Подтвердите отправку в почтовом приложении. Если оно не открылось, напишите на info@deltacs.kz.';
  window.location.href='mailto:info@deltacs.kz?subject='+encodeURIComponent('DELTA — Запрос на консультацию')+'&body='+encodeURIComponent(body);
 });
}
const target=document.getElementById(location.hash.slice(1));
if(target?.classList.contains('delta-inquiry')){
 const go=()=>{const current=innerWidth>767?scrollY:document.querySelector('.body-inner').scrollTop;const orbit=target.closest('#delta-orbit-v8');
 const y=orbit?orbit.getBoundingClientRect().bottom+current-orbit.querySelector('.orbit-stage').offsetHeight:target.getBoundingClientRect().top+current;if(window.smoothScroll)window.smoothScroll.scrollTo(y,{immediate:true});else target.scrollIntoView();};
 if(document.body.dataset.sceneReady==='true')requestAnimationFrame(go);
 else{const ready=new MutationObserver(()=>{if(document.body.dataset.sceneReady==='true'){ready.disconnect();requestAnimationFrame(go);}});ready.observe(document.body,{attributes:true,attributeFilter:['data-scene-ready']});}
}
