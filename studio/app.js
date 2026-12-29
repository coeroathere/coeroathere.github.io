'use strict';
const sharing=location.hash.startsWith('#report=');
const $=id=>document.getElementById(id), repo='coeroathere/coeroathere.github.io', branch='master', base='studio/data/', view=new URLSearchParams(location.search).has('view'), previewMode=new URLSearchParams(location.search).has('preview');
const KEYS=['project','name','desc','start','end','url','price','volume'], STORAGE='studio-v2-project';
let state={schema:2,period:'2026-12',works:[],materials:[],coverage:[]}, idx=-1, pic='', sha=null, token='', ownerPass='', sharePass='', action='save', preview=false, dirty=false;
const safe=u=>/^https:\/\//i.test(u||'')?escapeHtml(u):'', escapeHtml=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'), image=x=>/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x||'')?'<img loading="eager" src="'+x+'">':'',money=x=>Number(x||0).toLocaleString('ru-RU')+' ₽', date=x=>x?escapeHtml(x.replace('T',' ')):'Не установлено', status=s=>$('status').textContent=s;
function normalize(v){if(!v||!Array.isArray(v.works)||!/^\d{4}-\d{2}$/.test(v.period))throw Error('Неверный формат проекта');return {...v,schema:2,materials:v.materials||[],coverage:v.coverage||[]}}

