const clamp = value => Math.min(1, Math.max(0, value));
function ease(start, end, progress) {
  const t = clamp((progress - start) / (end - start));
  return t * t * (3 - 2 * t);
}

// Perspective views of the same geographic surface at four altitudes. The
// apparent limb radius follows the tangent to the unit sphere at every frame.
function makeEarth(canvas) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const levels=[.008,.10,.60,4.3];
  let previous;
  function load(url){
    const image=new Image();
    image.onload=()=>{if(previous) render(...previous)};
    image.src=url; return image;
  }
  const views=levels.map((_,i)=>load(new URL('./planet/orbit-surface-'+i+'.webp',import.meta.url)));
  const water=load(new URL('../native/6a44eec1ed1af2c4c403e981_a44825c5ffe02b6cfe7c994f6b46794b_ocean (1).jpg',import.meta.url));
  let tile;
  function render(alt,w,h,earthShift=0){
    previous=[alt,w,h,earthShift];
    const dpr=Math.min(devicePixelRatio,1.5);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle='#030914';ctx.fillRect(0,0,w,h);
    for(let i=1;i<=180;i++){
      const f=n=>n-Math.floor(n);
      ctx.fillStyle='rgba(203,226,247,'+(.15+.47*f(i*.717))+')';
      ctx.fillRect(w*f(Math.sin(i*12.99)*43758),h*f(Math.sin(i*78.23)*43758),1,1);
    }
    const radius=h/(.70*Math.sqrt(alt*(2+alt)));
    ctx.save();ctx.translate(w/2+earthShift*w,h/2);
    ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.clip();
    ctx.fillStyle='#184461';ctx.fillRect(-w/2,-h/2,w,h);
    const upper=levels.findIndex(a=>a>=alt);
    const hi=upper<0?levels.length-1:upper,lo=Math.max(0,hi-1);
    for(const i of (lo===hi?[hi]:[lo,hi])){
      if(!views[i].naturalWidth) continue;
      ctx.globalAlpha=i===lo?1:ease(Math.log(levels[lo]),Math.log(levels[hi]),Math.log(alt));
      ctx.drawImage(views[i],-radius,-radius,2*radius,2*radius);
    }
    if(water.naturalWidth && alt<.012){
      if(!tile){
        const mirrored=document.createElement('canvas');
        mirrored.width=water.width*2;mirrored.height=water.height*2;
        const t=mirrored.getContext('2d');
        for(const x of [0,1])for(const y of [0,1]){
          t.setTransform(x?-1:1,0,0,y?-1:1,x*mirrored.width,y*mirrored.height);
          t.drawImage(water,0,0);
        }
        tile=ctx.createPattern(mirrored,'repeat');
      }
      const size=h/water.height*1.8*.0004/alt;
      ctx.globalAlpha=1-ease(Math.log(.0008),Math.log(.012),Math.log(alt));
      ctx.scale(size,size);ctx.fillStyle=tile;ctx.fillRect(-w/size/2,-h/size/2,w/size,h/size);
    }
    ctx.restore();
  }
  return render;
}

