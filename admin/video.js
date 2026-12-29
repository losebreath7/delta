const mb=n=>(n/1048576).toFixed(2)+' МБ';
async function convert(file,progress){
 const m=await import('./mediabunny.js');
 const input=new m.Input({formats:m.ALL_FORMATS,source:new m.BlobSource(file)});
 try{
  const track=await input.getPrimaryVideoTrack();
  if(!track)throw Error('Нет видеодорожки.');
  const duration=await track.computeDuration();
  if(!(duration>0&&duration<=300))throw Error('Выберите ролик длиной до 5 минут.');
  const w=track.displayWidth,h=track.displayHeight,scale=Math.min(1,1920/w,1080/h);
  const width=2*Math.round(w*scale/2),height=2*Math.round(h*scale/2);
  const bitrate=Math.floor(Math.min(4500000,700000000/duration,Math.max(500000,width*height*2.35)));
  const copy=track.codec==='avc'&&scale===1&&file.size*8/duration<=bitrate;
  const settings=copy?{codec:'avc'}:{codec:'avc',width,height,fit:'contain',bitrate,forceTranscode:true,frameRate:30,keyFrameInterval:2};
  const output=new m.Output({format:new m.Mp4OutputFormat({fastStart:'in-memory'}),target:new m.BufferTarget()});
  const job=await m.Conversion.init({input,output,video:t=>t.number===track.number?settings:{discard:true},audio:{discard:true}});
  if(!job.isValid)throw Error('Не удалось обработать видео. Попробуйте MP4 H.264 в Chrome или Edge на компьютере.');
  job.onProgress=progress;
  await job.execute();
  const video=new Blob([output.target.buffer],{type:'video/mp4'});
  if(video.size>104857600)throw Error('После сжатия осталось больше 100 МБ. Выберите более короткое видео.');
  return video;
 }finally{input.dispose()}
}
async function poster(v){
 await new Promise((ok,fail)=>{
   const timeout=setTimeout(()=>end(false),20000);
   function end(success){clearTimeout(timeout);v.onseeked=v.onloadedmetadata=v.onerror=null;success?ok():fail(Error('Не удалось прочитать кадр. Попробуйте MP4 H.264.'))}
   v.onerror=()=>end(false);
   v.onloadedmetadata=()=>{v.currentTime=Math.min(1,v.duration*.2)};
   v.onseeked=()=>end(true);
   v.load();
 });
 const c=document.createElement('canvas'),s=Math.min(1,1280/v.videoWidth,720/v.videoHeight);
 c.width=Math.round(v.videoWidth*s);c.height=Math.round(v.videoHeight*s);
 c.getContext('2d').drawImage(v,0,0,c.width,c.height);
 const jpg=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.84));
 if(!jpg)throw Error('Не удалось подготовить обложку.');
 v.currentTime=0;
 return jpg;
}
export async function show(root,request){
 let state=await request('promo',new FormData()),url,video,jpg;
 root.innerHTML=`<h3>Видео о DELTA</h3>
 <video style="display:block;width:100%;max-height:42vh;border-radius:14px;background:#070a10" controls muted playsinline preload="none"></video>
 <p>Деморежим. Видео обрабатывается на вашем устройстве и не отправляется на сайт клиента.</p><label>Заменить ролик<input type="file" accept="video/mp4,video/webm,video/quicktime,.mov"></label>
 <p>До 5 минут. Лучше всего подходит горизонтальное видео 16∶9. Браузер подготовит MP4 до 1080p без звука и обложку. Оригинал останется на компьютере.</p>
 <progress hidden max="1" style="width:100%;accent-color:#285bea"></progress>
 <p role="status"></p><div class="bar wrap"><button class="primary" disabled>Применить в демо</button><button class="reset">Вернуть исходный ролик</button></div><p style="margin-top:24px">Первый экран с кнопками</p><div style="display:flex;flex-wrap:wrap;gap:20px"><a href="/" target="_blank" rel="noopener">Открыть сайт</a></div>`;
 const q=x=>root.querySelector(x),player=q('video'),file=q('input'),status=q('[role=status]'),bar=q('progress'),save=q('.primary'),reset=q('.reset');
 function release(){if(url)URL.revokeObjectURL(url);url=video=jpg=null}
 function current(){release();player.src=state.src;player.poster=state.poster;reset.hidden=!state.id;save.disabled=true;file.value=''}
 function busy(on){bar.hidden=!on;bar.value=0;file.disabled=reset.disabled=on;save.disabled=on||!video||!jpg}
 function progress(text,n){bar.value=n;status.textContent=text+' · '+Math.round(n*100)+'%'}
 const obs=new MutationObserver(()=>{if(!root.isConnected){release();obs.disconnect()}});
 obs.observe(root.parentNode,{childList:true});
 current();
 file.onchange=async()=>{
  const src=file.files[0];if(!src)return;
  release();busy(true);progress('Оптимизация',0);
  try{
   video=await convert(src,n=>progress('Оптимизация',n));
   if(!root.isConnected)return;
   player.removeAttribute('poster');player.src=url=URL.createObjectURL(video);
   jpg=await poster(player);
   status.textContent=mb(src.size)+' → '+mb(video.size)+' · '+player.videoWidth+' × '+player.videoHeight+'. Проверьте ролик перед публикацией.';
  }catch(e){console.error(e);current();status.textContent='Видео на сайте не изменилось. '+e.message}
  finally{busy(false)}
 };
 function post(action,fields={}){
  const body=new FormData();body.set('version',state.id);
  for(const [k,v] of Object.entries(fields))body.set(k,v);
  return request('promo-'+action,body);
 }
 save.onclick=async()=>{
  busy(true);progress('Загрузка',0);
  try{
   const size=video.size,id=await post('start',{size}),step=524288;
   for(let offset=0;offset<size;offset+=step){
    if(!root.isConnected)return;
    await post('chunk',{id,offset,file:video.slice(offset,offset+step)});
    progress('Загрузка',Math.min(1,(offset+step)/size));
   }
   if(!root.isConnected)return;
   state=await post('finish',{id,file:jpg});current();status.textContent='Ролик заменён только в демо до обновления страницы.';
  }catch(e){status.textContent='Проверьте загрузку. '+e.message}
  finally{busy(false)}
 };
 reset.onclick=async()=>{
  if(!confirm('Вернуть первоначальное видео DELTA на сайт?'))return;
  busy(true);
  try{state=await post('reset');current();status.textContent='Исходное видео восстановлено.'}
  catch(e){status.textContent=e.message}finally{busy(false)}
 };
}
