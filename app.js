'use strict';
const $=s=>document.querySelector(s), uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), num=(v,min=0,max=100)=>Math.max(min,Math.min(max,Number(v)||0)), pretty=n=>Number(n).toLocaleString('ru-RU'), date=()=>new Date().toLocaleString('ru-RU');
const STAT=['Планируется','В разработке','Тестирование','Готово'], color=['gray','blue','yellow','green'];
const navGroups=[['ПРОЕКТ',[['overview','◈','Обзор'],['map','▧','Карта и локации'],['weapons','⌖','Оружие и звуки'],['loot','▣','Сундуки и шансы'],['pass','◇','Боевой пропуск'],['economy','◉','Валюты и награды']]],['МОНИТОРИНГ',[['matches','◍','Активные матчи'],['reports','⚑','Репорты на читеров'],['watch','◎','Наблюдатель'],['admin','⚙','NOVA Control']]],['РАЗРАБОТКА',[['drafts','◫','Черновики'],['tasks','✓','Задачи'],['notes','▤','Исправления'],['prompts','⌘','Промпты Codex']]]];
const nav=navGroups.flatMap(g=>g[1]), titles=Object.fromEntries(nav.map(([k,i,t])=>[k,t])), systems=['map','weapons','loot','pass','economy','matches','reports','watch','admin'];
const rarities=[['Обычный','#acb9c9'],['Необычный','#70d997'],['Редкий','#77a9ff'],['Эпический','#b18af7'],['Легендарный','#f1b85c'],['Мифический','#f18c96']];
function notify(msg){$('#toast').textContent=msg;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3000)}
const badge=(s,c)=>'<span class="badge '+(esc(c||color[STAT.indexOf(s)]||'gray'))+'">'+esc(s)+'</span>', bar=p=>'<div class="progress-track"><div class="progress-fill" style="width:'+num(p)+'%"></div></div>', btn=(label,action,attrs='',cls='secondary')=>'<button class="'+cls+'" data-action="'+action+'" '+attrs+'>'+esc(label)+'</button>', goBtn=(s,k)=>btn(s,'go','data-page="'+k+'"','linkbutton'), actions=(key,id)=>'<div class="table-action">'+btn('✎ Изм.','edit','data-key="'+key+'" data-id="'+esc(id)+'"','tiny')+btn('Удалить','delete','data-key="'+key+'" data-id="'+esc(id)+'"','tiny')+'</div>';
function panel(title,body,extra='',subtitle=''){return '<section class="panel"><div class="panel-head"><div><h2>'+esc(title)+'</h2>'+(subtitle?'<p>'+esc(subtitle)+'</p>':'')+'</div>'+extra+'</div>'+body+'</section>'}
function head(k,sub,extra=''){return '<div class="page-head"><div><div class="kicker">NOVA / '+(k==='overview'?'PROJECT HUB':'DEV WORKSPACE')+'</div><h1>'+esc(titles[k])+'</h1><p class="sub">'+esc(sub)+'</p></div>'+extra+'</div>'}
function stat(label,value,note,icon){return '<div class="stat"><div class="stat-top">'+esc(label)+'<span class="stat-icon">'+icon+'</span></div><div class="stat-value">'+esc(value)+'</div><small>'+esc(note)+'</small></div>'}
function table(headers,rows){return '<div class="tablewrap"><table><thead><tr>'+headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(rows.length?'':'<div class="empty">Нет записей</div>')+'</div>'}
function system(k){let s=state.systems[k];return '<div class="notice row-between"><div>'+badge(s.status)+' &nbsp; <strong>'+num(s.progress)+'% готовности</strong>'+ (s.note?' · '+esc(s.note):'')+'</div>'+btn('Изменить статус','system','data-key="'+k+'"','tiny')+'</div>'}
function renderNav(){$('#nav').innerHTML=navGroups.map(([group,items])=>'<div class="nav-group"><div class="nav-label">'+group+'</div>'+items.map(([k,i,t])=>'<button class="nav-btn '+(page===k?'active':'')+'" data-action="go" data-page="'+k+'"><span class="nav-symbol">'+i+'</span>'+t+(k==='reports'&&pending()?'<span class="nav-count">'+pending()+'</span>':'')+'</button>').join('')+'</div>').join('')}
function taskRows(items){return '<div class="task-list">'+items.map(t=>'<div class="task-row"><input type="checkbox" aria-label="Готовность задачи" data-task="'+esc(t.id)+'" '+(t.done?'checked':'')+'><div class="task-text '+(t.done?'done':'')+'"><b>'+esc(t.name)+'</b><small>'+esc(titles[t.system]||t.system)+'</small></div><span class="priority '+(t.priority==='Высокий'?'high':t.priority==='Низкий'?'low':'')+'">'+esc(t.priority)+'</span>'+btn('✎','edit','data-key="tasks" data-id="'+esc(t.id)+'"','tiny')+'</div>').join('')+(items.length?'':'<div class="empty">Нет задач</div>')+'</div>'}
function tasksPage(){return head('tasks','План изменений и контроль исполнения.',btn('+ Задача','add','data-key="tasks"','primary'))+'<div class="stats">'+stat('Всего',state.tasks.length,'Задачи проекта','▤')+stat('Выполнено',state.tasks.filter(t=>t.done).length,'Отмеченные задачи','✓')+'</div>'+panel('Список задач',taskRows(state.tasks)+(!state.tasks.length?'': '<div class="sub">Удалять задачи можно после открытия редактора.</div>'))}
function notesPage(){return head('notes','Что изменено, почему и на каком этапе проверки.',btn('+ Исправление','add','data-key="notes"','primary'))+panel('Журнал исправлений',state.notes.length?state.notes.slice().reverse().map(n=>'<div class="log-entry"><div class="row-between"><small>'+esc(n.date)+' · '+esc(titles[n.system]||n.system)+'</small>'+actions('notes',n.id)+'</div><b>'+esc(n.name)+'</b><p style="white-space:pre-wrap">'+esc(n.body)+'</p>'+badge(n.status)+'</div>').join(''):'<div class="empty">Добавь первое исправление или заметку.</div>')}
function promptsPage(){let p=state.prompts.find(p=>p.id===activePrompt)||state.prompts[0];if(p)activePrompt=p.id;return head('prompts','Редактируй, сохраняй и копируй инструкции для Codex.',btn('+ Промпт','add','data-key="prompts"','primary'))+'<div class="split">'+panel('Редактор промпта',p?'<div class="field"><label>Название</label><input id="promptName" value="'+esc(p.name)+'"></div><div class="field"><label>Инструкции</label><textarea class="editor" id="promptBody">'+esc(p.body)+'</textarea></div><div class="button-row">'+btn('Сохранить','savePrompt','','primary')+btn('Копировать','copyPrompt')+btn('Удалить','delete','data-key="prompts" data-id="'+esc(p.id)+'"')+'</div>':'<div class="empty">Создай новый промпт.</div>')+panel('Библиотека и генератор','<div class="stack">'+state.prompts.map(p=>btn(p.name,'choosePrompt','data-id="'+esc(p.id)+'"','tab '+(activePrompt===p.id?'active':''))).join('')+'</div><div class="summary-card">Сформируй промпт из текущих статусов, задач, конфигурации и открытых исправлений.</div><div style="margin-top:14px">'+btn('Создать промпт обновления','generate','','primary')+'</div>')+'</div>'}
function go(k){if(!Object.hasOwn(titles,k))return;page=k;filter='';$('#sidebar').classList.remove('open');render();window.scrollTo(0,0)}
function sec(t){return Math.floor(t/60).toString().padStart(2,'0')+':'+(t%60).toString().padStart(2,'0')}
let onSubmit=null;function modal(title,body,cb){$('#modalTitle').textContent=title;$('#modalBody').innerHTML=body;onSubmit=cb;$('#modal').showModal()}
function itemEdit(k,id,defaults={}){if(!defs[k])return;let existing=state[k].find(x=>x.id===id),v={...defaults,...existing};modal(existing?'Редактировать':'Добавить запись',defs[k].map(f=>field(f,v[f[0]])).join('')+(existing&&k==='tasks'?btn('Удалить задачу','delete','data-key="tasks" data-id="'+esc(id)+'"','tiny'):'') ,fd=>{let obj={...v,id:existing?.id||uid()};for(let f of defs[k])obj[f[0]]=f[2]==='number'?Number(fd.get(f[0])):f[2]==='checks'?fd.getAll(f[0]):String(fd.get(f[0])||'');if(k==='loot'&&!existing)obj.weights=[30,25,20,15,8,2];if(k==='tasks'&&!existing)obj.done=false;if(k==='notes'&&!existing)obj.date=date();if(existing)state[k]=state[k].map(x=>x.id===id?obj:x);else state[k].push(obj);if(k==='prompts')activePrompt=obj.id;if(k==='loot')activeLoot=obj.id;save();render();notify('Запись сохранена')})}
function editSystem(k){let s=state.systems[k];modal('Статус: '+titles[k],field(['status','Статус','select',STAT],s.status)+field(['progress','Готовность, %','number',0,100],s.progress)+field(['note','Комментарий','textarea'],s.note),fd=>{let status=fd.get('status');state.systems[k]={status,progress:status==='Готово'?100:num(fd.get('progress')),note:fd.get('note')};save();render();notify('Статус обновлён')})}
function download(){let blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='nova-control-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);notify('Экспорт создан')}
const defs={map:[['name','Локация'],['type','Тип'],['x','X на схеме, %','number',0,100],['y','Y на схеме, %','number',0,100],['chests','Кол-во сундуков','number',0,10000],['status','Статус','select',STAT]],weapons:[['name','Название'],['type','Тип'],['rarity','Редкость','select',rarities.map(x=>x[0])],['damage','Игровой урон','number',0,1000],['sound','Собственный звук / SoundId'],['status','Статус','select',STAT]],loot:[['name','Название'],['spawn','Шанс появления, %','number',0,100]],pass:[['level','Уровень','number',1,1000],['track','Ветка','select',['Бесплатная','Премиум']],['reward','Награда'],['xp','Требуется XP','number',0,99999999],['status','Статус','select',STAT]],economy:[['name','Название'],['kind','Тип'],['start','Стартовый баланс','number',0,99999999],['win','Награда за победу','number',0,99999999],['note','Примечание','textarea']],tasks:[['name','Задача'],['system','Система','select',systems.map(k=>[k,titles[k]])],['priority','Приоритет','select',['Высокий','Средний','Низкий']]],notes:[['name','Исправление'],['system','Система','select',systems.map(k=>[k,titles[k]])],['body','Что изменилось и что проверить','textarea'],['status','Статус','select',STAT]],prompts:[['name','Название'],['body','Промпт','textarea']]};
function field(f,v){let[k,label,t='text',a,b]=f;let id='f_'+k;if(t==='select'){let list=a;return '<div class="field"><label for="'+id+'">'+label+'</label><select name="'+k+'" id="'+id+'">'+list.map(x=>{let [val,txt]=Array.isArray(x)?x:[x,x];return '<option value="'+esc(val)+'" '+(v===val?'selected':'')+'>'+esc(txt)+'</option>'}).join('')+'</select></div>'}if(t==='checks')return '<div class="field"><label>'+label+'</label>'+a.map(x=>'<label class="switchlabel"><input type="checkbox" name="'+k+'" value="'+esc(x)+'" '+((v||[]).includes(x)?'checked':'')+'>'+esc(x)+'</label>').join('')+'</div>';if(t==='textarea')return '<div class="field"><label for="'+id+'">'+label+'</label><textarea name="'+k+'" id="'+id+'">'+esc(v)+'</textarea></div>';return '<div class="field"><label for="'+id+'">'+label+'</label><input '+(t==='number'?'type="number" min="'+a+'" max="'+b+'"':'type="text"')+' name="'+k+'" id="'+id+'" value="'+esc(v??(t==='number'?a:''))+'" '+(k==='name'||k==='player'||k==='reward'?'required':'')+'></div>'}
function draftMap(){return head('map','Масштаб острова, точки интереса и количество сундуков.',btn('+ Локация','add','data-key="map"','primary'))+system('map')+'<div class="grid2">'+panel('Схема острова','<div class="map-wrap"><canvas id="island"></canvas><div class="map-overlay">ТЕСТОВАЯ СХЕМА</div></div><div class="map-meta"><span><i class="dot"></i> Локации</span><span><i class="dot yellow"></i> Сундуки</span></div>')+panel('Размер и параметры','<div class="field"><label>Сторона карты (studs)</label><input type="number" min="512" max="200000" data-setting="mapSize" value="'+num(state.settings.mapSize,512,200000)+'"></div><div class="field"><label>Максимум игроков</label><input type="number" min="2" max="100" data-setting="playerLimit" value="'+num(state.settings.playerLimit,2,100)+'"></div><p class="sub">Сохраняй текущую геометрию в Roblox Studio. Здесь указываются целевые параметры, а не изменяется реальная карта.</p>')+'</div>'+panel('Локации',table(['Название','Тип','Координаты %','Сундуки','Статус',''],state.map.map(l=>[esc(l.name),esc(l.type),esc(l.x)+' / '+esc(l.y),esc(l.chests),badge(l.status),actions('map',l.id)])))}
function draftWeapons(){return head('weapons','Реестр игрового оружия, баланс и собственные звуковые активы.',btn('+ Оружие','add','data-key="weapons"','primary'))+system('weapons')+panel('Каталог оружия',table(['Название','Тип','Редкость','Урон в игре','Звук / Asset ID','Статус',''],state.weapons.map(w=>[esc(w.name),esc(w.type),esc(w.rarity),esc(w.damage),esc(w.sound),badge(w.status),actions('weapons',w.id)])))+'<div class="section-title"><h2>Проверка звука</h2></div>'+panel('Локальное прослушивание','<div class="field"><label>Выбери собственный аудиофайл (не отправляется на сервер)</label><input type="file" id="soundFile" accept="audio/*"></div><audio id="audioPlayer" controls style="width:100%" preload="none"></audio><p class="sub">В карточке оружия можно указать Roblox SoundId после загрузки звука, на который у тебя есть права.</p>')}
function draftLoot(){let l=state.loot.find(l=>l.id===activeLoot)||state.loot[0];if(!l)return head('loot','Настройка выпадения.',btn('+ Сундук','add','data-key="loot"','primary'))+system('loot')+panel('Сундуки','<div class="empty">Создайте первый сундук</div>');activeLoot=l.id;let total=l.weights.reduce((a,b)=>a+Number(b),0);return head('loot','Таблицы редкости, шанс появления сундука и симулятор выпадения.',btn('+ Сундук','add','data-key="loot"','primary'))+system('loot')+'<div class="tabs">'+state.loot.map(x=>btn(x.name,'chooseLoot','data-id="'+esc(x.id)+'"','tab '+(x.id===activeLoot?'active':''))).join('')+'</div><div class="grid2">'+panel(l.name,'<div class="field"><label>Шанс появления сундука, %</label><input type="number" min="0" max="100" data-lootspawn value="'+num(l.spawn)+'"></div><div class="row-between"><h3>Распределение редкости</h3><span id="lootTotal">'+badge(total+'%',total===100?'green':'yellow')+'</span></div>'+rarities.map(([r,c],i)=>'<div class="range-line"><span class="rarity" style="--rarity:'+c+'"><i></i>'+r+'</span><input aria-label="'+r+'" data-weight="'+i+'" type="range" min="0" max="100" value="'+num(l.weights[i])+'"><input class="inline-input" aria-label="Процент '+r+'" data-weightnum="'+i+'" type="number" min="0" max="100" value="'+num(l.weights[i])+'"></div>').join('')+'<div class="button-row" style="margin-top:14px">'+btn('Нормализовать до 100%','normalize','','primary')+btn('Изменить сундук','edit','data-key="loot" data-id="'+esc(l.id)+'"')+btn('Удалить','delete','data-key="loot" data-id="'+esc(l.id)+'"')+'</div>')+panel('Распределение и тест','<div id="lootChart">'+lootChart(l)+'</div><p class="sub">В тесте значения используются как относительные веса. Нормализуй их перед передачей Codex.</p><div class="field" style="margin-top:15px"><label>Число открытий</label><input type="number" id="simCount" min="1" max="10000" value="1000"></div>'+btn('Проверить выпадение','simulate','','primary')+'<div id="simResult" class="summary-card">Симуляция ещё не запущена.</div>')+'</div>'}
function lootChart(l){let total=l.weights.reduce((a,b)=>a+Number(b),0);return '<div class="dist-bar">'+l.weights.map((v,i)=>'<span style="width:'+(total?100*v/total:0)+'%;background:'+rarities[i][1]+'"></span>').join('')+'</div><div class="dist-legend">'+l.weights.map((v,i)=>'<span><i class="dot" style="background:'+rarities[i][1]+'"></i>'+rarities[i][0]+' '+(total?(100*v/total).toFixed(1):'0')+'%</span>').join('')+'</div>'}
function draftPass(){return head('pass','Уровни сезона, бесплатная и премиум ветки, требования XP.',btn('+ Уровень','add','data-key="pass"','primary'))+system('pass')+panel('Награды сезона',table(['Уровень','Ветка','Награда','Нужно XP','Статус',''],state.pass.slice().sort((a,b)=>a.level-b.level).map(p=>[esc(p.level),badge(p.track,p.track==='Премиум'?'yellow':'blue'),esc(p.reward),pretty(p.xp),badge(p.status),actions('pass',p.id)])))}
function updateLoot(){let l=state.loot.find(l=>l.id===activeLoot);let total=l.weights.reduce((a,b)=>a+b,0);$('#lootTotal').innerHTML=badge(total+'%',total===100?'green':'yellow');$('#lootChart').innerHTML=lootChart(l);save()}

const API='https://nova-control-aurora.quaintspark1024.chatgpt.site', LOCAL='nova-design-v2'
let page='overview',activePrompt='',activeLoot='',filter='',toastTimer,view,session='',errorText='',busy=false,activeRoom='',target='',lastFocus=0,draft='map',selectedPlayer=0
const docs=['map','weapons','pass','loot','tasks','notes','prompts']
const state={version:2,settings:{mapSize:1130,playerLimit:16},systems:Object.fromEntries(systems.map(k=>[k,{progress:0,status:STAT[0],note:''}]))}
for(const k of docs)state[k]=[]
function restore(data){
 if(![1,2].includes(data?.version))throw Error()
 const sets={}
 for(const k of docs){
   if(!Array.isArray(data[k])||data[k].length>2000)throw Error()
   sets[k]=data[k].map(o=>{
    if(!o||typeof o!=='object'||typeof o.id!=='string')throw Error()
    let x={id:o.id,date:String(o.date||''),done:o.done===true}
    for(const [name,,kind] of defs[k])x[name]=kind==='number'?num(o[name],0,10000000):String(o[name]??'')
    if(k==='loot')x.weights=rarities.map((_,i)=>num(o.weights?.[i]))
    return x
   })
 }
 Object.assign(state,sets)
 for(const k of systems){const s=data.systems?.[k];if(s&&STAT.includes(s.status))state.systems[k]={status:s.status,progress:num(s.progress),note:String(s.note||'')}}
 if(data.settings)state.settings={mapSize:num(data.settings.mapSize,512,200000),playerLimit:num(data.settings.playerLimit,2,100)}
}
try{const data=localStorage.getItem(LOCAL);if(data)restore(JSON.parse(data))}catch{}
function save(){try{localStorage.setItem(LOCAL,JSON.stringify(state));$('#saveStatus').textContent='Сохранено '+date()}catch{notify('Экспортируй черновики для сохранения')}}
const pending=()=>view?.reports.filter(r=>r.status==='open').length||0
const rows=arr=>Array.isArray(arr)?arr:[]
const when=t=>new Date(t*1000).toLocaleString('ru-RU')
const empty=t=>`<div class="empty">${esc(t)}</div>`
const status={round:'В бою',lobby:'Лобби',countdown:'Отсчёт',queued:'Ожидает игрока',applied:'Сохранено',rejected:'Отклонено',open:'Новый',review:'На проверке',resolved:'Закрыт',dismissed:'Отклонён'}
const kinds={result:'Награда матча',chest:'Сундук',wallet:'Баланс',claim:'Награда пропуска',pass:'Пропуск',purchase:'Покупка',moderation:'NOS',round:'Матч',grant:'NOVA Control'}
const currency={cash:'V-Bucks',xp:'XP',premium:'Премиум'}
const localPages={tasks:tasksPage,notes:notesPage,prompts:promptsPage,drafts:draftsPage}
function draftsPage(){
 return head('drafts','Локальный редактор проекта. Изменения не влияют на опубликованную игру.')+
 '<div class="tabs">'+['map','weapons','loot','pass'].map(k=>btn(titles[k],'design','data-key="'+k+'"','tab '+(draft===k?'active':''))).join('')+'</div>'+
 ({map:draftMap,weapons:draftWeapons,loot:draftLoot,pass:draftPass})[draft]()
}
function reset(){
 session='';view=undefined;activeRoom='';target='';selectedPlayer=0;lastFocus=0;errorText=''
 $('#modal').close();$('#modalBody').replaceChildren();onSubmit=null;render()
}
async function request(path,data){
 const headers={},snapshot=session
 if(snapshot)headers.Authorization='Bearer '+snapshot
 if(data)headers['Content-Type']='application/json'
 const res=await fetch(API+'/v1/'+path,{method:data?'POST':'GET',headers,body:data?JSON.stringify(data):undefined,credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000)})
 if(!res.ok){
  if(res.status===401&&path!=='login'&&snapshot===session)reset()
  throw Error(({401:'Код или сеанс истёк. Запроси новый код в игре.',403:'Нет прав',409:'Состояние сервера изменилось. Обнови данные.',429:'Слишком много запросов. Подожди минуту.'})[res.status]||'API недоступен')
 }
 return res.json()
}
function gate(){
 return `<section class="gateway"><div class="entry"><div class="kicker">NOVA ROYALE　 /　 CONTROL</div><h1>Вход в панель</h1>
 <p>Зайди в игру под владельцем. В разделе <b>Control</b> нажми «Получить код» и подтверди его на закрытой странице NOVA. Затем нажми «Код для сайта» и введи сюда 14 символов в течение двух минут. Для предыдущей сборки подтверди на закрытой странице сам 14-значный код.</p>
 <form id="login"><label for="pair">Одноразовый код</label><input id="pair" name="pair" inputmode="text" autocomplete="one-time-code" spellcheck="false" maxlength="20" required placeholder="XXXXXXX XXXXXXX">
 <button class="primary" type="submit">Войти в NOVA Control</button><div id="authError" role="alert"></div></form>
 <a href="https://www.roblox.com/games/134971335277469/" target="_blank" rel="noopener noreferrer">Открыть игру в Roblox</a></div>
 <div class="globe"><div class="terrain"></div><div class="mapname"><b>Остров Аврора</b><small>NOVA ROYALE</small></div></div></section>`
}
const room=()=>view.rooms.find(r=>r.job===activeRoom)||view.rooms.find(r=>r.phase==='round')||view.rooms[0]
function picker(){
 return view.rooms.length?'<label class="picker">Сервер <select id="server">'+view.rooms.map(r=>`<option value="${esc(r.job)}" ${room()===r?'selected':''}>v${r.version} · ${esc(r.job.slice(0,8))} · ${esc(status[r.phase])}</option>`).join('')+'</select></label>':''
}
const none=()=>panel('Ожидание сервера',empty('Нет активных серверов. Запусти обновлённую игру в Roblox.'))
function stats(items){return '<div class="stats">'+items.map(([a,b,c])=>stat(a,b,c,'')).join('')+'</div>'}
function matchRows(){
 return panel('Серверы Roblox',table(['Сервер','Версия плейса','Состояние','Игроки','В живых','Обновлено',''],view.rooms.map(r=>[
  esc(r.job.slice(0,8)),esc(r.release)+' · v'+r.version,badge(status[r.phase],r.phase==='round'?'green':'blue'),r.players.length,r.alive,
  esc(when(r.seen)),btn(r.phase==='round'?'Наблюдать':'Состав','observe','data-id="'+esc(r.job)+'"','tiny')])))
}
function overview(){
 const games=view.rooms.filter(r=>r.phase==='round')
 return head('overview','Данные серверов NOVA ROYALE. Последняя проверка '+when(view.now),btn('Обновить','refresh'))+
 stats([['Серверы',view.rooms.length,'Сигнал за 35 секунд'],['Матчи',games.length,'Сейчас идут'],['Игроки',view.rooms.reduce((n,r)=>n+r.players.length,0),'Без ботов'],['Новые репорты',pending(),'Ожидают проверки']])+
 (view.rooms.length?matchRows():none())+
 panel('Версии плейса',table(['Версия Roblox','Сборка','Серверов сейчас','Отметка сборки'],view.builds.map(v=>['v'+v.version,esc(v.release),view.rooms.filter(r=>r.version===v.version).length,esc(when(v.last_seen))])))
}
function mapBlock(r){
 return `<div class="live-map"><canvas id="radar" width="900" height="900" aria-label="Карта матча"></canvas></div>`
}
function drawMap(){
 const c=$('#radar')||$('#island');if(!c)return
 const g=c.getContext('2d'),size=900
 c.width=size;c.height=size
 const dot=(x,y,n,col,txt)=>{g.beginPath();g.arc(x,y,n,0,Math.PI*2);g.fillStyle=col;g.fill();g.strokeStyle='#09152d';g.lineWidth=3;g.stroke();if(txt){g.fillStyle='#061530';g.font='bold 22px system-ui';g.textAlign='center';g.fillText(txt,x,y+8)}}
 if(c.id==='island'){
  c.style.background='center / 100% 100% url(island.png)';c.style.aspectRatio='1';c.style.height='auto'
  state.map.forEach((v,i)=>dot(v.x*9,v.y*9,22,'#bbf091',i+1));return
 }
 const r=room();if(!r)return
 const place=v=>size*(.5+v/r.config.span)
 if(page==='map')r.config.sites.forEach((s,i)=>dot(place(s[1]),place(s[2]),24,'#c6ffe0',i+1))
 else if(page==='loot')r.chests.forEach(s=>dot(place(s[1]),place(s[2]),7,s[3]?'#30394a':s[4]?'#c793ff':'#ffc443'))
 else if(r.phase==='round'){
  const z=r.storm
  g.beginPath();g.arc(place(z.x),place(z.z),size*z.radius/r.config.span,0,Math.PI*2);g.lineWidth=5;g.strokeStyle='#da96ff';g.stroke()
  for(const a of r.fighters)dot(place(a.x),place(a.z),a.key===target?20:10,a.key===target?'#ffcd56':a.bot?'#cbdbff':'#8af26b')
 }
}
function watchPage(){
 const r=room()
 if(!r)return none()
 const f=r.fighters.find(a=>a.key===target)||r.fighters[0]
 target=f?.key||''
 const info=f?`<div class="notice"><b>${esc(f.name)}</b> · ${esc(r.config.guns[f.gun-1]?.[0])}<br>Здоровье ${f.hp} · Щит ${f.shield} · Выбивания ${f.kills}<br>Ящики ${f.boxes} · ${f.drop?'В воздухе':'На земле'}</div>`:''
 return head('watch','Снимки матча на карте. Зелёный цвет обозначает игроков, голубой — ботов, жёлтый — выбранного бойца.',picker())+
 '<div class="grid-even">'+panel('Матч '+r.round+' · '+sec(r.elapsed),mapBlock(r),badge(status[r.phase]))+
 panel('Участники',info+table(['Имя','HP','Щит'],r.fighters.map(a=>[btn(a.name,'target','data-id="'+esc(a.key)+'"',target===a.key?'primary':'tiny'),a.hp,a.shield]))+
 table(['Зритель в игре','Следит за'],r.players.filter(p=>p.watch).map(p=>[esc(p.name),esc(r.fighters.find(a=>a.key===p.watch)?.name||'—')])) )+'</div>'
}
function reportsPage(){
 const drills=view.activity.filter(e=>e.kind==='moderation'&&e.training===true)
 const training=drills.length?panel('Тренировка NOS · боты',table(['Время','Бот','Сценарий'],drills.map(e=>[esc(when(e.at)),esc(e.name),esc(e.item)]))):''
 const controls=`<select aria-label="Статус" id="filter"><option value="">Все статусы</option>${['open','review','resolved','dismissed'].map(x=>`<option value="${x}" ${filter===x?'selected':''}>${status[x]}</option>`).join('')}</select>`
 return head('reports','Статус проверки виден в игровом журнале. Жалоба сама по себе не приводит к бану.',controls)+panel('Обращения',table(['Дата','От кого','Игрок','Причина','Статус',''],view.reports.filter(r=>!filter||filter===r.status).map(r=>[esc(when(r.at)),esc(r.from),esc(r.to)+' · '+r.target,esc(r.from==='NOS'&&r.item?r.item:['','Автоприцел','Вращение','Телепортация','Другое'][r.code]),badge(status[r.status],r.status==='open'?'yellow':'blue'),btn('Проверить','review','data-id="'+esc(r.id)+'"','tiny')])))+training
}
function log(types){
 return panel('События',table(['Время','Игрок','Событие','Детали','V-Bucks','XP'],view.activity.filter(e=>types.includes(e.kind)).map(e=>[esc(when(e.at)),esc(e.name||'—'),esc(kinds[e.kind]),esc(e.kind==='result'?'Место '+e.rank+' · '+e.kills+' выб.':(currency[e.item]||e.item||'—')+(e.box?' · '+e.box:'')),esc(e.cash??'—'),esc(e.xp??'—')])))
}
function ledger(){
 return panel('Выдачи через сайт',table(['№','Время','UserId','Награда','Количество','Статус'],view.grants.map(g=>[g.id,esc(when(g.created)),g.uid,esc(currency[g.kind]),g.amount,badge(status[g.state],g.state==='applied'?'green':'yellow')])))
}
function players(r){
 return panel('Игроки сервера',table(['Ник','UserId','V-Bucks','XP','Уровень','Пропуск',''],r.players.map(p=>[esc(p.name),p.uid,pretty(p.cash),pretty(p.xp),p.level,p.premium?'Премиум':'Базовый',btn('Выдать','reward','data-user="'+p.uid+'"','tiny')])))
}
function live(){
 if(page==='overview')return overview()
 if(page==='matches')return head(page,'Старые и новые версии видны одновременно, пока на сервере есть игроки.')+matchRows()+log(['round','result'])
 if(page==='watch')return watchPage()
 if(page==='reports')return reportsPage()
 if(page==='admin')return head(page,'Управление по подтверждённому Roblox UserId. Ключ игры хранится в Roblox Secrets.')+panel('Владелец',badge('UserId '+view.owner,'green')+'　'+goBtn('Выдать награду','economy'))+ledger()+log(['moderation','grant'])
 const r=room(),h=head(page,r?'Версия v'+r.version+' · '+r.release:'Ожидание подключения',picker())
 if(!r)return h+none()+(page==='economy'?ledger()+log(['wallet','result','grant','claim','purchase']):'')
 const cfg=r.config
 if(page==='map')return h+'<div class="grid-even">'+panel('Остров',mapBlock(r))+panel('Точки высадки',table(['№','Район','X','Z'],cfg.sites.map((s,i)=>[i+1,esc(s[0]),s[1],s[2]])))+'</div>'
 if(page==='weapons')return h+panel('Серверный баланс',table(['Оружие','Редкость','Урон','Магазин','Перезарядка, с','Дальность','Интервал, с'],cfg.guns.map((g,i)=>[esc(g[0]),esc(cfg.rarity?.[cfg.tier?.[i]-1]?.[0]||'—'),g[1],g[3],g[4],g[5],g[2]])))
 if(page==='loot'){
   const opened=r.chests.filter(s=>s[3]).length
   return h+'<div class="grid-even">'+panel('Осталось '+(r.chests.length-opened)+' из '+r.chests.length,mapBlock(r),'','Жёлтые метки показывают обычные сундуки, фиолетовые — редкие.')+panel('Оружие в сундуках',table(['Оружие','Обычный','Редкий'],cfg.loot.map((p,i)=>[esc(cfg.guns[i+1][0]),p+'%',cfg.rareLoot?cfg.rareLoot[i]+'%':'—']))+`<p>Материалы за открытие · +${cfg.materials}</p>`)+'</div>'+log(['chest'])
 }
 if(page==='pass'){
    const p=r.players.find(x=>x.uid===selectedPlayer)||r.players[0],owned=rows(p?.claims)
    const lane=(reward,i)=>esc(reward)+(owned.includes(i)?' '+badge('Получено','green'):'')
    return h+panel('Сезон '+cfg.season+' · '+cfg.cost+' V-Bucks',table(['Ур.','XP','Бесплатная ветка','Премиум'],cfg.pass.map((l,i)=>[i+1,(i+1)*cfg.step,lane(l[0],2*i+1),lane(l[1],2*i+2)])),
    '<select aria-label="Игрок" id="passUser">'+r.players.map(o=>`<option value="${o.uid}" ${o===p?'selected':''}>${esc(o.name)} · ур. ${o.level}</option>`).join('')+'</select>')+log(['claim','pass'])
 }
 const v=cfg.rewards
 return h+players(r)+panel('Награды за матч',table(['Событие','V-Bucks','XP'],[['Участие',v.baseCash,v.baseXP],['Выбивание',v.killCash,v.killXP],['Победа',v.winCash,v.winXP],['Открытие ящика до лимита '+v.boxCap,0,v.boxXP],['Секунда в матче',0,v.perSecond+' до '+v.timeCap]]))+ledger()+log(['result','wallet','claim','purchase','grant'])
}


