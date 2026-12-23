const nav=document.getElementById('delta-nav');
const trigger=nav.querySelector('button'),links=document.getElementById('delta-links');
let timer,hovered=false;
function toggle(open){
 clearTimeout(timer);
 links.hidden=!open;
 trigger.setAttribute('aria-expanded',String(open));
 if(!open)hovered=false;
}
trigger.addEventListener('pointerenter',e=>{
 if(e.pointerType==='mouse'&&links.hidden){hovered=true;toggle(true)}
});
trigger.addEventListener('click',e=>{
 if(hovered&&e.detail&&e.pointerType!=='touch'){hovered=false;return}
 hovered=false;toggle(links.hidden);
});
nav.addEventListener('pointerover',()=>clearTimeout(timer));
nav.addEventListener('pointerout',e=>{
 if(e.pointerType==='mouse'&&!nav.contains(e.relatedTarget)){
  clearTimeout(timer);timer=setTimeout(()=>toggle(false),260);
 }
});
document.addEventListener('pointerdown',e=>{if(!nav.contains(e.target))toggle(false)},true);
document.addEventListener('focusin',e=>{if(!nav.contains(e.target))toggle(false)});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!links.hidden){toggle(false);trigger.focus({preventScroll:true})}
});
trigger.addEventListener('keydown',e=>{
 if(e.key==='ArrowDown'){e.preventDefault();toggle(true);links.firstElementChild.focus()}
});
links.addEventListener('click',e=>{
 const a=e.target.closest('a');
 if(!a)return;
 e.preventDefault();
 const key=a.hash.slice(1);
 trigger.focus({preventScroll:true});toggle(false);
 if(key==='catalog'){document.getElementById('delta-open-catalog').click();return}
 const mobile=innerWidth<=767,root=mobile?document.querySelector('.body-inner'):window;
 const center=document.getElementById('situation-center');
 let target=document.getElementById(key),offset=0;
 if(key==='industries'||key==='advantages'){
  const pos=center.navigationOffset?.(key);
  if(pos!=null){target=center;offset=pos}
  else target=document.querySelector((mobile?'.home-service-mb ':'.home-service ')+(key==='industries'?'.delta-industries-heading':'.delta-benefits-heading'));
 }
 if(!target)return;
 const y=mobile?root.scrollTop-root.getBoundingClientRect().top:window.scrollY;
 const top=key==='top'?0:Math.max(0,y+target.getBoundingClientRect().top+offset);
 if(window.smoothScroll)window.smoothScroll.scrollTo(top,{immediate:true,force:true});
 else root.scrollTo({top,behavior:'instant'});
});
