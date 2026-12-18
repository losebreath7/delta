import * as THREE from './vendor/three.module.js';
// CPU projection fallback for environments with WebGL disabled.
export class FallbackRenderer {
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.ratio=1;this.v=new THREE.Vector3();this.world=new THREE.Vector3();}
 setClearColor(){} setPixelRatio(r){this.ratio=Math.min(r,1.5)}
 setSize(w,h){this.w=w;this.h=h;this.canvas.width=w*this.ratio;this.canvas.height=h*this.ratio;this.ctx.setTransform(this.ratio,0,0,this.ratio,0,0);}
 project(x,y,z,m,camera){this.v.set(x,y,z).applyMatrix4(m);const depth=this.v.z;this.v.project(camera);return [(this.v.x*.5+.5)*this.w,(-this.v.y*.5+.5)*this.h,depth];}
 render(scene,camera){const ctx=this.ctx;ctx.fillStyle='#000';ctx.fillRect(0,0,this.w,this.h);scene.updateMatrixWorld();camera.updateMatrixWorld();
 scene.traverseVisible(o=>{if(!o.geometry)return;const pos=o.geometry.attributes.position;if(!pos)return;
 if(o.isPoints){const alpha=o.geometry.attributes.strength.array,scale=o.geometry.attributes.scale.array,whites=o.geometry.attributes.whitePoint.array;const size=o.material.uniforms.size.value/this.ratio;ctx.fillStyle='#5687f4';for(let i=0;i<pos.count;i++){ctx.fillStyle=whites[i]?'#ffffff':'#5687f4';let p=this.project(pos.getX(i),pos.getY(i),pos.getZ(i),o.matrixWorld,camera);ctx.globalAlpha=alpha[i]*(.075+.925*Math.max(0,Math.min(1,(p[2]+.15)/.8)));let s=size*scale[i]*4.4/(camera.position.z-p[2]);ctx.fillRect(p[0]-s/2,p[1]-s/2,s,s);}ctx.globalAlpha=1;}
 else if(o.isLine){ctx.strokeStyle='#5687f4';ctx.globalAlpha=o.material.opacity??1;ctx.lineWidth=.65;ctx.beginPath();for(let i=0;i<pos.count;i++){let p=this.project(pos.getX(i),pos.getY(i),pos.getZ(i),o.matrixWorld,camera);if(i===0||(o.isLineSegments&&i%2===0))ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);}ctx.stroke();ctx.globalAlpha=1;}
 else if(o.isMesh && !o.material.isShaderMaterial){let p=this.project(0,0,0,o.matrixWorld,camera);ctx.fillStyle='#5687f4';ctx.globalAlpha=(p[2]<-.2?.25:.9)*(o.material.opacity??1);let r=o.geometry.parameters.radius;ctx.beginPath();ctx.arc(p[0],p[1],r?Math.max(1,r*this.h/(camera.position.z-p[2])):1.8,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;}
 });}
 dispose(){}
}
