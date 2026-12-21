/*
 * The DELTA source runs profile -> overhead -> junction. After industries
 * play the junction and the original frame sequence in reverse, then play the
 * source benefits forward. Only the composition/orientation and scroll map
 * change: road shape, markings, GSAP keyframes, frame sequence and text
 * are owned by native/service.js and its source markup.
 */
export function bindSourceOutro({service,go,renderSourceFrame}) {
 const html=document.documentElement;
 const scene=document.querySelector('.home-service');
 const narrow=html.classList.contains('source-narrow');
 const stick=document.querySelector('.home-service-new-truck-stick');
 const [cab,container]=stick.querySelectorAll('.home-service-new-truck-inner');
 const roadExit=document.querySelector('.home-service-road-bot');
 const roadWorld=document.querySelector('.home-service-road-main');
 let activePose=null;
 const truck=document.querySelector('.home-service-truck');
 const clamp=x=>Math.max(0,Math.min(1,x));
 const at=(p,a,b)=>clamp((p-a)/(b-a));
 const smooth=x=>x*x*(3-2*x);
 const mix=(a,b,t)=>a+(b-a)*t;
 const range=k=>service[k].scrollTrigger;
 const junction=range('tlRoadTransition'),angle=range('tlTruckRot'),cards=range('tlMoveTruckIn');
 const skins=[cab,container].map(piece=>{
  const skin=document.createElement('div');
  skin.className='source-steering-art';
  skin.append(...piece.childNodes);
  piece.append(skin);
  return [piece,skin];
 });
 let previous=-1,previousMode,flatAnchor=null,entry=null,entryMatch=0;
 const seek=(r,t)=>go(mix(r.start,r.end,clamp(t)));
 function measureFlatAnchor(){
  const old=truck.style.getPropertyValue('--source-truck-x');
  truck.style.setProperty('--source-truck-x','24.5vw');
  seek(angle,.988);
  const a=truck.querySelector('.home-service-truck-sq').getBoundingClientRect();
  truck.style.setProperty('--source-truck-x',old);
  return {x:a.x+a.width/2,y:a.y+a.height/2,w:innerWidth,h:innerHeight,length:a.width};
 }
 function steerWithTravel(){
  return skins.map(([piece,skin])=>{
   const matrix=new DOMMatrix(getComputedStyle(piece).transform);
   const yaw=parseFloat(piece._gsap?.rotation) || Math.atan2(matrix.b,matrix.a)*180/Math.PI;
   // The author originally drove the other way around this bend. Reverse
   // just the hinge angles so the cab leads into the left turn, not outward.
   skin.style.rotate=`${-2*yaw}deg`;
   skin.dataset.steering=(-yaw).toFixed(2);
   return -yaw*Math.PI/180;
  });
 }
 function flipJunction(phase){
  html.classList.remove('source-junction');
  scene.style.removeProperty('--junction-pivot');
  stick.style.removeProperty('--truck-pivot');
  scene.style.removeProperty('--junction-scale');
  roadWorld.style.removeProperty('translate');
  stick.style.removeProperty('--junction-stick-x');
  const rawRoad=roadExit.getBoundingClientRect();
  const box=stick.getBoundingClientRect(),a=cab.getBoundingClientRect(),b=container.getBoundingClientRect(),base=scene.getBoundingClientRect();
  // Reverse the travel and rotate the source junction in its plane so the
  // approach starts above and the outgoing lane is to the right. Counter-
  // rotate the original articulated vehicle about its center to face forward.
  const x=(a.x+a.width/2+b.x+b.width/2)/2,y=(a.y+a.height/2+b.y+b.height/2)/2;
  const ppm=Math.min(innerWidth*(innerWidth<innerHeight?.28:.17),innerHeight*.255)/16;
  const entryX=entry?.x??innerWidth*.5-ppm*3.65*.79;
  const entryY=entry?.y??innerHeight*.5+ppm*6*.79;
  const move=smooth(at(phase,.155,.435));
  const lead=.64*smooth(at(phase,.155,.325))+.36*at(phase,.21,.435);
  const widening=entry?smooth(at(phase,.117,.219)):1;
  entryMatch=1-widening;
  const initialScale=entry?Math.min(1.45,Math.max(.5,entry.width/Math.max(1,rawRoad.width))):1;
  const scale=mix(initialScale,1,widening);
  const goalX=mix(entryX,Math.max(entryX,flatAnchor.x),lead);
  const goalY=mix(entryY,flatAnchor.y,move)+innerHeight*.10*Math.sin(Math.PI*move);
  const rawRoadX=rawRoad.left+rawRoad.width/2;
  const pivotX=mix(((entry?.center??innerWidth*.5)+scale*rawRoadX)/(1+scale),(goalX+scale*x)/(1+scale),widening);
  const pivotY=(goalY+scale*y)/(1+scale);
  const currentTruckX=(1+scale)*pivotX-scale*x;
  scene.style.setProperty('--junction-pivot',`${pivotX-base.x}px ${pivotY-base.y}px`);
  scene.style.setProperty('--junction-scale',String(scale));
  scene.style.setProperty('--entry-stripe',String(entryMatch));
  stick.style.setProperty('--junction-stick-x',`${(currentTruckX-goalX)/scale}px`);
  stick.style.setProperty('--truck-pivot',`${x-box.x}px ${y-box.y}px`);
  html.classList.add('source-junction');
  const [cabYaw,trailerYaw]=steerWithTravel();
  const root=cab.closest('.home-service-new-truck-rot');
  const headingMatrix=new DOMMatrix(getComputedStyle(root).transform);
  const nativeHeading=Number.isFinite(parseFloat(root._gsap?.rotation))?parseFloat(root._gsap.rotation)*Math.PI/180:Math.atan2(headingMatrix.b,headingMatrix.a);
  const heading=mix(Math.PI/2,nativeHeading,smooth(at(phase,.155,.19)));
  // Move the entire road world by the same camera displacement as the
  // landscape cutout; its bend starts below the viewport, not frozen under it.
  roadWorld.style.translate=entry?`0 ${-entry.lift/scale}px`:'none';
  const baseLength=entry?.length??rawRoad.width*1.13;
  const cornerLength=Math.max(baseLength,flatAnchor.length*.448);
  const approachLength=mix(baseLength,cornerLength,smooth(at(phase,.122,.229)));
  const length=mix(approachLength,flatAnchor.length,smooth(at(phase,.327,.435)));
  activePose={x:goalX,y:goalY,length,heading,cabYaw,trailerYaw};
 }
 function play(p){
  if(Math.abs(p-previous)<.00001)return;
  previous=p;
  activePose=null;
  roadWorld.style.removeProperty('translate');
  const turn=p<.435,perspective=p>=.505&&p<.65,straight=!turn&&!perspective&&p<.505;
  const mode=turn||straight?'junction':perspective?'perspective':p<.885?'benefits':'exit';
  if(mode!==previousMode){
   scene.style.removeProperty('--junction-pivot');
   stick.style.removeProperty('--truck-pivot');
   html.classList.toggle('source-junction',turn);
   html.classList.toggle('source-before-benefits',turn||straight||perspective);
   previousMode=mode;
  }
  html.dataset.sourcePhase=straight?'straight':mode;
  html.classList.toggle('source-hide-entry-truck',p<.113);
  stick.style.setProperty('--entry-truck-scale',String(mix(.84,1,smooth(at(p,.126,.23)))));
  let y=0;
  if(turn){
   html.classList.remove('source-junction');
   flatAnchor=flatAnchor?.w===innerWidth&&flatAnchor?.h===innerHeight?flatAnchor:measureFlatAnchor();
   // The end of the source is vertical. The first interval is a straight
   // approach; the source steering happens entirely inside this range.
   const q=p<.16?mix(.999,.949,at(p,0,.16)):mix(.949,.25,at(p,.16,.435));
   y=mix(junction.start,junction.end,q);seek(junction,q);
   service.tlRoadTransition.progress(q);
   flipJunction(p);
   truck.style.removeProperty('--source-truck-x');
  }else if(straight||perspective){
   html.classList.remove('source-junction');
   const q=mix(.988,.001,at(p,.505,.65));
   y=mix(angle.start,angle.end,q);seek(angle,q);
   renderSourceFrame(straight?1:q);
   const move=straight?mix(24.5,26,at(p,.435,.505)):mix(26,13,at(p,.505,.65));
   truck.style.setProperty('--source-truck-x',`${move}vw`);
  }else{
   const begin=.25,end=(angle.start-cards.start-162)/(cards.end-cards.start);
   const q=mix(begin,end,at(p,.65,.885));
   y=mix(cards.start,cards.end,q);seek(cards,q);
   const align=19*(1-smooth(at(p,.65,.82)));
   const leave=smooth(at(p,.885,.99))*104;
   truck.style.setProperty('--source-truck-x',`${align+leave}vw`);
  }
  html.dataset.sourceTime=String(y);
  html.dataset.sourceInput=String(p);
 }
 play.setEntryLayout=layout=>{entry=layout};
 play.truckPose=()=>activePose;
 play.entryRoad=()=>{
  if(!narrow||!html.classList.contains('source-junction'))return null;
  const r=roadExit.getBoundingClientRect();
  return {left:r.left,width:r.width,top:r.top,bottom:r.bottom,viewport:innerWidth,match:entryMatch};

 };
 return play;
}
