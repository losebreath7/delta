/*
 * One source vehicle (DELTA's original 45 photographs) from overhead travel
 * through the left turn, the camera move and the final side-on departure.
 * Heading is applied to the overhead frame; frame selection only changes later.
 */
const clamp=x=>Math.max(0,Math.min(1,x));
const phase=(x,a,b)=>clamp((x-a)/(b-a));
const ease=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
const rad=Math.PI/2, photoRatio=809/2880, hinge=.796, anchorY=.525;
export function continuousTruck(stage){
 const road=stage.querySelector('.delta-unified-road');
 const truck=stage.querySelector('.delta-unified-truck');
 if(!road||!truck)return null;
 const gl=road.getContext('2d',{alpha:true}),g=truck.getContext('2d',{alpha:true});
 const photos=new Map(),pending=new Set(),failed=new Set();
 const sample=[44,0,40,36,32,28,24,20,16,12,8,4,...Array.from({length:45},(_,i)=>44-i)];
 let warm=false,desired=44,revision=0,width=0,height=0,ratio=1,lastKey='',whiteLogo=null,blueLogo=null;
 function pull(){
  while(pending.size<4){
   const order=warm?[44,0,desired,desired-1,desired+1,...sample]:[44,0];
   const i=order.find(n=>n>=0&&n<=44&&!photos.has(n)&&!pending.has(n)&&!failed.has(n));
   if(i===undefined)break;
   pending.add(i);
   const img=new Image();
   img.src=new URL(`./assets/turn-${String(i).padStart(3,'0')}.avif`,import.meta.url).href;
   img.decode().then(()=>{
    const bitmap=document.createElement('canvas');
    const tw=innerWidth<768?860:1344,th=Math.round(tw*photoRatio);
    bitmap.width=tw;bitmap.height=th;bitmap.getContext('2d').drawImage(img,0,0,tw,th);
    photos.set(i,bitmap);revision++;
    if(i===44)stage.dispatchEvent(new Event('delta-unified-ready'));
   }).catch(()=>failed.add(i)).finally(()=>{pending.delete(i);pull();});
  }
 }
 const logo=new Image();
 logo.src=new URL('./assets/delta.svg',import.meta.url).href;
 logo.decode().then(()=>{
  whiteLogo=logo;
  const c=document.createElement('canvas');c.width=421;c.height=82;
  const x=c.getContext('2d');x.drawImage(logo,0,0);x.globalCompositeOperation='source-in';x.fillStyle='#5c86ee';x.fillRect(0,0,421,82);
  blueLogo=c;revision++;
 }).catch(()=>{});
 pull();
 function fit(){
  const w=stage.clientWidth,h=stage.clientHeight,d=Math.min(devicePixelRatio||1,1.45,Math.sqrt(2350000/(w*h||1)));
  if(!w||!h)return false;
  if(w!==width||h!==height||d!==ratio){
   width=w;height=h;ratio=d;lastKey='';
   for(const c of [road,truck]){c.width=Math.round(w*d);c.height=Math.round(h*d);}
  }
  for(const z of [gl,g])z.setTransform(ratio,0,0,ratio,0,0);
  return true;
 }
 function section(i){
  if(photos.has(i))return [i,photos.get(i)];
  const nearest=[...photos.keys()].sort((a,b)=>Math.abs(a-i)-Math.abs(b-i))[0];
  return [nearest,photos.get(nearest)];
 }
 function paintRoad(px,roadX,y0,r,roadW,track,white,pitch,nativeCover){
  gl.clearRect(0,0,width,height);
  if(white<.001)return;
  gl.save();gl.globalAlpha=white*(1-nativeCover);
  gl.fillStyle='#fff';gl.fillRect(0,0,width,height);
  const drawPath=(lane=0)=>{
   const rr=r+lane,xx=roadX-px;
   gl.beginPath();gl.moveTo(xx-lane,-.65*height);gl.lineTo(xx-lane,y0);
   gl.arc(xx+r,y0,rr,Math.PI,Math.PI/2,true);
   gl.lineTo(width+r*2,y0+rr);
  };
  if(pitch<.999){
   gl.save();gl.globalAlpha*=1-pitch;
   gl.lineCap='butt';drawPath();gl.lineWidth=roadW;gl.strokeStyle='#0c0c0c';gl.stroke();
   gl.lineWidth=Math.max(2,Math.min(7,height*.007));gl.strokeStyle='#252525';
   gl.setLineDash([roadW*.36,roadW*.62]);gl.lineDashOffset=-track;
   for(const lane of [-roadW*.23,roadW*.23]){drawPath(lane);gl.stroke();}
   gl.restore();
  }
  if(pitch>.001){
   gl.globalAlpha*=pitch;
   gl.fillStyle='#0c0c0c';gl.fillRect(0,height*.4,width,height*.6);
  }
  gl.restore();
 }
 function drawArt(im,x,y,length,heading,lag,mark,pitch,spin){
  if(!im)return;
  const H=length*photoRatio,ih=im.height,iw=im.width;
  const joint=(hinge-.5)*length;
  const imageWithLogo=(x0,width0,dx)=>{
   const sourceX=x0*iw,sourceW=width0*iw;
   g.drawImage(im,sourceX,0,sourceW,ih,dx,-H*anchorY,width0*length,H);
  };
  const badge=(base,alpha,yLocal,w)=>{
   if(!base||alpha<=0)return;
   g.save();g.globalAlpha*=alpha;
   const dw=w*length,dh=dw*82/421;
   g.drawImage(base,(.392-hinge)*length-dw/2,yLocal*H-dh/2,dw,dh);g.restore();
  };
  g.save();
  g.translate(x+Math.cos(heading)*joint,y+Math.sin(heading)*joint);
  if(Math.abs(lag)>.001){
   g.save();g.rotate(heading+lag);
   imageWithLogo(0,hinge+.009,-hinge*length);
   badge(whiteLogo,mark,-.02,.31);g.restore();
   g.rotate(heading);imageWithLogo(hinge-.009,1-hinge+.009,-.009*length);
  }else{
   g.rotate(heading);imageWithLogo(0,1,-hinge*length);
   badge(whiteLogo,mark,-.02,.31);
   badge(blueLogo,ease(phase(pitch,.66,1)),-.125,.37);
   if(pitch>.999){
    // Use wheel pixels from photograph 00 itself. No separate vehicle skin.
    for(const wx of [.217,.280,.343,.675,.892]){
     const wy=.840,r=.025;
     const xx=(wx-hinge)*length,yy=(wy-anchorY)*H,D=r*length;
     g.save();g.translate(xx,yy);g.beginPath();g.arc(0,0,D*.84,0,2*Math.PI);g.clip();
     g.rotate(spin);g.drawImage(im,(wx-r)*iw,wy*ih-r*iw,2*r*iw,2*r*iw,-D,-D,2*D,2*D);g.restore();
    }
   }
  }
  g.restore();
 }
 const frameStart=.497,frameEnd=.635;
 function paint(distance,p,nativeCover=0){
  if(!photos.has(44)||!fit())return false;
  const w=width,h=height,mobile=w<768;
  const key=[p.toFixed(5),distance.toFixed(3),nativeCover.toFixed(3),revision,w,h].join(':');
  if(key===lastKey)return true;lastKey=key;
  g.clearRect(0,0,w,h);
  const roadAlpha=ease(phase(p,.015,.133));
  const tilt=phase(p,frameStart,frameEnd);
  const frame=44-Math.round(44*tilt);
  if(p>.17){warm=true;desired=frame;pull();}
  const [shown,im]=section(frame);
  const scenePPM=Math.min(w*(w<h?.28:.17),h*.255)/16;
  const ppm=scenePPM*(1-.21*ease(phase(distance,0,44)));
  const L=17.2*ppm/.952;
  const ax=w/2-3.65*ppm,ay=h/2+6*ppm,joint=.296*L;
  const roadW=Math.max(46,Math.min(w,h)*.203);
  const roadX=w/2,y0=ay+joint+Math.min(h*.075,61),radius=Math.min(w*.17,h*.17);
  let cx=ax,cy=ay,heading=rad,lag=0,len=L,pan=0,verticalPan=0,travel=0;
  if(p>0){
   const start=.137,bendEnd=.377;
   const corner=phase(p,start,bendEnd);
   const a=corner*rad;
   const lane=w/2-ax;
   heading=rad-a;
   lag=.185*ease(phase(p,start,start+.10))*(1-ease(phase(p,bendEnd-.035,.445)));
   const straight=w*.155*phase(p,bendEnd,.505);
   const Jx=roadX+radius-(radius+lane)*Math.cos(a)+straight;
   const Jy=corner<=0?mix(ay+joint,y0,phase(p,0,start)):y0+(radius+lane)*Math.sin(a);
   cx=Jx-Math.cos(heading)*joint;
   cy=Jy-Math.sin(heading)*joint;
   const shift=Math.max(0,cx-ax)*.70;
   pan=shift;cx-=shift;
   verticalPan=Math.max(0,cy-ay)*.78;cy-=verticalPan;
   travel=(radius+lane)*a+straight;
   if(p>=frameStart){
    const t=ease(tilt), sideLen=Math.min(w*(mobile?.79:.54),h*1.35);
    len=mix(L,sideLen,t);
    // Exact tyre baseline at the original advantages layout's white/black edge.
    cy=mix(cy,h*.4-(.940-anchorY)*sideLen*photoRatio,t);
    cx+=w*.014*t;
    const run=phase(p,frameEnd,.864);
    const leave=ease(phase(p,.878,.984));
    cx+=w*.04*run;
    cx=mix(cx,w+len*.55+24,leave);
   }
  }
  paintRoad(pan,roadX,y0-verticalPan,radius,roadW,travel,roadAlpha,ease(tilt),nativeCover);
  if(distance>0){
   drawArt(im,cx,cy,len,heading,lag,1-ease(phase(tilt,.02,.30)),tilt,phase(p,frameEnd,.98)*34);
  }
  truck.dataset.photo=String(shown);
  truck.dataset.heading=String(Math.round(heading*180/Math.PI));
  truck.dataset.pose=distance<=0?'hidden':p<.133?'approach':p<.377?'turn':p<frameStart?'overhead-right':p<frameEnd?'camera':'profile';
  truck.dataset.x=cx.toFixed(2);truck.dataset.left=(cx-len*.5).toFixed(2);
  return true;
 }
 return {get ready(){return photos.has(44);},prepare(){warm=true;pull();},paint};
}
