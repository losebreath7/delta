const nav=document.getElementById('delta-nav');
const trigger=nav.querySelector('button'),links=document.getElementById('delta-links');
const list=links.querySelector('.dn-list'),items=[...list.children],counter=links.querySelector('b');
const canvas=links.querySelector('canvas'),ctx=canvas.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
let selected=-1,frame=0,last=0,openedAt=0;
const {sin,cos,PI}=Math;
const points=new Float32Array(96*60*3);
function shape(index){
 let n=0;
 for(let i=0;i<96;i++)for(let j=0;j<60;j++){
  const u=i*PI/48,v=j*PI/30,k=index%4;
  let x,y,z;
  if(k===0){
   const t=v/2,r=sin(t)*(1+.09*sin(u*6+index+t*9)*sin(t));
   x=r*cos(u);y=cos(t);z=r*sin(u);
  }else if(k===1){
   const a=.31*cos(v)+.67;
   x=a*cos(u);z=a*sin(u);y=.31*sin(v)+.32*sin(u*(2+index%3));
  }else if(k===2){
   const t=j/59-0.5,r=.55+.34*cos(t*PI*2+index);
   x=r*cos(u);z=r*sin(u);y=t*1.6+.18*sin(u*3+t*6);
  }else{
   const r=.68+.25*cos(v)+.12*sin(5*u);
   x=r*cos(u);y=r*sin(u);z=.23*sin(v)+.32*cos((index%5+2)*u);
  }
  points[n++]=x;points[n++]=y;points[n++]=z;
 }
}
function draw(time){
 frame=0;
 if(!links.open||!canvas.clientWidth||!ctx)return;
 if(!reduced.matches)frame=requestAnimationFrame(draw);
 if(time-last<32&&last)return;
 last=time;
 const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio,2);
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
 }
 ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
 const r=Math.min(w*.36,h*.236),a=selected*.73+(reduced.matches?0:time*.00024);
 const s=sin(a),c=cos(a);
 ctx.translate(w*.5,h*.573);
 const glow=ctx.createRadialGradient(0,0,0,0,0,r*1.44);
 glow.addColorStop(0,'#1c49ff52');glow.addColorStop(1,'#184aff00');
 ctx.fillStyle=glow;ctx.fillRect(-2*r,-2*r,4*r,4*r);
 ctx.globalCompositeOperation='lighter';
 for(let i=0;i<points.length;i+=3){
  const x=points[i]*c-points[i+2]*s,y=points[i+1],z=points[i]*s+points[i+2]*c;
  const depth=y*.6+z*.8,scale=r/(1-depth*.15),size=Math.max(.65,r*.009)*(1+depth*.45);
  ctx.fillStyle=depth>.48?'#88bcffdf':depth>0?'#3775ffce':'#244dff70';
  ctx.fillRect(x*scale,(y*.8-z*.6)*scale,size,size);
 }
 ctx.globalCompositeOperation='source-over';
}
function select(i){
 if(selected===i)return;
 items[selected]?.classList.remove('is-current');
 selected=i;items[i].classList.add('is-current');
 counter.textContent=items[i].firstElementChild.textContent;
 shape(i);last=0;
 if(!frame)frame=requestAnimationFrame(draw);
}
function openMenu(hover=false){
 if(links.open)return;
 openedAt=hover?performance.now():-Infinity;
 waitForExit=true;links.showModal();trigger.setAttribute('aria-expanded','true');
 select(Math.max(0,selected));
 if(!frame)frame=requestAnimationFrame(draw);
}
let waitForExit=false;
document.addEventListener('pointermove',e=>{
 if(!trigger.contains(e.target))waitForExit=false;
 else if(!waitForExit&&e.pointerType==='mouse')openMenu(true);
},{passive:true});
links.addEventListener('wheel',e=>{if(!list.contains(e.target)&&!e.ctrlKey)e.preventDefault()},{passive:false});
trigger.addEventListener('click',()=>openMenu());
trigger.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();openMenu();items[0].focus()}});
links.querySelector('button').addEventListener('click',e=>{
 if(e.detail&&performance.now()-openedAt<300)return;
 links.close();
});
links.addEventListener('close',()=>{
 waitForExit=trigger.matches(':hover');
 trigger.setAttribute('aria-expanded','false');
 cancelAnimationFrame(frame);frame=0;
 trigger.focus({preventScroll:true});
});
window.addEventListener('resize',()=>{if(links.open&&!frame)frame=requestAnimationFrame(draw)});
items.forEach((item,i)=>{
 item.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')select(i)});
 item.addEventListener('focus',()=>select(i));
});
links.addEventListener('keydown',e=>{
 if(!['ArrowDown','ArrowUp'].includes(e.key))return;
 e.preventDefault();
 const i=items.indexOf(document.activeElement);
 items[(i<0?(e.key==='ArrowDown'?0:items.length-1):i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();
});
list.addEventListener('click',e=>{
 const a=e.target.closest('a');
 if(!a)return;
 e.preventDefault();
 const key=a.hash.slice(1);
 links.close();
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

