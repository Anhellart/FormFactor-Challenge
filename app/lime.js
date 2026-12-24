const $=id=>document.getElementById(id)
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:1})
const localDay=d=>new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
const today=()=>localDay(new Date())
const cats=['Завтрак','Первый перекус','Обед','Второй перекус','Ужин','Третий перекус']
const methods=['Сырой','Варка','Жарка','Запекание','На пару','Тушение','Гриль','Готовый']
const macros=['Белки','Жиры','Углеводы']
const presets=[[15,30,55],[20,30,50],[25,30,45],[15,25,60]]
const options=(a,v)=>a.map((s,i)=>'<option value="'+i+'" '+(i==v?'selected':'')+'>'+s+'</option>').join('')
const catalog=[
 ['Рис белый','🍚',{1:20445,0:20444}],['Лосось атлантический','🐟',{3:15237,0:15236},'рыба семга сёмга'],
 ['Соевый соус','🥣',{7:16123}],['Масло оливковое','🫒',{7:4053}],['Яблоко','🍎',{0:9003}],
 ['Овсянка на воде','🥣',{1:8121}],['Малина','🍓',{0:9302}],['Клубника','🍓',{0:9316}],
 ['Банан','🍌',{0:9040}],['Куриная грудка','🍗',{3:5064,0:5062},'курица'],
 ['Гречка','🍲',{1:20010}],['Яйцо','🥚',{1:1129,0:1123}],['Авокадо','🥑',{0:9037}],
 ['Огурец','🥒',{0:11205}],['Помидор','🍅',{0:11529},'томат'],['Морковь','🥕',{0:11124,1:11125}],
 ['Картофель','🥔',{1:11367,0:11352}],['Брокколи','🥦',{1:11091,0:11090}],
 ['Молоко 3,25%','🥛',{7:1077}],['Йогурт натуральный','🥛',{7:1116}],
 ['Макароны','🍝',{1:20121,0:20120}],['Хлеб белый','🍞',{7:18069}],['Миндаль','🌰',{7:12061}],
 ['Грецкий орех','🌰',{7:12155}],['Сахар','🧊',{7:19335}],['Мёд','🍯',{7:19296}],
 ['Масло сливочное солёное','🧈',{7:1001}]
]
const mealTime=h=>h<6||h>=21?5:h<10?0:h<12?1:h<15?2:h<18?3:4
const sheet=$('sheet')
let db, date=today(),draft,tab=0, lastDay=date
let state=JSON.parse(localStorage.getItem('lime1')||'null')||{goal:0,ratios:presets[0],grams:null,days:{},fav:[],custom:[]}
function save(){
 try{localStorage.setItem('lime1',JSON.stringify(state))}
 catch{alert('Не удалось сохранить данные на устройстве. Проверьте свободное место.');return}
 sheet.close();render()
}
function entries(){return state.days[date]||[]}
function showDay(d){date=d;render()}
function shiftDay(n){let d=new Date(date+'T12:00');d.setDate(d.getDate()+n);showDay(localDay(d))}
function total(parts){
 return parts.reduce((a,x)=>a.map((n,i)=>n===null||x.v[i]===null?null:n+x.v[i]*x.g/100),[0,0,0,0])
}
function goals(){return state.grams||state.ratios.map((p,i)=>state.goal*p/100/[4,9,4][i])}
function photo(parts){return '<div class="pic '+(parts.length===1?'single':'')+'">'+parts.slice(0,4).map(x=>'<div>'+x.icon+'</div>').join('')+'</div>'}
function item(m,i,fav=false){
 return '<button class="meal" onclick="'+(fav?'loadFav':'editor')+'('+i+')">'+photo(m.parts)+'<span><small>'+
 (fav?'Избранное':m.time+' · '+cats[m.cat])+'</small>'+safe(m.name)+'</span>'+fmt(total(m.parts)[0])+' ккал</button>'
}
function render(){
 $('day').value=date;$('day').max=today();$('next').disabled=date>=today()
 $('dayText').textContent=date===today()?'Сегодня':new Date(date+'T12:00').toLocaleDateString('ru',{day:'numeric',month:'long',year:'numeric'})
 const list=entries(),v=total(list.flatMap(x=>x.parts)),g=state.goal,left=g-Math.round(v[0]*10)/10,percent=g?Math.round(v[0]/g*100):0
 $('balance').innerHTML=`<div class="row"><div class="ring" style="--p:${Math.min(100,percent)}%"><b>${g?percent+'%':'—'}</b></div>
 <div class="stats">${g&&left<0?'Сверх нормы':'Осталось'}<strong>${g?fmt(Math.abs(left))+' ккал':'—'}</strong>
 <div class="pair">Съедено <b>${fmt(v[0])}</b></div>
 ${g?'<div class="pair">Норма <b>'+fmt(g)+'</b></div>':'<button onclick="settings()">Установить норму</button>'}</div></div>
 ${g&&left<0?'<p>Один день не определяет твой результат. Продолжай в своём ритме.</p>':''}
 <div class="grid macro">${macros.map((name,i)=>{
 const n=v[i+1],goal=goals()[i]
 return nameWrap(name,n,goal)
 }).join('')}</div>${v.includes(null)?'<small>Данные БЖУ неполные</small>':''}`
 $('history').innerHTML=list.map((m,i)=>item(m,i)).join('')||'<div class="empty"><b>Записей пока нет</b><p>Нажми «Добавить блюдо», чтобы записать первый приём пищи.</p></div>'
}
function nameWrap(name,n,g){
 return '<div>'+name+'<div class="track"><div style="width:'+((g&&n)?Math.min(100,n/g*100):0)+'%"></div></div><small>'+(n===null?'—':fmt(n))+(g?' / '+fmt(g):'')+' г</small></div>'
}
function openSheet(title,html){
 stopListening()
 sheet.innerHTML='<header><h2>'+title+'</h2><button aria-label="Закрыть" onclick="sheet.close()">×</button></header>'+html
 if(!sheet.open)sheet.showModal()
 sheet.scrollTop=0
}
function settings(){
 const mode=state.grams?5:presets.findIndex(a=>String(a)===String(state.ratios))
 openSheet('Дневные нормы',`<form id="settings"><label>Калории в день<input id="goal" type="number" min="1" step="1" placeholder="Можно оставить пустым" value="${state.goal||''}"></label>
 <label>Соотношение БЖУ<select id="mode">${options(['Базовый · 15 / 30 / 55','Сбалансированный · 20 / 30 / 50','Больше белка · 25 / 30 / 45','Больше углеводов · 15 / 25 / 60','Свои проценты','Ввести граммы'],mode<0?4:mode)}</select></label>
 <div id="targets" class="grid"></div><p id="preview"></p>
 <p>Шаблоны для взрослых. Индивидуальные потребности могут отличаться. <a target="_blank" rel="noopener" href="https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/reference-values-macronutrients.html">Диапазоны Health Canada</a></p>
 <button class="primary">Сохранить</button></form>`)
 const values=()=>[...$('targets').querySelectorAll('input')].map(e=>Number(e.value))
 function preview(){
 const v=values(),manual=$('mode').value==5
 const ok=manual||Math.abs(v.reduce((a,b)=>a+b,0)-100)<.00001
 $('preview').textContent=!ok?'Сумма долей должна быть 100%':manual?'Цели заданы в граммах':$('goal').value?v.map((p,i)=>fmt(p*$('goal').value/100/[4,9,4][i])+' г').join(' / '):'Укажи калории для расчёта граммов'
 return ok
 }
 function change(){
 const i=+$('mode').value,v=presets[i]||(i===5?state.grams||goals():state.ratios)
 $('targets').innerHTML=macros.map((m,j)=>'<label>'+m+(i===5?', г':', %')+'<input type="number" min="0" step="0.1" required '+(i<4?'readonly':'')+' value="'+Number(v[j].toFixed(1))+'"></label>').join('')
 preview()
 }
 change();$('mode').onchange=change;$('settings').oninput=preview
 $('settings').onsubmit=e=>{e.preventDefault();if(!preview())return
 state.goal=+$('goal').value;state.grams=$('mode').value==5?values():null
 if(!state.grams)state.ratios=values();save()}
}
function editor(index=-1){
 const now=new Date()
 draft=index<0?{name:'',time:now.toTimeString().slice(0,5),cat:mealTime(now.getHours()),parts:[]}:structuredClone(entries()[index])
 draft.index=index;tab=0;editView()
}
function loadFav(i){
 Object.assign(draft,structuredClone(state.fav[i]),{favorite:false});tab=0;editView()
}
function editView(){
 openSheet(draft.index<0?'Добавить блюдо':'Изменить запись',`
 <div class="tabs"><button class="${!tab?'active':''}" onclick="tab=0;editView()">Новое блюдо</button><button class="${tab?'active':''}" onclick="tab=1;editView()">Избранное</button></div>
 ${tab?state.fav.map((m,i)=>item(m,i,true)).join('')||'<p>Сохрани блюдо при добавлении, чтобы повторить его позже.</p>':`
 <button class="voiceLink" aria-expanded="false" onclick="voicePanel()">${document.querySelector('.mic').innerHTML} Диктовать блюдо</button>
 <div id="voiceBox" hidden></div>
 <input id="q" type="search" aria-label="Поиск продуктов" placeholder="Найти продукт" oninput="search()" onfocus="search()">
 <div id="results"></div><button style="margin-top:8px;font-size:13px" onclick="custom()">＋ Свой продукт</button>
 <form id="entry"><div id="parts"></div>
 <div class="sum" id="sum"></div>
 <input aria-label="Название блюда" placeholder="Название блюда (необязательно)" value="${safe(draft.name)}" oninput="draft.name=this.value">
 <select aria-label="Приём пищи" onchange="draft.cat=+this.value">${options(cats,draft.cat)}</select>
 <label><input type="checkbox" ${draft.favorite?'checked':''} onchange="draft.favorite=this.checked"> Сохранить в избранное</label>
 <button class="primary" id="submit">${draft.index<0?'Добавить':'Сохранить'}</button>
 ${draft.index<0?'':'<button type="button" class="danger" onclick="removeEntry()">Удалить запись</button>'}</form>`}`)
 if(tab)return
 if(!draft.parts.length)search()
 parts()
 $('entry').onsubmit=e=>{
 e.preventDefault()
 if(!draft.parts.length)return
 const {index,favorite,...m}=draft
 m.name=m.name.trim()||m.parts.map(x=>x.name).join(' + ')
 if(favorite)state.fav.push({name:m.name,parts:m.parts})
 const list=state.days[date]??=[]
 if(index<0)list.push(m);else list[index]=m
 save()
 }
}
function removeEntry(){if(confirm('Удалить запись из дневника?')){entries().splice(draft.index,1);save()}}
function product(i,method){
 if(i>=catalog.length)return {...state.custom[i-catalog.length],g:100}
 const [name,icon,ids]=catalog[i]
 method=method??Object.keys(ids).at(-1)
 const [fdc,,v]=db[ids[method]]
 return {name,icon,i,method,fdc,v,g:100}
}
function search(){
 const term=$('q').value.trim().toLowerCase()
 $('results').innerHTML=[...catalog,...state.custom.map(x=>[x.name])].map(([n,,,alias],i)=>{
 if(!(n+' '+(alias||'')).toLowerCase().includes(term))return ''
 const x=product(i)
 return '<button class="meal" onclick="addPart('+i+')">'+x.icon+'<span>'+safe(n)+'<small>'+methods[x.method]+' · '+fmt(x.v[0])+' ккал / 100 г</small></span>＋</button>'
 }).join('')||'<p>В тестовой базе совпадений нет. Попробуй другое название или добавь свой продукт.</p>'
}
function addPart(i){
 draft.parts.push(product(i));$('results').innerHTML='';$('q').value='';parts()
 const input=$('parts').querySelector('.ingredient:last-of-type input')
 if(input){input.focus();input.select()}
}
function recalc(){
 const v=total(draft.parts)
 $('submit').disabled=!draft.parts.length
 $('sum').innerHTML='<b>'+fmt(v[0])+' ккал</b><small>Б / Ж / У · '+v.slice(1).map(n=>n===null?'—':fmt(n)).join(' / ')+' г</small>'+(v.includes(null)?'<small>Данные БЖУ неполные</small>':'')
}
function parts(){
 $('parts').innerHTML=draft.parts.map((x,j)=>{
 const available=x.fdc?Object.keys(catalog[x.i][2]):[x.method]
 return `<div class="ingredient"><div class="row"><div class="grow">${safe(x.name)}
 <select aria-label="Приготовление ${j+1}" onchange="draft.parts[${j}]={...product(${x.i},this.value),g:draft.parts[${j}].g};parts()" ${available.length===1?'disabled':''}>
 ${available.map(k=>'<option value="'+k+'" '+(k==x.method?'selected':'')+'>'+methods[k]+'</option>').join('')}</select></div>
 <input type="number" aria-label="Вес ${j+1}" required min="0.1" step="0.1" value="${x.g}" oninput="draft.parts[${j}].g=+this.value;recalc()"> г
 <button type="button" aria-label="Убрать" onclick="draft.parts.splice(${j},1);parts()">×</button></div>
 <small>${x.fdc?'USDA #'+x.fdc:'Свой продукт'} · ${fmt(x.v[0])} ккал / 100 г</small>
 ${x.method==3&&x.fdc?'<small>Без масла. Если нужно, добавь масло отдельным ингредиентом на порцию.</small>':''}</div>`
 }).join('')
 recalc()
}
function custom(){
 openSheet('Свой продукт',`<form id="custom"><label>Название<input required id="name" maxlength="70" pattern=".*\\S.*"></label>
 <label>Приготовление<select id="method">${options(methods,7)}</select></label>
 <label>Ккал на 100 г<input type="number" id="kcal" min="0" step="any" required></label>
 <div class="grid">${macros.map((n,i)=>'<label>'+n+', г<input type="number" min="0" max="100" step="any" id="m'+i+'"></label>').join('')}</div>
 <p>Если значения неизвестны, оставь поля пустыми.</p>
 <button class="primary">Добавить продукт</button></form><button onclick="editView()">Назад</button>`)
 $('custom').onsubmit=e=>{e.preventDefault()
 state.custom.push({name:$('name').value.trim(),method:+$('method').value,icon:'🍽️',v:[+$('kcal').value,...macros.map((_,i)=>$('m'+i).value===''?null:+$('m'+i).value)]})
 editView();addPart(catalog.length+state.custom.length-1)
 }
}
async function boot(){
 db=await (await fetch('context/usda.json')).json()
 render()
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(console.error)
 setInterval(()=>{if(today()!==lastDay&&!sheet.open){if(date===lastDay)date=today();lastDay=today();render()}},15000)
}
boot().catch(()=>{$('balance').textContent='Не удалось загрузить базу. Открой Lime через локальный сервер.'})


