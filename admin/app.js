import initial from './initial.js';
const $=s=>document.querySelector(s), panel=$('#panel'), login=$('#login'), dialog=$('dialog'), fields=$('#fields'), search=$('[type=search]'), filter=$('.tools select');
const tabs={suppliers:['Поставщики','поставщика'],products:['Товары','товар'],categories:['Категории','категорию'],certificates:['Сертификаты','сертификат']};
let data, version, csrf, tab='promo', timer;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function notice(text){
  clearTimeout(timer);
  $('output').textContent=text;
  if(text) timer=setTimeout(()=>notice(''),4500);
}
let memory=structuredClone(initial),previous, examples=[{id:'one',name:'Пример заказа',phone:'+7 (000) 000-00-00',status:'Новая',type:'Заказ',date:new Date().toISOString(),task:'FMB920 × 2'},{id:'two',name:'Пример консультации',phone:'+7 (000) 000-00-00',status:'В работе',type:'Консультация',date:new Date(Date.now()-86400000).toISOString(),task:'Подберите датчик для грузовика.'}];
const original={src:'/delta-promo.mp4',poster:'/delta-promo-poster.jpg',id:''};
let promo=original,parts=[];
function clearPromo(){
 if(promo.id){URL.revokeObjectURL(promo.src);URL.revokeObjectURL(promo.poster)}
 promo=original;parts=[];
}
async function request(action,body){
 if(action==='promo')return promo;
 if(action==='promo-start'){parts=[];return 'demo'}
 if(action==='promo-chunk'){parts.push(body.get('file'));return true}
 if(action==='promo-finish'){
  const clip=new Blob(parts,{type:'video/mp4'});
  clearPromo();
  promo={id:'demo',src:URL.createObjectURL(clip),poster:URL.createObjectURL(body.get('file'))};
  return promo;
 }
 if(action==='promo-reset'){clearPromo();return promo}

 if(action==='upload')return URL.createObjectURL(body.get('image'));
 if(action==='save'){previous=memory;memory=JSON.parse(body.get('data'));return 'demo'}
 if(action==='restore'){[memory,previous]=[previous,memory];return true}
 if(action==='status'){let l=examples.find(l=>l.id===body.get('id'));l.status=body.get('status');if(l.status==='Завершена')delete l.name;return l}
 return {auth:true,data:structuredClone(memory),leads:examples,restore:!!previous,inbox:true}
}
$('#reset').onclick=()=>location.reload();
async function start(body){
  try{
    const r=await request(body?'login':'session',body);
    csrf=r.csrf;
    version=r.version;
    login.hidden=r.auth;
    $('#exit').hidden=true;panel.hidden=false;
    $('#setup').hidden=!r.setup;
    if(r.setup){
      $('#login h1').textContent='Первый вход';
      $('#pwd').textContent='Придумайте пароль от 12 символов';
      $('#login button').textContent='Создать пароль';
      login.password.autocomplete='new-password';
    }
    notice('');
    if(r.auth){login.reset();session=r;leads=r.leads||[];data={...structuredClone(initial),...r.data};render();}
  }catch(e){$('output').textContent=e.message;}
}
login.onsubmit=e=>{e.preventDefault();start(new FormData(login))};
$('#exit').onclick=async()=>{await request('logout',new FormData());location.reload()};
function options(selected){
  return data.categories.map(c=>'<option '+(selected===c?'selected':'')+'>'+esc(c)+'</option>').join('');
}
const sections={
  content:{about:'О компании',center:'Заголовок ситуационного центра',caption:'Описание центра',suppliers:'Заголовок поставщиков',heading:'Заголовок формы',intro:'Описание формы',footer:'Текст консультации в подвале'},
  contacts:{phone:'Телефон',wa:'WhatsApp',email:'Почта для обращений',city:'Город',address:'Адрес офиса',map:'Ссылка на карту',telegram:'Telegram',instagram:'Instagram'},
  seo:{title:'Заголовок страницы',description:'Описание для поиска',alt:'Описание изображения'}
};
let session={},leads=[];
const demo=document.body.hasAttribute('data-demo');
const actions={promo:'Видео',leads:'Заявки и заказы',contacts:'Контакты',content:'Тексты',seo:'SEO',settings:'Настройки'};
const groups=[['Каталог',['products','categories']],['Сайт',['content','promo','suppliers','certificates','contacts','seo']],['Управление',['leads','settings']]];
const listBox=$('#list');
async function commit(next){
  const body=new FormData();
  body.append('data',JSON.stringify(next));body.append('version',version);
  version=await request('save',body);data=next;session.restore=true;
}
function render(){
  $('nav').innerHTML=groups.map(([label,ids])=>'<small>'+label+'</small>'+ids.map(id=>`<button data-tab="${id}" class="${id===tab?'active':''}">${actions[id]||tabs[id][0]}${id==='leads'&&leads.some(l=>l.status==='Новая')?' •':''}</button>`).join('')).join('');
  const simple=!!actions[tab];
  $('#panel h1').textContent=actions[tab]||tabs[tab][0]+' · '+data[tab].length;
  $('#add').hidden=$('.tools').hidden=simple;
  listBox.onclick=null;
  if(tab==='promo'){
    const root=document.createElement('div');root.className='sheet';listBox.replaceChildren(root);
    import('./video.js?v=1').then(m=>m.show(root,request)).catch(()=>root.textContent='Не удалось открыть раздел. Обновите страницу.');
    return;
  }
  if(sections[tab])return page();
  if(tab==='settings')return settings();
  if(tab==='leads')return inbox();
  $('#add').textContent='+ Добавить '+tabs[tab][1];
  filter.hidden=tab!=='products';
  filter.innerHTML='<option value="">Все категории</option>'+options(filter.value);
  listBox.onclick=e=>{const b=e.target.closest('button');if(b)edit(+b.dataset.index)};
  list();
}
function page(){
  const target=tab, info=data[target];
  const preview=target==='seo'?`<aside><small>deltacs.kz</small><strong></strong><div></div></aside>`:'';
  listBox.innerHTML='<form class="sheet">'+preview+Object.entries(sections[target]).map(([k,label])=>{
    const attrs='name="'+k+'" '+(initial[target][k]?'required':'');
    const type=k==='email'?'email':['map','telegram','instagram'].includes(k)?'url':'text';
    return '<label>'+label+(!initial[target][k]?' · необязательно':'')+(['about','description','intro','heading','caption'].includes(k)?
      `<textarea ${attrs}>${esc(info[k])}</textarea>`:`<input type="${type}" ${attrs} value="${esc(info[k])}">`)+'</label>';
  }).join('')+(preview?`<label>Обложка для соцсетей<img class="poster" src="${esc(info.image)}" alt=""><input type="file" accept="image/jpeg,image/png,image/webp"></label>`:'')+'<button class="primary">Сохранить</button></form>';
  const form=$('.sheet');
  if(preview){
    form.oninput=()=>{
      $('aside strong').textContent=form.elements.title.value;
      $('aside div').textContent=form.elements.description.value;
    };
    form.oninput();
    $('input[type=file]').onchange=e=>{if(e.target.files[0])$('.poster').src=URL.createObjectURL(e.target.files[0])};
  }
  form.onsubmit=async e=>{
    e.preventDefault();const button=form.querySelector('button');button.disabled=true;
    try{
      const next=structuredClone(data);
      Object.keys(sections[target]).forEach(k=>next[target][k]=form.elements[k].value.trim());
      const file=form.querySelector('[type=file]')?.files[0];
      if(file){const fd=new FormData();fd.append('image',file);next.seo.image=await request('upload',fd)}
      await commit(next);notice('Изменения сохранены');
    }catch(e){notice(e.message)}finally{button.disabled=false}
  };
}
function settings(){
  listBox.innerHTML=`<div class="sheet"><h3>Резервная копия</h3><div class="bar wrap"><button id="backup">Скачать данные</button><button id="undo" ${session.restore?'':'disabled'}>Вернуть предыдущую версию</button></div><p>Копия содержит каталог, тексты и настройки сайта. Изображения, пароли и заявки хранятся отдельно.</p>
  <h3>Пароль</h3>${demo?'Смена пароля доступна после установки на хостинг.':'<form><label>Текущий пароль<input required type="password" autocomplete="current-password" name="current"></label><label>Новый пароль<input required type="password" minlength="12" autocomplete="new-password" name="new"></label><button class="primary">Сменить пароль</button></form>'}</div>`;
  $('#backup').onclick=()=>{
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='delta-content.json';a.click();
  };
  $('#undo').onclick=async()=>{
    if(!confirm('Вернуть данные сайта к предыдущему сохранению?'))return;
    try{const fd=new FormData();fd.append('version',version);await request('restore',fd);await start();notice('Версия восстановлена')}catch(e){notice(e.message)}
  };
  if(!demo)$('.sheet form').onsubmit=async e=>{
    e.preventDefault();const form=e.target;
    try{await request('password',new FormData(form));form.reset();notice('Пароль изменён')}catch(e){notice(e.message)}
  };
}
function inbox(){
  listBox.innerHTML='<div class="sheet"><div class="bar wrap"><b>'+(demo?'Примеры обращений':session.inbox?'Приём заявок включён':'Обращения направляются на почту')+'</b><button id="reload">Обновить</button></div><div id="leads"></div></div>';
  $('#reload').onclick=()=>start();
  const box=$('#leads');
  if(!leads.length)box.textContent='Заявок пока нет';
  leads.sort((a,b)=>b.date.localeCompare(a.date)).forEach(l=>{
    const row=document.createElement('details');
    row.innerHTML=`<summary>${esc(l.type)} · ${esc(l.status)}<small> ${new Date(l.date).toLocaleString('ru')}</small></summary>`+
      (l.name?`<b>${esc(l.name)}</b> · ${esc(l.phone)}<p>${esc(l.task)}</p><button>${l.status==='Новая'?'Взять в работу':'Завершить'}</button>`:'Контактные данные удалены');
    box.append(row);
    if(l.name)row.querySelector('button').onclick=async()=>{
      const status=l.status==='Новая'?'В работе':'Завершена';
      if(status==='Завершена'&&!confirm('Завершить и удалить персональные данные и текст обращения из панели?'))return;
      const body=new FormData();body.append('id',l.id);body.append('status',status);
      try{leads[leads.indexOf(l)]=await request('status',body);if(tab==='leads')render()}catch(e){notice(e.message)}
    };
  });
}
function list(){
  $('#list').innerHTML=data[tab].map((item,i)=>{
    const name=item.name??item;
    if(!name.toLowerCase().includes(search.value.trim().toLowerCase())||(!filter.hidden&&filter.value&&item.category!==filter.value)) return '';
    const subtitle=item.category??(tab==='categories'?'Товаров в категории — '+data.products.filter(p=>p.category===name).length:'');
    return `<button class="row" data-index="${i}">${item.image?'<img loading="lazy" src="'+esc(item.image)+'" alt="">':''}<span>${esc(name)}<small>${esc(subtitle)+(item.hidden?" · Скрыт":"")}</small></span></button>`;
  }).join('')||'<p>Нет записей</p>';
}
$('nav').onclick=e=>{if(e.target.dataset.tab){tab=e.target.dataset.tab;search.value=filter.value='';render()}};
search.oninput=filter.onchange=list;

