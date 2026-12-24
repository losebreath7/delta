const panel=document.getElementById('delta-storage');
const settings=document.querySelector('[data-preferences]');
const key='delta-save-cart-v1';
let choice=null;
try{choice=localStorage.getItem(key)}catch{}
panel.hidden=choice==='yes'||choice==='no';
settings.addEventListener('click',()=>{
 panel.hidden=false;
 panel.querySelector('button').focus({preventScroll:true});
});
panel.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{
 const value=button.dataset.choice;
 try{localStorage.setItem(key,value)}catch{}
 window.dispatchEvent(new CustomEvent('delta-save-cart',{detail:value}));
 panel.hidden=true;
 if(settings.getBoundingClientRect().top<innerHeight && settings.getBoundingClientRect().top>=0)settings.focus({preventScroll:true});
}));
window.addEventListener('storage',e=>{if(e.key===key||e.key===null)panel.hidden=!!e.newValue});
