// Each original text node returns to its parent after the wave. Never clone
// interactive elements, or replace their listeners, labels or accessible names.
const reduced = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
const skip = [
  'script','style','template','noscript','svg','canvas','textarea','select',
  'delta-ink','delta-row','#delta-boot','.skip','.catalog-sr-only',
  '[contenteditable]','[data-speed]','[role=status]','.split-line',
  // These have their own GSAP timelines, synchronised to horizontal travel.
  '.home-service-wrap .home-service-title','.home-service-wrap .home-service-desc',
  '.home-service-wrap .home-service-item-title','.home-service-wrap .home-service-item-desc',
  '.home-service-sub-title','.home-service-sub-desc','.home-service-mb-title .delta-benefits-heading'
].join(',');
const seen = new WeakSet();
const lastUpdate = new WeakMap();
const waiting = new Map();
const inView = new Set();
const running = new Set();
let observer, edgeObserver, timer;
function watcher(el){
  // The hero, fixed controls, dialogs and final footer can never cross 85%.
  return el.closest('#top,#delta-footer,dialog,button,.coverage-office,.delta-sector-track') || window!==window.top
    ? edgeObserver : observer;
}

function restore(ink) {
  running.delete(ink);
  if (ink.parentNode) ink.replaceWith(ink.original);
}

// Measure real line breaks without changing whitespace, word spacing or kerning.
function lines(node) {
  const range = document.createRange();
  range.selectNodeContents(node);
  if (range.getClientRects().length < 2) return [node.data];
  const parts = [];
  let start = 0, top;
  for (const word of node.data.matchAll(/\S+/gu)) {
    range.setStart(node,word.index);
    range.setEnd(node,word.index + word[0].length);
    const y = range.getBoundingClientRect().top;
    if (top !== undefined && Math.abs(y-top)>2) {
      parts.push(node.data.slice(start,word.index));
      start = word.index;
    }
    top = y;
  }
  parts.push(node.data.slice(start));
  return parts;
}

