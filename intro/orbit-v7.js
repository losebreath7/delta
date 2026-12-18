import * as THREE from './planet/vendor/three.module.js';
const root=document.getElementById('delta-orbit-v7');
if(root){
 const get=s=>root.querySelector('.'+s),stage=get('ov7-sticky'),road=get('ov7-roadworld'),haze=get('ov7-haze'),space=get('ov7-space'),sat=get('ov7-satellite'),next=get('ov7-next');
 const clamp=v=>Math.max(0,Math.min(1,v)),smooth=(a,b,p)=>{let t=clamp((p-a)/(b-a));return t*t*(3-2*t)},lerp=(a,b,t)=>a+(b-a)*t;
 // The actual next section is mirrored during the wipe; no blank placeholder.
 const inquiry=document.getElementById('equipment-inquiry');
 if(inquiry){const copy=inquiry.cloneNode(true);copy.removeAttribute('id');copy.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));copy.querySelectorAll('input,textarea,button').forEach(el=>{el.disabled=true;el.tabIndex=-1});copy.setAttribute('aria-hidden','true');copy.style.cssText='position:absolute!important;inset:0!important;width:100%!important;height:100%!important;min-height:100vh!important;max-height:100vh!important;overflow:hidden!important;pointer-events:none!important;transform:none!important;margin:0!important;display:block!important;';next.appendChild(copy)}
 let renderer,scene,camera,planet,clouds;const canvas=get('ov7-earth');
 try{
 renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(38,1,.1,100);camera.position.z=5;
 const texture=document.createElement('canvas');texture.width=2048;texture.height=1024;const ctx=texture.getContext('2d');
 const grad=ctx.createLinearGradient(0,0,0,1024);grad.addColorStop(0,'#276399');grad.addColorStop(.52,'#10416d');grad.addColorStop(1,'#0b2748');ctx.fillStyle=grad;ctx.fillRect(0,0,2048,1024);
 const tex=new THREE.CanvasTexture(texture);tex.colorSpace=THREE.SRGBColorSpace;
 planet=new THREE.Mesh(new THREE.SphereGeometry(1.48,96,72),new THREE.MeshPhongMaterial({map:tex,shininess:9,specular:0x183858}));scene.add(planet);
 clouds=new THREE.Mesh(new THREE.SphereGeometry(1.495,64,48),new THREE.MeshPhongMaterial({color:0xc7e4f5,transparent:true,opacity:.045,depthWrite:false}));scene.add(clouds);
 scene.add(new THREE.AmbientLight(0x7897c1,1.2));const sun=new THREE.DirectionalLight(0xffffff,2.4);sun.position.set(-3,4,5);scene.add(sun);
 const halo=new THREE.Mesh(new THREE.SphereGeometry(1.53,64,48),new THREE.MeshBasicMaterial({color:0x4a9be2,transparent:true,opacity:.09,side:THREE.BackSide,depthWrite:false}));scene.add(halo);
 fetch(new URL('./planet/land.geojson',import.meta.url)).then(r=>{if(!r.ok)throw Error('geojson');return r.json()}).then(data=>{
 ctx.fillStyle='#658c79';ctx.strokeStyle='#658c79';ctx.lineWidth=1;
 for(const feature of data.features){const geom=feature.geometry,polys=geom.type==='Polygon'?[geom.coordinates]:geom.type==='MultiPolygon'?geom.coordinates:[];
 for(const poly of polys){ctx.beginPath();for(const ring of poly){ring.forEach(([lon,lat],i)=>{const x=(lon+180)/360*2048,y=(90-lat)/180*1024;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath()}ctx.fill('evenodd')}}tex.needsUpdate=true;draw();
 }).catch(e=>console.warn('DELTA geography texture:',e));
 }catch(e){console.warn('DELTA orbit WebGL:',e)}
 function resize(){if(!renderer)return;const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
 function draw(){if(renderer)renderer.render(scene,camera)}
 let pending=false,last=NaN;
 function update(){pending=false;const rect=root.getBoundingClientRect(),distance=Math.max(1,root.offsetHeight-stage.clientHeight),p=clamp(-rect.top/distance);if(Math.abs(p-last)<.00005)return;last=p;
 const rise=smooth(.04,.62,p),cosmos=smooth(.42,.72,p);
 road.style.transform=`scale(${lerp(1,.0025,rise)})`;road.style.opacity=(1-smooth(.57,.74,p)).toFixed(3);
 haze.style.opacity=(smooth(.20,.38,p)*(1-smooth(.48,.68,p))).toFixed(3);haze.style.transform=`scale(${lerp(.7,2.2,smooth(.2,.68,p))})`;
 space.style.opacity=cosmos.toFixed(3);
 const wipe=smooth(.77,.96,p);next.style.clipPath=`inset(0 ${((1-wipe)*100).toFixed(3)}% 0 0)`;
 // Horizontal flight and edge-synchronized wipe; satellite remains upright in requested orientation.
 const width=sat.offsetWidth;const x=lerp(-width*1.2,innerWidth+width*.2,smooth(.735,.985,p));
 sat.style.opacity=(smooth(.735,.765,p)*(1-smooth(.97,.998,p))).toFixed(3);
 sat.style.transform=`translate(${x}px,-50%) rotate(90deg) scale(${lerp(.85,1.12,smooth(.76,.97,p))})`;
 if(renderer){planet.rotation.y=lerp(-.8,.05,smooth(.46,.95,p));clouds.rotation.y=planet.rotation.y+.1;camera.position.z=lerp(6.3,3.6,smooth(.48,.85,p));draw()}
 }
 function request(){if(!pending){pending=true;requestAnimationFrame(update)}}
 resize();update();window.addEventListener('resize',()=>{resize();last=NaN;request()},{passive:true});window.addEventListener('scroll',request,{passive:true});document.querySelector('.body-inner')?.addEventListener('scroll',request,{passive:true});
 let lastTop=NaN;function observe(){const t=root.getBoundingClientRect().top;if(Math.abs(t-lastTop)>.25){lastTop=t;request()}requestAnimationFrame(observe)}requestAnimationFrame(observe);
}
