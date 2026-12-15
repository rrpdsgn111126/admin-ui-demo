'use strict';
const $=s=>document.querySelector(s), main=$('#main'), modal=$('#modal'), D=window.demoData;
const S={view:'dash',days:30,query:'',filter:'Все',brand:'Все',limit:12,selected:null,marketing:'Воронка',message:'Пример текста',tariff:'1.0%'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function uiTableDateTime(date,time=''){const raw=String(date??'').trim(),m=raw.match(/^(\d{2}\.\d{2}\.\d{4})(?:,?\s+(\d{2}:\d{2})(?::\d{2})?)?$/);if(!m)return '<span class="ui-table-datetime">'+esc(raw||'—')+'</span>';const clock=String(time||m[2]||'').match(/^\d{2}:\d{2}/)?.[0];return '<span class="ui-table-datetime"><b>'+esc(m[1])+'</b>'+(clock?'<small>'+esc(clock)+'</small>':'')+'</span>';}
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n);
const badge=s=>'<span class="status '+(['Активен','Успешно','Закрыт'].includes(s)?'ok':['На проверке','В обработке','Открыт','В работе'].includes(s)?'warn':['Отклонено','Ограничен'].includes(s)?'err':'')+'">'+esc(s)+'</span>';
const seg=(items,active,attr)=>'<div class="seg">'+items.map(v=>'<button type="button" data-'+attr+'="'+esc(v)+'" class="'+(String(v)===String(active)?'on':'')+'">'+esc(typeof v==='number'?v+' дней':v)+'</button>').join('')+'</div>';
const heading=(title,extra='')=>'<div class="cbar"><h1>'+esc(title)+'</h1><span class="sp"></span>'+extra+'</div>';
const block=(title,body,extra='')=>'<section class="block"><div class="bh"><h2>'+esc(title)+'</h2><span class="sp"></span>'+extra+'</div>'+body+'</section>';
const table=(headers,rows)=>'<div class="table-scroll"><table class="demo-table"><thead><tr>'+headers.map(x=>'<th'+(['Дата','Время','Регистрация','Дата архивации','Дата и время'].includes(x)?' class="ui-date-column"':'')+'>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
const tr=(cells,detail='')=>'<tr'+(detail?' data-detail="'+esc(detail)+'" tabindex="0" role="button"':'')+'>'+cells.map(c=>'<td>'+c+'</td>').join('')+'</tr>';
const pair=(k,v)=>'<div class="detail-pair"><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>';
const person=c=>'<div class="person"><span class="demo-avatar">'+esc(c.name.split(' ').slice(0,2).map(x=>x[0]).join(''))+'</span><span class="stack"><b>'+esc(c.name)+'</b><small>'+esc(c.email)+'</small></span></div>';
function uiCloseIcon(){return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';}
function uiTrashIcon(){return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7"/></svg>';}
function uiInitials(name){return String(name||'').trim().split(/\s+/).filter(Boolean).slice(0,2).map(x=>Array.from(x)[0].toUpperCase()).join('')||'?';}
function uiAvatarPhoto(value){return typeof value==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(value)&&value.length<=350000;}
function uiAvatar(name,photo='',size='sm'){const initials=uiInitials(name),tone=Array.from(initials).reduce((n,c)=>n+c.codePointAt(0),0)%6;return '<span class="ava ui-staffavatar ui-avatar-'+(size==='lg'?'lg':'sm')+' ui-avatar-tone-'+tone+'" aria-hidden="true">'+(uiAvatarPhoto(photo)?'<img src="'+esc(photo)+'" alt="">':esc(initials))+'</span>';}
function uiToggleChip(label,pressed=false,attrs=''){return '<button type="button" class="toggle-chip" aria-pressed="'+Boolean(pressed)+'" '+attrs+'>'+esc(label)+'</button>';}
function uiCloseButton(label,attrs='',extra='',icon=uiCloseIcon){return '<button type="button" class="icon-close'+(extra?' '+extra:'')+'" aria-label="'+esc(label)+'" title="'+esc(label)+'" '+attrs+'>'+icon()+'</button>';}
function uiSearchIcon(){return '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>';}
const search=placeholder=>'<div class="field field-group demo-searchfield">'+uiSearchIcon()+'<input class="field-control search" id="search" type="search" placeholder="'+esc(placeholder)+'" aria-label="Поиск" value="'+esc(S.query)+'">'+uiCloseButton('Очистить поиск','id="search-clear" data-act="clear-search"'+(S.query?'':' hidden'))+'</div>';
const brandSelect=()=>'<select class="select" id="brand" aria-label="Бренд">'+['Все',...D.brands.map(b=>b.name)].map(x=>'<option'+(x===S.brand?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select>';
const match=(v)=>JSON.stringify(v).toLowerCase().includes(S.query.trim().toLowerCase());
const noRows='<div class="empty">Ничего не найдено</div>';
const tile=(label,value,sub)=>'<div class="tile"><div class="tl">'+esc(label)+'</div><div class="tv">'+esc(value)+'</div><div class="ts">'+esc(sub)+'</div></div>';
const detailRows=(values)=>values.map(([a,b])=>pair(a,b)).join('');
function dash(){let factor=S.days/30;return heading('Сводка','<span class="note">Тестовые данные</span>'+seg([7,30,90],S.days,'days'))+'<div class="tiles">'+tile('На балансах клиентов',money(D.clients.reduce((a,c)=>a+c.balance,0)),'Демонстрационный баланс')+tile('Активные',String(Math.round(16*factor)),'за выбранный период')+tile('Карты работают','18 из 24','Выпущено всего 24')+tile('Доход за месяц',money(1248*factor),'Демонстрационная выручка')+'</div>'+block('Что требует внимания','<div class="demo-row"><span class="demo-icon">!</span><div class="stack"><b>Клиенты на проверке</b><small>Демонстрационные заявки</small></div><button class="secondary" data-go="clients" data-preset="На проверке">Открыть · '+D.clients.filter(c=>c.status==='На проверке').length+'</button></div><div class="demo-row"><span class="demo-icon">◷</span><div class="stack"><b>Операции в обработке</b><small>Пример незавершённых операций</small></div><button class="secondary" data-go="atx" data-preset="В обработке">Открыть</button></div>')+block('Объёмы',table(['Показатель','Сутки','7 дней','30 дней','90 дней'],['Активные','Новые регистрации','Прошли проверку личности','Пополнения','Выводы','Покупки картой','Переводы','Выручка'].map((x,i)=>tr([esc(x),...Array.from({length:4},(_,k)=>i<3?String((i+2)*(k+1)*3):money((i+1)*(k+1)*135.5))]))));}
function clients(){const filters=['Все','На проверке','Не входил','Активен','Ограничен'];return heading('Клиенты','<button class="action" data-act="new-client">Добавить клиента</button>')+'<div class="toolbar">'+seg(filters,S.filter,'filter')+brandSelect()+'</div><div class="toolbar">'+search('Имя, почта или ID клиента')+'</div><div id="result">'+clientTable()+'</div>';}
function clientTable(){let rows=D.clients.filter(c=>match(c)&&(S.filter==='Все'||c.status===S.filter)&&(S.brand==='Все'||c.brand===S.brand));return block('Клиенты',rows.length?table(['Клиент','Бренд','Статус','Баланс','Регистрация',''],rows.slice(0,S.limit).map(c=>tr([person(c),esc(c.brand),badge(c.status),money(c.balance),uiTableDateTime(c.date),'›'],'client:'+c.id))):noRows,'<span class="note">Показано '+Math.min(rows.length,S.limit)+' из '+rows.length+'</span>')+(rows.length>S.limit?'<button class="secondary" data-act="more">Показать ещё</button>':'');}
function atx(){return heading('Транзакции')+'<div class="toolbar">'+seg(['Все','Покупка','Пополнение','Вывод','Перевод','Комиссия','В обработке'],S.filter,'filter')+'</div><div class="toolbar">'+search('Клиент или ID операции')+'</div><div id="result">'+txTable()+'</div>';}
function txTable(){let rows=D.transactions.filter(t=>match({...t,name:D.clients[t.client]?.name})&&(S.filter==='Все'||t.type===S.filter||t.status===S.filter));return block('Операции',rows.length?table(['Время','Операция','Клиент','Сумма','Статус',''],rows.slice(0,S.limit).map(t=>tr([uiTableDateTime(t.date,t.time),esc(t.type)+'<br><small>'+esc(t.id)+'</small>',esc(D.clients[t.client]?.name),money(t.amount),badge(t.status),'›'],'tx:'+t.id))):noRows,'<span class="note">Показано '+Math.min(rows.length,S.limit)+' из '+rows.length+'</span>')+(rows.length>S.limit?'<button class="secondary" data-act="more">Показать ещё</button>':'');}
function funnel(){return heading('Воронка',seg([7,30,90],S.days,'days'))+block('Путь клиента',['Регистрация','Вход','Проверка личности','Выпуск карты','Пополнение','Первая покупка'].map((x,i)=>'<div class="funnel-row"><span>'+x+'</span><div class="bar"><b class="bar-'+[100,80,55,35,20,10][i]+'"></b></div><b>'+Math.round([240,192,132,84,48,24][i]*S.days/30)+'</b></div>').join(''))+block('Сообщения','<div class="demo-row"><div class="stack"><b>Приветствие</b><small>Пример сообщения</small></div><button class="secondary" data-act="message">Редактировать</button></div><div class="demo-row"><div class="stack"><b>Напоминание</b><small>Пример сообщения</small></div><button class="secondary" data-act="message">Редактировать</button></div>');}
function marketing(){return heading('Маркетинг')+'<div class="subnav">'+seg(['Воронка','Партнёрка','Каналы'],S.marketing,'marketing')+'</div>'+(S.marketing==='Воронка'?funnel().replace(/^<div class="cbar">[\s\S]*?<\/div><\/div>/,''):block(S.marketing,'<div class="demo-row"><div class="stack"><b>Демонстрационная кампания</b><small>Тестовый канал</small></div>'+badge('Активен')+'<button class="secondary" data-act="message">Редактировать</button></div>'));}
function finance(){return heading('Финансы',seg([7,30,90],S.days,'days'))+'<div class="tiles">'+tile('Доход',money(1248*S.days/30),'За период')+tile('Расходы',money(320*S.days/30),'За период')+tile('Результат',money(928*S.days/30),'За период')+tile('Операции',String(Math.round(32*S.days/30)),'Демонстрационные')+'</div>'+block('Финансовый отчёт',table(['Категория','Доход','Расход'],['Карты','Пополнения','Переводы','Прочее'].map((x,i)=>tr([x,money((i+1)*125*S.days/30),money((i+1)*32*S.days/30)]))))+block('Настройки','<div class="demo-row"><div class="stack"><b>Демонстрационный тариф</b><small>Только для UI-тестов</small></div><button class="secondary" data-act="tariff">Изменить</button></div>');}
function team(){return teamRender();}
function support(){return heading('Поддержка')+'<div class="toolbar">'+search('Поиск обращения')+'</div><div id="result">'+ticketTable()+'</div>';}
function ticketTable(){const t=D.tickets.filter(match);return block('Обращения',t.length?table(['Обращение','Клиент','Статус'],t.map(x=>tr([esc(x.name)+'<br><small>'+esc(x.id)+'</small>',esc(D.clients[x.client].name),badge(x.status)],'ticket:'+x.id))):noRows);}
function brands(){return heading('Бренды · White Label')+block('Все бренды',table(['Бренд','Клиенты','Статус'],D.brands.map((b,i)=>tr([esc(b.name),String(b.clients),badge(b.status)],'brand:'+i))));}
function unavailable(){return heading(S.selected||'Раздел')+block('Сценарий не реализован','<div class="empty">Этот экран пока не перенесён в демонстрационную сборку.</div>');}
function clientDetail(){const c=D.clients.find(x=>x.id===S.selected);if(!c)return clients();return '<button class="secondary back" data-go="clients">‹ Клиенты</button><div class="avatar-title"><div class="demo-avatar">'+esc(c.name[0])+'</div><div class="stack"><h1 class="detail-title">'+esc(c.name)+' '+badge(c.status)+'</h1><small>'+esc(c.id)+' · с '+esc(c.date)+'</small></div><span class="sp"></span><div class="stack"><b class="detail-title">'+money(c.balance)+'</b><small>Доступно</small></div></div><br><div class="two">'+block('Данные клиента','<div class="modal-inner">'+detailRows([['Имя',c.name],['Почта',c.email],['Бренд',c.brand],['Регистрация',c.date],['Статус',c.status]])+'</div>','<button class="secondary" data-act="edit-client">Изменить</button>')+block('Карты','<div class="demo-row"><div class="stack"><b>Демонстрационная карта</b><small>•••• 0000</small></div>'+badge('Активен')+'</div>')+'</div>'+block('Транзакции',table(['Операция','Дата','Сумма','Статус'],D.transactions.filter(t=>D.clients[t.client]?.id===c.id).map(t=>tr([esc(t.type),uiTableDateTime(t.date,t.time),money(t.amount),badge(t.status)],'tx:'+t.id))));}
const views={dash,clients,atx,fun:funnel,wlpart:marketing,wlset:finance,team,sup:support,brands,client:clientDetail,unavailable,'design-system':dsRender};
function render(){dsRestoreTheme();main.innerHTML=(views[S.view]||unavailable)();uiEnhanceSelects(main);tpObserveStaffPermissionChips();document.documentElement.classList.toggle('ds-mode',S.view==='design-system');if(S.view==='design-system'){dsMountTheme();dsApplyTab();dsRefreshTokens();}document.querySelectorAll('[data-view]').forEach(b=>{const on=b.dataset.view===(S.view==='client'?'clients':S.view);b.classList.toggle('on',on);b.setAttribute('aria-current',on?'page':'false');});}
function go(v,preset='Все'){if(S.view==='team'&&v!=='team'){if(tNewStaffDirty()&&!window.confirm('Выйти без сохранения нового сотрудника?'))return false;teamLeave();}S.view=v;if(v==='design-system')history.replaceState(null,'','#design-system');else if(['#design-system','#marketing','#finance'].includes(location.hash)||/^#white-label-\d+$/.test(location.hash))history.replaceState(null,'',location.pathname+location.search);S.query='';S.filter=preset;S.brand='Все';S.limit=12;render();window.scrollTo(0,0);}
function results(){const el=$('#result');if(el)el.innerHTML=({clients:clientTable,atx:txTable,sup:ticketTable}[S.view]||(()=>''))();}
function uiFieldHelp(id,label,hint){return '<span class="ui-fieldhelp"><button type="button" class="ui-helpbutton" aria-label="'+esc('Подсказка: '+label)+'" aria-describedby="'+esc(id)+'"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 1 1 4.4 2.7c-1.1.6-1.5 1.2-1.5 2.3"/><path d="M12 17h.01"/></svg></button><span class="ui-fieldtip" id="'+esc(id)+'" role="tooltip">'+esc(hint)+'</span></span>';}
// Dialog headings provide a neutral initial focus target; interactive controls retain keyboard focus rings.
function uiOpenModal(){const title=document.getElementById(modal.getAttribute('aria-labelledby'));if(title){title.tabIndex=-1;title.setAttribute('autofocus','');}if(!modal.open)modal.showModal();title?.focus({preventScroll:true});}
function show(title,body,save,extraActions='',header='',footerClose=true){const bodyEl=$('#modal-body'),changed=!modal.open||$('#demo-modal-title')?.textContent!==title,staffScroll=changed||Boolean(bodyEl.querySelector('.tm-staffhistory'))!==body.includes('tm-staffhistory')?0:(bodyEl.querySelector('.tm-staffcard')?.scrollTop||0);uiHideModalScroll();bodyEl.innerHTML='<div class="modal-inner"><div class="modal-head">'+(header||'<h2 id="demo-modal-title">'+esc(title)+'</h2>')+uiCloseButton('Закрыть','data-act="close"')+'</div>'+body+'<div class="modal-actions">'+(footerClose?'<button class="secondary" data-act="close">'+(save?'Отмена':'Закрыть')+'</button>':'')+(save?'<button class="action" data-act="save">Сохранить</button>':'')+extraActions+'</div></div>';uiEnhanceSelects(bodyEl);modal._save=save;modal.setAttribute('aria-labelledby','demo-modal-title');if(changed)bodyEl.scrollTop=0;uiOpenModal();const staffBody=bodyEl.querySelector('.tm-staffcard');if(staffBody)staffBody.scrollTop=staffScroll;uiObserveStaffFade(staffBody);}
function field(label,id,value=''){return '<div class="field-row"><label for="'+id+'">'+esc(label)+'</label><input class="field" id="'+id+'" value="'+esc(value)+'"></div>';}
function notify(t){$('#toast').textContent=t;clearTimeout(notify.timer);notify.timer=setTimeout(()=>$('#toast').textContent='',2500);}
function openWhiteLabel(index){
 const b=D.brands[index];if(!b)return;
 if(S.view==='team'&&tCardDirty()&&!window.confirm('Закрыть карточку без сохранения изменений?'))return;
 if(modal.open)modal.close();if(go('brands')===false)return;history.replaceState(null,'','#white-label-'+index);showBrand(b);
}
function showBrand(b,extraActions=''){show(b.name,detailRows([['Название',b.name],['Клиенты',b.clients],['Статус',b.status]]),null,extraActions);}
function detail(key){const [kind,id]=key.split(':');if(kind==='client'){S.selected=id;go('client');return;}if(kind==='tx'){const t=D.transactions.find(x=>x.id===id);show('Операция','<b class="detail-title">'+money(t.amount)+'</b>'+detailRows([['ID',t.id],['Тип',t.type],['Клиент',D.clients[t.client].name],['Дата',t.date],['Статус',t.status]]));}if(kind==='team'){const t=D.team[Number(id)];show('Сотрудник',detailRows([['Имя',t.name],['Роли',tRoleNames(t)],['Почта',t.email],['Статус',t.status]]));}if(kind==='brand'){const b=D.brands[Number(id)];if(b)showBrand(b);}if(kind==='ticket'){const t=D.tickets.find(x=>x.id===id);show(t.name,'<p>'+esc(t.text)+'</p>'+detailRows([['Клиент',D.clients[t.client].name],['Статус',t.status]])+'<div class="field-row"><label for="reply">Тестовый ответ</label><textarea class="field" id="reply"></textarea></div>',()=>{t.status='Закрыт';return true;});}}
function act(a){if(a==='clear-search'){const input=$('#search');if(input){input.value='';updateSearch(input);input.focus();}return;}if(a==='close'){if(!tpMayCloseRole())return;modal.close();return;}if(a==='save'){if(modal._save&&modal._save()===false)return;modal.close();render();notify('Изменения сохранены в демо');return;}if(a==='more'){S.limit+=12;results();return;}if(a==='new-client'||a==='edit-client'){const c=a==='edit-client'?D.clients.find(x=>x.id===S.selected):null;show(c?'Редактировать клиента':'Добавить клиента',field('Имя','f-name',c?.name||'')+field('Тестовая почта','f-email',c?.email||'new@example.invalid')+'<div class="field-row"><label for="f-status">Статус</label><select class="field" id="f-status">'+['Активен','На проверке','Не входил','Ограничен'].map(x=>'<option'+(c?.status===x?' selected':'')+'>'+x+'</option>').join('')+'</select></div>',()=>{let name=$('#f-name').value.trim(),email=$('#f-email').value.trim();if(!name||!email.endsWith('@example.invalid')){notify('Укажи имя и адрес @example.invalid');return false;}let values={name,email,status:$('#f-status').value};if(c)Object.assign(c,values);else D.clients.push({...values,id:'DEMO-C'+String(D.clients.length+1).padStart(3,'0'),brand:'Demo One',balance:0,date:'09.12.2026'});return true;});return;}if(a==='new-team'){show('Добавить сотрудника',field('Имя','f-name')+field('Роль','f-role','Поддержка'),()=>{const n=$('#f-name').value.trim();if(!n)return false;D.team.push({name:n,email:'staff'+D.team.length+'@example.invalid',role:$('#f-role').value,status:'Активен'});return true;});return;}if(a==='message'||a==='tariff'){show(a==='message'?'Редактировать сообщение':'Демонстрационный тариф',field('Значение','f-value',a==='message'?S.message:S.tariff),()=>{S[a]=$('#f-value').value;return true;});}}
document.addEventListener('click',e=>{const link=e.target.closest('a[data-brand-link]');if(link&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&e.button===0){e.preventDefault();openWhiteLabel(Number(link.dataset.brandLink));return;}const b=e.target.closest('button');if(b){if(b.dataset.view){go(b.dataset.view);return;}if(b.dataset.unavailable){S.selected=b.dataset.unavailable;go('unavailable');return;}if(b.dataset.go){go(b.dataset.go,b.dataset.preset);return;}if(b.dataset.days){S.days=Number(b.dataset.days);render();return;}if(b.dataset.filter){S.filter=b.dataset.filter;S.limit=12;render();return;}if(b.dataset.marketing){S.marketing=b.dataset.marketing;render();return;}if(b.dataset.act){act(b.dataset.act);return;}}const r=e.target.closest('[data-detail]');if(r)detail(r.dataset.detail);});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('[data-detail]'))detail(e.target.dataset.detail);if(e.key==='/'&&!['INPUT','TEXTAREA'].includes(e.target.tagName)&&$('#search')){e.preventDefault();$('#search').focus();}});
const uiScrollTimers=new WeakMap();
const uiModalThumb=$('#modal-scroll-thumb');
let uiModalScrollTimer=0,uiModalScrollTarget=null,uiModalDrag=null;
let uiStaffFadeBody=null;
function uiSyncStaffFade(body){
 if(!body)return;
 body.classList.toggle('tm-more-below',body.scrollHeight-body.clientHeight-body.scrollTop>2);
}
const uiStaffFadeObserver=new ResizeObserver(()=>uiSyncStaffFade(uiStaffFadeBody));
function uiObserveStaffFade(body){
 uiStaffFadeObserver.disconnect();uiStaffFadeBody=body||null;
 if(!body)return;
 uiStaffFadeObserver.observe(body);
 for(const child of body.children)uiStaffFadeObserver.observe(child);
 uiSyncStaffFade(body);
}
function uiHideModalScroll(){
 clearTimeout(uiModalScrollTimer);uiModalThumb.classList.remove('is-visible');uiModalScrollTarget=null;uiModalDrag=null;
}
function uiIsModalScrollTarget(target){return !!target&&(target.id==='modal-body'||target.classList.contains('tm-filtergroups')||target.classList.contains('tm-staffcard'));}
function uiModalScroll(target){
 if(!modal.open||!uiIsModalScrollTarget(target))return;
 const range=target.scrollHeight-target.clientHeight;
 if(range<=1){uiHideModalScroll();return;}
 const bounds=target.getBoundingClientRect(),outer=modal.getBoundingClientRect(),height=Math.max(0,bounds.height-8);
 const size=Math.min(height,Math.max(24,height*target.clientHeight/target.scrollHeight));
 const offset=bounds.top-outer.top+4+(height-size)*target.scrollTop/range;
 uiModalScrollTarget=target;
 uiModalThumb.style.setProperty('--ui-thumb-top',offset+'px');
 uiModalThumb.style.setProperty('--ui-thumb-height',size+'px');
 uiModalThumb.classList.add('is-visible');
 clearTimeout(uiModalScrollTimer);
 if(!uiModalDrag)uiModalScrollTimer=setTimeout(uiHideModalScroll,700);
}
uiModalThumb.addEventListener('pointerdown',e=>{
 const target=uiModalScrollTarget;if(!target||e.button!==0)return;
 const range=target.scrollHeight-target.clientHeight,travel=target.clientHeight-8-uiModalThumb.getBoundingClientRect().height;
 if(range<=0||travel<=0)return;
 e.preventDefault();clearTimeout(uiModalScrollTimer);
 uiModalDrag={target,y:e.clientY,top:target.scrollTop,ratio:range/travel};
 uiModalThumb.setPointerCapture(e.pointerId);
});
uiModalThumb.addEventListener('pointermove',e=>{if(uiModalDrag){const d=uiModalDrag;d.target.scrollTop=d.top+(e.clientY-d.y)*d.ratio;uiModalScroll(d.target);}});
function uiFinishModalDrag(){const target=uiModalDrag?.target;uiModalDrag=null;if(target)uiModalScroll(target);}
uiModalThumb.addEventListener('pointerup',uiFinishModalDrag);
uiModalThumb.addEventListener('pointercancel',uiFinishModalDrag);
uiModalThumb.addEventListener('lostpointercapture',uiFinishModalDrag);
modal.addEventListener('close',()=>{if(!modal.open){uiHideModalScroll();uiObserveStaffFade(null);}});
document.addEventListener('scroll',e=>{
 const target=e.target===document?document.scrollingElement:e.target;
 if(!(target instanceof Element))return;
 if(modal.contains(target)&&target!==modal&&uiIsModalScrollTarget(target)){if(target===uiStaffFadeBody)uiSyncStaffFade(target);uiModalScroll(target);return;}
 target.classList.add('ui-scrolling');
 clearTimeout(uiScrollTimers.get(target));
 uiScrollTimers.set(target,setTimeout(()=>{target.classList.remove('ui-scrolling');uiScrollTimers.delete(target);},700));
},true);
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;
 const root=modal.open?modal:document;
 const help=root.querySelector('.ui-fieldhelp:focus-within')||root.querySelector('.ui-fieldhelp:hover');
 if(help&&!help.classList.contains('is-dismissed')){e.preventDefault();e.stopPropagation();help.classList.add('is-dismissed');help.querySelector('button')?.blur();}
},true);
document.addEventListener('focusin',e=>{e.target.closest('.ui-fieldhelp')?.classList.remove('is-dismissed');});
document.addEventListener('pointerout',e=>{const help=e.target.closest?.('.ui-fieldhelp');if(help&&!help.contains(e.relatedTarget))help.classList.remove('is-dismissed');});
function updateSearch(input){S.query=input.value;S.limit=12;const clear=$('#search-clear');if(clear)clear.hidden=!input.value;results();}
document.addEventListener('input',e=>{if(e.target.id==='search')updateSearch(e.target);});
document.addEventListener('change',e=>{if(e.target.id==='brand'){S.brand=e.target.value;S.limit=12;results();}});
modal.addEventListener('click',e=>{if(e.target===modal)modal.close();});
function uiSetTheme(theme){document.documentElement.dataset.theme=theme;const button=$('#theme');button.setAttribute('aria-pressed',String(theme==='dark'));button.title=theme==='dark'?'Включить светлую тему':'Включить тёмную тему';}
$('#theme').addEventListener('click',()=>uiSetTheme(document.documentElement.dataset.theme==='dark'?'light':'dark'));
uiSetTheme(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');const initialView={'#design-system':'design-system','#marketing':'wlpart','#finance':'wlset'}[location.hash];if(initialView)S.view=initialView;render();const wlStart=location.hash.match(/^#white-label-(\d+)$/);if(wlStart)openWhiteLabel(Number(wlStart[1]));