let lastRead=0
function render(){
 renderNav()
 $('#crumb').textContent=titles[page]
 $('#signOut').hidden=!session
 $('#content').innerHTML=localPages[page]?localPages[page]():!session?gate():
 (errorText?`<div class="notice bad">${esc(errorText)} ${btn('Повторить','refresh')}</div>`:'')+
 (view?live():empty('Получение данных Roblox…'))
 drawMap()
 if(page==='watch'&&view&&room()?.phase==='round'&&Date.now()-lastFocus>9500){
   const r=room();lastFocus=Date.now();request('focus',{job:r.job,round:r.round}).catch(()=>{lastFocus=0})
 }
}
async function refresh(){
 if(!session||busy)return
 busy=true
 const snapshot=session
 try{
  const fresh=await request('state')
  if(snapshot!==session)return
  view=fresh;lastRead=Date.now();errorText=''
 }catch{
  errorText='Нет связи с сервером. Последние данные могут устареть.'
  if(Date.now()-lastRead>35000)view=undefined
 }finally{
  busy=false
  if(snapshot===session&&!localPages[page]&&!$('#modal').open&&document.activeElement?.tagName!=='SELECT')render()
 }
}
setInterval(()=>{if(!document.hidden&&session&&Date.now()-lastRead>(page==='watch'?1700:8500))refresh()},2000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
document.addEventListener('submit',async e=>{
 if(e.target.id!=='login')return
 e.preventDefault()
 const form=e.target,code=$('#pair').value.replace(/[\s-]/g,'').toUpperCase()
 if(!/^[A-F0-9]{14}$/.test(code)){ $('#authError').textContent='Код содержит 14 символов от 0 до 9 и от A до F.';return }
 form.querySelector('button').disabled=true
 try{
  const auth=await request('login',{code});session=auth.token;render();await refresh()
 }catch(err){
  if($('#authError'))$('#authError').textContent=err.message
  form.querySelector('button').disabled=false
 }
})
$('#signOut').onclick=async()=>{try{await request('logout',{})}catch{notify('Сеанс закрыт в этом браузере')}finally{reset()}}
$('#modalForm').onsubmit=async e=>{
 e.preventDefault()
 const form=e.target,fd=new FormData(form),b=form.querySelector('button[type=submit]')
 b.disabled=true
 try{await onSubmit?.(fd);$('#modal').close();render()}catch(error){notify(error.message)}finally{b.disabled=false}
}
$('#modalClose').onclick=$('#cancelModal').onclick=()=>$('#modal').close()
$('#exportBtn').onclick=download
$('#importBtn').onclick=()=>$('#importFile').click()
$('#importFile').onchange=async e=>{
 try{
  const f=e.target.files[0];if(!f||f.size>3000000)throw Error()
  const data=JSON.parse(await f.text())
  if(confirm('Заменить локальные черновики? Матчи, права и балансы останутся без изменений.')){restore(data);save();go('drafts')}
 }catch{notify('Проверь формат файла черновиков')}
 e.target.value=''
}
$('#menuToggle').onclick=()=>$('#sidebar').classList.toggle('open')
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]');if(!b)return
 const {action:a,key:k,id}=b.dataset
 if(a==='go'){go(b.dataset.page);if(!localPages[page])refresh()}
 else if(a==='refresh')refresh()
 else if(a==='observe'){activeRoom=id;target='';lastFocus=0;go(room().phase==='round'?'watch':'economy')}
 else if(a==='target'){target=id;render()}
 else if(a==='reward'){
  const r=room(),p=r.players.find(x=>x.uid===Number(b.dataset.user))
  if(!p||errorText)return notify('Обнови данные')
  const nonce=crypto.randomUUID()
  modal('Выдать награду',`<p>${esc(p.name)} · UserId ${p.uid}</p><div class="field"><label for="reward">Тип</label><select id="reward" name="kind"><option value="cash">V-Bucks</option><option value="xp">XP</option><option value="premium" ${p.premium?'disabled':''}>Премиум-пропуск</option></select></div><div class="field"><label for="amount">Количество</label><input id="amount" type="number" step="1" min="1" max="1000000" required name="amount"></div><p class="sub">Сервер подтвердит выдачу после сохранения профиля.</p>`,async fd=>{
    const kind=fd.get('kind'),amount=kind==='premium'?1:Number(fd.get('amount'))
    if(!confirm('Подтвердить выдачу '+amount+' × '+currency[kind]+' игроку '+p.name+'?'))return
    const receipt=await request('grant',{job:r.job,uid:p.uid,kind,amount,nonce})
    notify('Выдача № '+receipt.id+' · '+status[receipt.state]);await refresh()
  })
  $('#reward').onchange=()=>{$('#amount').disabled=$('#reward').value==='premium';$('#amount').value=$('#amount').disabled?'1':''}
 }else if(a==='review'){
  const r=view.reports.find(x=>x.id===id)
  modal('Проверка жалобы',`<p>${esc(r.from)} сообщил о нарушении игрока ${esc(r.to)}.</p><p>Сервер ${esc(r.job.slice(0,8))} · Матч ${esc(r.round||'—')}</p>`+
    field(['status','Статус','select',['open','review','resolved','dismissed'].map(x=>[x,status[x]])],r.status),async fd=>{
      await request('review',{id:r.id,status:fd.get('status')});await refresh()
    })
 }else if(a==='design'){draft=k;render()}
 else if(a==='system')editSystem(k)
 else if(a==='add'||a==='edit')itemEdit(k,id)
 else if(a==='generate'){
   const body='NOVA ROYALE\n'+systems.map(k=>titles[k]+' — '+state.systems[k].status+' '+state.systems[k].note).join('\n')+'\n'+JSON.stringify({tasks:state.tasks.filter(x=>!x.done),notes:state.notes,map:state.map,weapons:state.weapons,loot:state.loot,pass:state.pass},null,2)
   itemEdit('prompts',null,{name:'Обновление '+date(),body})
 }