let recognition=null
const Voice=window.SpeechRecognition||window.webkitSpeechRecognition
function stopListening(){
 const current=recognition
 recognition=null
 if(current)current.abort()
}
sheet.addEventListener('close',stopListening)
function voicePanel(){
 const box=$('voiceBox')
 box.hidden=!box.hidden
 sheet.querySelector('.voiceLink').setAttribute('aria-expanded',String(!box.hidden))
 stopListening()
 if(box.hidden)return
 $('results').innerHTML=''
 box.innerHTML=`<p>Назови продукты и вес в граммах. Например, «Рис 150 граммов, лосось 100 граммов».</p>
 <textarea id="speechText" rows="2" aria-label="Текст диктовки" placeholder="Рис 150 г, лосось 100 г"></textarea>
 <p id="voiceStatus" role="status">${Voice?'Для распознавания браузер может отправить аудио своему сервису. Lime не сохраняет звук.':'Здесь нет встроенного распознавания. Используй микрофон клавиатуры или введи текст.'}</p>
 <div class="row">${Voice?'<button id="listen" onclick="listen()">Начать запись</button>':''}<button id="parse" class="primary" onclick="parseVoice()">Разобрать</button></div>`
 sheet.scrollTop=0
}
function listen(){
 if(recognition){recognition.stop();return}
 const status=$('voiceStatus'),field=$('speechText'),btn=$('listen'),prefix=field.value.trim()
 const end=msg=>{
  recognition=null;btn.textContent='Начать запись';field.readOnly=false;$('parse').disabled=false
  status.textContent=msg
 }
 try{
 const rec=recognition=new Voice()
 rec.lang='ru-RU';rec.interimResults=true
 field.readOnly=true;$('parse').disabled=true
 btn.textContent='Остановить';status.textContent='Жду доступа к микрофону…'
 rec.onstart=()=>{if(recognition===rec)status.textContent='Слушаю…'}
 rec.onresult=e=>{
 if(recognition!==rec)return
 field.value=[prefix,Array.from(e.results,r=>r[0].transcript).join(' ')].filter(Boolean).join(', ')
 }
 rec.onerror=e=>{
 if(recognition!==rec)return
 const errors={'not-allowed':'Браузер не разрешил доступ к микрофону.','no-speech':'Речь не распознана.','network':'Сервис распознавания недоступен.','audio-capture':'Микрофон недоступен.'}
 end((errors[e.error]||'Диктовка недоступна.')+' Можно ввести текст или использовать микрофон клавиатуры.')
 }
 rec.onend=()=>{if(recognition===rec)end('Проверь текст и нажми «Разобрать».')}
 rec.start()
 }catch{end('Диктовка недоступна. Введи продукты текстом.')}
}
function parseVoice(){
 const field=$('speechText')
 const clean=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]+/g,' ').trim()
 const shortcuts={'рис':0,'лосось':1,'рыба':1,'семга':1,'соус':2,'яблоко':4,'овсянка':5,'курица':9,'гречка':10,'яйцо':11,'картошка':16}
 const words=[/сыр(ой|ая|ые|ое|ую)/,/варен|отвар|варка/,/жарен|жарк/,/запеч|запек/,/на пару/,/тушен/,/грил/,/готов(ый|ая|ое)/]
 const remaining=[]
 const chunks=field.value.trim().replace(/(\d),(\d)/g,'$1.$2').replace(/(\d+(?:\.\d+)?)\s*(?:грамм(?:ов|а)?|гр|г)(?![а-я])\.?/gi,'$1;').split(/[;,\n]+/)
 let added=0
 for(let chunk of chunks){
 chunk=chunk.trim().replace(/^и\s+/i,'').replace(/[.!?]+$/,'').trim()
 if(!chunk)continue
 const m=chunk.match(/^([^0-9]+?)\s*(\d+(?:\.\d)?)$/)
 if(!m||+m[2]<=0){remaining.push(chunk);continue}
 const text=clean(m[1])
 const method=words.findIndex(re=>re.test(text))
 const bare=text.replace(/(?:^| )(?:на пару|(?:сыр|отвар|варен|жарен|запеч|запек|тушен|грил|готов)[а-я]*)(?= |$)/g,'').trim()
 let i=catalog.findIndex(([name])=>clean(name)===text||clean(name)===bare)
 if(i<0)i=shortcuts[bare]??-1
 if(i<0){
 const n=state.custom.findIndex(x=>clean(x.name)===text)
 if(n>=0)i=catalog.length+n
 }
 if(i<0||(method>=0&&(i<catalog.length?!catalog[i][2][method]:state.custom[i-catalog.length].method!==method))){remaining.push(chunk);continue}
 draft.parts.push({...product(i,method<0?undefined:method),g:+m[2]});added++
 }
 parts()
 field.value=remaining.join(', ')
 $('voiceStatus').textContent=(added?'Добавлено в черновик: '+added+'. ':'')+(remaining.length?'Проверь оставшиеся названия, способ и вес в граммах.':added?'Проверь состав, способ приготовления и вес ниже.':'Введи продукт и вес в граммах.')
 if(added&&!remaining.length)$('parts').scrollIntoView({block:'nearest'})
}
