const defaults=await fetch('./defaults.json',{cache:'no-store'});
export default await defaults.json();
