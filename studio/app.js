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
const proofFiles={
 '01':'kapitany_20min_v1.mp4 · kapitany_20min_v1_hq.mp4 · 16:35',
 '02':'kapitany_10min_v7.mp4 · 10:06',
 '03':'Два файла Center и один Kulisi · 4608 × 2304 · HAP',
 '04':'sneg-snezhok-crystal-loop-4992x1152.mp4 · 12 секунд. Сценические версии центра и кулис по 2:42.',
 '05':'cityboard-864x648-detail.mp4 · cityboard-864x648-weather.mp4 · cityformat-1080x1920-detail.mp4',
 '06':'concierge-service-26v-titles-plus-2s.mp4 · 3840 × 2160 · 1:05',
 '08':'6 видео по 15 секунд · слайдер 2816 × 576 · лента 2560 × 128',
 '09':'В кино  в2027_00000.png · 175,5 КБ · 23.12, 19:30. Два варианта надписи для круглого экрана переданы 24.12.',
 '10':'капитаны будущего музыка_mixdown.wav · 327,6 МБ · 24.12, 01:39 · Telegram №359353',
 '11':'капитаны будущего_3840x2160_15s (0-00-10-00).png · 7,6 МБ · 25.12, 17:39',
 '12':'kapitany_30min.mp4 · 28:34,40 · 1920 × 1080 · 689,6 МБ · 25.12.2026',
 '13':'kapitany_15min.mp4 · 13:15,70 · 1920 × 1080 · 320,2 МБ · 25.12.2026',
 '14':'VB radio_mixdown2.wav · 6,9 МБ · 07.12, 14:34',
 bg:'Два эскиза сцены, шесть поисковых композиций и два рабочих рендера Blender.',
 v:'concierge-vertical-archive-v4.mp4 · 1080 × 1920 · 25 кадров/с · 92,8 МБ',
 concept:'journey-dna-to-mockup.pdf и journey-dna-to-mockup2.pdf · страницы 2 и 3'
};
const timelineFrames={
 '12':[1500,556,168,630,1488,1310,1372,3750,5902,2360,2552,270,422,2500,150,368,125,332,1575,368,1356,1295,1658,847,8410,1182,414],
 '13':[1500,556,168,629,1433,1385,423,2511,150,367,1610,332,1693,368,1356,1295,1672,847,1182,415]
};
function editStrip(k){
 const a=timelineFrames[k];
 if(!a)return '';
 const sum=a.reduce((n,x)=>n+x,0);
 return '<div class="edits"><small>Монтажный лист · '+a.length+' фрагментов · '+sum.toLocaleString('ru-RU')+' кадров</small><div>'+a.map(n=>'<i style="flex:'+n+'"></i>').join('')+'</div><small>Длина отрезков соответствует хронометражу фрагментов при 25 кадрах/с.</small></div>';
}
const shortFiles=[
 ['MOV','Титры открытие Trailer 3 5s.mov','08.10 · 18:20 · 353 МБ'],
 ['PDF','concierge-frames 3dtexts.pdf','15.10 · 20:34 · 49,9 МБ'],
 ['MP4','vdnh-concierge_2560x1600_95s.mp4','19.10 · 21:12 · 160,1 МБ'],
 ['JPEG','Ваш-личный-ВДНХ-на-закате.jpg','04.11 · 14:55 · 747,6 КБ',[0],'Копия изображения из проекта'],
 ['JPEG','Консьерж_Осень.jpg · Консьерж_540х586.jpg','05.11 · 16:42 · 815,3 КБ и 2,1 МБ',[], 'Два изображения для ЭКСПО'],
 ['JPEG','Терракотовый_постер_«Больше_возможностей».jpg','10.11 · 16:40 · 493,8 КБ'],
 ['ZIP','AGOptCyrillic.zip','11.11 · 18:59 · 107,2 КБ',[1],'Образец начертания из папки проекта'],
 ['MOV','vdnh-concierge_intro 4k.mov · concierge_QR.mov · concierge_3dlogo.mov · concierge_start-logos_1.mov','24.11 · 14:19–18:00 · 4 элемента',[2,3],'Кадры заставки и QR-кода'],
 ['WEB','Подборка кадров из полнометражного фильма для РЖД','25.11 · 14:26 · Срок действия ссылки Wfolio истёк'],
 ['MP4','Капитаны будущего_Тизер_XIb.mp4','01.12 · 09:43 · 35,4 МБ',[4],'Кадр из исходного MOV']
];
const teaserURL='https://disk.yandex.ru/i/3JAaux996LII2g';
function sourceAnchor(k,label){
 const u=new URL(location.origin+location.pathname);
 u.searchParams.set('v',new URLSearchParams(location.search).get('v')||'radio2912');u.searchParams.set('read','1');u.searchParams.set('proof',k);u.hash=location.hash;
 return '<a class="sourceAnchor" href="'+escapeHtml(u.href)+'" data-show="'+k+'">'+escapeHtml(label)+' ↗</a>';
}
function registerEvidence(){
 const records=new Map();
 function record(key,heading,desc,media,details,src,external='',label='Открыть файл',foot=''){
  records.set(key,{heading,desc,media,details,src,external,label,foot});
  return sourceAnchor(key,media?'Кадры и подтверждение':'Подтверждение из Telegram');
 }
 function small(index,date,txt,src){
  const [type,file,stamp,images,note]=shortFiles[index];
  const shots=images?.length?images.map(j=>frames.support?.[j]).filter(Boolean):images?frames.little:[];
  const extraClip=index===0?clip('trailer','Заставка · 5 с'):index===2?clip('tablet','Версия для планшета · фрагмент 14 с'):index===9?clip('teaser','Фрагмент исходного тизера · 8 с',shots[0]):'';
  const media=extraClip||(shots.length?'<div class="gallery mini-pics">'+shots.map(p=>'<figure>'+image(p)+'</figure>').join('')+'</div>':'');
  const details='<div class="file-note"><b>'+type+'</b><div><strong>'+file+'</strong><small>'+stamp+'</small></div></div>';
  const ext=index===9?teaserURL:'';
  const ref=record('s'+(index+1),date,txt,media,details,'Telegram · '+src,ext,'Исходный MOV',extraClip?'Видео для просмотра из материала проекта.':note||'Сведения из экспорта Telegram. Изображение результата в архив не вошло.');
  return '<div class="minor-row"><div><b>'+date+'</b><p>'+txt+'</p><small>Telegram · '+src+'</small><div>'+ref+(ext?' <a href="'+ext+'" target="_blank" rel="noopener noreferrer">Исходный MOV ↗</a>':'')+'</div></div><div>'+media+(media&&note&&!extraClip?'<small>'+note+'</small>':'')+details+'</div></div>';
 }
 function display(key){
  const info=records.get(key);if(!info)return;
  const dialog=document.createElement('dialog');dialog.className='refDialog';
  dialog.innerHTML='<header><b>STUDIO · Материалы работы</b><button type="button">Закрыть</button></header><h2>'+escapeHtml(info.heading)+'</h2><p>'+escapeHtml(info.desc)+'</p>'+info.media+'<small>'+escapeHtml(info.foot)+'</small>'+info.details+'<p class="q-src">'+escapeHtml(info.src)+'</p>'+(safe(info.external)?'<a href="'+safe(info.external)+'" target="_blank" rel="noopener noreferrer">'+escapeHtml(info.label)+' ↗</a>':'');
  dialog.querySelector('button').onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();if(expanded)loadEvidence(dialog);
 }
 function attach(){
  $('cards').addEventListener('click',e=>{
   const a=e.target.closest('a[data-show]');
   if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
   e.preventDefault();display(a.dataset.show);
  });
  const key=new URLSearchParams(location.search).get('proof');if(records.has(key))display(key);
 }
 return {record,small,attach,records};
}


