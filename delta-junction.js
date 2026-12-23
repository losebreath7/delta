// The original SVG extends well beyond its viewBox. Draw the original paths
// in stage coordinates so the bend can enter from below on tall phones too.
export function junction(layer,frame,phone){
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:4;pointer-events:none';
 canvas.hidden=true;canvas.className='delta-bend';layer.parentElement.append(canvas);
 // A fixed tile keeps the grain attached to the road on reverse scroll.
 const tile=document.createElement('canvas');tile.width=tile.height=384;
 const g=tile.getContext('2d');let seed=39;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 g.fillStyle='#161a1e';g.fillRect(0,0,384,384);
 for(let i=0;i<32000;i++){
  const x=rand()*384,y=rand()*384,l=1+rand()*9;
  g.strokeStyle=rand()<.52?'rgba(0,0,0,.13)':'rgba(139,149,162,.026)';
  g.beginPath();g.moveTo(x,y);g.lineTo(x+l*.64,y-l);g.stroke();
 }
 const grain=c.createPattern(tile,'repeat');
 const mix=(x,y,k)=>x+(y-x)*k;
 const ramp=(p,a,b)=>{let t=Math.min(1,Math.max(0,(p-a)/(b-a)));return t*t*(3-2*t)};
 let art,key,last,pose;
 return function paint(p,ppm,cover){
  canvas.hidden=p>=.435;
  if(canvas.hidden){last=null;return null}
  const doc=phone?document:frame.contentDocument,w=layer.clientWidth,h=layer.clientHeight;
  const dp=Math.min(devicePixelRatio,1.6);
  key=[p,w,h,dp].join('/');
  if(last===key)return pose;
  if(!art)art=Array.from(doc.querySelectorAll('.home-service-road-center svg path'),el=>({
    path:new Path2D(el.getAttribute('d')),fill:el.getAttribute('fill'),color:el.getAttribute('stroke'),width:+el.getAttribute('stroke-width')
  }));
  const k=phone?1:w/frame.contentWindow.innerWidth,top=phone?0:parseFloat(frame.style.top)||0;
  const width=Math.min(.79*w,1.08*h);
  const flat=phone?{width,height:0,x:w*.46-width/2,y:h*.5}:doc.querySelector('.home-service-truck-sq').getBoundingClientRect();
  const lane=phone?{height:width*.44}:doc.querySelector('.home-service-road-big-img').getBoundingClientRect();
  if(!flat.width||!lane.height)return pose;
  const pw=Math.round(w*dp),ph=Math.round(h*dp);
  if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}
  c.setTransform(dp,0,0,dp,0,0);c.clearRect(0,0,w,h);
  const tilt=ramp(p,.153,.331),angle=tilt*Math.PI/2;
  const straighten=ramp(p,.285,.435),follow=ramp(p,.12,.435);
  const road=mix(14*ppm,lane.height*k,straighten);
  const scale=road/244;
  // Do not pan right before the road has turned away from the screen edge.
  const targetX=mix(w*.5-3.3*ppm,(flat.x+flat.width/2)*k,ramp(p,.23,.435));
  const y=mix(h*.5+5*ppm,top+(flat.y+flat.height/2)*k,follow);
  const length=mix(17.2*ppm/.952,flat.width*k,straighten);
  // Follow a 427-unit centreline radius in the 784 x 663 source drawing.
  // Exit the left lane towards the middle of the original wide carriageway.
  const r=427+244*3.3/14*(1-straighten);
  const ahead=h*.46*(1-cover)+.14*h*(1-ramp(p,.073,.161));
  const ax=678-r*Math.cos(angle)+1520*ramp(p,.275,.397);
  const ay=114+r*Math.sin(angle)-ahead/scale;
  const x=Math.min(targetX,scale*(ax-251+w*.5*244/(14*ppm)));
  const left=x-scale*ax,up=y-scale*ay;
  c.translate(left,up);c.scale(scale,scale);
  // One continuous asphalt silhouette, including the long straight sections.
  const surface=new Path2D();
  surface.addPath(art[0].path,new DOMMatrix([-1,0,0,-1,784,663]));
  const far=(w-left)/scale+4,near=-left/scale-4;
  if(far>3200)surface.rect(3200,419.24,far-3200,243.76);
  if(near<-1800)surface.rect(near,180,-1800-near,244);
  c.save();c.clip(surface);
  c.fillStyle='#0c0c0c';c.fillRect(near,-up/scale-2,w/scale+10,h/scale+6);
  const texture=1-ramp(p,.32,.432);
  if(texture){
   c.globalAlpha=texture;c.fillStyle=grain;
   c.fillRect(near,-up/scale-2,w/scale+10,h/scale+6);
   // Arc length keeps the dash spacing continuous through the turn.
   for(const offset of [-108,0,108]){
    const radius=427-offset;
    c.beginPath();c.moveTo(251+offset,-4100);
    c.arc(678,114,radius,Math.PI,Math.PI/2,true);c.lineTo(4200,541-offset);
    c.setLineDash(offset?[]:[68,124]);
    c.lineWidth=offset?2.6:3;
    c.strokeStyle=offset?'#81858a':'#a0a4a8';
    c.stroke();
   }
   c.setLineDash([68,124]);c.strokeStyle='#919599';c.lineWidth=3;
   c.beginPath();c.moveTo(90,302);c.lineTo(-4000,302);c.stroke();
   c.setLineDash([]);c.lineWidth=2.6;c.strokeStyle='#81858a';
   for(const y of [194,410]){
    c.beginPath();c.moveTo(90,y);c.lineTo(-4000,y);c.stroke();
   }
  }
  if(texture<1){
   c.globalAlpha=1-texture;c.translate(784,663);c.rotate(Math.PI);
   for(const a of art.slice(1)){
    if(a.fill){c.fillStyle=a.fill;c.fill(a.path)}
    if(a.color){c.strokeStyle=a.color;c.lineWidth=a.width;c.stroke(a.path)}
   }
  }
  c.restore();
  // Blend the approach only over the original straight road, above the bend.
  const blend=c.createLinearGradient(0,-195,0,103);
  blend.addColorStop(0,'black');blend.addColorStop(1,'transparent');
  c.globalCompositeOperation='destination-out';c.fillStyle=blend;
  c.fillRect(120,-up/scale-2,262,Math.max(0,up/scale+106));
  c.globalCompositeOperation='source-over';
  const hitch=Math.sin(tilt*Math.PI);
  last=key;
  pose={left,up,scale,x,y,length,heading:Math.PI*.5-angle,cabYaw:-.175*hitch,trailerYaw:.12*hitch};
  return pose;
 };
}
