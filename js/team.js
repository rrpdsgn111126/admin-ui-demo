'use strict';
const TM={edit:null,draft:null,roleEdit:null,roleDraft:null,off:false,led:null,log:false,query:'',action:'Все',seq:10,rseq:3,link:null,tab:'staff',roleView:null,staffView:null,staffQuery:'',filters:{job:[],role:[],section:[],way:[],brands:[]},filterDraft:{job:[],role:[],section:[],way:[],brands:[]},filterOpen:false,needs:false,staffSort:{key:'name',dir:1},roleSort:{key:'name',dir:1},returnView:'team'};
const TSECS=['Сводка','Клиенты','Транзакции','Воронка','Финансы','Поддержка','Журнал'];
const TLEVEL=['—','Просмотр','Правка'];
const TEXTRAS=['Данные клиента','Проверка личности','Тарифы клиента'];
const TRSYS=[
 ['owner','Владелец',['Правка','Правка','Правка','Правка','Правка','Правка','Просмотр']],
 ['manager','Аккаунт-менеджер',['Просмотр']],
 ['admin','Админ',['—','Поиск']],
 ['support','Сотрудник службы поддержки',['—','Поиск']],
 ['lead','Руководитель службы поддержки',['—','Поиск']],
 ['tester','Тестировщик',[]],['auditor','Аудитор',[]],['warehouse','Офис и склады',[]],['operator','Оператор',[]]
].map(([id,name,levels])=>({id,name,levels,system:true}));
const TROLES=[{id:'r1',name:'Аналитик',levels:['Просмотр','—','Просмотр','Просмотр','Просмотр','—','—']},{id:'r2',name:'Контент-менеджер',levels:['—','—','—','Правка','—','—','—']}];
const TLOG=[{time:'08.12.2026, 14:20',who:'Александр Дёмин',action:'Изменение роли',target:'Аналитик',change:'Демонстрационная роль обновлена'},{time:'08.12.2026, 11:40',who:'Александр Дёмин',action:'Отключение',target:'former@example.invalid',change:'Активен → Отключён',staffId:'s9',field:'Статус',before:'Активен',after:'Отключён'}];
const tbtn=(action,label,id='',cls='secondary')=>'<button type="button" class="'+cls+'" data-tact="'+action+'" data-tid="'+esc(id)+'">'+esc(label)+'</button>';
function tClose(action,label,id='',extra='',hidden=false){return uiCloseButton(label,'data-tact="'+action+'" data-tid="'+esc(id)+'"'+(hidden?' hidden':''),extra);}
const tRole=id=>[...TRSYS,...TROLES].find(r=>r.id===id);
const tPerson=id=>D.team.find(s=>s.id===id);
function tRoleIds(s){return [...new Set(s?.roles||[s?.role])].filter(id=>id&&tRole(id));}
function tHasRole(s,id){return tRoleIds(s).includes(id);}
function tRoleNames(s){return tRoleIds(s).map(id=>tRole(id).name).join(', ')||'—';}
function tEffectiveRole(s){const roles=tRoleIds(s).map(tRole),order=['—','Поиск','Просмотр','Правка'];return {levels:TSECS.map((_,i)=>order[Math.max(0,...roles.map(r=>order.indexOf(r.levels[i]||'—')))]),extras:[...new Set(roles.flatMap(r=>r.extras||[]))]};}
function tCanEmail(s){const ids=tRoleIds(s);return ids.length>0&&ids.every(id=>['support','lead'].includes(id));}
function tCanManageRoles(s){return !!s&&!s.self&&!s.disabled&&!tHasRole(s,'warehouse');}
function tSetRoles(s,ids){s.roles=[...new Set(ids)];s.role=s.roles[0];}
function tStaffLog(s,action,field,before,after){const fmt=v=>Array.isArray(v)?v.join(', ')||'—':String(v??'')||'—';const old=fmt(before),next=fmt(after);tLog(action,s.email,field+': '+old+' → '+next,{staffId:s.id,field,before:old,after:next});}
const tCount=id=>D.team.filter(s=>tHasRole(s,id)&&!s.disabled).length;
const tUsed=id=>D.team.some(s=>tHasRole(s,id));
const tLog=(action,target,change,details={})=>TLOG.unshift({time:new Date().toLocaleString('ru-RU',{timeZone:'Asia/Dubai'}),who:'Александр Дёмин',action,target,change,...details});
const tRefresh=()=>{if(S.view==='team'||S.view==='team-log')render();};
const tInput=(key,label,v='',type='text')=>'<input class="field tm-input" data-tfield="'+key+'" aria-label="'+esc(label)+'" type="'+type+'" value="'+esc(v)+'" autocomplete="off">';
const tRow=(label,content)=>'<div class="tm-fieldrow"><span>'+esc(label)+'</span><div>'+content+'</div></div>';
const tGroup=name=>'<h3 class="tm-group">'+name+'</h3>';
const tErr=()=>'<p class="tm-error" role="alert" id="tm-error"></p>';
const tOptions=(list,cur)=>list.map(([v,n,dis])=>'<option value="'+esc(v)+'"'+(v===cur?' selected':'')+(dis?' disabled':'')+'>'+esc(n)+'</option>').join('');
function teamLeave(){Object.assign(TM,{edit:null,draft:null,roleEdit:null,roleDraft:null,off:false,led:null,log:false,link:null,query:'',action:'Все',tab:'staff',roleView:null,staffView:null,staffQuery:'',filters:{job:[],role:[],section:[],way:[],brands:[]},filterDraft:{job:[],role:[],section:[],way:[],brands:[]},filterOpen:false,needs:false,staffSort:{key:'name',dir:1},roleSort:{key:'name',dir:1}});}
function tStaffRow(s){
 const open=TM.edit===s.id,access=tRoleSections(tEffectiveRole(s)),issue=tNeedsAction(s);
 const tags=access.length?'<div class="tm-tags">'+(access.length===TSECS.length?'<span class="tm-tag">Все разделы</span>':access.slice(0,2).map(v=>'<span class="tm-tag">'+esc(v)+'</span>').join('')+(access.length>2?'<span class="tm-tag" tabindex="0" title="'+esc(access.join(', '))+'">+'+(access.length-2)+'</span>':''))+'</div>':'<span class="muted">—</span>';
 const n=s.brands?.length||0;
 return '<div class="tm-staffrow'+(open?' tm-open':'')+(s.disabled?' tm-off':'')+'" data-staff="'+esc(s.id)+'"><div class="stack"><button type="button" class="tm-person" data-tact="staff-view" data-tid="'+esc(s.id)+'" aria-haspopup="dialog">'+esc(s.name||s.email)+'</button><small>'+esc(s.email)+'</small>'+(s.disabled?'<small>Отключён '+esc(s.disabledDate||'')+'</small>':issue?'<small class="tm-warning">Не привязан ключ</small>':'')+'</div><span class="tm-rowroles">'+tRoleIds(s).map(id=>'<span class="tm-tag">'+esc(tRole(id).name)+'</span>').join('')+'</span><div>'+tags+'</div><div>'+(n?tbtn('led',n+' '+(n===1?'бренд':n<5?'бренда':'брендов'),s.id,'tm-text'):'—')+'</div></div>'+(open?tForm(false):'');
}
const tCardLabels={name:'Имя',job:'Должность',role:'Роль',telegram:'Telegram',telegramId:'Telegram ID',way:'Способ входа',ips:'Адреса входа',city:'Город склада'};
function tCardCanEdit(s,k){
 if(!s||s.disabled)return false;
 if(k==='name'||k==='job')return true;
 if(s.self)return false;
 if(k==='city')return tHasRole(s,'warehouse');
 if(tHasRole(s,'warehouse'))return false;
 if(k==='way')return tCanEmail(s);
 return ['telegram','telegramId','ips'].includes(k);
}
function tCardPencil(s,k){
 const label='Изменить: '+tCardLabels[k];
 return '<button type="button" class="tm-pencil" data-tact="card-edit" data-tid="'+esc(s.id+':'+k)+'" aria-label="'+esc(label)+'" title="'+esc(label)+'"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5 4 4M4 20l4.5-1 12-12a2.8 2.8 0 0 0-4-4l-12 12L4 20z"/></svg></button>';
}
function tCardEditor(s,k){
 const label=tCardLabels[k],v=k==='ips'?(s.ips||[]).join(', '):s[k]||'';
 let control='<input class="field tm-cardinput" id="tm-cardinput" aria-label="'+esc(label)+'" autocomplete="off" value="'+esc(v)+'">';
 if(k==='way')control='<select class="select tm-cardinput" id="tm-cardinput" aria-label="Способ входа">'+tOptions([['Ключ','Ключ'],['Почта','Почта']],s.way)+'</select>';
 if(k==='telegramId')control='<input class="field tm-cardinput" id="tm-cardinput" aria-label="Telegram ID" inputmode="numeric" autocomplete="off" value="'+esc(v)+'">';
 if(k==='name')control='<input class="field tm-cardinput" id="tm-cardinput" aria-label="Имя" maxlength="60" autocomplete="off" value="'+esc(v)+'">';
 if(k==='city')control='<select class="select tm-cardinput" id="tm-cardinput" aria-label="Город склада">'+tOptions([['Москва','Москва'],['Дубай','Дубай']],s.city||'Москва')+'</select>';
 if(k==='ips'){const limited=Boolean(s.ips?.length);control='<label class="tm-check tm-cardrestrict"><input type="checkbox" id="tm-card-restrict"'+(limited?' checked':'')+'> Только с указанных адресов</label><input class="field tm-cardinput" id="tm-cardinput" aria-label="Разрешённые IP-адреса" placeholder="192.0.2.10, 192.0.2.20" autocomplete="off" value="'+esc(v)+'"'+(limited?'':' disabled')+'>';}
 const hint=k==='ips'?'Учебные адреса 192.0.2.0/24 через запятую. Без ограничения — вход с любого адреса.':k==='telegramId'?'Числовой идентификатор пользователя. Пустое поле — без доступа через бот в демонстрации.':k==='name'?'До 60 знаков.':'';
 return '<div class="tm-cardeditor">'+control+(hint?'<small>'+esc(hint)+'</small>':'')+'<p id="tm-carderror" class="tm-error" role="alert"></p><div class="tm-cardeditactions">'+tbtn('staff-card','Отмена',s.id)+tbtn('card-save','Сохранить',s.id+':'+k,'action')+'</div></div>';
}
function tCardRow(s,k,value,editing){
 const label=tCardLabels[k]||k,editable=tCardCanEdit(s,k);
 return '<div class="detail-pair tm-cardpair'+(editing===k?' tm-cardediting':'')+'"><span>'+esc(label)+'</span>'+(editing===k?tCardEditor(s,k):'<div class="tm-cardvalue">'+(editable&&!editing?tCardPencil(s,k):'')+'<b>'+esc(value||'—')+'</b></div>')+'</div>';
}
function tCardSave(s,k,value){
 if(!tCardCanEdit(s,k))return 'Поле недоступно для редактирования.';
 let v=String(value??'').trim(),old=s[k];
 if(k==='name'&&!v)return 'Укажите имя.';
 if(k==='name'&&v.length>60)return 'Имя должно содержать не более 60 знаков.';
 if(k==='city'&&!['Москва','Дубай'].includes(v))return 'Выберите город.';
 if(k==='way'&&!['Ключ','Почта'].includes(v))return 'Выберите способ входа.';
 if(k==='telegram'&&v){if(!/^@?[A-Za-z0-9_]{1,32}$/.test(v))return 'Укажите имя пользователя Telegram, например @demo_user.';v='@'+v.replace(/^@/,'');}
 if(k==='telegramId'&&v&&!/^[0-9]{1,20}$/.test(v))return 'Введите числовой Telegram ID.';
 if(k==='ips'){v=v?v.split(/[\s,]+/).filter(Boolean):[];if(v.some(x=>!/^192\.0\.2\.(?:[0-9]{1,3})(?:\/(?:[0-9]|[12][0-9]|3[0-2]))?$/.test(x)||Number(x.split('.')[3].split('/')[0])>255))return 'Используйте только учебные адреса 192.0.2.0/24.';v=[...new Set(v)];}
 if(JSON.stringify(old??'')===JSON.stringify(v))return '';
 s[k]=v;
 if(k==='way'&&s.way==='Почта'&&TM.link?.id===s.id)TM.link=null;
 tStaffLog(s,'Изменение сотрудника',tCardLabels[k],old,v);
 return '';
}
function tStaffRoleTags(s,editing){const ids=tRoleIds(s),can=tCanManageRoles(s)&&!editing;return '<section class="tm-cardsection tm-staffroles"><h3>Роли · '+ids.length+'</h3><div class="tm-tags">'+ids.map(id=>'<span class="tm-tag tm-rolechip" data-staff-role="'+esc(id)+'">'+esc(tRole(id).name)+(can&&ids.length>1?tClose('staff-role-remove','Удалить роль '+tRole(id).name,s.id+':'+id,'tm-role-remove'):'')+'</span>').join('')+(can?tbtn('staff-role-picker','＋ Добавить роль',s.id):'')+'</div></section>';}
function tStaffRolePicker(s){if(!tCanManageRoles(s))return;const ids=tRoleIds(s),choices=tActiveRoles().filter(r=>!ids.includes(r.id)).map(r=>[r.id,r.name,r.id==='warehouse'||(r.id==='owner'&&!s.keys.length)]);show('Добавить роль','<p class="tm-cardempty">'+esc(s.name||s.email)+'</p><div class="field-row"><label for="tm-add-role">Роль</label><select class="select tm-cardinput" id="tm-add-role">'+tOptions([['','Выберите роль',true],...choices],'')+'</select></div><small>Права объединяются. Для владельца нужен ключ; складская роль назначается отдельно.</small><p id="tm-roleerror" class="tm-error" role="alert"></p>',null,tbtn('staff-card','К сотруднику',s.id)+tbtn('staff-role-add','Добавить',s.id,'action'));$('#tm-add-role')?.focus();}
function tChangeStaffRole(s,id,add){if(!tCanManageRoles(s))return 'Изменение ролей недоступно.';const ids=tRoleIds(s),r=tRole(id);if(add){if(!r||r.archived||ids.includes(id)||id==='warehouse')return 'Выберите доступную роль.';if(id==='owner'&&!s.keys.length)return 'Сначала привяжите ключ.';}else if(!ids.includes(id)||ids.length<=1)return 'У сотрудника должна остаться хотя бы одна роль.';const before=tRoleNames(s),way=s.way;tSetRoles(s,add?[...ids,id]:ids.filter(x=>x!==id));tStaffLog(s,add?'Добавление роли':'Удаление роли','Роли',before,tRoleNames(s));if(!tCanEmail(s)&&s.way==='Почта'){s.way='Ключ';tStaffLog(s,'Изменение сотрудника','Способ входа',way,s.way);}return '';}
function tStaffHistory(s){const rows=TLOG.filter(x=>x.staffId===s.id||x.staffIds?.includes(s.id)||(!x.staffId&&!x.staffIds&&x.target===s.email));const body=rows.length?table(['Дата и время','Автор','Изменение','Было','Стало'],rows.map(x=>tr([esc(x.time),esc(x.who),esc(x.field&&x.action!==x.field?x.action+' · '+x.field:x.action),esc(x.before||'—'),esc(x.after||x.change||'—')]))):'<div class="tm-empty"><p>Изменений пока нет</p></div>';show('История изменений','<p class="tm-cardempty">'+esc(s.name||s.email)+' · '+esc(s.email)+'</p><div class="tm-staffhistory">'+body+'</div>',null,tbtn('staff-card','К сотруднику',s.id));}
function tStaffAccess(s){const r=tEffectiveRole(s),parts=TSECS.map((sec,i)=>r.levels[i]!=='—'?sec+' · '+r.levels[i]:null).filter(Boolean);return detailRows([['Доступ',parts.join(', ')||'—'],...(r.extras.length?[['Доп. права',r.extras.join(', ')]]:[])]);}
function tStaffCard(s,editing=''){
 const canKeys=!s.self&&!s.disabled&&s.way==='Ключ';
 const keyRows=s.keys.length?'<div class="tm-cardkeys">'+s.keys.map((k,i)=>'<div class="tm-keyrow"><span>'+esc(k)+'</span>'+(canKeys?tbtn('key-remove','Отозвать',s.id+':'+i):'')+'</div>').join('')+'</div>':'<p class="tm-cardempty">'+(s.way==='Почта'?'Ключи не используются':'Нет привязанных ключей')+'</p>';
 const invite=TM.link?.id===s.id&&!s.disabled?'<div class="tm-cardinvite"><small>Учебный код приглашения</small><div class="tm-inline"><input class="field" readonly id="tm-link" aria-label="Учебный код" value="'+esc(TM.link.value)+'">'+tbtn('copy','Скопировать',s.id)+'</div><small>Код не открывает кабинет и не привязывает устройство.</small></div>':'';
 const loginActions=canKeys?tbtn('invite',s.keys.length?'Ещё ключ':'Ссылка на ключ',s.id):!s.self&&!s.disabled&&s.way==='Почта'?tbtn('guide',s.sent?'Письмо ещё раз':'Письмо со входом',s.id):'';
 const brands=s.brands?.length?'<div class="tm-cardbrands">'+s.brands.map((b,i)=>tbtn('brand',b,s.id+':'+i+':card','secondary')).join('')+'</div>':'<p class="tm-cardempty">Нет закреплённых брендов</p>';
 return '<div class="tm-staffcard">'+
 tStaffRoleTags(s,editing)+(s.self?'<p class="tm-cardhint">Собственная роль и параметры доступа защищены от изменения.</p>':'')+tStaffAccess(s)+
 tCardRow(s,'telegram',s.telegram,editing)+tCardRow(s,'telegramId',s.telegramId,editing)+
 (tHasRole(s,'warehouse')?tCardRow(s,'city',s.city||'—',editing):'')+
 tCardRow(s,'ips',s.ips?.length?s.ips.join(', '):'Без ограничений',editing)+
 '<section class="tm-cardsection">'+tCardRow(s,'way',s.way,editing)+(s.way==='Почта'?'<p class="tm-cardempty">Входит по коду из письма</p>':'')+
 '<h3>Ключи · '+s.keys.length+'</h3>'+keyRows+(loginActions?'<div class="tm-cardactions">'+loginActions+'</div>':'')+invite+'</section>'+
 '<section class="tm-cardsection"><h3>Бренды</h3>'+brands+'</section></div>';
}
function tStaffHeader(s,editing=''){
 const status=s.disabled?badge('Отключён'):tNeedsAction(s)?'<span class="status warn">Нужно действие</span>':badge('Активен');
 const pencil=k=>!editing&&tCardCanEdit(s,k)?tCardPencil(s,k):'';
 return '<div class="tm-cardhead"><div class="tm-cardtitle">'+pencil('name')+'<h2 id="demo-modal-title">'+esc(s.name||s.email)+'</h2></div>'+
 (editing==='name'?tCardEditor(s,'name'):'')+
 '<div class="tm-cardsubtitle"><div class="tm-cardjob">'+pencil('job')+'<span>'+esc(tJob(s)||'Должность не указана')+'</span></div>'+status+'</div>'+
 (editing==='job'?tCardEditor(s,'job'):'')+
 (/^[^\s@]+@example\.invalid$/i.test(s.email)?'<a class="tm-cardemail" href="mailto:'+esc(s.email)+'" title="Написать письмо">'+esc(s.email)+'</a>':'<span class="tm-cardemail">'+esc(s.email||'—')+'</span>')+'</div>';
}
function tStaffModal(s,editing=''){
 const canEdit=tCanManageRoles(s);
 show(s.name||s.email,tStaffCard(s,editing),null,editing?'':tbtn('staff-history','История изменений',s.id)+(canEdit?tbtn('disable','Отключить',s.id,'secondary'):s.disabled?tbtn('restore','Вернуть',s.id,'action'):''),tStaffHeader(s,editing));
 if(editing)$('#tm-cardinput')?.focus();
}
function tBrandsModal(s){
 if(!s?.brands?.length)return;
 if(s.brands.length===1){tBrandModal(s,0,'row');return;}
 show('Бренды сотрудника','<p class="tm-cardempty">'+esc(s.name||s.email)+'</p><div class="tm-cardbrands">'+s.brands.map((b,i)=>tbtn('brand',b,s.id+':'+i+':list','secondary')).join('')+'</div>');
}
function tBrandModal(s,index,origin){
 const name=s?.brands?.[index],brand=D.brands.find(b=>b.name===name);
 if(!brand){notify('Бренд не найден в демонстрационных данных');return;}
 const back=origin==='card'?tbtn('staff-card','К сотруднику',s.id):origin==='list'?tbtn('led','К списку брендов',s.id):'';
 showBrand(brand,back);
}
function tForm(add){const d=TM.draft;const own=[...TROLES.filter(r=>!r.archived).map(r=>[r.id,r.name]),...TRSYS.map(r=>[r.id,r.name,r.id==='owner'&&(add||!d.keys?.length)]),['new','Новая роль']];
 const support=['support','lead'].includes(d.role);
 const levels=d.role==='new'?tRoleFields(d):'';
 return '<div class="'+(add?'block tm-add':'tm-edit')+'">'+(add?'<div class="bh"><h2>Новый сотрудник</h2><span class="sp"></span><span class="note">Демонстрационное добавление</span></div>':'')+
 tGroup('Контакты')+tRow('Имя',tInput('name','Имя',d.name))+tRow('Должность',tInput('job','Должность',d.job||''))+tRow('Почта',add?tInput('email','Почта',d.email,'email'):'<span>'+esc(d.email)+'</span>')+(d.role==='manager'?tRow('Telegram',tInput('telegram','Telegram',d.telegram||'')):'')+
 tGroup('Доступ')+tRow('Роль','<select class="select tm-input" data-tfield="role" aria-label="Роль">'+tOptions(own,d.role)+'</select>')+
 (d.role==='warehouse'?tRow('Город склада','<select class="select" data-tfield="city" aria-label="Город склада">'+tOptions([['Москва','Москва'],['Дубай','Дубай']],d.city||'Москва')+'</select>'):'')+levels+
 tRow('Вход',support?'<div class="seg">'+['Ключ','Почта'].map(v=>tbtn('way',v,v,d.way===v?'on':'')).join('')+'</div>':'<span>только ключ</span>')+
 tRow('Адреса входа','<label class="tm-check"><input type="checkbox" data-tfield="restricted" '+(d.restricted?'checked':'')+'> Только с указанных адресов</label>'+(d.restricted?'<div class="stack">'+d.ips.map((v,i)=>'<div class="tm-inline">'+tInput('ip:'+i,'Тестовый IP '+(i+1),v)+tClose('iprm','Удалить IP '+(i+1),String(i))+'</div>').join('')+tbtn('ipadd','Добавить IP')+'<small>Используйте только учебные адреса, например 192.0.2.10.</small></div>':''))+
 tErr()+'<div class="tm-actions"><small>Изменения действуют только в демо.</small>'+(!add?tbtn('disable','Отключить',TM.edit):'')+tbtn('cancel','Отмена')+tbtn('save',add?'Добавить сотрудника':'Сохранить','','action')+'</div></div>';}