const playbackList={
 '01':[['Программа · 16:35','kapitany_20min_v1.mp4'],['Версия HQ · 16:35','kapitany_20min_v1_hq.mp4']],
 '02':[['Монтаж · 10:06','kapitany_10min_v7.mp4']],
 '04':[['Цикл · 12 с · 4992 × 1152','']],
 '05':[['Ситиборд · детали','cityboard-864x648-detail.mp4'],['Ситиборд · погода','cityboard-864x648-weather.mp4'],['Ситиформат · 9:16','cityformat-1080x1920-detail.mp4']],
 '06':[['Финальная версия · 1:05',''],['Первая версия','Concierge_4k_104.mp4']],
 '08':[['Горизонтальный · 1920 × 1080','капитаны будущего_1920x1080_15s.mp4'],['Горизонтальный · 2880 × 1620','капитаны будущего_2880x1620_15s.mp4'],['Горизонтальный · 3840 × 2160','капитаны будущего_3840x2160_15s.mp4'],['Вертикальный · 1080 × 1920','капитаны будущего_1080x1920_15s.mp4'],['Вертикальный · 1620 × 2880','капитаны будущего_1620x2880_15s.mp4'],['Вертикальный · 2160 × 3840','капитаны будущего_2160x3840_15s.mp4'],['Слайдер · 2816 × 576','Капитаны Будущего slider 2816x576 15s.mp4'],['Лента · 2560 × 128','Капитаны будущего 2560x128_20s.mp4']]
};
function streamBox(k){
 const list=playbackList[k];
 if(!list)return '';
 return '<div class="stream">'+(list.length>1?'<label>Версия для просмотра<select id="pick'+k+'">'+list.map(([name],i)=>'<option value="'+i+'">'+name+'</option>').join('')+'</select></label>':'')+
 '<div class="vbox cut-player"><video id="cutFilm'+k+'" playsinline preload="none" controls poster="'+frames['dec-'+k][0]+'" aria-label="'+list[0][0]+'"></video><button type="button" id="cutStart'+k+'">▶ '+(list.length>1?'Смотреть':list[0][0])+'</button></div><p role="status" id="cutStatus'+k+'"></p></div>';
}
const mediaRoot='evidence-202612/';
function clip(file,title,poster='',loop=false){
 const url=mediaRoot+file+'.mp4';
 return '<div class="local-film"><video data-poster="'+file+'" src="'+url+'" playsinline controls muted '+(loop?'loop ':'')+'preload="none" '+(poster?'poster="'+poster+'" ':'')+'aria-label="'+title+'"></video><small>'+title+' · без звука</small><a target="_blank" rel="noopener" href="'+url+'">Открыть видео отдельно ↗</a></div>';
}
function studyGrid(pack,ids,caps){
 return '<div class="gallery studies8" data-load="'+pack+'">'+ids.map((n,i)=>'<figure><img data-still="'+n+'" alt="'+caps[i]+'"><figcaption>'+caps[i]+'</figcaption></figure>').join('')+'</div>';
}
function loadEvidence(root=document){
 const packs=new Map();
 async function fill(el){
  const name=el.dataset.load;
  if(!packs.has(name))packs.set(name,fetch(mediaRoot+name+'.json').then(r=>{if(!r.ok)throw Error();return r.json()}));
  try{
   const data=await packs.get(name);
   el.querySelectorAll('img[data-still]').forEach(img=>{const src=data[img.dataset.still];if(/^data:image\/jpeg;base64,/.test(src))img.src=src});
  }catch{
   packs.delete(name);const retry=document.createElement('button');retry.textContent='Загрузить изображения ещё раз';retry.onclick=()=>{retry.remove();fill(el)};el.append(retry);
  }
 }
 const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){observer.unobserve(e.target);fill(e.target)}}),{rootMargin:'650px'});
 root.querySelectorAll('[data-load]').forEach(el=>observer?observer.observe(el):fill(el));
 if(root!==document)return;
 fetch(mediaRoot+'posters.json').then(r=>r.json()).then(data=>document.querySelectorAll('video[data-poster]').forEach(x=>{const src=data[x.dataset.poster];if(/^data:image\/jpeg;base64,/.test(src))x.poster=src})).catch(()=>{});
 document.addEventListener('play',e=>{if(e.target.matches('video,audio'))document.querySelectorAll('video,audio').forEach(p=>{if(p!==e.target&&!p.paused)p.pause()})},true);
}
function sceneStory(){
 return '<section class="study" id="liveSnow"><small>НАШ НОВЫЙ ГОД · 10 ДЕКАБРЯ</small><h2>«Снег-снежок» на сцене</h2><p>Запись с камеры в аппаратной. На общем плане видно, как рисунок переходит с центрального экрана на кулисы, а на крупном — как свет и кристаллы обрамляют артистов.</p><div class="camera8">'+
 clip('studio','Запись с монитора · 00:59,6',mediaRoot+'monitor.jpg')+'<div><div class="gallery"><figure><img src="'+mediaRoot+'monitor.jpg" alt="Номер на студийном мониторе"></figure></div><small>Фото из аппаратной · общий план</small><h3>Два режима свечения</h3>'+clip('snow','Сверху базовый вариант, снизу усиление бликов на акцентах · 12 с',frames.snow?.[0],true)+'</div></div>'+
 '<h3>От орнамента к объёмной снежинке</h3><p>В первых эскизах сравнил плотность кружева и размер светлого центра. В Blender проверил рельеф, переплетение ледяных нитей и контраст деталей на широком экране.</p>'+
 studyGrid('winter',[56,61,65,68,50,51,52,53,54],['Синий орнамент','Морозное кружево','Поле для всей сцены','Свет в центре','Нити и кристаллы','Поиск глубины','Два варианта рельефа','Сравнение центров','Детали в движении'])+'</section>';
}
function jokeStory(){
 return '<section class="study" id="joke8"><small>ШУТКА · 6–9 ДЕКАБРЯ</small><h2>Два варианта центра и общие кулисы</h2><p>Для первого варианта подготовил окно с видом на город и столом, для второго — морозный узор. По краям оставил общий рисунок инея. Ниже четыре пятисекундные пробы из проекта. Сценические файлы HAP доступны в папке работы.</p>'+
 '<div class="clips8">'+clip('window','Центр · интерьер за стеклом',frames['dec-03'][0],true)+clip('frost','Центр · морозный узор','',true)+clip('letters','Название в ледяной рамке','',true)+clip('sides','Боковой экран · иней','',true)+'</div>'+
 '<h3>Поиск интерьера</h3><p>Сравнил силуэты мебели, цвет света и вид за стеклом. В поздних вариантах оставил два места за столом и сместил детали к краям, чтобы центр читался из зала.</p>'+
 studyGrid('interiors',[3,4,5,6,7,8,9,20,21],['Контрастный свет','Холодное окно','Тёплый интерьер','Синий вечер','Симметричная композиция','Стол у панорамного окна','Расширение по бокам','Подготовка панорамы','Второй вариант панорамы'])+
 '<h3>Терраса в Blender</h3><p>Проверил другую идею для номера — два стула на фоне расфокусированных огней. Менял положение стульев и рассчитывал, как ткань ложится на спинки. Здесь шесть этапов из десяти сохранённых версий сцены.</p>'+
 studyGrid('terrace',[10,11,13,15,17,19],['01 · Расстановка','02 · Первая драпировка','04 · Положение ткани','06 · Симуляция складок','08 · Высота спинок','10 · Последняя проба'])+
 '<h3>Иней, кулисы и название песни</h3><p>Подготовил узор для центрального экрана, продолжил его на боковых полотнах и проработал появление слова «Шутка». В рабочей версии название появляется на припеве.</p>'+
 studyGrid('frost',[22,23,24,27,25,26,28],['Рамка центра','Вариант рисунка','Светлый край','Полная ширина','Кулисы · вариант 1','Кулисы · вариант 2','Титр для центра'])+'<small>Эскизы, рендеры и пробы движения входят в одну работу.</small></section>';
}
function otherSketches(){
 return '<section class="study" id="ideas8"><small>НАШ НОВЫЙ ГОД · ЭСКИЗЫ И ПРОБЫ</small><h2>«Новогодняя» · хвоя и гирлянды</h2><p>Сравнил композиции с разной плотностью ветвей и золотых огней. Для проверки движения в Blender посмотрел крупно две фазы свечения и положение гирлянды относительно хвои.</p>'+
 studyGrid('holiday',[57,58,59,66,47,48,49],['Зимний лес','Звезда из ветвей','Россыпь огней','Центральное свечение','Две фазы движения','Деталь ветвей','Деталь гирлянды'])+
 '<h2>«Расскажи, Снегурочка» · бумажный орнамент</h2><p>Собрал палитру и композицию из бумажных вырезок, пряничных домиков и снежинок. Подготовил варианты для широкого экрана и примерил на сцене. Проработка остановилась на концепции, до рендера в Blender дело не дошло.</p>'+
 studyGrid('paper',[55,60,62,63,67],['Пряничные домики','Бумажная снежинка','Кружево по краям','Светлая середина','Панорама для сцены'])+'</section>';
}
function sideEntry(proofs){
 const title='07.12 · Стас Михайлов · проверка центра и кулис',txt='Собрал три пробных кадра с одним центральным планом и разными боковыми футажами для сравнения оттенков. После просмотра попросили сверить центр и боковые экраны на одинаковых секундах. Подтверждения повторной отправки и приёмки нет.';
 const src='Telegram · 00:38–01:22 · №357159–357165, №357182–357185, №357195–357199, №357204, №357222';
 const media=studyGrid('side',[0,1,2],['Проба 1 · 00:59','Проба 2 · 01:08','Проба 3 · 01:10']);
 const link=proofs.record('s11',title,txt,media,'<p>Время указано по сохранённым файлам. Отправки в чате — 01:02, 01:10 и 01:13.</p>',src);
 return '<div class="minor-row" id="mikhailov8"><div><b>'+title+'</b><p>'+txt+'</p><small>'+src+'</small><div>'+link+'</div></div>'+media+'</div>';
}

