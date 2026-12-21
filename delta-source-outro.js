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
 const truck=document.querySelector('.home-service-truck');
 const clamp=x=>Math.max(0,Math.min(1,x));
 const at=(p,a,b)=>clamp((p-a)/(b-a));
 const smooth=x=>x*x*(3-2*x);
 const mix=(a,b,t)=>a+(b-a)*t;
 const range=k=>service[k].scrollTrigger;
 const junction=range('tlRoadTransition'),angle=range('tlTruckRot'),cards=range('tlMoveTruckIn');
 let previous=-1,previousMode;
 const seek=(r,t)=>go(mix(r.start,r.end,clamp(t)));
 function flipJunction(phase){
  html.classList.remove('source-junction');
  scene.style.removeProperty('--junction-pivot');
  stick.style.removeProperty('--truck-pivot');
  const box=stick.getBoundingClientRect(),a=cab.getBoundingClientRect(),b=container.getBoundingClientRect(),base=scene.getBoundingClientRect();
  // Reverse the travel and rotate the source junction in its plane so the
  // approach starts above and the outgoing lane is to the right. Counter-
  // rotate the original articulated vehicle about its center to face forward.
  const x=(a.x+a.width/2+b.x+b.width/2)/2,y=(a.y+a.height/2+b.y+b.height/2)/2;
  const align=1-smooth(at(phase,.105,.235));
  const targetX=innerWidth*.5-Math.min(innerWidth*(innerWidth<innerHeight?.28:.17),innerHeight*.255)/16*3.65*.79;
  const targetY=innerHeight*.5+Math.min(innerWidth*(innerWidth<innerHeight?.28:.17),innerHeight*.255)/16*6*.79;
  const reflectedX=innerWidth-x;
  const tracking=Math.max(0,innerWidth*mix(.56,.64,at(phase,.343,.505))-reflectedX)*smooth(at(phase,.33,.41));
  const shiftX=(targetX-reflectedX)*align+tracking,shiftY=(targetY-(innerHeight-y))*align;
  scene.style.setProperty('--junction-pivot',`${(innerWidth/2-base.x)+shiftX/2}px ${(innerHeight/2-base.y)+shiftY/2}px`);
  stick.style.setProperty('--truck-pivot',`${x-box.x}px ${y-box.y}px`);
  html.classList.add('source-junction');
 }
 function play(p){
  if(Math.abs(p-previous)<.00001)return;
  previous=p;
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
  stick.style.setProperty('--entry-truck-scale',String(mix(narrow?1.16:.82,1,smooth(at(p,.11,.214)))));
  let y=0;
  if(turn){
   html.classList.remove('source-junction');
   // The end of the source is vertical. The first interval is a straight
   // approach; the source steering happens entirely inside this range.
   const q=p<.16?mix(.999,.949,at(p,0,.16)):mix(.949,.25,at(p,.16,.435));
   y=mix(junction.start,junction.end,q);seek(junction,q);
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
 }
 play.entryRoad=()=>{
  if(!narrow||!html.classList.contains('source-junction'))return null;
  const r=roadExit.getBoundingClientRect();
  return r.top<=0&&r.bottom>0?{left:r.left,width:r.width,bottom:r.bottom,viewport:innerWidth}:null;
 };
 return play;
}
