// Derive the outline and body details from the same transparent profile used
// in the selector. The old X-rays supply only internal detail, inside that mask.
function drawBlueprint(canvas,profile,ray,id){
 const w=canvas.width=Math.min(1550,profile.naturalWidth);
 const h=canvas.height=Math.round(w*profile.naturalHeight/profile.naturalWidth);
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(profile,0,0,w,h);
 const output=ctx.getImageData(0,0,w,h), pixels=output.data;
 if(!pixels.some((v,i)=>i%4===3 && v>0))return false;
 const light=new Float32Array(w*h);
 for(let i=0;i<light.length;i++){
  const p=4*i;
  light[i]=(pixels[p+1]*.72+pixels[p]*.21+pixels[p+2]*.07+70)*pixels[p+3]/255;
 }
 ctx.clearRect(0,0,w,h);
 // Crop transparent margins and orient internal components towards the cab.
 const [x,y,width,height]=[
  [.07,.24,.89,.53],[.09,.28,.8,.54],[.05,.23,.89,.58],
  [.08,.23,.79,.64],[0,.24,.97,.8],[.04,.12,.89,.82],
  [.09,.2,.91,.72],[.06,.22,.85,.58],[.14,.08,.68,.89]
 ][id];
 if(id!==5&&id!==7)ctx.setTransform(-1,0,0,1,w,0);
 if(ray)ctx.drawImage(ray,x*ray.width,y*ray.height,width*ray.width,height*ray.height,0,0,w,h);
 ctx.resetTransform();
 const internal=ctx.getImageData(0,0,w,h).data;
 for(let i=0;i<light.length;i++){
  const p=i*4;
  if(!pixels[p+3])continue;
  const edge=Math.abs(light[i+1]-light[i-1])+Math.abs(light[i+w]-light[i-w]);
  const glow=Math.min(1,(edge||0)/135);
  const detail=internal[p+1]*internal[p+3]/255;
  const fill=light[i]*.15+detail*.47;
  pixels[p]=4+glow*103+fill*.11;
  pixels[p+1]=24+glow*145+fill;
  pixels[p+2]=58+glow*190+fill*1.86;
 }
 ctx.putImageData(output,0,0);
 return true;
}
