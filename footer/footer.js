const footer=document.querySelector("#delta-footer");
// The source scenes use a custom mobile scroller. Resolve a footer anchor after initialization.
if(location.hash==='#delta-footer'){
 const go=()=>{const current=innerWidth>767?scrollY:document.querySelector('.body-inner').scrollTop;const y=footer.getBoundingClientRect().top+current;if(window.smoothScroll)window.smoothScroll.scrollTo(y,{immediate:true});else footer.scrollIntoView();};
 if(document.body.dataset.sceneReady==='true')requestAnimationFrame(go);
 else{const ready=new MutationObserver(()=>{if(document.body.dataset.sceneReady==='true'){ready.disconnect();requestAnimationFrame(go);}});ready.observe(document.body,{attributes:true,attributeFilter:['data-scene-ready']});}
}
