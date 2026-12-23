// Use viewport coordinates in the host, including partially scrolled embeds.
export function openScanner(index,choose,start){
 const embedded=window.frameElement?.id==='delta-hero-reveal-frame';
 const host=embedded?parent:window;
 const doc=host.document;
 const dialog=doc.createElement('dialog');
 dialog.setAttribute('aria-label','Контроль объекта DELTA');
 dialog.style.cssText='position:fixed;inset:0;margin:0;padding:0;width:100%;height:100dvh;max-width:none;max-height:none;background:transparent;border:0;overflow:hidden';
 const css=doc.createElement('style');
 dialog.className='delta-scanner-host';
 css.textContent='.delta-scanner-host::backdrop{background:transparent}';
 const curtain=doc.createElement('div');
 curtain.style.cssText='position:absolute;inset:0;background:#07090c;opacity:0';
 const frame=doc.createElement('iframe');
 frame.title='Сканер и параметры объекта';
 frame.style.cssText='position:absolute;inset:0;display:block;width:100%;height:100%;border:0;opacity:0';
 frame.inert=true;
 const status=doc.createElement('button');
 status.textContent='Загрузка сканера… ×';
 status.style.cssText='position:absolute;inset:auto 0 2vh;margin:auto;width:max-content;padding:14px;background:#07090c;color:white;font:16px sans-serif;border:0;border-radius:20px;cursor:pointer;opacity:0';
 const slow=setTimeout(()=>status.style.opacity='1',650);
 const reduced=host.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const lenis=host.smoothScroll?.lenis;
 const resume=lenis&&!lenis.isStopped;
 const oldOverflow=doc.documentElement.style.overflow;
 let leaving=false,arrived=false;
 const truck=document.querySelector('.truck');
 const visibleProfile=()=>truck.querySelector('.fleet-profile:not([hidden]) img')||truck.querySelector(':scope>img');
 const scannerProfile=()=>frame.contentDocument.querySelector('section.other .stage>img,section:not(.other) #visual>img');
 async function move(reverse){
  const source=visibleProfile(), target=scannerProfile();
  const offset=embedded?window.frameElement.getBoundingClientRect():{top:0,left:0};
  const from=source.getBoundingClientRect(),to=target.getBoundingClientRect();
  const split=offset.top+document.querySelector('.scene').getBoundingClientRect().bottom;
  const cut=Math.max(0,Math.min(host.innerHeight,split));
  const motion={duration:reduced?0:reverse?660:850,easing:'cubic-bezier(.45,0,.18,1)',fill:'both',direction:reverse?'reverse':'normal'};
  const copy=doc.createElement('img');
  copy.src=source.src;
  copy.alt='';
  copy.style.cssText='position:absolute;pointer-events:none;max-width:none;max-height:none;object-fit:fill;transform-origin:0 0';
  const left=offset.left+from.left,top=offset.top+from.top;
  Object.assign(copy.style,{left:left+'px',top:top+'px',width:from.width+'px',height:from.height+'px'});
  dialog.append(copy);
  truck.style.opacity='0';
  const surface=target.closest('.stage,.hero');
  surface.style.opacity='0';
  const travel=copy.animate([{transform:'none'},{transform:'translate('+(to.left-left)+'px,'+(to.top-top)+'px) scale('+to.width/from.width+','+to.height/from.height+')'}],motion);
  const wipe=curtain.animate([{clipPath:'inset('+cut+'px 0 0)',opacity:0},{clipPath:'inset(0px 0 0)',opacity:1,offset:.7},{clipPath:'inset(0px 0 0)',opacity:1}],motion);
  const ui=frame.animate([{opacity:0},{opacity:0,offset:.68},{opacity:1}],motion);
  await Promise.all([travel.finished,wipe.finished,ui.finished]);
  frame.style.opacity=curtain.style.opacity=reverse?'0':'1';
  wipe.cancel();ui.cancel();
  surface.style.opacity='';
  copy.remove();
 }
 async function close(selected){
  if(leaving)return;
  leaving=true;
  clearTimeout(slow);
  frame.inert=true;
  if(arrived){
   await choose(selected);
   await move(true);
  }
  truck.style.opacity='';
  dialog.close();
  dialog.remove();
  doc.documentElement.style.overflow=oldOverflow;
  if(resume)lenis.start();
  start.focus({preventScroll:true});
 }
 status.onclick=()=>close(index);
 dialog.oncancel=e=>{e.preventDefault();if(!leaving)close(index)};
 frame.onload=async()=>{
  if(leaving)return;
  const app=frame.contentWindow;
  try{
   if(typeof app.exitScanner!=='function')throw Error('scanner unavailable');
   await Promise.all([scannerProfile().decode(),app.document.fonts.ready]);
  }catch{
   status.textContent='Сканер не загрузился. Вернуться';
   status.style.opacity='1';
   return;
  }
  if(leaving)return;
  clearTimeout(slow);
  status.remove();
  await move(false);
  if(leaving)return;
  arrived=true;
  app.onScannerExit=close;
  dialog.oncancel=e=>{e.preventDefault();app.exitScanner()};
  frame.inert=false;
  frame.focus({preventScroll:true});
  app.holdSweep=false;
  app.dispatchEvent(new app.Event('scanner-arrived'));
 };
 frame.src=new URL('delta-monitor-ready/index.html?transition=1&object='+index,document.baseURI).href;
 dialog.append(css,curtain,frame,status);
 doc.body.append(dialog);
 if(resume)lenis.stop();
 doc.documentElement.style.overflow='hidden';
 dialog.showModal();
}
