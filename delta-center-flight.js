/* Enhances the integrated V15 scene only; standalone camera controls stay unchanged. */
(() => {
 if (typeof scrollEmbed === 'undefined' || !scrollEmbed || typeof scrollFrame !== 'function') return;
 if (document.documentElement.dataset.deltaFlight) return;
 document.documentElement.dataset.deltaFlight = 'ready';

 const approachEnd=.23, overviewEnd=.45, faceEnd=.66, eyeEnd=.85;
 const enter=poses[0], overview=[-.78,2.50,4.76,-1.62,-.13], face=poses[4];
 const orbitToFace=glide(overview,face,0,4);
 const blank=sky.children.find(x=>x.isMesh)?.material;
 const starsMat=field.material;
 const skyShader=`
 varying vec2 coord;
 uniform vec2 resolution;
 uniform float time,progress;
 uniform sampler2D dust;
 void main(){
   vec2 q=(coord-.5)*resolution/max(resolution.x,resolution.y);
   float a=.27+.017*progress+.003*min(time,20.);
   vec2 r=mat2(cos(a),-sin(a),sin(a),cos(a))*(q+vec2(.09,-.03));
   vec3 cloud0=texture2D(dust,.5+r*1.31).rgb;
   vec3 cloud1=texture2D(dust,.5+r*.77+vec2(-.18,.09)).rgb;
   float bed=exp(-abs(r.y+.04*sin(r.x*9.))*13.)*exp(-abs(r.x)*1.95);
   float lane=exp(-abs(r.y-.023*cos(r.x*19.))*47.)*.28;
   vec3 col=vec3(.0025,.004,.012)+cloud0*vec3(.08,.091,.13)+cloud1*vec3(.049,.053,.070);
   col+=bed*(1.-lane)*vec3(.014,.019,.036);
   gl_FragColor=vec4(col,1.);
 }`;
 if(blank?.uniforms?.dust){blank.fragmentShader=skyShader;blank.needsUpdate=true;}
 if(starsMat?.fragmentShader){
  starsMat.vertexShader=starsMat.vertexShader.replace('78.*mag','49.*mag').replace('1.,45.','1.,13.');
  starsMat.fragmentShader=`varying float value;void main(){vec2 p=gl_PointCoord-.5;float r=length(p);float c=exp(-r*r*104.);float h=exp(-r*16.);gl_FragColor=vec4(mix(vec3(.66,.77,1.),vec3(1.,.90,.75),clamp((value-.54)*1.35,0.,1.)),value*(c+.15*h)*.69);}`;
  starsMat.needsUpdate=true;
 }
 // Keep the employee's actual face and lid geometry. Only replace the projected
 // corneal detail during the close-up, then open the aperture onto the same sky.
 const eyePortal=portal.children.find(o=>o.isMesh)?.material;
 const eyeShot={value:0};
 if(blank?.uniforms?.dust){
  blank.uniforms.eyeShot=eyeShot;
  blank.fragmentShader=blank.fragmentShader.replace('uniform float time,progress;', 'uniform float time,progress,eyeShot;').replace('gl_FragColor=vec4(col,1.);', `
   vec2 pos=(coord-.5)*resolution/min(resolution.x,resolution.y);
   float handoff=smoothstep(.72,.93,eyeShot)*(1.-smoothstep(3.0,3.55,time));
   vec2 k0=pos-vec2(-.21,.19),k1=pos-vec2(-.12,.24),k2=pos-vec2(.19,-.16),k3=pos-vec2(.061,.108);
   float stars=exp(-dot(k0,k0)*183000.)*.81+exp(-dot(k1,k1)*208000.)*.54
              +exp(-dot(k2,k2)*171000.)*.70+exp(-dot(k3,k3)*218000.)*.36;
   col+=vec3(.69,.82,1.)*stars*handoff;
   gl_FragColor=vec4(col,1.);
  `);
 }
 if(eyePortal?.uniforms?.space){
  eyePortal.uniforms.eyeShot=eyeShot;
  eyePortal.fragmentShader=`
   varying vec2 coord;
   uniform sampler2D space;
   uniform vec2 origin,resolution;
   uniform float radius,eyeShot;
   float hash(float x){return fract(sin(x*17.17)*43758.5453);}
   float noise(float x){float i=floor(x);return mix(hash(i),hash(i+1.),smoothstep(0.,1.,fract(x)));}
   float glint(vec2 p,vec2 c,vec2 w){vec2 q=(p-c)/w;return exp(-dot(q,q));}
   float spark(vec2 p,vec2 center,vec2 end,float flight,float stretch,float strength){
    vec2 k=mix(center,end,flight);
    vec2 shape=mix(vec2(.087,.033)*stretch,vec2(.0023,.0023),flight);
    float core=glint(p,k,shape),scatter=glint(p,k,shape*2.35);
    return strength*(.91*core+.13*scatter);
   }
   void main(){
    vec2 p=(gl_FragCoord.xy-origin)/max(radius,1.);
    // The thin lens mask fits under the actual upper and lower lid.
    vec2 q=p-vec2(.016,.008);
    float r=length(q*vec2(1.,1.014));
    float a=atan(q.y,q.x);
    float upper=.592-.106*p.x*p.x+.045*p.x;
    float lower=-.588+.097*p.x*p.x+.050*p.x;
    float cover=mix(smoothstep(lower-.025,lower+.05,p.y)*(1.-smoothstep(upper-.06,upper+.025,p.y)),1.,smoothstep(.655,.76,eyeShot));
    
    float inner=.414+.010*noise(a*17.)+.012*noise(a*6.);
    float edge=mix(inner,inner*1.065,smoothstep(.49,.70,eyeShot));
    float pupilCut=1.-smoothstep(edge-.018,edge+.016,r);
    float fil= .52*noise(a*55.+sin(r*18.+a*7.)*.59)+.30*noise(a*113.+r*7.+sin(r*23.)*.38)
              +.18*noise(a*227.+sin(r*36.+a*4.)*.88);
    float ring=exp(-pow((r-.61-.072*(noise(a*19.)-.5))*15.,2.));
    vec3 iris=mix(vec3(.092,.048,.029),vec3(.39,.247,.131),pow(fil,1.52));
    iris+=ring*vec3(.062,.039,.018)*(1.-fil*.61);
    iris*= (1.-.56*smoothstep(.78,.97,r))*(.46+.47*smoothstep(-.14,.49,-q.y)+.11*smoothstep(-.7,.52,q.x));
    iris*=mix(.45,1.,smoothstep(edge-.016,edge+.065,r));
    vec3 sky=texture2D(space,coord).rgb;
    float emerging=smoothstep(.58,.88,eyeShot);
    vec3 core=sky*emerging; // true black before any stars enter
    float travel=smoothstep(.56,.84,eyeShot);
    vec2 sp=(gl_FragCoord.xy-resolution*.5)/min(resolution.x,resolution.y);
    // Two soft monitor reflections separate into smaller points in the same frame.
    float old=1.-smoothstep(.0,.93,travel);
    vec2 curved=q+vec2(.32*q.x*q.y,.17*q.x*q.x);
    float primary=glint(curved,vec2(-.192,.211),vec2(.090,.033));
    float weak=glint(curved,vec2(.161,-.13),vec2(.044,.014));
    float reflection=(primary*.67+weak*.25)*old;
    float scatterGate=smoothstep(.02,.24,travel)*(1.-smoothstep(.82,1.,travel));
    float flecks=spark(sp,vec2(-.056,.060),vec2(-.21,.19),travel,1.,.92)
                +spark(sp,vec2(-.049,.057),vec2(-.12,.24),travel,.90,.68)
                +spark(sp,vec2(.041,-.037),vec2(.19,-.16),travel,.59,.65)
                +spark(sp,vec2(-.047,.062),vec2(.061,.108),travel,.53,.42);
    vec3 surface=mix(iris,core,pupilCut)+vec3(.77,.89,1.)*reflection;
    float irisMask=(1.-smoothstep(.83,1.00,r))*cover*smoothstep(.325,.505,eyeShot);
    // Expand from the pupil, not its iris rim. At the handoff the portal and
    // normal starfield sample the exact same camera with no color or size jump.
    float skyAlpha=max(pupilCut*cover*emerging,smoothstep(.726,.814,eyeShot));
    float alpha=skyAlpha+irisMask*(1.-skyAlpha);
    vec3 composed=(sky*skyAlpha+surface*irisMask*(1.-skyAlpha))/max(alpha,.00001);
    composed+=vec3(.66,.80,1.)*flecks*scatterGate*max(pupilCut*cover,skyAlpha);
    if(alpha<.001)discard;
    gl_FragColor=vec4(composed,alpha);
   }`;
  eyePortal.needsUpdate=true;
 }
 // Build tapered, irregular upper and lower lash ribbons on the existing head
 // rig, so they follow the employee's face and lids rather than floating in 2D.
 const headRig=rigs.get(3),headsetGroup=headRig?.headset;
 const lashMesh=headsetGroup?.children.find(o=>o.geometry?.getAttribute('drop'));
 if(lashMesh){
  const pos=[],weights=[],color=[],idx=[];
  const random=i=>{const t=Math.sin(i*139.17+41.83)*43758.5453;return t-Math.floor(t);};
  for(const side of [-1,1])for(const upper of [true,false]){
   const count=upper?65:29;
   for(let i=0;i<count;i++){
    const seed=i+117*side+(upper?0:251);
    const u=((i+.16+.68*random(seed))/count)*2-1;
    const arc=Math.max(0,1-u*u),full=Math.sqrt(arc);
    const rootX=.033+(upper?.0128:.0123)*u;
    const rootY=1.40032+(upper?.00383:-.00367)*arc+(upper?.00018:-.00032)+.00037*u+.00020*random(seed+29);
    const rootZ=-.11388+.00423*u*u+.00058*u+(upper?0:.00056);
    const len=(upper?.00131+.00257*full:.00061+.00113*full)*(.53+.58*random(seed+13));
    const sweep=(.19+.65*u+.33*(random(seed+19)-.5))*(upper?1:.78);
    const rootWidth=(upper?.000072:.000057)*(.53+.68*random(seed+53));
    const light=.019+.026*random(seed+4),start=pos.length/3,segments=6;
    for(let j=0;j<=segments;j++){
     const t=j/segments, width=rootWidth*(1.-.94*Math.pow(t,.92));
     const px=rootX+len*sweep*(.26*t+1.00*t*t);
     const py=rootY+(upper?1:-1)*len*(.16*t+.81*t*t);
     const pz=rootZ-len*(1.12*t-.40*t*t);
     for(const edge of [-1,1]){
      pos.push(side*(px+edge*width),py+edge*width*.17,pz+edge*width*.29);
      weights.push((upper?-.0058:.00085)*arc);
      color.push(light*1.08,light*.80,light*.67);
     }
     if(j){let b=start+j*2;idx.push(b-2,b-1,b,b-1,b+1,b);}
    }
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('drop',new T.Float32BufferAttribute(weights,1));
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3));geo.setIndex(idx);
  lashMesh.geometry=geo;
  lashMesh.material.color.setHex(0xffffff);lashMesh.material.vertexColors=true;
  lashMesh.material.opacity=.86;lashMesh.material.needsUpdate=true;
  lashMesh.name='delta-natural-eyelashes';
 }
 // Sculpt lighting at the lid margin and eye socket without replacing skin texture.
 S.traverse(obj=>{
  const mat=obj.material;
  if(mat?.userData?.rigKey!=='true')return;
  const previous=mat.onBeforeCompile;
  mat.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
    float lidX=(abs(portrait.x)-.033)*1000.;
    float lidY=(portrait.y-1.40026)*1000.;
    float hood=max(0.,1.-pow(lidX/13.7,2.));
    float rimTop=3.38*hood+.029*lidX;
    float rimLow=-3.13*hood+.023*lidX;
    float taper=1.-smoothstep(9.2,14.4,abs(lidX));
    float facing=1.-smoothstep(-.105,-.082,portrait.z);
    float socket=exp(-pow((lidY-7.5+.019*lidX*lidX)/3.3,2.))*exp(-pow(lidX/21.,2.));
    float lowerFold=exp(-pow((lidY+6.6-.015*lidX*lidX)/1.7,2.))*exp(-pow(lidX/18.,2.));
    float upperShade=exp(-pow((lidY-rimTop-.32)/.57,2.))*taper;
    float wetLid=exp(-pow((lidY-rimLow+.13)/.37,2.))*taper;
    diffuseColor.rgb*=1.-facing*(.15*socket+.08*lowerFold+.14*upperShade)*(1.-shut*.72);
    diffuseColor.rgb+=vec3(.038,.023,.019)*wetLid*facing*(1.-shut);
    diffuseColor.rgb+=vec3(.024,.014,.010)*exp(-pow((lidY-rimTop-1.11)/.66,2.))*taper*facing;
    #include <roughnessmap_fragment>
    roughnessFactor=mix(roughnessFactor,.41,wetLid*facing*.52);
   `);
  };
  mat.needsUpdate=true;
 });

 // Keep route markers on the wall; telemetry is on the operator screens.
 const mint='#88fce1',warn='#ffd08a';
 const markGeom=new T.CircleGeometry(.033,12);
 const trailGeom=new T.CircleGeometry(.018,10);
 const markerMats=[mint,warn].map(color=>new T.MeshBasicMaterial({color,toneMapped:false,depthWrite:false}));
 const fades=[.40,.24,.13].map(opacity=>new T.MeshBasicMaterial({color:mint,transparent:true,opacity,depthWrite:false,toneMapped:false}));
 const units=[{route:8},{route:12},{route:5}];
 const markers=units.filter(u=>routes[u.route]).map((u,i)=>{
  const head=mesh(S,markGeom,markerMats[i===1?1:0],0,0,.235);head.renderOrder=2;
  const trail=fades.map(m=>{const dot=mesh(S,trailGeom,m,0,0,.233);dot.renderOrder=1;return dot;});
  return {head,trail,route:routes[u.route],offset:i*.24};
 });
 let prevBeat=-1;
 function demoTelemetry(now){
  const beat=Math.floor(now/80);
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
 const smooth=x=>{x=clamp01(x);return x*x*x*(x*(x*6-15)+10)};
 const segment=(x,a,b)=>clamp01((x-a)/(b-a));
 const phase=x=>x<approachEnd?'map':x<overviewEnd?'overview':x<faceEnd?'face':x<eyeEnd?'pupil':'space';
 // Share tangents at each shot, so map, turn and approach are one continuous move.
 function track(aspect){
  const map=aspect<.8?[0,2.68,5.05,0,.005]:[0,2.69,3.98,0,.005];
  const knots=[0,.14,approachEnd,.33,overviewEnd,.496,.538,.581,.623,faceEnd];
  const points=[enter,[0,2.46,7.05,-.015,.008],map,[-.54,2.59,4.24,-.78,-.07],overview,
   ...[.28,.45,.62,.80].map(u=>orbitToFace.at(u)),face];
  for(let i=1;i<points.length;i++){
   points[i]=points[i].slice();
   const a=points[i-1][3],v=points[i][3]-a;
   points[i][3]=a+Math.atan2(Math.sin(v),Math.cos(v));
  }
  const slopes=points.map((pose,i)=>pose.map((v,j)=>{
   if(i===0||i===points.length-1)return 0;
   const a=(v-points[i-1][j])/(knots[i]-knots[i-1]),b=(points[i+1][j]-v)/(knots[i+1]-knots[i]);
   return a*b>0?2*a*b/(a+b):0;
  }));
  return x=>{
   let i=0;while(i<knots.length-2&&x>knots[i+1])i++;
   const h=knots[i+1]-knots[i],t=segment(x,knots[i],knots[i+1]),t2=t*t,t3=t2*t;
   return points[i].map((v,j)=>(2*t3-3*t2+1)*v+(t3-2*t2+t)*h*slopes[i][j]+(-2*t3+3*t2)*points[i+1][j]+(t3-t2)*h*slopes[i+1][j]);
  };
 }
 let evaluatePose=track(C.aspect),poseAspect=C.aspect,velocity=0,lastPainted=-1,lastPosted=0;
 function poseAt(x){if(poseAspect!==C.aspect){poseAspect=C.aspect;evaluatePose=track(poseAspect)}return evaluatePose(x)}
 // Bake seamless spherical terrain once, during the pupil transition.
 let worldBody=null,planetSignal=false;
 function makeWorld(){
  const W=512,H=256,pixels=new Uint8Array(W*H*4);
  const hash=(x,y,z)=>{
   let h=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791);
   h=Math.imul(h^(h>>>16),0x7feb352d);return ((h^(h>>>15))>>>0)/4294967295;
  };
  const noise=(x,y,z)=>{
   const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z);
   let u=x-a,v=y-b,w=z-c;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
   const p=(j,k)=>hash(a,b+j,c+k)*(1-u)+hash(a+1,b+j,c+k)*u;
   return ((1-v)*p(0,0)+v*p(1,0))*(1-w)+((1-v)*p(0,1)+v*p(1,1))*w;
  };
  const fb=(x,y,z,a,b,c)=>{
   let n=0,v=.56;
   for(let i=0;i<5;i++){n+=v*noise(x+a,y+b,z+c);x*=2.02;y*=2.02;z*=2.02;v*=.5;}
   return n;
  };
  const lon=Array.from({length:W},(_,i)=>[Math.cos((i+.5)*Math.PI*2/W),Math.sin((i+.5)*Math.PI*2/W)]);
  for(let j=0,k=0;j<H;j++){
   const lat=Math.PI*((j+.5)/H-.5),y=Math.sin(lat),r=Math.cos(lat);
   for(let i=0;i<W;i++){
    const [cx,cz]=lon[i],x=cx*r,z=cz*r;
    const warp=noise(x*6+31,y*6+22,z*6+17)-.5;
    const height=fb(x*3.1+warp*.56,y*3.1+warp*.38,z*3.1,9,21,34);
    const climate=fb(x*8,y*8,z*8,22,47,5);
    const bands=fb(x*7+warp*1.1,y*10,z*7,8,2,63)*.8+Math.sin(y*26+warp*3)*.07;
    pixels[k++]=Math.round(255*clamp01(height));
    pixels[k++]=Math.round(255*clamp01(climate));
    pixels[k++]=Math.round(255*clamp01(bands*3.8-.93));
    pixels[k++]=255;
   }
  }
  const map=new T.DataTexture(pixels,W,H);
  map.needsUpdate=true;map.wrapS=T.RepeatWrapping;map.magFilter=map.minFilter=T.LinearFilter;
  const opacity={value:0},sun={value:new T.Vector3(-.69,.43,.57).normalize()},drift={value:0};
  const vertex=`
   varying vec2 uv0;varying vec3 n0,v0;varying float lat0;
   void main(){uv0=uv;lat0=normalize(position).y;vec4 p=modelViewMatrix*vec4(position,1.);n0=normalMatrix*normal;v0=-p.xyz;gl_Position=projectionMatrix*p;}
  `;
  const rock=new T.ShaderMaterial({uniforms:{map0:{value:map},opacity,sun,drift},vertexShader:vertex,fragmentShader:`
   varying vec2 uv0;varying vec3 n0,v0;varying float lat0;
   uniform sampler2D map0;uniform vec3 sun;uniform float opacity,drift;
   void main(){
    vec3 n=normalize(n0),v=normalize(v0);vec3 d=texture2D(map0,uv0).rgb;
    float land=smoothstep(.455,.505,d.r),hill=smoothstep(.52,.73,d.r);
    vec3 sea=mix(vec3(.026,.096,.17),vec3(.07,.22,.26),smoothstep(.35,.47,d.r));
    vec3 ground=mix(vec3(.28,.29,.21),vec3(.57,.47,.33),smoothstep(.32,.68,d.g));
    ground=mix(ground,vec3(.61,.60,.54),hill*.46);
    float ice=smoothstep(.79,.99,abs(lat0)+(d.g-.5)*.11+.10*hill);
    vec3 base=mix(mix(sea,ground,land),vec3(.69,.75,.77),ice*.92);
    vec2 cloudUV=uv0+vec2(drift,0.);
    float clouds=smoothstep(.54,.91,texture2D(map0,cloudUV).b)*.66;
    float shade=smoothstep(.55,.93,texture2D(map0,cloudUV+vec2(.006,-.003)).b);
    base=mix(base*(1.-shade*.23),vec3(.74,.82,.87),clouds);
    float day=dot(n,sun),lit=smoothstep(-.05,.14,day)*(.20+.80*pow(max(day,0.),.72));
    float spec=pow(max(0.,dot(n,normalize(sun+v))),48.)*(1.-land)*(1.-clouds);
    float rim=pow(1.-max(0.,dot(n,v)),4.)*smoothstep(-.12,.36,day);
    vec3 col=base*(.035+lit)+spec*vec3(.45,.61,.72)*.43+rim*vec3(.11,.29,.43)*.45;
    gl_FragColor=vec4(col,opacity);
   }`,transparent:true,depthWrite:false,toneMapped:false});
  const air=new T.ShaderMaterial({uniforms:{opacity,sun},vertexShader:vertex,fragmentShader:`
   varying vec3 n0,v0;
   uniform vec3 sun;uniform float opacity;
   void main(){
    vec3 n=normalize(n0),v=normalize(v0);float grazing=abs(dot(n,v)),day=dot(n,sun);
    float rim=smoothstep(.02,.18,grazing)*(1.-smoothstep(.22,.40,grazing));
    float strength=rim*mix(.14,.80,smoothstep(-.28,.53,day));
    vec3 color=mix(vec3(.23,.44,.77),vec3(.39,.67,.91),smoothstep(-.2,.7,day));
    gl_FragColor=vec4(color,strength*opacity*.47);
   }`,side:T.BackSide,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending});
  const detail=C.aspect<.8?36:56;
  const geo=new T.SphereGeometry(1,detail,Math.ceil(detail*.58));
  const body=new T.Mesh(geo,rock),halo=new T.Mesh(geo,air),group=new T.Group();
  body.name='delta-world-sphere';halo.name='delta-world-atmosphere';
  body.renderOrder=10;halo.renderOrder=11;halo.scale.setScalar(1.031);
  group.add(body,halo);lens.add(group);if(lens.parent!==sky)sky.add(lens);
  group.visible=false;
  return {group,body,opacity,drift};
 }
 function planetAt(x){
  if(x>.72&&!worldBody)worldBody=makeWorld();
  if(!worldBody)return;
  if(!planetSignal){planetSignal=true;parent.postMessage({type:'delta-center-planet-ready'},location.origin);}
  const emerge=smooth((x-.875)/.092);
  const travel=smooth((x-.88)/.12);
  const portrait=C.aspect<.8;
  worldBody.group.visible=emerge>.002;
  worldBody.opacity.value=emerge;
  worldBody.drift.value=.008*travel;
  worldBody.group.position.set((portrait?.38:.75)*(1-travel*.70),-.15+.11*travel,-13.1+(portrait?8.35:9.55)*travel);
  worldBody.body.rotation.set(.16,.62+.41*travel,-.20);
 }
 let manualX=0,manualY=0,viewX=0,viewY=0;
 addEventListener('message',e=>{
  if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='delta-center-progress')return;
  manualX=Number.isFinite(e.data.lookX)?Math.max(-1.05,Math.min(1.05,e.data.lookX)):0;
  manualY=Number.isFinite(e.data.lookY)?Math.max(-.34,Math.min(.34,e.data.lookY)):0;
 });
 function render(now=0){
  requestAnimationFrame(scrollFrame);
  if(!scrollActive&&scrollReady){scrollWasActive=false;return}
  const elapsed=Math.max(0,now-scrollLast);
  const dt=Math.min(50,elapsed);scrollLast=now;
  if(!scrollWasActive){renderedScroll=scrollProgress;velocity=0;}
  else {
   const time=Math.min(170,elapsed)*.001,omega=17;
   const error=renderedScroll-scrollProgress, slope=velocity+omega*error,e=Math.exp(-omega*time);
   renderedScroll=clamp01(scrollProgress+(error+slope*time)*e);
   velocity=(velocity-omega*slope*time)*e;
   if(Math.abs(scrollProgress-renderedScroll)<.0002&&Math.abs(velocity)<.005){renderedScroll=scrollProgress;velocity=0;}
  }
  scrollWasActive=scrollActive;
  const x=renderedScroll;
  const manualFade=smooth((x-.015)/.078)*smooth((faceEnd-x)/.070);
  const feel=1-Math.exp(-Math.min(160,elapsed)/105);
  viewX+=(manualX*manualFade-viewX)*feel;
  viewY+=(manualY*manualFade-viewY)*feel;
  document.documentElement.dataset.deltaPhase=phase(x);
  if(Math.abs(x-lastPainted)>.00025&&(now-lastPosted>32||x===scrollProgress)){
   lastPainted=x;lastPosted=now;parent.postMessage({type:'delta-center-painted',progress:x},location.origin);
  }
  tune(dt);
  if(x<eyeEnd){refresh(now);animatePeople(now);dots.forEach(f=>f(now));}
  if(x<faceEnd)demoTelemetry(now);
  planetAt(x);
  if(x<=faceEnd){
   dive=0;C.zoom=1;C.near=.025;C.updateProjectionMatrix();
   const pose=poseAt(x);
   v=pose;
   C.position.set(...pose);C.rotation.set(pose[4]+viewY*manualFade,pose[3]+viewX*manualFade,0,'YXZ');
   shoot();
  } else {
   const d=segment(x,faceEnd,eyeEnd);
   dive=x>=eyeEnd?1:smooth(d-.078*Math.sin(Math.PI*d)**2);
   // Tie the cosmic camera to scroll too, so tracking backwards retraces the reveal.
   spaceTime=1.5*d+2.2*segment(x,eyeEnd,1);
   eyeShot.value=dive;
   macro(now,0);
  }
  if(!scrollReady){scrollReady=true;parent.postMessage({type:'delta-center-ready'},location.origin)}
 }
 scrollFrame=render;
 parent.postMessage({type:'delta-center-motion-ready'},location.origin);
})();



