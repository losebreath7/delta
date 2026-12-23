// Safari uses theme-color for the top bar. Match the two page edges independently.
const html=document.documentElement;
const theme=document.querySelector('meta[name=theme-color]');
const root=document.querySelector('.body-inner');
const topBar=document.querySelector('.delta-safe.top'),bottomBar=document.querySelector('.delta-safe.bottom');
const white='#ffffff',black='#000000',dark='#0c0c0c';
const regions=[
 ['#delta-footer','footer'],['#coverage',black],['#contact-inquiry',white],
 ['#delta-promo-video','#05090c'],['#partners',white],['#catalog','#0e1726'],
 ['#delta-hero-reveal-section','monitor'],['#situation-center','trip'],
 ['#about',white],['#who','intro'],['#top',black]
].map(([id,color])=>[document.querySelector(id),color]).filter(([el])=>el);
let upper=black,lower=black,job=0,tripTop=black,tripBottom=black;
// Vertical color stops from the two composited hero-blur layers.
const intro=[black,'#010003','#02010a','#05051f','#0b1856','#2450a8','#68a2e8','#bfe1fe','#f2faff',white];
function edgeAt(color,box,y,upperEdge){
 if(color==='intro')return intro[Math.min(9,Math.floor(10*(y-box.top)/box.height))];
 if(color==='monitor')return y-box.top < box.height*.40 ? white:black;
 if(color==='trip')return upperEdge?tripTop:tripBottom;
 return color;
}
function paint(){
 job=0;
 const height=innerWidth<=767?root.clientHeight:innerHeight;
 const first=topBar.offsetHeight+1,last=height-bottomBar.offsetHeight-1;
 let top,bottom;
 for(const [el,color] of regions){
  if(el.hidden||color==='monitor'&&el.parentElement.classList.contains('delta-dock')&&html.classList.contains('delta-compact-drive')&&!el.parentElement.classList.contains('is-present'))continue;
  const r=el.getBoundingClientRect();
  if(!top&&r.top<=first&&r.bottom>first)top=edgeAt(color,r,first,true);
  if(!bottom&&r.top<last&&r.bottom>=last)bottom=edgeAt(color,r,last,false);
  if(top&&bottom)break;
 }
 if(html.classList.contains('booting'))top=bottom=black;
 // Leave the footer gradient visible through the system insets.
 top=top||black;bottom=bottom||top;
 if(upper!==top){
  upper=top;
  theme.content=top==='footer'?black:top;
  html.style.setProperty('--edge-top',top==='footer'?'transparent':top);
 }
 if(lower!==bottom){
  lower=bottom;
  bottomBar.style.backgroundColor=bottom==='footer'?'transparent':'';
  html.style.setProperty('--edge-bottom',bottom==='footer'?black:bottom);
 }
}
function schedule(){if(!job)job=requestAnimationFrame(paint)}
export function updateEdges(x,d,p){
 let top='#0b1826',bottom='#10161d';
 if(x>.69){top=bottom=black}
 if(x>.91){top='#113351';bottom='#0e324c'}
 if(x>.985)top=bottom='#08393e';
 if(x>=1){
  top=d<140?'#08393e':'#56564c';
  bottom=d<190?'#08393e':'#09121a';
 }
 if(p>.008)bottom=white;
 if(p>.113)top=white;
 if(p>.55)bottom=dark;
 if(top!==tripTop||bottom!==tripBottom){tripTop=top;tripBottom=bottom;schedule()}
}
for(const target of [root,window])target.addEventListener('scroll',schedule,{passive:true});
for(const event of ['resize','pageshow','delta:catalog-layout','delta:edge-change'])window.addEventListener(event,schedule);
schedule();
