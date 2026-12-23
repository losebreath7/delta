// The original SVG extends well beyond its viewBox. Draw the original paths
// in stage coordinates so the bend can enter from below on tall phones too.
export function junction(layer,frame,phone){
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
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
 // The same 384-unit repeat runs along the exit and into the side view.
 const strip=document.createElement('canvas');strip.width=384;strip.height=244;
 const t=strip.getContext('2d');
 t.fillStyle=grain;t.fillRect(0,0,384,244);
 t.fillStyle='#81858a';for(const y of [14,230])t.fillRect(0,y-1.3,384,2.6);
 const phase=(4214+427*Math.PI/2)%192;
 t.fillStyle='#a0a4a8';
 for(let i=-phase;i<384;i+=192)t.fillRect(i,120.5,68,3);
 const exit=c.createPattern(strip,'repeat-x');
 let art,last,pose,skin;
 function reset(){canvas.hidden=true;last=null;pose=null}
 function paint(p,ppm,d,view,camera){
  if(d<=185){reset();return null}
  const doc=phone?document:frame.contentDocument,w=layer.clientWidth,h=layer.clientHeight;
  const dp=Math.min(devicePixelRatio,1.6);
  const key=[p,d,w,h,dp,view.anchorX,view.anchorY,view.scale].join('/');
  if(last===key)return pose;
  if(!art)art=new Path2D(doc.querySelector('.home-service-road-center svg path').getAttribute('d'));
  const early=p===0,unit=early?view.scale*w:ppm;
  const pw=Math.round(w*dp),ph=Math.round(h*dp);
  if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}
  c.setTransform(dp,0,0,dp,0,0);c.clearRect(0,0,w,h);
  canvas.hidden=phone?p>=.435:camera>=.61;
  canvas.style.opacity=String(ramp(d,185,245));
  // The junction is already in the landscape before the last tile stops.
  // Its right shoulder reaches the viewport bottom at metre 1094.
  const approach=h-449*14*unit/244+(1094-d)*unit;
  if(early&&approach+114*14*unit/244>=h){
   const scale=14*unit/244;
   c.translate(w*view.anchorX-251*scale,approach);c.scale(scale,scale);
   const start=-approach/scale-2;
   c.fillStyle=grain;c.fillRect(129,start,244,h/scale+4);
   c.fillStyle='#81858a';
   for(const x of [143,359])c.fillRect(x-1.3,start,2.6,h/scale+4);
   c.fillStyle='#a0a4a8';
   for(let y=Math.floor((start+4100)/192)*192-4100;y<start+h/scale+5;y+=192)c.fillRect(249.5,y,3,68);
   last=key;pose=null;return null;
  }
  const k=phone?1:w/frame.contentWindow.innerWidth,top=phone?0:parseFloat(frame.style.top)||0;
  const sprite=phone?layer.querySelector('.delta-phone-truck'):doc.querySelector('.home-service-truck-sq');
  const flat=early?{x:0,y:0,width:0,height:0}:sprite.getBoundingClientRect();
  if(phone&&!early){
   const bounds=layer.getBoundingClientRect();
   flat.x-=bounds.left;flat.y-=bounds.top;
  }
  const host=phone?layer:doc.querySelector('.home-service-road-big-img');
  const lane=phone?{height:parseFloat(layer.style.getPropertyValue('--phone-road')),
    mid:parseFloat(layer.style.getPropertyValue('--phone-line'))}:host.getBoundingClientRect();
  const fade=ramp(camera,.505,phone ? .61 : .589);
  // Continue projecting the live truck until the native backdrop has filled
  // the view. Crossfade matching perspectives, never expose an empty road.
  const blend=phone?0:ramp(camera,.589,.61);
  if(!phone&&p>=.435){
   host.style.setProperty('background-image','none','important');
   if(camera>=.61){last=key;pose=null;return null}
   canvas.style.opacity=String(1-blend);
   c.fillStyle='#fff';c.fillRect(0,0,w,h);
   const upper=top+lane.y*k,lower=upper+lane.height*k;
   const limit=mix(lower,h+2,ramp(p,.39,.55));
   c.fillStyle='#0c0c0c';c.fillRect(0,upper,w,limit-upper);
   const scale=lane.height*k/244;
   if(scale>0&&fade<1){
    const origin=(flat.x+flat.width/2)*k-1520*scale;
    c.save();c.translate(origin,upper);c.scale(scale,scale);
    c.globalAlpha=1-fade;c.fillStyle=exit;
    c.fillRect(-origin/scale,0,w/scale,244);c.restore();
   }
   if(sprite.width&&sprite.height)c.drawImage(sprite,flat.x*k,top+flat.y*k,flat.width*k,flat.height*k);
   last=key;pose=null;return null;
  }
  if(phone&&p>=.435){
   if(!skin){
    skin=doc.createElement('div');
    skin.style.cssText='position:absolute;inset:0;pointer-events:none;background-repeat:repeat-x;background-size:auto 100%;z-index:5';
    skin.style.backgroundImage='url('+strip.toDataURL()+')';
    host.append(skin);
   }
   const q=fade;
   skin.style.opacity=String(1-q);
   if(q<1){
    const scale=lane.height/244;
    const origin=(flat.x+flat.width/2)-(phone?0:lane.left)-1520*scale;
    skin.style.backgroundPosition=origin+'px 0';
    if(phone){
     skin.style.top=layer.style.getPropertyValue('--phone-line');
     skin.style.height=layer.style.getPropertyValue('--phone-road');
     skin.style.transform='translateY(-50%)';
    }
   }
   last=key;pose=null;return null;
  }
  if(!early&&(!flat.width||!lane.height))return pose;
  const tilt=ramp(p,.153,.331),angle=tilt*Math.PI/2;
  const straighten=ramp(p,.285,.435),follow=ramp(p,.12,.435);
  const road=early?14*unit:mix(14*unit,lane.height*k,straighten);
  const scale=road/244;
  // Do not pan right before the road has turned away from the screen edge.
  const targetX=mix(w*.5-3.3*ppm,(flat.x+flat.width/2)*k,ramp(p,.23,.435));
  const y=mix(h*.5+5*ppm,top+(flat.y+flat.height/2)*k,follow);
  const mid=phone?lane.mid:top+(lane.y+lane.height/2)*k;
  const offset=early?0:(mid-top-(flat.y+flat.height/2)*k)*straighten;
  const length=mix(17.2*ppm/.952,flat.width*k,straighten);
  // Follow a 427-unit centreline radius in the 784 x 663 source drawing.
  // Exit the left lane towards the middle of the original wide carriageway.
  const r=427+244*3.3/14*(1-straighten);
  const travel=h-449*scale-(h*.5+5*ppm-114*scale);
  const u=Math.min(1,p/.153);
  const ahead=travel*(1-u)*(1-u)*(1+u);
  const ax=678-r*Math.cos(angle)+1520*ramp(p,.275,.397);
  const ay=114+r*Math.sin(angle)-ahead/scale;
  const x=Math.min(targetX,scale*(ax-251+w*.5*244/(14*ppm)));
  const left=early?w*view.anchorX-251*scale:x-scale*ax,up=early?approach:y+offset-scale*ay;
  // Start at the actual lower shoulder. The extension has zero height
  // at entry and reaches the viewport edge before the native handoff.
  if(!phone&&p>.39){
   const shoulder=up+663*scale;
   const fill=ramp(p,.39,.55);
   c.fillStyle='#0c0c0c';
   c.fillRect(0,shoulder-2,w,2+Math.max(0,h+2-shoulder)*fill);
  }
  c.translate(left,up);c.scale(scale,scale);
  // One continuous asphalt silhouette, including the long straight sections.
  const surface=new Path2D();
  surface.addPath(art,new DOMMatrix([-1,0,0,-1,784,663]));
  const far=(w-left)/scale+4,near=-left/scale-4;
  if(far>3200)surface.rect(3200,419.24,far-3200,243.76);
  if(near<-1800)surface.rect(near,180,-1800-near,244);
  c.save();c.clip(surface);
  if(fade){
   c.fillStyle=phone?'#101114':'#0c0c0c';
   c.fillRect(near,-up/scale-2,w/scale+10,h/scale+6);
  }
  c.fillStyle=grain;
  c.fillRect(near,-up/scale-2,w/scale+10,h/scale+6);
   // Arc length keeps the dash spacing continuous through the turn.
   for(const offset of [0,108]){
    const radius=427-offset;
    c.beginPath();c.moveTo(251+offset,-4100);
    c.arc(678,114,radius,Math.PI,Math.PI/2,true);
    c.setLineDash(offset?[]:[68,124]);
    c.lineWidth=offset?2.6:3;
    c.strokeStyle=offset?'#81858a':'#a0a4a8';
    c.stroke();
   }
   c.setLineDash([68,124]);c.strokeStyle='#919599';c.lineWidth=3;
   c.beginPath();c.moveTo(90,302);c.lineTo(-4000,302);c.stroke();
   c.setLineDash([]);c.lineWidth=2.6;c.strokeStyle='#81858a';
   // Follow each shoulder across the side road, leaving the junction clear.
   c.beginPath();c.moveTo(-4000,194);
   c.arcTo(143,194,143,134,60);c.lineTo(143,-4100);
   c.moveTo(-4000,410);c.lineTo(85,410);
   // Match the tangent of the outer bend at the end of the merge.
   const join=2.31,cos=Math.cos(join),sin=Math.sin(join);
   const jx=678+535*cos,jy=114+535*sin;
   c.bezierCurveTo(199,410,jx-104*sin,jy+104*cos,jx,jy);
   c.arc(678,114,535,join,Math.PI/2,true);
   c.stroke();
  c.translate(678,419);
  if(fade){
   c.fillStyle=phone?'#101114':'#0c0c0c';c.fillRect(0,0,Math.max(0,far-678),244);
   c.globalAlpha=1-fade;
  }
  c.fillStyle=exit;c.fillRect(0,0,Math.max(0,far-678),244);
  c.restore();
  // Project the same decoded frame that will continue inside the native scene.
  const inSequence=p>=.331&&sprite.width>0&&sprite.height>0;
  if(inSequence){
   c.setTransform(dp,0,0,dp,0,0);
   const height=length*flat.height/flat.width;
   c.drawImage(sprite,x-length/2,y-height/2,length,height);
  }
  const hitch=Math.sin(tilt*Math.PI);
  last=key;
  pose={inSequence:Number(inSequence),left,up,scale,x,y,length,heading:Math.PI*.5-angle,cabYaw:-.175*hitch,trailerYaw:.12*hitch};
  return pose;
 }
 paint.reset=reset;return paint;
}
