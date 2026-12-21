/* The original DELTA photography: source frames 44 (overhead) through 0 (profile). */
export function originalTruckTurn(canvas){
 const context=canvas.getContext('2d',{alpha:true});
 const images=new Map(),inflight=new Set(),failed=new Set();
 const width=Math.min(1536,Math.max(800,Math.round(innerWidth*Math.min(devicePixelRatio,1.35))));
 const height=Math.round(width*809/2880);
 canvas.width=width;canvas.height=height;
 let active=false,priority=44,last=-1,revision=0,paintedRevision=-1;
 const order=[44,0,40,36,32,28,24,20,16,12,8,4,...Array.from({length:45},(_,i)=>44-i)];
 function next(){
  const unique=[44,0,priority,...[1,2,3].flatMap(d=>[priority-d,priority+d]),...order];
  return unique.find(n=>n>=0&&n<=44&&!images.has(n)&&!inflight.has(n)&&!failed.has(n));
 }
 async function load(n){
  inflight.add(n);
  try{
   const url=new URL(`./assets/turn-${String(n).padStart(3,'0')}.avif`,import.meta.url);
   const img=new Image();img.src=url.href;await img.decode();
   const small=document.createElement('canvas');small.width=width;small.height=height;
   small.getContext('2d').drawImage(img,0,0,width,height);
   images.set(n,small);revision++;
  }catch{failed.add(n);}
  finally{inflight.delete(n);pump();}
 }
 function pump(){
  while(active&&inflight.size<4){const n=next();if(n===undefined)break;void load(n);}
 }
 function prepare(){active=true;pump();}
 function paint(n){
  priority=n;prepare();
  if(paintedRevision===revision&&last===n)return canvas.dataset.turnFrame!==undefined;
  const nearest=images.has(n)?n:[...images.keys()].sort((a,b)=>Math.abs(a-n)-Math.abs(b-n))[0];
  if(nearest===undefined)return false;
  last=n;paintedRevision=revision;
  context.clearRect(0,0,width,height);
  context.drawImage(images.get(nearest),0,0);
  canvas.dataset.turnFrame=String(nearest);
  canvas.dataset.turnRequested=String(n);
  canvas.dataset.turnReady=String(images.size);
  return true;
 }
 return {prepare,paint};
}
