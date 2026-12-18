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
