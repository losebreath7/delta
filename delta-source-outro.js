// The parent draws the overhead junction. Here the original GSAP timelines
// take over at the exact projected position of the final overhead frame.
export function bindSourceOutro({service,go,renderSourceFrame}) {
 const html=document.documentElement;
 const truck=document.querySelector('.home-service-truck');
 const clamp=x=>Math.max(0,Math.min(1,x));
 const at=(p,a,b)=>clamp((p-a)/(b-a));
 const smooth=x=>x*x*(3-2*x);
 const mix=(a,b,t)=>a+(b-a)*t;
 const range=k=>service[k].scrollTrigger;
 const angle=range('tlTruckRot'),cards=range('tlMoveTruckIn');
 let previous=-1;
 const seek=(r,t)=>go(mix(r.start,r.end,clamp(t)));
 function play(p){
  if(p===previous)return;
  previous=p;
  const straight=p<.505,perspective=p>=.505&&p<.65;
  html.classList.toggle('source-before-benefits',p<.65);
  html.dataset.sourcePhase=straight?'straight':perspective?'perspective':p<.885?'benefits':'exit';
  let y=0;
  if(straight||perspective){
   const q=mix(.988,.001,at(p,.505,.65));
   y=mix(angle.start,angle.end,q);seek(angle,q);
   renderSourceFrame(straight?1:q);
   const move=straight?mix(24.5,26,at(p,.435,.505)):mix(26,13,at(p,.505,.65));
   truck.style.setProperty('--source-truck-x',`${move}vw`);
  }else{
   const begin=.25,end=(angle.start-cards.start-162)/(cards.end-cards.start);
   const q=mix(begin,end,at(p,.65,.885));
   y=mix(cards.start,cards.end,q);seek(cards,q);
   const align=20*(1-smooth(at(p,.65,.82)));
   // The vehicle is already at zero speed at the last advantage. Do not
   // drive it outside the viewport: the parent reframes this exact sprite.
   truck.style.setProperty('--source-truck-x',`${align}vw`);
  }
  html.dataset.sourceTime=String(y);
  html.dataset.sourceInput=String(p);
 }
 return play;
}