const verticalPublic='https://disk.yandex.ru/i/Tn6ju4BfljdaQA';
const cutFolder='https://disk.yandex.ru/d/QKifUr53B9Bdog';
const radioFolder='https://disk.yandex.ru/d/r45A3qau17TjbA';
const cutFiles={'14':'VB radio_mixdown2.wav','12':'kapitany_30min.mp4','13':'kapitany_15min.mp4'};
function cutPane(k){
 if(k==='14')return '<div class="radio-player" id="radioSpot" style="scroll-margin-top:24px"><button type="button" class="primary" id="cutStart14">▶ Слушать радиоролик · 25 с</button><audio id="cutFilm14" controls hidden preload="none" style="width:100%" aria-label="Капитаны будущего · Детское радио · 25 секунд"></audio><p role="status" id="cutStatus14"></p></div>';
 const time=k==='12'?'28:34':'13:15';
 return '<div class="vbox cut-player"><video id="cutFilm'+k+'" preload="none" playsinline controls poster="'+frames['dec-'+k][0]+'" aria-label="Капитаны будущего · '+time+'"></video><button type="button" id="cutStart'+k+'">▶ Смотреть · '+time+'</button></div><p role="status" id="cutStatus'+k+'"></p>';
}
function videoMarkup(){
 const poster=frames['dec-v'][1];
 return '<div class="vbox"><video id="expoFilm" playsinline controls preload="none" poster="'+poster+'" aria-label="Вертикальный проморолик ВДНХ Консьерж"></video><button id="vStart" type="button">▶ Смотреть ролик · 00:59,8</button></div><p role="status" id="vStatus"></p><a class="vDisk" href="'+verticalPublic+'" rel="noopener noreferrer" target="_blank">Смотреть на Яндекс Диске ↗</a>';
}
function enableFilm(k,remote,first){
 const film=$(k?'cutFilm'+k:'expoFilm'),play=$(k?'cutStart'+k:'vStart'),tell=$(k?'cutStatus'+k:'vStatus');
 const picker=remote&&playbackList[k].length>1?$('pick'+k):null;
 let generation=0,controller;
 if(picker)picker.onchange=()=>{
   generation++;controller?.abort();film.pause();film.removeAttribute('src');film.removeAttribute('poster');film.load();
   const label=playbackList[k][Number(picker.value)][0];film.setAttribute('aria-label',label);film.style.aspectRatio=/Вертикальный|9:16/.test(label)?'9/16':/Лента/.test(label)?'20/1':/Слайдер/.test(label)?'44/9':'16/9';
   play.hidden=false;play.disabled=false;play.textContent='▶ Смотреть';tell.textContent='';play.onclick();
 };
 const retry=()=>{play.disabled=false;play.hidden=false;play.textContent='Повторить';tell.textContent='Плеер не загрузился. Откройте файл по ссылке на Яндекс Диск в карточке.'};
 film.onerror=retry;
 film.onplaying=()=>{tell.textContent='';play.hidden=true};
 play.onclick=async()=>{
  const ver=++generation,idx=Number(picker?.value||0);
  const path=remote?playbackList[k][idx][1]:cutFiles[k];
  const base=remote?(k==='06'&&idx?first:remote):k?(k==='14'?radioFolder:cutFolder):verticalPublic;
  const key=encodeURIComponent(base)+(path?'&path='+encodeURIComponent('/'+path):'');
  play.disabled=true;play.textContent='Загрузка…';
  const guard=new AbortController(),timer=setTimeout(()=>guard.abort(),25000);controller=guard;
  try{
   const r=await fetch('https://cloud-api.yandex.net/v1/disk/public/resources/download?public_key='+key,{cache:'no-store',credentials:'omit',signal:guard.signal});
   if(!r.ok)throw Error();
   const {href}=await r.json();if(!/^https:\/\//.test(href))throw Error();
   if(ver!==generation)return;film.src=href;film.hidden=false;play.hidden=true;tell.textContent='';film.load();
   await film.play().catch(e=>{if(ver!==generation)return;if(e.name==='NotAllowedError'){tell.textContent='Нажмите ▶ в плеере.'}else if(e.name!=='AbortError')retry()});
  }catch{if(ver===generation)retry()}finally{clearTimeout(timer);if(ver===generation)play.disabled=false}
 };
}
function sheetGrid(key,alt,indices){
 return '<div class="gallery shot-grid">'+indices.map((idx,j)=>'<figure><img alt="'+escapeHtml(alt[j])+'" loading="lazy" src="'+frames[key][idx]+'"><figcaption>'+escapeHtml(alt[j])+'</figcaption></figure>').join('')+'</div>';
}
const songNames=['Снег-снежок','Новогодняя','Расскажи, Снегурочка'];
function stageShowcase(){
 const labels=songNames.map((x,i)=>'0'+(i+1)+' · '+x);
 const pair=(n,when)=>'<div class="stage-pair"><h3>'+when+'</h3>'+sheetGrid('views',labels,[n,n+1,n+2])+'</div>';
 const preview='<div class="theatre" id="stageSimulator"><small>МАКЕТ СЦЕНЫ · ПРИМЕРКА ГРАФИКИ</small><h3>Один центр и восемь боковых экранов</h3>'+
 '<div class="roles">'+songNames.map((name,i)=>'<button type="button" aria-pressed="'+(i===1)+'" id="songPick'+i+'">'+name+'</button>').join('')+'</div>'+
 '<div class="stage-space" id="stageSpace"><div id="deck"></div></div>'+
 '<div class="stage-ui"><div><button id="revisionA" aria-pressed="false">30 ноября</button> <button id="revisionB" aria-pressed="true">1 декабря</button></div>'+
 '<label>Ракурс <input aria-label="Поворот сцены" type="range" min="-32" max="32" value="-14" id="angle"></label><button id="resetStage">Вид из центра</button></div>'+
 '<small>Выберите песню и версию. Потяните сцену в сторону, чтобы изменить ракурс. Это интерактивная примерка эскизов по геометрии рабочего макета.</small></div>';
 return '<section class="study mockups"><small>НАШ НОВЫЙ ГОД · ПОДГОТОВКА ГРАФИКИ ДЛЯ СЦЕНЫ</small><h2>Разработка макета и шесть примерок</h2>'+
 '<p>Собрал модель экранов по размерам из технического задания. Для каждой из трёх песен подготовил по два варианта и проверил, как переходят узоры с центрального экрана на кулисы.</p>'+
 '<div class="specs"><span><b>9 экранов</b>Одна модель сцены</span><span><b>9984 × 2304</b>Общее полотно</span><span><b>4608 × 2304</b>Центральный экран</span><span><b>5376 × 2304</b>Две группы кулис</span></div>'+
 preview+'<h3>Снимки макетов из переданных презентаций</h3><p>Сверху первая версия каждого фона, снизу вторая. Нажмите на снимок, чтобы увеличить.</p>'+
 pair(0,'30 ноября · первая версия')+pair(3,'1 декабря · вторая версия')+
 '<p class="stage-credit">Разработка модели и примерки входят в подготовку трёх номеров. Шесть макетов не увеличивают количество роликов в расчёте.</p></section>';
}
function wireStage(){
 const scene=$('deck'),area=$('stageSpace'),range=$('angle');
 const panels=[[2,-12.25,4.8,0],[3.5,-10.85,2.4,-4],[3,-9.55,.6,-7],[2,-8.25,-.6,0],[18,0,-3.6,0],[2,8.25,-.6,0],[3,9.55,.6,7],[3.5,10.85,2.4,4],[2,12.25,4.8,0]];
 let song=1,version=3,drag=null;
 function paint(){
  const url=frames.options[song+version];let offset=0;
  scene.innerHTML=panels.map(([w,x,z,yaw])=>{
   const start=offset;offset+=w;
   return '<div class="wall" style="width:'+w*2.7+'%;left:'+(50+(x-w/2)*2.7)+'%;transform:translateZ('+z*2.7+'cqw) rotateY('+yaw+'deg)"><div class="cloth" style="width:'+3900/w+'%;left:'+(-start/w*100)+'%;background-image:url('+url+')"></div></div>';
  }).join('');
  songNames.forEach((v,i)=>$('songPick'+i).setAttribute('aria-pressed',String(i===song)));
  $('revisionA').setAttribute('aria-pressed',String(!version));$('revisionB').setAttribute('aria-pressed',String(!!version));
 }
 const rotate=()=>{scene.style.transform='perspective(90cqw) rotateX(-8deg) rotateY('+Number(range.value)+'deg)'};
 songNames.forEach((v,i)=>$('songPick'+i).onclick=()=>{song=i;paint()});
 $('revisionA').onclick=()=>{version=0;paint()};$('revisionB').onclick=()=>{version=3;paint()};
 range.value='-14';range.oninput=rotate;$('resetStage').onclick=()=>{range.value='0';rotate()};
 area.onpointerdown=e=>{drag={x:e.clientX,angle:Number(range.value)};area.setPointerCapture(e.pointerId)};
 area.onpointermove=e=>{if(drag){range.value=String(Math.max(-32,Math.min(32,Math.round(drag.angle+75*(e.clientX-drag.x)/area.clientWidth))));rotate()}};
 area.onpointerup=area.onpointercancel=area.onlostpointercapture=()=>{drag=null};
 paint();rotate();
}
function treeStudies(){
 return '<section class="study sketches"><small>НОВОГОДНЯЯ · 5 ДЕКАБРЯ · РАБОЧИЕ МАТЕРИАЛЫ</small><h2>Как собирал второй фон</h2><p>Для движения гирлянд попробовал три рисунка. Затем проверил три способа собрать силуэт ёлки из хвои и света. В Blender проработал спиральную композицию и проверил замыкание цикла.</p>'+
 sheetGrid('studies',['01 · Каскад','02 · Переплетение','03 · Веер','04 · Непрерывная спираль','05 · Ярусы','06 · Смещённые волны'],[0,1,2,3,4,5])+
 '<p class="stage-credit">Эскизы для выбора композиции. Два рабочих рендера Blender показаны в карточке выше. Все материалы относятся к одному фону.</p></section>';
}
function snowProof(){
 return '<section class="study snow"><small>СНЕГ-СНЕЖОК · ПОДГОТОВКА К ПОКАЗУ</small><h2>От 12-секундного цикла до полного номера</h2><p>Собрал в Blender и отрендерил 300 кадров. По циклу подготовил две синхронные дорожки для центра и кулис по 2 мин 42,44 с каждая, с запасом 15 секунд после музыки. Проверил раскладку и стык цикла. Отдельно попробовал усиление света на музыкальных акцентах.</p>'+
 sheetGrid('snow',['Развёртка экранов','Сравнение света','Контрольные кадры цикла'],[0,1,2])+'</section>';
}
const stagePages=[
 ['dna','ДНК стиля · референсы','Обе презентации · стр. 1'],
 ['sketch-a','Эскизы трёх фонов','30 ноября · стр. 2'],
 ['scene-a','Примерка на сцене','30 ноября · стр. 3'],
 ['sketch-b','Обновлённые эскизы','1 декабря · стр. 2'],
 ['scene-b','Примерка на сцене','1 декабря · стр. 3']
];
function pageTile(n){
 const [id,title,source]=stagePages[n];
 return '<button class="folio-page" type="button" data-sheet="'+n+'" aria-label="Увеличить · '+title+' · '+source+'"><img loading="lazy" decoding="async" width="1384" height="1958" src="stage-'+id+'.svg" alt="'+title+' для трёх песен"><span><b>'+title+'</b><small>'+source+' · Увеличить ↗</small></span></button>';
}
function openSheet(n){
 const box=document.createElement('dialog');
 box.className='folio-view';box.setAttribute('aria-label','Презентации сценических фонов');
 box.innerHTML='<div class="folio-tools"><button aria-label="Назад">←</button><button aria-label="Вперёд">→</button><span aria-live="polite"></span><button>Увеличить</button><button>Закрыть</button></div><div class="folio-scroll"><img></div>';
 const [prev,next,magnify,close]=box.querySelectorAll('button'),pic=box.querySelector('img'),pane=pic.parentElement;
 function scale(big){
  pane.classList.toggle('large',big);magnify.textContent=big?'Вписать':'Увеличить';pane.scrollTo(0,0);
 }
 function show(i){
  n=(i+stagePages.length)%stagePages.length;
  const [id,title,source]=stagePages[n];
  box.querySelector('span').textContent=(n+1)+' / 5 · '+title+' · '+source;
  pic.alt=title;pic.src='stage-'+id+'.svg';scale(false);
 }
 prev.onclick=()=>show(n-1);next.onclick=()=>show(n+1);close.onclick=()=>box.close();
 magnify.onclick=()=>scale(!pane.classList.contains('large'));
 pic.onclick=e=>{
  const r=pic.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  magnify.click();
  if(pane.classList.contains('large'))pane.scrollTo(pic.clientWidth*x-pane.clientWidth/2,pic.clientHeight*y-pane.clientHeight/2);
 };
 box.onkeydown=e=>{if(e.key==='ArrowRight')next.click();if(e.key==='ArrowLeft')prev.click()};
 box.onclose=()=>box.remove();document.body.append(box);box.showModal();show(n);
}
function jobEvidence(r){
 const cite=(when,indices)=>'<small>'+when+' · '+indices.map(i=>'№'+r[i]).join(' · ')+'</small>';
 const ask='<blockquote class="order-quote">«Короче есть задача по новому году. Надо сделать три фона до 7 декабря»'+cite('Менеджер · 23 ноября, 17:26',[26])+'</blockquote>';
 const lead='<section id="stage" class="study order-brief"><small>ПЕРВЫЙ КАНАЛ · НАШ НОВЫЙ ГОД</small><h2>Три фона по первоначальному заданию</h2>'+ask+
 '<p>Через минуту в переписке появился список из трёх песен. В 17:29 получил техническое задание. На следующий день менеджер ещё раз перечислила мои задачи, в том числе «2) фоны для первого канала».</p>'+cite('23–24 ноября · Telegram',[27,28,29])+
 '<div class="q-stages"><div><b>01 · Снег-снежок</b><br>Кружево, кристаллы и иней. Передал анимацию для сцены.</div><div class="focus-song"><b>02 · Новогодняя</b><br>Золотые огни и хвоя. Подготовил эскизы, макеты и два рабочих рендера в Blender.</div><div><b>03 · Расскажи, Снегурочка</b><br>Бумажные снежинки и пряничные домики. Показал концепцию и расположение графики на экранах.</div></div>'+
 '<p>«Шутка» появилась отдельным поручением 6 декабря. В исходную тройку она не входила. <small>№'+r[30]+'</small></p><button id="focusWork" class="primary">К работе над «Новогодней» ↓</button></section>';
 const pages='<section class="study folio" id="proofPages"><small>ДВЕ ПРЕЗЕНТАЦИИ · 30 НОЯБРЯ И 1 ДЕКАБРЯ</small><h2>От подбора референсов до макета сцены</h2><p>Для каждой песни подобрал шесть референсов, разработал два варианта композиции и показал оба на центральном экране и кулисах сцены 39 × 9 м.</p>'+
 '<div class="folio-lead">'+pageTile(0)+'<div><small>ПЕРВАЯ СТРАНИЦА ОБЕИХ ПРЕЗЕНТАЦИЙ</small><h3>ДНК стиля</h3><p>18 референсов в трёх колонках. Каждая колонка соответствует одной песне.</p><div class="folio-note"><b>Как найти «Новогоднюю»</b><p>На листе референсов это средняя колонка. На страницах с эскизами и сценой — второй ряд.</p></div><p>В первом варианте световые узоры расходятся от центра. Во втором рисунок сложен из еловых ветвей, шаров и гирлянд. В рабочей сцене Blender сохранил хвою и тёплый свет гирлянд.</p><small>Нажмите на страницу, чтобы рассмотреть детали. Стрелки переключают листы.</small></div></div>'+
 '<div class="folio-row"><h3>30 ноября · первая версия</h3>'+cite('23:48 · journey-dna-to-mockup.pdf',[31])+'</div><div class="folio-pair">'+pageTile(1)+pageTile(2)+'</div>'+
 '<div class="folio-row"><h3>1 декабря · вторая версия</h3>'+cite('00:19 · journey-dna-to-mockup2.pdf',[35])+'</div><div class="folio-pair">'+pageTile(3)+pageTile(4)+'</div></section>';
 const story='<div class="order-story"><b>Что было поручено и когда изменился объём</b>'+ask+
 '<p>В списке от 23 ноября «Новогодняя» шла второй из трёх песен. 26 ноября менеджер отдельно повторила задание.</p>'+
 '<blockquote>«Серж + Александра Савельева — „Новогодняя“ (песня Сержа)<br>что то новогоднее»'+cite('Менеджер · 26 ноября, 13:58',[2])+'</blockquote>'+
 '<p><b>30 ноября и 1 декабря.</b> Передал две презентации по всем трём номерам. <small>№'+r[31]+' · №'+r[35]+'</small></p><blockquote>«Сделай по тому что обвели»<br>«На две песни»<br>«Хотя бы»<br>«Потом решим что со Снегурочкой делать»<small>Менеджер · 1 декабря, 00:21 · №'+r[37]+'–'+r[38]+'</small></blockquote>'+
 '<blockquote>«у нас еще два фона»<small>Менеджер · 2 декабря, 17:36 · №355940</small></blockquote>'+
 '<p>В тот же день менеджер уточнила, что пока понравился только один фон. <small>№'+r[3]+'</small></p>'+
 '<p><b>5 декабря, 16:30.</b> Я сообщил, что уже делаю второй фон, и уточнил название — «Новогодняя». <small>№'+r[4]+' · №'+r[5]+'</small></p>'+
 '<blockquote>«На тебе один фон»'+cite('Менеджер · 5 декабря, 16:31',[6])+'</blockquote>'+
 '<p>К этому моменту концепцию уже передал. Сохранились сцена Blender и рабочие рендеры от 5 декабря. Финальную анимацию для показа не сдавал.</p><button id="backProofs">Открыть обе презентации ↑</button></div>';
 return {stage:lead+pages,story};
}

// Q2. The URL fragment is the shared read capability. It never goes to the server.
const bookIds=['01','02','03','04','05','06','08','09','10','11','12','13','14','bg','v'];
const bookValid=a=>Array.isArray(a)&&a.length===bookIds.length&&a.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=99999999);
const bookText=new TextEncoder();
const bookContext=bookText.encode('studio/2026-12/v1/'+bookIds.join(','));
async function priceKey(fragment){
 const material=await crypto.subtle.digest('SHA-256',bookText.encode('studio/prices/v1/'+fragment));
 return crypto.subtle.importKey('raw',material,'AES-GCM',false,['encrypt','decrypt']);
}
async function unpackPrices(packet,fragment){
 if(packet?.v!==1||typeof packet.iv!=='string'||packet.iv.length!==16||typeof packet.data!=='string'||packet.data.length>2048)throw Error('Формат');
 const unpack=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0));
 const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:unpack(packet.iv),additionalData:bookContext},await priceKey(fragment),unpack(packet.data));
 const values=JSON.parse(new TextDecoder().decode(bytes));
 if(!bookValid(values))throw Error('Суммы');
 return values;
}
async function readPrices(root,fragment){
 const r=await fetch(root+'price-book.json?t='+Math.floor(Date.now()/30000),{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)});
 if(!r.ok)throw Error('Нет соединения');
 return unpackPrices(await r.json(),fragment);
}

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
  await Promise.all(['views','options','snow','studies','support'].map(async key=>{
   try{
    const pack=await fetch('frames-'+key+'.json').then(r=>r.json());
    const set=pack[key];
    if(set?.length===(key==='snow'?3:key==='support'?5:6)&&set.every(p=>image(p)))frames[key]=set;
   }catch{}
  }));
 }
 const ids=bookIds;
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
 const proofs=expanded?registerEvidence():null;
 function extraDetails(){
 const idsFor=(...indexes)=>indexes.map(i=>'№'+refs[26+i]).join(' · ');
 const line=(date,txt,...indexes)=>'<div><b>'+date+'</b><br>'+txt+' <small>'+idsFor(...indexes)+'</small></div>';
 const {stage,story}=jobEvidence(refs);
 const concept='<article class="q-card pending"><div class="q-text"><div class="q-head"><small>Наш Новый год · Первый канал</small><b class="flag">Без оценки</b></div><h2>«Расскажи, Снегурочка» · концепция сцены</h2><p class="flag">Концепция передана · анимация отложена</p><p class="scope" style="border-left:4px solid;padding:10px 12px;font-weight:650">1 концепция · 2 варианта оформления · 2 макета сцены</p>'+
 '<p>Собрал композицию из бумажных снежинок, ёлок и пряничных домиков в пастельных тонах. Продумал движение узора по принципу калейдоскопа. Показал, как рисунок переходит с центра сцены на боковые экраны. Для выпуска оставалось собрать сцену по отработанной схеме в Blender и отрендерить анимацию.</p>'+
 '<div class="history"><b>Переписка по третьему номеру</b>'+
 line('30.11 · 23:48–23:54','Отправил презентацию на три песни. Менеджер уточнила, какие элементы будут кроме домиков, и сообщила, что переслала материалы.',5,6,7,8)+
 line('01.12 · 00:19','Отправил второй PDF. Для третьего номера менеджер уточнила ориентир на стилистику советской мультипликации.',9,10)+
 line('01.12 · 00:21','Менеджер попросила продолжить работу над двумя песнями. Решение по «Снегурочке» отложили.',11,12)+'</div></div>'+
 '<div class="q-media q-concept">'+gallery({id:'concept'},-1)+'<small>Сверху — версия от 1 декабря, снизу — от 30 ноября. Слева эскиз, справа раскладка на экранах. Страницы 2 и 3 обеих презентаций.</small></div></article>';
 const conceptEvidence=proofs.record('concept','«Расскажи, Снегурочка» · разработка сцены','Эскиз и макет для центрального экрана и кулис. Две версии переданы в составе презентаций.',gallery({id:'concept'},-1),'<p>'+proofFiles.concept+'</p>','Telegram · '+idsFor(5,9,10,12),new URL('stage-scene-b.svg',location.origin+location.pathname).href,'Вторая версия');
 const moreLine=(i,d,t,...idx)=>proofs.small(i,d,t,idsFor(...idx));
 const minor='<section class="study" id="smallwork"><small>ОКТЯБРЬ — ДЕКАБРЬ 2026</small><h2>Поручения между основными проектами</h2><p>11 примеров из переписки с менеджером. Здесь видны и подготовка материалов, и срочные изменения. Ранее учтённые работы и повторные отправки не увеличивают декабрьский итог.</p><div class="history">'+
 moreLine(0,'08.10 · «Капитаны будущего» · заставка трейлера','Доработал блик на логотипе и передал отдельную пятисекундную заставку в MOV.',35,36)+
 moreLine(1,'15.10 · ВДНХ · согласование объёмных титров','Подготовил кадры с текстом для проверки размещения и хронометража до анимации. Собрал их в один PDF.',37,38)+
 moreLine(2,'19.10 · ЭКСПО · версия ролика для планшета','Адаптировал ролик для экрана 2560 × 1600. В тот же день передал MP4 длительностью 95 секунд.',39,40)+
 moreLine(3,'04.11 · 14:29 → 14:55 · ВДНХ · ретушь для публикации','Исправил кисть руки и пальцы статуи на изображении «Ваш личный ВДНХ на закате». Заменил встроенный логотип и доработал его читаемость на светлом фоне. Передал финальный JPEG после просмотра.',41,42,43)+
 moreLine(4,'05.11 · 16:38 → 16:42 · ЭКСПО · два срочных экспорта','Подготовил из двух исходников PSB файлы «Консьерж Осень» и «Консьерж 540 × 586». Оба JPEG отправил через четыре минуты после запроса.',44,45,46)+
 moreLine(5,'10.11 · 16:08 → 16:40 · «Больше возможностей»','Разместил логотип «Консьерж» на терракотовом постере. После просмотра сделал белую версию логотипа и передал итоговый JPEG.',47,48)+
 moreLine(6,'11.11 · «Консьерж» · фирменный шрифт','Нашёл и передал архив шрифта для оформления фотографий. Вёрстка будущих публикаций в эту работу не входит.',49,50)+
 moreLine(7,'23–24.11 · ВДНХ «Консьерж» · графика для видеомонтажа','Подготовил для передачи четыре элемента из существующего ролика — заставку 4К, появление QR-кода, объёмный логотип и пролёт стартовых логотипов. Вывел материалы с прозрачностью. Повторные экспорты учтены в одном комплекте.',3,13,14,15,16)+
 moreLine(8,'24–25.11 · «Капитаны будущего» · кадры для РЖД','Отобрал кадры из новых сцен полнометражного фильма, которых не было в сериале. Отправил подборку по ссылке, менеджер ответила благодарностью.',17,18,19)+
 moreLine(9,'01.12 · «Капитаны будущего» · тизер для просмотра','По просьбе менеджера подготовил MP4 для отправки в Telegram и передал файл. Это конвертация готового тизера.',20,21,22)+sideEntry(proofs)+'</div></section>';
 return {stage,story,concept:concept.replace('<div class="history">',conceptEvidence+' <a href="stage-scene-b.svg" target="_blank" rel="noopener">Макеты сцены ↗</a><div class="history">'),minor};
 }

 const enhanced=expanded?extraDetails():null;
 if(expanded){
   const log=(n)=>'№'+refs[26+n];
   custom['12'].url=custom['13'].url=cutFolder;
   custom['05']={url:'https://disk.yandex.ru/d/JzfAyRvzoubQaA'};
   notes['05']+=' → 15.12 · уточнены размеры, обновлённая папка передана по ссылке · №358293';
   notes['12']='25.12 · Файл и монтажный лист проекта. Расширенная версия собрана из 27 фрагментов.';
   notes['13']='25.12 · Файл и монтажный лист проекта. Версия без сериальных эпизодов собрана из 20 фрагментов.';
   custom.bg.name='«Новогодняя» · второй фон из трёх по заданию';
   custom.bg.volume='1 фон · 2 макета сцены · 6 эскизов композиции · 2 рабочих рендера';
   custom.bg.desc='Для номера Сержа и Александры Савельевой подготовил варианты сцены с хвоей и золотыми гирляндами. Собрал в Blender спиральную ёлку, настроил движение огней и проверил стык цикла.';
   custom.v.desc='Заново скомпоновал планы под вертикальный экран, скорректировал кадрирование, разместил титры и логотип. Собрал вступление, переход к финальной карточке с QR-кодом и музыкальную дорожку. Видео приложено к этому отчёту для просмотра.';
   custom['04'].desc='Сделал две статичные пробы 9984 × 2304 со звездой и без неё. Доработал форму снежинки в центре и движение кристаллов. 4 декабря передал бесшовный цикл 4992 × 1152, а 6 декабря отправил ссылку на сценическую версию HAP.';
   custom['04'].volume='1 фон · 2 статичные пробы · 12-секундный цикл и сценическая версия';
   custom['04'].end='2026-12-06T00:16';
   notes['04']+=' → 06.12 · ссылка на HAP '+log(25)+'. Статичные пробы '+log(23)+' и '+log(24)+'. На Яндекс Диске доступен цикл MP4.';
   custom['08'].volume='1 афиша · на Диске 8 анимационных версий';
   custom['08'].desc='Подготовил 3 горизонтальные и 3 вертикальные адаптации, слайдер 2816 × 576 по маске и круговую ленту 2560 × 128. Для дополнительного экрана решение изменилось, когда работа уже шла. Отдельная сдача девятой версии не подтверждена.';
   notes['08']+=' · Изменение задания по экрану 23.12 '+log(26)+' → '+log(27)+' → '+log(28)+'.';
   custom['09']={name:'«В кино в 2027» и два макета для круглого экрана',volume:'1 титр на прозрачном фоне · 2 статичных варианта для круга',desc:'Вывел отдельный PNG для наложения на видео. Для кругового экрана подготовил два варианта надписи, проверил читаемость по высоте 128 пикселей. Анимация ленты учтена в комплекте экранной графики.'};
   notes['09']+=' · 23.12 PNG '+log(29)+' · 24.12 второй макет '+log(30)+'.';
   custom['14']={url:radioFolder,project:'Капитаны будущего · Детское радио',name:'Сведение проморолика для Детского радио',volume:'1 аудиоролик · 25 секунд · WAV',desc:'Собрал голос диктора и инструментальную фонограмму. Подогнал хронометраж под требования радио и убрал музыку на время дисклеймера. Все промежуточные миксы входят в одну работу.'};
   notes['14']='07.12 · задача '+log(31)+' → финальный WAV '+log(32);
   notes['11']+=' → 4К PNG '+log(33)+' → получение подтверждено '+log(34);
   custom['11']={desc:'Подготовил статичные версии афиши для горизонтального и вертикального экранов. Для начала фильма по срочному запросу убрал упоминания киноканикул и 2027 года и передал отдельную заставку 3840 × 2160.'};
   custom['06'].desc='Сделал цветокоррекцию материала ВДНХ, анимировал фирменные титры, доработал переходы с замочной скважиной и финальную заставку с QR-кодом. По просьбе продлил последний титр. Повторные отправки входят в одну позицию.';
   trail.bg.unshift(['23.11 · 17:26','Менеджер поручила сделать три фона к 7 декабря.',[26]]);
 }
 const rows=ids.map((k,i)=>({...pristine.find(w=>w.id==='dec-'+k),...custom[k],id:'dec-'+k,on:true,price:prices[i]}));
 state.works=rows;state.materials=[];state.coverage=[];preview=true;
 const label=(title,value)=>'<div class="q-line"><span>'+title+'</span><b>'+money(value)+'</b></div>';
 const priceLabel=(i,amount)=>'<strong>'+money(amount)+'</strong>'+(i>=13?'<small>К обсуждению</small>':before[i]!==amount?'<small>Ранее '+money(before[i])+'</small>':'');
 function card(k){
  const i=ids.indexOf(k),w=rows[i],draft=i>=13;
  const hist=expanded&&k==='bg'?enhanced.story:draft?'<div class="history"><b>Как возникла работа</b>'+trail[k].map(([time,msg,idx])=>'<div><b>'+time+'</b><br>'+msg+' <small>'+idx.map(n=>'№'+refs[n]).join(' · ')+'</small></div>').join('')+'</div>':'';
  const pricing='<div class="q-price" id="price-'+k+'">'+priceLabel(i,w.price)+'</div>';
  const links=safe(w.url)?'<a href="'+safe(w.url)+'" target="_blank" rel="noopener noreferrer">'+(k==='06'?'Финальная версия 4К':k==='08'?'Папка с графикой':k==='14'?'Слушать на Яндекс Диске':cutFiles[k]?'Папка с двумя монтажами':'Открыть на Яндекс Диске')+' ↗</a>':'';
  let evidence='';
  if(expanded){
   const source=notes[k]||(k==='v'?'Telegram · 02.12 · №'+refs[12]:'Telegram · №'+refs[26]+' · №'+refs[0]+' · №'+refs[6]);
   const summary='<p class="file-note">'+escapeHtml(proofFiles[k])+'</p>'+editStrip(k);
   const preview='<div class="q-'+k+'">'+gallery(w,i)+'</div>';
   const link=k==='v'?verticalPublic:k==='bg'?new URL('stage-scene-b.svg',location.origin+location.pathname).href:w.url;
   const sourceLabel=k==='10'||k==='14'?'Звуковая форма WAV':k==='09'?'Графика титра':k==='bg'?'Два рабочих рендера Blender':k==='11'?'Статичные материалы':'';
   evidence=proofs.record(k,w.name,w.desc,preview,summary,source,link,k==='bg'?'Макеты сцены':'Открыть на Яндекс Диске',sourceLabel);
   if(k==='bg')evidence+=' <a href="stage-dna.svg" target="_blank" rel="noopener">ДНК стиля ↗</a>';
  }
  const stills=expanded&&k==='11'?studyGrid('archive',[41,42],['Статика · 1920 × 1080','Статика · 3840 × 2160']):expanded&&k==='09'?studyGrid('archive',[40],['Отдельный PNG для наложения']):'';
  const cls=expanded&&k==='bg'?' bg-story" id="secondWork':expanded&&k==='v'?' v-story" id="verticalExpo':'';
  return '<article class="q-card '+(draft?'pending':'')+cls+'"><div class="q-text"><div class="q-head"><small>'+escapeHtml(w.project)+'</small>'+pricing+'</div><h2>'+escapeHtml(w.name)+'</h2>'+(draft?'<b class="flag">'+intro[k]+'</b>':'')+scopeLine(w)+'<p>'+escapeHtml(w.desc)+'</p>'+(draft?hist:'<div class="date">'+dates(w)+'</div>')+(notes[k]?'<p class="q-src">'+(timelineFrames[k]?'':'Telegram · ')+notes[k]+'</p>':'')+links+' '+evidence+(k==='06'?' <a href="'+safe(urls[1])+'" target="_blank" rel="noopener noreferrer">Первая версия ↗</a>':'')+'</div><div class="q-media q-'+k+'">'+(expanded&&k==='v'?videoMarkup():expanded&&cutFiles[k]?cutPane(k):expanded?streamBox(k):'')+(expanded&&k==='bg'?'<h3>Два рендера из Blender</h3>':'')+gallery(w,i)+stills+(expanded?editStrip(k):'')+(caption[k]?'<small>'+caption[k]+'</small>':'')+(expanded&&k==='bg'&&frames.views?'<h3>«Новогодняя» на сцене</h3>'+sheetGrid('views',['30 ноября','1 декабря'],[1,4]):'')+'</div></article>'
 }
 const group=(title,keys)=>'<h3>'+title+'</h3>'+keys.map(card).join('');
 const sum=a=>a.reduce((s,n)=>s+n,0);
 $('heading').textContent='Работы за декабрь';
 $('periodLabel').textContent='Декабрь 2026  /  Пересмотр стоимости';
 $('mode').textContent='На согласование';
 document.title='Декабрь 2026 · Работы и стоимость';
 $('controls').hidden=$('inbox').hidden=$('setup').hidden=true;
 $('cards').innerHTML=(expanded?'<div class="q-intro"><p>13 работ в основном расчёте. В карточках можно смотреть видео, переключать версии и увеличивать эскизы. Две несданные работы вынесены на согласование.</p><div><button id="qStudio">Видео со сцены ▶</button> <button id="qJoke">«Шутка» · разработка ↓</button> <button id="qSide">Стас Михайлов · кулисы ↓</button> <button id="qstage">Три новогодних фона и макеты ↓</button> <button id="qSecond">«Новогодняя» ↓</button> <button id="qFilm">Консьерж · ЭКСПО 9:16 ▶</button> <button id="qRadio">Детское радио ▶</button> <button id="qminor">11 поручений ↓</button> <button id="qjump">На согласование ↓</button> <button id="qsum">К расчёту ↓</button></div></div>':'<div class="q-intro"><p>13 переданных работ и 2 подготовленные работы без сдачи. Изменённые цены показаны рядом с прежними. Кадры можно увеличить.</p><div><button id="qjump">Несданные работы ↓</button> <button id="qsum">К расчёту ↓</button></div></div>')+
 group('Капитаны будущего · 4 монтажа',['01','02','12','13'])+
 group('Капитаны будущего · графика и звук',['08','09','11','10'])+
 (expanded?group('Наш Новый год · оформление двух номеров',['04'])+sceneStory()+(frames.snow?snowProof():'')+card('03')+jokeStory():group('Наш Новый год · оформление двух номеров',['04','03']))+
 group('Консьерж · наружная реклама и ЭКСПО',['05','06'])+
 group('Радиореклама',['14'])+(expanded?enhanced.minor+enhanced.stage+(frames.options&&frames.views?stageShowcase():'')+enhanced.concept+otherSketches():'')+
 '<section id="drafts"><small>ОТДЕЛЬНОЕ РЕШЕНИЕ</small><h2>Подготовлено, но не сдано</h2><p>В расчёте эти две работы выделены отдельно. В карточках приведена история каждой версии до составления отчёта.</p></section>'+card('bg')+(expanded&&frames.studies?treeStudies():'')+card('v');
 function renderTotal(){
  const main=sum(prices.slice(0,13)),extra=sum(prices.slice(13));
  bottomTotal.innerHTML='<div class="q-total"><h2>Расчёт на согласование</h2>'+label('Первоначальная оценка',sum(before))+label('Изменение стоимости тех же 13 позиций',main-sum(before))+label('Итого за 13 переданных работ',main)+'<hr>'+label('Дополнительный фон и вертикальный ролик',extra)+label('Итого, если согласованы обе работы',main+extra)+'<p>Оценка двух несданных работ указана отдельно. Их оплата пока не согласована.</p>'+(expanded?'<small id="priceNotice" role="status"></small><p>Концепция «Снегурочки» и 11 поручений из обзора за октябрь — декабрь не добавлены к сумме.</p>':'')+'</div>';
 }
 renderTotal();
 if(expanded){
  let pending=false;
  async function refreshPrices(){
   if(pending||document.hidden)return;
   pending=true;
   try{
    const next=await readPrices('',location.hash);
    if(next.some((amount,i)=>prices[i]!==amount)){
     next.forEach((amount,i)=>{
      prices[i]=rows[i].price=amount;
      $('price-'+ids[i]).innerHTML=priceLabel(i,amount);
     });
     renderTotal();
    }
    $('priceNotice').textContent='';
   }catch{
    $('priceNotice').textContent='Не удалось проверить обновления цен. Показаны последние доступные суммы.';
   }finally{pending=false}
  }
  refreshPrices();
  if(typeof setInterval==='function')setInterval(refreshPrices,30000);
  document.addEventListener('visibilitychange',refreshPrices);
 }
 $('qjump').onclick=()=>$('drafts').scrollIntoView();$('qsum').onclick=()=>bottomTotal.scrollIntoView({block:'end'});
 if(expanded){
  $('focusWork').onclick=$('qSecond').onclick=()=>$('secondWork').scrollIntoView();
  $('backProofs').onclick=()=>$('proofPages').scrollIntoView();
  $('qFilm').onclick=()=>$('expoFilm').scrollIntoView({block:'center'});
  $('qRadio').onclick=()=>$('radioSpot').scrollIntoView({block:'center'});
  $('proofPages').onclick=e=>{const b=e.target.closest('[data-sheet]');if(b)openSheet(Number(b.dataset.sheet))};
  if(frames.options&&frames.views)wireStage();
  enableFilm();enableFilm('12');enableFilm('13');enableFilm('14');proofs.attach();
  for(const k of Object.keys(playbackList))enableFilm(k,rows[ids.indexOf(k)].url,urls[1]);
  $('qStudio').onclick=()=>$('liveSnow').scrollIntoView();
  $('qJoke').onclick=()=>$('joke8').scrollIntoView();
  $('qSide').onclick=()=>$('mikhailov8').scrollIntoView();
  loadEvidence();
  $('qstage').onclick=()=>$('stage').scrollIntoView();
  $('qminor').onclick=()=>$('smallwork').scrollIntoView();
 }
 status('');
}
if(quoteMode)layout.textContent+=`
.stream{margin:0 0 16px}.stream select{display:block;width:100%;margin:7px 0 12px;color:#163f34;background:#f6faf8;border:1px solid #abc1b5;border-radius:9px;padding:10px;font-size:15px}.stream .vbox video{max-height:58vh;object-fit:contain;min-height:110px}.vbox button[hidden]{display:none!important}.clips8,.camera8{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin:20px 0}.camera8{grid-template-columns:0.9fr 1.1fr}.camera8 h3{margin:18px 0 10px}.camera8 .gallery{display:block}.camera8 .gallery figure{aspect-ratio:auto}.local-film video,.camera8 .gallery img{width:100%;height:auto;max-height:58vh;object-fit:contain;display:block;background:#0d1718;border-radius:12px}.local-film video{aspect-ratio:2/1}.local-film video[data-poster="sides"]{object-fit:contain}.local-film video[data-poster="studio"]{aspect-ratio:1}.local-film small,.local-film a{font-size:13px;margin:7px 10px 0 0;display:inline-block}.study .gallery.studies8,.gallery.studies8{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:12px 0 24px}.gallery.studies8 figure,.gallery.studies8 figure:first-child,.q-media .gallery.studies8 figure{grid-column:auto;aspect-ratio:auto;display:block;border-radius:10px;overflow:hidden;background:#112523}.gallery.studies8 figure:last-child:nth-child(odd){grid-column:1/-1}.gallery.studies8 figure img{height:auto;max-height:52vh;object-fit:contain;width:100%;display:block;cursor:zoom-in}.gallery.studies8 figcaption{font-size:13px;color:white;padding:8px 12px}.studies8[data-load=side] figure{grid-column:1/-1!important}.studies8[data-load=side] img{aspect-ratio:13/3}.study h3{margin:22px 0 10px}.studies8 img:not([src]){aspect-ratio:3/1;color:#abcfc9}#joke8,#liveSnow,#mikhailov8{scroll-margin:20px}.refDialog .local-film video{max-height:50vh}@media(max-width:740px){.camera8,.clips8,.gallery.studies8,.study .gallery.studies8{grid-template-columns:minmax(0,1fr)}.q-intro button{padding:10px 12px}.local-film video[data-poster=sides]{aspect-ratio:7/6}}
.minor-row{display:grid;grid-template-columns:1.15fr 1fr;gap:22px;align-items:center;margin:15px 0!important;padding:20px!important;background:#fff;border-radius:12px;border:1px solid #dfe6dc!important}
.minor-row p{margin:8px 0}.minor-row>div{min-width:0}.minor-row a,.sourceAnchor{font-size:14px;margin:6px 6px 5px 0}.sourceAnchor{background:#edf1ec;color:#1c4839;text-decoration:underline;text-underline-offset:3px}
.file-note{display:flex;align-items:center;gap:12px;background:#edf3f1;padding:14px;border-radius:10px;font-size:14px;margin:10px 0;overflow-wrap:anywhere}.file-note>b{font-size:12px;padding:8px;border-radius:6px;background:#21483e;color:#fff}.file-note small{display:block;color:#486659}.mini-pics{grid-template-columns:1fr 1fr}.mini-pics figure:first-child:not(:only-child){grid-column:auto}.mini-pics figure{aspect-ratio:1.6}.mini-pics figure:only-child{aspect-ratio:2}
.refDialog{width:min(980px,96vw);padding:clamp(16px,3vw,32px);max-height:92dvh;overflow:auto}.refDialog header{position:sticky;top:0;background:#fff;padding:6px;z-index:5}.refDialog h2{margin:22px 0 10px}.refDialog .gallery{margin:12px 0}.refDialog .gallery figure{max-height:55vh}.refDialog .gallery figure:only-child{aspect-ratio:2;width:100%}.refDialog .gallery figure img{object-fit:contain}.refDialog .gallery:has(figure:nth-child(6)) figure:first-child{grid-column:auto}.refDialog .q-v figure{aspect-ratio:9/16}.refDialog small{overflow-wrap:anywhere}
.edits{padding:10px 0}.edits>div{display:flex;gap:1px;margin:6px 0;height:24px}.edits i{background:#1b5649}.edits i:nth-child(3n){background:#d59c52}.edits i:nth-child(3n+1){background:#82ab9b}
@media(max-width:780px){.minor-row{grid-template-columns:1fr;gap:6px;padding:14px!important}.refDialog .gallery{grid-template-columns:repeat(2,minmax(0,1fr))}}

.order-quote,.order-story blockquote{margin:16px 0;padding:16px 20px;color:#214e3c;background:#e8f1eb;border-left:4px solid #347356;font-size:18px;font-weight:600;line-height:1.38;border-radius:0 12px 12px 0}.order-brief .order-quote{font-size:clamp(22px,3vw,34px);letter-spacing:-.03em}.order-quote small,.order-story blockquote small,.folio-page small{display:block;font-size:13px;font-weight:400;letter-spacing:0;margin-top:8px}.order-story{margin-top:22px;font-size:14px}.order-story>small{display:block}.order-story p{margin:12px 0}.focus-song{outline:2px solid #42785e}.bg-story{align-items:start}.bg-story .q-media{position:sticky;top:15px}.bg-story .q-media small{margin-bottom:20px}.bg-story .q-media h3{margin:0 0 10px}.order-brief,#proofPages,.bg-story,#verticalExpo{scroll-margin:20px}
.folio-lead,.folio-pair,.folio-row{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:22px;align-items:center}.folio-row{margin-top:35px;border-top:1px solid #c8d6ca;padding-top:20px}.folio-row h3,.folio-lead h3{margin:3px 0 15px}.folio-row small{justify-self:end;overflow-wrap:anywhere}.folio-page{display:block;text-align:left;background:white;width:100%;padding:7px;box-shadow:0 2px 8px #18332619;cursor:zoom-in;min-width:0}.folio-page img{display:block;width:100%;height:auto}.folio-page span{display:block;padding:10px}.folio-note{padding:18px;background:#e8f1eb;border-radius:12px;margin:18px 0}.folio-note p{margin:6px 0 0}.folio-view{width:96vw;height:95dvh;max-width:1550px;padding:12px;color:white;background:#10221f;overflow:hidden}.folio-view[open]{display:flex;flex-direction:column}.folio-tools{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:0 0 10px}.folio-tools span{flex:1;font-size:14px}.folio-tools button{color:#10221f;padding:8px 11px}.folio-scroll{flex:1;overflow:auto;min-height:0;overscroll-behavior:contain}.folio-scroll img{display:block;margin:auto;object-fit:contain;cursor:zoom-in;width:100%;height:100%}.folio-scroll.large img{height:auto;width:max(100%,1300px);max-width:none;cursor:zoom-out}
.specs{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:22px 0}.specs span{font-size:13px;color:#485e54}.specs b{display:block;color:#154734;font-size:clamp(17px,2vw,24px)}
.theatre{background:#0b141a;color:#fff;padding:22px;border-radius:17px}.theatre small,.theatre label{color:#bdcecb}.theatre h3{margin:6px 0 14px}.theatre button{color:#e1ebeb;background:#223239;padding:8px 12px;font-size:14px}.theatre button[aria-pressed=true]{color:#102f26;background:#f1ddac}.stage-ui,.roles{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.stage-ui{justify-content:space-between;margin:10px 0}.stage-ui label{display:flex;align-items:center;gap:9px}.stage-ui input{accent-color:#f1ddac;padding:0}
.stage-space{position:relative;container-type:inline-size;aspect-ratio:2.55;touch-action:pan-y;cursor:grab;overflow:hidden;user-select:none;background:radial-gradient(ellipse at 50% 70%,#273743,#080e14 74%);margin:14px 0;border-radius:10px}.stage-space:active{cursor:grabbing}
#deck{position:absolute;inset:0;transform-style:preserve-3d}.stage-space:before{content:'';position:absolute;bottom:0;left:0;right:0;height:18%;background:linear-gradient(180deg,transparent,#0b1318)}
.wall{position:absolute;height:24.3cqw;top:calc(50% - 12.15cqw);overflow:hidden;background:#0d1012;outline:1px solid #0a1116;box-shadow:0 10px 25px #0007}.cloth{position:absolute;top:0;bottom:0;background-size:cover;background-position:center}
.shot-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:16px 0}.shot-grid figure,.shot-grid figure:first-child{display:block;grid-column:auto;aspect-ratio:auto;background:#111b20;color:white}.shot-grid figure img{display:block;aspect-ratio:2.28;object-fit:contain;background:#080e13;height:auto}.shot-grid figcaption{padding:9px 5px;font-size:13px}.stage-pair h3{margin:20px 0 4px;font-size:17px}.stage-credit{font-size:14px;color:#4e6058;margin:14px 0 0}.vbox{max-width:335px;position:relative;margin:0 auto 10px;background:#0b1014;border-radius:13px;overflow:hidden}.vbox.cut-player{max-width:none;width:100%}.vbox.cut-player video{aspect-ratio:16/9}.vbox video{display:block;width:100%;aspect-ratio:9/16;background:#090e13}.vbox button{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);white-space:nowrap;font-weight:650;background:#fff;color:#123629;box-shadow:0 1px 18px #0006}.q-card .vDisk{display:block;text-align:center;margin:10px 0;font-weight:600}.q-v .gallery{margin-top:10px}
@media(max-width:780px){.bg-story .q-media{position:static}.folio-lead,.folio-row,.folio-pair{grid-template-columns:1fr;gap:12px}.folio-row small{justify-self:start}.folio-tools span{order:5;flex-basis:100%}.folio-tools button{font-size:13px}.folio-row h3{margin:0}.specs{grid-template-columns:1fr 1fr}.shot-grid{grid-template-columns:1fr}.theatre{padding:14px}.theatre button{font-size:12px;padding:8px}.stage-space{aspect-ratio:2.05}.stage-ui{gap:12px}.stage-ui input{width:130px}.q-intro>div{display:flex;flex-wrap:wrap;gap:5px}}
@media print{.theatre button,.stage-ui,.order-story button,#focusWork,.vbox button{display:none}.bg-story .q-media{position:static}.study,.folio-pair,.shot-grid{break-inside:avoid}.folio-page{box-shadow:none}}
.bg-story .shot-grid{grid-template-columns:1fr 1fr}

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