else if(a==='delete'){if(confirm('Удалить эту запись из локальной панели?')){state[k]=state[k].filter(x=>x.id!==id);if($('#modal').open)$('#modal').close();save();render();notify('Запись удалена')}}
else if(a==='chooseLoot'){activeLoot=id;render()}else if(a==='choosePrompt'){activePrompt=id;render()}
else if(a==='normalize'){let l=state.loot.find(x=>x.id===activeLoot),sum=l.weights.reduce((a,b)=>a+b,0);if(!sum){notify('Укажи хотя бы один вес больше нуля');return}let w=l.weights.map(x=>Math.floor(x/sum*100)),rem=100-w.reduce((a,b)=>a+b,0);let ix=l.weights.map((x,i)=>[i,x/sum*100-w[i]]).sort((a,b)=>b[1]-a[1]);for(let i=0;i<rem;i++)w[ix[i][0]]++;l.weights=w;save();render();notify('Сумма — 100%')}
else if(a==='simulate'){let l=state.loot.find(x=>x.id===activeLoot),sum=l.weights.reduce((a,b)=>a+b,0);if(!sum){notify('Нет положительных весов');return}let n=num($('#simCount').value,1,10000),hits=Array(6).fill(0);for(let j=0;j<n;j++){let r=Math.random()*sum;for(let i=0;i<6;i++){r-=l.weights[i];if(r<0){hits[i]++;break}}}$('#simResult').innerHTML='<b>Результат '+pretty(n)+' открытий</b>'+hits.map((h,i)=>'<div class="metric-line">'+rarities[i][0]+'<span>'+pretty(h)+' ('+(h/n*100).toFixed(1)+'%)</span></div>').join('')}
else if(a==='savePrompt'){let p=state.prompts.find(p=>p.id===activePrompt);if(p){p.name=$('#promptName').value.trim()||'Без названия';p.body=$('#promptBody').value;save();render();notify('Промпт сохранён')}}
else if(a==='copyPrompt'){let t=$('#promptBody').value;navigator.clipboard?.writeText(t).then(()=>notify('Промпт скопирован')).catch(()=>{ $('#promptBody').select();notify('Выделено — нажми Ctrl+C')})}
});
document.addEventListener('input',e=>{let t=e.target;if(t.matches('[data-weight],[data-weightnum]')){let i=Number(t.dataset.weight??t.dataset.weightnum),v=num(t.value),l=state.loot.find(x=>x.id===activeLoot);l.weights[i]=v;let other=$('[data-'+(t.hasAttribute('data-weight')?'weightnum':'weight')+'="'+i+'"]');if(other)other.value=v;updateLoot()}});
document.addEventListener('change',e=>{let t=e.target;if(t.dataset.task){let x=state.tasks.find(x=>x.id===t.dataset.task);if(x)x.done=t.checked;save();render()}else if(t.dataset.setting){let k=t.dataset.setting;state.settings[k]=num(t.value,k==='mapSize'?512:k==='playerLimit'?2:0,k==='mapSize'?200000:100);t.value=state.settings[k];save()}else if(t.hasAttribute('data-lootspawn')){state.loot.find(x=>x.id===activeLoot).spawn=num(t.value);save()}else if(t.id==="filter"){filter=t.value;render()}else if(t.id==="passUser"){selectedPlayer=Number(t.value);t.blur();render()}else if(t.id==="server"){activeRoom=t.value;target="";lastFocus=0;t.blur();render()}else if(t.id==='soundFile'&&t.files[0]){let player=$('#audioPlayer');if(player.src.startsWith('blob:'))URL.revokeObjectURL(player.src);player.src=URL.createObjectURL(t.files[0])}});
render()
