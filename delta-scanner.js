// Mount above the page, even if the selector is only partly in view.
export function openScanner(index,choose,start){
 const embedded=window.frameElement?.id==='delta-hero-reveal-frame';
 const host=embedded?parent:window;
 const doc=host.document;
 const dialog=doc.createElement('dialog');
 dialog.setAttribute('aria-label','Контроль объекта DELTA');
 dialog.style.cssText='position:fixed;inset:0;margin:0;padding:0;width:100%;height:100dvh;max-width:none;max-height:none;background:#07090c;color:white;border:0;overflow:hidden';
 const frame=doc.createElement('iframe');
 frame.title='Сканер и параметры объекта';
 frame.style.cssText='display:block;width:100%;height:100%;border:0;opacity:0';
 const status=doc.createElement('button');
 status.textContent='Загрузка сканера… ×';
 status.style.cssText='position:absolute;inset:0;margin:auto;width:max-content;height:max-content;padding:16px;background:transparent;color:white;font:16px sans-serif;border:0;cursor:pointer';
 const reduced=host.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const offset=embedded?window.frameElement.getBoundingClientRect():{top:0,left:0};
 const split=offset.top+document.querySelector('.scene').getBoundingClientRect().bottom;
 const closed='inset('+Math.max(0,Math.min(host.innerHeight,split))+'px 0 0)';
 const opened='inset(0px 0 0)';
 const motion={duration:reduced?0:450,easing:'cubic-bezier(.22,.7,.25,1)'};
 // Keep the selected profile visible above the rising dark background.
 function carryProfile(reverse){
  if(reduced)return;
  const source=document.querySelector('.truck .fleet-profile:not([hidden]) img, .truck[data-fleet-selected="2"]>img')
    ||document.querySelector('.truck>img');
  const box=source.getBoundingClientRect();
  const copy=doc.createElement('img');
  copy.src=source.src;
  copy.alt='';
  copy.style.cssText='position:absolute;pointer-events:none;max-width:none;object-fit:fill';
  Object.assign(copy.style,{left:offset.left+box.left+'px',top:offset.top+box.top+'px',width:box.width+'px',height:box.height+'px'});
  dialog.append(copy);
  const x=host.innerWidth*(host.innerWidth>820 ? .7:.5)-offset.left-box.left-box.width/2;
  const y=host.innerHeight*(host.innerWidth>820 ? .47:.3)-offset.top-box.top-box.height/2;
  copy.animate([{transform:'none',opacity:1},{transform:'translate('+x+'px,'+y+'px) scale(1.13)',opacity:0}],
    {...motion,direction:reverse?'reverse':'normal',fill:'both'}).finished.then(()=>copy.remove());
 }
 const lenis=host.smoothScroll?.lenis;
 const resume=lenis&&!lenis.isStopped;
 const oldOverflow=doc.documentElement.style.overflow;
 let leaving=false;
 async function close(selected){
  if(leaving)return;
  leaving=true;
  await choose(selected);
  carryProfile(true);
  frame.animate([{opacity:1},{opacity:0}],{duration:reduced?0:220,fill:'forwards'});
  await dialog.animate([{clipPath:opened},{clipPath:closed}],motion).finished;
  dialog.close();
  dialog.remove();
  doc.documentElement.style.overflow=oldOverflow;
  if(resume)lenis.start();
  start.focus({preventScroll:true});
 }
 status.onclick=()=>close(index);
 dialog.oncancel=e=>{e.preventDefault();close(index)};
 frame.onload=()=>{
  if(leaving)return;
  const app=frame.contentWindow;
  if(typeof app.exitScanner!=='function'){
   status.textContent='Сканер не загрузился. Вернуться';
   return;
  }
  app.onScannerExit=close;
  status.remove();
  frame.style.opacity='1';
  frame.animate([{opacity:0,translate:'0 14px'},{opacity:1,translate:'0 0'}],motion);
  frame.focus({preventScroll:true});
 };
 frame.src=new URL('delta-monitor-ready/index.html?object='+index,document.baseURI).href;
 dialog.append(frame,status);
 doc.body.append(dialog);
 if(resume)lenis.stop();
 doc.documentElement.style.overflow='hidden';
 dialog.showModal();
 carryProfile(false);
 dialog.animate([{clipPath:closed},{clipPath:opened}],motion);
}
