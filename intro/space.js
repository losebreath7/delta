// A sparse decorative layer. No input interception, storage, or external assets.
const stage=document.querySelector('.delta-intro .hero-stick');
const planet=document.querySelector('.delta-intro .hero-planet');
const canvas=document.createElement('canvas');
canvas.className='cosmic-space';canvas.setAttribute('aria-hidden','true');stage.prepend(canvas);
const ctx=canvas.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const fine=matchMedia('(pointer:fine)');
let width=0,height=0,stars=[],visible=false,frame=0,last=0,px=0,py=0,tx=0,ty=0;
let seed=814;
const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
function resize(){
 width=stage.clientWidth;height=stage.clientHeight;
 const ratio=Math.min(devicePixelRatio||1,1.5);
 canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);
 seed=814;
 stars=Array.from({length:Math.min(165,Math.max(32,Math.round(width*height/13000)))},()=>({x:random(),y:random(),radius:.65+random()*.65,alpha:.35+random()*.30,depth:.25+random()*.75,phase:random()*Math.PI*2}));
 paint(0);
}
function paint(time){
 ctx.clearRect(0,0,width,height);
 const rect=stage.getBoundingClientRect(),orb=planet.getBoundingClientRect();
 const cx=orb.left-rect.left+orb.width/2,cy=orb.top-rect.top+orb.height/2;
 const exclusion=Math.min(orb.width,orb.height)*.43;
 for(const star of stars){
  const drift=reduced.matches?0:Math.sin(time*.00006+star.phase)*.65;
  const x=star.x*width+px*star.depth+drift,y=star.y*height+py*star.depth;
  if(Math.hypot(x-cx,y-cy)<exclusion)continue;
  const quiet=star.x<.5?.62:1;
  const alpha=star.alpha*quiet;
  if(star.radius>1.14){const halo=ctx.createRadialGradient(x,y,0,x,y,star.radius*3.5);halo.addColorStop(0,'rgba(134,174,237,.18)');halo.addColorStop(1,'rgba(134,174,237,0)');ctx.globalAlpha=quiet;ctx.fillStyle=halo;ctx.fillRect(x-star.radius*3.5,y-star.radius*3.5,star.radius*7,star.radius*7);}
  ctx.globalAlpha=alpha;ctx.fillStyle='#b9cef0';ctx.beginPath();ctx.arc(x,y,star.radius,0,Math.PI*2);ctx.fill();
 }
 ctx.globalAlpha=1;
}
function tick(now){
 if(!visible||document.hidden||reduced.matches){frame=0;return;}
 if(now-last>=50){px+=(tx-px)*.055;py+=(ty-py)*.055;paint(now);last=now;}
 frame=requestAnimationFrame(tick);
}
function sync(){cancelAnimationFrame(frame);frame=0;if(visible&&!document.hidden&&!reduced.matches)frame=requestAnimationFrame(tick);else paint(0);}
const watch=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();},{root:innerWidth<=767?document.querySelector('.body-inner'):null,threshold:.05});watch.observe(stage);
new ResizeObserver(resize).observe(stage);
stage.addEventListener('pointermove',event=>{if(!fine.matches||reduced.matches)return;const r=stage.getBoundingClientRect();tx=((event.clientX-r.left)/width-.5)*5;ty=((event.clientY-r.top)/height-.5)*4;},{passive:true});
stage.addEventListener('pointerleave',()=>{tx=0;ty=0;});
document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
window.addEventListener('pagehide',()=>{cancelAnimationFrame(frame);frame=0;});
window.addEventListener('pageshow',event=>{if(event.persisted)sync();});
resize();
