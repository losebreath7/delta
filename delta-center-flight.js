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
 // The imported portrait keeps both lid margins, but no lash geometry.
 const headRig=rigs.get(3),headsetGroup=headRig?.headset;
 const lashMesh=headsetGroup?.children.find(o=>o.geometry?.getAttribute('drop'));
 if(lashMesh)headsetGroup.remove(lashMesh);

 // Shape the actual eyelid surfaces, and retain the original scan, skin texture
 // and blink deformation. The small depth change is continuous across the socket.
 const sq=x=>x*x;
 function lidProfile(x,y){
  const u=(Math.abs(x)-.033)*1000,v=(y-1.40026)*1000;
  const arc=Math.max(0,1-sq(u/14.1));
  const top=3.56*arc+.030*u,bottom=-3.48*arc+.020*u;
  const shoulder=Math.exp(-sq(u/12.2));
  const gaussian=(y,c,w)=>Math.exp(-sq((y-c)/w));
  return .001*shoulder*(-.69*gaussian(v-top,1.58,1.10)+.17*gaussian(v-top,3.55,.93)
                        -.49*gaussian(v-bottom,-.96,1.04)+.13*gaussian(v-bottom,-3.45,1.16));
 }
 S.traverse(obj=>{
  const mat=obj.material;
  if(mat?.userData?.rigKey!=='true')return;
  const {position,normal}=obj.geometry.attributes;
  const n=new T.Vector3(),e=.00011;
  for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
   const fadeZ=1-T.MathUtils.smoothstep(z,-.108,-.082);
   if(fadeZ<.001||Math.abs(Math.abs(x)-.033)>.021||Math.abs(y-1.40026)>.013)continue;
   const shift=lidProfile(x,y)*fadeZ;
   const dx=(lidProfile(x+e,y)-lidProfile(x-e,y))*fadeZ/(2*e);
   const dy=(lidProfile(x,y+e)-lidProfile(x,y-e))*fadeZ/(2*e);
   position.setZ(i,z+shift);
   n.set(normal.getX(i)-normal.getZ(i)*dx,normal.getY(i)-normal.getZ(i)*dy,normal.getZ(i)).normalize();
   normal.setXYZ(i,n.x,n.y,n.z);
  }
  position.needsUpdate=true;normal.needsUpdate=true;
  const previous=mat.onBeforeCompile;
  mat.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
    float lx=(abs(portrait.x)-.033)*1000.;
    float ly=(portrait.y-1.40026)*1000.;
    float arc=max(0.,1.-pow(lx/14.1,2.));
    float high=3.56*arc+.030*lx;
    float low=-3.48*arc+.020*lx;
    float weight=(1.-smoothstep(8.7,14.4,abs(lx)))*(1.-smoothstep(-.105,-.083,portrait.z));
    float openLid=1.-shut*.90;
    float up=ly-high, down=ly-low;
    float crease=exp(-pow((up-3.54+.12*sin(lx*.54))/.80,2.))*weight;
    float upperSkin=exp(-pow((up-1.72)/1.20,2.))*weight;
    float upperContact=exp(-pow((up+.22)/.63,2.))*weight;
    float lowerRoll=exp(-pow((down+.94)/.94,2.))*weight;
    float fold=exp(-pow((down+3.46-.11*sin(lx*.38))/1.12,2.))*weight;
    float inner=exp(-pow((lx+11.7)/2.3,2.)-pow((ly+.29)/1.55,2.))*(1.-smoothstep(-.102,-.087,portrait.z));
    float micro=texture2D(detailNoise,vec2(lx,ly)*.039+portrait.z*2.).g;
    float wet=exp(-pow((down+.055+.044*sin(lx*1.23))/.245,2.))*weight*openLid;
    float catchLight=wet*(.27+.54*exp(-pow((lx+4.1)/4.3,2.)))*(.77+.23*micro);
    diffuseColor.rgb*=1.-(.10*crease+.10*upperContact+.091*fold)*openLid;
    diffuseColor.rgb+=vec3(.033,.022,.017)*upperSkin*openLid;
    diffuseColor.rgb+=vec3(.025,.013,.010)*lowerRoll*openLid;
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.09,.77,.76),inner*.48*openLid);
    diffuseColor.rgb+=vec3(.090,.076,.064)*catchLight;
    #include <roughnessmap_fragment>
    roughnessFactor=mix(roughnessFactor,.31,wet*.57);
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
 // Blue Marble true-color surface, with a higher-resolution tile over the Caspian.
 // All textures are local; no map API, requests during the descent, or key required.
 let worldBody=null,planetSignal=false;
 if(blank){blank.transparent=false;blank.depthWrite=false;blank.needsUpdate=true;}
 if(starsMat?.vertexShader){
  starsMat.vertexShader=starsMat.vertexShader.replace('gl_Position=projectionMatrix*p;', 'gl_Position=projectionMatrix*p; if(p.z<0.)gl_Position.z=.999997*gl_Position.w;');
  starsMat.needsUpdate=true;
 }
 const earthHome=new URL('assets/delta-earth/',location.href);
 const globeFrame=(lat,lon,roll)=>{
  const a=lat*Math.PI/180,b=lon*Math.PI/180;
  const n=new T.Vector3(Math.cos(a)*Math.cos(b),Math.sin(a),-Math.cos(a)*Math.sin(b));
  const e=new T.Vector3(-Math.sin(b),0,-Math.cos(b));
  const up=new T.Vector3().crossVectors(n,e);
  const orient=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(e,up,n)).invert();
  return orient.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),roll));
 };
 const caspian=globeFrame(46.12,51.25,0),wideGlobe=globeFrame(23,26,-.13);
 function makeWorld(){
  const blank=new T.DataTexture(new Uint8Array([9,30,51,255]),1,1);
  blank.needsUpdate=true;
  const maps={surface:{value:blank},tile:{value:blank},clouds:{value:blank}};
  const loaded={surface:false,tile:false,clouds:false};
  const u={...maps,detail:{value:0},cloudDepth:{value:0},groundHaze:{value:0},light:{value:new T.Vector3(-.44,.40,.77).normalize()}};
  const loader=new T.TextureLoader();
  for(const name of Object.keys(loaded)){
   const file=name==='tile'?'caspian':name;
   loader.load(new URL(file+'.webp',earthHome).href, tex=>{
    const limit=R.capabilities.maxTextureSize;
    if(tex.image.width>limit){
     const cv=document.createElement('canvas');cv.width=limit;cv.height=Math.round(tex.image.height*limit/tex.image.width);
     cv.getContext('2d').drawImage(tex.image,0,0,cv.width,cv.height);tex.image=cv;
    }
    tex.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
    tex.wrapS=name==='tile'?T.ClampToEdgeWrapping:T.RepeatWrapping;
    tex.needsUpdate=true;maps[name].value=tex;loaded[name]=true;
   },undefined,()=>{document.documentElement.dataset['deltaEarth'+name]='unavailable';});
  }
  const vertex=`
   varying vec2 uv0;varying vec3 n0,v0;
   void main(){uv0=uv;vec4 p=modelViewMatrix*vec4(position,1.);n0=normalMatrix*normal;v0=-p.xyz;gl_Position=projectionMatrix*p;}
  `;
  const rock=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:`
   varying vec2 uv0;varying vec3 n0,v0;
   uniform sampler2D surface,tile,clouds;
   uniform vec3 light;
   uniform float detail,cloudDepth,groundHaze;
   void main(){
    vec3 n=normalize(n0),v=normalize(v0);
    vec3 globe=texture2D(surface,uv0).rgb;
    // Tile bounds from the original equirectangular image: 37–65 E and 34–54 N.
    vec2 area=(uv0-vec2(217./360.,124./180.))/vec2(28./360.,20./180.);
    float edge=min(min(area.x,1.-area.x),min(area.y,1.-area.y));
    if(edge>0. && detail>0.)globe=mix(globe,texture2D(tile,area).rgb,detail*smoothstep(.005,.145,edge));
    float day=dot(n,light), lit=smoothstep(-.13,.37,day);
    float diffuse=.57+.44*pow(max(day,0.),.65);
    vec3 alb=pow(max(globe,vec3(.001)),vec3(1.09));
    float ocean=(1.-smoothstep(.06,.20,globe.r))*smoothstep(.009,.17,globe.b-globe.r);
    float water=pow(max(0.,dot(n,normalize(light+v))),56.)*ocean*.14;
    if(cloudDepth>.001){
     float cover=smoothstep(.20,.79,texture2D(clouds,uv0+vec2(.008,-.009)).r);
     float shade=smoothstep(.23,.71,texture2D(clouds,uv0+vec2(.011,-.011)).r);
     alb=mix(alb*(1.-shade*.16*cloudDepth),vec3(.87,.91,.94),cover*cloudDepth*.75);
     water*=1.-cover*.83;
    }
    vec3 col=alb*(.093+lit*diffuse)+water*vec3(.82,.91,1.);
    float rim=pow(1.-clamp(dot(n,v),0.,1.),3.8);
    col+=vec3(.07,.20,.43)*rim*(.17+.54*lit);
    col=mix(col,vec3(.28,.43,.57),groundHaze*.12);
    gl_FragColor=vec4(col,1.);
   }`,toneMapped:false});
  const air=new T.ShaderMaterial({uniforms:{light:u.light,strength:{value:1}},vertexShader:vertex,fragmentShader:`
   varying vec3 n0,v0;
   uniform vec3 light;uniform float strength;
   void main(){
    vec3 n=normalize(n0),v=normalize(v0);
    float g=abs(dot(n,v)), daylight=smoothstep(-.33,.58,dot(n,light));
    float rim=smoothstep(.013,.18,g)*(1.-smoothstep(.195,.31,g));
    gl_FragColor=vec4(vec3(.20,.45,.90),strength*rim*(.14+.45*daylight));
   }`,side:T.BackSide,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending});
  const geo=new T.SphereGeometry(1,96,64);
  const body=new T.Mesh(geo,rock),halo=new T.Mesh(geo,air),group=new T.Group();
  body.name='delta-world-sphere';halo.name='delta-world-atmosphere';
  halo.renderOrder=11;halo.scale.setScalar(1.019);
  group.add(body,halo);lens.add(group);if(lens.parent!==sky)sky.add(lens);
  group.visible=false;
  return {group,body,halo,u,loaded};
 }
 // Smooth monotonic interpolation in log-altitude keeps the descent continuous
 // and gives the full globe a readable beat before the last push to the coast.
 const bridgeJoin=.949,orbitStart=.850,descentSlope=13.6;
 const approachKeys=[[0,95],[.15,26],[.36,4.0],[.46,2.4],[.61,.64],[.73,.19],[.83,.061],[.918,.015],[1,.0042]];
 function orbitalAltitude(t){
  let i=0;while(i<approachKeys.length-2&&t>approachKeys[i+1][0])i++;
  const [a,y]=approachKeys[i],[b,z]=approachKeys[i+1];
  const slope=k=>{
   if(k<=0)return 0;
   if(k>=approachKeys.length-1)return -descentSlope;
   const [a,y]=approachKeys[k-1],[b,z]=approachKeys[k],[c,w]=approachKeys[k+1];
   const p=Math.log(z/y)/(b-a),q=Math.log(w/z)/(c-b);
   return p*q>0?2*p*q/(p+q):0;
  };
  const f=segment(t,a,b),f2=f*f,f3=f*f*f;
  return Math.exp((2*f3-3*f2+1)*Math.log(y)+(f3-2*f2+f)*(b-a)*slope(i)+(-2*f3+3*f2)*Math.log(z)+(f3-f2)*(b-a)*slope(i+1));
 }
 function planetAt(x){
  if(x>.38&&!worldBody)worldBody=makeWorld();
  if(!worldBody)return;
  const {group,body,halo,u,loaded}=worldBody;
  if(!loaded.surface){group.visible=false;return;}
  if(!planetSignal){planetSignal=true;parent.postMessage({type:'delta-center-planet-ready'},location.origin);}
  const t=segment(x,orbitStart,bridgeJoin),portrait=C.aspect<.8;
  // Match framing across aspect ratios before handing over to the water shot.
  const finalCrop=1-smooth(segment(t,.79,1))*(1-Math.min(1,1.85/Math.max(1,C.aspect)));
  const alt=orbitalAltitude(t)*(portrait?1+.66*Math.sin(Math.PI*t)**2:1)*finalCrop;
  const turn=smooth(segment(t,.15,.68));
  const drift=(1-smooth(segment(t,.10,.65)))*.066;
  group.visible=x>=.850;
  group.position.set(drift*(1+alt),-.038*(1+alt)*(1-turn),-1-alt);
  body.quaternion.copy(wideGlobe).slerp(caspian,turn);
  halo.quaternion.copy(body.quaternion);
  u.detail.value=loaded.tile?smooth(segment(t,.56,.77)):0;
  u.cloudDepth.value=loaded.clouds?.67*(1-smooth(segment(t,.61,.90))):0;
  u.groundHaze.value=smooth(segment(t,.73,1));
  u.light.value.set(-.44+.38*turn,.40-.19*turn,.77+.15*turn).normalize();
  halo.material.uniforms.strength.value=1-smooth(segment(t,.58,.87));
  halo.visible=t<.88;
  document.documentElement.dataset.deltaEarthPhase=t<.49?'approach':t<.84?'orbit':'caspian';
 }
 // Metric tiles along one road. The camera traverses the same space backwards.
 const driveStep=112,driveFirst=83,driveCount=15,driveLength=driveFirst+(driveCount-1)*driveStep+44;
 const routeSplit=()=>innerWidth<=767?.365:.413;
 const finalRun=102;
 const propMap={value:null},routeDistance={value:0},routeOn={value:0};
 const truckPath={value:new T.Vector3(-3.65,-6,0)};
 const photoWorld={value:null},photoReady={value:0},waterDetail={value:null},waterReady={value:0},leasePhoto={value:null},leaseReady={value:0};
 let landscapeLoad=false;
 function prepareLandscape(){
  if(landscapeLoad)return;
  landscapeLoad=true;
  const source=new URL('assets/delta-route/shore-landing-v23.webp',location.href);
  new T.TextureLoader().load(source.href,tex=>{
   tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
   photoWorld.value=tex;photoReady.value=1;
  });
  new T.TextureLoader().load(new URL('assets/delta-route/caspian-quay-v22.webp',location.href).href,tex=>{
   tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy());
   leasePhoto.value=tex;leaseReady.value=1;
  });
  new T.TextureLoader().load(new URL('assets/delta-route/caspian-water-v22.webp',location.href).href,tex=>{
   tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping;
   tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy());
   waterDetail.value=tex;waterReady.value=1;
  });
 }
 let sceneCanvas,sceneContext,propsTexture,lastPaintM=-100,lastDimensions='';
 const tiles=new Map();
 const routePhotos=[null,'car-finance.webp','taxi.webp','equipment-rental.webp','quarry.webp','freight.webp','agriculture-left.jpg','municipal.webp','rail.webp','special-cargo.webp','private.webp','atlas','atlas','atlas','atlas'];
 const imageCache=new Map(),routeAssets=new URL('assets/',location.href);
 function preparePhoto(i){
  const key=routePhotos[i];
  if(!key||imageCache.has(key))return;
  const img=new Image();
  const entry={img,ready:false};imageCache.set(key,entry);
  img.onload=()=>{
   entry.ready=true;
   routePhotos.forEach((v,j)=>{if(v===key)tiles.delete(j);});
   lastDimensions='';
  };
  img.src=new URL(key==='atlas'?'delta-route/industry-atlas.webp':key,routeAssets).href;
 }
 function sceneryPhoto(i,density,g){
  const key=routePhotos[i],r=imageCache.get(key);
  if(!r?.ready)return false;
  const image=r.img,atlas=key==='atlas';
  const sw=atlas?image.naturalWidth*.5:image.naturalWidth,sh=atlas?image.naturalHeight*.5:image.naturalHeight;
  const x0=atlas?((i-11)%2)*sw:0,y0=atlas?Math.floor((i-11)/2)*sh:0;
  const plate=document.createElement('canvas'),pw=144*density,ph=driveStep*density;
  plate.width=pw;plate.height=ph;
  const ctx=plate.getContext('2d');
  ctx.scale(density,density);ctx.filter='brightness(.88) saturate(.76)';
  if(i===6){
   ctx.drawImage(image,0,0,sw,sh,5,4,58,104);
   ctx.drawImage(image,sw*.34,sh*.20,sw*.61,sh*.69,81,4,62,104);
  }else{
   // Open apron from the same photograph is the common ground around its
   // subject; the vehicle cluster is scaled independently, not stretched.
   ctx.drawImage(image,x0+sw*.57,y0+sh*.018,sw*.415,sh*.964,6,9,60,94);
   ctx.drawImage(image,x0+sw*.57,y0+sh*.018,sw*.415,sh*.964,79,9,65,94);
   const length=[0,36,32,63,78,59,86,59,73,62,47,45,43,38,53][i]||65;
   const sc=document.createElement('canvas'),aspect=(sw*.58)/(sh*.964);
   sc.height=Math.max(2,Math.round(length*density));sc.width=Math.max(2,Math.round(sc.height*aspect));
   const sg=sc.getContext('2d'),sh0=sc.height,sw0=sc.width;
   sg.drawImage(image,x0+sw*.010,y0+sh*.018,sw*.58,sh*.964,0,0,sw0,sh0);
   sg.globalCompositeOperation='destination-in';
   const vfade=sg.createLinearGradient(0,0,0,sh0);
   vfade.addColorStop(0,'transparent');vfade.addColorStop(.15,'white');vfade.addColorStop(.83,'white');vfade.addColorStop(1,'transparent');
   sg.fillStyle=vfade;sg.fillRect(0,0,sw0,sh0);
   const hfade=sg.createLinearGradient(0,0,sw0,0);
   hfade.addColorStop(0,'transparent');hfade.addColorStop(.12,'white');hfade.addColorStop(.69,'white');hfade.addColorStop(1,'transparent');
   sg.fillStyle=hfade;sg.fillRect(0,0,sw0,sh0);
   const w0=length*aspect;
   ctx.drawImage(sc,Math.max(3,56-w0),(112-length)/2,w0,length);
  }
  ctx.filter='none';ctx.globalCompositeOperation='destination-in';
  const feather=ctx.createLinearGradient(0,0,0,112);
  feather.addColorStop(0,'transparent');feather.addColorStop(.12,'transparent');
  feather.addColorStop(.29,'white');feather.addColorStop(.74,'white');
  feather.addColorStop(.94,'transparent');feather.addColorStop(1,'transparent');
  ctx.fillStyle=feather;ctx.fillRect(0,0,144,112);
  const edges=ctx.createLinearGradient(0,0,144,0);
  edges.addColorStop(0,'transparent');edges.addColorStop(.09,'white');
  edges.addColorStop(.40,'white');edges.addColorStop(.46,'transparent');
  edges.addColorStop(.54,'transparent');edges.addColorStop(.61,'white');
  edges.addColorStop(.93,'white');edges.addColorStop(1,'transparent');
  ctx.fillStyle=edges;ctx.fillRect(0,0,144,112);
  ctx.globalCompositeOperation='source-over';
  g.drawImage(plate,-72,0,144,112);
  return true;
 }
 function pixelTile(index){
  if(tiles.has(index))return tiles.get(index);
  const c=document.createElement('canvas'),density=7,extent=144,height=driveStep;
  c.width=extent*density;c.height=height*density;
  const g=c.getContext('2d');g.scale(density,density);g.translate(extent/2,0);
  if(sceneryPhoto(index,density,g)){tiles.set(index,c);return c;}
  let seed=36512+index*979;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rect=(x,y,w,h,fill)=>{g.fillStyle=fill;g.fillRect(x,y,w,h);};
  function shape(pts,fill){
   g.beginPath();g.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)g.lineTo(...pts[i]);g.closePath();g.fillStyle=fill;g.fill();
  }
  function line(a,b,col,w=.14){
   g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineWidth=w;g.strokeStyle=col;g.stroke();
  }
  function ball(x,y,r,color){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill();}
  const trees=['#24382d','#3a4b36','#4a5740','#374535','#525d48'];
  function tree(x,y,r=1.8){
   ball(x+1.1,y+1.2,r*1.1,'#111a1795');
   ball(x,y,r,trees[Math.floor(rand()*trees.length)]);
   for(let i=0;i<8;i++){const a=rand()*6.28,d=rand()*r*.79;ball(x+Math.cos(a)*d,y+Math.sin(a)*d,r*(.14+rand()*.28),trees[Math.floor(rand()*trees.length)]);}
  }
  function building(x,y,w,h,roof='#858887'){
   rect(x+1.1,y+1.55,w+.5,h,'#10182080');rect(x,y,w,h,roof);
   rect(x+.33,y+.35,w-.66,.24,'#c9cbba66');rect(x+w-.28,y+.25,.22,h-.5,'#20272d77');
   for(let i=1;i<5;i++)line([x+w*i/5,y+.5],[x+w*i/5,y+h-.5],'#454f554f',.10);
   rect(x+w*.40,y+h*.52,w*.16,h*.15,'#566064');rect(x+w*.42,y+h*.52,w*.11,.25,'#a8b0ad');
  }
  function car(x,y,paint='#afbabf',angle=0,f=1){
   g.save();g.translate(x,y);g.rotate(angle);g.scale(f,f);
   shape([[-.83,-2.14],[.83,-2.14],[1.0,-1.62],[.98,1.56],[.72,2.13],[-.72,2.13],[-.98,1.56],[-1,-1.62]],paint);
   rect(-.70,-1.22,1.40,.64,'#243744');rect(-.65,.73,1.30,.53,'#34414a');
   rect(-.61,-.54,1.22,1.10,paint);rect(-.94,-1.71,.075,2.55,'#ffffff3c');
   rect(-.78,-1.92,.17,.13,'#ecf3d9');rect(.60,-1.92,.17,.13,'#ecf3d9');
   rect(-.74,1.89,.20,.10,'#8e3833');rect(.53,1.89,.20,.10,'#8e3833');g.restore();
  }
  function container(x,y,w,h,color){
   rect(x+.28,y+.4,w,h,'#131f2788');rect(x,y,w,h,color);
   for(let j=.26;j<h-.18;j+=.26)line([x+.09,y+j],[x+w-.09,y+j],'#161e2366',.06);
   line([x+.11,y+.08],[x+w-.11,y+.08],'#d7caa668',.12);
  }
  function vessel(x,y,w,h,color){
   g.save();g.translate(x,y);
   const hull=[[-w*.23,h*.51],[-w*.48,h*.38],[-w*.52,-h*.30],[-w*.21,-h*.47],[0,-h*.53],[w*.21,-h*.47],[w*.52,-h*.30],[w*.48,h*.38],[w*.23,h*.51]];
   shape(hull.map(([x,y])=>[x+1.2,y+1.8]),'#10263087');shape(hull,'#18292d');
   shape(hull.map(([x,y])=>[x*.85,y*.93]),color);
   for(const side of [-1,1])line([side*w*.40,-h*.28],[side*w*.38,h*.30],'#d6ddd385',.15);
   building(-w*.32,h*.27,w*.64,h*.13,'#bbc1b7');
   rect(-w*.20,-h*.40,w*.40,h*.095,'#506467');ball(0,-h*.35,.31,'#dee5d2');
   for(let k=0;k<8;k++)for(let j=0;j<2;j++)container(-w*.32+j*w*.34,-h*.25+k*h*.057,w*.29,h*.048,['#59706c','#99785e','#87918d','#515f68'][(k+j)%4]);
   rect(w*.16,h*.35,.48,1.05,'#495862');g.restore();
  }
  function tank(x,y,r){
   ball(x+1.4,y+1.5,r*1.03,'#1b2628aa');ball(x,y,r,'#747f80');ball(x-.25,y-.25,r*.87,'#a2a59a');
   ball(x-.25,y-.25,r*.72,'#868e87');line([x-r*.83,y],[x+r*.82,y],'#626d69',.19);
   ball(x+r*.27,y+r*.25,.26,'#d7d4be');
  }
  function yard(x,y,w,h,type){
   rect(x-.5,y-.5,w+1,h+1,'#756e5e');rect(x,y,w,h,type==='gravel'?'#777363':'#4c5758');
   for(let k=0;k<200;k++){const a=rand();rect(x+rand()*w,y+rand()*h,.10+rand()*.5,.08+rand()*.32,a>.55?'#c5c6b01c':'#18252020');}
  }
  const carColors=['#b8bfbb','#9da8aa','#687780','#b1a08a','#45515a','#bcb7a5'];
  if(index===0){
   // Quay faces and fenders are set in the open-water coordinates of the bridge.
   yard(12,35,22,47);
   rect(8,51,7.2,6,'#616869');line([8,51],[15.2,51],'#aca78f',.22);
   rect(-12.2,55,4.2,5.4,'#586364');
   rect(12,36,.40,45,'#bdbaa3');rect(33.3,36,.54,46,'#d1c6a9');
   yard(-24,52,15,12);rect(-24,63.4,15,.55,'#bdb898');
   vessel(-26,38,7.6,32,'#78898a');vessel(36,58,8,36,'#657c80');
   for(let k=0;k<8;k++){
    ball(33.55,38+k*5.45,.31,'#252d2b');
    if(k<6)ball(-23+k*2.7,63.3,.28,'#242b2a');
   }
   for(let k=0;k<5;k++)for(let j=0;j<3;j++)container(15+j*2.0,41+k*3.1,1.72,2.55,['#637b74','#987966','#9ea099'][(k+j)%3]);
   for(let k=0;k<3;k++){
    const y=49+k*12;rect(28,y+1,4,1.2,'#192e33a0');line([28,y],[35.8,y-4],'#303d3a',.6);
    line([28,y-.24],[35.8,y-4.24],'#9c8b69',.27);rect(27.5,y-.8,1.8,1.4,'#aaa384');
   }
   // Abutment on the way out of the port, before the dry forecourt.
   rect(-10,99,20,1.7,'#a19a82');
  } else if(index===1||index===2||index===10||index===13){
   yard(11,26,38,61);yard(-42,index===1?38:30,30,index===1?45:53);
   rect(8,56,4.1,5.2,'#58605c');rect(-14,62,6,5.1,'#58605c');
   building(31,28,16,15,index===1?'#afaaa0':'#838982');
   for(let row=0;row<3;row++)for(let i=0;i<7;i++){
    const x=14+i*4.75,y=50+row*11.4;
    line([x-1.6,y-2.7],[x-1.6,y+2.7],'#d2d2b4a1',.14);
    if(rand()>.16)car(x,y,index===2&&rand()>.42?'#c3a759':carColors[(i+row)%6],0,.96);
   }
   for(let i=0;i<6;i++)car(-15-i*4,index===1?48:42,carColors[i],0);
   for(let i=0;i<9;i++)tree(-13-(i%3)*7,70+Math.floor(i/3)*3,1.35);
  } else if(index===6||index===14){
   for(const side of [-1,1]){
    const x=side<0?-66:12;
    rect(x,18,53,78,index===6?'#626748':'#5f654e');
    for(let i=0;i<31;i++)line([x+i*1.7,19],[x+i*1.7,95],i%4?'#a29b6c8c':'#525942c8',.34);
    for(let i=0;i<9;i++)tree(x+3+i*5.2,96,1.35);
   }
   if(index===6){car(21,51,'#8c8849',0,1.85);rect(17,52,8,1,'#a79c60');}
   else for(let j=0;j<24;j++){const x=17+rand()*38,y=27+rand()*48;ball(x+.4,y+.5,.8,'#323d30');ball(x,y,.62,rand()>.6?'#c0b292':'#574e42');}
  } else if(index===8){
   for(const x of [-32,-25,-18,18,25,32]){
    rect(x-1.34,6,2.68,100,'#7c7568');
    for(let y=7;y<106;y+=1.3)rect(x-1.25,y,2.5,.20,'#514f45');
    line([x-.74,5],[x-.74,106],'#a4aaa2',.16);line([x+.74,5],[x+.74,106],'#a4aaa2',.16);
    for(let y=31;y<78;y+=12.0)container(x-1.2,y,2.4,11.3,x<0?'#69777b':'#7a7363');
   }
   building(38,40,12,24,'#9b9d92');
  } else if(index===4||index===11){
   yard(-48,24,35,60,'gravel');yard(12,30,42,54);
   for(let j=0;j<3;j++)for(let k=0;k<2;k++)tank(18+j*8,40+k*18,3.3);
   building(39,44,12,29,'#999990');building(-35,45,17,30,'#868d83');
   line([23,40],[40,40],'#c4b38b',.36);line([43,36],[43,73],'#a6a18a',.40);
   for(let k=0;k<4;k++)car(-13-k*3.9,77,'#8a9693');
  } else {
   const colors=['#90987e','#283632','#65716b','#ad956d','#918875','#8d9488','#8e8f75','#9d8a72','#80776b','#899fa2','#9da196','#a1a094','#c1bbb1'];
   yard(12,27,42,60,index===3?'gravel':'paved');yard(-49,31,34,52,index===3?'gravel':'paved');
   rect(8,66,5.8,5.2,'#58605c');
   building(29,34,21,21,index===9?'#9caba8':'#848e85');
   if(index===5||index===9){for(let i=0;i<5;i++)for(let j=0;j<3;j++)container(14+j*2.1,37+i*3.5,1.9,2.97,colors[(i+j+index)%colors.length]);}
   if(index===3){
    for(let i=0;i<4;i++){const x=17+i*6,y=67+(i%2)*5;car(x,y,'#b19b60',0,1.55);line([x,y],[x-3,y-5],'#c4b073',.65);rect(x-4,y-5.8,1.45,1.25,'#6b6852');}
   }
   for(let i=0;i<7;i++)car(-16-i*4.3,43,index===12?'#c7c7b5':colors[(i+index)%colors.length],0,i%3===0?1.38:1);
   for(let i=0;i<4;i++)car(15+i*6.4,77,index===12?'#ccccba':'#7d8f8d',0,i%2?1.4:1.55);
   for(let i=0;i<6;i++)tree(-17-i*5.3,72,1.5);
  }
  tiles.set(index,c);return c;
 }
 function paintRoadProps(w,h,ppm,travel){
  if(!sceneCanvas){
   sceneCanvas=document.createElement('canvas');sceneContext=sceneCanvas.getContext('2d');
   propsTexture=new T.CanvasTexture(sceneCanvas);
   propsTexture.generateMipmaps=false;propsTexture.minFilter=T.LinearFilter;
   propMap.value=propsTexture;
  }
  const scale=Math.min(1,1100/w,830/h);
  const sig=[w,h,ppm.toFixed(4)].join(':');
  if(sig===lastDimensions&&Math.abs(travel-lastPaintM)<.037)return;
  lastDimensions=sig;lastPaintM=travel;
  const cw=Math.max(2,Math.round(w*scale)),ch=Math.max(2,Math.round(h*scale));
  if(sceneCanvas.width!==cw||sceneCanvas.height!==ch){sceneCanvas.width=cw;sceneCanvas.height=ch;}
  const g=sceneContext,m=ppm*scale;
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cw,ch);g.setTransform(m,0,0,m,cw/2,ch/2-travel*m);
  const off=driveFirst-driveStep/2,lo=Math.max(0,Math.floor((travel-h/(2*ppm)-off)/driveStep)),hi=Math.min(driveCount-1,Math.floor((travel+h/(2*ppm)-off)/driveStep));
  for(let i=Math.max(0,lo-1);i<=Math.min(driveCount-1,hi+3);i++)preparePhoto(i);
  for(let i=lo;i<=hi;i++)g.drawImage(pixelTile(i),-72,off+i*driveStep,144,driveStep);
  for(const key of tiles.keys())if(key<lo-1||key>hi+1)tiles.delete(key);
  propsTexture.needsUpdate=true;
 }
 let lastRouteIndex=-2;
 function routeLabel(travel,active){
  const at=active&&travel>driveFirst-32?Math.min(driveCount-1,Math.floor((travel-driveFirst+driveStep*.50)/driveStep)):-1;
  if(at!==lastRouteIndex){lastRouteIndex=at;parent.postMessage({type:'delta-route-chapter',index:at},location.origin);}
  document.documentElement.dataset.deltaRouteIndex=String(at);
 }

 // A single metric scene: the bridge, lane markings, truck and water do not
 // change physical size. Only camera altitude and resolved surface detail do.
 // One continuous world: the same road is reprojected under a real 3D camera.
 // Forward motion is along +Z; the camera arcs to its left until +Z reads as screen right.
 const exitProgress={value:0},exitBody={value:0},exitPass={value:null};
 const exitOrigin={value:new T.Vector3()},exitRight={value:new T.Vector3()},
  exitUp={value:new T.Vector3()},exitForward={value:new T.Vector3()};
 const exitFov=42,exitTan=Math.tan(exitFov*Math.PI/360);
 let exitRig,outroArt=false,unifiedArt=false;
 const externalTruck={value:0};
 function makeExitRig(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(exitFov,1,.08,1200);
  const matched=outroArt;
  const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true});
  if(R.capabilities.isWebGL2)target.samples=Math.min(2,R.capabilities.maxSamples||0);
  exitPass.value=target.texture;
  const truck=new T.Group();scene.add(truck);
  scene.add(new T.HemisphereLight(0xe4eeff,0xa29580,2.1));
  const key=new T.DirectionalLight(0xffeed3,2.55);key.position.set(-5,9,3);scene.add(key);
  const rim=new T.DirectionalLight(0xc0d7ee,.74);rim.position.set(6,4,-6);scene.add(rim);
  const material=(color,roughness=.65,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const silver=material(0x9ca5aa,.43,.22),shell=material(0x17232b,.32,.14),cabTop=material(0x27323b,.45,.16);
  const glass=material(0x354c5b,.20,.27),dark=material(0x1e2529),rubber=material(0x15191c,.91);
  const tread=material(0x303638,.81),steel=material(0x89969d,.37,.36),trim=material(0x5e6a71,.55,.18);
  const light=material(0xeaf0df,.24),red=material(0xa32a26,.48),amber=material(0xbc7d36,.48);
  function put(geometry,m,x,y,z,parent=truck){
   const o=new T.Mesh(geometry,m);o.position.set(x,y,z);parent.add(o);return o;
  }
  function box(w,h,l,m,x,y,z,parent=truck){return put(new T.BoxGeometry(w,h,l),m,x,y,z,parent);}
  function profile(points,width,m,x=0,bevel=.075){
   const shape=new T.Shape();
   points.forEach(([z,y],i)=>i?shape.lineTo(-z,y):shape.moveTo(-z,y));shape.closePath();
   const g=new T.ExtrudeGeometry(shape,{depth:width,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,steps:1,curveSegments:2});
   const o=put(g,m,x-width/2,0,0);o.rotation.y=Math.PI/2;return o;
  }
  const metal=document.createElement('canvas');metal.width=768;metal.height=192;
  const g=metal.getContext('2d'),wash=g.createLinearGradient(0,0,0,192);
  wash.addColorStop(0,'#e1e4e6');wash.addColorStop(.50,'#c7cdd0');wash.addColorStop(1,'#a8b2b9');
  g.fillStyle=wash;g.fillRect(0,0,768,192);
  for(let x=6;x<768;x+=14){
   g.fillStyle='#4455653a';g.fillRect(x,0,2,192);
   g.fillStyle='#fafbfc9c';g.fillRect(x+2,0,3,192);
  }
  const corrugated=new T.CanvasTexture(metal);corrugated.colorSpace=T.SRGBColorSpace;
  corrugated.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
  const panels=new T.MeshStandardMaterial({map:corrugated,color:0xbbc5c8,roughness:.65,metalness:.07});
  put(new T.BoxGeometry(2.57,2.70,13.12),[panels,panels,panels,silver,panels,panels],0,2.63,-1.80);
  box(2.49,.20,13.40,dark,0,1.22,-1.80);
  for(const side of [-1,1]){
   const x=side*1.30;
   for(const y of [1.32,3.98])box(.075,.085,13.17,silver,x,y,-1.80);
   for(const z of [-8.34,4.74])box(.084,2.63,.085,silver,x,2.63,z);
   for(const z of [-7.88,-4.25,-.6,3.2])box(.022,.072,.16,amber,x+side*.05,1.39,z);
   if(!matched)box(.026,.85,4.77,material(0x233d48,.64),x+side*.017,2.56,-1.6);
  }
  new T.TextureLoader().load(new URL('assets/delta.svg',location.href).href,logo=>{
   logo.colorSpace=T.SRGBColorSpace;
   const ink=new T.MeshBasicMaterial({map:logo,color:matched?0x5c86ee:0xffffff,transparent:true,alphaTest:.3,depthWrite:false,opacity:.98});
   for(const side of [-1,1]){
    const o=put(new T.PlaneGeometry(matched?6.53:3.43,matched?1.27:.67),ink,side*1.336,matched?2.54:2.56,matched?-2.57:-1.60);
    o.rotation.y=side*Math.PI/2;
   }
  });
  box(2.4,.56,4.28,dark,0,.83,6.34);
  profile([[5.19,1.10],[8.46,1.10],[8.54,2.38],[8.20,3.00],[7.89,3.68],[6.02,3.79],[5.16,3.42]],2.34,shell);
  profile([[5.32,3.37],[6.48,3.82],[7.74,3.73],[7.96,3.59],[5.44,3.44]],2.26,cabTop,0,.045);
  profile([[8.51,2.71],[8.10,3.55],[7.94,3.54],[8.31,2.70]],2.20,glass,0,.014);
  for(const side of [-1,1]){
   const x=side*1.251;
   profile([[6.42,2.6],[8.26,2.66],[7.88,3.53],[6.46,3.52]],.038,glass,x,.009);
   box(.049,.96,.045,trim,x*1.027,3.02,6.95);
   box(.03,.07,.37,steel,x*1.03,2.38,6.64);
   box(.14,.08,1.42,steel,x,1.36,6.88);
   box(.35,.68,1.30,trim,side*.95,.94,6.2);
   box(.41,.058,1.12,silver,side*1.02,1.02,7.44);
   box(.27,.073,.075,trim,side*1.3,2.84,8.0);
   box(.16,.42,.20,shell,side*1.43,2.75,8.0);
   box(.014,.30,.15,glass,side*1.52,2.75,7.99);
   box(.54,.17,.082,light,side*.82,1.57,8.57);
   box(.21,.18,.065,red,side*.91,1.13,-8.49);
   for(const z of [-7.52,-6.24,-4.96]){
    box(.49,.12,1.16,dark,side*.98,1.10,z);
   }
  }
  box(2.39,.14,.12,trim,0,1.14,8.56);
  box(1.43,.76,.10,dark,0,2.07,8.56);
  for(let i=0;i<6;i++)box(1.37,.024,.094,steel,0,1.80+i*.107,8.61);
  for(const side of [-1,1])box(.052,2.31,.10,trim,side*.56,2.63,-8.40);
  const wheels=[];
  const axles=matched?[-5.40,-4.10,-2.77,3.10,7.21]:[-7.50,-6.22,-4.94,5.24,7.40];
  for(const z of axles) for(const side of [-1,1]){
   const pivot=new T.Group();pivot.position.set(side*1.01,.54,z);truck.add(pivot);wheels.push(pivot);
   const disk=(r,width,m,x)=>{const a=put(new T.CylinderGeometry(r,r,width,24),m,x,0,0,pivot);a.rotation.z=Math.PI/2;};
   disk(.54,.46,rubber,0);disk(.517,.03,tread,side*.229);disk(.33,.041,steel,side*.248);disk(.17,.067,trim,side*.272);disk(.097,.055,steel,side*.31);
   for(let j=0;j<8;j++){
    const a=2*Math.PI*j/8;
    put(new T.SphereGeometry(.027,6,4),dark,side*.282,.228*Math.sin(a),.228*Math.cos(a),pivot);
   }
  }
  const shade=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`
    varying vec2 uv0;void main(){uv0=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,fragmentShader:`
    varying vec2 uv0;void main(){vec2 p=abs(uv0-.5)*2.;
    float a=(1.-smoothstep(.38,1.,p.x))*(1.-smoothstep(.65,1.,p.y));
    gl_FragColor=vec4(.008,.010,.012,.69*a);}
   `});
  const shadow=put(new T.PlaneGeometry(4.5,19.5),shade,.30,.016,-.25);shadow.rotation.x=-Math.PI/2;
  return {scene,camera,truck,wheels,target};
 }
 function renderOriginalRoad(p,w,h,ppm){
  // Keep the camera overhead and turn the road into the heading of the
  // original top-down plate. The elevation change is the original AVIF sequence.
  const pan=smooth(segment(p,0,.112)),yaw=Math.PI*.5*pan;
  const mobile=innerWidth<=767;
  const artWidth=Math.min(w*(mobile?.84:.55),1.36*h);
  const targetPPM=artWidth/17.2;
  const viewPPM=ppm+(targetPPM-ppm)*pan;
  const right=new T.Vector3(Math.cos(yaw),0,Math.sin(yaw));
  const north=new T.Vector3(Math.sin(yaw),0,-Math.cos(yaw));
  exitOrigin.value.set((-3.65+.08*h/targetPPM)*pan,h/(2*exitTan*viewPPM),(6+(mobile?0:.08*w/targetPPM))*pan);
  exitRight.value.copy(right).multiplyScalar(exitTan*w/h);
  exitUp.value.copy(north).multiplyScalar(exitTan);
  exitForward.value.set(0,-1,0);
 }
 function renderExit(p,w,h,ppm){
  const rig=exitRig||(exitRig=makeExitRig()),{camera,truck,wheels,target,scene}=rig;
  const quality=Math.min(1,1250/Math.sqrt(w*h));
  const tw=Math.max(2,Math.round(w*quality)),th=Math.max(2,Math.round(h*quality));
  if(target.width!==tw||target.height!==th)target.setSize(tw,th);
  const tilt=smooth(segment(p,0,outroArt?.245:.67));
  const yaw=Math.PI*.5*smooth(segment(p,0,outroArt?.239:.63));
  const angle=(Math.PI*.5-(outroArt?.085:.155))*tilt;
  const right=new T.Vector3(Math.cos(yaw),0,Math.sin(yaw));
  const north=new T.Vector3(Math.sin(yaw),0,-Math.cos(yaw));
  const toward=new T.Vector3(0,-Math.cos(angle),0).addScaledVector(north,Math.sin(angle));
  const mobile=innerWidth<=767;
  const dartWidth=Math.min(w*(mobile?.84:.55),1.36*h);
  const sideZoom=.95*dartWidth/(17.18*ppm);
  const zoom=outroArt?1+(sideZoom-1)*tilt:1+(w<h?.36:1.04)*tilt;
  const halfWidth=w/(2*ppm*zoom);
  const ramp=smooth(segment(p,.47,.94)),travel=halfWidth*1.38*ramp+12.2*ramp;
  const trackedDistance=6+3.1*tilt+segment(p,0,.29)*12;
  const z=outroArt?trackedDistance:6+3.1*tilt+travel;
  // Match the projected side pose to the photo layer: same vehicle scale,
  // tire baseline and framing. A matching shot hides the renderer change.
  const aimZ=outroArt?tilt*(z+(mobile?0:halfWidth*.16)):(9.1+halfWidth*.38)*tilt;
  const aim=new T.Vector3(-3.65*tilt,0,aimZ);
  const radius=h/(2*exitTan*ppm*zoom);
  camera.position.copy(aim).addScaledVector(toward,-radius);
  camera.up.set(0,Math.sin(angle),0).addScaledVector(north,Math.cos(angle));
  camera.lookAt(aim);
  camera.aspect=w/h;
  if(outroArt)camera.setViewOffset(w,h,0,.07*h*tilt,w,h);
  else if(camera.view?.enabled)camera.clearViewOffset();
  else camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  // Lower the truck in the side composition without changing where it contacts the road.
  truck.position.set(-3.65,0,z);
  wheels.forEach(wheel=>{wheel.rotation.x=(z-6)/.54;});
  exitOrigin.value.copy(camera.position);
  exitRight.value.copy(right).multiplyScalar(exitTan*camera.aspect);
  exitUp.value.copy(camera.up).multiplyScalar(exitTan);
  exitForward.value.copy(toward).addScaledVector(camera.up,outroArt?-.14*exitTan*tilt:0);
  exitBody.value=smooth(segment(p,0,.15));
  const oldColor=R.getClearColor(new T.Color()),oldAlpha=R.getClearAlpha();
  R.setClearColor(0,0);
  R.setRenderTarget(target);R.render(scene,camera);R.setRenderTarget(null);
  R.setClearColor(oldColor,oldAlpha);
 }

 const bridgeScene=new T.Scene();
 const seaTime={value:0},bridgeProgress={value:0},bridgePPM={value:.02},satelliteRatio={value:1};
 const satelliteFrame=new T.WebGLRenderTarget(1,1,{depthBuffer:true});
 const bridgeSea={value:satelliteFrame.texture},satelliteSize=new T.Vector2();
 const bridgeCab={value:null},bridgeTrailer={value:null},bridgeAssets={value:0};
 let loadBridgeTextures=false;
 function prepareBridge(){
  if(loadBridgeTextures)return;
  loadBridgeTextures=true;
  const loader=new T.TextureLoader(),base=new URL('native/',location.href);
  for(const [u,file] of [[bridgeCab,'6a44eec1ed1af2c4c403e978_truck-mb-head.avif'],
   [bridgeTrailer,'6a44eec1ed1af2c4c403e979_truck-mb-container.avif']]){
   loader.load(new URL(file,base).href,tex=>{u.value=tex;bridgeAssets.value+=.5;});
  }
 }
 screen(bridgeScene,`
  varying vec2 coord;
  uniform vec2 resolution;
  uniform float leaseReady,waterReady,seaTime,externalTruck,bridgeProgress,bridgePPM,bridgeAssets,satelliteRatio,routeDistance,routeOn,photoReady,exitProgress,exitBody;
  uniform sampler2D bridgeCab,bridgeTrailer,bridgeSea,propMap,photoWorld,waterDetail,leasePhoto;
  uniform vec3 truckPath,exitOrigin,exitRight,exitForward,exitUp;
   uniform sampler2D exitPass;
  float hash(vec2 p){return fract(sin(dot(p,vec2(123.4,456.7)))*43758.5453);}
  float grain(vec2 p){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
  float cover(float distance,float width,float aa){
   return 1.-smoothstep(max(0.,width-aa),width+aa,abs(distance));
  }
  // The headwall, road and coast use the same metre coordinate.
  float apronHash(vec2 q){
   return .55*grain(q*.56)+.30*grain(q*3.1)+.15*grain(q*9.3);
  }
  void main(){
   vec2 P=(coord-.5)*resolution;
   float s=bridgeProgress,ppm=max(.001,bridgePPM);
   vec2 q=P/ppm;
    vec3 ray=exitForward+exitRight*(coord.x-.5)*2.+exitUp*(coord.y-.5)*2.;
    float ground=0.,skyMix=0.,haze=0.;
    vec3 air=vec3(.50,.57,.60);
    if(exitProgress>0.){
     ground=min(630.,exitOrigin.y/max(-ray.y,.002));
     vec3 hit=exitOrigin+ray*ground;
     q=vec2(hit.x,-hit.z);
     float az=atan(ray.z,ray.x);
     float skyline=.001+grain(vec2(az*8.,3.5))*.020+grain(vec2(az*25.,9.2))*.006;
     skyMix=smoothstep(-.012,skyline,ray.y);
     haze=smoothstep(42.,460.,ground)*.94;
     air=mix(vec3(.58,.603,.583),vec3(.28,.413,.48),smoothstep(-.025,.42,ray.y));
     air+=.026*(grain(ray.xz*32.+ray.y*7.)-.5)*smoothstep(.021,.18,ray.y);
     air=mix(air,vec3(.41,.44,.418),smoothstep(.001,.014,ray.y)*(1.-smoothstep(skyline,skyline+.012,ray.y))*.38);
    }
    float approachOffset=routeOn>.5?0.:(1.-s)*resolution.y/ppm*1.72;
    vec2 worldQ=vec2(q.x,q.y-routeDistance+approachOffset);
    float aa=.72/ppm;
   // Use the last real Earth frame, not a separately graded color.
   vec3 offshore=texture2D(bridgeSea,.5+(coord-.5)*satelliteRatio).rgb;
   float near=smoothstep(.08,1.1,ppm);
   vec3 water=offshore;
   if(near>.001){
    vec2 cur=vec2(grain(worldQ*.027),grain(worldQ*.024+13.));
    float t=seaTime+s*.74;
    vec2 flow=worldQ+(cur-.5)*5.5;
    float swellShade=(sin(dot(flow,vec2(.12,.22))+t*.38)*.36+
     sin(dot(flow,vec2(-.29,.17))-t*.52)*.29)*.025;
    vec3 deep=mix(vec3(.045,.15,.197),vec3(.076,.224,.267),cur.x);
    if(waterReady>.5){
     vec2 uv=flow/81.+vec2(.003,.004)*t;
     vec2 uvFine=mat2(.91,.42,-.42,.91)*flow/39.-vec2(.002,.003)*t;
     vec3 ripples=texture2D(waterDetail,uv).rgb;
     vec3 micro=texture2D(waterDetail,uvFine).rgb;
     deep=mix(ripples,micro,.25)*vec3(.84,.90,.98);
     deep+=(cur.x-.5)*vec3(.013,.031,.035);
    }
    deep+=swellShade*vec3(.41,.70,.79);
    water=mix(offshore,deep,near);
   }
   float along=-worldQ.y;
   float land=0.;
   const float headwall=71.;
   float abutment=smoothstep(headwall-.60,headwall+.62,along);
   float routeLook=1.-smoothstep(222.,251.,along);
   if(s>.66||routeOn>.5){
    bool portrait=resolution.x<resolution.y;
    float routePPM=min(resolution.x*(portrait?.28:.17),resolution.y*.255)/16.*.79;
    float portWidth=max(portrait?185.:189.,resolution.x/routePPM);
    float u=.500+worldQ.x/portWidth;
    // Preserve the full port on narrow screens while keeping the 16 m bridge
    // opening metrically exact at its edges.
    float offset=max(0.,abs(worldQ.x)-8.6);
    if(portrait)u+=sign(worldQ.x)*.285*smoothstep(0.,26.,offset);
    else if(worldQ.x<0.)u-=.081*smoothstep(0.,58.,offset);
    float v=.519+(along-headwall)/99.;
    float gravel=apronHash(worldQ);
    vec3 fill=vec3(.385,.375,.354)+(gravel-.5)*vec3(.085,.088,.084);
    fill+=.027*(grain(worldQ*.14)-.5);
    float dry=1.;
    if(v<.62&&photoReady>.5){
     vec3 key=texture2D(photoWorld,vec2(clamp(u,.001,.999),1.-clamp(v,0.,1.))).rgb;
     float chroma=min(key.g-key.r,key.b-key.r);
     float edge=1.-smoothstep(.013,.083,chroma);
     float x=smoothstep(0.,.04,u)*(1.-smoothstep(.96,1.,u));
     float dock=(1.-smoothstep(.070,.089,u))*smoothstep(.342,.365,v);
     float vessel=(1.-smoothstep(.106,.111,u))*smoothstep(.146,.168,v)*(1.-smoothstep(.327,.352,v));
     float strip=smoothstep(.316,.462,v);
     // Keep the irregular stone edge, not the rectangular source-water crop.
     dry=max(smoothstep(.497,.578,v),edge*max(strip,max(dock,vessel)));
     if(v<.109)dry=0.;
     dry=mix(smoothstep(.445,.566,v),dry,mix(.92,1.,x));
    }else if(v<.62){
     dry=smoothstep(.473,.593,v);
    }
    land=dry;
    vec3 terra=fill;
    if(photoReady>.5&&v>.105&&v<1.65){
     // The empty gravel at the right of the bank is reusable as ground
     // material. Keep parking objects out of this sampling path.
     float stoneUV=.87+.13*(1.-abs(mod((v-.87)/.13,2.)-1.));
     float extend=smoothstep(.55,.65,u);
     float sampleY=mix(min(v,.999),v<.87?v:stoneUV,extend);
     vec3 terrain=texture2D(photoWorld,vec2(clamp(u,.001,.999),1.-sampleY)).rgb;
     float edge=mix(1.-smoothstep(.91,1.,v),1.-smoothstep(1.40,1.65,v),extend);
     vec3 grade=terrain*mix(vec3(.99,.99,.985),vec3(.93,.945,.95),smoothstep(.65,.97,u));
     terra=mix(fill,grade,edge);
    }
    if(leaseReady>.5&&along>123.&&along<251.&&u<.445){
     float lx=clamp(.015+u*1.55,.006,.985);
     float ly=.659+(along-123.)/244.;
     vec3 yard=texture2D(leasePhoto,vec2(lx,1.-clamp(ly,.660,.991))).rgb*vec3(.93,.925,.89);
     float item=smoothstep(123.,137.,along)*(1.-smoothstep(203.,207.,along));
     float rightLip=1.-smoothstep(.320,.430,u);
     terra=mix(terra,yard,item*rightLip);
    }
    if(along>225.){
     float soil=grain(worldQ*.044)*.57+grain(worldQ*.103)*.43;
     vec3 old=mix(vec3(.217,.249,.229),vec3(.397,.382,.313),soil);
     old+=(grain(worldQ*.57)-.5)*.045;
     vec2 sceneryUV=.5+q*ppm/resolution;
     vec4 scenery=texture2D(propMap,clamp(sceneryUV,0.,1.));
     if(exitProgress>0.){
      vec2 edgeFade=1.-smoothstep(vec2(.46),vec2(.5),abs(sceneryUV-.5));
      float field=grain(worldQ*.38)*.7+grain(worldQ*1.7)*.30;
      old=mix(old,mix(vec3(.244,.242,.195),vec3(.397,.367,.284),field),.93*smoothstep(0.,.26,exitProgress));
      scenery.a*=mix(1.,edgeFade.x*edgeFade.y,smoothstep(0.,.26,exitProgress));
     }
     terra=mix(terra,mix(old,scenery.rgb,scenery.a),smoothstep(227.,251.,along));
    }
    // Real bank shoulders widen beside the road at the headwall, then sink
    // into the dry gravel. They never paint over open water.
    float taper=smoothstep(headwall-1.6,headwall+1.,along)*(1.-smoothstep(headwall+3.,headwall+19.,along));
    float shoulders=(1.-smoothstep(8.35,8.85+taper*1.4,abs(q.x)))*smoothstep(7.7,8.04,abs(q.x));
    terra=mix(terra,vec3(.367,.356,.323)+(gravel-.5)*.23,shoulders*taper*.53);
    water=mix(water,terra,land);
   }
   // The deck stays 16 m wide, even when it is below a single pixel.
   float side=abs(q.x),roadAlong=worldQ.y, signedEdge=q.x;
   float halfDeck=8.;
   float projectedHalf=halfDeck*ppm;
   float pixelLeft=signedEdge*ppm-.5,pixelRight=signedEdge*ppm+.5;
   float deck=max(0.,min(pixelRight,projectedHalf)-max(pixelLeft,-projectedHalf));
   deck*=smoothstep(.45,4.2,2.*projectedHalf);

   float shadow=cover(signedEdge-3.1,9.3,3.2+aa);
   float piers=1.-smoothstep(.11,.23,abs(fract((roadAlong+17.)/34.)-.5));
   water*=1.-shadow*(.18+.13*piers*smoothstep(.36,1.4,ppm))*near*(1.-land*.84);
   float asphalt=(apronHash(worldQ*1.6)-.5)*.088+(hash(floor(gl_FragCoord.xy))-.5)*.009;
   vec3 road=mix(vec3(.067,.080,.086),vec3(.365,.374,.380),routeLook)+asphalt;
   float detail=smoothstep(.22,1.8,ppm);
   float rails=cover(side-7.62,.24,aa)*detail*(1.-abutment);
   float railFoot=cover(side-7.48,.46,aa)*detail*(1.-abutment);
   float seam=cover(side-6.92,.080,aa)*detail;
   float headJoint=cover(along-headwall,.12,aa)*detail*routeLook;
   float dash=smoothstep(.15,.21,fract((roadAlong+.3)/12.6))*(1.-smoothstep(.47,.53,fract((roadAlong+.3)/12.6)));
   road-=railFoot*.091*routeLook;
   road+=rails*mix(vec3(.31,.36,.35),vec3(.208,.193,.165),routeLook);
   road+=seam*mix(vec3(.38,.39,.33),vec3(.155,.152,.137),routeLook);
   road-=headJoint*.10;
   road+=cover(signedEdge,.082,aa)*dash*mix(vec3(.56,.59,.56),vec3(.340,.338,.318),routeLook)*detail;
   if(exitProgress>0.){
    float shoulder=(1.-smoothstep(8.,9.35,abs(q.x)))*smoothstep(7.7,8.35,abs(q.x));
    vec3 gravel=vec3(.30,.30,.264)+(grain(worldQ*2.)-.5)*.084;
    water=mix(water,gravel,shoulder*smoothstep(0.,.35,exitProgress));
   }
   vec3 dst=mix(water,road,deck);
    if(exitProgress>0.){
     dst=mix(dst,air,haze);
     dst=mix(dst,air,skyMix);
    }
   if(bridgeAssets>.99&&ppm>.16&&exitBody<.999&&!(externalTruck>.5&&routeOn>.5)){
    float truckY=mix(43.,-6.,smoothstep(.17,1.,s));
    vec3 pose=routeOn>.5?truckPath:vec3(-3.65,truckY,0.);
    float c=cos(pose.z),r=sin(pose.z);
    vec2 carQ=mat2(c,-r,r,c)*(q-pose.xy);
    vec2 V=carQ/vec2(17.2*154./643.,17.2)+.5;
    if(all(greaterThan(V,vec2(-.04)))&&all(lessThan(V,vec2(1.05)))){
     vec4 cab=texture2D(bridgeCab,clamp(V,vec2(.002),vec2(.998)));
     vec4 trailer=texture2D(bridgeTrailer,clamp(V,vec2(.002),vec2(.998)));
     float shade=texture2D(bridgeCab,clamp(V-vec2(.15,-.027),vec2(.002),vec2(.998))).a;
     float inside=step(0.,V.x)*step(V.x,1.)*step(0.,V.y)*step(V.y,1.);
     float car=inside*smoothstep(.16,.71,ppm)*(1.-exitBody);
     dst*=1.-.49*shade*car;
     dst=mix(dst,cab.rgb*.96,cab.a*car);
     dst=mix(dst,trailer.rgb*.93,trailer.a*car);
    }
   }
    if(exitBody>0.){
     vec4 over=texture2D(exitPass,coord);
     vec3 lit=pow(max(over.rgb/max(over.a,.0001),0.),vec3(.4545));
     dst=mix(dst,lit,over.a*exitBody);
    }
    gl_FragColor=vec4(clamp(dst,0.,1.),1.);
  }`,{leaseReady,leasePhoto,waterReady,waterDetail,seaTime,bridgeProgress,bridgePPM,bridgeAssets,bridgeCab,bridgeTrailer,bridgeSea,satelliteRatio,routeDistance,routeOn,propMap,photoWorld,photoReady,truckPath,externalTruck,exitProgress,exitBody,exitPass,exitOrigin,exitRight,exitForward,exitUp});
 function bridgeAt(x,now,distance=0){
  R.getDrawingBufferSize(satelliteSize);
  const {x:w,y:h}=satelliteSize;
  if(satelliteFrame.width!==w||satelliteFrame.height!==h)satelliteFrame.setSize(w,h);
  const ppm0=h/(1.1547005*6371000*Math.max(.0007,-worldBody.group.position.z-1));
  const ppm1=Math.min(w*(w<h?.28:.17),h*.255)/16;
  const span=Math.log(ppm1/ppm0),z=segment(x,bridgeJoin,1);
  // Match the incoming log-velocity; there's no pause or new zoom ramp.
  const tangent=descentSlope*(1-bridgeJoin)/((bridgeJoin-orbitStart)*span);
  const t2=z*z,t3=t2*z,curve=3*t2-2*t3+(t3-2*t2+z)*tangent;
  seaTime.value=(now*.001)%420;
  bridgeProgress.value=z;
  bridgePPM.value=ppm0*Math.exp(span*curve);
  if(distance>0)bridgePPM.value*=1.-.21*smooth(segment(distance,0,44));
  satelliteRatio.value=ppm0/bridgePPM.value;
  const camera=Math.min(driveLength,distance);
   const exit=segment(distance,driveLength,driveLength+finalRun);
   externalTruck.value=unifiedArt?1:0;
   exitProgress.value=unifiedArt?0:exit;exitBody.value=0;
   if(unifiedArt&&exit>.14)return;
   if(outroArt&&exit>.174)return;
   if(exit>0&&!unifiedArt){
    if(outroArt)renderOriginalRoad(exit,w,h,bridgePPM.value);
    else renderExit(exit,w,h,bridgePPM.value);
   }else if(!outroArt&&distance>driveLength-45&&!exitRig)exitRig=makeExitRig();
  routeDistance.value=camera;routeOn.value=distance>0?1:0;
  if(distance>0){
   truckPath.value.set(-3.65,-6,0);
   paintRoadProps(w,h,bridgePPM.value,camera);
  }
  R.setRenderTarget(satelliteFrame);
  macro(now,0);
  R.setRenderTarget(null);
  R.render(bridgeScene,ortho);
  document.documentElement.dataset.deltaEarthPhase='bridge';
 }

 let manualX=0,manualY=0,viewX=0,viewY=0;
 addEventListener('message',e=>{
  if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='delta-center-progress')return;
  outroArt=e.data.outroArt===true;unifiedArt=e.data.unifiedArt===true;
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
  const x=Math.min(1,renderedScroll/routeSplit());
  const distance=(driveLength+finalRun)*segment(renderedScroll,routeSplit(),1);
  routeLabel(distance,distance>0&&distance<driveLength+finalRun*(outroArt?.095:.42)&&!!worldBody?.loaded.surface);
  const manualFade=smooth((x-.015)/.078)*smooth((faceEnd-x)/.070);
  const feel=1-Math.exp(-Math.min(160,elapsed)/105);
  viewX+=(manualX*manualFade-viewX)*feel;
  viewY+=(manualY*manualFade-viewY)*feel;
  document.documentElement.dataset.deltaPhase=phase(x);
  const platePhase=outroArt&&distance>=driveLength-1;
   const settled=renderedScroll===scrollProgress;
   const paintDelta=Math.abs(renderedScroll-lastPainted);
   if((paintDelta>(platePhase?.000018:.00025)||(platePhase&&settled&&paintDelta>1e-8))&&(now-lastPosted>32||settled)){
   lastPainted=renderedScroll;lastPosted=now;parent.postMessage({type:'delta-center-painted',progress:renderedScroll},location.origin);
  }
  tune(dt);
  if(x<eyeEnd){refresh(now);animatePeople(now);dots.forEach(f=>f(now));}
  if(x<faceEnd)demoTelemetry(now);
  planetAt(x);
  lens.near=x>.85?.0005:.01;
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
   if(x>.65){prepareLandscape();preparePhoto(1);preparePhoto(2);}
   if(x>.72)prepareBridge();
   if(x>=bridgeJoin&&worldBody?.loaded.surface)bridgeAt(x,now,distance);
   else macro(now,0);
  }
  if(!scrollReady){scrollReady=true;parent.postMessage({type:'delta-center-ready'},location.origin)}
 }
 scrollFrame=render;
 parent.postMessage({type:'delta-center-motion-ready'},location.origin);
})();





