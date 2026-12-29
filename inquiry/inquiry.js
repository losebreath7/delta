const recipient=window.deltaPublic?.contacts.email||'info@deltacs.kz';
for(const form of document.querySelectorAll('[data-inquiry-form]')){
 const support=form.hasAttribute('data-support');
 const fullName=form.elements.namedItem('name');
 const phone=form.elements.namedItem('phone');
 const task=form.elements.namedItem('task');
 function checkName(){
  fullName.setCustomValidity(fullName.value && !fullName.value.trim()?'Введите имя.':'');
 }
 function checkPhone(){
  const value=phone.value.trim();
  const digits=value.replace(/\D/g,'');
  const valid=/^\+?[\d\s().–—-]+$/.test(value) && digits.length>=7 && digits.length<=15;
  phone.setCustomValidity(phone.value && !valid?'Введите номер телефона с кодом города или оператора.':'');
 }
 fullName.addEventListener('input',checkName);
 phone.addEventListener('input',checkPhone);
 phone.addEventListener('blur',()=>{
  checkPhone();
  if(!phone.validity.valid)return;
  const number=phone.value.replace(/[\s().–—-]/g,'');
  const parts=number.match(/^(?:\+?7|8)?([67]\d{2})(\d{3})(\d{2})(\d{2})$/);
  if(parts)phone.value='+7 ('+parts[1]+') '+parts[2]+'-'+parts[3]+'-'+parts[4];
 });
 function syncScroll(){
  const overflow=task.scrollHeight>task.clientHeight+1;
  task.toggleAttribute('data-lenis-prevent',overflow);
  task.style.overscrollBehaviorY=overflow?'contain':'auto';
 }
 task.addEventListener('input',syncScroll);
 new ResizeObserver(syncScroll).observe(task);
 window.addEventListener('pageshow',syncScroll);
 form.addEventListener('submit',async event=>{
  checkName();checkPhone();
  if(!form.reportValidity()){event.preventDefault();return;}
  event.preventDefault();
  const data=new FormData(form);
  if(window.deltaInbox){
    const button=form.querySelector('button'),note=form.querySelector('.inquiry-note');
    button.disabled=true;note.textContent='Отправляем…';data.set('consent','yes');
    try{
      const res=await fetch('/request.php',{method:'POST',headers:{'X-Delta':'1'},body:data});
      if(!res.ok||await res.json()!==true)throw Error(res.status);
      form.reset();note.textContent='Заявка принята. Мы свяжемся с вами.';
    }catch(e){note.textContent=e.message==='429'?'Подождите минуту и попробуйте снова.':'Проверьте поля или напишите на '+recipient}finally{button.disabled=false}
    return;
  }
  const body=[support?'Техническая поддержка':'Здравствуйте! Хочу получить консультацию.\r\n','ФИО: '+data.get('name').trim(),'Телефон: '+data.get('phone').trim(),data.get('task').trim(),'\r\nДаю согласие ИП Габдулину Т. Р. на сбор и обработку моих персональных данных по условиям от 29.12.2026 https://deltacs.kz/privacy.html#consent'].filter(Boolean).join('\r\n');
  form.querySelector('.inquiry-note').textContent='Подтвердите отправку в почтовом приложении. Если оно не открылось, напишите на '+recipient+'.';
  window.location.href='mailto:'+recipient+'?subject='+encodeURIComponent(support?'DELTA — Техподдержка':'DELTA — Запрос на консультацию')+'&body='+encodeURIComponent(body);
 });
}
const target=document.getElementById(location.hash.slice(1));
if(target?.classList.contains('delta-inquiry')){
 const go=()=>{const current=innerWidth>767?scrollY:document.querySelector('.body-inner').scrollTop;const orbit=target.closest('#delta-orbit-v8');
 const y=orbit?orbit.getBoundingClientRect().bottom+current-orbit.querySelector('.orbit-stage').offsetHeight:target.getBoundingClientRect().top+current;if(window.smoothScroll)window.smoothScroll.scrollTo(y,{immediate:true});else target.scrollIntoView();};
 if(document.body.dataset.sceneReady==='true')requestAnimationFrame(go);
 else{const ready=new MutationObserver(()=>{if(document.body.dataset.sceneReady==='true'){ready.disconnect();requestAnimationFrame(go);}});ready.observe(document.body,{attributes:true,attributeFilter:['data-scene-ready']});}
}

document.querySelector('.inquiry-home')?.addEventListener('click',event=>{
 if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
 event.preventDefault();
 if(location.hash)history.replaceState(history.state,'',location.pathname+location.search);
 const scroller=innerWidth<=767?document.querySelector('.body-inner'):window;
 if(window.smoothScroll?.lenis)window.smoothScroll.scrollTo(0,{immediate:true,force:true});
 else scroller.scrollTo({top:0,behavior:'instant'});
 document.querySelector('#top a[href="#contact-inquiry"]')?.focus({preventScroll:true});
});

const help=document.getElementById('delta-help');
if(help){
 const open=document.getElementById('open-help');
 open.onclick=()=>{help.showModal();help.querySelector('input[name=name]').focus()};
 help.querySelector('.dismiss').onclick=()=>help.close();
 help.onclose=()=>open.focus({preventScroll:true});
}
