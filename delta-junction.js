// The original SVG extends well beyond its viewBox. Draw the original paths
// in stage coordinates so the bend can enter from below on tall phones too.
export function junction(layer,frame,phone){
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:7;background:white';
 canvas.hidden=true; layer.append(canvas);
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
  c.save();c.translate(784,663);c.rotate(Math.PI);
  for(const a of art){
   if(a.fill){c.fillStyle=a.fill;c.fill(a.path)}
   if(a.color){c.strokeStyle=a.color;c.lineWidth=a.width;c.stroke(a.path)}
  }
  c.restore();
  function arm(start,end,center,vertical=false){
   if(start>=end)return;
   c.save();
   if(vertical)c.transform(0,1,1,0,0,0);
   c.fillStyle='#0c0c0c';c.fillRect(start,center-122,end-start,244);
   c.strokeStyle='#1f1f1f';c.lineWidth=6;c.setLineDash([36,79]);
   c.lineDashOffset=start;
   for(const dy of [-46,46]){
    c.beginPath();c.moveTo(start,center+dy);c.lineTo(end,center+dy);c.stroke();
   }
   c.restore();
  }
  arm(-left/scale-2,1,302);arm(783,(w-left)/scale+2,541);
  arm(-up/scale-2,1,250,true);
  const match=1-ramp(p,.105,.174);
  if(match){
   c.globalAlpha=match;c.fillStyle='#161a1d';c.fillRect(129,-up/scale-1,242,up/scale+105);
   c.fillStyle='#707474';for(const dx of [-109,109])c.fillRect(250+dx-1.4,-up/scale-1,2.8,up/scale+105);
   c.fillStyle='#989b9b';for(let j=87;j>-up/scale-193;j-=192)c.fillRect(248.5,j-68,3,68);
   c.globalAlpha=1;
  }
  const hitch=Math.sin(tilt*Math.PI);
  last=key;
  pose={left,up,scale,x,y,length,heading:Math.PI*.5-angle,cabYaw:-.175*hitch,trailerYaw:.12*hitch};
  return pose;
 };
}
