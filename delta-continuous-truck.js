/* Overhead photo for the approved industries. The exit, original junction,
 * road morph, angle and benefits are exclusively rendered by the native scene. */
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=t=>t*t*(3-2*t);
export function continuousTruck(stage){
 const canvas=stage.querySelector('.delta-unified-truck');
 if(!canvas)return null;
 const ctx=canvas.getContext('2d',{alpha:true});
 const photo=new Image(),logo=new Image();
 photo.src=new URL('./assets/turn-044.avif',import.meta.url);
 logo.src=new URL('./assets/delta.svg',import.meta.url);
 let ready=false,badge=false,last='';
 photo.decode().then(()=>{ready=true;stage.dispatchEvent(new Event('delta-unified-ready'));}).catch(()=>{});
 logo.decode().then(()=>{badge=true;}).catch(()=>{});
 function paint(distance,pose=null){
  if(!ready)return;
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h)return;
  const dp=Math.min(devicePixelRatio||1,1.45,Math.sqrt(2350000/(w*h)));
  const key=[w,h,dp,badge,distance>=44?44:distance.toFixed(3),...Object.values(pose??{}).map(v=>v.toFixed(3))].join(':');
  if(key===last)return;last=key;
  const pw=Math.round(w*dp),ph=Math.round(h*dp);
  if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}
  ctx.setTransform(dp,0,0,dp,0,0);ctx.clearRect(0,0,w,h);
  if(distance<=0)return;
  const ppm=Math.min(w*(w<h?.28:.17),h*.255)/16*(1-.21*smooth(clamp(distance/44)));
  const length=pose?.length??17.2*ppm/.952,depth=length*809/2880;
  const heading=pose?.heading??Math.PI/2,hinge=.794;
  const x=pose?.x??w/2-3.65*ppm,y=pose?.y??h/2+6*ppm;
  // Same overhead original, including the same cab pixels and roof badge.
  // When the wheelbase bends, only articulate the two pieces around one
  // shared hitch; neither the texture nor the truck instance changes.
  const hingeX=(hinge-.5)*length;
  function paintPiece(a,b,turn,roof){
   ctx.save();ctx.translate(x+Math.cos(heading)*hingeX,y+Math.sin(heading)*hingeX);ctx.rotate(heading+turn);
   ctx.drawImage(photo,photo.naturalWidth*a,0,photo.naturalWidth*(b-a),photo.naturalHeight,(a-hinge)*length,-depth*.525,(b-a)*length,depth);
   if(badge&&roof){
    const width=.31*length,height=width*82/421;
    ctx.drawImage(logo,(.392-hinge)*length-width/2,-.02*depth-height/2,width,height);
   }
   ctx.restore();
  }
  if(pose&&(Math.abs(pose.cabYaw)>.0005||Math.abs(pose.trailerYaw)>.0005)){
   paintPiece(0,hinge+.019,pose.trailerYaw,true);
   paintPiece(hinge-.012,1,pose.cabYaw,false);
  }else paintPiece(0,1,0,true);
  canvas.dataset.truckAsset='turn-044';
  canvas.dataset.truckPose=pose?'native-overhead':'industry-overhead';

 }
 return {get ready(){return ready},paint};
}