function tAccessLevels(d,catalog=false){const edit=d.levels?.[1]==='Правка';return '<div class="tm-levels">'+TSECS.map((sec,i)=>'<div class="tm-level"><span>'+esc(sec)+'</span><div class="seg" role="group" aria-label="'+esc(sec)+'">'+TLEVEL.map((v,k)=>{const on=(d.levels?.[i]||'—')===v;return '<button type="button" class="'+(on?'on':'')+'" aria-pressed="'+on+'" '+(catalog?'data-ds="access-level" data-ds-section="'+i+'" data-ds-level="'+k+'"':'data-tact="level" data-tid="'+i+':'+k+'"')+'>'+esc(v)+'</button>';}).join('')+'</div></div>').join('')+((edit||catalog)?'<div class="tm-extra"'+(edit?'':' hidden')+'><small>Дополнительные права в разделе «Клиенты»</small>'+TEXTRAS.map(x=>'<label class="tm-check"><input type="checkbox" '+(catalog?'data-ds-extra':'data-textra')+'="'+esc(x)+'" '+((d.extras||[]).includes(x)?'checked':'')+'>'+esc(x)+'</label>').join('')+'</div>':'')+'</div>';}
function tRoleFields(d){return tRow('Название роли',tInput('rname','Название роли',d.rname||''))+tRow('Разделы',tAccessLevels(d));}
function tRoleEditor(){return '<div class="tm-edit">'+tRoleFields(TM.roleDraft)+tErr()+'<div class="tm-actions"><small>Настройки применятся к демонстрационной роли.</small>'+tbtn('cancel-role','Отмена')+tbtn('save-role','Сохранить','','action')+'</div></div>';}
function tActiveRoles(){return [...TRSYS,...TROLES.filter(r=>!r.archived)];}
function tRoleSections(r){return TSECS.filter((_,i)=>r?.levels[i]&&r.levels[i]!=='—');}
function tRoleSummary(r){const a=tRoleSections(r);return a.length===TSECS.length?'Все разделы':a.join(', ')||'Нет настроенных разделов';}
function tRoleModified(r){return TLOG.find(x=>x.target===r.name&&['Создание роли','Изменение роли'].includes(x.action))?.time||'—';}
function tRoleDate(r){const t=tRoleModified(r),m=t.match(/(\d{2})\.(\d{2})\.(\d{4})/);return m?Number(m[3]+m[2]+m[1]):0;}
function tRoleView(r){return '<div class="tm-role-detail"><h3>Разрешения</h3><div class="tm-role-perms">'+TSECS.map((sec,i)=>'<div><span>'+esc(sec)+'</span><b>'+esc(r.levels[i]||'—')+'</b></div>').join('')+'</div><h3>Сотрудники</h3><p>'+esc(D.team.filter(s=>tHasRole(s,r.id)&&!s.disabled).map(s=>s.name).join(', ')||'Нет сотрудников')+'</p>'+(r.system?'<small>Встроенная роль — изменить нельзя</small>':tbtn('edit-role','Изменить',r.id)+(tUsed(r.id)?'':tbtn('archive','В архив',r.id)))+'</div>';}
function tSortButton(key,label,kind){const sort=kind==='staff'?TM.staffSort:TM.roleSort,active=sort.key===key;return '<button type="button" class="tm-sort'+(active?' on':'')+'" data-tact="'+kind+'-sort" data-tid="'+key+'" aria-label="'+esc(label+(active?(sort.dir===1?', по возрастанию':', по убыванию'):', сортировать'))+'">'+esc(label)+'<span aria-hidden="true">'+(active?(sort.dir===1?'↑':'↓'):'↕')+'</span></button>';}
function tSorted(rows,sort,value){return [...rows].sort((a,b)=>{const x=value(a,sort.key),y=value(b,sort.key);return sort.dir*(typeof x==='number'&&typeof y==='number'?x-y:String(x??'').localeCompare(String(y??''),'ru',{numeric:true,sensitivity:'base'}));});}
function tRoles(){const rows=tSorted(tActiveRoles(),TM.roleSort,(r,k)=>({name:r.name,description:tRoleSummary(r),count:tCount(r.id),changed:tRoleDate(r)})[k]);return '<section class="block tm-roles">'+(TM.roleEdit==='new'?tRoleEditor():'')+'<div class="table-scroll"><table class="demo-table tm-rolelist"><thead><tr>'+[['name','Роль'],['description','Описание'],['count','Людей'],['changed','Изменена']].map(([key,label])=>'<th>'+tSortButton(key,label,'role')+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr data-trole="'+esc(r.id)+'"><td><button type="button" class="tm-role-name" data-tact="role-view" data-tid="'+esc(r.id)+'" aria-expanded="'+(TM.roleView===r.id)+'"><b>'+esc(r.name)+'</b></button>'+(r.system?'<small class="tm-system">Встроенная</small>':'')+'</td><td>'+esc(tRoleSummary(r))+'</td><td>'+tCount(r.id)+'</td><td><div class="tm-role-date">'+esc(tRoleModified(r))+'<button type="button" class="tm-person" data-tact="role-view" data-tid="'+esc(r.id)+'" aria-label="Открыть роль">›</button></div></td></tr>'+(TM.roleEdit===r.id?'<tr><td colspan="4">'+tRoleEditor()+'</td></tr>':TM.roleView===r.id?'<tr><td colspan="4">'+tRoleView(r)+'</td></tr>':'')).join('')+'</tbody></table></div><div class="tm-foot">Всего '+rows.length+' ролей. Разрешения используют существующие демонстрационные уровни.</div></section>';}
function tCompareRows(a,b){return '<table class="demo-table tm-compare"><thead><tr><th>Раздел</th><th>'+esc(a.name)+'</th><th>'+esc(b.name)+'</th></tr></thead><tbody>'+TSECS.map((v,i)=>{const x=a.levels[i]||'—',y=b.levels[i]||'—';return '<tr'+(x!==y?' class="tm-different"':'')+'><td>'+esc(v)+'</td><td>'+esc(x)+'</td><td>'+esc(y)+'</td></tr>';}).join('')+'</tbody></table>';}
function tCompare(){const rs=tActiveRoles();if(rs.length<2){notify('Для сравнения нужны две роли');return;}const opts=rs.map(r=>[r.id,r.name]);show('Сравнить роли','<div class="tm-compare-select"><select id="tm-compare-a" class="select" aria-label="Первая роль">'+tOptions(opts,rs[0].id)+'</select><select id="tm-compare-b" class="select" aria-label="Вторая роль">'+tOptions(opts,rs[1].id)+'</select></div><div id="tm-compare-body" class="table-scroll">'+tCompareRows(rs[0],rs[1])+'</div><small>Сравнение существующих демонстрационных уровней доступа.</small>');}
function tLogRows(){let rows=TLOG.filter(x=>(TM.action==='Все'||x.action===TM.action)&&Object.values(x).join(' ').toLowerCase().includes(TM.query.toLowerCase()));return rows.length?table(['Время','Сотрудник','Действие','Объект','Изменение'],rows.map(x=>tr([esc(x.time),esc(x.who),esc(x.action),esc(x.target),esc(x.change)]))):noRows;}
function tNeedsAction(s){return !s.disabled&&s.way==='Ключ'&&!s.keys.length;}
function tJob(s){return s.job||'';}
function tSeedJobs(){const jobs={s1:'Руководитель',s2:'Менеджер',s3:'Администратор',s4:'Старший смены',s5:'Специалист поддержки',s6:'Тестировщик',s7:'Аналитик',s8:'Специалист',s9:'Оператор'};D.team.forEach(s=>{if(s.job===undefined)s.job=jobs[s.id]||'';});}
function tBlankFilters(){return {job:[],role:[],section:[],way:[],brands:[]};}
function tCopyFilters(f){return Object.fromEntries(Object.entries(f).map(([k,v])=>[k,[...v]]));}
function tStaffMatches(s,filters=TM.filters){if(Boolean(s.disabled)!==TM.off)return false;if(TM.needs&&!tNeedsAction(s))return false;const r=tEffectiveRole(s);const matches=(k,values)=>!filters[k].length||filters[k].some(v=>values.includes(v));return matches('job',[tJob(s)])&&matches('role',tRoleIds(s))&&matches('way',[s.way])&&matches('section',tRoleSections(r))&&matches('brands',[s.brands?.length?'yes':'no'])&&[s.name,s.email,tJob(s)].join(' ').toLowerCase().includes(TM.staffQuery.trim().toLowerCase());}
function tFilterDefs(){return [['job','Должность',[...new Set(D.team.map(tJob).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru')).map(v=>[v,v])],['role','Роль',tActiveRoles().map(r=>[r.id,r.name])],['section','Доступ к разделу',TSECS.map(v=>[v,v])],['way','Способ входа',['Ключ','Почта','Telegram'].map(v=>[v,v])],['brands','Бренды',[['yes','Есть бренды'],['no','Нет брендов']]]];}
function tFilterCount(f){return Object.values(f).reduce((n,v)=>n+v.length,0);}
function tFilterId(k,v){return k+':'+v;}
function tFilterParts(id){const i=id.indexOf(':');return [id.slice(0,i),id.slice(i+1)];}
function tClearAll(action,cls,hidden=false){return '<button type="button" class="secondary tm-clearall '+cls+'" data-tact="'+action+'"'+(hidden?' hidden':'')+'>'+uiTrashIcon()+'Очистить всё</button>';}
function tQuickFilter(action,label,count,active,marker=''){return '<div class="tm-needs-group"><button type="button" class="secondary tm-needs'+(active?' on':'')+'" data-tact="'+action+'" aria-pressed="'+active+'">'+marker+esc(label)+' · '+count+'</button>'+(active?uiCloseButton('Сбросить фильтр «'+label+'»','data-tact="'+action+'-clear"','tm-needs-clear',uiTrashIcon):'')+'</div>';}
function tFilterGroup(k,label,opts){const count=TM.filterDraft[k].length;return '<section class="tm-filtergroup"><div class="tm-filterheading"><button type="button" class="tm-filterexpand" data-tact="filter-expand" data-tid="'+k+'" aria-expanded="false" aria-controls="tm-filter-options-'+k+'"><span>'+esc(label)+'</span><span class="tm-filtergroupcount"'+(count?'':' hidden')+'>'+count+'</span><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m6 9 6 6 6-6"/></svg></button><button type="button" class="tm-filterclear" data-tact="filter-clear-group" data-tid="'+k+'" aria-label="'+esc('Очистить: '+label)+'"'+(count?'':' hidden')+'>' + uiTrashIcon() + 'Очистить</button></div><div class="tm-filterchips" id="tm-filter-options-'+k+'" hidden>'+opts.map(([v,n])=>uiToggleChip(n,TM.filterDraft[k].includes(v),'data-tact="filter-value" data-tid="'+esc(tFilterId(k,v))+'"')).join('')+'</div></section>';}
function tFilterPanel(){return '<div class="modal-inner tm-filterinner"><div class="modal-head"><h2 id="tm-filter-title">Фильтры</h2>'+tClose('filter-close','Закрыть фильтры')+'</div><div class="tm-filtergroups">'+tFilterDefs().map(([k,label,opts])=>tFilterGroup(k,label,opts)).join('')+'</div><div class="modal-actions tm-filteractions">'+tClearAll('filter-clear-draft','tm-filterreset',!tFilterCount(TM.filterDraft))+'<button type="button" class="action" data-tact="filter-apply" id="tm-filter-apply">Показать · '+D.team.filter(s=>tStaffMatches(s,TM.filterDraft)).length+'</button></div></div>';}
function tUpdateFilterPanel(){modal.querySelectorAll('[data-tact="filter-value"]').forEach(b=>{const [k,v]=tFilterParts(b.dataset.tid);b.setAttribute('aria-pressed',String(TM.filterDraft[k].includes(v)));});modal.querySelectorAll('[data-tact="filter-expand"]').forEach(b=>{const n=TM.filterDraft[b.dataset.tid].length;const count=b.querySelector('.tm-filtergroupcount');count.textContent=n;count.hidden=!n;const clear=b.parentElement.querySelector('.tm-filterclear');if(!n&&document.activeElement===clear)b.focus();clear.hidden=!n;});const reset=modal.querySelector('.tm-filterreset'),apply=$('#tm-filter-apply');if(reset){const empty=!tFilterCount(TM.filterDraft);if(empty&&document.activeElement===reset)apply?.focus();reset.hidden=empty;}if(apply)apply.textContent='Показать · '+D.team.filter(s=>tStaffMatches(s,TM.filterDraft)).length;}
function tExpandFilter(k){const b=modal.querySelector('[data-tact="filter-expand"][data-tid="'+k+'"]');const panel=document.getElementById(b.getAttribute('aria-controls'));const open=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',String(open));panel.hidden=!open;}
function tOpenFilters(){if(modal.open)return;TM.filterDraft=tCopyFilters(TM.filters);TM.filterOpen=true;modal._save=null;modal.classList.add('tm-filtermodal');modal.setAttribute('aria-labelledby','tm-filter-title');$('#modal-body').innerHTML=tFilterPanel();document.querySelector('.tm-filtertrigger')?.setAttribute('aria-expanded','true');modal.showModal();}
function tFilterClick(a,id){if(a==='filter-toggle'){tOpenFilters();return true;}if(a==='filter-close'){modal.close();return true;}if(a==='filter-expand'){tExpandFilter(id);return true;}if(a==='filter-value'){const [k,v]=tFilterParts(id);const values=TM.filterDraft[k];TM.filterDraft[k]=values.includes(v)?values.filter(x=>x!==v):[...values,v];tUpdateFilterPanel();return true;}if(a==='filter-clear-group'){TM.filterDraft[id]=[];tUpdateFilterPanel();return true;}if(a==='filter-clear-draft'){TM.filterDraft=tBlankFilters();tUpdateFilterPanel();return true;}if(a==='filter-clear-all'){TM.filters=tBlankFilters();tRefresh();document.querySelector('.tm-filtertrigger')?.focus();return true;}if(a==='filter-apply'){TM.filters=tCopyFilters(TM.filterDraft);TM.staffView=null;modal.close();tRefresh();return true;}return false;}
document.addEventListener('close',e=>{if(e.target.id!=='modal'||!TM.filterOpen)return;TM.filterOpen=false;TM.filterDraft=tBlankFilters();e.target.classList.remove('tm-filtermodal');e.target.removeAttribute('aria-labelledby');const trigger=document.querySelector('.tm-filtertrigger');trigger?.setAttribute('aria-expanded','false');trigger?.focus();},true);
function tStaffFilters(){
 const stuck=D.team.filter(tNeedsAction).length,off=D.team.filter(s=>s.disabled).length,count=tFilterCount(TM.filters);
 const search='<div class="tm-searchbox"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input class="search" type="search" id="tm-staffq" aria-label="Поиск сотрудников" placeholder="Поиск по имени, почте или должности" value="'+esc(TM.staffQuery)+'">'+tClose('clear-staff-search','Очистить поиск','','tm-searchclear',!TM.staffQuery)+'<button type="button" class="secondary tm-filtertrigger" data-tact="filter-toggle" aria-haspopup="dialog" aria-expanded="'+TM.filterOpen+'"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.5" fill="var(--n100)"/><circle cx="15" cy="17" r="2.5" fill="var(--n100)"/></svg> Фильтры'+(count?' <span class="tm-count">'+count+'</span>':'')+'</button>'+tClearAll('filter-clear-all','tm-filterreset-inline',!count)+'</div>';
 const needs=tQuickFilter('needs','Нужно действие',stuck,TM.needs,'<span class="tm-warning" aria-hidden="true">!</span>');
 const disabled=tQuickFilter('off','Отключённые',off,TM.off);
 return '<div class="tm-filterbar">'+search+'<div class="tm-statusfilters">'+needs+disabled+'</div></div>';
}
function tStaffSearchChanged(input){
 TM.staffQuery=input.value;
 const clear=document.querySelector('.tm-searchclear');if(clear)clear.hidden=!input.value;
 $('#tm-staffbody').innerHTML=tStaffBody();
 const apply=$('#tm-filter-apply');if(apply)apply.textContent='Показать · '+D.team.filter(s=>tStaffMatches(s,TM.filterDraft)).length;
}
function tStaffBody(){const rows=tSorted(D.team.filter(s=>tStaffMatches(s)),TM.staffSort,(s,k)=>({name:s.name||s.email,role:tRoleNames(s),access:tRoleSections(tEffectiveRole(s)).length,brands:s.brands?.length||0})[k]);return '<div class="table-scroll"><div class="tm-staffinner"><div class="tm-staffrow tm-header">'+[['name','Сотрудник'],['role','Роли'],['access','Доступ'],['brands','Бренды']].map(([k,label])=>tSortButton(k,label,'staff')).join('')+'</div>'+rows.map(tStaffRow).join('')+'</div></div>'+(rows.length?'':'<div class="tm-empty"><p>Никого с таким фильтром</p>'+tbtn('reset-staff','Сбросить')+'</div>')+'<div class="tm-foot">Показано '+rows.length+' из '+D.team.filter(s=>Boolean(s.disabled)===TM.off).length+' сотрудников</div>';}
function tStaff(){return (TM.edit==='new'?tForm(true):'')+'<section class="block tm-staff">'+tStaffFilters()+'<div id="tm-staffbody">'+tStaffBody()+'</div></section>';}
function tTabButton(id,label,count){return '<button type="button" class="'+(TM.tab===id?'on':'')+'" data-tact="tab" data-tid="'+id+'" aria-pressed="'+(TM.tab===id)+'">'+label+' <span class="tm-count">'+count+'</span></button>';}
function teamRender(){tSeedJobs();const staff=TM.tab==='staff';return heading('Команда')+'<div class="tm-tabs"><div class="seg" role="group" aria-label="Раздел Команда">'+tTabButton('staff','Сотрудники',D.team.filter(s=>!s.disabled).length)+tTabButton('roles','Роли',tActiveRoles().length)+'</div><span class="sp"></span><div class="tm-tabactions">'+(staff?tbtn('add','＋ Добавить сотрудника','','action'):tbtn('compare','Сравнить роли')+tbtn('new-role','＋ Новая роль','','action'))+'</div></div>'+(staff?tStaff():tRoles());}
function tJournalPage(){return '<button class="secondary back" data-go="'+esc(TM.returnView||'team')+'">‹ Назад</button>'+heading('Журнал изменений')+'<section class="block"><div class="bh"><small>Записи нельзя изменить или удалить</small></div><div class="tm-logbar"><input class="search" id="tm-logq" placeholder="Сотрудник, событие, значение" aria-label="Поиск по журналу" value="'+esc(TM.query)+'"><select class="select" id="tm-logaction" aria-label="Действие">'+tOptions(['Все',...new Set(TLOG.map(x=>x.action))].map(x=>[x,x]),TM.action)+'</select></div><div id="tm-loglist">'+tLogRows()+'</div></section>';}
function tStart(id){TM.roleEdit=null;TM.link=null;TM.edit=id;const s=id==='new'?null:tPerson(id);TM.draft=s?{...s,ips:[...(s.ips||[])],restricted:!!s.ips?.length}:{name:'',email:'',job:'',role:'r1',way:'Ключ',keys:[],ips:[],restricted:false,city:'Москва'};tRefresh();}
function tError(msg){const el=$('#tm-error');if(el)el.textContent=msg;else notify(msg);}
function tRoleValid(d,id){const name=(d.rname||'').trim();if(!name||[...TRSYS,...TROLES].some(r=>r.id!==id&&!r.archived&&r.name.toLowerCase()===name.toLowerCase())){tError('Укажите уникальное название роли.');return false;}if(!d.levels?.some(v=>v!=='—')){tError('Выберите хотя бы один раздел.');return false;}return true;}
function tSave(){const d=TM.draft,add=TM.edit==='new',name=d.name.trim(),email=d.email.trim().toLowerCase();if(!name){tError('Укажите имя.');return;}if(!/^[^\s@]+@example\.invalid$/.test(email)){tError('Используйте тестовую почту @example.invalid.');return;}if(D.team.some(s=>s.id!==TM.edit&&s.email===email)){tError('Эта почта уже в списке.');return;}
 if(d.restricted&&(!d.ips.length||d.ips.some(v=>!/^192\.0\.2\.(?:[0-9]{1,3})(?:\/(?:[0-9]|[12][0-9]|3[0-2]))?$/.test(v)||Number(v.split('.')[3].split('/')[0])>255))){tError('Укажите учебные адреса из диапазона 192.0.2.0/24.');return;}
 if(d.role==='new'){if(!tRoleValid(d))return;const r={id:'r'+TM.rseq++,name:d.rname.trim(),levels:[...d.levels],extras:[...(d.extras||[])]};TROLES.push(r);d.role=r.id;tLog('Создание роли',r.name,'Новая роль');}
 const s=add?{id:'s'+TM.seq++,keys:[]}:tPerson(TM.edit),old=add?'—':tRoleNames(s),ids=add?[d.role]:[d.role,...tRoleIds(s).filter(id=>id!==s.role&&id!==d.role)];
 Object.assign(s,{name,email,job:(d.job||'').trim(),role:d.role,way:['support','lead'].includes(d.role)?d.way:'Ключ',ips:d.restricted?d.ips:[],telegram:d.role==='manager'?d.telegram:'',city:d.role==='warehouse'?d.city:''});
 tSetRoles(s,ids);if(!tCanEmail(s))s.way='Ключ';if(add)D.team.push(s);tStaffLog(s,add?'Добавление':'Изменение сотрудника','Роли',old,tRoleNames(s));TM.edit=null;TM.draft=null;if(add&&s.way==='Ключ'){TM.link={id:s.id,value:'DEMO-INVITE-'+s.id};}else if(add){s.sent=true;}tRefresh();if(add&&s.way==='Ключ'){document.querySelector('[data-tact="staff-view"][data-tid="'+s.id+'"]')?.focus();tStaffModal(s);}notify('Сохранено в демо');}
function tConfirm(title,body,fn){show(title,'<p>'+esc(body)+'</p>',()=>{fn();return true;});}
function tInvite(s){TM.link={id:s.id,value:'DEMO-INVITE-'+String(TM.seq++).padStart(4,'0')};tStaffLog(s,'Приглашение','Учебное приглашение','—','Код создан');tStaffModal(s);notify('Учебный код готов');}
function tClick(a,id){let s=tPerson(id),d=TM.draft;
 if(a==='staff-history'){if(s)tStaffHistory(s);return;}
 if(a==='staff-role-picker'){if(s)tStaffRolePicker(s);return;}
 if(a==='staff-role-add'){if(!s)return;const error=tChangeStaffRole(s,$('#tm-add-role')?.value,true);if(error){$('#tm-roleerror').textContent=error;return;}tRefresh();tStaffModal(s);return;}
 if(a==='staff-role-remove'){const [sid,rid]=id.split(':'),p=tPerson(sid);if(!p)return;const error=tChangeStaffRole(p,rid,false);if(error){notify(error);return;}tRefresh();tStaffModal(p);return;}
 if(a==='card-edit'||a==='card-save'){
  const [sid,k]=id.split(':'),p=tPerson(sid);
  if(!tCardCanEdit(p,k))return;
  if(a==='card-edit'){tStaffModal(p,k);return;}
  const input=$('#tm-cardinput');if(!input)return;
  const restriction=k==='ips'?$('#tm-card-restrict'):null;
  const value=restriction&&!restriction.checked?'':input.value;
  const error=restriction?.checked&&!value.trim()?'Укажите хотя бы один учебный IP-адрес.':tCardSave(p,k,value);
  if(error){$('#tm-carderror').textContent=error;input.focus();return;}
  tRefresh();tStaffModal(p);document.querySelector('[data-tact="card-edit"][data-tid="'+id+'"]')?.focus();notify('Сохранено в демо');return;
 }
if(a==='tab'){if(TM.tab===id)return;if((TM.draft||TM.roleDraft)&&!window.confirm('Закрыть форму без сохранения?'))return;Object.assign(TM,{tab:id,edit:null,draft:null,roleEdit:null,roleDraft:null,roleView:null,staffView:null,link:null,led:null,filterOpen:false});tRefresh();document.querySelector('[data-tact="tab"][data-tid="'+id+'"]').focus();return;}
 if(a==='staff-sort'||a==='role-sort'){const k=a==='staff-sort'?'staffSort':'roleSort',old=TM[k];TM[k]={key:id,dir:old.key===id?-old.dir:1};tRefresh();document.querySelector('[data-tact="'+a+'"][data-tid="'+id+'"]')?.focus();return;}
 if(a==='clear-staff-search'){const input=$('#tm-staffq');if(input){input.value='';tStaffSearchChanged(input);input.focus();}return;}
 if(a==='needs'||a==='needs-clear'){TM.needs=a==='needs'?!TM.needs:false;TM.off=false;tRefresh();document.querySelector('[data-tact="needs"]')?.focus();return;}
 if(a==='off'||a==='off-clear'){TM.off=a==='off'?!TM.off:false;TM.needs=false;tRefresh();document.querySelector('[data-tact="off"]')?.focus();return;}
 if(a==='reset-staff'){Object.assign(TM,{staffQuery:'',filters:tBlankFilters(),filterOpen:false,needs:false,off:false});tRefresh();return;}
 if(tFilterClick(a,id))return;
 if(a==='staff-view'){if(!s)return;if(TM.draft&&!window.confirm('Закрыть форму без сохранения?'))return;const refresh=Boolean(TM.edit||TM.filterOpen);TM.edit=null;TM.draft=null;TM.staffView=null;TM.filterOpen=false;if(refresh)tRefresh();document.querySelector('[data-tact="staff-view"][data-tid="'+id+'"]')?.focus();tStaffModal(s);return;}
 if(a==='role-view'){if(TM.roleDraft&&!window.confirm('Закрыть форму без сохранения?'))return;TM.roleEdit=null;TM.roleDraft=null;TM.roleView=TM.roleView===id?null:id;tRefresh();return;}
 if(a==='compare'){tCompare();return;}
 if(a==='add'||a==='edit'){if(modal.open)modal.close();tStart(a==='add'?'new':id);document.querySelector('[data-tfield="name"]')?.focus();return;}
 if(a==='cancel'){TM.edit=null;TM.draft=null;}
 else if(a==='save'){tSave();return;}
 else if(a==='way'){d.way=id;}
 else if(a==='ipadd'){d.ips.push('192.0.2.10');}
 else if(a==='iprm'){d.ips.splice(Number(id),1);}
 else if(a==='led'){tBrandsModal(s);return;}
 else if(a==='brand'){const [sid,index,origin]=id.split(':');tBrandModal(tPerson(sid),Number(index),origin);return;}
 else if(a==='staff-card'){if(s)tStaffModal(s);return;}
 else if(a==='invite'){tInvite(s);return;}
 else if(a==='copy'){const el=$('#tm-link');el.select();if(navigator.clipboard)navigator.clipboard.writeText(el.value).then(()=>notify('Скопировано')).catch(()=>notify('Код выделен — Ctrl+C'));else notify('Код выделен — Ctrl+C');return;}
 else if(a==='guide'){s.sent=true;tStaffLog(s,'Приглашение','Письмо','—','Имитация отправки');tStaffModal(s);notify('Демо: письмо не отправлено');return;}
 else if(a==='key-remove'){const [sid,i]=id.split(':');const p=tPerson(sid);if(!p||p.self||p.disabled||p.keys[Number(i)]===undefined)return;show('Отозвать ключ','<p>Отозвать тестовое устройство «'+esc(p.keys[Number(i)])+'»?</p>',null,tbtn('staff-card','К сотруднику',sid)+tbtn('key-revoke','Отозвать',id,'action'));return;}
 else if(a==='key-revoke'){const [sid,i]=id.split(':');const p=tPerson(sid);if(!p||p.self||p.disabled||p.keys[Number(i)]===undefined)return;const key=p.keys.splice(Number(i),1)[0];tStaffLog(p,'Изменение сотрудника','Ключ',key,'Отозван');tRefresh();tStaffModal(p);return;}
 else if(a==='disable'){tConfirm('Отключить сотрудника','Сотрудник переместится в список отключённых.',()=>{s.disabled=true;s.disabledDate=new Date().toLocaleDateString('ru-RU');TM.edit=null;TM.draft=null;TM.off=true;tStaffLog(s,'Отключение','Статус','Активен','Отключён');});return;}
 else if(a==='restore'){tConfirm('Вернуть сотрудника','Восстановить демонстрационного сотрудника?',()=>{s.disabled=false;tStaffLog(s,'Восстановление','Статус','Отключён','Активен');});return;}
 else if(a==='new-role'||a==='edit-role'){TM.edit=null;TM.draft=null;TM.roleView=null;TM.roleEdit=a==='new-role'?'new':id;const r=tRole(id);TM.roleDraft={rname:r?.name||'',levels:TSECS.map((_,i)=>r?.levels[i]||'—'),extras:[...(r?.extras||[])]};}
 else if(a==='cancel-role'){TM.roleEdit=null;TM.roleDraft=null;}
 else if(a==='level'){const [i,k]=id.split(':').map(Number);const draft=TM.roleDraft||d;draft.levels[i]=TLEVEL[k];if(i===1&&k!==2)draft.extras=[];}
 else if(a==='save-role'){const r=TM.roleDraft;if(!tRoleValid(r,TM.roleEdit))return;const existing=tRole(TM.roleEdit),describe=x=>x.name+' · '+TSECS.map((sec,i)=>sec+': '+(x.levels[i]||'—')).join(', ')+(x.extras?.length?' · '+x.extras.join(', '):''),before=existing?describe(existing):'—';if(existing){existing.name=r.rname.trim();existing.levels=[...r.levels];existing.extras=[...(r.extras||[])];}else TROLES.push({id:'r'+TM.rseq++,name:r.rname.trim(),levels:[...r.levels],extras:[...(r.extras||[])]});tLog(existing?'Изменение роли':'Создание роли',r.rname,'Настройки обновлены',existing?{staffIds:D.team.filter(s=>tHasRole(s,existing.id)).map(s=>s.id),field:'Разрешения роли',before,after:describe(existing)}:{});TM.roleEdit=null;TM.roleDraft=null;notify('Роль сохранена');}
 else if(a==='archive'){const r=tRole(id);if(tUsed(id))return;tConfirm('В архив','Архивировать демонстрационную роль?',()=>{r.archived=true;tLog('Изменение роли',r.name,'В архив');});return;}
 tRefresh();}
document.addEventListener('click',e=>{const b=e.target.closest('[data-tact]');if(S.view!=='team')return;if(b){tClick(b.dataset.tact,b.dataset.tid||'');return;}if(e.target.closest('button,input,select,a,[tabindex]'))return;const p=e.target.closest('[data-staff]:not(.tm-header)');if(p){tClick('staff-view',p.dataset.staff);return;}const r=e.target.closest('[data-trole]');if(r)tClick('role-view',r.dataset.trole);});
document.addEventListener('input',e=>{if(!['team','team-log'].includes(S.view))return;const el=e.target,k=el.dataset.tfield;if(el.id==='tm-staffq'){tStaffSearchChanged(el);return;}if(el.id==='tm-logq'){TM.query=el.value;$('#tm-loglist').innerHTML=tLogRows();return;}if(!k||el.tagName==='SELECT'||el.type==='checkbox')return;const d=TM.roleDraft||TM.draft;if(!d)return;if(k.startsWith('ip:'))d.ips[Number(k.slice(3))]=el.value;else d[k]=el.value;});
document.addEventListener('change',e=>{if(!['team','team-log'].includes(S.view))return;const el=e.target,k=el.dataset.tfield;if(el.id==='tm-card-restrict'){const input=$('#tm-cardinput');if(input){input.disabled=!el.checked;if(el.checked)input.focus();}return;}if(['tm-compare-a','tm-compare-b'].includes(el.id)){$('#tm-compare-body').innerHTML=tCompareRows(tRole($('#tm-compare-a').value),tRole($('#tm-compare-b').value));return;}if(el.dataset.textra){const draft=TM.roleDraft||TM.draft;const x=el.dataset.textra;let set=new Set(draft.extras||[]);if(el.checked)set.add(x);else set.delete(x);if(x==='Проверка личности'&&el.checked)set.add('Данные клиента');if(x==='Данные клиента'&&!el.checked)set.delete('Проверка личности');draft.extras=[...set];tRefresh();return;}if(el.id==='tm-logaction'){TM.action=el.value;$('#tm-loglist').innerHTML=tLogRows();return;}const d=TM.draft;if(!k||!d)return;if(k==='restricted'){d.restricted=el.checked;if(d.restricted&&!d.ips.length)d.ips=['192.0.2.10'];tRefresh();}else if(k==='role'){d.role=el.value;if(!['support','lead'].includes(d.role))d.way='Ключ';if(d.role==='new'){d.rname='';d.levels=TSECS.map(()=> '—');d.extras=[];}tRefresh();}else if(k==='city')d.city=el.value;});