const ledger='studio-prices-v3-', projectKey='studio-project-v3-';
function groupPromo(){
 if(state.period!=='2026-12')return;
 const find=id=>state.works.find(w=>w.id===id);
 if(find('dec-08')&&!find('dec-08').url&&find('dec-01')?.url?.includes('disk.yandex.ru/'))find('dec-08').url=find('dec-01').url;
 const main=find('dec-06'),edit=find('dec-07');
 if(!main||main.promoSplit)return;
 state.promoBeforeSplit={...main};
 if(edit)state.promoBeforeMerge=[{...main},{...edit}];
 main.name='«Консьерж» — горизонтальный проморолик для ЭКСПО · 1:04';
 main.desc='Сдал горизонтальный ролик 4К (3840 × 2160). В ролике показаны персональное сопровождение, индивидуальный маршрут и посещение выставки. В конце — экран с QR-кодом. Просьба продлить его показ относится к этому же ролику.';
 main.pic=frames['dec-06']?.[0]||edit?.pic||state.promoBeforeMerge?.[1]?.pic||main.pic;
 main.endDay='2026-12-01';main.startDay='';main.promoSplit=true;
 state.works=state.works.filter(w=>w!==edit);
 if(!find('dec-v'))state.works.splice(state.works.indexOf(main)+1,0,{id:'dec-v',project:main.project,name:'«Консьерж» — вертикальный проморолик для ЭКСПО',desc:'Подготовлен, не сдан. Согласование не подтверждено.',price:'',pic:'',url:'',on:false});
}
function local(){
 groupPromo();
 dirty=true;
 let saved=false;
 try{
 localStorage.setItem(ledger+state.period,JSON.stringify(state.works.map(({id,on,price})=>({id,on,price}))));
 saved=true;
 localStorage.setItem(projectKey+state.period,JSON.stringify(state));
 localStorage.setItem('studio-active-v3',state.period);
 status('Сохранено в этом браузере · '+new Date().toLocaleTimeString('ru-RU')+' · Для переноса на другое устройство скачай проект.');
 }catch{status((saved?'Цены сохранены, но весь проект не поместился.':'Браузер не сохранил изменения.')+' Скачай проект перед закрытием.')}
 updateTotal()
}
function restorePrices(rows){
 const byId=new Map(rows.filter(w=>w.id).map(w=>[w.id,w]));
 for(let w of state.works){const old=byId.get(w.id);if(old){w.price=old.price??'';w.on=old.on}}
}
const bottomTotal=document.createElement('footer');
bottomTotal.setAttribute('aria-live','polite');
$('inbox').after(bottomTotal);bottomTotal.id='itogo';$('total').hidden=true;
function updateTotal(){
 let a=selected(), missing=a.filter(w=>w.price===''||w.price==null).length;
 const n=a.reduce((s,w)=>s+Number(w.price||0),0);
 bottomTotal.innerHTML=a.length?'<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;background:#163f34;color:white;border-radius:16px;padding:22px 24px;margin-top:18px;break-inside:avoid"><div><b style="font-size:21px">'+(missing?'Итого по указанным ценам':'Итого')+'</b><div style="color:#d2e6df">Работ в отчёте · '+a.length+(missing?' · без цены '+missing:'')+'</div></div><strong style="font-size:clamp(28px,5vw,42px);white-space:nowrap;font-variant-numeric:tabular-nums">'+(missing===a.length?'—':money(n))+'</strong></div>':'';

}
function dates(w){return [['Начало',w.start||w.startDay],['Сдача',w.end||w.endDay]].filter(x=>x[1]).map(([k,v])=>k+' · '+date(v)).join('<br>')}
function selected(){return state.works.filter(w=>w.on)}
function gallery(w,i){
 if(w.id==='dec-v'&&!w.pic)return '<div class="gallery">Не сдан · вне расчёта</div>';
 const a=state.period==='2026-12'&&frames[w.id]?.length?frames[w.id]:[w.pic];
 return '<div class="gallery">'+a.map((p,j)=>'<figure data-open="'+i+'">'+(image(p)||'<span>Нет кадра</span>')+'</figure>').join('')+'</div>'
}
document.addEventListener('click',e=>{
 if(!e.target.matches('.gallery img'))return;
 const box=document.createElement('dialog');box.className='zoom';
 const a=Array.from(e.target.closest('.gallery').querySelectorAll('img'));let i=a.indexOf(e.target);
 box.innerHTML='<img><div><button>←</button><button>Закрыть</button><button>→</button></div>';
 const show=n=>{i=(n+a.length)%a.length;box.querySelector('img').src=a[i].src};
 const btn=box.querySelectorAll('button');btn[0].onclick=()=>show(i-1);btn[1].onclick=()=>box.close();btn[2].onclick=()=>show(i+1);box.onkeydown=k=>{if(k.key==='ArrowRight')show(i+1);if(k.key==='ArrowLeft')show(i-1)};
 box.onclose=()=>box.remove();document.body.append(box);show(i);box.showModal();
});
const counts=["1 итоговый ролик · 2 файла (обычный и HQ)\nВ составе — 1 клип, 1 тизер и 4 дудл-лекции.","1 ролик · сокращённый монтаж 10:06","3 анимационных ролика · 2 варианта для центра и 1 для кулис","1 анимированный фон · 1 зацикленный ролик на 12 секунд","3 анимационных баннера · 2 для ситиборда и 1 для ситиформата","1 горизонтальный проморолик · 4К · 1:04",null,"1 анимированная афиша · 9 файлов\n3 горизонтальных, 3 вертикальных, 1 слайдер, 1 лента и 1 дополнительная экранная версия. В папке на Диске — 8 файлов.","1 титр на прозрачном фоне · 2 варианта для круглого экрана","1 музыкальная подборка · 1 аудиофайл · 32:27","3 статичных изображения · 2 афиши и 1 заставка к фильму","1 ролик · расширенный монтаж 28:34","1 ролик · монтаж без сериальных эпизодов 13:15","1 радиоролик · 1 финальный WAV · 25 секунд","1 интерактивный прототип сайта"];
function quantity(w){
 if(w.volume)return w.volume;
 if(state.period!=='2026-12')return '';
 if(w.id==='dec-v')return '1 вертикальный проморолик · не сдан';
 return /^dec-\d\d$/.test(w.id)?counts[Number(w.id.slice(4))-1]||'':''
}
function scopeLine(w){
 const value=quantity(w);return value?'<p class="scope" style="border-left:4px solid #287559;padding:9px 12px;background:#edf5ee;color:#153e31;font-weight:650;white-space:pre-line"><span style="display:block;font-size:11px;letter-spacing:1px">ОБЪЁМ</span>'+escapeHtml(value)+'</p>':''
}
function render(){const edit=!view&&!preview;$('heading').textContent=edit?'Учёт работ':'Выполненные работы';$('mode').textContent=edit?'Редактор':'Просмотр отчёта';$('controls').hidden=!edit;$('inbox').hidden=!edit;$('setup').hidden=!edit||!!state.works.length;$('month').value=state.period;$('periodLabel').textContent=new Date(state.period+'-01T12:00:00').toLocaleString('ru-RU',{year:'numeric',month:'long'});$('cards').innerHTML=state.works.map((w,i)=>{if(!edit&&!w.on)return '';return '<article class="'+(!w.on?'unselected':'')+'">'+gallery(w,i)+'<div><small>'+escapeHtml(w.project)+'</small><h2>'+escapeHtml(w.name)+'</h2>'+scopeLine(w)+'<p>'+escapeHtml(w.desc)+'</p><div class="date">'+dates(w)+'</div>'+(safe(w.url)?'<a href="'+safe(w.url)+'" target="_blank" rel="noopener noreferrer">Открыть на '+(w.url.includes('disk.yandex.ru')?'Яндекс Диске':'сайте')+' ↗</a> ':'')+(edit?'<button data-edit="'+i+'">Изменить</button>':'')+'</div><div>'+(edit?'<label>Цена, ₽<input data-price="'+i+'" type="number" step="1" min="0" value="'+escapeHtml(w.price)+'" placeholder="—"></label><label><input type="checkbox" data-on="'+i+'" '+(w.on?'checked':'')+'> В отчёт</label>':'<strong>'+((w.price===''||w.price==null)?'':money(w.price))+'</strong>')+'</div></article>'}).join('');updateTotal();renderMaterials()}
function renderMaterials(){let q=$('search').value.toLowerCase();$('materialList').innerHTML='<p>'+escapeHtml(state.coverage.join('\n'))+'</p>'+state.materials.map((m,i)=>{if(!JSON.stringify([m.chat,m.file,m.date,m.url,m.context]).toLowerCase().includes(q))return '';return '<section class="material">'+image(m.thumb)+'<p>'+escapeHtml([m.chat,m.date,m.out?'Моя отправка':'Входящее',m.file].filter(Boolean).join(' · '))+'</p><small>'+escapeHtml((m.context||[]).join('\n'))+'</small><p>'+(safe(m.url)?'<a href="'+safe(m.url)+'" target="_blank" rel="noreferrer">Диск</a> ':'')+'<button data-attach="'+i+'">Привязать к работе</button></p></section>'}).join('')}
function edit(i,m){if(!$('volume'))$('name').parentElement.insertAdjacentHTML('afterend','<label>Объём работы<textarea id="volume" placeholder="Например, 3 баннера и 2 адаптации"></textarea></label>');idx=i;const w=state.works[i]||{on:true,price:''};for(let k of KEYS)$(k).value=w[k]??'';$('volume').value=quantity(w);$('included').checked=!!w.on;pic=w.pic||'';$('image').value='';if(m){if(m.url)$('url').value=m.url;if(m.thumb)pic=m.thumb;if(m.end)$('end').value=m.end;if(m.start)$('start').value=m.start;if(i<0){$('project').value=m.chat;$('name').value=m.file||'Новая работа'}}$('dialog').showModal()}
$('cards').onclick=e=>{if(e.target.dataset.edit!=null)edit(+e.target.dataset.edit)};
$('cards').oninput=e=>{let i=e.target.dataset.price;if(i!=null){state.works[i].price=e.target.validity.valid?e.target.value:'';local()}};
$('cards').onchange=e=>{let i=e.target.dataset.on;if(i!=null){state.works[i].on=e.target.checked;local();render()}};
$('add').onclick=()=>edit(-1);$('cancel').onclick=()=>$('dialog').close();
function frame(f){return new Promise((ok,no)=>{let v=document.createElement(f.type.startsWith('video')?'video':'img');v.muted=true;v.onerror=no;v.onload=v.onseeked=()=>{try{let c=document.createElement('canvas'),w=v.videoWidth||v.width,h=v.videoHeight||v.height,s=Math.min(560/w,315/h);c.width=560;c.height=315;let g=c.getContext('2d');g.fillRect(0,0,560,315);g.drawImage(v,(560-w*s)/2,(315-h*s)/2,w*s,h*s);ok(c.toDataURL('image/jpeg',.78))}catch(e){no(e)}finally{URL.revokeObjectURL(v.src)}};v.onloadedmetadata=()=>v.currentTime=v.duration*.33;v.src=URL.createObjectURL(f)})}
$('form').onsubmit=async e=>{e.preventDefault();let w=state.works[idx]||{id:crypto.randomUUID()},f=$('image').files[0];if($('start').value&&$('end').value&&$('start').value>$('end').value)return alert('Начало позже сдачи');if(f)try{pic=await frame(f)}catch{return alert('Не удалось получить кадр')}for(let k of KEYS)w[k]=$(k).value.trim();if(w.volume===quantity({...w,volume:''})||!w.volume)delete w.volume;if(w.start)w.startDay='';if(w.end)w.endDay='';w.pic=pic;w.on=$('included').checked;if(idx<0)state.works.push(w);$('dialog').close();local();render()};
$('search').oninput=renderMaterials;$('materialList').onclick=e=>{let k=e.target.dataset.attach;if(k==null)return;let j=prompt('Номер работы или 0 для новой:\n'+state.works.map((w,i)=>(i+1)+' · '+w.name).join('\n'),'0');if(j!==null&&/^\d+$/.test(j)&&+j<=state.works.length)edit(+j-1,state.materials[k])};
$('month').onchange=()=>{if(state.works.length&&!confirm('Начать новый месяц? Сначала сохрани старый проект.')){$('month').value=state.period;return}if(!$('month').value)return;state={schema:2,period:$('month').value,works:[],materials:[],coverage:[]};sha=null;initApp(true)};
function download(obj,name){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
$('export').onclick=()=>download(state,'tasks-'+state.period+'.json');$('import').onclick=()=>$('jsonFile').click();
$('jsonFile').onchange=async()=>{try{let d=JSON.parse(await $('jsonFile').files[0].text());if(d.items){if(d.period!==state.period)throw Error('Месяц подборки не совпадает с проектом');state.materials=d.items;state.coverage=d.status||[];for(let w of state.works){let m=d.items.find(m=>m.out&&m.url&&w.url===m.url);if(m){if(!w.pic&&m.thumb)w.pic=m.thumb;}}}else{if(state.works.length&&!confirm('Заменить текущий проект файлом?'))return;const old=state;state=normalize(d);if(old.period===state.period&&old.works.some(w=>w.price!==''&&w.price!=null)&&confirm('Сохранить текущие цены и выбор работ для совпадающих карточек?'))restorePrices(old.works);sha=null}local();render()}catch(e){status(e.message)}finally{$('jsonFile').value=''}};
$('preview').onclick=()=>{preview=true;render();$('status').hidden=true;$('mode').innerHTML='<button id="back">Назад в редактор</button>';$('back').onclick=()=>{preview=false;$('status').hidden=false;render()}};
const enc=new TextEncoder(),dec=new TextDecoder(),b64=a=>{let s='';a=new Uint8Array(a);for(let i=0;i<a.length;i+=16000)s+=String.fromCharCode(...a.slice(i,i+16000));return btoa(s)},unb=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
async function key(p,s){return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:s,iterations:600000},await crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function seal(o,p){let s=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));return {salt:b64(s),iv:b64(iv),cipher:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(p,s),enc.encode(JSON.stringify(o))))}}
async function open(o,p){return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb(o.iv)},await key(p,unb(o.salt)),unb(o.cipher))))}
function endpoint(period){return 'https://api.github.com/repos/'+repo+'/contents/'+base+period+'.json'}
async function api(period,opts={}){let h={Accept:'application/vnd.github+json',...opts.headers};if(token)h.Authorization='Bearer '+token;return fetch(endpoint(period),{...opts,headers:h,cache:'no-store'})}
async function readRemote(period){let r=await api(period);if(!r.ok)throw Error('GitHub · '+r.status);let o=await r.json();return {sha:o.sha,data:JSON.parse(dec.decode(unb(o.content.replace(/\s/g,''))))}}
function showSync(a){action=a;$('syncAction').textContent=a==='save'?'Сохранить на GitHub':'Загрузить';$('shareLabel').hidden=a!=='save';$('sharePass').required=a==='save';$('token').required=a==='save';$('token').value=token;$('ownerPass').value=ownerPass;$('sharePass').value=sharePass;$('sync').showModal()}
$('cloud').onclick=()=>showSync('save');$('load').onclick=()=>showSync('load');$('syncCancel').onclick=()=>$('sync').close();
$('syncForm').onsubmit=async e=>{e.preventDefault();let b=$('syncAction');b.disabled=true;try{token=$('token').value;ownerPass=$('ownerPass').value;sharePass=$('sharePass').value;if(action==='load'){let r=await readRemote(state.period);let d=await open(r.data.editor,ownerPass);state=normalize(d.project);sharePass=d.sharePass;sha=r.sha;local();localStorage.setItem(STORAGE+'-sha-'+state.period,sha);dirty=false;render();status('Загружено с GitHub')}else{let existing=await api(state.period);if(existing.ok){let v=await existing.json();if(v.sha!==sha)throw Error('На GitHub уже есть другая версия. Сначала загрузи её, чтобы не потерять изменения.')}else if(existing.status!==404)throw Error('GitHub · '+existing.status);else if(sha)throw Error('Файл на GitHub был удалён');let a=selected();if(!a.length)throw Error('Выбери хотя бы одну работу');let report={schema:2,period:state.period,works:a.map(w=>Object.fromEntries(['project','name','desc','start','end','startDay','endDay','url','pic','price','on','volume'].map(k=>[k,w[k]])))};let data={editor:await seal({project:{...state,materials:[],coverage:[]},sharePass},ownerPass),report:await seal(report,sharePass)},body={message:'Update encrypted work report '+state.period,branch,content:b64(enc.encode(JSON.stringify(data)))};if(sha)body.sha=sha;if(body.content.length>1250000)throw Error('Проект слишком большой для API. Удали лишние материалы из подборки или уменьши превью.');let r=await api(state.period,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw Error('GitHub · '+r.status);sha=(await r.json()).content.sha;localStorage.setItem(STORAGE+'-sha-'+state.period,sha);dirty=false;status('Сохранено. Страница Натальи: https://coeroathere.github.io/studio/?view=1&month='+state.period);let a1=document.createElement('a');a1.href='https://coeroathere.github.io/studio/?view=1&month='+state.period;a1.target='_blank';a1.rel='noopener';a1.textContent='Открыть отчёт';$('status').append(' ',a1)}$('sync').close()}catch(e){status(e.message);alert(e.message)}finally{b.disabled=false}};
$('unlock').onclick=async()=>{try{let r=await readRemote(state.period);state=normalize(await open(r.data.report,$('unlockPass').value));$('gate').hidden=true;render();status('')}catch{status('Отчёт не опубликован, недоступен или пароль неверный.')}};
const sheet="*{box-sizing:border-box}[hidden]{display:none!important}body{max-width:1200px;margin:auto;padding:28px;background:#f2f1ed;color:#202522;font:15px/1.5 -apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif}header,.hero,nav,.actions{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}header{border-bottom:1px solid #d5d7cf;padding-bottom:18px}.brand{font-weight:750;letter-spacing:1.8px}.brand span,.eyebrow,small,label{color:#69766e}.hero{padding:42px 0 24px}h1{font-size:clamp(34px,5vw,62px);letter-spacing:-.05em;line-height:1.06;margin:0}h2{font-size:21px;margin:6px 0;letter-spacing:-.5px}.eyebrow{margin:0 0 8px}#total{font-size:29px;font-weight:700}#total small{display:block;font-size:12px;font-weight:400}button,a,input,textarea{font:inherit;border:0;border-radius:8px;padding:10px 12px;color:inherit;background:#e4e6df}button,a{cursor:pointer}button:hover,a:hover{filter:brightness(.93)}.primary{background:#1b483a;color:white}nav{justify-content:flex-start;padding:12px 0}article{display:grid;grid-template-columns:220px 1fr 140px;gap:20px;align-items:center;background:white;border-radius:16px;padding:15px;margin:10px 0}article.unselected{opacity:.64}figure{aspect-ratio:16/9;margin:0;background:#dce1d8;color:#738077;border-radius:10px;display:grid;place-items:center;overflow:hidden;text-align:center}figure img{width:100%;height:100%;object-fit:contain;background:#151c18}a{display:inline-block;text-decoration:none;background:#dce9df;color:#1b483a}p{white-space:pre-line;margin:6px 0 12px}article input[type=number]{width:100%;font-size:21px}input[type=checkbox]{accent-color:#1b483a}dialog{border:0;border-radius:18px;width:min(94%,600px);padding:24px}dialog::backdrop{background:#162b2377}dialog label{display:block;margin:8px 0}dialog input:not([type=checkbox]),textarea{display:block;width:100%;margin-top:4px}textarea{min-height:80px}.dates{display:grid;grid-template-columns:1fr 1fr;gap:10px}details,#gate,#setup{padding:20px;background:white;border-radius:14px;margin:16px 0}summary{cursor:pointer}.material{padding:12px 0;border-bottom:1px solid #ddd}.material img{max-width:160px}#status{color:#9e4a22}#mode{font-size:12px;color:#53675d}.date{font-size:12px;margin:4px 0;color:#51665a}#search{width:100%;margin:12px 0}@media(max-width:680px){body{padding:14px}article{grid-template-columns:1fr}.dates{grid-template-columns:1fr}#total{width:100%}}\nfigure{grid-template-rows:100%;grid-template-columns:100%}article{break-inside:avoid}strong{white-space:nowrap}";
const layout=document.createElement('style');layout.textContent='figure{grid-template-rows:100%;grid-template-columns:100%}';layout.textContent+='.gallery{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.gallery figure:first-child{grid-column:1/-1}.gallery img{cursor:zoom-in}.zoom{width:96vw;max-width:1300px;background:#10201e;text-align:center;padding:12px}.zoom img{width:100%;height:78vh;object-fit:contain}.zoom button{margin:4px;color:#10201e}@media(min-width:681px){article{grid-template-columns:minmax(250px,42%) 1fr 145px}}';document.head.append(layout);
function makeReport(){
 preview=true;render();
 try{return '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>Отчёт · '+escapeHtml(state.period)+'</title><style>'+sheet+'</style><body><header class="brand">STUDIO / ОТЧЁТ</header><section class="hero"><div><p class="eyebrow">'+escapeHtml($('periodLabel').textContent)+'</p><h1>Выполненные работы</h1></div></section><main>'+$('cards').innerHTML.replaceAll('loading="lazy"','')+'</main><footer>'+bottomTotal.innerHTML+'</footer></body></html>'}
 finally{preview=false;$('status').hidden=false;render()}
}
function saveReport(){
 const a=selected();if(!a.length)return status('Выбери работы для отчёта.');
 const n=a.filter(w=>w.price==null||w.price==='').length;
 if(n&&!confirm('Без цены: '+n+'. Скачать перечень без итоговой суммы?'))return;
 const link=document.createElement('a');link.download='Report-'+state.period+'.html';
 link.href=URL.createObjectURL(new Blob([makeReport()],{type:'text/html;charset=utf-8'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),4000)
}
if(!view&&!sharing&&!previewMode){
 const b=document.createElement('button');b.textContent='Сохранить цены';b.onclick=local;$('controls').prepend(b);
 const r=document.createElement('button');r.className='primary';r.textContent='Скачать отчёт';r.onclick=saveReport;$('preview').after(r);
 const more=document.createElement('details');more.innerHTML='<summary>Дополнительно · GitHub</summary>';$('controls').after(more);more.append($('cloud'),$('load'));
 $('setup').textContent='Импортируй проект или добавь работу.';
}

async function getSeed(period){
 const file='tasks-'+period+'.json';
 if(period==='2026-12')try{
 const r=await fetch(file,{headers:{Range:'bytes=0-63919'}});
 if(r.status===200)return normalize(await r.json());
 if(r.headers.get('content-range')==='bytes 0-63919/40470193'){
 const end=await fetch(file,{headers:{Range:'bytes=40361658-40470192'}});
 if(end.headers.get('content-range')==='bytes 40361658-40470192/40470193')return normalize(JSON.parse(await r.text()+await end.text()))
 }
 }catch{}
 return normalize(await (await fetch(file,{cache:'no-store'})).json())
}
let pristine;
function composeURL(){
 if(!pristine||state.period!=='2026-12')throw Error('Для этого проекта используй «Скачать отчёт».');
 const a=selected();if(!a.length)throw Error('Выбери работы для отчёта.');
 const data=a.map(w=>{
 const ref=pristine.find(x=>x.id===w.id);
 if(!ref||ref.url!==w.url)throw Error('Есть свои файлы или ссылки. Для них используй «Скачать отчёт».');
 if(w.price!=null&&w.price!==''&&!/^\d{1,10}$/.test(String(w.price)))throw Error('Укажи цену в рублях · '+w.name+' (можно 0).');
 let diff={};for(const k of ['name','desc','project','start','end','startDay','endDay','volume'])if(w[k]!==ref[k])diff[k]=String(w[k]??'');
 return [w.id,w.price==null||w.price===''?'':Number(w.price),diff]
 });
 const link=location.origin+location.pathname+'?v=29696a1&read=1#report='+b64(enc.encode(JSON.stringify(data))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
 if(link.length>3800)throw Error('Ссылка слишком длинная. Скачай отчёт.');
 return link
}
function receive(){
 const list=JSON.parse(dec.decode(unb(location.hash.slice(8).replaceAll('-','+').replaceAll('_','/'))));
 if(!Array.isArray(list)||!list.length||list.length>15)throw Error();
 const used=new Set();
 state.works=list.map(([id,n,d])=>{
 const ref=pristine.find(x=>x.id===id);
 if(!ref||used.has(id)||n!==''&&!Number.isSafeInteger(n)||n<0)throw Error();
 used.add(id);const w={...ref,on:true,price:n};
 for(const k of ['name','desc','project','start','end','startDay','endDay','volume'])if(typeof d[k]==='string')w[k]=d[k];return w});
 state.materials=[];state.coverage=[];preview=true;render();status('')
}
if(!view&&!sharing&&!previewMode){
 const b=document.createElement('button');b.textContent='Скопировать ссылку с ценами';b.className='primary';$('controls').prepend(b);
 b.onclick=async()=>{let url;try{url=composeURL()}catch(e){status(e.message);return}
 try{await navigator.clipboard.writeText(url);status('Ссылка скопирована. Все, у кого она есть, увидят цены. После правок скопируй новую ссылку.')}catch{prompt('Скопируй ссылку с ценами',url)}};
}
const details={"dec-01":"Собрал программу для зала из клипа, тизера и четырёх дудл-лекций о городе, домах, профессиях и дорогах будущего. Между блоками поставил афишу, смонтировал музыку и титры. Два файла 2880 × 1620 — стандартный и HQ. Продолжительность 16 мин 35 с.","dec-02":"Сократил полнометражный мультфильм с 75 мин 56 с до 10 мин 06 с. Отобрал ключевые сцены и диалоги, пересобрал сюжет и подогнал стыки звука и изображения.","dec-12":"Собрал расширенную программу из материалов «Капитанов будущего». Подготовил полную версию этой подборки для показа продолжительностью 28 минут 34 секунды.","dec-13":"Из подборки исключил фрагменты сериалов и собрал отдельную короткую версию. Итоговый хронометраж — 13 минут 15 секунд.","dec-08":"Анимировал афишу и адаптировал композицию под горизонтальные и вертикальные экраны. Подготовил версии для слайдера 2816 × 576 и узкой ленты 2560 × 128.","dec-09":"Подготовил надпись «В кино в 2027» с прозрачным фоном для наложения на видео. Для круглого экрана сделал два варианта размещения титра.","dec-10":"Собрал предоставленные музыкальные треки в единую последовательность для показа. Подготовил отдельный звуковой файл продолжительностью около 32 минут 27 секунд.","dec-11":"Подготовил горизонтальную и вертикальную афиши в PNG. Отдельно сделал статичную заставку для показа перед началом фильма.","dec-03":"Сделал два варианта анимации для центрального экрана и подготовил графику для боковых экранов. Синхронизировал появление надписи «Шутка» с припевом.","dec-04":"Собрал анимированный фон для широкого сценического экрана 4992 × 1152. Зациклил 12-секундный фрагмент для непрерывного воспроизведения во время номера.","dec-05":"Подготовил два варианта для ситиборда 864 × 648 — «В любую погоду» и «Каждая деталь» — и вертикальную версию 1080 × 1920 для ситиформата. После уточнения размеров повторно адаптировал макеты.","dec-14":"Свёл звуковые дорожки радиоролика, внёс правки в микс и подготовил финальный 25-секундный WAV-файл."};
let frames={};
async function december(){
 status('Загрузка работ…');
 const [base,pics,...sets]=await Promise.all([getSeed('2026-12'),fetch('previews-2026-12.json').then(r=>r.json()),...['a','b','c'].map(l=>fetch('frames-'+l+'.json').then(r=>r.json()).catch(()=>({})))]);
 frames=Object.assign({},...sets);
 const old=sharing?null:state.works.length?state:null;
 state=base;
 for(let w of state.works){
 const c=old?.works.find(x=>x.id===w.id),pair=titles[w.id];
 const name=({'dec-01':'«Капитаны будущего» — клип, тизер и четыре дудл-лекции','dec-02':'«Капитаны будущего» — сокращение полнометражного мультфильма до 10 минут','dec-12':'«Капитаны будущего» — расширенная версия мультфильма · 28 мин 34 с','dec-13':'«Капитаны будущего» — версия без сериальных эпизодов · 13 мин 15 с'})[w.id]||pair?.[1]||w.name;
 w.original=w.desc;w.name=name;w.desc=details[w.id]||w.desc;w.pic=pics[w.id]||w.pic;
 }
 groupPromo();pristine=structuredClone(state.works);
 if(sharing){if(quoteMode)await showQuote();else receive();return}
 if(old){state=old;groupPromo();for(let w of state.works){
 const x=pristine.find(z=>z.id===w.id);if(!x)continue;
 if(titles[w.id]?.includes(w.name)||["Программа для зала · 16 мин 35 с","Сюжетный монтаж фильма · 10 мин 06 с","Монтаж для показа в зале"].includes(w.name))w.name=x.name;
 if(w.id==='dec-08'&&!w.url)w.url=x.url;
 if(w.id!=='dec-06'&&w.desc===x.original||w.id==='dec-05'&&w.desc==='Два варианта 864 × 648 и один 1080 × 1920. Повторная адаптация после уточнения размеров.')w.desc=x.desc;
 if(!w.pic||w.pic.length>5000000)w.pic=x.pic;
 }}
 if(previewMode){preview=true;status('')}else status('Цены сохраняются в этом браузере');render()
}
async function initApp(change=false){
 if(view){let p=new URLSearchParams(location.search).get('month');if(/^\d{4}-\d{2}$/.test(p||''))state.period=p;$('gate').hidden=false;render();$('cards').innerHTML='';$('total').textContent='';return}
 let prior,prices,legacy;
 try{
 const active=localStorage.getItem('studio-active-v3');
 if(!change&&/^\d{4}-\d{2}$/.test(active||''))state.period=active;
 prior=JSON.parse(localStorage.getItem(projectKey+state.period));
 legacy=JSON.parse(localStorage.getItem(STORAGE));
 prices=JSON.parse(localStorage.getItem(ledger+state.period));
 }catch{}
 if(sharing||state.period==='2026-12'){
 if(!sharing){if(prior?.works?.length)state=normalize(prior);else if(legacy?.period===state.period&&legacy.works.length)state=normalize(legacy)}
 try{await december();if(!sharing&&Array.isArray(prices)){restorePrices(prices);render()}return}catch(err){if(sharing){status('Не удалось открыть ссылку. Проверь, что она скопирована полностью.');return}}
 }
 if(prior)state=normalize(prior);
 else{
 let seed=null;
 status('Загрузка работ…');$('controls').hidden=true;
 try{if(typeof bundled!=='undefined'){if(state.period===bundled.period)seed=normalize(bundled)}
 else{const response=await fetch('tasks-'+state.period+'.json',{cache:'no-store'});if(response.ok)seed=normalize(await response.json())}}catch{}
 if(legacy?.period===state.period&&legacy.works?.length){
 state=normalize(legacy);
 if(seed)for(const w of state.works){
 let fresh=seed.works.find(x=>x.id===w.id);if(!fresh)continue;
 if(!w.pic&&fresh.pic&&fresh.pic.length<5000000)w.pic=fresh.pic;
 
 }
 }else if(seed)state=seed;
 }
 if(Array.isArray(prices))restorePrices(prices);
 if(state.period==='2026-12'&&state.works.length){
 try{
 const res=await fetch('previews-2026-12.json',{cache:'no-cache'});
 if(!res.ok)throw Error();
 const pics=await res.json();
 for(const w of state.works){
 if(!pics[w.id])continue;
 if(!image(w.pic?.length>5000000?'':w.pic)||(!prior&&!legacy))w.pic=pics[w.id];
 const pair=titles[w.id];
 if(pair&&pair[0]===w.name)w.name=pair[1];
 if(w.id==='dec-07'&&['Правка длительности финального титра','Увеличение длительности финального титра проморолика'].includes(w.name))w.name='«Консьерж» — продлить показ QR-кода в конце ролика';
 if(w.id==='dec-05'&&w.desc?.startsWith('Три формата,'))w.desc='Два варианта 864 × 648 и один 1080 × 1920.'+' Повторная адаптация после уточнения размеров.';
 if(w.id==='dec-06'&&!w.desc.includes('Кадр из'))w.desc+=' Кадр из баннера для ориентира.';
 if(w.id==='dec-07'&&!w.desc.includes('Кадр до'))w.desc+=' Кадр до правки.';
 }
 }catch{groupPromo();render();status('Не удалось получить превью. Перезагрузи страницу или импортируй проект.');return}
}
if(state.works.length)local();else status('Не удалось загрузить список. Можно импортировать JSON.');
 render()
}
const titles={"dec-01": ["Монтаж для зала", "Монтаж для показа в зале · 19 минут"], "dec-02": ["Сокращённый монтаж", "Сокращённый монтаж · около 10 минут"], "dec-03": ["Шутка", "«Шутка» — два варианта для центрального экрана и графика для кулис"], "dec-04": ["Снег-снежок", "«Снег-снежок» — зацикленный фон для сцены · 12 секунд"], "dec-05": ["Анимационные баннеры", "Три анимационных баннера для ситиборда и ситиформата"], "dec-06": ["Вертикальная версия проморолика", "Вертикальная адаптация проморолика для ЭКСПО"], "dec-07": ["Правка длительности финального титра", "Увеличение длительности финального титра проморолика"], "dec-08": ["Графика экранов", "Анимация афиши для экранов зала, слайдера и ленты"], "dec-09": ["Типографика", "Титр «В кино в 2027» и два варианта для круглого экрана"], "dec-10": ["Звуковая секвенция", "Монтаж музыкальной подборки для показа"], "dec-11": ["Статичные заставки", "Статичные афиши в двух ориентациях и заставка к фильму"], "dec-12": ["Расширенный монтаж", "Монтаж · 28 мин 34 с"], "dec-13": ["Короткий монтаж", "Монтаж без сериального контента · 13 мин 15 с"], "dec-14": ["Радиоролик", "Сведение и правки радиоролика VB"], "dec-15": ["Прототип сайта", "Интерактивный прототип сайта «Консьерж»"]};
const expanded=location.hash.startsWith('#report=Q2.');
const quoteMode=sharing&&(expanded||location.hash.startsWith('#report=Q1.'));
function extendedData(){
 const [tag,a,b,c,d,e]=location.hash.split('.');
 if(!d||!e)throw Error();
 return [a.split('-').map(x=>Number(x)*100),b.split('-').map(x=>Number(x)*100),c.split('-').map(Number),['https://disk.yandex.ru/i/'+d,'https://disk.yandex.ru/d/'+e]];
}
async function showQuote(){
 const [prices,before,refs,urls]=expanded?extendedData():JSON.parse(dec.decode(unb(location.hash.split('.')[1].replaceAll('-','+').replaceAll('_','/'))));
 const check=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(x=>Number.isSafeInteger(x)&&x>=0&&x<1e10);
 if(!check(prices,15)||!check(before,13)||!check(refs,expanded?77:26)||!Array.isArray(urls)||urls.length!==2||!urls.every(u=>/^https:\/\/disk\.yandex\.ru\/[di]\/[a-zA-Z0-9_-]+$/.test(u)))throw Error();
 const media=await fetch('frames-drafts.json').then(r=>r.json());
 for(const key of ['dec-v','dec-bg'])if(!media[key]?.length||!media[key].every(p=>image(p)))throw Error();
 Object.assign(frames,media);
 if(expanded){
  const extra=await fetch('frames-concept.json').then(r=>r.json());
  if(extra.concept?.length!==4||!extra.concept.every(p=>image(p)))throw Error();
  frames.concept=extra.concept;
  const pair=await fetch('frames-small.json').then(r=>r.json());
  if(pair.little?.length!==2||!pair.little.every(p=>image(p)))throw Error();
  frames.little=pair.little;
 }
 const ids=['01','02','03','04','05','06','08','09','10','11','12','13','14','bg','v'];
 const custom={
 '01':{name:'Программа для показа «Капитаны будущего» · 16:35',volume:'1 ролик · 1 клип, 1 тизер и 4 дудл-лекции · 2 экспорта'},
 '02':{name:'Сюжетный монтаж мультфильма до 10:06'},
 '03':{project:'Наш Новый год · Первый канал',name:'«Шутка» · графика для сцены',desc:'Подготовил два варианта для центра сцены — с морозным узором и со столом. Для обоих сделал общий фон кулис. Появление названия песни синхронизировал с припевом.',startDay:'2026-12-06'},
 '04':{project:'Наш Новый год · Первый канал',name:'«Снег-снежок» · 3D-анимация для сцены',desc:'Собрал композицию с центральной снежинкой, бликами и падающим снегом. Настроил движение и бесшовный цикл для широкого экрана 4992 × 1152.'},
 '06':{name:'«Консьерж» · горизонтальный проморолик для ЭКСПО',volume:'1 ролик · 16:9 · 3840 × 2160 · финал 1:05',desc:'Доработал видеоматериал ВДНХ, оформил титры и переходы, собрал финальную заставку с QR-кодом. По просьбе продлил показ последнего титра. Обе отправки входят в одну позицию.',startDay:'2026-11-25',endDay:'2026-12-02',start:'',end:'2026-12-02T12:21',url:urls[0]},
 '08':{volume:'1 анимированная афиша · 9 экранных версий',desc:'Адаптировал анимацию для трёх горизонтальных и трёх вертикальных экранов, слайдера 2816 × 576, ленты 2560 × 128 и дополнительного экрана. В общей папке доступны 8 версий афиши.'},
 '12':{name:'Расширенная программа «Капитаны будущего» · 28:34'},
 '13':{name:'«Капитаны будущего» без сериальных эпизодов · 13:15'},
 'bg':{project:'Наш Новый год · Первый канал',name:'«Новогодняя» · оформление сцены',volume:'1 дополнительный фон · 2 рабочих варианта',desc:'Собрал в Blender сцену с еловыми ветками, шарами и светящимися гирляндами. Проработал два рисунка движения огней и проверил стык анимации. После изменения объёма задания этот вариант не передавался на показ.'},
 'v':{name:'«Консьерж» · вертикальная версия для ЭКСПО',volume:'1 отдельный монтаж · 9:16 · 1080 × 1920 · 59,8 с',desc:'Заново скомпоновал планы под вертикальный экран, скорректировал кадрирование, разместил титры и логотип. Собрал вступление, переход к финальной карточке с QR-кодом и музыкальную дорожку. О готовности версии сообщил руководителю 2 декабря.'}
 };
 const source=(i,label)=>label+' · №'+refs[i];
 const notes={
 '01':source(13,'24.12 · состав программы')+' → '+source(14,'25.12 · ссылка на монтаж'),
 '02':source(15,'18.12 · отправлена ссылка на короткую версию'),
 '03':source(16,'06.12 · запрос оформления')+' → '+source(17,'09.12 · два варианта центра')+' → '+source(18,'файлы'),
 '04':source(19,'03.12 · уточнение формы снежинки')+' → '+source(20,'04.12 · отправлен ролик'),
 '05':source(21,'07.12 · требования к двум форматам наружной рекламы'),
 '06':source(7,'25.11 · цвет и титры')+' → '+source(9,'01.12 · первая отправка')+' → '+source(11,'02.12, 12:24 · получение новой версии подтверждено'),
 '08':source(22,'23.12 · сначала статика, затем зацикленная анимация'),
 '09':source(23,'24.12 · запрос финальной версии для круглого экрана'),
 '10':source(24,'24.12 · порядок треков для показа'),
 '11':source(25,'25.12 · запрос заставки перед началом фильма')
 };
 const trail={
 bg:[
 ['23.11 · 17:27','В исходном списке номеров есть «Новогодняя» Сержа и Александры Савельевой.',[0]],
 ['26.11 · 13:41–13:58','Менеджер прислала техническое задание и отдельно упомянула эту песню.',[1,2]],
 ['02.12 · 17:36','По дополнительным фонам ещё не было окончательного решения.',[3]],
 ['05.12 · 16:30','Я сообщил, что работаю над вторым фоном, и назвал «Новогоднюю».',[4,5]],
 ['05.12 · 16:31','Менеджер уточнила, что за мной остаётся один фон. Отдельная сдача «Новогодней» не подтверждена.',[6]]
 ],
 v:[
 ['25.11 · 14:30–14:35','Обсуждались доработка ролика ВДНХ, титры и показ в ЭКСПО. Отдельного указания на формат 9:16 в этих сообщениях нет.',[7,8]],
 ['01–02.12 · передача 16:9','Сначала отправил горизонтальный ролик, затем версию с более длинным финальным титром. Подтверждение получения относится к ней.',[9,10,11]],
 ['02.12 · 22:24','В переписке с руководителем сообщил, что подготовил и вертикальную версию. В доступной переписке отдельного заказа, передачи файла и приёмки 9:16 не нашёл.',[12]]
 ]};
 const intro={bg:'Была в исходном задании · объём изменился',v:'Отдельный заказ не подтверждён'};
 const caption={bg:'Рабочие рендеры от 5 декабря · два варианта одной сцены',v:'Кадры из монтажа от 2 декабря · 00:03, 00:10, 00:19, 00:32, 00:45, 00:57'};
 function extraDetails(){
 const idsFor=(...indexes)=>indexes.map(i=>'№'+refs[26+i]).join(' · ');
 const line=(date,txt,...indexes)=>'<div><b>'+date+'</b><br>'+txt+' <small>'+idsFor(...indexes)+'</small></div>';
 const stage='<section class="study" id="stage"><small>ПЕРВЫЙ КАНАЛ · НАШ НОВЫЙ ГОД</small><h2>Три фона по первоначальному заданию</h2><p>23 ноября в 17:26 менеджер поручила подготовить три фона к 7 декабря. Через минуту уточнила список песен, затем прислала техническое задание. 24 ноября подтвердила задачу по оформлению номеров для Первого канала.</p><small>Telegram · '+idsFor(0,1,2,3)+'</small>'+
 '<div class="q-stages"><div><b>01 · Снег-снежок</b><br>Эскизы, 3D-анимация и подготовка материалов к показу. Стоимость указана выше.</div><div><b>02 · Новогодняя</b><br>Концепция и рабочие рендеры. Объём задания впоследствии сократили. Стоимость вынесена на согласование ниже.</div><div><b>03 · Расскажи, Снегурочка</b><br>Концепция готова и показана. Финальная сборка и рендер в Blender оставались впереди.</div></div>'+
 '<p>«Шутка» появилась в переписке отдельно 6 декабря. В исходную тройку она не входила. <small>'+idsFor(4)+'</small></p></section>';
 const concept='<article class="q-card pending"><div class="q-text"><div class="q-head"><small>Наш Новый год · Первый канал</small><b class="flag">Без оценки</b></div><h2>«Расскажи, Снегурочка» · концепция сцены</h2><p class="flag">Концепция передана · анимация отложена</p><p class="scope" style="border-left:4px solid;padding:10px 12px;font-weight:650">1 концепция · 2 варианта оформления · 2 макета сцены</p>'+
 '<p>Собрал композицию из бумажных снежинок, ёлок и пряничных домиков в пастельных тонах. Продумал движение узора по принципу калейдоскопа. Показал, как рисунок переходит с центра сцены на боковые экраны. Для выпуска оставалось собрать сцену по отработанной схеме в Blender и отрендерить анимацию.</p>'+
 '<div class="history"><b>Переписка по третьему номеру</b>'+
 line('30.11 · 23:48–23:54','Отправил презентацию на три песни. Менеджер уточнила, какие элементы будут кроме домиков, и сообщила, что переслала материалы.',5,6,7,8)+
 line('01.12 · 00:19','Отправил второй PDF. Для третьего номера менеджер уточнила ориентир на стилистику советской мультипликации.',9,10)+
 line('01.12 · 00:21','Менеджер попросила продолжить работу над двумя песнями. Решение по «Снегурочке» отложили.',11,12)+'</div></div>'+
 '<div class="q-media q-concept">'+gallery({id:'concept'},-1)+'<small>Сверху — версия от 1 декабря, снизу — от 30 ноября. Слева эскиз, справа раскладка на экранах. Страницы 2 и 3 обеих презентаций.</small></div></article>';
 const minor='<section class="study" id="smallwork"><small>ОКТЯБРЬ — ДЕКАБРЬ 2026</small><h2>Поручения между основными проектами</h2><p>10 примеров из переписки с менеджером. Здесь видны и подготовка материалов, и срочные изменения. Ранее учтённые работы и повторные отправки не увеличивают декабрьский итог.</p><div class="history">'+
 line('08.10 · «Капитаны будущего» · заставка трейлера','Доработал блик на логотипе и передал отдельную пятисекундную заставку в MOV.',35,36)+
 line('15.10 · ВДНХ · согласование объёмных титров','Подготовил кадры с текстом для проверки размещения и хронометража до анимации. Собрал их в один PDF.',37,38)+
 line('19.10 · ЭКСПО · версия ролика для планшета','Адаптировал ролик для экрана 2560 × 1600. В тот же день передал MP4 длительностью 95 секунд.',39,40)+
 line('04.11 · 14:29 → 14:55 · ВДНХ · ретушь для публикации','Исправил кисть руки и пальцы статуи на изображении «Ваш личный ВДНХ на закате». Заменил встроенный логотип и доработал его читаемость на светлом фоне. Передал финальный JPEG после просмотра.',41,42,43)+
 line('05.11 · 16:38 → 16:42 · ЭКСПО · два срочных экспорта','Подготовил из двух исходников PSB файлы «Консьерж Осень» и «Консьерж 540 × 586». Оба JPEG отправил через четыре минуты после запроса.',44,45,46)+
 '<div class="q-media q-pair">'+gallery({id:'little'},-1)+'<small>Оба макета от 5 ноября · нажмите для увеличения</small></div>'+
 line('10.11 · 16:08 → 16:40 · «Больше возможностей»','Разместил логотип «Консьерж» на терракотовом постере. После просмотра сделал белую версию логотипа и передал итоговый JPEG.',47,48)+
 line('11.11 · «Консьерж» · фирменный шрифт','Нашёл и передал архив шрифта для оформления фотографий. Вёрстка будущих публикаций в эту работу не входит.',49,50)+
 line('23–24.11 · ВДНХ «Консьерж» · графика для видеомонтажа','Подготовил для передачи четыре элемента из существующего ролика — заставку 4К, появление QR-кода, объёмный логотип и пролёт стартовых логотипов. Вывел материалы с прозрачностью. Повторные экспорты учтены в одном комплекте.',3,13,14,15,16)+
 line('24–25.11 · «Капитаны будущего» · кадры для РЖД','Отобрал кадры из новых сцен полнометражного фильма, которых не было в сериале. Отправил подборку по ссылке, менеджер ответила благодарностью.',17,18,19)+
 line('01.12 · «Капитаны будущего» · тизер для просмотра','По просьбе менеджера подготовил MP4 для отправки в Telegram и передал файл. Это конвертация готового тизера.',20,21,22)+'</div></section>';
 return {stage,concept,minor};
 }

 const enhanced=expanded?extraDetails():null;
 if(expanded){
   const log=(n)=>'№'+refs[26+n];
   custom['04'].desc='Сделал две статичные пробы 9984 × 2304 со звездой и без неё. Доработал форму снежинки в центре и движение кристаллов. 4 декабря передал бесшовный цикл 4992 × 1152, а 6 декабря отправил ссылку на сценическую версию HAP.';
   custom['04'].volume='1 фон · 2 статичные пробы · 12-секундный цикл и сценическая версия';
   custom['04'].end='2026-12-06T00:16';
   notes['04']+=' → 06.12 · ссылка на HAP '+log(25)+'. Статичные пробы '+log(23)+' и '+log(24)+'. По кнопке доступен цикл MP4.';
   custom['08'].volume='1 афиша · на Диске 8 анимационных версий';
   custom['08'].desc='Подготовил 3 горизонтальные и 3 вертикальные адаптации, слайдер 2816 × 576 по маске и круговую ленту 2560 × 128. Для дополнительного экрана решение изменилось, когда работа уже шла. Отдельная сдача девятой версии не подтверждена.';
   notes['08']+=' · Изменение задания по экрану 23.12 '+log(26)+' → '+log(27)+' → '+log(28)+'.';
   custom['09']={name:'«В кино в 2027» и два макета для круглого экрана',volume:'1 титр на прозрачном фоне · 2 статичных варианта для круга',desc:'Вывел отдельный PNG для наложения на видео. Для кругового экрана подготовил два варианта надписи, проверил читаемость по высоте 128 пикселей. Анимация ленты учтена в комплекте экранной графики.'};
   notes['09']+=' · 23.12 PNG '+log(29)+' · 24.12 второй макет '+log(30)+'.';
   custom['14']={project:'Капитаны будущего · Детское радио',name:'Сведение проморолика для Детского радио',volume:'1 аудиоролик · 25 секунд · WAV',desc:'Собрал голос диктора и инструментальную фонограмму. Подогнал хронометраж под требования радио и убрал музыку на время дисклеймера. Все промежуточные миксы входят в одну работу.'};
   notes['14']='07.12 · задача '+log(31)+' → финальный WAV '+log(32);
   notes['11']+=' → 4К PNG '+log(33)+' → получение подтверждено '+log(34);
   custom['11']={desc:'Подготовил статичные версии афиши для горизонтального и вертикального экранов. Для начала фильма по срочному запросу убрал упоминания киноканикул и 2027 года и передал отдельную заставку 3840 × 2160.'};
   custom['06'].desc='Сделал цветокоррекцию материала ВДНХ, анимировал фирменные титры, доработал переходы с замочной скважиной и финальную заставку с QR-кодом. По просьбе продлил последний титр. Повторные отправки входят в одну позицию.';
   trail.bg.unshift(['23.11 · 17:26','Менеджер поручила сделать три фона к 7 декабря.',[26]]);
 }
 const rows=ids.map((k,i)=>({...pristine.find(w=>w.id==='dec-'+k),...custom[k],id:'dec-'+k,on:true,price:prices[i]}));
 state.works=rows;state.materials=[];state.coverage=[];preview=true;
 const label=(title,value)=>'<div class="q-line"><span>'+title+'</span><b>'+money(value)+'</b></div>';
 function card(k){
  const i=ids.indexOf(k),w=rows[i],draft=i>=13;
  const hist=draft?'<div class="history"><b>Как возникла работа</b>'+trail[k].map(([time,msg,idx])=>'<div><b>'+time+'</b><br>'+msg+' <small>'+idx.map(n=>'№'+refs[n]).join(' · ')+'</small></div>').join('')+'</div>':'';
  const pricing='<div class="q-price"><strong>'+money(w.price)+'</strong>'+(draft?'<small>К обсуждению</small>':before[i]!==w.price?'<small>Ранее '+money(before[i])+'</small>':'')+'</div>';
  const links=safe(w.url)?'<a href="'+safe(w.url)+'" target="_blank" rel="noopener noreferrer">'+(k==='06'?'Финальная версия 4К':k==='08'?'Папка с графикой':'Открыть на Яндекс Диске')+' ↗</a>':'';
  return '<article class="q-card '+(draft?'pending':'')+'"><div class="q-text"><div class="q-head"><small>'+escapeHtml(w.project)+'</small>'+pricing+'</div><h2>'+escapeHtml(w.name)+'</h2>'+(draft?'<b class="flag">'+intro[k]+'</b>':'')+scopeLine(w)+'<p>'+escapeHtml(w.desc)+'</p>'+(draft?hist:'<div class="date">'+dates(w)+'</div>')+(notes[k]?'<p class="q-src">Telegram · '+notes[k]+'</p>':'')+links+(k==='06'?' <a href="'+safe(urls[1])+'" target="_blank" rel="noopener noreferrer">Первая версия ↗</a>':'')+'</div><div class="q-media q-'+k+'">'+gallery(w,i)+(caption[k]?'<small>'+caption[k]+'</small>':'')+'</div></article>'
 }
 const group=(title,keys)=>'<h3>'+title+'</h3>'+keys.map(card).join('');
 const sum=a=>a.reduce((s,n)=>s+n,0),main=sum(prices.slice(0,13)),extra=sum(prices.slice(13));
 $('heading').textContent='Работы за декабрь';
 $('periodLabel').textContent='Декабрь 2026  /  Пересмотр стоимости';
 $('mode').textContent='На согласование';
 document.title='Декабрь 2026 · Работы и стоимость';
 $('controls').hidden=$('inbox').hidden=$('setup').hidden=true;
 $('cards').innerHTML=(expanded?'<div class="q-intro"><p>13 работ в основном расчёте. Ниже — дополнительные поручения, история трёх сценических фонов и два несданных проекта с отдельной оценкой.</p><div><button id="qstage">Три фона ↓</button> <button id="qminor">10 поручений ↓</button> <button id="qjump">На согласование ↓</button> <button id="qsum">К расчёту ↓</button></div></div>':'<div class="q-intro"><p>13 переданных работ и 2 подготовленные работы без сдачи. Изменённые цены показаны рядом с прежними. Кадры можно увеличить.</p><div><button id="qjump">Несданные работы ↓</button> <button id="qsum">К расчёту ↓</button></div></div>')+
 group('Капитаны будущего · 4 монтажа',['01','02','12','13'])+
 group('Капитаны будущего · графика и звук',['08','09','11','10'])+
 group('Наш Новый год · оформление двух номеров',['04','03'])+
 group('Консьерж · наружная реклама и ЭКСПО',['05','06'])+
 group('Радиореклама',['14'])+(expanded?enhanced.minor+enhanced.stage+enhanced.concept:'')+
 '<section id="drafts"><small>ОТДЕЛЬНОЕ РЕШЕНИЕ</small><h2>Подготовлено, но не сдано</h2><p>Две работы показаны отдельно от переданных. В каждой карточке есть кадры и хронология переписки.</p></section>'+card('bg')+card('v');
 bottomTotal.innerHTML='<div class="q-total"><h2>Расчёт на согласование</h2>'+label('Первоначальная оценка',sum(before))+label('Изменение стоимости тех же 13 позиций',main-sum(before))+label('Итого за 13 переданных работ',main)+'<hr>'+label('Дополнительный фон и вертикальный ролик',extra)+label('Итого, если согласованы обе работы',main+extra)+'<p>Оценка двух несданных работ указана отдельно. Их оплата пока не согласована.</p>'+(expanded?'<p>Концепция «Снегурочки» и 10 поручений из обзора за октябрь — декабрь не добавлены к сумме.</p>':'')+'</div>';
 $('qjump').onclick=()=>$('drafts').scrollIntoView();$('qsum').onclick=()=>bottomTotal.scrollIntoView({block:'end'});
 if(expanded){
  $('qstage').onclick=()=>$('stage').scrollIntoView();
  $('qminor').onclick=()=>$('smallwork').scrollIntoView();
 }
 status('');
}
if(quoteMode)layout.textContent+=`
.study{margin:28px 0 14px;padding:clamp(18px,3vw,34px);border:1px solid #c5d6cc;border-radius:20px;background:#f8fbf8;scroll-margin-top:12px}.study h2{font-size:clamp(22px,3vw,30px);line-height:1.15;margin:12px 0}.study .history{font-size:15px}.study .history>div{border-color:#9cbaa8;margin-top:18px}.q-stages{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(245px,100%),1fr));gap:14px;margin:20px 0}.q-stages>div{padding:16px;background:#e6f0e9;border-radius:14px}.q-stages b{display:inline-block;margin-bottom:8px}.q-concept .gallery{grid-template-columns:repeat(2,minmax(0,1fr))}.q-concept .gallery figure:first-child{grid-column:auto}.q-concept figure{aspect-ratio:2.15}.q-concept img{background:white}.q-pair .gallery{grid-template-columns:1.75fr 1fr;max-width:730px}.q-pair .gallery figure:first-child{grid-column:auto}.q-pair figure{aspect-ratio:auto;height:clamp(115px,23vw,255px)}.q-pair img{background:#e8e8e1;object-fit:contain}

.q-intro,.q-head,.q-line{display:flex;align-items:center;justify-content:space-between;gap:14px}.q-intro{flex-wrap:wrap;border-top:1px solid #ccd3cb;padding-top:16px}.q-intro p{max-width:620px;margin:0;color:#45574f}.q-intro button{color:#fafff7;background:#1a493b;margin:3px 0}.q-intro button+button{background:#dce7dc;color:#1b483a}
h3{margin:40px 0 14px;font-size:clamp(20px,3vw,26px);letter-spacing:-.7px}.q-card{grid-template-columns:46% minmax(0,1fr);gap:clamp(16px,3vw,38px);padding:clamp(15px,2.1vw,28px);margin:14px 0;border-radius:20px;break-inside:avoid}
.q-media{grid-column:1;grid-row:1}.q-text{grid-column:2;min-width:0}.q-card h2,#drafts h2{font-size:clamp(22px,2.1vw,29px);line-height:1.13;letter-spacing:-.75px;margin:14px 0}
.q-head{align-items:flex-start}.q-price{text-align:right;white-space:nowrap;line-height:1.2;font-variant-numeric:tabular-nums}.q-price strong{display:block;color:#154837;font-size:22px}.q-price small{display:block;margin-top:3px}.q-card small,.date,.q-src{color:#53655c;font-size:13px}.q-head>small{font-weight:600}.q-src{margin-top:10px;border-top:1px solid #e6ebe6;padding:10px 0 0}.q-card a{font-size:14px;margin:6px 0}.q-media small{display:block;margin-top:8px}.q-media .gallery{gap:7px}.q-media .gallery:has(figure:nth-child(3):last-child){grid-template-columns:1fr 1fr}.q-media .gallery:has(figure:nth-child(5):last-child){grid-template-columns:repeat(4,1fr)}.q-media .gallery:has(figure:nth-child(6):last-child) figure:first-child{grid-column:auto}
#drafts{background:#f6e5c7;color:#553b12;padding:25px;border-radius:18px;margin-top:44px;scroll-margin-top:12px}#drafts small,.flag,.pending .q-price strong{color:#854506}#drafts p{max-width:780px;margin:0}.pending .scope{background:#fff5e3!important;color:#684210!important;border-color:#ad731b!important}.q-v figure{aspect-ratio:9/16}.q-bg .gallery{grid-template-columns:1fr}.q-bg figure{aspect-ratio:13/3}.history{font-size:14px;margin-top:18px}.history>div{border-left:2px solid #d5b882;padding-left:14px;margin:10px 0}
.q-total{background:#133d34;color:#fff;padding:clamp(18px,4vw,48px);border-radius:20px;margin-top:26px;font-variant-numeric:tabular-nums}.q-total h2{margin:0 0 22px}.q-line{margin:10px 0;color:#dcebe1}.q-line b{white-space:nowrap}.q-line:nth-of-type(3),.q-line:last-of-type{font-size:clamp(18px,2.4vw,27px);color:white;line-height:1.2;font-weight:600;margin:18px 0}.q-total hr{border:0;border-top:1px solid #54766b;margin:25px 0}.q-total p{font-size:13px;color:#c2dace;margin:20px 0 0}
@media(max-width:780px){.q-card{grid-template-columns:minmax(0,1fr)}.q-text,.q-media{grid-column:1;grid-row:auto}.q-line{flex-wrap:wrap;gap:4px}.q-line b{margin-left:auto}.hero{padding:24px 0}.q-head>small{max-width:56%}.q-intro button{font-size:14px}}@media print{.q-intro button{display:none}.q-total{print-color-adjust:exact;break-inside:avoid}}
`;

initApp().then(()=>{if(location.hash==='#itogo')bottomTotal.scrollIntoView({block:'end'})});