$('#add').onclick=()=>edit(-1);
$('#close').onclick=()=>dialog.close();
const error=msg=>$('small[role=alert]').textContent=msg;
function edit(index,copy){
  const fresh=index===-1, product=tab==='products', category=tab==='categories';
  const old=data[tab][index];
  const item=structuredClone(copy??old??(category?'':product?{id:crypto.randomUUID(),category:filter.value||data.categories[0],specs:[],gallery:[],price:null}:{}));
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
  if(product){
    fields.insertAdjacentHTML('afterbegin',`<div class="bar wrap"><label class="switch"><input type="checkbox" id="visible" ${item.hidden?'':'checked'}> Показывать на сайте</label>${fresh?'':'<button type="button" id="duplicate">Дублировать</button>'}</div>`);
    fields.insertAdjacentHTML('beforeend',`<details><summary>SEO товара</summary><label>Заголовок<input id="seoTitle" placeholder="Название и категория" value="${esc(item.seoTitle)}"></label><label>Описание<textarea id="seoDescription" placeholder="Краткое описание товара">${esc(item.seoDescription)}</textarea></label></details>`);
    if(!fresh)$('#duplicate').onclick=()=>{dialog.close();edit(-1,{...old,id:crypto.randomUUID(),hidden:true,name:old.name+' (копия)',seoTitle:'',seoDescription:''})};
  }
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
    box.innerHTML=`<label>${gallery?'Галерея товара':product?'Обложка товара':tab==='suppliers'?'Логотип':'Скан сертификата'} · JPG, PNG, WebP<input type="file" accept="image/jpeg,image/png,image/webp" ${gallery?'multiple':''}></label>
    <div class="photos">${files.map((src,i)=>`<div><a href="${esc(src)}" target="_blank" rel="noopener"><img src="${esc(src)}" alt="Фото ${i+1}"></a>${gallery?`<button type="button" data-left="${i}" aria-label="Переместить влево" ${i?'':'disabled'}>←</button><button type="button" data-del="${i}" aria-label="Убрать фото">×</button>`:''}</div>`).join('')}</div>`;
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
    dialog.querySelectorAll('footer button,#close,input[type=file],#duplicate').forEach(b=>b.disabled=value);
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
          item.hidden=!$('#visible').checked;
          item.seoTitle=$('#seoTitle').value.trim();item.seoDescription=$('#seoDescription').value.trim();
          item.category=$('#cat').value;
          item.description=$('#brief').value;
          item.details=$('#full').value;
          item.specs=Array.from(fields.querySelectorAll('.spec'),row=>({name:row.children[0].value.trim(),value:row.children[1].value.trim()}));
        }
      }
      rows.splice(+$('#order').value-1,0,category?name:item);
    }
    busy(true);
    try{
      await commit(next);
      dialog.close();search.value=filter.value='';render();notice(remove?'Удалено в демо':'Сохранено в демо');
    }catch(e){error(e.message)}finally{busy(false)}
  }
  $('#remove').onclick=()=>save(true);
  $('#edit').onsubmit=e=>{e.preventDefault();save(false)};
  dialog.showModal();dialog.scrollTop=0;
}
start();