export function prepareOrbit(desktop){
  const root=document.querySelector('#delta-orbit-v8'),stage=root.firstElementChild;
  const form=document.querySelector('#equipment-inquiry');
  stage.append(form);
  const third=document.querySelector('.home-service-third-screen');
  const camera=document.createElement('div');
  camera.className='orbit-camera';
  let origin=third;
  if(desktop){
    const vehicle=third.querySelector('.home-service-new-truck-wrap'), road=third.querySelector('.home-service-road-main');
    vehicle.before(camera);camera.append(vehicle,road);
    third.querySelector('.home-service-sub-content').append(root);
  }else{
    const wrap=document.querySelector('.home-service-mb-truck-wrap');
    origin=wrap;
    wrap.parentElement.append(root);
    camera.className='orbit-mobile-camera';
    camera.append(...wrap.children);wrap.append(camera);
  }
  let draw;
  try {draw=makeEarth(stage.querySelector('canvas'))} catch(error){console.warn('Orbit rendering:',error)}
  // Sample the real alpha silhouette only once. Every scroll update transforms
  // the sampled points using the exact CSS size, tilt, and position of the PNG.
  const satellite=stage.querySelector('.orbit-satellite');
  let silhouette=null, repaint=null;
  const outlineImage=new Image();
  outlineImage.onload=()=>{
    const sample=document.createElement('canvas');
    sample.width=128;
    sample.height=Math.round(128*outlineImage.naturalHeight/outlineImage.naturalWidth);
    const context=sample.getContext('2d',{willReadFrequently:true});
    context.drawImage(outlineImage,0,0,sample.width,sample.height);
    const alpha=context.getImageData(0,0,sample.width,sample.height).data;
    const points=[];
    for(let y=0;y<sample.height;y+=2){
      for(let x=0;x<sample.width;x+=2){
        if(alpha[(y*sample.width+x)*4+3]>=135)
          points.push([x/sample.width-.5,y/sample.height-.5]);
      }
    }
    silhouette=points;
    if(repaint) repaint();
  };
  outlineImage.src=satellite.currentSrc||satellite.src;
  function matteAt(seam,tilt,w,h){
    // A shaped matte is built from the satellite silhouette. Unlike a split
    // vertical rectangle it moves, rotates, and changes with the satellite.
    if(!silhouette||!silhouette.length){
      return `polygon(0 0,${seam.toFixed(2)}% 0,${seam.toFixed(2)}% 100%,0 100%)`;
    }
    const degrees=tilt*Math.PI/180, cs=Math.cos(degrees), sn=Math.sin(degrees);
    const satWidth=satellite.clientWidth;
    const satHeight=satWidth*(outlineImage.naturalHeight/outlineImage.naturalWidth);
    const centerX=w*seam/100,centerY=h*.5;
    // Construct a single continuous matte edge. The older per-row minimum
    // jumped between disconnected solar-panel edges, making white triangles.
    // Keep offscreen silhouette points offscreen; never clamp them into the
    // first/last viewport row.
    const steps=96;
    const scanlines=Array.from({length:steps+1},()=>[]);
    let visible=false;
    for(const [x,y] of silhouette){
      const px=centerX+cs*x*satWidth-sn*y*satHeight;
      const py=centerY+sn*x*satWidth+cs*y*satHeight;
      const row=Math.round(py/h*steps);
      if(row>=0 && row<=steps) scanlines[row].push(px);
      if(px>=0 && px<=w && py>=0 && py<=h)visible=true;
    }
    if(!visible) return 'polygon(0 0,0 100%,0 100%)';
    const raw=scanlines.map(values=>{
      if(!values.length)return null;
      values.sort((a,b)=>a-b);
      // Exclude isolated protrusions on thin solar-panel edges.
      return values[Math.floor((values.length-1)*.08)];
    });
    // Fill empty rows only by continuous interpolation, never sharp jumps.
    const filled=[];
    for(let i=0;i<=steps;i++){
      if(raw[i]!==null){filled.push(raw[i]);continue;}
      let lo=i-1,hi=i+1;
      while(lo>=0&&raw[lo]===null)lo--;
      while(hi<=steps&&raw[hi]===null)hi++;
      if(lo<0&&hi>steps){filled.push(0);continue;}
      if(lo<0){filled.push(raw[hi]);continue;}
      if(hi>steps){filled.push(raw[lo]);continue;}
      filled.push(raw[lo]+(raw[hi]-raw[lo])*(i-lo)/(hi-lo));
    }
    // Median filter suppresses outlier rows where disconnected translucent
    // pixels would otherwise produce long spikes at the bottom edge.
    const med=filled.map((_,i)=>{
      const window=filled.slice(Math.max(0,i-4),Math.min(steps+1,i+5)).sort((a,b)=>a-b);
      return window[Math.floor(window.length/2)];
    });
    const filtered=med.slice();
    const maxStep=Math.max(12,w*.018);
    // Bound movement of the matte edge per scanline in both directions.
    for(let pass=0;pass<3;pass++){
      for(let i=1;i<=steps;i++)filtered[i]=Math.max(filtered[i-1]-maxStep,Math.min(filtered[i-1]+maxStep,filtered[i]));
      for(let i=steps-1;i>=0;i--)filtered[i]=Math.max(filtered[i+1]-maxStep,Math.min(filtered[i+1]+maxStep,filtered[i]));
    }
    const overlap=32;
    const points=filtered.map((x,i)=>`${Math.max(0,Math.min(100,(x+overlap)/w*100)).toFixed(2)}% ${(i/steps*100).toFixed(2)}%`);
    return `polygon(0 0,${points.join(',')},0 100%)`;
  }
  return ScrollTrigger=>{
    const surfaceAltitude=.0004;
    let originY=0;
    function refreshOrigin(){
      originY=root.getBoundingClientRect().top-origin.getBoundingClientRect().top;
    }
    function paint(trigger){
      const p=trigger.progress,w=stage.clientWidth,h=stage.clientHeight;
      const travel=trigger.end-trigger.start;
      const altitude=surfaceAltitude*Math.exp(Math.log(4.3/surfaceAltitude)*ease(.055,.78,p));
      {
        // All pre-existing GSAP transforms, the container offset and the
        // sticky vehicle are inside this one tangent-plane camera transform.
        const scale=surfaceAltitude/altitude;
        // Atmospheric extinction along the viewing ray attenuates the whole
        // surface layer together. Reverse scroll samples the same altitude.
        const relativeHeight=altitude/surfaceAltitude;
        // Preserve the road as an actual shrinking part of the ground, not an early opacity cut.
        // Atmospheric haze starts after the road is already distant.
        camera.style.opacity=Math.exp(-.018*Math.max(0,relativeHeight-8));
        if(desktop){
          // Keep both ends beyond the visible footprint while the deck can
          // resolve. At 90x altitude its contrast is below one display level.
          camera.style.setProperty('--bridge-reach',Math.ceil(h*Math.min(relativeHeight,160)*1.8)+'px');
        }
        camera.style.transformOrigin='50% '+(originY+travel*p+h/2)+'px';
        camera.style.transform=scale===1?'none':'scale('+scale+')';
        third.classList.toggle('orbit-climbing',desktop && p>.01);
        stage.style.setProperty('--shore',desktop? (26*(1-ease(0,.055,p)))+'vh':'0px');
      }
      // Extend the handoff's scroll interval: slower passage, no time-based tween.
      const flight=ease(.69,.995,p);
      // Keep Earth fixed in the frame throughout the satellite handoff.
      // Its apparent size still follows the existing camera altitude.
      draw?.(altitude,w,h,0);
      const seam=-46+162*flight;
      const tilt=90-25*ease(.05,.45,flight);
      stage.style.setProperty('--seam',seam+'%');
      stage.style.setProperty('--sat-tilt',tilt+'deg');
      // The white panel is the ONLY matte. The natural dark space behind it
      // provides the black side; no second layer can cover Earth.
      form.style.clipPath=matteAt(seam,tilt,w,h);
      // The content is fully opaque from the first revealed pixel. The existing
      // silhouette clip-path alone reveals it as the satellite passes.
      stage.style.setProperty('--orbit-copy-opacity','1');
      form.inert=flight<=0;
    }
    if(desktop){
      const bridge=third.querySelector('.home-service-road-bot');
      const rail=self=>bridge.style.setProperty('--rail',ease(.2,.9,self.progress));
      ScrollTrigger.create({trigger:root,start:'top bottom',end:'top top',onRefresh:rail,onUpdate:rail});
    }
    refreshOrigin();
    const orbitTrigger=ScrollTrigger.create({trigger:root,start:'top top',end:'bottom bottom',onUpdate:paint,
      onRefresh:self=>{refreshOrigin();paint(self)}});
    repaint=()=>paint(orbitTrigger);
  };
}
