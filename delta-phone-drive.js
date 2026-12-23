// The phone plays the same turn locally, without another desktop GSAP page.
export function phoneDrive(layer,stage){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 canvas.className='delta-phone-truck';
 const copy=document.createElement('div');copy.className='delta-phone-benefits';
 const articles=Array.from(document.querySelectorAll('.home-service-wrap .home-service-item')).slice(0,6).map(item=>{
  const article=document.createElement('article');
  for(const [tag,sel] of [['span','.delta-number'],['h3','h3'],['p','.home-service-item-desc']]){
   const el=document.createElement(tag);el.textContent=item.querySelector(sel)?.textContent.trim();article.append(el);
  }
  copy.append(article);return article;
 });
 const title=document.createElement('h2');
 title.className='delta-phone-heading';
 title.textContent=document.querySelector('.delta-benefits-heading')?.textContent.trim()||'НАШИ ПРЕИМУЩЕСТВА';
 layer.append(canvas,title,copy);
 const logo=new Image(),profile=new Image();
 logo.src='assets/delta.svg';profile.src='delta-monitor-ready/opaque/truck.webp';
 const frames=[],order=[44,0,22,11,33,...Array.from({length:45},(_,i)=>44-i).filter(i=>i%11)];
 let last='',rev=0,pose,started=false;
 const clamp=x=>Math.min(1,Math.max(0,x));
 const ease=t=>t*t*(3-2*t);
 // Decode one full-size source at a time. Store only display-sized copies.
 async function prepare(){
  if(started)return;
  started=true;
  const width=Math.min(1080,Math.ceil(Math.min(stage.clientWidth*.86,stage.clientHeight*1.12)*Math.min(devicePixelRatio,3)));
  for(const i of order){
   const image=new Image();image.decoding='async';
   image.src='assets/turn-'+String(i).padStart(3,'0')+'.avif';
   try{
    await image.decode();
    const tile=document.createElement('canvas');tile.width=width;tile.height=Math.round(width*image.height/image.width);
    const c=tile.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(image,0,0,width,tile.height);
    frames[i]=tile;rev++;
   }catch{}finally{image.removeAttribute('src')}
   await new Promise(resolve=>setTimeout(resolve,32));
  }
 }
 function paint(p){
  const w=stage.clientWidth,h=stage.clientHeight;
  const key=[p,w,h,rev,profile.naturalWidth,logo.naturalWidth].join('/');
  if(key===last)return;last=key;
  const side=clamp((p-.505)/.145),q=ease(side);
  const travel=clamp((p-.65)/.235);
  const width=Math.min((.79-.14*q)*w,1.08*h);
  title.style.opacity=String(ease(clamp((p-.56)/.09))*(1-ease(clamp((p-.86)/.025))));
  const line=h*(.5-.075*q);
  const mid=w*(.46-.11*q+.30*travel);
  const base=line+width*.094*(1-q);
  const ratio=614/2664,artH=width*809/2880;
  pose={x:mid-width/2,y:base-width*ratio,w:width};
  layer.style.setProperty('--phone-line',line+'px');
  layer.style.setProperty('--phone-road',(width*.44*(1-q))+'px');
  layer.style.setProperty('--phone-fill',String(q));
  const dp=Math.min(devicePixelRatio,3),cw=Math.round(width*dp),ch=Math.round(artH*dp);
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
  Object.assign(canvas.style,{width:width+'px',height:artH+'px',left:pose.x+'px',top:(line-artH*(.5+.43*q))+'px'});
  ctx.clearRect(0,0,cw,ch);
  if(side===1&&profile.naturalWidth){
   ctx.drawImage(profile,0,ch-width*ratio*dp-ch*.07,cw,width*ratio*dp);
  }else{
   const i=Math.round((1-side)*44);
   let j=i;
   for(let d=1;!frames[j]&&d<=44;d++)j=frames[i+d]?i+d:i-d;
   if(frames[j])ctx.drawImage(frames[j],0,0,cw,ch);
   else if(profile.naturalWidth)ctx.drawImage(profile,0,0,cw,ch);
   if(logo.naturalWidth&&frames[j]&&j>35){
    ctx.globalAlpha=clamp((j-35)/8);
    const l=cw*.31;ctx.drawImage(logo,cw*.392-l/2,ch*.505-l*41/421,l,l*82/421);ctx.globalAlpha=1;
   }
  }
  const pos=travel*articles.length;
  articles.forEach((a,i)=>{
   const t=pos-i;
   a.hidden=t<0||t>=1;
   if(!a.hidden){
    a.style.opacity=String(Math.min(clamp(t*12),clamp((1-t)*12)));
    a.style.transform='translateY('+((1-clamp(t*4))-clamp((t-.8)*5))*16+'px)';
   }
  });
 }
 return {prepare,paint,bounds:()=>pose,hide:yes=>canvas.style.visibility=yes?'hidden':''};
}
