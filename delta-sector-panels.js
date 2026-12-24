// Survey distances of the actual property boundaries in the five strips.
// Text stays in HTML and is independent of the terrain textures.
const gates=[26,125,201,260,327,398,478,548,604,696,782,830,914,1001,1050];
// A monotone cubic slows the truck through the short leasing yard.
// Allow two scroll beats for the sea crossing, one for each inland site.
const marks=[0,83,184,...gates.slice(2),1094];
export function routeDistance(fraction){
 const f=fraction*(marks.length-1),i=Math.min(marks.length-2,Math.floor(f)),t=f-i;
 const a=marks[i],b=marks[i+1],step=b-a;
 const tangent=d=>2*d*step/(d+step);
 const m=tangent(a-(marks[i-1]??(a-step))),n=tangent((marks[i+2]??(b+step))-b);
 return a+step*t*t*(3-2*t)+t*(1-t)*(m*(1-t)-n*t);
}
export function createSectorPanels(stage,labels,compact=false){
 const track=stage.querySelector('.delta-sector-track');
 const copy=document.createElement('div');
 copy.className='delta-sector-copy';
 const count=document.createElement('div');
 count.className='delta-sector-count';
 const heading=document.createElement('h2');
 heading.className='delta-sector-heading';
 const list=document.createElement('ul');
 list.className='delta-sector-points';
 copy.append(count,heading,list);track.append(copy);
 // Advance the final four mobile captions without moving the route boundaries.
 const lead=compact?12:0;
 const cues=gates.map((g,i)=>{
  const key=labels[i]?.dataset.routeKey;
  const extra=compact&&(key==='insurance'||key==='livestock')?10:0;
  return g>=830?g-lead-extra:g;
 });
 // Keep one continuous shade between captions, even on reverse scroll.
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*t*(10+t*(-15+6*t))};
 const shadeEnd=compact?1092:1110;
 let last=-2;
 function paint(d,lift,view){
  const h=stage.clientHeight,w=stage.clientWidth;
  const dry=view?Math.max(174,125+view.anchorY*h/(view.scale*w)):Infinity;
  let index=view?cues.findLastIndex((g,i)=>d>=(i===1?Math.max(g,dry):g)):-1;
  const shade=view?smooth((d-cues[0]+16)/21)*smooth((shadeEnd-d)/26)*smooth(1-lift/.48):0;
  track.style.setProperty('--sector-shade',shade.toFixed(5));
  track.hidden=!view;
  copy.hidden=index<0;
  if(index<0)track.style.transform='';
  if(index!==last){
   last=index;
   const source=labels[index];
   track.dataset.activeSector=source?.dataset.routeKey||'';
   if(!source)return;
   count.textContent='ОТРАСЛИ   /   '+String(index+1).padStart(2,'0')+' — '+labels.length;
   heading.textContent=source.querySelector('strong').textContent;
   list.replaceChildren();
   for(const line of (source.querySelector('span')?.textContent||'').split(' • ').filter(Boolean)){
    const li=document.createElement('li');li.textContent=line;list.append(li);
   }
  }
  if(index<0)return;
  // Ease the type through the gate, independently of scroll direction.
  const gate=i=>i===1?Math.max(cues[i],dry):cues[i];
  const fade=index===1?2:5;
  const a=Math.min(1,(d-gate(index))/fade);
  // Clear the mobile caption ahead of the bend at 1094.
  const exit=compact?Math.max(0,Math.min(1,(1086-lead-d)/9)):1;
  const b=index===gates.length-1?exit:Math.min(1,(gate(index+1)-d)/fade);
  copy.style.opacity=String(Math.min(a,b,Math.max(0,1-lift*4)));
  copy.style.transform='translateY('+((b-a)*10)+'px)';
  track.style.transform='translateY('+(-lift*h)+'px)';
 }
 return {paint};
}
