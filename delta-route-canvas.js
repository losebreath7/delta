import {alarmAt,fuelCard} from './delta-map-alert.js?v=2';
// 2D route for browsers unable to create the situational centre's WebGL context.
// Use the same metre grid, artwork, caption gates, truck and exit as the 3D view.
export async function canvasRoute(stage){
 const alertImage=fuelCard();
 const names=['delta-center-poster','delta-earth/caspian','delta-route/caspian-water-v22','delta-route/shore-landing-v23',...Array.from({length:6},(_,i)=>'route/'+i)];
 const [room,lake,waves,landing,...tiles]=await Promise.all(names.map(async name=>{
  const image=new Image();
  image.src=new URL('./assets/'+name+'.webp'+(name==='delta-center-poster'?'?v=4':''),import.meta.url);
  await image.decode();return image;
 }));
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d',{alpha:false});
 canvas.className='delta-center-frame';canvas.setAttribute('aria-hidden','true');
 stage.querySelector('iframe').after(canvas);
 // Feather only the open-water margins of the port, before the first
 // rock or vessel. The coast itself stays opaque.
 function waterEdge(image,a,b){
  const tile=document.createElement('canvas');
  tile.width=image.width;tile.height=image.height;
  const g=tile.getContext('2d');g.drawImage(image,0,0);
  const mask=g.createLinearGradient(0,a*tile.height,0,b*tile.height);
  mask.addColorStop(0,'transparent');mask.addColorStop(1,'black');
  g.globalCompositeOperation='destination-in';g.fillStyle=mask;g.fillRect(0,0,tile.width,tile.height);
  return tile;
 }
 const shore=waterEdge(landing,.27,.39);
 tiles[0]=waterEdge(tiles[0],.017,.053);
 const sea=c.createPattern(waves,'repeat');
 const clamp=x=>Math.max(0,Math.min(1,x));
 const ease=t=>t*t*(3-2*t);
 function edge(x0,x1,y){
  c.beginPath();c.moveTo(x0,y);
  for(let x=x0;x<x1;x+=.31)c.lineTo(x,y+Math.sin(7*x+y)*.45+Math.sin(x+y)*.75);
  c.lineTo(x1,y);c.lineTo(x1,y+224);c.lineTo(x0,y+224);c.closePath();c.clip();
 }
 let last,pose;
 return function draw(x,d,ppm){
  const w=stage.clientWidth,h=stage.clientHeight,dp=Math.min(1.45,devicePixelRatio);
  const key=[w,h,dp,x,d].join('/');
  if(last===key)return pose;
  last=key;pose=null;

  const pw=Math.round(w*dp),ph=Math.round(h*dp);
  if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}
  c.setTransform(dp,0,0,dp,w*dp/2,h*dp/2);
  if(x<.85){
   // Even perceived zoom speed on the still-image fallback. Keep the
   // exact first frame and the 4.45x match with the Caspian shot.
   const zoom=(4.45**ease(clamp(x/.85))-1)/3.45,focus=ease(clamp((x-.3)/.55));
   const width=Math.max(w,h*room.width/room.height)*(1+3.45*zoom);
   const height=width*room.height/room.width;
   const shift=height*.095*zoom;
   c.drawImage(room,-width/2,-height/2+shift,width,height);
   if(x>.096&&x<.49){
    const {signal,card,waves}=alarmAt(x<.19?x:.19+(x-.19)*.62);
    c.save();
    c.translate(width*.045,shift-height*.079);
    const unit=width*.63/3072;
    c.scale(unit,unit);
    for(const u of waves){
     if(u<=0||u>=1)continue;
     c.globalAlpha=signal*(1-u);c.lineWidth=4;c.strokeStyle='#ff5262';
     c.beginPath();c.arc(0,0,18+76*u,0,Math.PI*2);c.stroke();
    }
    c.globalAlpha=signal;c.fillStyle='#ff3547';c.strokeStyle='#ffe3de';c.lineWidth=3;
    c.beginPath();c.arc(0,0,15,0,Math.PI*2);c.fill();c.stroke();
    c.globalAlpha=card;
    const size=Math.min(w*.86/unit,Math.max(740,Math.min(w*.72,415)/unit));
    c.drawImage(alertImage,-219-size/2,80+16*(1-card),size,size*184/560);
    c.restore();
   }
   // Continue into the Caspian on the wall display.
   if(focus>0){
    const sw=width*.44,sh=height*.293,sy=shift-height*.10;
    const f=Math.max(sw/lake.width,sh/lake.height)*1.22;
    c.save();c.beginPath();c.rect(-sw/2,sy-sh/2,sw,sh);c.clip();c.globalAlpha=focus;
    c.drawImage(lake,-lake.width*f*13.4/28,sy-lake.height*f*.54,lake.width*f,lake.height*f);c.restore();
   }
   return null;
  }
  const orbit=ease(clamp((x-.85)/.09));
  if(x<.969){
   const endW=Math.max(w,h*room.width/room.height)*4.45;
   const f=Math.max(endW*.44/lake.width,endW*room.height/room.width*.293/lake.height)*1.22*18**orbit;
   c.drawImage(lake,-lake.width*f*13.4/28,-lake.height*f*.54,lake.width*f,lake.height*f);
   if(x<.94)return null;
  }
  const z=clamp((x-.94)/.06);
  const k=ppm*Math.exp(-4.9*(1-ease(z)));
  const follow=w<h?ease(z)*(1-ease(clamp((d-1026)/68))):0;
  const ax=.5+.225*follow,ay=.5-.177*follow;
  const origin=d-(1-z)*h/k*1.48;
  const top=origin-ay*h/k,bottom=top+h/k;
  c.translate((ax-.5)*w,(ay-.5)*h-origin*k);c.scale(k,k);
  const half=w/k;
  if(top<125){
   c.save();c.globalAlpha=ease(clamp((x-.94)/.029));
   const span=78/waves.width;
   c.scale(span,span);c.fillStyle=sea;c.fillRect(-half/span,(top-1)/span,2*half/span,(bottom-top+2)/span);
   c.restore();
  }
  if(bottom>40){
   // Cut the upper edge in open water, keeping the ship and its wake intact.
   if(top<141){
    c.save();c.beginPath();c.rect(6,100,76,41);c.clip();c.drawImage(shore,-84,79,167,84);c.restore();
   }
   for(let i=0;i<5;i++){
    const y=40+i*218;
    if(bottom<y||top>y+222)continue;
    c.save();edge(-81,-6,y+2);c.drawImage(tiles[i],-81,y,75,222);c.restore();
   }
   for(let i=0;i<5;i++){
    const y=136+i*219;
    if(bottom<y||top>y+222)continue;
    c.save();edge(6,82,y+2);c.drawImage(tiles[5],6,y,76,222);c.restore();
   }
   if(bottom>1131){c.save();edge(-81,-6,1132);c.drawImage(tiles[5],-81,1130,75,222);c.restore()}
  }
  const line=(left,width,start,end,color)=>{
   const a=Math.max(start,top-1),b=Math.min(end,bottom+1);
   if(b>a){c.fillStyle=color;c.fillRect(left,a,width,b-a)}
  };
  c.globalAlpha=ease(clamp((z-.24)/.28));
  line(-4,15,top-1,121,'#09162565');
  line(-8,16,121,bottom+1,'#71695e');
  line(-7,14,top-1,bottom+1,'#191c1e');
  if(top<200){
   const asphalt=c.createLinearGradient(0,121,0,200);
   asphalt.addColorStop(0,'#44484b');asphalt.addColorStop(1,'#191c1e');
   line(-7,14,top-1,200,asphalt);
  }
  for(const sign of [-1,1]){
   line(sign*6.8-.16,.32,top-1,121,'#a1a7aa');
   line(sign*6.2-.075,.15,top-1,bottom+1,'#969895');
  }
  if(k>.38){
   for(let y=Math.floor(top/11)*11-2;y<bottom;y+=11)line(-.09,.18,y,y+4,'#adb1ac');
  }
  c.globalAlpha=1;
  if(z>.25)pose={scale:k/w,anchorX:ax,anchorY:ay,lead:5-43*(1-ease(z)),approach:z};
  return pose;
 };
}