// Sample GSAP power1.inOut (quadratic) for native background-position animation.
const wave = Array.from({length:61},(_,i)=>{
  const t=i/60;
  const eased=t<.5 ? 2*t*t : 1-2*(1-t)**2;
  return {backgroundPositionX:70*(1-eased)+'%'};
});
function play(el) {
  const inks=waiting.get(el);
  waiting.delete(el);
  inView.delete(el);
  watcher(el).unobserve(el);
  const plan=inks.filter(ink=>ink.isConnected).map(ink=>[ink,lines(ink.original)]);
  let index=0;
  const offset=el.closest('.hero-actions') ? 200 : el.closest('.hero .lead') ? 100 : 0;
  for(const [ink,parts] of plan){
    running.add(ink);
    ink.dataset.playing='';
    ink.replaceChildren();
    const animations=parts.map(part=>{
      const row=document.createElement('delta-row');
      row.textContent=part;
      ink.append(row);
      return row.animate(wave,{duration:1200,delay:offset+100*index++,fill:'both'}).finished;
    });
    Promise.allSettled(animations).then(()=>restore(ink));
  }
}
function check(){
  clearTimeout(timer);
  if(!document.documentElement.classList.contains('booting')){
    for(const el of inView){
      if(!el.isConnected){waiting.delete(el);inView.delete(el);watcher(el).unobserve(el);continue}
      if(el.checkVisibility ? el.checkVisibility({opacityProperty:true,visibilityProperty:true}) :
        getComputedStyle(el).visibility==='visible') play(el);
    }
  }
  // Sticky scenes can fade in while their intersection stays unchanged.
  if(inView.size) timer=setTimeout(check,100);
}
function connect(){
  observer?.disconnect();
  edgeObserver?.disconnect();
  inView.clear();
  const update=entries=>{
    for(const entry of entries){
      if(!waiting.has(entry.target)) continue;
      if(entry.isIntersecting) inView.add(entry.target);
      else inView.delete(entry.target);
    }
    check();
  };
  edgeObserver=new IntersectionObserver(update);
  observer=new IntersectionObserver(update,{rootMargin:'0px 0px -'+Math.round(innerHeight*.15)+'px 0px'});
  for(const el of waiting.keys()) watcher(el).observe(el);
}
function register(node){
  const el=node.parentElement;
  if(!el || seen.has(node) || !/[\p{L}\p{N}]/u.test(node.data) || el.closest(skip)) return;
  seen.add(node);
  // A streaming sensor or changing form value must stay readable between ticks.
  if(el.childNodes.length===1){
    const now=performance.now(), previous=lastUpdate.get(el);
    lastUpdate.set(el,now);
    if(now-previous<1200) return;
  }
  const ink=document.createElement('delta-ink');
  ink.original=node;
  ink.hostElement=el;
  node.replaceWith(ink);
  ink.append(node);
  if(!waiting.has(el)){waiting.set(el,[]);watcher(el).observe(el)}
  else if(!waiting.get(el).some(old=>old.isConnected)) waiting.set(el,[]);
  waiting.get(el).push(ink);
}
function scan(root){
  if(root.nodeType===3) return register(root);
  if(root.nodeType!==1 || root.closest(skip)) return;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  const nodes=[];
  while(walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(register);
}
function start(){
  connect();
  scan(document.body);
  // SVG text has fill rather than CSS background-clip.
  const cities = new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting) continue;
      const label=entry.target;
      cities.unobserve(label);
      const gradient=document.createElementNS(label.namespaceURI,'linearGradient');
      gradient.id='delta-city-wave-'+cityId++;
      for(const [offset,color,alpha] of [[0,getComputedStyle(label).fill,1],[.3,getComputedStyle(label).fill,1],[.4,'#0016cb',1],[.5,'#0016cb',0]]){
        const stop=document.createElementNS(label.namespaceURI,'stop');
        stop.setAttribute('offset',offset);
        stop.setAttribute('stop-color',color);
        stop.setAttribute('stop-opacity',alpha);
        gradient.append(stop);
      }
      label.ownerSVGElement.append(gradient);
      label.style.fill='url(#'+gradient.id+')';
      label.style.stroke='none';
      const begin=performance.now();
      function tick(now){
        const t=Math.max(0,Math.min(1,(now-begin)/1200));
        if(t===1 || reduced.matches){
          label.style.removeProperty('fill');
          label.style.removeProperty('stroke');
          gradient.remove();
          return;
        }
        const x=-1.75*(t<.5 ? 1-2*t*t : 2*(1-t)**2);
        gradient.setAttribute('x1',x);
        gradient.setAttribute('x2',x+3.5);
        requestAnimationFrame(tick);
      }
      tick(begin);
    }
  });
  let cityId=0;
  document.querySelectorAll('.coverage-city-label').forEach(label=>cities.observe(label));
  const changes=new MutationObserver(records=>{
    for(const record of records){
      for(const node of record.addedNodes) if(node.isConnected) scan(node);
      for(const node of record.removedNodes){
        if(node.nodeType!==1 || node.isConnected || node.matches('delta-row')) continue;
        const clean=ink=>{
          const el=ink.hostElement;
          if(el && !el.isConnected){watcher(el).unobserve(el);waiting.delete(el);inView.delete(el)}
        };
        if(node.matches('delta-ink')) clean(node);
        else node.querySelectorAll('delta-ink').forEach(clean);
      }
    }
  });
  changes.observe(document.body,{childList:true,subtree:true});
  addEventListener('resize',connect);
  const stop=()=>{
    changes.disconnect();
    cities.disconnect();
    observer.disconnect();
    edgeObserver.disconnect();
    removeEventListener('resize',connect);
    clearTimeout(timer);
    for(const inks of waiting.values()) inks.forEach(restore);
    running.forEach(restore);
    waiting.clear();
    inView.clear();
  };
  reduced.addEventListener('change',stop,{once:true});
  addEventListener('beforeprint',stop,{once:true});
}
if(!reduced.matches && window.IntersectionObserver && Element.prototype.animate &&
  CSS.supports('background-clip','text')) start();
