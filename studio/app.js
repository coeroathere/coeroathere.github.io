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
 if(sharing){receive();return}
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
initApp().then(()=>{if(location.hash==='#itogo')bottomTotal.scrollIntoView({block:'end'})});