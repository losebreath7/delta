import initial from './initial.js';
const $=s=>document.querySelector(s), panel=$('#panel'), login=$('#login'), dialog=$('dialog'), fields=$('#fields'), search=$('[type=search]'), filter=$('.tools select');
const tabs={products:['Товары','товар'],categories:['Категории','категорию'],certificates:['Сертификаты','сертификат']};
let data, version, csrf, tab='products', timer;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function notice(text){
  clearTimeout(timer);
  $('output').textContent=text;
  if(text) timer=setTimeout(()=>notice(''),4500);
}
async function request(action,body){
  const res=await fetch('api.php?action='+action,body?{method:'POST',headers:{'X-CSRF':csrf},body}:{cache:'no-store'});
  if(!res.headers.get('content-type')?.includes('application/json'))throw Error('Для работы панели включите PHP 8.1+ на хостинге.');
  const result=await res.json();
  if(!res.ok) throw Error(result.error);
  return result;
}
async function start(body){
  try{
    const r=await request(body?'login':'session',body);
    csrf=r.csrf;
    version=r.version;
    login.hidden=r.auth;
    $('#exit').hidden=panel.hidden=!r.auth;
    $('#setup').hidden=!r.setup;
    if(r.setup){
      $('#login h1').textContent='Первый вход';
      $('#pwd').textContent='Придумайте пароль от 12 символов';
      $('#login button').textContent='Создать пароль';
      login.password.autocomplete='new-password';
    }
    notice('');
    if(r.auth){login.reset();data=r.data||structuredClone(initial);render();}
  }catch(e){$('output').textContent=e.message;}
}
login.onsubmit=e=>{e.preventDefault();start(new FormData(login))};
$('#exit').onclick=async()=>{await request('logout',new FormData());location.reload()};
function options(selected){
  return data.categories.map(c=>'<option '+(selected===c?'selected':'')+'>'+esc(c)+'</option>').join('');
}
function render(){
  $('nav').innerHTML=Object.entries(tabs).map(([id,[label]])=>`<button data-tab="${id}" class="${id===tab?'active':''}">${label}</button>`).join('');
  $('#panel h1').textContent=tabs[tab][0]+' · '+data[tab].length;
  $('#add').textContent='+ Добавить '+tabs[tab][1];
  filter.hidden=tab!=='products';
  filter.innerHTML='<option value="">Все категории</option>'+options(filter.value);
  list();
}
function list(){
  $('#list').innerHTML=data[tab].map((item,i)=>{
    const name=item.name??item;
    if(!name.toLowerCase().includes(search.value.trim().toLowerCase())||(!filter.hidden&&filter.value&&item.category!==filter.value)) return '';
    const subtitle=item.category??(tab==='categories'?'Товаров в категории — '+data.products.filter(p=>p.category===name).length:'');
    return `<button class="row" data-index="${i}">${item.image?'<img loading="lazy" src="/'+esc(item.image)+'" alt="">':''}<span>${esc(name)}<small>${esc(subtitle)}</small></span></button>`;
  }).join('')||'<p>Нет записей</p>';
}
$('nav').onclick=e=>{if(e.target.dataset.tab){tab=e.target.dataset.tab;search.value=filter.value='';render()}};
search.oninput=filter.onchange=list;
$('#list').onclick=e=>{const b=e.target.closest('button');if(b)edit(+b.dataset.index)};
$('#add').onclick=()=>edit(-1);
$('#close').onclick=()=>dialog.close();
const error=msg=>$('small[role=alert]').textContent=msg;
function edit(index){
  const fresh=index===-1, product=tab==='products', category=tab==='categories';
  const old=data[tab][index];
  const item=structuredClone(old??(category?'':product?{id:crypto.randomUUID(),category:filter.value||data.categories[0],specs:[],gallery:[],price:null}:{}));
  $('h2').textContent=fresh?'Добавить '+tabs[tab][1]:'Изменить '+tabs[tab][1];
  error('');
  $('#remove').hidden=fresh;
  fields.innerHTML=`<label>Название<input id="name" required maxlength="160" value="${esc(category?item:item.name)}"></label>
  ${product?`<label>Категория<select id="cat" required>${options(item.category)}</select></label>
  <label>Краткое описание<textarea id="brief">${esc(item.description)}</textarea></label>
  <label>Полное описание<textarea id="full" rows="7">${esc(item.details)}</textarea></label>`:''}
  ${!category?'<div id="cover"></div>':''}
  ${product?'<div id="gallery"></div><h3>Характеристики</h3><div id="specs"></div><button type="button" id="more">+ Характеристика</button>':''}
  <label>Позиция в списке<input id="order" type="number" min="1" max="${data[tab].length+Number(fresh)}" value="${fresh?data[tab].length+1:index+1}" required></label>`;
  function spec(s={}){
    const row=document.createElement('div');
    row.className='bar spec';
    row.innerHTML=`<input required aria-label="Параметр" placeholder="Параметр" value="${esc(s.name)}"><input required aria-label="Значение" placeholder="Значение" value="${esc(s.value)}"><button type="button" aria-label="Убрать характеристику">×</button>`;
    row.lastChild.onclick=()=>row.remove();
    $('#specs').append(row);
  }
  function photos(gallery){
    const box=$(gallery?'#gallery':'#cover');
    const files=gallery?item.gallery||[]:item.image?[item.image]:[];
    box.innerHTML=`<label>${gallery?'Галерея товара':product?'Обложка товара':'Скан сертификата'} · JPG, PNG, WebP<input type="file" accept="image/jpeg,image/png,image/webp" ${gallery?'multiple':''}></label>
    <div class="photos">${files.map((src,i)=>`<div><a href="/${esc(src)}" target="_blank" rel="noopener"><img src="/${esc(src)}" alt="Фото ${i+1}"></a>${gallery?`<button type="button" data-left="${i}" aria-label="Переместить влево" ${i?'':'disabled'}>←</button><button type="button" data-del="${i}" aria-label="Убрать фото">×</button>`:''}</div>`).join('')}</div>`;
    box.onclick=e=>{
      const {del,left}=e.target.dataset;
      if(del!=null) files.splice(+del,1);
      else if(left!=null) files.splice(left-1,0,...files.splice(+left,1));
      else return;
      photos(true);
    };
    box.querySelector('input').onchange=async e=>{
      busy(true);error('Загружаю…');
      try{
        for(const file of e.target.files){
          const body=new FormData();body.append('image',file);
          const url=await request('upload',body);
          if(gallery)(item.gallery??=[]).push(url);else item.image=url;
        }
        error('');
      }catch(e){error(e.message)}finally{photos(gallery);busy(false)}
    };
  }
  if(!category)photos(false);
  if(product){photos(true);item.specs.forEach(spec);$('#more').onclick=()=>spec()}
  function busy(value){
    dialog.oncancel=e=>{if(value)e.preventDefault()};
    dialog.querySelectorAll('footer button,#close,input[type=file]').forEach(b=>b.disabled=value);
  }
  async function save(remove){
    const next=structuredClone(data), rows=next[tab];
    if(!fresh)rows.splice(index,1);
    const name=$('#name').value.trim();
    if(remove){
      if(category&&next.products.some(p=>p.category===old))return error('Сначала перенесите товары в другую категорию.');
      if(!confirm('Удалить «'+(old.name??old)+'» с сайта?'))return;
    }else{
      if(!name)return error('Введите название.');
      if(category){
        if(['Всё',...rows].some(c=>c.toLowerCase()===name.toLowerCase()))return error('Это название уже занято.');
        next.products.forEach(p=>{if(p.category===old)p.category=name});
      }else{
        if(!item.image)return error('Добавьте изображение.');
        item.name=name;
        if(product){
          item.category=$('#cat').value;
          item.description=$('#brief').value;
          item.details=$('#full').value;
          item.specs=Array.from(fields.querySelectorAll('.spec'),row=>({name:row.children[0].value.trim(),value:row.children[1].value.trim()}));
        }
      }
      rows.splice(+$('#order').value-1,0,category?name:item);
    }
    const body=new FormData();
    body.append('data',JSON.stringify(next));body.append('version',version);
    busy(true);
    try{
      version=await request('save',body);data=next;
      dialog.close();search.value=filter.value='';render();notice(remove?'Удалено с сайта':'Сохранено на сайте');
    }catch(e){error(e.message)}finally{busy(false)}
  }
  $('#remove').onclick=()=>save(true);
  $('#edit').onsubmit=e=>{e.preventDefault();save(false)};
  dialog.showModal();dialog.scrollTop=0;
}
start();
