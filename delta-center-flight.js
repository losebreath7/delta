/* Enhances the integrated V15 scene only; standalone camera controls stay unchanged. */
(() => {
 if (typeof scrollEmbed === 'undefined' || !scrollEmbed || typeof scrollFrame !== 'function') return;
 if (document.documentElement.dataset.deltaFlight) return;
 document.documentElement.dataset.deltaFlight = 'ready';
 // The WebGL document has its own FontFaceSet.
 const type=document.createElement('link');
 type.rel='stylesheet';
 type.href='delta-type.css?v=1';
 type.onload=()=>document.fonts.load('bold 34px "Exo 2"').catch(()=>{});
 document.head.append(type);

 const approachEnd=.23, overviewEnd=.422, faceEnd=.65, eyeEnd=.85;
 const enter=poses[0];
 // One oblique dolly. The room spline inherits its exit velocity from the close-up.
 function dolly(u){
  const turn=smooth(segment(u,.17,.645));
  const bearing=T.MathUtils.lerp(.72-.19*u,-.138,turn);
  const radius=.322*Math.exp(-3.64*u-1.42*u*u);
  const height=.104*(1-turn);
  return [pupil.x+radius*Math.sin(bearing),pupil.y+radius*height,
    pupil.z-radius*Math.cos(bearing),Math.PI-bearing-.043*(1-turn),-.165*(1-turn)];
 }
 

 const blank=sky.children.find(x=>x.isMesh)?.material;
 const starsMat=field.material;
 const skyShader=`
 varying vec2 coord;
 uniform vec2 resolution;
 uniform float time,progress;
 uniform sampler2D dust;
 void main(){
   vec2 q=(coord-.5)*resolution/max(resolution.x,resolution.y);
   // The distant dust lane moves more slowly than the foreground star field.
   float push=smoothstep(.82,2.7,time);
   float a=.34+.065*push;
   vec2 r=mat2(cos(a),-sin(a),sin(a),cos(a))*q;
   vec2 uv=r*(1.-.19*push)+vec2(.13-.032*push,.034);
   vec3 farDust=texture2D(dust,clamp(.5+uv*vec2(.72,1.16),.001,.999)).rgb;
   vec3 nearDust=texture2D(dust,clamp(.5-uv*vec2(.98,1.48)+vec2(.15,-.023),.001,.999)).rgb;
   float scatter=nearDust.b*.055+farDust.r*.095;
   float v=r.y+.018+.035*sin(8.*r.x+push*.32)+scatter;
   float band=exp(-abs(v)*12.);
   float lane=exp(-abs(v-.018*sin(r.x*19.)-.037)*59.);
   vec3 col=vec3(.003,.007,.024);
   col+=vec3(.024,.061,.126)*band;
   col+=farDust*vec3(.15,.23,.37)+nearDust*vec3(.13,.135,.215);
   col+=vec3(.19,.084,.048)*farDust.r*band;
   col*=1.-lane*.62;
   col*=1.-.55*smoothstep(.32,.68,length(q));
   gl_FragColor=vec4(col,1.);
 }`;
 if(blank?.uniforms?.dust){blank.fragmentShader=skyShader;blank.needsUpdate=true;}
 if(starsMat?.fragmentShader){
  starsMat.vertexShader=starsMat.vertexShader.replace('78.*mag','67.*mag').replace('1.,45.','1.35,12.');
  starsMat.fragmentShader=`varying float value;void main(){vec2 p=gl_PointCoord-.5;float r=length(p);float c=exp(-r*r*68.);float h=exp(-r*16.);gl_FragColor=vec4(mix(vec3(.66,.77,1.),vec3(1.,.90,.75),clamp((value-.54)*1.35,0.,1.)),value*(c+.23*h)*.86);}`;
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
    float upper=.449-.094*p.x*p.x+.015*p.x;
    float lower=-.604+.084*p.x*p.x+.019*p.x;
    float cover=mix(smoothstep(lower-.025,lower+.05,p.y)*(1.-smoothstep(upper-.06,upper+.025,p.y)),1.,smoothstep(.673,.76,eyeShot));
    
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
    float emerging=smoothstep(.54,.79,eyeShot);
    vec3 core=sky*emerging; // true black before any stars enter
    float travel=smoothstep(.56,.84,eyeShot);
    vec2 sp=(gl_FragCoord.xy-resolution*.5)/min(resolution.x,resolution.y);
    // Two soft monitor reflections separate into smaller points in the same frame.
    float old=1.-smoothstep(.0,.93,travel);
    vec2 curved=q+vec2(.32*q.x*q.y,.17*q.x*q.x);
    float primary=glint(curved,vec2(-.192,.211),vec2(.090,.033));
    float weak=glint(curved,vec2(.161,-.13),vec2(.044,.014));
    float pane=glint(curved,vec2(.302,.163),vec2(.054,.096));
    float slit=glint(curved,vec2(-.318,.153),vec2(.118,.058));
    float reflection=(primary*.52+weak*.26+pane*.29+slit*.26)*old;
    float scatterGate=smoothstep(.02,.24,travel)*(1.-smoothstep(.82,1.,travel));
    float flecks=spark(sp,vec2(-.056,.060),vec2(-.21,.19),travel,1.,.92)
                +spark(sp,vec2(-.049,.057),vec2(-.12,.24),travel,.90,.68)
                +spark(sp,vec2(.041,-.037),vec2(.19,-.16),travel,.59,.65)
                +spark(sp,vec2(-.047,.062),vec2(.061,.108),travel,.53,.42);
    vec3 surface=mix(iris,core,pupilCut)+vec3(.77,.89,1.)*reflection;
    float irisMask=(1.-smoothstep(.79,1.00,r))*cover*smoothstep(.356,.545,eyeShot);
    // Occlusion from the upper lid and a broken wet highlight on the lower rim.
    float closeView=smoothstep(.41,.59,eyeShot)*(1.-smoothstep(.69,.77,eyeShot));
    float innerLid=1.-smoothstep(1.28,1.97,abs(p.x));
    float occlusion=.42*exp(-abs(p.y-upper)*6.)+.18*exp(-abs(p.y-lower)*12.);
    float film=exp(-abs(p.y-lower-.017)*70.)*(.23+.6*noise(p.x*19.));
    float lidAlpha=closeView*innerLid*(occlusion+film*.48);
    vec3 margin=vec3(.099,.054,.047)+vec3(.51,.56,.63)*film;
    surface=mix(margin,surface,irisMask/max(.0001,irisMask+lidAlpha*(1.-irisMask)));
    irisMask+=lidAlpha*(1.-irisMask);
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
 // Refit the original lashes to the sculpted upper lid below.
 const headRig=rigs.get(3),headsetGroup=headRig?.headset;
 const lashMesh=headsetGroup?.children.find(o=>o.geometry?.getAttribute('drop'));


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
    float lidCrease=exp(-pow((up-3.54+.12*sin(lx*.54))/.80,2.))*weight;
    float upperSkin=exp(-pow((up-1.72)/1.20,2.))*weight;
    float upperContact=exp(-pow((up+.22)/.63,2.))*weight;
    float lowerRoll=exp(-pow((down+.94)/.94,2.))*weight;
    float fold=exp(-pow((down+3.46-.11*sin(lx*.38))/1.12,2.))*weight;
    float inner=exp(-pow((lx+11.7)/2.3,2.)-pow((ly+.29)/1.55,2.))*(1.-smoothstep(-.102,-.087,portrait.z));
    float micro=texture2D(detailNoise,vec2(lx,ly)*.039+portrait.z*2.).g;
    float lidWet=exp(-pow((down+.055+.044*sin(lx*1.23))/.245,2.))*weight*openLid;
    float catchLight=lidWet*(.27+.54*exp(-pow((lx+4.1)/4.3,2.)))*(.77+.23*micro);
    diffuseColor.rgb*=1.-(.10*lidCrease+.10*upperContact+.091*fold)*openLid;
    diffuseColor.rgb+=vec3(.033,.022,.017)*upperSkin*openLid;
    diffuseColor.rgb+=vec3(.025,.013,.010)*lowerRoll*openLid;
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.09,.77,.76),inner*.48*openLid);
    diffuseColor.rgb+=vec3(.090,.076,.064)*catchLight;
    #include <roughnessmap_fragment>
    // Fine facial variation in head space, independent of the screen resolution.
    float grainA=texture2D(detailNoise,skinUV*1.72).g-.5;
    float grainB=texture2D(detailNoise,skinUV*.32).r-.5;
    float jawMask=stubble*(1.-smoothstep(54.,75.,X))*front;
    float beard=texture2D(detailNoise,skinUV*.70).b;
    float socket=patch11(vec2((X-33.)/20.,(Y-1400.)/9.));
    float blush=patch11(vec2((X-43.)/24.,(Y-1375.)/15.));
    float skinMask=front*(1.-.91*eyes);
    diffuseColor.rgb*=1.+skinMask*(.12*grainA+.073*grainB);
    diffuseColor.rgb*=1.-jawMask*(.11+.42*beard);
    diffuseColor.rgb*=vec3(1.,.992,.98)+vec3(.076,-.022,-.021)*blush*skinMask;
    diffuseColor.rgb*=1.-.16*socket*front-.09*under*front;
    float roots=texture2D(detailNoise,vec2(X*.006+(Y-ridge)*.003,Y*.0006)).r;
    diffuseColor.rgb*=1.-front*brows*(.19+.44*roots);
    // Lift the baked lash shadow under the separate fibres.
    float lashShadow=weight*openLid*exp(-pow(abs(up-.59)/1.31,2.));
    diffuseColor.rgb+=vec3(.029,.014,.010)*lashShadow;
    float tearLine=exp(-abs(down+.21)*4.)*weight*openLid;
    diffuseColor.rgb+=vec3(.067,.041,.039)*tearLine;
    roughnessFactor=clamp(roughnessFactor+skinMask*(.1*grainA-.09*nose-.08*lips),.36,.97);
    roughnessFactor=mix(roughnessFactor,.31,lidWet*.57);
    // Cool spill from the displays, strongest on the window-facing cheek.
    float wrapLight=smoothstep(.011,.074,portrait.x)*front;
    diffuseColor.rgb*=mix(vec3(1.),vec3(.89,.962,1.08),wrapLight);
    diffuseColor.rgb+=vec3(.002,.006,.014)*wrapLight*skinMask;
   `);
  };
  mat.customProgramCacheKey=()=> 'delta-orbital-portrait-2';
  mat.needsUpdate=true;
 });

 function installObservationDeck(){
  const view=new T.ShaderMaterial({
   uniforms:{land:{value:null},cloudLayer:{value:null},drift:{value:0}},
   vertexShader:`
    varying vec3 pos;
    void main(){vec4 p=modelMatrix*vec4(position,1.);pos=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
   fragmentShader:`
    varying vec3 pos;
    uniform sampler2D land,cloudLayer;
    uniform float drift;
    float hash(vec2 p){
     vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
     q+=dot(q,q.yzx+33.33);
     return fract((q.x+q.y)*q.z);
    }
    void main(){
     vec3 d=normalize(pos-cameraPosition);
     float lon=atan(d.z,abs(d.x));
     vec2 grid=vec2(lon*sign(d.x),asin(d.y))*85.;
     vec2 id=floor(grid);
     float b=hash(id),r=length(fract(grid)-.16-.68*vec2(hash(id+2.),hash(id+7.)));
     float stars=pow(b,10.)*(exp(-r*r*160.)+pow(b,26.)*.22*exp(-r*r*19.));
     vec3 col=vec3(.002,.005,.014)+stars*vec3(.76,.87,1.);
     vec3 axis=normalize(vec3(0.,-1.,-.205));
     float mu=dot(d,axis),h=mu-.095;
     vec3 blue=vec3(.035,.31,1.);
     if(h>0.){
      float t=mu-sqrt(max(0.,mu*mu-.095*.095));
      vec3 n=normalize(d*t-axis);
      vec2 uv=vec2(.43+n.x*1.75+drift,.57+n.z*1.9);
      vec3 soil=texture2D(land,uv).rgb;
      float c=texture2D(cloudLayer,uv).r;
      float mist=texture2D(cloudLayer,fract(uv*3.1)).r;
      col=vec3(.008,.066,.19)+soil*vec3(.25,.42,.61);
      col+=vec3(.63,.82,1.)*smoothstep(.13,.82,c*.76+mist*.45);
      col=mix(col,blue,.74*exp(-h*23.));
     }
     col+=blue*.62*exp(-abs(h)*39.)+vec3(.87,.98,1.)*exp(-abs(h)*260.);
     gl_FragColor=vec4(col,1.);
    }`
  });
  const rim=flat(0x293d53),frame=flat(0x0b121d),led=flat(0x92d6ff);
  for(const side of [-1,1]){
   const wall=group(S,side*6.57,0,6.5,-side*Math.PI/2);
   plane(wall,0,2.65,0,13,4.18,view);
   for(const [y,dir] of [[.66,1],[4.72,-1]]){
    box(wall,0,y-dir*.42,0,13,.84,.15,frame);
    box(wall,0,y,.07,13,.09,.18,rim);
    box(wall,0,y-dir*.09,.114,13,.019,.02,led);
   }
   for(let i=-2;i<=2;i++){
    const x=i*3.2;
    box(wall,x,2.69,.035,.135,4.06,.12,frame);
    box(wall,x,2.69,.108,.073,4.06,.035,rim);
    for(const y of [.89,4.49])box(wall,x,y,.11,.027,.29,.04,led);
   }
  }
  amber.color.set(0x72bcff);warm.color.set(0xe0f3ff);edgeLight.color.set(0xc0ddff);
  S.traverse(o=>{if(o.isPointLight&&Math.abs(o.position.x)>5.8)o.color.set(0x89bfff)});
  desk.color.set(0x384759);
  for(const key of [0xc0a384,0xc8a685,0xb29679])mats[key]?.color.set(0x233349);
  return view.uniforms;
 }
 const windows=installObservationDeck();
 function instrumentWall(){
  const map=screens[0].map,c=map.image.getContext('2d');
  const path=points=>{const p=new Path2D();for(const [x,y] of points)p.lineTo(x,y);return p};
  const outline=path(border);
  c.save();
  c.fillStyle='#020b18';c.fillRect(0,0,3072,1024);
  c.lineWidth=1;c.strokeStyle='#122945';
  for(let x=28;x<108;x+=2)c.stroke(path([projectKZ(x,32),projectKZ(x,61)]));
  for(let y=36;y<61;y+=2)c.stroke(path(Array.from({length:90},(_,j)=>projectKZ(j+22,y))));
  c.strokeStyle='#244064';c.lineWidth=2;
  for(const line of region)c.stroke(path(line));
  for(let x=650;x<2430;x+=16){
   c.fillStyle='#5680b3';c.fillRect(x,984,2,x%80===10?16:6);
  }
  // The relief, graticule and station haloes are baked once into the wall.
  for(let i=20;i>0;i-=4){
   c.save();c.translate(0,i);c.fillStyle='#06132d';c.fill(outline);
   c.strokeStyle=i===20?'#478bf4':'#193d76';c.stroke(outline);c.restore();
  }
  const g=c.createLinearGradient(900,80,2090,938);
  g.addColorStop(0,'#07162b');g.addColorStop(.58,'#12356a');g.addColorStop(1,'#081c3f');
  c.fillStyle=g;c.shadowColor='#2878ff';c.shadowBlur=22;c.fill(outline);
  c.strokeStyle='#8fdfff';c.lineWidth=3;c.stroke(outline);c.shadowBlur=0;
  c.save();c.clip(outline);
  const tile=document.createElement('canvas');tile.width=40;tile.height=24;
  const pen=tile.getContext('2d');
  pen.strokeStyle='#9cdfff2b';pen.lineWidth=.85;
  pen.stroke(path([[0,0],[20,12],[0,24],[40,24],[20,12],[40,0],[0,0]]));
  pen.fillStyle='#bbecff80';pen.fillRect(19,11,2,2);
  c.fillStyle=c.createPattern(tile,'repeat');c.fillRect(680,84,1700,920);
  for(const [,x,y] of hubs){
   for(let j=0;j<19;j++){
    const dx=Math.cos(j*2.4)*9*Math.sqrt(j),dy=Math.sin(j*2.4)*5*Math.sqrt(j);
    const height=5+26*Math.pow(Math.sin(j*7.7+x),4);
    c.fillStyle='#80eaff80';c.fillRect(x+dx,y+dy,2,-height);
   }
  }
  for(const [,x,y] of hubs){
   const glow=c.createRadialGradient(x,y,1,x,y,98);
   glow.addColorStop(0,'#28dcff9a');glow.addColorStop(1,'#247cff00');
   c.fillStyle=glow;c.fillRect(x-98,y-98,196,196);
  }
  c.restore();
  // Update the original point lights with the same control points as the route artwork.
  const signals=S.children.filter(o=>o.material===led&&o.geometry?.parameters?.radius===.021);
  for(const [i,route] of routes.entries()){
   const [x,y,X,Y,m]=route;
   const n=route[5]=(y+Y)/2-Math.min(134,Math.abs(X-x)*.39);
   if(signals[i])dots[i]=time=>{
    const u=(time/(14800+i*470)+i*.371)%1,h=1-u;
    signals[i].position.set(((h*h*x+2*h*u*m+u*u*X)/3072-.5)*12.96,2.67+(.5-(h*h*y+2*h*u*n+u*u*Y)/1024)*4.36,.23);
   };
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(m,n,X,Y);
   c.strokeStyle=i%3?'#57ceff':'#a7faff';c.lineWidth=i%3?2:3;c.shadowBlur=9;c.shadowColor='#2680ff';c.stroke();
  }
  for(const [i,[name,x,y]] of hubs.entries()){
   c.shadowBlur=14;c.shadowColor='#80edff';c.fillStyle='white';
   c.beginPath();c.arc(x,y,i?6:10,0,7);c.fill();
   c.shadowBlur=0;c.beginPath();c.arc(x,y,i?13:22,0,7);c.strokeStyle='#9ce7ff';c.lineWidth=2;c.stroke();
   const left=[9,11,12].includes(i),dy=[-31,39,-17,33,35,-19,-19,-18,34,35,37,-17,-17,32,41,26,-18][i];
   c.font='bold '+(i?24:32)+'px Arial';c.textAlign=left?'right':'left';c.lineWidth=7;c.strokeStyle='#091e43';c.lineJoin='round';
   const dx=left?-10:12;
   c.strokeText(name,x+dx,y+dy);c.fillText(name,x+dx,y+dy);
  }
  c.textAlign='left';c.font='20px monospace';
  for(const x of [608,2456]){
   for(let i=0;i<81;i++){
    c.fillStyle=i%10?'#365073':'#79e5ff';
    c.fillRect(x,96+i*10,i%10?6:20,2);
   }
  }
  for(const [x,y,a,b] of [[670,98,1,1],[2402,98,-1,1],[670,956,1,-1],[2402,956,-1,-1]]){
   c.fillStyle='#7dcfff';c.fillRect(x,y,a*53,3);c.fillRect(x,y,3,b*39);
  }
  c.fillStyle='#9ec7e5';c.fillText('KZ   /   GNSS',698,144);
  c.fillText('43°14′ N    76°53′ E    /    АЛМАТЫ',1810,936);
  brand(c,51,32,260);c.font='bold 30px Arial';c.textAlign='center';
  c.fillText(C.aspect<.8?'МОНИТОРИНГ ОБЪЕКТОВ':'КАЗАХСТАН     /     МОНИТОРИНГ ОБЪЕКТОВ',1536,64,C.aspect<.8?480:1120);
  c.font='26px monospace';c.fillStyle='#92cbff';c.fillText('UTC +5',2900,63);
  c.restore();map.needsUpdate=true;
  // Position the continuous LED surface in front of the old panel joints.
  for(const part of S.children)if(part.material===screens[0])part.position.z=.016;
  const panels=new Set();
  S.traverse(o=>{const t=o.material?.map;if(t?.image?.width===512&&t.image.height===828)panels.add(t)});
  [...panels].slice(0,2).forEach((t,index)=>{
   const ctx=t.image.getContext('2d');
   function paint(time){
    ctx.fillStyle='#030d1c';ctx.fillRect(0,0,512,828);
    for(let j=0;j<3;j++){
     const n=index*3+j,blue=n%2?'#51e3f7':'#679dff';
     ctx.save();ctx.translate(14,j*277+2);
     const p=time*.00045+n;
     const label=(s,x,y,size,color='#b5d4eb')=>{
      ctx.fillStyle=color;ctx.font='bold '+size+'px Arial';ctx.fillText(s,x,y);
     };
     ctx.fillStyle='#305172';ctx.fillRect(0,0,484,2);
     ctx.fillStyle=blue;ctx.fillRect(0,0,66,5);
     label(['Объекты в сети','Транспорт','Оборудование','Датчики','События за час','Доступность'][n],0,43,30,'#edfaff');
     label('0'+(n+1),445,41,23,blue);
     label(['1 284','846','438','2 434','42','99,8 %'][n],0,115,62,'white');
     if(n===1||n===2||n===5){
      const frac=n===1?846/1284:n===2?438/1284:.998;
      dial(ctx,378,154,96,frac,blue);
      ctx.textAlign='center';label(n===5?'24 ч':(frac*100).toFixed(1).replace('.',',')+'%',378,163,27,'white');
      ctx.textAlign='left';label(n===5?'За сутки':'Доля объектов',2,154,23);
      for(let i=0;i<32;i++){
       ctx.fillStyle=i<Math.round(32*frac)?blue:'#183251';ctx.fillRect(i*8,179,5,26);
       ctx.fillStyle='#5785ae';ctx.fillRect(i*8,212,2,i%4?4:9);
      }
      label('0',0,247,18);label('100 %',203,247,18);
     }else{
      label('−60 мин',280,104,20);label('Сейчас',407,104,20,blue);
      for(let i=0;i<=4;i++){ctx.fillStyle='#183558';ctx.fillRect(0,134+27*i,484,1)}
      for(let j=0;j<2;j++){
       ctx.beginPath();
       for(let i=0;i<=80;i++){
        const u=i*.19+p+j*2.6,h=41+18*Math.sin(u)+12*Math.cos(u*2.67)+9*Math.sin(u*9)+15*j;
        ctx.lineTo(i*6,244-h);
        if(n===3&&i%2===0){ctx.fillStyle=j?'#59e2ff99':'#3764de';ctx.fillRect(i*6+j*4,244,4,-h)}
       }
       if(n!==3){
        ctx.strokeStyle=j?'#73efff':'#547dff';ctx.lineWidth=3;ctx.stroke();
        ctx.lineTo(480,244);ctx.lineTo(0,244);
        const fill=ctx.createLinearGradient(0,139,0,244);fill.addColorStop(0,'#319aff65');fill.addColorStop(1,'#326cff00');
        ctx.fillStyle=fill;ctx.fill();
       }
      }
     }
     ctx.restore();
    }
    t.needsUpdate=true;
   }
   live[index].update=paint;paint(0);
  });
 }


 // Repeated structural elements share geometry and draw calls.
 function fitOut(){
  const shell=flat(0x7794b5);
  const steel=new T.MeshStandardMaterial({color:0x40516b,metalness:.48,roughness:.41});
  const carbon=flat(0x0b121e),seam=flat(0x1b2c45),ice=flat(0xbdeaff),blue=flat(0x428cff);
  const parts=new Map(),unit=new T.BoxGeometry();
  function beam(mat,x,y,z,w,h,d,angle=0,parent){
   const matrix=new T.Matrix4().makeRotationZ(angle).scale(new T.Vector3(w,h,d)).setPosition(x,y,z);
   if(parent)matrix.premultiply(parent);
   if(!parts.has(mat))parts.set(mat,[]);
   parts.get(mat).push(matrix);
  }
  // The light wells run along the sightline to the map.
  beam(carbon,0,5.015,6.5,13.2,.06,13);
  for(let i=0;i<4;i++){
   const z=1.7+3.2*i;
   beam(seam,0,4.963,z,2.1,.05,3.12);
   beam(carbon,0,4.93,z,1.67,.04,3.06);
   for(const s of [-1,1]){
    beam(steel,s*3.52,4.956,z,4.23,.062,3.07);
    beam(seam,s*3.52,4.908,z,3.91,.042,2.93);
    beam(ice,s*1.22,4.957,z,.094,.035,3.08);
    beam(blue,s*1.34,4.954,z,.018,.036,3.08);
    beam(ice,s*5.31,4.87,z,.062,.025,2.82);
    for(let k=0;k<6;k++)beam(carbon,s*(3.25+k*.11),4.879,z,.055,.024,2.85);
   }
  }
  for(const s of [-1,1]){
   for(const z of [3.3,6.5,9.7,12.65]){
    beam(carbon,s*6.46,2.25,z,.26,3.59,.32);
    beam(shell,s*6.35,2.23,z,.12,3.5,.274);
    beam(steel,s*6.27,2.23,z,.05,3.5,.15);
    beam(ice,s*6.238,2.32,z,.018,2.91,.029);
    beam(shell,s*5.86,4.34,z,1.63,.24,.29,-s*.674);
    beam(carbon,s*5.77,4.24,z,1.51,.06,.18,-s*.674);
    beam(ice,s*5.74,4.205,z,1.29,.02,.055,-s*.674);
    beam(shell,s*3.28,4.792,z,4.03,.15,.28);
    beam(carbon,s*3.28,4.71,z,3.71,.024,.15);
    beam(blue,s*3.28,4.69,z,3.62,.018,.04);
   }
   beam(blue,s*.618,.012,6.5,.016,.009,12.7);
   beam(steel,s*.675,.009,6.5,.051,.01,12.7);
   if(s>0)for(let i=0;i<12;i++)beam(seam,0,.009,i+.5,1.11,.007,.012);
  }
  desk.color.set(0x1c2d43);floor.color.set(0x3a516c);
  if(mats[0xb69976])mats[0xb69976].color.set(0x8097ae);
  for(const z of [3.2,6.25,9.3])for(const x of [-4.94,-2,2,4.94]){
   const p=new T.Matrix4().makeRotationY(x*.069).setPosition(x,0,z-Math.abs(x)*.13);
   const detail=(...args)=>beam(...args,0,p);
   detail(shell,0,.751,.52,2.64,.048,.025);
   detail(blue,0,.722,.526,2.53,.009,.014);
   for(const s of [-1,1]){
    detail(shell,s*1.12,.39,.43,.32,.55,.055);
    detail(carbon,s*1.12,.39,.462,.232,.52,.014);
    detail(ice,s*1.12,.483,.471,.012,.232,.008);
    for(let i=0;i<5;i++)detail(steel,s*1.12,.18+.028*i,.472,.17,.011,.01);
    detail(shell,s*1.358,.758,0,.032,.126,.994);
    detail(blue,s*1.376,.754,0,.007,.013,.88);
    const q=p.clone().multiply(new T.Matrix4().makeRotationY(-s*.18).setPosition(s*.447,1.18,-.12));
    beam(steel,0,0,-.038,.79,.34,.026,0,q);
    beam(blue,0,-.169,-.056,.69,.008,.01,0,q);
    beam(blue,0,-.222,.03,.69,.003,.012,0,q);
   }
  }
  for(const [material,items] of parts){
   const batch=new T.InstancedMesh(unit,material,items.length);
   items.forEach((m,i)=>batch.setMatrixAt(i,m));S.add(batch);
  }
 }
 fitOut();
 // One data source for the wall, the paired instruments and the alert.
 const cyanInk='#59e2ff',royal='#488aff',whiteInk='#f4faff',muted='#a3bfdf',redInk='#ff6677';
 function dial(c,x,y,r,f,color){
  c.save();c.translate(x,y);
  for(let i=0;i<60;i++){
   c.rotate(Math.PI/30);c.fillStyle=i<60*f?color:'#1a3557';
   c.fillRect(-2,-r,4,i%5?10:17);
  }
  c.strokeStyle=color;c.lineWidth=5;c.beginPath();c.arc(0,0,r-24,-1.57,-1.57+6.283*f);c.stroke();
  c.restore();
 }
 function display(t){
  const c=t.image.getContext('2d');
  c.save();c.resetTransform();c.textAlign='left';
  const rect=(x,y,w,h,ink)=>{c.fillStyle=ink;c.fillRect(x,y,w,h)};
  const text=(s,x,y,px,ink=whiteInk,max=742-x)=>{
   c.font='600 '+px+'px "Exo 2",Arial,sans-serif';c.fillStyle=ink;c.fillText(s,x,y,max);
  };
  const curve=(points,color,w=4,base)=>{
   c.beginPath();for(const p of points)c.lineTo(...p);
   c.strokeStyle=color;c.lineWidth=w;c.lineJoin='round';c.stroke();
   if(base){
    c.lineTo(points.at(-1)[0],base);c.lineTo(points[0][0],base);
    const g=c.createLinearGradient(0,Math.min(...points.map(p=>p[1])),0,base);
    g.addColorStop(0,color+'66');g.addColorStop(1,color+'00');c.fillStyle=g;c.fill();
   }
  };
  rect(0,0,768,429,'#020b19');
  for(let x=12;x<768;x+=24)for(let y=10;y<429;y+=24)rect(x,y,2,2,'#163049');
  function head(label,id,color=cyanInk){
   for(let i=0;i<4;i++)rect(693+i*13,48-6*i,7,6+i*6,color);
   for(let i=0;i<61;i++)rect(24+12*i,418,2,i%5?3:8,'#5085aa');
   rect(24,69,720,2,'#294462');rect(24,68,74,4,color);
   text(label,24,49,36,whiteInk,520);text(id,533,47,26,color,138);
  }
  function grid(x,y,w,h){
   for(let j=0;j<=4;j++)rect(x,y+j*h/4,w,2,'#163050');
   for(let j=1;j<8;j++)rect(x+j*w/8,y,1,h,'#122a47');
  }
  return {c,rect,text,curve,head,grid,done(){c.restore();t.needsUpdate=true}};
 }
 const {incident:eventData,warning}=window.deltaMapAlert;
 function fuelScreen({c,rect,text,curve,grid,head},drop){
  const {before,after,minutes,city,number}=eventData;
  const level=drop?after:before;
  head('Уровень топлива',number);
  text(level+' л',22,166,80,whiteInk,255);
  text(city,493,136,35,muted,242);
  if(drop){
   rect(291,105,154,54,'#441d32');
   text('−'+(before-after)+' л',308,145,38,redInk,117);
  }
  grid(31,204,579,139);
  const mid=321,base=344;
  const history=[[31,218],[88,218],[130,216],[202,219],[272,217],[mid,218]];
  const end=drop?[[mid,218],[360,223],[395,243],[433,298],[460,319],[498,327],[610,327]]:[[mid,218],[460,217],[610,218]];
  if(drop){
   rect(mid,203,289,141,'#ff617710');
   c.setLineDash([6,6]);curve([[mid,193],[mid,348]],muted,2);c.setLineDash([]);
  }
  curve(history,cyanInk,5,base);curve(end,drop?redInk:cyanInk,6,base);
  for(const [x,y] of [history.at(-1),end.at(-1)]){
   c.fillStyle='white';c.beginPath();c.arc(x,y,7,0,7);c.fill();
  }
  text(before+' л',637,227,29,cyanInk);
  if(drop)text(after+' л',637,337,29,redInk);
  text('−'+2*minutes+' мин',27,390,25,muted);text('−'+minutes+' мин',276,390,25,muted);
  text('Сейчас',531,390,25,whiteInk);
 }
 function incidentScreen(t,phase){
  const {c,rect,text,curve,head,done}=display(t);
  const {title,number,city,before,after,minutes}=eventData;
  const ok=phase===3,action=phase===2,accent=ok?cyanInk:redInk;
  head(city,number,accent);
  warning(c,55,131,28);
  text(title,105,146,46,whiteInk,634);
  text('−'+(before-after)+' л',21,254,77,redInk,212);
  text('за '+minutes+' минуты',251,247,32,muted,218);
  rect(494,195,2,68,'#36516b');
  text(before+' л',518,242,30,muted,85);
  curve([[613,232],[649,232],[638,221],[649,232],[638,243]],whiteInk,3);
  text(after+' л',662,242,30,whiteInk,81);
  const color=action?'#3067fa':ok?'#0c394a':'#401a30';
  const fill=c.createLinearGradient(24,0,744,0);fill.addColorStop(0,color);fill.addColorStop(1,action?'#1844c6':'#08172a');
  c.beginPath();c.moveTo(24,306);c.lineTo(723,306);c.lineTo(744,327);c.lineTo(744,394);c.lineTo(24,394);c.closePath();
  c.fillStyle=fill;c.fill();rect(24,306,6,88,action?whiteInk:accent);
  text(ok?'Принято в работу':action?'Принять в работу':'Новая тревога',58,365,43);
  if(action){
   c.beginPath();c.moveTo(673,333);c.lineTo(685,376);c.lineTo(695,359);c.lineTo(714,353);c.closePath();
   c.fillStyle='white';c.fill();
  }else if(ok)curve([[665,347],[681,363],[709,334]],accent,7);
  else for(let j=0;j<3;j++)rect(659+18*j,337,9,26,redInk);
  done();
 }
 function fitTerminals(){
  // Recover the station and side from each baked monitor's world position.
  // The reflected monitor has the same material and needs no extra painting.
  const stations=[];
  for(const z of [3.2,6.25,9.3])for(const x of [-4.94,-2,2,4.94]){
   const id=stations.length/2+1;
   for(const s of [-1,1]){
    const center=new T.Vector3(s*.447,1.18,-.12).applyAxisAngle(new T.Vector3(0,1,0),x*.069);
    center.add(new T.Vector3(x,0,z-Math.abs(x)*.13));
    stations.push({id,s,center});
   }
  }
  const terminalUpdates=stations.map(({id,s})=>{
   const serial=2*id+(s>0?1:0);
   return live.find(job=>job.period===950+13*serial||job.period===240+13*serial);
  });
  let alarmFuel=false,fuelUpdate;
  for(const o of S.children){
   const mat=o.material,t=mat?.map;
   if(!o.isInstancedMesh||o.scale.y<0||t?.image?.width!==768||t.image.height!==429)continue;
   const matrix=new T.Matrix4();o.getMatrixAt(0,matrix);
   const p=new T.Vector3().setFromMatrixPosition(matrix);
   const index=stations.findIndex(q=>q.center.distanceTo(p)<.09);
   if(index<0||!terminalUpdates[index])continue;
   const {id,s}=stations[index],special=id===3&&s<0;
   const kind=special?4:(id+Math.floor((id-1)/4)+(s>0?1:0))%4;
   const update=ms=>{
    if(mat===rigDisplay&&mat.userData.incident)return;
    const {c,rect,text,curve,head,grid,done}=display(t);
    const k=ms*.0006+index,serial='D / '+String(id).padStart(2,'0');
    if(special){fuelScreen({c,rect,text,curve,grid,head},alarmFuel);done();return}
    head(['Карта маршрутов','Автопарк','Скорость','Датчики'][kind],serial);
    if(kind===0){
     c.drawImage(screens[0].map.image,728,88,1620,902,8,90,558,311);
     text('В сети',569,157,30,muted);text('1 284',566,227,54);
     text('Транспорт',570,311,29,muted);text('846',567,372,50,cyanInk);
     rect(548,105,2,285,'#294462');
     for(let j=0;j<19;j++)rect(571+j*9,250,6,11,j<13?cyanInk:royal);
    }else if(kind===1){
     dial(c,181,249,143,846/1284,cyanInk);
     text('846',119,260,63);
     text('из 1 284',128,300,26,muted);
     for(let i=0;i<35;i++)rect(377+i*10,232,3,i%5?6:14,muted);
     for(let i=0;i<21;i++)rect(518+i*10,365,6,-14-24*(1+Math.sin(i*.47)),royal);
     text('Транспорт',377,142,36);text('65,9 %',377,193,39,cyanInk);
     rect(377,212,350,10,royal);rect(377,212,231,10,cyanInk);
     text('Оборудование',377,300,35);text('438',377,367,55,royal);
    }else if(kind===2){
     const data=Array.from({length:56},(_,i)=>Math.round(51+17*Math.sin(k+i*.2)+7*Math.cos(i*.51+k)));
     text(data.at(-1)+' км/ч',24,155,60);text('за 30 минут',502,148,31,muted);
     grid(24,186,715,196);
     curve(data.map((v,i)=>[24+i*13,382-data.slice(Math.max(0,i-8),i+1).reduce((a,b)=>a+b)/Math.min(i+1,9)*2.52]),royal,4);
     text('Средняя',330,147,24,royal);rect(303,136,18,4,royal);
     curve(data.map((v,i)=>[24+i*13,382-v*2.52]),cyanInk,5,382);
    }else if(kind===3){
     text('2 434',24,164,72);text('На связи',245,159,36,cyanInk);
     grid(24,207,714,178);
     for(let i=0;i<12;i++)for(let j=0;j<4;j++)rect(523+i*18,105+j*18,12,12,(i*3+j)%7?royal:cyanInk);
     for(let i=0;i<42;i++)rect(24+i*17,385,11,-94-42*Math.sin(i*.27+k)-20*Math.cos(i*2.7),i>34?cyanInk:royal);
    }
    done();
   };
   const job=terminalUpdates[index];job.update=update;
   job.period=kind===2||kind===3?1080+index*17:60000;
   if(special)fuelUpdate=update;
   if(mat===rigDisplay)mat.userData.restore=()=>update(performance.now());
   update(0);
  }
  return x=>{
   const active=x>=.096;
   if(active!==alarmFuel){alarmFuel=active;fuelUpdate?.(0)}
  };
 }
 instrumentWall();
 const syncFuel=fitTerminals();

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
 // Position the signal in the national map's 3072 x 1024 coordinates.
 const {alarmAt,fuelCard}=window.deltaMapAlert;
 const [,kx,ky]=hubs[8];
 const unit=12.96/3072;
 const alarm=new T.Group();
 alarm.position.set((kx-1536)*unit,2.67+(512-ky)*4.36/1024,.25);
 S.add(alarm);
 function layer(geometry,color,order){
  const item=new T.Mesh(geometry,new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,toneMapped:false}));
  item.renderOrder=order;alarm.add(item);return item;
 }
 const lamp=layer(new T.CircleGeometry(14*unit,36),'#ff3547',7);
 const rim=layer(new T.RingGeometry(14*unit,17*unit,36),'#ffe3de',7);
 const pulses=[0,1].map(()=>layer(new T.RingGeometry(.94,1,64),'#ff5262',6));
 const card=layer(new T.PlaneGeometry(560*unit,184*unit),'#ffffff',8);
 const artwork=new T.CanvasTexture(fuelCard());
 artwork.colorSpace=T.SRGBColorSpace;
 card.material.map=artwork;
 function showAlarm(x){
  alarm.visible=x>.096&&x<.375;
  if(!alarm.visible)return;
  const {signal,card:alpha,waves}=alarmAt(x);
  lamp.material.opacity=rim.material.opacity=signal;
  pulses.forEach((ring,i)=>{
   const u=waves[i];
   ring.visible=u>0&&u<1;
   if(!ring.visible)return;
   ring.scale.setScalar((18+76*u)*unit);
   ring.material.opacity=(1-u)*signal;
  });
  const narrow=C.aspect<.8;
  const scale=narrow?Math.min(1.34,C.aspect*2.7):1;
  card.scale.setScalar(scale);
  card.position.set((narrow?-95:-226)*unit,-(76+92*scale+16*(1-alpha))*unit,.003);
  card.material.opacity=Math.min(1,alpha*1.6)*(narrow?1-smooth((x-.243)/.023):1);
 }
 const smooth=x=>{x=clamp01(x);return x*x*x*(x*(x*6-15)+10)};
 const segment=(x,a,b)=>clamp01((x-a)/(b-a));
 const phase=x=>x<approachEnd?'map':x<overviewEnd?'overview':x<faceEnd?'face':x<eyeEnd?'pupil':'space';
 // Share tangents at each shot, so map, turn and approach are one continuous move.
 const response=headRig.response={};
 function respond(x){
  const step=(a,b)=>smooth(segment(x,a,b));
  const weight=step(.36,.44)*(1-step(.582,.632));
  const reach=step(.446,.489);
  const click=step(.49,.497)*(1-step(.501,.509));
  response.weight=weight;
  response.lean=.043*step(.413,.49)*(1-step(.516,.599));
  response.yaw=.32*step(.39,.454)-.28*step(.512,.58);
  response.nod=-.12-.1*step(.448,.478)+.19*step(.505,.539)-.087*step(.54,.56);
  response.click=click;
  response.dx=.032*reach;
  response.dz=-.023*reach;
  syncFuel(x);drawIncident(x);
 }
 // Redraw only on state changes. The terminal's normal refresh resumes on rewind.
 function drawIncident(x){
  const phase=x<.12?0:x<.445?1:x<.497?2:3;
  const data=rigDisplay.userData;
  if((data.incident||0)===phase)return;
  data.incident=phase;
  if(!phase){rigDisplay.userData.restore();return;}
  incidentScreen(rigDisplay.map,phase);
 }

 const lead=actors.filter(a=>a.id===3);
 function refinePerformance(x,now){
  const k=now*.001;
  if(locks)locks.visible=x>.455&&x<.755;
  const settle=1-smooth(segment(x,.59,.69));
  const focus=smooth(segment(x,.51,.605)),breath=.0016*Math.sin(k*1.35+.3*Math.sin(k*.7));
  const beat=(k+.26*Math.sin(k*.91))%4.36;
  const shut=smooth(segment(beat,0,.079))*(1-smooth(segment(beat,.094,.24)))*(1-smooth(segment(x,.573,.617)));
  for(const a of lead){
   const state=a.state.value;
   state.x=(state.x*(1-focus)+focus*(.064+.019*Math.sin(k*1.2)))*settle;
   state.y=(state.y*(1-focus)+focus*(-.042+.011*Math.sin(k*1.43)))*settle;
   state.z=breath*settle;
   state.w=shut;
   // The eyes acquire the alarm before the head follows. Keep a little
   // reading motion until the camera is inside the near eye's focus range.
   const glance=smooth(segment(x,.347,.381))*(1-smooth(segment(x,.516,.572)));
   const scan=.00042*Math.tanh(5*Math.sin(1.86*k+.41*Math.sin(2.2*k)));
   a.hands.value.z=(.00134*glance+scan)*settle*(1-shut);
   state.y-=.024*Math.sin(Math.PI*segment(x,.49,.551))**2;
   state.x+=.018*glance*Math.sin(k*1.13);

   a.hands.value.x*=settle;
   a.hands.value.y=(a.hands.value.y+.00073*Math.sin(Math.PI*segment(x,.376,.492)))*settle;
  }
  const life=lead[0].state.value;
  headRig.closure.value=shut;
  const h=headsetGroup;
  if(locks)locks.material.opacity=.68*smooth(segment(x,.46,.575))*(1-smooth(segment(x,.707,.746)));
  h.rotation.set(life.y,-life.x,0,'YXZ');
  // Same transform order as the skinned mesh: breathe and lean before rotating.
  h.position.set(0,life.z-1.255,-.021-life.z*.62-response.lean).applyEuler(h.rotation);
  h.position.y+=1.255;
  h.position.z+=.021;
 }
 const face=dolly(0);
 // Sweep fine locks over the actual scalp grid. Shared head transform keeps
 // the silhouette and the headset registered during the operator's turn.
 function groom(){
  const scalp=headsetGroup.children.find(o=>o.geometry?.parameters?.widthSegments===130);
  if(!scalp)return;
  scalp.material.side=T.DoubleSide;
  scalp.material.needsUpdate=true;
  const pos=scalp.geometry.attributes.position;
  // Close the visible underside of the swept fringe on the far temple.
  const lining=scalp.geometry.clone(),inner=lining.attributes.position;
  for(let i=0;i<inner.count;i++){
   const j=Math.floor(i/131),k=i%131;
   const source=Math.max(j,22)*131+Math.max(14,Math.min(116,k));
   const depth=T.MathUtils.smoothstep(32-j,0,10);
   inner.setXYZ(i,pos.getX(source)*.986,pos.getY(source)-.002-.014*depth,pos.getZ(source)+.002+.016*depth);
  }
  const cap=mesh(headsetGroup,lining,new T.MeshBasicMaterial({color:0x160f0c,side:T.DoubleSide}),0,0,0);
  cap.userData.moving=true;
  let seed=391;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const at=(u,v)=>{
   u=Math.min(129.999,Math.max(0,u));v=Math.min(89.999,Math.max(0,v));
   const i=Math.floor(u)+131*Math.floor(v);
   const get=n=>new T.Vector3().fromBufferAttribute(pos,n);
   return get(i).lerp(get(i+1),u%1).lerp(get(i+131).lerp(get(i+132),u%1),v%1);
  };
  const xyz=[],rgb=[],idx=[];
  for(let j=0;j<1850;j++){
   const u=15+100*rnd(),edge=(u-65)/50;
   const start=j<720?19+rnd()*8:23+51*rnd();
   const length=11+rnd()*24,wind=9+2*Math.sin(u*.15)+edge*3+rnd()*3;
   const stray=j%23===0,volume=(stray?.0037:.00135)*(.5+rnd());
   const tone=new T.Color([0x211917,0x382823,0x483633,0x171314,0x312321,0x1e1715][j%6]);
   const width=.00011+rnd()*.00015;
   for(let i=0;i<=9;i++){
    const t=i/9,lift=Math.sin(Math.PI*t),v=start+t*length;
    const a=u+wind*t+2.6*lift+lift*Math.sin(.31*u+.1*v)*.65;
    const pt=at(a,v),right=at(a+.4,v).sub(pt).normalize();
    const out=at(a,v+.4).sub(pt).cross(right).normalize();
    if(out.y<0)out.negate();
    pt.addScaledVector(out,volume*lift-.00029);
    const n=xyz.length/3,lit=.49+lift*(.67+.26*Math.cos(.26*v+u*.06));
    for(const dir of [-1,1]){
     xyz.push(...pt.clone().addScaledVector(right,dir*width*(1-.91*t)).toArray());
     rgb.push(tone.r*lit,tone.g*lit,tone.b*lit,Math.min(.44,lift*.8)*(.46+.54*lift));
    }
    if(i)idx.push(n-2,n-1,n,n-1,n+1,n);
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,4));geo.setIndex(idx);
  const locks=mesh(headsetGroup,geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.68,depthWrite:false,forceSinglePass:true}),0,0,0);
  locks.renderOrder=3;locks.userData.moving=true;
  return locks;
 }
 const locks=groom();
 if(lashMesh){
  // Upper lid samples in head-local millimetres: x, height, depth, blink travel.
  const lid=[[23,1.55,-110.1,2.7],[25,2.36,-111.15,4.6],[27,2.94,-112.1,5.9],
   [29,3.38,-112.85,7.15],[31,3.53,-113.24,7.27],[33,3.56,-113.5,7.2],
   [35,3.49,-113.46,7],[37,3.22,-112.8,6.85],[39,2.91,-111.93,6.36],
   [41,2.53,-110.94,5.32],[43,2.01,-109.94,4.1],[45,1.65,-108.95,2.54]];
  const edge=new T.CatmullRomCurve3(lid.map(([x,y,z])=>new T.Vector3(x,y,z)));
  const points=[],tangents=[],attrs=[],indices=[];
  let seed=9421;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(const side of [-1,1]){
   for(let j=0;j<42;j++){
    const center=(j+.28+.44*rand())/42;
    const spread=.03+.39*center+.15*(rand()-.5);
    const count=2+Math.floor(rand()*3);
    for(let i=0;i<count;i++){
     const off=(i-(count-1)*.5)*.008;
     const u=T.MathUtils.clamp(center+off+.006*(rand()-.5),0,.999);
     const root=edge.getPoint(u),k=Math.floor(u*11);
     const drop=T.MathUtils.lerp(lid[k][3],lid[k+1][3],u*11-k);
     const fullness=Math.pow(Math.sin(Math.PI*u),.58);
     const length=(.92+2.09*fullness+.53*u)*(.65+.43*rand());
     const curl=.39+.25*rand(),fan=spread-5*off+.17*(rand()-.5);
     const width=.032+.029*rand(),shade=(.58+.27*rand())*(.45+.55*fullness);
     const rise=.27*(rand()-.5);
     const curve=t=>new T.Vector3(
      side*(root.x+length*t*(fan+.07*t)),
      1400+root.y+rise+length*t*(curl*t-.165),
      root.z+.095-length*t*(1-.18*t)
     ).multiplyScalar(.001);
     for(let step=0;step<=8;step++){
      const t=step/8,p=curve(t),tan=curve(t+.01).sub(curve(t-.01)).normalize(),n=points.length/3;
      for(const sign of [-1,1]){
       points.push(...p.toArray());tangents.push(...tan.toArray());
       attrs.push(sign,width*.001*(1-.94*t*t),shade*(1-smooth(segment(t,.42,1))),-.001*drop);
      }
      if(step)indices.push(n-2,n-1,n,n-1,n+1,n);
     }
    }
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('along',new T.Float32BufferAttribute(tangents,3));
  geo.setAttribute('fiber',new T.Float32BufferAttribute(attrs,4));geo.setIndex(indices);
  // Maintain subpixel coverage through the zoom and feather the tips.
  const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   uniforms:{closure:headRig.closure,viewport:{value:new T.Vector2()}},
   vertexShader:`
    attribute vec3 along;
    attribute vec4 fiber;
    uniform vec2 viewport;
    uniform float closure;
    varying vec2 stroke;
    void main(){
     vec3 p=position+vec3(0.,1.,.31)*fiber.w*closure;
     vec4 mv=modelViewMatrix*vec4(p,1.);
     vec4 clip=projectionMatrix*mv;
     vec3 dir=mat3(modelViewMatrix)*along;
     vec2 tangent=dir.xy-dir.z*mv.xy/mv.z;
     vec2 perp=normalize(vec2(-tangent.y,tangent.x)+vec2(1e-8));
     float radius=fiber.y*projectionMatrix[1][1]*viewport.y*.5/max(.0001,clip.w);
     float extent=radius+1.1;
     clip.xy+=perp*fiber.x*extent*2.*clip.w/viewport;
     stroke=vec2(fiber.x,fiber.z*radius/extent);
     gl_Position=clip;
    }`,
   fragmentShader:`
    varying vec2 stroke;
    void main(){
     float opacity=stroke.y*exp(-3.2*stroke.x*stroke.x);
     gl_FragColor=vec4(.012,.006,.004,opacity);
    }`
  });
  lashMesh.geometry.dispose();lashMesh.material.dispose();
  lashMesh.geometry=geo;lashMesh.material=mat;
  lashMesh.onBeforeRender=renderer=>renderer.getDrawingBufferSize(mat.uniforms.viewport.value);
 }
 // Keep the scanned scalp, eyelashes and microphone tip on the original rig.
 function fitHeadphones(h){
  const casing=flat(0x171d28),trim=flat(0x445065);
  const band=new T.MeshStandardMaterial({color:0x263344,roughness:.65,metalness:.18});
  const rubber=new T.MeshStandardMaterial({color:0x22232b,roughness:.92});
  for(const item of h.children.slice()){
   const type=item.geometry?.type;
   if(type==='CylinderGeometry'||type==='TorusGeometry'||type==='TubeGeometry'||
      (type==='BoxGeometry'&&Math.abs(item.position.x)>.07))h.remove(item);
  }
  // The crown sits at 1.512 m. Bend a flat padded strap around the temples.
  const contour=[[.103,1.399],[.101,1.434],[.094,1.467],[.08,1.495],[.055,1.514],[.027,1.522]];
  const path=new T.CatmullRomCurve3([...contour.map(([x,y])=>[-x,y]),[0,1.524],...contour.slice().reverse()].map(([x,y])=>new T.Vector3(x,y,.002)));
  function ribbon(from,to,height,offset,width,mat){
   const verts=[],tri=[];
   for(let i=0;i<=72;i++){
    const u=from+(to-from)*i/72,p=path.getPoint(u),t=path.getTangent(u);
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     const d=offset+height*a;
     verts.push(p.x-t.y*d,p.y+t.x*d,p.z+b*width);
    }
    if(i)for(let k=0;k<4;k++){
     const a=4*i+k,b=4*i+(k+1)%4;
     tri.push(a-4,b-4,a,a,b-4,b);
    }
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(tri);g.computeVertexNormals();
   mat.side=T.DoubleSide;mesh(h,g,mat,0,0,0);
  }
  ribbon(0,1,.0032,0,.012,casing);
  ribbon(.055,.945,.0012,.0033,.009,band);
  ribbon(.26,.74,.004,-.0067,.0124,rubber);
  for(const side of [-1,1]){
   const cup=group(h,side*.098,1.371,.002);
   function shell(x,r,d,material){
    const o=mesh(cup,new T.CylinderGeometry(r,r,d,56),material,x*side,0,0);
    o.rotation.z=Math.PI/2;o.scale.x=.83;
   }
   // Oval ear cushion surrounds the ear. Its inner opening clears the pinna.
   const pad=mesh(cup,new T.TorusGeometry(.035,.010,16,64),rubber,-side*.006,0,0);
   pad.rotation.y=Math.PI/2;pad.scale.x=.85;
   shell(.002,.042,.012,casing);
   shell(.009,.039,.004,trim);
   shell(.012,.036,.005,band);
   shell(.015,.031,.003,casing);
   box(h,side*.103,1.418,.002,.013,.046,.023,band,.005);
   box(h,side*.111,1.422,.002,.004,.03,.014,trim,.0015);
   box(h,side*.114,1.414,.002,.002,.006,.003,flat(0x91ceff));
  }
  const boom=new T.CatmullRomCurve3([[-.109,1.36,-.022],[-.103,1.329,-.075],[-.067,1.315,-.119],[-.041,1.325,-.139]].map(p=>new T.Vector3(...p)));
  mesh(h,new T.TubeGeometry(boom,36,.0024,10),trim,0,0,0);
 }
 fitHeadphones(headsetGroup);
 // Recess the support beneath each channel selector, including its floor reflection.
 for(const batch of S.children){
  if(!batch.isInstancedMesh)continue;
  if(batch.geometry!==geos[[.156,.041,.092,.008]])continue;
  const m=new T.Matrix4(),shift=new T.Matrix4().makeTranslation(0,-.004,-.026);
  for(let i=0;i<batch.count;i++){
   batch.getMatrixAt(i,m);batch.setMatrixAt(i,m.multiply(shift));
  }
  batch.instanceMatrix.needsUpdate=true;
 }

 function track(aspect){
  const map=aspect<.8?[0,2.68,5.05,0,.005]:[0,2.69,4.35,0,.005];
  // Round the headset on the near side and approach the eye without crossing the nose.
  const narrow=aspect<.8;
  const knots=[0,.14,approachEnd,.321,.383,.438,.478,.52,.545,.577,.61,.632,faceEnd];
  const points=[enter,[0,2.46,7.05,0,.008],map,[-.42,2.60,4.16,-.65,-.072],
   [-.24,2.19,4.88,-1.13,-.25],[1.41,1.88,4.87,-.57,-.36],
   [2.448,1.592,4.16,narrow?-.012:.142,-.327],
   [2.585,1.465,narrow?4.128:3.966,narrow?.135:.35,-.291],
   [2.78,1.44,3.816,narrow?.76:.92,-.244],
   [2.74,1.405,3.486,1.84,-.128],
   [2.565,1.455,3.342,2.18,-.147],[2.425,1.449,3.366,2.294,-.17],face];
  for(let i=1;i<points.length;i++){
   points[i]=points[i].slice();
   const a=points[i-1][3],v=points[i][3]-a;
   points[i][3]=a+Math.atan2(Math.sin(v),Math.cos(v));
  }
  const slopes=points.map((pose,i)=>pose.map((v,j)=>{
   if(i===0)return 0;
   if(i===points.length-1)return (dolly(.0001)[j]-v)*.87/(.0001*(eyeEnd-faceEnd));
   const a=(v-points[i-1][j])/(knots[i]-knots[i-1]),b=(points[i+1][j]-v)/(knots[i+1]-knots[i]);
   // Carry momentum across each change of direction, including the wall turn.
   const tangent=(a*(knots[i+1]-knots[i])+b*(knots[i]-knots[i-1]))/(knots[i+1]-knots[i-1]);
   const monotone=a*b>0?2*a*b/(a+b):0;
   return i===2&&j===3?-2.2:.78*tangent+.22*monotone;
  }));
  function sample(x){
   let i=0;while(i<knots.length-2&&x>knots[i+1])i++;
   const h=knots[i+1]-knots[i],t=segment(x,knots[i],knots[i+1]),t2=t*t,t3=t2*t;
   return points[i].map((v,j)=>(2*t3-3*t2+1)*v+(t3-2*t2+t)*h*slopes[i][j]+(-2*t3+3*t2)*points[i+1][j]+(t3-t2)*h*slopes[i+1][j]);
  }
  // Bake a symmetric spatial filter once per aspect ratio. Its radius falls
  // to zero at both ends, preserving the exact eye position and tangent.
  const steps=650;
  const samples=Array.from({length:steps+1},(_,i)=>sample(faceEnd*i/steps));
  const keys=samples.map((pose,i)=>{
   const u=i/steps;
   const radius=Math.min(i,steps-i,(42-12*smooth(segment(u,.61,.8)))*smooth((1-u)/.095));
   if(radius<2)return pose;
   const result=[0,0,0,0,0];
   let total=0;
   for(let j=-Math.floor(radius);j<=radius;j++){
    const weight=1+Math.cos(Math.PI*j/radius);
    total+=weight;
    for(let k=0;k<5;k++)result[k]+=weight*samples[i+j][k];
   }
   return result.map(v=>v/total);
  });
  return x=>{
   const f=segment(x,0,faceEnd)*steps,i=Math.min(steps-1,Math.floor(f));
   return keys[i].map((v,j)=>T.MathUtils.lerp(v,keys[i+1][j],f-i));
  };
 }
 let evaluatePose=track(C.aspect),poseAspect=C.aspect,velocity=0;
 function poseAt(x){if(poseAspect!==C.aspect){poseAspect=C.aspect;evaluatePose=track(poseAspect)}return evaluatePose(x)}
 function eyeFlight(now,dt){
  if(dive>=.95){macro(now,dt);return}
  v=dolly(dive);
  C.position.set(...v);
  C.rotation.set(v[4],v[3],0,'YXZ');
  const d=C.position.distanceTo(pupil);
  C.near=Math.min(.025,d*.12);
  C.zoom=1+9*ease((dive-.55)/.45)*Math.max(1,C.aspect/1.8);
 C.updateProjectionMatrix();C.updateMatrixWorld()
 let center=pupil.clone().project(C)
 R.getDrawingBufferSize(uni.resolution.value)
 let {x:w,y:hgt}=uni.resolution.value
 uni.origin.value.set((center.x+1)*w/2,(center.y+1)*hgt/2)
 uni.radius.value=.00594*hgt*C.projectionMatrix.elements[5]/(2*d)
 uni.fade.value=ease((dive-.32)/.135)
 uni.progress.value=ease((dive-.47)/.48)
 shoot()
 if(dive>.32){
  if(target.width!==w||target.height!==hgt)target.setSize(w,hgt)
  spaceTime+=dt*.001;uni.time.value=spaceTime
  lens.aspect=C.aspect;lens.position.z=5-uni.progress.value*16-Math.min(spaceTime*.38,12)
  lookOffset.lerp(skyOffset,1-Math.exp(-dt*.002));lens.position.x=lookOffset.x*1.45*uni.progress.value;lens.position.y=lookOffset.y*1.15*uni.progress.value;lens.rotation.z=spaceTime*.014;lens.updateProjectionMatrix()
  R.setRenderTarget(target);R.render(sky,lens);R.setRenderTarget(null);R.autoClear=false;R.render(portal,ortho);R.autoClear=true
 }
}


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
 const caspian=globeFrame(43.2,50.4,0),wideGlobe=globeFrame(23,26,-.13);
 function makeWorld(){
  const blank=new T.DataTexture(new Uint8Array([9,30,51,255]),1,1);
  blank.needsUpdate=true;
  const maps={surface:{value:blank},tile:{value:blank},clouds:{value:blank}};
  const loaded={surface:false,tile:false,clouds:false};
  const u={...maps,sea:uniform.sea,detail:{value:0},cloudDepth:{value:0},groundHaze:{value:0},light:{value:new T.Vector3(-.44,.40,.77).normalize()}};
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
    tex.needsUpdate=true;maps[name].value=tex;loaded[name]=true;warmTexture(tex);
   },undefined,()=>{document.documentElement.dataset['deltaEarth'+name]='unavailable';});
  }
  const vertex=`
   varying vec2 uv0;varying vec3 n0,v0;
   void main(){uv0=uv;vec4 p=modelViewMatrix*vec4(position,1.);n0=normalMatrix*normal;v0=-p.xyz;gl_Position=projectionMatrix*p;}
  `;
  const rock=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:`
   varying vec2 uv0;varying vec3 n0,v0;
   uniform sampler2D surface,tile,clouds,sea;
   uniform vec3 light;
   uniform float detail,cloudDepth,groundHaze;
   void main(){
    vec3 n=normalize(n0),v=normalize(v0);
    vec3 globe=texture2D(surface,uv0).rgb;
    // Tile bounds from the original equirectangular image: 37–65 E and 34–54 N.
    vec2 area=(uv0-vec2(217./360.,124./180.))/vec2(28./360.,20./180.);
    float edge=min(min(area.x,1.-area.x),min(area.y,1.-area.y));
    if(edge>0. && detail>0.)globe=mix(globe,texture2D(tile,area).rgb,detail*smoothstep(.005,.145,edge));
    float day=dot(n,light), lit=smoothstep(-.12,.29,day);
    float diffuse=.57+.44*pow(max(day,0.),.65);
    vec3 alb=pow(max(globe,vec3(.001)),vec3(1.09));
    float ocean=(1.-smoothstep(.06,.20,globe.r))*smoothstep(.009,.17,globe.b-globe.r);
    float water=pow(max(0.,dot(n,normalize(light+v))),56.)*ocean*.14;
    if(cloudDepth>.001){
     float cover=smoothstep(.20,.79,texture2D(clouds,uv0+vec2(.008,-.009)).r);
     float shade=smoothstep(.23,.71,texture2D(clouds,uv0+vec2(.011,-.011)).r);
     alb=mix(alb*(1.-shade*.16*cloudDepth),vec3(.93,.96,1.),cover*cloudDepth*.84);
     water*=1.-cover*.83;
    }
    vec3 col=alb*(.093+lit*diffuse)+water*vec3(.82,.91,1.);
    float rim=pow(1.-clamp(dot(n,v),0.,1.),3.8);
    col+=vec3(.12,.37,.79)*rim*(.12+.85*lit);
    col+=vec3(.38,.60,.82)*pow(rim,3.)*lit;
    col+=vec3(.02,.065,.16)*ocean*lit*(1.-groundHaze);
    // Keep sea detail anchored to the same geographic coordinates on descent.
    if(groundHaze>.001){
     vec2 seaUV=(uv0-vec2(.64,.74))*vec2(740.,510.);
     mat2 rot=mat2(.8,.6,-.6,.8);
     vec3 swell=texture2D(sea,rot*seaUV+.43).rgb;
     vec3 ripples=texture2D(sea,seaUV*3.1+.19).rgb;
     vec3 coast=vec3(.02,.104,.204)+swell*.48+ripples*.24;
     col=mix(col,coast,groundHaze*.93);
    }
    gl_FragColor=vec4(col,1.);
   }`,toneMapped:false});
  const air=new T.ShaderMaterial({uniforms:{light:u.light,strength:{value:1}},vertexShader:vertex,fragmentShader:`
   varying vec3 n0,v0;
   uniform vec3 light;uniform float strength;
   void main(){
    vec3 n=normalize(n0),v=normalize(v0);
    float g=abs(dot(n,v)), daylight=smoothstep(-.33,.58,dot(n,light));
    float rim=smoothstep(.01,.29,g)*smoothstep(.14,.29,g);
    gl_FragColor=vec4(vec3(.24,.57,1.),strength*rim*(.09+.78*daylight));
   }`,side:T.BackSide,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending});
  const geo=new T.SphereGeometry(1,160,112);
  const body=new T.Mesh(geo,rock),halo=new T.Mesh(geo,air),group=new T.Group();
  body.name='delta-world-sphere';halo.name='delta-world-atmosphere';
  halo.renderOrder=11;halo.scale.setScalar(1.046);
  group.add(body,halo);lens.add(group);if(lens.parent!==sky)sky.add(lens);
  group.visible=false;
  return {group,body,halo,u,loaded};
 }
 // Smooth monotonic interpolation in log-altitude keeps the descent continuous
 // and gives the full globe a readable beat before the last push to the coast.
 // A single log-distance track from inside the pupil down to the sea.
 const bridgeJoin=.949,orbitStart=.760,descentSlope=13.6*(bridgeJoin-orbitStart)/.099;
 const approachKeys=[[0,52],[.12,24],[.24,10.6],[.38,5.25],[.48,3.55],[.58,2.28],[.66,1.26],[.735,.56],[.815,.188],[.895,.049],[.96,.012],[1,.0042]];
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
  if(!worldBody){
   worldBody=makeWorld();
   windows.land=worldBody.u.surface;windows.cloudLayer=worldBody.u.clouds;
  }
  windows.drift.value=.008*Math.sin(performance.now()*.00017)+x*.018;
  if(x<orbitStart){worldBody.group.visible=false;return;}
  const {group,body,halo,u,loaded}=worldBody;
  if(!loaded.surface){group.visible=false;return;}
  if(!planetSignal){planetSignal=true;parent.postMessage({type:'delta-center-planet-ready'},location.origin);}
  const t=segment(x,orbitStart,bridgeJoin),portrait=C.aspect<.8;
  // Match framing across aspect ratios before handing over to the water shot.
  const finalCrop=1-smooth(segment(t,.89,1))*(1-Math.min(1,1.85/Math.max(1,C.aspect)));
  const alt=orbitalAltitude(t)*(portrait?1+Math.min(1.8,.72/C.aspect-.44)*(1-smooth(segment(t,.59,.88))):1)*finalCrop;
  const turn=smooth(segment(t,.24,.81));
  const drift=smooth(segment(t,.06,.42))*(1-smooth(segment(t,.43,.78)))*(portrait?.026:.086);
  group.visible=true;
  group.position.set(drift*(1+alt),-.48*drift*(1+alt),-1-alt);
  body.quaternion.copy(wideGlobe).slerp(caspian,turn);
  halo.quaternion.copy(body.quaternion);
  u.detail.value=loaded.tile?smooth(segment(t,.78,.89)):0;
  u.cloudDepth.value=loaded.clouds?.92*(1-smooth(segment(t,.74,.96))):0;
  u.groundHaze.value=uniform.sea.value?smooth(segment(t,.922,1)):0;
  u.light.value.set(-.87+.81*turn,.36-.15*turn,.21+.71*turn).normalize();
  halo.material.uniforms.strength.value=1-smooth(segment(t,.63,.83));
  halo.visible=t<.88;
  document.documentElement.dataset.deltaEarthPhase=t<.65?'approach':t<.90?'orbit':'caspian';
 }
 // Map coordinates in metres. The five 74 x 222 m survey strips overlap
 // only on scrub at their boundaries. No industry is scaled to its viewport.
 const routeSplit=()=>innerWidth<=767?.365:.413;
 const driveLength=1094,finalRun=102;
 const bridgeScene=new T.Scene(),satelliteFrame=new T.WebGLRenderTarget(1,1);
 // Upload at most one incoming map per animation frame before the road
 // comes into view. Keep the original mipmaps and every source pixel.
 const uploads=[];
 function warmTexture(texture){
  if(!R.initTexture||!texture.image?.decode)return;
  texture.image.decode().then(()=>uploads.push(texture)).catch(()=>{});
 }
 const satelliteSize=new T.Vector2(),cameraXY={value:new T.Vector2()};
 const globeImage={value:satelliteFrame.texture},zoom={value:1},ratio={value:1};
 const uniform={cameraXY,globeImage,zoom,ratio};
 const files=['route/0','route/5','delta-route/caspian-water-v22','delta-route/shore-landing-v23','route/1','route/2','route/3','route/4'];
 const slots=['port','verge','sea','shore','works','crops','power','farm'];
 let started=false,revision=0,paintKey='',globeKey='';
 for(const slot of slots)uniform[slot]={value:null};
 function prepareLandscape(){
  if(started)return;
  started=true;
  const loader=new T.TextureLoader();
  files.forEach((name,i)=>{
   const request=(attempt=0)=>loader.load(new URL('assets/'+name+'.webp',location.href).href,tex=>{
    tex.minFilter=T.LinearMipmapLinearFilter;
    tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping;
    uniform[slots[i]].value=tex;warmTexture(tex);
    revision++;
    document.documentElement.dataset.routeTextures=String(revision);
   },undefined,()=>{if(attempt<2)setTimeout(()=>request(attempt+1),500*(attempt+1));else parent.postMessage({type:"delta-center-unavailable"},location.origin)});
   request();
  });
 }
 screen(bridgeScene,`
  varying vec2 coord;
  uniform vec2 resolution,cameraXY;
  uniform float zoom,ratio;
  uniform sampler2D globeImage,port,works,crops,power,farm,verge,sea,shore;
  float hash(vec2 p){return fract(sin(dot(mod(p,vec2(901.,797.)),vec2(123.4,456.7)))*43758.5453);}
  float grain(vec2 p){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  float ink(float x,float width,float px){return 1.-smoothstep(max(0.,width-px),width+px,abs(x));}
  vec3 water(vec2 p){
    vec3 wide=texture2D(globeImage,.5+(coord-.5)*ratio).rgb;
    float depth=smoothstep(.02,.85,log2(max(1.,1./ratio))*.28);
    if(depth<=0.)return wide;
    vec2 uv=p/78.;
    vec3 detail=texture2D(sea,uv).rgb*.74+texture2D(sea,mat2(.76,.65,-.65,.76)*uv*1.41).rgb*.26;
    vec3 swell=texture2D(sea,uv*.071).rgb*.63+texture2D(sea,uv*.018+.32).rgb*.37;
    float low=grain(p*.0025+grain(p*.006)*.38);
    vec3 shoal=vec3(.018,.138,.212)+swell*.48+vec3(.043,.115,.10)*low;
    vec3 ocean=mix(wide,shoal,depth);
    return mix(ocean,detail*vec3(1.02,1.05,.94),smoothstep(.09,.92,zoom));
  }
  vec3 terrain(vec2 p){
    float x=p.x,y=p.y;
    float grit=grain(p*.9),wrinkle=grain(p*.21);
    float edge=(grit-.5)*.86+(wrinkle-.5)*1.6;
    if(y<40.)return water(p);
    if(x<0.){
     float u=1.+(x+7.)/74.;
     float d=y-40.;
     if(d<93.){
      vec3 a=texture2D(port,vec2(u,1.-d/222.)).rgb;
      float wet=smoothstep(.03,.13,min(a.b,a.g)-a.r);
      // The textured sea continues around the actual vessel and rocks.
      float openSea=1.-smoothstep(1.,8.,d);
      float side=smoothstep(.82,.995,u)*(1.-smoothstep(54.,79.,d));
      return mix(a,water(p),max(openSea,wet*max(side,1.-smoothstep(0.,8.,d))));
     }
     // Each cut follows a gravel drainage verge, with a different
     // irregular edge across the width of the land. No crossfade.
     float b=floor((d-2.+edge)/218.);
     vec2 uv=vec2(u,1.-(d-218.*b)/222.);
     if(b<.5)return texture2D(port,uv).rgb;
     if(b<1.5)return texture2D(works,uv).rgb;
     if(b<2.5)return texture2D(crops,uv).rgb;
     if(b<3.5)return texture2D(power,uv).rgb;
     if(d<1092.+edge)return texture2D(farm,uv).rgb;
    }
    if(y<137.+edge){
      vec3 a=texture2D(shore,vec2(.55+(x-7.)/167.,.51-(y-120.)/84.)).rgb;
      float coast=smoothstep(103.,118.,y);
      return mix(water(p),a,coast);
    }
    // Quiet side: alternating runs of hardstand, pasture and gravel.
    float t=(y-137.)/222.;
    if(y>803.)t=3.+.84*sin((y-803.)*.0098);
    t+=.048*(grain(p*.083)-.5);
    vec2 uv=vec2((abs(x)-7.)/74.+.045*sin(t*4.1),1.-t);
    vec3 land=texture2D(verge,uv).rgb;
    return land;
  }
  void main(){
   vec2 p=cameraXY+vec2(coord.x-.5,.5-coord.y)*resolution/zoom;
   float x=abs(p.x),y=p.y,px=.68/zoom;
   vec3 col=terrain(p);
   float abutment=smoothstep(121.-px,121.+px,y);
   float shadow=ink(p.x-2.7,7.9,1.25+px);
   float pier=ink(mod(y+16.,32.)-16.,1.,.6+px);
   float visible=smoothstep(.22,3.1,14.*zoom)*smoothstep(1.,1.55,1./ratio);
   col*=1.-shadow*(.30+.19*pier)*(1.-abutment)*visible;
   if(x<10.+px){
    float speck=grain(p*4.)-.5;
    float rim=1.-smoothstep(7.5,9.3,x+(grain(p*1.7)-.5)*.85);
    vec3 shoulder=vec3(.41,.38,.33)+speck*.22;
    col=mix(col,shoulder,abutment*rim*.76);
    float deck=ink(x,7.,px)*visible;
    float lines=smoothstep(.42,2.,zoom);
    float tyre=ink(abs(x-3.3)-.95,.28,.36+px);
    float grainValue=speck*.097+.032*(grain(p*.63)-.5)-tyre*.017;
    vec3 asphalt=mix(vec3(.29,.30,.31),vec3(.094,.105,.115),smoothstep(121.,197.,y))+grainValue;
    asphalt+=lines*ink(x-6.25,.085,px)*.40;
    asphalt+=lines*ink(x,.091,px)*ink(mod(y+5.,11.)-5.5,1.95,px)*.58;
    asphalt-=lines*ink(x-6.48,.21,px)*.105*(1.-abutment);
    asphalt+=lines*ink(x-6.79,.154,px)*(.33+.16*pier)*(1.-abutment);
    asphalt-=lines*ink(y-121.,.13,px)*.15;
    col=mix(col,asphalt,deck);
   }
   gl_FragColor=vec4(col,1.);
  }`,uniform);
 function bridgeAt(x,now,distance=0){
  R.getDrawingBufferSize(satelliteSize);
  const {x:w,y:h}=satelliteSize;
  const z=segment(x,bridgeJoin,1);
  const ppm0=h/(1.1547005*6371000*Math.max(.0007,-worldBody.group.position.z-1));
  const portrait=w<h,ppm1=portrait?Math.max(w/77,h/184):Math.max(w/161,h/95);
  const span=Math.log(ppm1/ppm0),slope=descentSlope*(1-bridgeJoin)/((bridgeJoin-orbitStart)*span);
  const curve=z*z*(3-2*z)+z*(z-1)*(z-1)*slope;
  const ppm=ppm0*Math.exp(span*curve);
  const d=Math.min(driveLength,distance);
  const follow=portrait?smooth(segment(z,.60,.99))*(1-smooth(segment(d,1026,1094))):0;
  const anchorX=.5+.225*follow,anchorY=.5-.177*follow;
  const offset=(1.-smooth(segment(z,.05,1)))*h/ppm*1.48;
  const key=[w,h,revision,z,d].join('/');
  if(paintKey!==key){
   paintKey=key;
   if(globeKey!==w+'/'+h && ppm<1.1){
    globeKey=w+'/'+h;
    satelliteFrame.setSize(w,h);
    R.setRenderTarget(satelliteFrame);macro(now,0);R.setRenderTarget(null);
   }
   uni.resolution.value.set(w,h);
   zoom.value=ppm;ratio.value=ppm0/ppm;
   cameraXY.value.set((.5-anchorX)*w/ppm,d-offset+(.5-anchorY)*h/ppm);
   R.render(bridgeScene,ortho);
  }
  document.documentElement.dataset.deltaEarthPhase='bridge';
  return {scale:ppm/w,anchorX,anchorY,lead:5-43*(1-smooth(segment(z,.24,1))),approach:z};
 }
 let manualX=0,manualY=0,viewX=0,viewY=0;
 // The same-origin parent runs its frame callback first. Receive its
 // scroll sample synchronously, before this frame's camera calculation.
 function steer(x,y){
  manualX=Number.isFinite(x)?Math.max(-1.05,Math.min(1.05,x)):0;
  manualY=Number.isFinite(y)?Math.max(-.34,Math.min(.34,y)):0;
 }
 window.deltaRoomInput=(progress,active,x,y)=>{
  previousPaint=null;
  scrollProgress=clamp01(progress);
  scrollActive=active;
  steer(x,y);
 };
 addEventListener('message',e=>{
  if(e.source===parent&&e.origin===location.origin&&e.data?.type==='delta-center-progress')steer(e.data.lookX,e.data.lookY);
 });
 // Paint the enhanced map once in advance, including its loaded textures.
 // Reset to that same pose on a fast upward jump before suspending rendering.
 let warmMap=true;
 let previousPaint=null;
 R.domElement.addEventListener('webglcontextrestored',()=>{
  paintKey=globeKey='';previousPaint=null;warmMap=true;
 });
 // The room groups rigid parts by material, across all twelve desks and
 // their reflections. A single visible part used to draw the entire batch.
 // Only compact these static root batches. Keyboard shaders use instance IDs.
 const batchesInView=[];
 const clipMatrix=new T.Matrix4(), frustum=new T.Frustum();
 const part=new T.Matrix4();
 S.updateMatrixWorld(true);
 for(const mesh of S.children){
  if(!mesh.isInstancedMesh||mesh.count<3||mesh.userData.moving||mesh.instanceColor)continue;
  const geometry=mesh.geometry;
  if(!geometry.boundingSphere)geometry.computeBoundingSphere();
  const bounds=[];
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,part);
   const sphere=geometry.boundingSphere.clone().applyMatrix4(part.premultiply(mesh.matrixWorld));
   sphere.radius+=.015;
   bounds.push(sphere);
  }
  // Retain full bounds even when the first shot sees only one desk.
  mesh.computeBoundingSphere();
  const original=mesh.instanceMatrix.array.slice();
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  batchesInView.push({mesh,bounds,original,order:bounds.map((_,i)=>i)});
 }
 const viewMatrix=new T.Matrix4();
 function cullOffice(){
  C.updateMatrixWorld();
  clipMatrix.multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse);
  if(clipMatrix.equals(viewMatrix))return;
  viewMatrix.copy(clipMatrix);
  frustum.setFromProjectionMatrix(clipMatrix);
  for(const {mesh,bounds,original,order} of batchesInView){
   const buffer=mesh.instanceMatrix.array;
   let count=0,dirty=false;
   for(let i=0;i<bounds.length;i++){
    if(!frustum.intersectsSphere(bounds[i]))continue;
    if(order[count]!==i){
     order[count]=i;
     buffer.set(original.subarray(i*16,i*16+16),count*16);
     dirty=true;
    }
    count++;
   }
   mesh.count=count;
   mesh.visible=count>0;
   if(dirty)mesh.instanceMatrix.needsUpdate=true;
  }
 }
 // The same culling runs on both sides of the close-up, including macro().
 const beforeOffice=S.onBeforeRender;
 S.onBeforeRender=function(...args){
  beforeOffice.apply(this,args);
  cullOffice();
 };
 let lastScreen=-1;
 function render(now=0){
  requestAnimationFrame(scrollFrame);
  if(!scrollActive&&scrollReady){
   scrollWasActive=false;
   if(!warmMap&&(scrollProgress!==0||renderedScroll===0))return;
   viewX=viewY=0;
  }
  warmMap=false;
  const elapsed=Math.max(0,now-scrollLast);
  const dt=Math.min(50,elapsed);scrollLast=now;
  if(!scrollWasActive){renderedScroll=scrollProgress;velocity=0;}
  else {
   // The page already eases wheel gestures. Keep the entrance responsive.
   const sectionNow=renderedScroll/routeSplit();
   const roomWeight=1-smooth(segment(sectionNow,.69,.84));
   // A delayed frame should not skip the arc around the operator.
   const time=Math.min(170-120*roomWeight,elapsed)*.001;

   const omega=17+roomWeight*(8*(1-smooth(sectionNow/.18))-3);
   const error=renderedScroll-scrollProgress;
   // Keep the critically damped velocity continuous on reversal.
   if(!roomWeight&&error*velocity>0)velocity=0;
   const maxRate=routeSplit()*(.52-.31*smooth(segment(sectionNow,.19,.42))+.31*smooth(segment(sectionNow,.59,.69)));
   const limit=2*maxRate/omega;
   const driveError=error+roomWeight*.68*(T.MathUtils.clamp(error,-limit,limit)-error);
   const slope=velocity+omega*driveError,e=Math.exp(-omega*time);
   renderedScroll=clamp01(renderedScroll-driveError+(driveError+slope*time)*e);
   velocity=(velocity-omega*slope*time)*e;
   if(Math.abs(scrollProgress-renderedScroll)<.000002&&Math.abs(velocity)<.005){renderedScroll=scrollProgress;velocity=0;}
  }
  scrollWasActive=scrollActive;
  const x=Math.min(1,renderedScroll/routeSplit());
  const distance=(driveLength+finalRun)*segment(renderedScroll,routeSplit(),1);
  let projection=null;
  const manualFade=smooth((x-.015)/.078)*smooth((faceEnd-x)/.070);
  const feel=1-Math.exp(-Math.min(160,elapsed)/105);
  viewX+=(manualX*manualFade-viewX)*feel;
  viewY+=(manualY*manualFade-viewY)*feel;
  const label=phase(x);
  if(document.documentElement.dataset.deltaPhase!==label)document.documentElement.dataset.deltaPhase=label;
  tune(dt);
  if(x>.49)prepareLandscape();
  if(x<eyeEnd){
   if(x<=faceEnd)dive=0;
   respond(x);animatePeople(now);refinePerformance(x,now);
  }
  if(x<faceEnd){
   if(now-lastScreen>65){refresh(now);lastScreen=now;}
   dots.forEach(f=>f(now));demoTelemetry(now);showAlarm(x);
  }
  planetAt(x);
  if(uploads.length&&!R.getContext().isContextLost())R.initTexture(uploads.shift());
  lens.near=.01-.0095*smooth(segment(x,.923,.944));
  if(x<=faceEnd){
   dive=0;C.zoom=1;C.near=.025;C.updateProjectionMatrix();
   const pose=poseAt(x);
   v=pose;
   C.position.set(...pose);
   if(C.aspect<.8)C.position.x+=.54*smooth((x-.06)/.13)*(1-smooth((x-.23)/.10));
   C.rotation.set(pose[4]+viewY*manualFade,pose[3]+viewX*manualFade,0,'YXZ');
   shoot();
  } else {
   const d=segment(x,faceEnd,eyeEnd);
   // Keep the initial slope matched to the end of the room spline.
   dive=d*(.87+.13*d);
   // Tie the cosmic camera to scroll too, so tracking backwards retraces the reveal.
   spaceTime=1.5*d+2.2*segment(x,eyeEnd,1);
   eyeShot.value=dive;
   if(x>=bridgeJoin&&worldBody?.loaded.surface&&revision===files.length)projection=bridgeAt(x,now,distance);
   else {paintKey=globeKey="";eyeFlight(now,0);}
  }
  // Avoid repeated DOM writes and layout reads while the camera is stationary.
  const key=[renderedScroll,innerWidth,innerHeight,revision,!!projection].join('/');
  if(previousPaint!==key||!scrollReady){
   previousPaint=key;
   frameElement?.onDeltaPaint?.(renderedScroll,projection);
  }
  if(!scrollReady){scrollReady=true;parent.postMessage({type:'delta-center-ready'},location.origin)}
 }
 scrollFrame=render;
 parent.postMessage({type:'delta-center-motion-ready'},location.origin);
})();





