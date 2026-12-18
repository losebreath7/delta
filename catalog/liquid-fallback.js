// Lightweight canvas fallback used only when WebGL2/float render targets are unavailable.
export function mountFallback(container){
 const canvas=container.querySelector('canvas'),ctx=canvas.getContext('2d');if(!ctx)return;
 let width=1,height=1,ratio=1,raf=0,visible=false,last=0,time=0,burst=0;
 const pointer={x:.5,y:.5,tx:.5,ty:.5,active:false};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function resize(){const r=container.getBoundingClientRect();width=r.width;height=r.height;ratio=Math.min(devicePixelRatio||1,1.3,Math.sqrt(1.3e6/(width*height)));canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);}
 function draw(now){raf=0;if(!visible||document.hidden)return;time+=Math.min((now-last)/1000,.04)*1.5;last=now;pointer.x+=(pointer.tx-pointer.x)*.06;pointer.y+=(pointer.ty-pointer.y)*.06;burst*=.96;ctx.clearRect(0,0,width,height);ctx.globalCompositeOperation='screen';
  const px=pointer.active?pointer.x:.5+Math.sin(time*.13)*.28,py=pointer.active?pointer.y:.5+Math.cos(time*.17)*.25;
  for(let layer=0;layer<6;layer++){
   const cy=height*(.15+layer*.14),grad=ctx.createLinearGradient(0,cy-100,width,cy+100);grad.addColorStop(0,'#5687f400');grad.addColorStop(.3,'#5687f428');grad.addColorStop(.65,'#5687f454');grad.addColorStop(1,'#5687f400');ctx.strokeStyle=grad;
   for(let strand=0;strand<5;strand++){ctx.beginPath();ctx.lineWidth=12+strand*9;for(let i=0;i<=85;i++){const x=width*i/85,dx=x/width-px,warp=Math.exp(-dx*dx*10)*(py-.5)*height*.32;const y=cy+Math.sin(i*.065+time*.28+layer*.8)*height*.09+Math.sin(i*.032-time*.2+layer)*height*.11+warp+strand*3+burst*Math.sin(i*.15)*20;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);}ctx.stroke();}
  }
  ctx.globalCompositeOperation='source-over';if(!reduced)raf=requestAnimationFrame(draw);
 }
 function wake(){if(!raf&&visible&&!document.hidden){last=performance.now();raf=requestAnimationFrame(draw);}}
 const observer=new IntersectionObserver(e=>{visible=e.some(v=>v.isIntersecting);if(!visible){cancelAnimationFrame(raf);raf=0;}wake();});observer.observe(container);
 const resizeObserver=new ResizeObserver(()=>{resize();wake();});resizeObserver.observe(container);
 function move(e){const r=container.getBoundingClientRect();pointer.active=e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;if(pointer.active){pointer.tx=(e.clientX-r.left)/width;pointer.ty=(e.clientY-r.top)/height;}}
 function down(){if(pointer.active)burst=1;}
 window.addEventListener('pointermove',move,{passive:true});window.addEventListener('pointerdown',down,{passive:true});document.addEventListener('visibilitychange',wake);resize();container.dataset.liquidState='canvas-fallback';
 return()=>{cancelAnimationFrame(raf);observer.disconnect();resizeObserver.disconnect();window.removeEventListener('pointermove',move);window.removeEventListener('pointerdown',down);document.removeEventListener('visibilitychange',wake);};
}
