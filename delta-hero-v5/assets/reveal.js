(() => {
  const hero = document.querySelector('.hero');
  const vehicle = document.querySelector('#visual');
  const display = document.querySelector('#reveal-canvas');
  const context = display.getContext('2d');
  if (!context) return;
  const layer = document.createElement('canvas');
  const scene = layer.getContext('2d');
  const mask = document.createElement('canvas');
  const maskContext = mask.getContext('2d');
  const image = new Image();
  let width, height, diameter, cells, next, diffusion, pixels, target, pen;
  let frame = 0, previous = 0, strength = 0;
  let active = false, lastPaint = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function noise(x,y) {
    const hash = (i,j) => {
      const value = Math.sin(i*12.9898+j*4.1414)*43758.5453;
      return value-Math.floor(value);
    };
    const i=Math.floor(x), j=Math.floor(y);
    let u=x-i,v=y-j;
    u=u*u*(3-2*u); v=v*v*(3-2*v);
    const mix=(a,b,t)=>a+(b-a)*t;
    return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);
  }

  function resetMask() {
    const scale=Math.min(.5,420/Math.max(width,height));
    mask.width=Math.max(2,Math.round(width*scale));
    mask.height=Math.max(2,Math.round(height*scale));
    cells=new Float32Array(mask.width*mask.height);
    next=new Float32Array(cells.length);
    diffusion=new Float32Array(cells.length);
    pixels=maskContext.createImageData(mask.width,mask.height);
    for(let y=0;y<mask.height;y++) for(let x=0;x<mask.width;x++){
      let u=x/mask.width*20,v=y/mask.height*20,amplitude=.5,total=0;
      for(let octave=0;octave<4;octave++){
        const n=noise(u,v);
        total+=n*n*amplitude;
        [u,v]=[1.755*u-.959*v+100,.959*u+1.755*v+100];
        amplitude*=.5;
      }
      diffusion[y*mask.width+x]=total*Math.min(mask.width,mask.height)*.01;
    }
    target=pen=null; strength=0;
  }

  function drawInstrumentDetails(step) {
    scene.save();
    scene.lineWidth = .8;
    // Four quiet clusters leave space between the instruments.
    for (const [fx, fy, angle] of [[.12,.14,-.14],[.44,.35,.21],[.25,.84,.08],[.77,.76,-.22]]) {
      scene.save();
      scene.translate(width*fx,height*fy);
      scene.rotate(angle);
      const r=step*.63;
      scene.strokeStyle='rgba(137,187,223,.34)';
      for(const [radius,start,end] of [[r,-2.9,1.35],[r*.89,-1.1,2.65],[r*.58,-2.2,1.9]]){
        scene.beginPath(); scene.arc(0,0,radius,start,end); scene.stroke();
      }
      scene.beginPath();
      for(let i=0;i<=32;i++){
        const theta=-2.7+i*.145;
        const tick=r+(i%4===0?6:2.5);
        scene.moveTo(r*Math.cos(theta),r*Math.sin(theta));
        scene.lineTo(tick*Math.cos(theta),tick*Math.sin(theta));
      }
      scene.stroke();
      // Two parallel signal routes terminate in a small connector.
      for(const offset of [0,5]){
        scene.beginPath(); scene.moveTo(r*.5,offset);
        scene.lineTo(r,offset); scene.lineTo(r*1.42,-r*.42+offset);
        scene.lineTo(r*2.2,-r*.42+offset); scene.stroke();
      }
      scene.strokeRect(r*2.2,-r*.42-4,step*.27,13);
      scene.restore();
    }
    scene.strokeStyle='rgba(133,179,217,.21)';
    for(const y of [height*.065,height*.92]){
      scene.beginPath();
      for(let i=0,x=step*.45;x<width-step*.4;i++,x+=step*.18){
        scene.moveTo(x,y);scene.lineTo(x,y+(i%5===0?8:3));
      }
      scene.stroke();
    }
    scene.restore();
  }

  function prepare() {
    const box = hero.getBoundingClientRect(), car = vehicle.getBoundingClientRect();
    const scale = Math.min(window.devicePixelRatio || 1,1.5);
    width = box.width; height = box.height;
    display.width = layer.width = Math.round(width*scale);
    display.height = layer.height = Math.round(height*scale);
    context.setTransform(scale,0,0,scale,0,0);
    scene.setTransform(scale,0,0,scale,0,0);
    diameter = car.height * .092 * 2 * 4;
    resetMask();
    scene.fillStyle = '#07090c';
    scene.fillRect(0,0,width,height);
    // Segmented calibration lines and circuit traces behind the vehicle.
    const step = Math.max(54,Math.min(86,width/18));
    scene.lineWidth = .85;
    for(let row=0;row*step<height+step;row++){
      for(let col=0;col*step<width+step;col++){
        const x=col*step+17,y=row*step+11;
        scene.strokeStyle='rgba(135,184,220,.42)';
        scene.beginPath();scene.moveTo(x-3,y);scene.lineTo(x+3,y);
        scene.moveTo(x,y-3);scene.lineTo(x,y+3);scene.stroke();
        if((col+row*3)%5!==0) continue;
        scene.strokeStyle='rgba(115,170,216,.35)';
        scene.beginPath();scene.moveTo(x+8,y);scene.lineTo(x+step*.36,y);
        scene.lineTo(x+step*.56,y-step*.2);scene.lineTo(x+step*.85,y-step*.2);scene.stroke();
        scene.beginPath();scene.arc(x+step*.85+2,y-step*.2,2,0,Math.PI*2);scene.stroke();
      }
    }
    drawInstrumentDetails(step);
    scene.drawImage(image,car.left-box.left,car.top-box.top,car.width,car.height);
    requestDraw();
  }

  // Grow the previous mask into its four neighbours at a noise-dependent rate,
  // inject a stroke from the moving pen, then let the whole field fade.
  function simulate(dt,start,end) {
    const w=mask.width,h=mask.height;
    const dx=end.x-start.x,dy=end.y-start.y,len2=dx*dx+dy*dy;
    const radius=diameter*.5, fade=dt/(60*4);
    let peak=0;
    for(let y=0,k=0;y<h;y++) for(let x=0;x<w;x++,k++){
      const current=cells[k];
      const adjacent=Math.max(x?cells[k-1]:0,x+1<w?cells[k+1]:0,
                              y?cells[k-w]:0,y+1<h?cells[k+w]:0);
      let value=current+Math.max(0,adjacent-current)*Math.min(1,diffusion[k]*dt*.55);
      if(strength>0){
        const px=(x+.5)*width/w-start.x,py=(y+.5)*height/h-start.y;
        const t=len2?Math.max(0,Math.min(1,(px*dx+py*dy)/len2)):0;
        const ex=px-t*dx,ey=py-t*dy;
        const edge=Math.max(0,Math.min(1,(radius-Math.sqrt(ex*ex+ey*ey))/(radius*.045)));
        value=Math.max(value,strength*edge);
      }
      value=Math.max(0,value-fade);
      next[k]=value;
      pixels.data[k*4+3]=Math.round(value*255);
      peak=Math.max(peak,value);
    }
    [cells,next]=[next,cells];
    return peak;
  }

  function draw(time) {
    frame=0;
    if (!active || document.hidden) return;
    // The mask simulation is CPU-bound. Keep the interaction fluid without
    // recomputing the large field at the monitor refresh rate.
    if (time-lastPaint < 30) { requestDraw(); return; }
    lastPaint=time;
    context.clearRect(0,0,width,height);
    if(!pen) return;
    const dt=Math.max(.1,Math.min(2.5,(time-previous)/16.667));
    previous=time;
    const start={...pen};
    if(target){
      const follow=reduced.matches?1:1-Math.pow(.925,dt);
      pen.x+=(target.x-pen.x)*follow; pen.y+=(target.y-pen.y)*follow;
    }
    const moving=Math.hypot(pen.x-start.x,pen.y-start.y)>.5*dt;
    strength=Math.max(0,Math.min(1,strength+(moving ? .1 : -.1)*dt));
    const peak=simulate(dt,start,pen);
    if(peak>0){
      maskContext.putImageData(pixels,0,0);
      context.drawImage(mask,0,0,width,height);
      context.globalCompositeOperation='source-in';
      context.drawImage(layer,0,0,width,height);
      context.globalCompositeOperation='source-over';
    }
    if(peak>0 || moving) requestDraw();
  }
  function requestDraw(){if(active&&!document.hidden&&!frame) frame=requestAnimationFrame(draw);}
  function move(event){
    if(!active) return;
    const box=hero.getBoundingClientRect();
    const wasInside=Boolean(target);
    target={x:event.clientX-box.left,y:event.clientY-box.top};
    if(!pen || !wasInside){pen={...target};strength=.2;}
    if(!frame) previous=performance.now()-16.667;
    requestDraw();
  }
  function leave(){target=null;strength=0;}
  image.onload=()=>{
    const watch = new IntersectionObserver(([entry])=>{
      active=entry.isIntersecting && !document.hidden;
      if (!active) { cancelAnimationFrame(frame); frame=0; target=null; pen=null; strength=0; context.clearRect(0,0,width||0,height||0); }
    },{threshold:0});
    watch.observe(hero);
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){cancelAnimationFrame(frame);frame=0;}
      else if(active && pen) requestDraw();
    });
    new ResizeObserver(prepare).observe(hero);
    prepare();
    hero.addEventListener('pointermove',move);
    hero.addEventListener('pointerdown',move);
    hero.addEventListener('pointerleave',leave);
    hero.addEventListener('pointercancel',leave);
    hero.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse') leave();});
  };
  image.src='assets/car-xray.png';
})();
