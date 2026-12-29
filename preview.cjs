const fs=require('node:fs');
const out='public';
fs.mkdirSync(out,{recursive:true});
for(const f of fs.readdirSync('.')){
 if(f.startsWith('.')||/^(public|node_modules|api|dist)$|\.(php|md|cjs|txt|xml|json)$/i.test(f))continue;
 fs.cpSync(f,out+'/'+f,{recursive:true,filter:path=>!path.endsWith('.php')});
}
function patch(f,fn){fs.writeFileSync(out+'/'+f,fn(fs.readFileSync(out+'/'+f,'utf8')))}
patch('index.html',s=>s.replace('index,follow,max-image-preview:large','noindex,nofollow'));
patch('catalog/catalog.js',s=>s.replace("window.deltaPublic?null:await fetch('/admin/api.php?action=public'","window.deltaPublic?null:await fetch('/admin/defaults.json'").replace("if(!cart.size||!permission.reportValidity())return;","if(!cart.size||!permission.reportValidity())return;statusNote.textContent='Демоверсия. Заказ не отправлен.';return;"));
patch('inquiry/inquiry.js',s=>s.replace('const data=new FormData(form);',"form.querySelector('.inquiry-note').textContent='Демоверсия. Заявка не отправлена.';return;const data=new FormData(form);"));
fs.writeFileSync('public/robots.txt','User-agent: *\\nDisallow: /\\n');
