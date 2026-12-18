/* Enhances the integrated V15 scene only; standalone camera controls stay unchanged. */
(() => {
 if (typeof scrollEmbed === 'undefined' || !scrollEmbed || typeof scrollFrame !== 'function') return;
 if (document.documentElement.dataset.deltaFlight) return;
 document.documentElement.dataset.deltaFlight = 'ready';

 const approachEnd=.23, overviewEnd=.43, faceEnd=.65, eyeEnd=.85;
 const enter=poses[0], overview=[-.76,2.8,9.3,.085,-.075], face=poses[4];
 const orbitToFace=glide(overview,face,0,4);
 const blank=sky.children.find(x=>x.isMesh)?.material;
 const starsMat=field.material;
 const skyShader=`
 varying vec2 coord;
 uniform vec2 resolution;
 uniform float time,progress;
 uniform sampler2D dust;
 void main(){
   vec2 p=(coord-.5)*resolution/max(resolution.x,resolution.y);
   float t=min(time,20.);
   float a=.37-.18*progress+.008*t;
   mat2 rot=mat2(cos(a),-sin(a),sin(a),cos(a));
   vec2 r=rot*(p+vec2(.055,-.015));
   vec3 nearDust=texture2D(dust,.5+r*(1.46-.49*progress)).rgb;
   vec3 farDust=texture2D(dust,.5+vec2(-.21,.11)+r*.83).rgb;
   float darkLane=.23*exp(-abs(r.y+.04*sin(r.x*12.))*20.)*exp(-abs(r.x)*2.8);
   float spill=exp(-length(r*vec2(1.05,2.65))*4.3);
   vec3 col=vec3(.007,.012,.038)+pow(max(nearDust-vec3(.014,.028,.074),0.),vec3(1.12))*vec3(.75,.86,1.);
   col*=1.-darkLane;
   col+=farDust*vec3(.055,.078,.115)+spill*vec3(.13,.092,.057);
   float edge=clamp(1.23-dot(p,p)*1.5,.5,1.);
   gl_FragColor=vec4(col*edge,1.);
 }`;
 if(blank?.uniforms?.dust){blank.fragmentShader=skyShader;blank.needsUpdate=true;}
 if(starsMat?.fragmentShader){
  starsMat.fragmentShader=`varying float value;void main(){vec2 p=gl_PointCoord-.5;float r=length(p);float c=exp(-r*r*92.);float h=exp(-r*12.);gl_FragColor=vec4(mix(vec3(.54,.72,1.),vec3(1.,.88,.75),clamp((value-.72)*1.2,0.,1.)),value*(c+.24*h)*.77);}`;
  starsMat.needsUpdate=true;
 }
 // Demo telemetry lives on the 3D display, not in an overlay on the site.
 const wallHud=tex(1200,154,()=>{});
 wallHud.depthWrite=false;
 const wallCard=plane(S,0,1.57,.29,4.85,.625,wallHud);
 wallCard.name='delta-wall-telemetry';
 wallCard.renderOrder=3;
 const hud=wallHud.map.image.getContext('2d');
 const ink='#e7f2ff',soft='#a4bbd6',mint='#88fce1',warn='#ffd08a';
 const units=[
  {id:'ТЯГАЧ 024',speed:64,fuel:218,route:8},
  {id:'САМОСВАЛ 017',speed:42,fuel:183,route:12},
  {id:'ПОГРУЗЧИК 006',speed:18,fuel:96,route:5}
 ];
 const log=[
  ['Вход в геозону',1],
  ['Телеметрия обновлена',0],
  ['Прибытие на объект',0],
  ['Стоянка началась',0],
 ];
 function drawHud(now){
  const sec=Math.floor(now/1000),event=log[Math.floor(sec/5)%log.length],unit=units[Math.floor(sec/5)%units.length];
  const stamp='14:'+String(26+Math.floor(sec/60)%30).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
  const label=(s,x,y,px,color=ink,weight=600)=>{hud.font=weight+' '+px+'px Arial';hud.fillStyle=color;hud.fillText(s,x,y)};
  hud.clearRect(0,0,1200,154);
  hud.fillStyle='#061522';hud.fillRect(0,0,1200,154);
  hud.fillStyle='#21445f';hud.fillRect(0,0,1200,3);
  hud.fillStyle=mint;hud.beginPath();hud.arc(27,30,7,0,Math.PI*2);hud.fill();
  label('ДЕМО / МОНИТОРИНГ',48,38,25,mint);
  label(stamp+'  UTC+5',956,38,25,soft);
  hud.fillStyle='#20384f';hud.fillRect(28,55,1144,2);
  for(const x of [430,744])hud.fillRect(x,73,2,57);
  label(unit.id,28,92,25,soft);label('●  В сети',28,132,34,mint);
  label('СКОРОСТЬ / ТОПЛИВО',455,92,23,soft);
  label((unit.speed+Math.round(3*Math.sin(sec*.67)))+' км/ч   ·   '+(unit.fuel-sec%3)+' л',455,130,33);
  label('ПОСЛЕДНЕЕ СОБЫТИЕ',770,92,24,soft);
  label(event[0],770,130,30,event[1]?warn:mint);
  wallHud.map.needsUpdate=true;
 }
 const markGeom=new T.CircleGeometry(.033,12);
 const trailGeom=new T.CircleGeometry(.018,10);
 const markerMats=[mint,warn].map(color=>new T.MeshBasicMaterial({color,toneMapped:false,depthWrite:false}));
 const fades=[.40,.24,.13].map(opacity=>new T.MeshBasicMaterial({color:mint,transparent:true,opacity,depthWrite:false,toneMapped:false}));
 const markers=units.filter(u=>routes[u.route]).map((u,i)=>{
  const head=mesh(S,markGeom,markerMats[i===1?1:0],0,0,.235);head.renderOrder=2;
  const trail=fades.map(m=>{const dot=mesh(S,trailGeom,m,0,0,.233);dot.renderOrder=1;return dot;});
  return {head,trail,route:routes[u.route],offset:i*.24};
 });
 let shownSec=-1, prevBeat=-1;
 function demoTelemetry(now){
  const sec=Math.floor(now/1000), beat=Math.floor(now/80);
  const cardScale=C.aspect<.8?Math.min(1,C.aspect*1.52):1;
  wallCard.scale.set(cardScale,cardScale,1);
  if(sec!==shownSec){drawHud(now);shownSec=sec;}
  if(beat===prevBeat)return;
  prevBeat=beat;
  for(const {head,trail,route,offset} of markers){
   const [x,y,X,Y,m,n]=route;
   const dest=(dot,q)=>{
    const u=q-Math.floor(q),h=1-u;
    dot.position.x=((x*h*h+2*h*u*m+X*u*u)/3072-.5)*12.96;
    dot.position.y=2.67+(.5-(y*h*h+2*h*u*n+Y*u*u)/1024)*4.36;
   };
   const u=now*.000075+offset;
   dest(head,u);trail.forEach((v,i)=>dest(v,u-(i+1)*.025));
  }
 }
 demoTelemetry(0);
 const blend=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u);
 const smooth=x=>{x=clamp01(x);return x*x*x*(x*(x*6-15)+10)};
 const segment=(x,a,b)=>clamp01((x-a)/(b-a));
 const phase=x=>x<approachEnd?'map':x<overviewEnd?'overview':x<faceEnd?'face':x<eyeEnd?'pupil':'space';
 function poseAt(x){
  const map=C.aspect<.8?[0,2.68,5.05,0,.005]:[0,2.69,3.98,0,.005];
  if(x<=approachEnd) return blend(enter,map,smooth(segment(x,0,approachEnd)));
  if(x<=overviewEnd){
   const u=smooth(segment(x,approachEnd,overviewEnd)),p=blend(map,overview,u);
   p[1]+=.22*Math.sin(Math.PI*u);
   return p;
  }
  return orbitToFace.at(segment(x,overviewEnd,faceEnd));
 }
 function render(now=0){
  requestAnimationFrame(scrollFrame);
  if(!scrollActive&&scrollReady){scrollWasActive=false;return}
  const dt=Math.max(0,Math.min(50,now-scrollLast));scrollLast=now;
  if(!scrollWasActive)renderedScroll=scrollProgress;
  else renderedScroll+=(scrollProgress-renderedScroll)*(1-Math.exp(-dt/76));
  if(Math.abs(scrollProgress-renderedScroll)<.00025)renderedScroll=scrollProgress;
  scrollWasActive=scrollActive;
  const x=renderedScroll;
  document.documentElement.dataset.deltaPhase=phase(x);
  tune(dt);
  if(x<eyeEnd){refresh(now);animatePeople(now);dots.forEach(f=>f(now));}
  if(x<faceEnd)demoTelemetry(now);
  if(x<=faceEnd){
   dive=0;C.zoom=1;C.near=.025;C.updateProjectionMatrix();
   const pose=poseAt(x);
   v=pose;
   C.position.set(...pose);C.rotation.set(pose[4],pose[3],0,'YXZ');
   shoot();
  } else {
   const d=segment(x,faceEnd,eyeEnd);
   dive=x>=eyeEnd?1:smooth(d);
   // Tie the cosmic camera to scroll too, so tracking backwards retraces the reveal.
   spaceTime=1.5*d+2.2*segment(x,eyeEnd,1);
   macro(now,0);
  }
  if(!scrollReady){scrollReady=true;parent.postMessage({type:'delta-center-ready'},location.origin)}
 }
 scrollFrame=render;
})();
