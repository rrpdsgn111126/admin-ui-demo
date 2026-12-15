'use strict';
const TM={cardTrail:[],edit:null,draft:null,roleEdit:null,roleDraft:null,off:false,led:null,log:false,query:'',action:'Все',seq:10,rseq:3,link:null,tab:'staff',roleView:null,roleEntrySection:'',staffView:null,staffQuery:'',filters:{job:[],role:[],section:[],way:[],brands:[]},filterDraft:{job:[],role:[],section:[],way:[],brands:[]},filterOpen:false,needs:false,staffSort:{key:'name',dir:1},roleSort:{key:'name',dir:1},returnView:'team'};
// Role matrix and separate built-in capabilities, transcribed from the observed UI.
const TSECS=['Сводка','Клиенты','Транзакции','Воронка','Партнёрка','Журнал'];
const TLEVEL=['—','Просмотр','Правка'];
const TPERMISSION={
 '—':['Нет доступа','Раздела не видно вовсе.','<path d="M10.73 5.08A10.7 10.7 0 0 1 12 5c7 0 10 7 10 7a13.7 13.7 0 0 1-1.67 2.68M6.61 6.61A13.6 13.6 0 0 0 2 12s3 7 10 7a9.7 9.7 0 0 0 5.39-1.61M9.88 9.88a3 3 0 0 0 4.24 4.24M2 2l20 20"/>'],
 'Просмотр':['Просмотр','Раздел виден в меню, сотрудник смотрит настройки и цифры и выгружает списки, но ничего не меняет.','<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>'],
 'Правка':['Правка','Сотрудник работает в разделе и может вносить изменения.','<path d="m15 5 4 4M4 20l4.5-1 12-12a2.8 2.8 0 0 0-4-4l-12 12L4 20z"/>'],
 'Поиск':['Поиск','Доступен поиск в разделе.','<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>'],
 'Доступ':['Доступ','Отдельное разрешение. Уровень просмотра или правки не указан.','<path d="M12 3 4 6v6c0 4.5 3.4 7 8 9 4.6-2 8-4.5 8-9V6zM8.5 12l2.5 2.5 4.5-5"/>']
};
function tRoleLevelDisplay(v,mode='control'){const p=TPERMISSION[v];if(!p)return esc(v);const [label,hint,path]=p,withLabel=mode==='label'||(mode==='control'&&v!=='—');return '<span class="tm-permission-value"'+(mode==='icon'?' title="'+esc(label+' — '+hint)+'"':'')+'><svg class="tm-permission-icon'+(v==='—'?' tm-no-access':'')+'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" '+(withLabel?'aria-hidden="true"':'role="img" aria-label="'+esc(label)+'"')+'>'+path+'</svg>'+(withLabel?'<span>'+esc(label)+'</span>':'')+'</span>';}
function tRoleShownLevel(r,i){const v=r.levels[i]||'—';return v==='—'&&r.system&&r.specialSections?.includes(TSECS[i])?'Доступ':v;}
const TEXTRAS=['Данные клиента','Проверка личности','Тарифы клиента'];
const TRSYS=[
 ['owner','Владелец',['Просмотр','Правка','Просмотр','Правка','Правка','Просмотр'],['White Label','Команда','Кошельки'],['Откат выкатки','Личные разрешения','Корректировка баланса'],'Все разделы, WL и Команда'],
 ['manager','Аккаунт-менеджер',['Просмотр'],['Бренды'],[],'Ведёт бренды; Сводка без правки'],
 ['admin','Админ',['—','Поиск'],['Проверка пополнений','Агенты'],[],'Поиск, проверка пополнений, агенты'],
 ['support','Сотрудник службы поддержки',['—','Поиск'],['Транзакции','Поддержка'],['Данные клиента','Проверка личности'],'Клиенты, транзакции, консоль поддержки, правка данных и проверка личности'],
 ['lead','Саппорт',['—','Поиск'],['Транзакции','Поддержка','Команда поддержки'],['Данные клиента','Проверка личности','Личные разрешения клиентам'],'Права сотрудника поддержки, команда поддержки и личные разрешения клиентам'],
 ['tester','Тестировщик',[],['Проверки'],[],'Только проверки, без клиентов и денег'],
 ['auditor','Аудитор',[],['Журнал'],[],'Только журнал'],
 ['warehouse','Офис и склады',[],['Пластик'],[],'Только пластик своего города'],
 ['operator','Оператор',[],[],['Создание клиентов'],'Только создание клиентов']
].map(([id,name,levels,specialSections,extras,description])=>({id,name,levels,system:true,specialSections,extras,description}));
const TROLES=[{id:'r1',name:'Дизайнер',levels:['Просмотр','Просмотр','Просмотр','Просмотр','Правка','Просмотр']},{id:'r2',name:'Маркетолог',levels:['—','—','—','Правка','—','—']},{id:'archive-demo-1',name:'Контент-ревью (демо)',description:'Учебная архивная роль для просмотра сводки.',permissions:['summary.view'],archived:true,archivedAt:Date.UTC(2026,11,8,8)},{id:'archive-demo-2',name:'Аналитик воронки (демо)',description:'Учебная архивная роль для просмотра воронки.',levels:['—','—','—','Просмотр','—','—'],archived:true,archivedAt:Date.UTC(2026,11,10,8)}];
const TLOG=[
 {time:'10.12.2026, 15:30',who:'Анна Тестова',actorId:'s4',actorRole:'Саппорт',action:'Изменение клиента',section:'Клиенты',target:'DEMO-C002',clientId:'DEMO-C002',field:'Статус',before:'На проверке',after:'Активен',change:'На проверке → Активен'},
 {time:'10.12.2026, 13:10',who:'Иван Макетов',actorId:'s3',actorRole:'Админ',action:'Изменение клиента',section:'Клиенты',target:'DEMO-C001',clientId:'DEMO-C001',field:'Статус',before:'Не входил',after:'Активен',change:'Не входил → Активен'},
 {time:'09.12.2026, 10:15',who:'Александр Дёмин',actorId:'s1',actorRole:'Владелец',action:'Изменение сотрудника',target:'supportlead@example.invalid',staffId:'s4',field:'Способ входа',before:'Почта',after:'Ключ',change:'Почта → Ключ'},
 {time:'08.12.2026, 14:20',who:'Александр Дёмин',actorId:'s1',actorRole:'Владелец',action:'Изменение роли',target:'Дизайнер',staffIds:['s7'],field:'Разрешения роли',before:'Клиенты · Поиск',after:'Клиенты · Просмотр',change:'Демонстрационная роль обновлена'},
 {time:'08.12.2026, 11:40',who:'Александр Дёмин',actorId:'s1',actorRole:'Владелец',action:'Отключение',target:'former@example.invalid',change:'Активен → Отключён',staffId:'s9',field:'Статус',before:'Активен',after:'Отключён'},
 {time:'12.11.2026, 09:10',who:'Мария Примерова',actorId:'s2',actorRole:'Аккаунт-менеджер',action:'Изменение бренда',section:'Бренды',target:'Demo One',field:'Статус',before:'На проверке',after:'Активен',change:'На проверке → Активен'}
];
const tbtn=(action,label,id='',cls='secondary',disabled=false)=>'<button type="button" class="'+cls+'" data-tact="'+action+'" data-tid="'+esc(id)+'"'+(disabled?' disabled':'')+'>'+esc(label)+'</button>';
function tClose(action,label,id='',extra='',hidden=false){return uiCloseButton(label,'data-tact="'+action+'" data-tid="'+esc(id)+'"'+(hidden?' hidden':''),extra);}
const tRole=id=>[...TRSYS,...TROLES].find(r=>r.id===id);
const tPerson=id=>D.team.find(s=>s.id===id);
function tRoleIds(s){return [...new Set(s?.roles||[s?.role])].filter(id=>id&&tRole(id));}
function tHasRole(s,id){return tRoleIds(s).includes(id);}
function tRoleNames(s){return tRoleIds(s).map(id=>tRole(id).name).join(', ')||'—';}
function tEffectiveRole(s){return tpEffective(s);}
function tSupportFamily(s){const ids=tRoleIds(s);return ids.length===1&&(['support','lead'].includes(ids[0])||(ids[0]==='owner'&&(s.supportFamily||tPerson(s.id)?.supportFamily||['support','lead'].includes(tPerson(s.id)?.role))));}
function tSupportChoices(s){return [['support','Сотрудник'],['lead','Саппорт'],['owner','Владелец']];}
function tSupportRoleChange(s,id){if(!tSupportFamily(s)||!tCanManageRoles(s)||!tSupportChoices(s).some(([v])=>v===id)||!tpCanAssign(tRole(id)))return 'Изменение роли недоступно.';if(id==='owner'&&!s.keys.length)return 'Сначала привяжите ключ.';s.supportFamily=true;tSetRoles(s,[id]);if(!tCanEmail(s))s.way='Ключ';return '';}
function uiCompactRadioGroup(label,choices,selected,extra=''){
 const available=choices.find(([value,,disabled])=>value===selected&&!disabled)||choices.find(([, ,disabled])=>!disabled);
 return '<div class="ui-compact-radio '+extra+'" role="radiogroup" aria-label="'+esc(label)+'">'+choices.map(([value,name,disabled,attrs])=>'<button type="button" role="radio" aria-checked="'+(value===selected)+'" tabindex="'+(available?.[0]===value?'0':'-1')+'"'+(disabled?' disabled':'')+' '+attrs+'><span class="ui-radio-indicator" aria-hidden="true"></span><span>'+esc(name)+'</span></button>').join('')+'</div>';
}
document.addEventListener('keydown',e=>{
 const b=e.target.closest('.ui-compact-radio [role="radio"]');if(!b||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
 const options=[...b.parentElement.querySelectorAll('[role="radio"]:not(:disabled)')];if(!options.length)return;
 const i=options.indexOf(b),next=e.key==='Home'?options[0]:e.key==='End'?options.at(-1):options[(i+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)+options.length)%options.length];
 e.preventDefault();next.focus();next.click();
});
function tCardSegment(s,label,action,choices,selected){return uiCompactRadioGroup(label,choices.map(([id,name,disabled])=>[id,name,disabled,'data-tact="'+action+'" data-tid="'+esc(s.id+':'+id)+'"']),selected,'tm-cardseg');}

function tCanEmail(s){const ids=tRoleIds(s);return ids.length>0&&ids.every(id=>['support','lead'].includes(id));}
function tCanManageRoles(s){return tpCanManageStaff(s);}
function tSetRoles(s,ids){s.roles=[...new Set(ids)];s.role=s.roles[0];}
function tStaffLog(s,action,field,before,after){const fmt=v=>Array.isArray(v)?v.join(', ')||'—':String(v??'')||'—';const old=fmt(before),next=fmt(after);tLog(action,s.email,field+': '+old+' → '+next,{staffId:s.id,field,before:old,after:next});}
const tCount=id=>D.team.filter(s=>tHasRole(s,id)&&!s.disabled).length;
const tUsed=id=>D.team.some(s=>tHasRole(s,id));
const tLog=(action,target,change,details={})=>{const actor=D.team.find(s=>s.self),timestamp=Date.now();TLOG.unshift(Object.freeze({timestamp,time:new Date(timestamp).toLocaleString('ru-RU',{timeZone:'Asia/Dubai'}),who:actor?.name||'Александр Дёмин',actorId:actor?.id||'s1',actorRole:tRoleNames(actor),section:'Команда',action,target,change,...details}));};
const tRefresh=()=>{if(S.view==='team')render();};
const tInput=(key,label,v='',type='text')=>'<input class="field tm-input" data-tfield="'+key+'" aria-label="'+esc(label)+'" type="'+type+'" value="'+esc(v)+'" autocomplete="off">';
const tRow=(label,content)=>'<div class="tm-fieldrow"><span>'+esc(label)+'</span><div>'+content+'</div></div>';
const tGroup=name=>'<h3 class="tm-group">'+name+'</h3>';
const tErr=()=>'<p class="tm-error" role="alert" id="tm-error"></p>';
const tOptions=(list,cur)=>list.map(([v,n,dis,description])=>'<option value="'+esc(v)+'"'+(v===cur?' selected':'')+(dis?' disabled':'')+(description?' data-description="'+esc(description)+'"':'')+'>'+esc(n)+'</option>').join('');
function tRoleOptionDescription(r,disabled=false){if(!r)return '';if(disabled&&r.id==='owner')return 'Для назначения владельца нужен привязанный ключ.';if(disabled&&r.id==='warehouse')return 'Складская роль назначается отдельно.';return r.system?'Встроенная: '+tRoleSummary(r):tRoleSections(r).join(' · ')||'Нет настроенных разделов';}
function teamLeave(){tResetJournal();TJ.origin=null;Object.assign(TM,{cardTrail:[],cardDraft:null,edit:null,draft:null,roleEdit:null,roleDraft:null,off:false,led:null,log:false,link:null,query:'',action:'Все',tab:'staff',roleView:null,roleEntrySection:'',staffView:null,staffQuery:'',filters:{job:[],role:[],section:[],way:[],brands:[]},filterDraft:{job:[],role:[],section:[],way:[],brands:[]},filterOpen:false,needs:false,staffSort:{key:'name',dir:1},roleSort:{key:'name',dir:1}});}
function tStaffRow(s){
 const open=TM.edit===s.id,issue=tNeedsAction(s);
 const tags=tpStaffPermissionChips(s);
 return '<div class="tm-staffrow'+(open?' tm-open':'')+(s.disabled?' tm-off':'')+'" data-staff="'+esc(s.id)+'"><div class="tm-staffidentity">'+uiAvatar(s.name||s.email,s.avatar)+'<div class="stack tm-staffcontact"><button type="button" class="tm-person" data-tact="staff-view" data-tid="'+esc(s.id)+'" aria-haspopup="dialog">'+esc(s.name||s.email)+'</button><small>'+esc(s.email)+'</small></div>'+(s.disabled?'<small class="tm-staffnotice">Отключён '+esc(s.disabledDate||'')+'</small>':issue?'<small class="tm-staffnotice tm-warning">Не привязан ключ</small>':'')+'</div><span class="tm-rowroles">'+tRoleIds(s).map(id=>'<button type="button" class="tm-tag" data-tact="role-view" data-tid="'+esc(id)+'" aria-haspopup="dialog">'+esc(tRole(id).name)+'</button>').join('')+'</span><div>'+tags+'</div><div>'+tBrandChips(s,'row')+'</div></div>'+(open?tForm(false):'');
}
const tCardLabels={avatar:'Фото сотрудника',name:'Имя',email:'Почта',telegram:'Telegram',telegramId:'Telegram ID',way:'Способ входа',ips:'Адреса входа',city:'Город склада'};
function tCardCanEdit(s,k){
 if(!s||s.disabled)return false;
 if(k==='name'||k==='email'||k==='avatar')return true;
 if(s.self)return false;
 if(k==='city')return tHasRole(s,'warehouse');
 if(tHasRole(s,'warehouse'))return false;
 if(k==='way')return tCanEmail(s);
 return ['telegram','telegramId','ips'].includes(k);
}
function tCardSnapshot(s){return {...s,roles:tRoleIds(s),avatar:s.avatar||'',name:s.name||'',email:s.email||'',telegram:s.telegram||'',telegramId:s.telegramId||'',way:s.way||'Ключ',city:s.city||'',ipsText:(s.ips||[]).join(', '),restricted:!!s.ips?.length};}
function tCardState(s){if(!TM.cardDraft||TM.cardDraft.id!==s.id)TM.cardDraft=tCardSnapshot(s);return TM.cardDraft;}
function tCardValues(d){return JSON.stringify([d.avatar,d.name,d.email,d.telegram,d.telegramId,d.way,d.city,d.roles,d.restricted,d.restricted?d.ipsText:'']);}
function tCardDirty(){const d=TM.cardDraft,s=d&&tPerson(d.id);return !!s&&tCardValues(d)!==tCardValues(tCardSnapshot(s));}
function tCardUpdate(){const save=modal.querySelector('[data-tact="card-save-all"]');if(save)save.hidden=!tCardDirty();const error=$('#tm-carderror');if(error)error.textContent='';}
function tCardCommit(s){
 const d=TM.cardDraft;if(!d||d.id!==s.id||!tCardDirty()||s.disabled)return '';
 const v={avatar:d.avatar,name:d.name.trim(),email:d.email.trim().toLowerCase(),telegram:d.telegram.trim(),telegramId:d.telegramId.trim(),way:d.way,city:d.city,ips:[]};
 if(v.avatar&&!uiAvatarPhoto(v.avatar))return 'Недопустимый формат фотографии.';
 if(!v.name)return 'Укажите имя.';
 if(v.name.length>60)return 'Имя должно содержать не более 60 знаков.';
 if(!/^[^\s@]+@example\.invalid$/.test(v.email))return 'Используйте тестовую почту @example.invalid.';
 if(D.team.some(p=>p.id!==s.id&&p.email.toLowerCase()===v.email))return 'Эта почта уже в списке.';
 if(v.telegram){if(!/^@?[A-Za-z0-9_]{1,32}$/.test(v.telegram))return 'Укажите имя пользователя Telegram, например @demo_user.';v.telegram='@'+v.telegram.replace(/^@/,'');}
 if(v.telegramId&&!/^[0-9]{1,20}$/.test(v.telegramId))return 'Введите числовой Telegram ID.';
 if(d.restricted){if(!d.ipsText.trim())return 'Укажите хотя бы один учебный IP-адрес.';v.ips=[...new Set(d.ipsText.trim().split(/[\s,]+/).filter(Boolean))];if(v.ips.some(x=>!/^192\.0\.2\.(?:[0-9]{1,3})(?:\/(?:[0-9]|[12][0-9]|3[0-2]))?$/.test(x)||Number(x.split('.')[3].split('/')[0])>255))return 'Используйте только учебные адреса 192.0.2.0/24.';}
 const ids=tRoleIds(s),next=d.roles,changedRoles=JSON.stringify(ids)!==JSON.stringify(next);
 if(changedRoles&&(!tCanManageRoles(s)||!next.length||new Set(next).size!==next.length||next.some(id=>!tRole(id)||tRole(id).archived||(!ids.includes(id)&&(!tpCanAssign(tRole(id))||id==='warehouse'||id==='owner'&&!s.keys.length)))))return 'Выберите доступные роли.';
 if(!tCanEmail(d))v.way='Ключ';
 if(!['Ключ','Почта'].includes(v.way))return 'Выберите способ входа.';
 if(tHasRole(s,'warehouse')&&!['Москва','Дубай'].includes(v.city))return 'Выберите город.';
 const changes=Object.entries(v).filter(([k,value])=>JSON.stringify(s[k]??(k==='ips'?[]:''))!==JSON.stringify(value));
 if(changes.some(([k])=>!tCardCanEdit(s,k)&&!(k==='way'&&changedRoles)))return 'Одно из полей недоступно для редактирования.';
 if(changedRoles&&s.way==='Почта'&&v.way==='Ключ'&&!window.confirm('Назначение роли изменит способ входа: Почта → Ключ. '+tLoginImpactText(s)+' Сохранить изменения?'))return null;
 const before=tRoleNames(s),old=Object.fromEntries(changes.map(([k])=>[k,s[k]]));
 for(const [k,value] of changes)s[k]=value;
 if(changedRoles){if(tSupportFamily(s)&&tSupportFamily(d))s.supportFamily=true;tSetRoles(s,next);tStaffLog(s,next.length>ids.length?'Добавление роли':next.length<ids.length?'Удаление роли':'Изменение ролей','Роли',before,tRoleNames(s));}
 for(const [k,value] of changes)tStaffLog(s,'Изменение сотрудника',tCardLabels[k],k==='avatar'?(old[k]?'Фото':'—'):old[k],k==='avatar'?(value?(old[k]?'Фото заменено':'Фото добавлено'):'Фото удалено'):value);
 if(s.way==='Почта'&&TM.link?.id===s.id)TM.link=null;
 TM.cardDraft=tCardSnapshot(s);return '';
}
function tCardPencil(s,k){return tEditPencil('Изменить: '+tCardLabels[k],'card-edit',s.id+':'+k);}
function tEditPencil(label,action,id){
 return '<button type="button" class="tm-pencil" data-tact="'+esc(action)+'" data-tid="'+esc(id)+'" aria-label="'+esc(label)+'" title="'+esc(label)+'"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5 4 4M4 20l4.5-1 12-12a2.8 2.8 0 0 0-4-4l-12 12L4 20z"/></svg></button>';
}
function tCardInput(s,k,placeholder='',extra=''){const editable=tCardCanEdit(s,k);return '<input class="field tm-cardinput'+(['name','email'].includes(k)?'':' field-m')+'" id="tm-card-'+k+'" data-card-field="'+k+'" aria-label="'+esc(tCardLabels[k])+'" autocomplete="off" placeholder="'+esc(placeholder)+'" value="'+esc(s[k]||'')+'" '+extra+(editable?'':' disabled')+'>';}
function tCardField(s,k,placeholder,hint,extra=''){return '<div class="tm-cardfield"><div class="tm-cardfieldlabel"><label for="tm-card-'+k+'">'+esc(tCardLabels[k])+'</label>'+uiFieldHelp('tm-help-'+k,tCardLabels[k],hint)+'</div><div class="tm-cardfieldbody">'+tCardInput(s,k,placeholder,extra)+'</div></div>';}
function tCardSelect(s,k,choices){return '<div class="tm-cardfield"><label for="tm-card-'+k+'">'+esc(tCardLabels[k])+'</label><div class="tm-cardfieldbody"><select class="select field-m tm-cardinput" id="tm-card-'+k+'" data-card-field="'+k+'"'+(tCardCanEdit(s,k)?'':' disabled')+'>'+tOptions(choices,s[k])+'</select></div></div>';}
function tCardAddresses(s){return '<div class="tm-cardfield"><div class="tm-cardfieldlabel"><span>Адреса входа</span>'+uiFieldHelp('tm-help-ips','Адреса входа','Включите, чтобы сотрудник входил только из офиса или через VPN компании. Учебные IP-адреса через запятую.')+'</div><div class="tm-cardfieldbody"><label class="tm-addressswitch"><b id="tm-address-label">'+(s.restricted?'Только с указанных адресов':'С любого адреса')+'</b><input type="checkbox" role="switch" id="tm-card-restrict" aria-label="Ограничить адреса входа"'+(s.restricted?' checked':'')+(tCardCanEdit(s,'ips')?'':' disabled')+'><span class="tm-switchtrack" aria-hidden="true"></span></label><div id="tm-card-addresses"'+(s.restricted?'':' hidden')+'><input class="field field-m tm-cardinput" id="tm-card-ips" data-card-field="ipsText" aria-label="Разрешённые IP-адреса" placeholder="192.0.2.10, 192.0.2.20" value="'+esc(s.ipsText)+'"'+(tCardCanEdit(s,'ips')?'':' disabled')+'></div></div></div>';}
function tStaffRoleTags(s,readOnly=false){const ids=tRoleIds(s),can=!readOnly&&tCanManageRoles(s),replace=tSupportFamily(s);return '<section class="tm-staffroles" aria-label="Роли"><div class="tm-tags">'+ids.map(id=>'<span class="tm-tag tm-rolechip" data-staff-role="'+esc(id)+'"><button type="button" class="tm-rolechip-label tm-rolechip-link" data-tact="staff-role-view" data-tid="'+esc(id)+'" aria-haspopup="dialog" title="'+esc(tRole(id).name)+'">'+esc(tRole(id).name)+'</button>'+(can&&ids.length>1?tClose('staff-role-remove','Удалить роль '+tRole(id).name,s.id+':'+id,'tm-role-remove'):'')+'</span>').join('')+(can?tbtn('staff-role-picker',replace?'Изменить роль':'＋ Добавить роль',s.id,'btn quiet positive compact'):'')+'</div></section>';}
function tStaffRoleChoices(s){
 const ids=tRoleIds(s),replace=tSupportFamily(s);
 const roles=replace?tSupportChoices(s).map(([id])=>tRole(id)):tActiveRoles();
 return roles.filter(r=>r&&!ids.includes(r.id)).map(r=>{const disabled=!tpCanAssign(r)||r.id==='warehouse'||(r.id==='owner'&&!s.keys.length);return [r.id,r.name,disabled,tRoleOptionDescription(r,disabled)];});
}
function tStaffRoleBlock(s){
 if(!s.rolePickerOpen||!tCanManageRoles(s))return '';
 const replace=tSupportFamily(s),title=replace?'Изменить роль':'Добавить роль',choices=tStaffRoleChoices(s);
 const selected=choices.some(([id,,disabled])=>id===s.rolePickerValue&&!disabled)?s.rolePickerValue:'';
 return '<section class="tm-rolepicker-block" aria-labelledby="tm-rolepicker-title"><div class="tm-rolepicker-head"><h3 id="tm-rolepicker-title">'+title+'</h3>'+tClose('staff-role-cancel','Закрыть редактор роли',s.id)+'</div><select class="select" aria-label="'+title+'" id="tm-add-role">'+tOptions([['','Выберите роль',true],...choices],selected)+'</select><small>'+ (replace?'Выбранная роль заменит текущую. Для владельца нужен привязанный ключ.':'Права объединяются. Для владельца нужен ключ; складская роль назначается отдельно.')+'</small><p id="tm-roleerror" class="tm-error" role="alert"></p><div class="tm-cardactions">'+tbtn('staff-role-add',replace?'Изменить':'Добавить',s.id,'action btn go compact',!selected)+'</div></section>';
}
function tStaffRolePicker(s){if(!tCanManageRoles(s))return;const d=tCardState(s);d.rolePickerOpen=true;d.rolePickerValue='';d.keyPanel=null;d.keyConfirm=null;tStaffModal(s);modal.querySelector('.tm-staffcard').scrollTop=0;uiSelectFocus($('#tm-add-role'));}
function tApplyStaffRolePicker(d,id){if(!d.rolePickerOpen||!tStaffRoleChoices(d).some(([v,,disabled])=>v===id&&!disabled))return 'Выберите доступную роль.';const error=tSupportFamily(d)?tSupportRoleChange(d,id):tChangeStaffRole(d,id,true);if(!error){d.rolePickerOpen=false;d.rolePickerValue='';}return error;}
function tChangeStaffRole(s,id,add){if(!tCanManageRoles(s))return 'Изменение ролей недоступно.';const ids=tRoleIds(s),r=tRole(id);if(add){if(!r||r.archived||!tpCanAssign(r)||ids.includes(id)||id==='warehouse')return 'Выберите доступную роль.';if(id==='owner'&&!s.keys.length)return 'Сначала привяжите ключ.';}else if(!ids.includes(id)||ids.length<=1)return 'У сотрудника должна остаться хотя бы одна роль.';tSetRoles(s,add?[...ids,id]:ids.filter(x=>x!==id));if(!tCanEmail(s))s.way='Ключ';return '';}

function tCardChipRow(label,content,kind='',below=''){return '<div class="tm-cardfield tm-cardchiprow '+kind+'"'+(kind==='tm-loginrow'?' id="tm-staff-login" tabindex="-1"':'')+'><span>'+esc(label)+'</span><div class="tm-cardfieldbody">'+content+'</div>'+below+'</div>';}
function tStaffAccess(s){return tpStaffAccess(s);}

function tBrandChips(s,origin,all=false){
 const names=s.brands||[],visible=all?names:names.slice(0,2);
 if(!names.length)return '<span class="muted">—</span>';
 return '<div class="tm-tags tm-brandchips">'+visible.map(name=>{const i=D.brands.findIndex(b=>b.name===name);return i<0?'<span class="tm-tag">'+esc(name)+'</span>':'<a class="tm-tag tm-brandlink" href="#white-label-'+i+'" data-brand-link="'+i+'" title="'+esc('White Label: '+name)+'">'+esc(name)+'</a>';}).join('')+(!all&&names.length>2?tbtn('led','+'+(names.length-2),s.id+':'+origin,'tm-tag tm-brandmore'):'')+'</div>';
}
function tKeyInvite(s){
 return TM.link?.id===s.id&&!s.disabled?'<div class="tm-cardinvite"><small>Учебный код приглашения</small><div class="tm-inline"><input class="field" readonly id="tm-link" aria-label="Учебный код" value="'+esc(TM.link.value)+'">'+tbtn('copy','Скопировать',s.id)+'</div><small>Код не открывает кабинет и не привязывает устройство.</small></div>':'';
}
function tKeyDevice(s,k){
 const info=D.keyDevices?.[s.id]?.[k]||{browser:'Не указан',bound:'—',last:'—'};
 const phone=/iphone|android|телефон/i.test(k);
 const icon=phone?'<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>':'<rect x="4" y="4" width="16" height="12" rx="2"/><path d="M2 20h20"/>';
 return '<span class="demo-icon tm-deviceicon"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icon+'</svg></span><div class="stack tm-keyinfo"><b>'+esc(k)+' · '+esc(info.browser)+'</b><small>Привязан: '+esc(info.bound)+' · Последний вход: '+esc(info.last)+'</small></div>';
}
function tKeyRevokeButton(s,i){return '<button type="button" class="btn quiet negative ico tm-keyrevoke" data-tact="key-remove" data-tid="'+esc(s.id+':'+i)+'">'+uiTrashIcon()+'Отозвать</button>';}
function tKeyNotes(){return '<div class="tm-keynotes"><p class="tm-keynote">Потерян телефон или ноутбук — отзовите его ключ: войти им станет нельзя сразу.</p><p class="tm-keynote">Ключ из Связки iCloud или менеджера паролей Google живёт сразу на всех устройствах сотрудника: отозвали — вход закрыт на всех.</p></div>';}
function tKeyRow(s,i,canKeys){return '<div class="tm-keyrow tm-keydevice">'+tKeyDevice(s,s.keys[i])+(canKeys?tKeyRevokeButton(s,i):'')+'</div>';}
function tKeysModal(s){
 if(!s)return;const d=tCardState(s);d.rolePickerOpen=false;d.keyPanel=s.keys.length?0:null;d.keyConfirm=null;tStaffModal(s);tFocusKeyPanel();
}
function tFocusKeyPanel(){const trigger=modal.querySelector('.tm-key-accordion [aria-expanded="true"]')||modal.querySelector('.tm-key-accordion .tp-expand')||modal.querySelector('#tm-staff-login');trigger?.scrollIntoView({block:'nearest'});trigger?.focus({preventScroll:true});}
function tStaffKeyBlock(d,s){
 const canKeys=!s.self&&!s.disabled&&s.way==='Ключ';
 const rows=s.keys.map((k,i)=>{
  const open=d.keyPanel===i,panelId='tm-key-content-'+i,title='Ключ '+(i+1),confirm=open&&d.keyConfirm===i&&canKeys;
  const body=confirm?'<p>Отозвать тестовое устройство «'+esc(k)+'»?</p><div class="tm-cardactions">'+tbtn('key-cancel-revoke','Отмена',s.id)+tbtn('key-revoke','Отозвать',s.id+':'+i,'action')+'</div>':tKeyRow(s,i,canKeys)+tKeyNotes();
  return '<div class="tp-section tm-key-section"><button type="button" class="tp-expand tm-key-expand" data-tact="key-detail" data-tid="'+esc(s.id+':'+i)+'" aria-expanded="'+open+'" aria-controls="'+panelId+'"><span class="tp-section-title">'+esc(title)+'</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><div class="tm-key-content" id="'+panelId+'"'+(open?'':' hidden')+'>'+(open?body:'')+'</div></div>';
 }).join('');
 return '<div class="tm-key-accordion">'+(rows||'<p class="tm-cardempty muted">Нет привязанных ключей</p>')+(canKeys&&s.keys.length?'<div class="tm-cardactions tm-key-add">'+tbtn('key-invite','＋ Добавить ключ',s.id,'btn quiet positive compact')+'</div>':'')+tKeyInvite(s)+'</div>';
}
function tStaffAvatar(s,readOnly=false){const editable=!readOnly&&tCardCanEdit(s,'avatar');return '<div class="tm-avatarblock">'+(editable?'<button type="button" class="tm-avatarbutton" data-tact="avatar-pick" data-tid="'+esc(s.id)+'" aria-label="'+(s.avatar?'Заменить фото':'Загрузить фото')+'" title="'+(s.avatar?'Заменить фото':'Загрузить фото')+'">'+uiAvatar(s.name||s.email,s.avatar,'lg')+'<span class="tm-avatarcamera"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h4l2-3h4l2 3h4v13H4z"/><circle cx="12" cy="13" r="3"/></svg></span></button><input type="file" id="tm-avatar-file" accept="image/jpeg,image/png,image/webp" aria-label="Фотография сотрудника" hidden>'+(s.avatar?tbtn('avatar-remove','Удалить фото',s.id,'btn quiet compact tm-avatarremove'):''):uiAvatar(s.name||s.email,s.avatar,'lg'))+'</div>';}
async function tReadAvatar(file){if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024)throw Error('Выберите JPEG, PNG или WebP до 8 МБ.');const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Не удалось прочитать фото.'));reader.readAsDataURL(file);});const img=await new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Не удалось открыть изображение.'));image.src=data;});if(!img.naturalWidth||!img.naturalHeight)throw Error('Не удалось открыть изображение.');const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d'),side=Math.min(img.naturalWidth,img.naturalHeight);ctx.fillStyle='#ffffff';ctx.fillRect(0,0,256,256);ctx.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,256,256);const result=canvas.toDataURL('image/jpeg',.82);if(!uiAvatarPhoto(result))throw Error('Не удалось подготовить фото.');return result;}
async function tHandleAvatar(input){const d=TM.cardDraft,s=d&&tPerson(d.id),file=input.files?.[0];if(!s||!file||!tCardCanEdit(s,'avatar'))return;const ticket={};TM.avatarTicket=ticket;try{const data=await tReadAvatar(file);if(TM.avatarTicket!==ticket||TM.cardDraft!==d||!modal.open||!modal.querySelector('.tm-staffcard'))return;d.avatar=data;tStaffModal(s);}catch(e){if(TM.avatarTicket===ticket&&TM.cardDraft===d){const error=$('#tm-carderror');if(error){error.textContent=e.message;error.scrollIntoView({block:'nearest'});}else notify(e.message);}}finally{input.value='';}}
function tKeyDetail(s,i){if(!s||!Number.isInteger(i)||s.keys[i]===undefined)return;const d=tCardState(s),wasOpen=d.keyPanel===i;d.rolePickerOpen=false;d.keyPanel=wasOpen?null:i;d.keyConfirm=null;tStaffModal(s);modal.querySelector('[data-tact="key-detail"][data-tid="'+s.id+':'+i+'"]')?.focus({preventScroll:true});}
function tStaffLogin(s,saved,loginActions,invite){
 const editable=tCardCanEdit(s,'way'),same=s.way===saved.way;
 const method=tCardSegment(s,'Способ входа','support-way',[['Ключ','Ключ',!editable],['Почта','Почта',!editable]],s.way);
 const extra=!same?'<small>Сохраните изменения способа входа.</small>':(s.way==='Почта'?'<small>Входит по коду из письма</small>':'')+(loginActions?'<div class="tm-cardactions">'+loginActions+'</div>':'')+invite;
 const keyBlock=s.way==='Ключ'&&same?tStaffKeyBlock(s,saved):'';return tCardChipRow('Способ входа',method+extra,'tm-loginrow',keyBlock);
}
function tStaffCard(s,editing=''){
 const saved=tPerson(s.id)||s,canKeys=!saved.self&&!saved.disabled&&saved.way==='Ключ';
 const invite='';
 const loginActions=!saved.self&&!saved.disabled&&saved.way==='Почта'?tbtn('guide',saved.sent?'Письмо ещё раз':'Письмо со входом',s.id):canKeys&&!saved.keys.length?tbtn('invite','Ссылка на ключ',s.id):'';
 const brands=s.brands?.length?tBrandChips(s,'card',true):'<p class="tm-cardempty">Нет закреплённых брендов</p>';
 return '<div class="tm-staffcard">'+tStaffRoleBlock(s)+'<div class="tm-staff-summary">'+
 tStaffAccess(s)+
 tCardField(s,'telegramId','Не задан','Учебный бот сотрудников допускает только этот номер. Свой номер сотрудник может узнать командой /start. Пустое поле — бот не допускает сотрудника.','inputmode="numeric"')+
 tCardField(s,'telegram','@username','Бренды увидят Telegram сотрудника в своей «Команде» рядом с именем и почтой: @name или ссылка t.me/name.')+
 (tHasRole(s,'warehouse')?tCardSelect(s,'city',[['Москва','Москва'],['Дубай','Дубай']]):'')+
 tCardAddresses(s)+
 tStaffLogin(s,saved,loginActions,invite)+
 tCardChipRow('Бренды',brands,'tm-brandsrow')+'</div>'+tStaffHistoryLinks(saved)+'<p id="tm-carderror" class="tm-error" role="alert"></p></div>';
}
function tStaffEmailDisplay(s){return /^[^\s@]+@example\.invalid$/i.test(s.email)?'<a class="tm-cardemail" href="mailto:'+esc(s.email)+'" title="Написать письмо"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg><span>'+esc(s.email)+'</span></a>':'<span class="tm-cardemail">'+esc(s.email||'—')+'</span>';}
// Restore the read-only appearance without rebuilding the drawer or committing the draft.
function tHeaderEditor(input){return !!input&&input.matches('.tm-cardtitle.is-editing > #tm-card-name,.tm-cardemailrow.is-editing > #tm-card-email,.tm-cardtitle.is-editing > #tm-role-name');}
function tFinishHeaderEdit(input){
 if(!input?.isConnected||!tHeaderEditor(input)||!modal.open)return;
 if(input.id==='tm-role-name'){
  if(!TM.roleDraft)return;
  TM.roleDraft.rname=input.value;tRoleUpdate();
  const row=input.parentElement,title=row.querySelector('h2');
  row.classList.remove('is-editing');title.textContent=TM.roleDraft.rname||'Не задано';title.classList.remove('tm-card-heading-hidden');
  input.insertAdjacentHTML('beforebegin',tEditPencil('Изменить: название роли','role-name-edit',TM.roleEdit));input.remove();return;
 }
 if(!TM.cardDraft)return;
 const d=TM.cardDraft,k=input.dataset.cardField,row=input.parentElement;
 if(d[k]!==input.value){d[k]=input.value;tCardUpdate();}
 row.classList.remove('is-editing');
 if(k==='name'){
  const title=row.querySelector('h2');title.textContent=d.name||'Не задано';title.classList.remove('tm-card-heading-hidden');
  input.insertAdjacentHTML('beforebegin',tCardPencil(d,'name'));input.remove();
 }else{
  input.insertAdjacentHTML('beforebegin',tStaffEmailDisplay(d)+tCardPencil(d,'email'));input.remove();
 }
}
// Defer pointer-driven collapse until after the click: a shorter header must not move
// a button out from under the pointer between pointerdown and click.
let tHeaderPointer=null;
document.addEventListener('pointerdown',e=>{
 const input=modal.querySelector('.tm-cardtitle.is-editing > #tm-card-name,.tm-cardemailrow.is-editing > #tm-card-email,.tm-cardtitle.is-editing > #tm-role-name');
 tHeaderPointer=input&&!input.contains(e.target)?{input,id:e.pointerId}:null;
},true);
document.addEventListener('focusout',e=>{
 if(!tHeaderEditor(e.target)||tHeaderPointer?.input===e.target)return;
 tFinishHeaderEdit(e.target);
});
function tEndHeaderPointer(e){
 const pending=tHeaderPointer;if(!pending||pending.id!==e.pointerId)return;
 setTimeout(()=>{if(tHeaderPointer!==pending)return;tHeaderPointer=null;if(e.type!=='pointercancel'||document.activeElement!==pending.input)tFinishHeaderEdit(pending.input);},0);
}
document.addEventListener('pointerup',tEndHeaderPointer,true);
document.addEventListener('pointercancel',tEndHeaderPointer,true);

function tStaffHeader(s,editing='',readOnly=false){
 const saved=tPerson(s.id),status=s.disabled?badge('Отключён'):tNeedsAction(saved)?'<button type="button" class="status warn tm-card-issue" data-tact="staff-needed-action" data-tid="'+esc(s.id)+'" aria-controls="tm-staff-login" title="Не привязан ключ. Перейти к способу входа">Нужно действие</button>':'';
 const pencil=k=>!readOnly&&tCardCanEdit(s,k)?tCardPencil(s,k):'';
 const email=tStaffEmailDisplay(s);
 const nameEditing=editing==='name'&&!readOnly,emailEditing=editing==='email'&&!readOnly;
 return '<div class="tm-cardhead">'+tStaffAvatar(s,readOnly)+'<div class="tm-cardtitle'+(nameEditing?' is-editing':'')+'"><h2 id="demo-modal-title"'+(nameEditing?' class="tm-card-heading-hidden"':'')+'>'+esc(s.name||'Не задано')+'</h2>'+
 (nameEditing?tCardInput(s,'name','Имя','maxlength="60"'):pencil('name'))+status+'</div>'+
 '<div class="tm-cardemailrow'+(emailEditing?' is-editing':'')+'">'+(emailEditing?tCardInput(s,'email','name@example.invalid','type="email"'):email+pencil('email'))+'</div>'+
 tStaffRoleTags(s,readOnly)+'</div>';
}
function tStaffModal(s,editing=''){
 const d=tCardState(s),canEdit=tCanManageRoles(s);
 show(s.name||s.email,tStaffCard(d,editing),null,(canEdit?'<button type="button" class="btn quiet negative ico tm-card-disable" data-tact="disable" data-tid="'+esc(s.id)+'">'+uiTrashIcon()+'Отключить</button>':'')+(s.disabled?tbtn('restore','Вернуть',s.id,'action'):'')+'<button type="button" class="action tm-card-saveall" data-tact="card-save-all" data-tid="'+esc(s.id)+'"'+(tCardDirty()?'':' hidden')+'>Сохранить</button>',tStaffHeader(d,editing)+tRoleBackButton(),false);
 if(editing)$('#tm-card-'+editing)?.focus({preventScroll:true});
}
document.addEventListener('close',e=>{if(e.target.id==='modal'&&!e.target.open){TM.cardDraft=null;TM.avatarTicket=null;TM.cardTrail=[];}},true);

function tBrandsModal(s,origin='row'){
 if(!s?.brands?.length)return;
 show('Бренды сотрудника','<p class="tm-cardempty">'+esc(s.name||s.email)+'</p>'+tBrandChips(s,origin,true),null,origin==='card'?tbtn('staff-card','К сотруднику',s.id):'');
}
function tForm(add){const d=TM.draft;const own=[...TROLES.filter(r=>!r.archived).map(r=>[r.id,r.name,!tpCanAssign(r),tRoleOptionDescription(r,!tpCanAssign(r))]),...TRSYS.map(r=>{const disabled=!tpCanAssign(r)||(r.id==='owner'&&(add||!d.keys?.length));return [r.id,r.name,disabled,tRoleOptionDescription(r,disabled)];}),['new','Новая роль',false,'Настроить отдельный набор разрешений']];
 const support=['support','lead'].includes(d.role);
 const levels=d.role==='new'?tRoleFields(d):'';
 return '<div class="'+(add?'block tm-add':'tm-edit')+'">'+(add?'<div class="bh"><h2>Новый сотрудник</h2><span class="sp"></span><span class="note">Демонстрационное добавление</span></div>':'')+
 tGroup('Контакты')+tRow('Имя',tInput('name','Имя',d.name))+tRow('Должность',tInput('job','Должность',d.job||''))+tRow('Почта',add?tInput('email','Почта',d.email,'email'):'<span>'+esc(d.email)+'</span>')+(d.role==='manager'?tRow('Telegram',tInput('telegram','Telegram',d.telegram||'')):'')+
 tGroup('Доступ')+tRow('Роль','<select class="select tm-input" data-tfield="role" aria-label="Роль">'+tOptions(own,d.role)+'</select>')+
 (d.role==='warehouse'?tRow('Город склада','<select class="select" data-tfield="city" aria-label="Город склада">'+tOptions([['Москва','Москва'],['Дубай','Дубай']],d.city||'Москва')+'</select>'):'')+levels+
 tRow('Вход',support?uiCompactRadioGroup('Способ входа',['Ключ','Почта'].map(v=>[v,v,false,'data-tact="way" data-tid="'+esc(v)+'"']),d.way):'<span>только ключ</span>')+
 tRow('Адреса входа','<label class="tm-check"><input type="checkbox" data-tfield="restricted" '+(d.restricted?'checked':'')+'> Только с указанных адресов</label>'+(d.restricted?'<div class="stack">'+d.ips.map((v,i)=>'<div class="tm-inline">'+tInput('ip:'+i,'Тестовый IP '+(i+1),v)+tClose('iprm','Удалить IP '+(i+1),String(i))+'</div>').join('')+tbtn('ipadd','Добавить IP')+'<small>Используйте только учебные адреса, например 192.0.2.10.</small></div>':''))+
 tErr()+'<div class="tm-actions"><small>Изменения действуют только в демо.</small>'+(!add?tbtn('disable','Отключить',TM.edit):'')+tbtn('cancel','Отмена')+tbtn('save',add?'Добавить сотрудника':'Сохранить','','action')+'</div></div>';}
function tAccessLevels(d,catalog=false){const edit=d.levels?.[1]==='Правка';return '<div class="tm-levels">'+TSECS.map((sec,i)=>'<div class="tm-level"><span>'+esc(sec)+'</span>'+tRoleLevelControl(d,i,catalog)+'</div>').join('')+((edit||catalog)?'<div class="tm-extra"'+(edit?'':' hidden')+'><small>Дополнительные права в разделе «Клиенты»</small>'+TEXTRAS.map(x=>'<label class="tm-check"><input type="checkbox" '+(catalog?'data-ds-extra':'data-textra')+'="'+esc(x)+'" '+((d.extras||[]).includes(x)?'checked':'')+'>'+esc(x)+'</label>').join('')+'</div>':'')+'</div>';}
function tRoleFields(d,drawer=false){tpDraft(d);const name=tInput('rname','Название роли',d.rname||''),levels=tpEditor(d);return drawer?'<h3>Название роли</h3>'+name+'<h3>Разрешения</h3>'+levels:tRow('Название роли',name)+tRow('Разрешения',levels);}

function tActiveRoles(){return [...TRSYS,...TROLES.filter(r=>!r.archived)];}
function tRoleSections(r){return tpLabels(r);}
function tRoleSummary(r){return r.description||tRoleSections(r).join(', ')||'Нет настроенных разделов';}
function tSpecialRoleNote(r){return (r.specialSections?.length||r.extras?.length)?'<div class="tm-role-special"><h3>Дополнительные возможности</h3><div class="tm-tags">'+[...(r.specialSections||[]),...(r.extras||[])].map(x=>'<span class="tm-tag">'+esc(x)+'</span>').join('')+'</div><small>Для этих возможностей отдельный уровень в матрице не указан.</small></div>':'';}
function tRoleModified(r){return tpHistory(r)[0]?.time||'—';}
function tRoleDate(r){const entry=tpHistory(r)[0];return entry?tLogTime(entry):0;}
function tRoleSnapshot(r){return tpSnapshot(r);}
function tRoleDirty(){return tpDirty(tRole(TM.roleEdit),TM.roleDraft);}
function tRoleUpdate(){const save=modal.querySelector('[data-tact="save-role"]');if(save)save.hidden=TM.roleEdit!=='new'&&!tRoleDirty();const error=modal.querySelector('#tm-error');if(error)error.textContent='';}
function tRoleCardRow(label,content,labelAction=''){return '<div class="tm-cardfield tm-cardchiprow" role="row"><span role="rowheader">'+(labelAction||esc(label))+'</span><div class="tm-cardfieldbody" role="cell">'+content+'</div></div>';}
function tRoleTable(title,rows,extra='',secondary=false,help=''){return '<section class="tm-staff-summary'+(secondary?' tm-card-history':'')+'"><h3'+(help?' class="tm-role-helpheading"':'')+'>'+esc(title)+(help?' '+help:'')+'</h3><div role="table" aria-label="'+esc(title)+'">'+rows+'</div>'+extra+'</section>';}
document.addEventListener('click',e=>{const button=e.target.closest('.tm-rolecard .ui-helpbutton[aria-describedby="tm-help-role-permissions"]');if(button){button.closest('.ui-fieldhelp').classList.remove('is-dismissed');button.focus({preventScroll:true});}});
function tRoleLevelAllowed(i,k){return k!==2||[1,3,4].includes(i);}
function tRoleLevelControl(d,i,catalog=false){const selected=d.levels?.[i]||'—';return uiCompactRadioGroup(TSECS[i],TLEVEL.flatMap((v,k)=>!tRoleLevelAllowed(i,k)&&v!==selected?[]:[[v,k===0?'Нет':v,false,(k===0?'aria-label="Нет доступа" ':'')+(catalog?'data-ds="access-level" data-ds-section="'+i+'" data-ds-level="'+k+'"':'data-tact="level" data-tid="'+i+':'+k+'"')]]),selected,'tm-cardseg');}
function tRoleBody(r){return tpRoleBody(r);}
function tRoleHeader(r,editing=false){const name=r.system?r.name:TM.roleDraft.rname;return '<div class="tm-cardtitle'+(editing?' is-editing':'')+'"><h2 id="demo-modal-title"'+(editing?' class="tm-card-heading-hidden"':'')+'>'+esc(name||'Не задано')+'</h2>'+(r.system?'<span class="status tm-role-system-tag">Встроенная'+uiFieldHelp('tm-help-system-role','Встроенная роль','Изменить роль нельзя.')+'</span>':editing?'<input class="field tm-cardinput" id="tm-role-name" data-tfield="rname" aria-label="Название роли" autocomplete="off" value="'+esc(name)+'">':(tpActorKey()?tEditPencil('Изменить: название роли','role-name-edit',r.id):''))+'</div>';}
function tRoleBackButton(){const from=TM.cardTrail.at(-1);if(!from)return '';const label=from.kind==='staff'?'Назад к сотруднику':'Назад к роли';return '<button type="button" class="icon-close tm-role-back" data-tact="staff-role-back" aria-label="'+label+'" title="'+label+'"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7M5 12h14"/></svg></button>'; }
function tRoleModal(r,editing=false){if(!r||r.archived)return;TM.roleView=r.id;if(TM.roleEdit!==r.id||!TM.roleDraft){TM.roleEdit=r.id;TM.roleDraft=tRoleSnapshot(r);}show(r.system?r.name:TM.roleDraft.rname||'Не задано','<div class="tm-staffcard tm-rolecard">'+tRoleBody(r)+'</div>',null,(tpActorKey()?tbtn('tp-copy','Создать копию',r.id):'')+(!r.system&&tpActorKey()&&!tUsed(r.id)?tbtn('archive','В архив',r.id):'')+((!r.system&&tpActorKey()||tpCanManageMembers(r))?'<button type="button" class="action tm-card-saveall" data-tact="save-role"'+(tRoleDirty()?'':' hidden')+'>Сохранить</button>':''),tRoleHeader(r,editing)+tRoleBackButton(),false);if(editing)$('#tm-role-name')?.focus({preventScroll:true});}
function tNewRoleModal(){if(tpActorKey())tpShowNew();else notify("Для создания роли нужен вход ключом.");}
function tFocusPermissionSection(id,selector){
 const body=modal.querySelector(selector),section=body&&[...body.querySelectorAll('[data-tp-section]')].find(el=>el.dataset.tpSection===id);
 if(!section)return;
 const trigger=section.querySelector('[data-tp-expand]');
 trigger?.focus({preventScroll:true});
 body.scrollTop+=section.getBoundingClientRect().top-body.getBoundingClientRect().top-12;
}
function tRoleEditModal(){const r=TM.roleEdit==='new'?{id:'new'}:tRole(TM.roleEdit),body=modal.querySelector('.tm-rolecard');if(!r||!TM.roleDraft||!body)return;body.innerHTML=tRoleBody(r);tRoleUpdate();}
document.addEventListener('close',e=>{if(e.target.id==='modal'&&!e.target.open&&TM.roleView){const id=TM.roleView,section=TM.roleEntrySection;TM.roleView=null;TM.roleEdit=null;TM.roleDraft=null;TM.roleEntrySection='';const direct=section&&document.querySelector('button[data-tact="role-permission-view"][data-tid="'+id+':'+section+'"]');(direct||document.querySelector(id==='new'?'[data-tact="new-role"]':'[data-tact="role-view"][data-tid="'+id+'"]'))?.focus({preventScroll:true});}},true);
function tSortButton(key,label,kind){const sort=kind==='log'?TJ.sort:kind==='staff'?TM.staffSort:TM.roleSort,active=sort.key===key;return '<button type="button" class="tm-sort'+(active?' on':'')+'" data-tact="'+kind+'-sort" data-tid="'+key+'" aria-label="'+esc(label+(active?(sort.dir===1?', по возрастанию':', по убыванию'):', сортировать'))+'">'+esc(label)+'<span aria-hidden="true">'+(active?(sort.dir===1?'↑':'↓'):'↕')+'</span></button>';}
function tSorted(rows,sort,value){return [...rows].sort((a,b)=>{const x=value(a,sort.key),y=value(b,sort.key);return sort.dir*(typeof x==='number'&&typeof y==='number'?x-y:String(x??'').localeCompare(String(y??''),'ru',{numeric:true,sensitivity:'base'}));});}
function tRoles(){
 const columns=[['name','Роль'],...TSECS.map((label,i)=>['level'+i,label]),['count','Людей'],['changed','Изменения']];
 const order=(r,k)=>{const sec=tpSection(TSECS[Number(k.slice(5))]);return sec?tpState(sec,tpIds(r)).count:0;};
 const rows=tSorted(tActiveRoles(),TM.roleSort,(r,k)=>k.startsWith('level')?order(r,k):({name:r.name,count:tCount(r.id),changed:tRoleDate(r)})[k]);
 return '<section class="block tm-roles"><div class="table-scroll"><table class="demo-table tm-rolelist"><thead><tr>'+columns.map(([key,label])=>'<th aria-sort="'+(TM.roleSort.key===key?(TM.roleSort.dir===1?'ascending':'descending'):'none')+'">'+tSortButton(key,label,'role')+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr data-trole="'+esc(r.id)+'"><td><button type="button" class="tm-role-name" data-tact="role-view" data-tid="'+esc(r.id)+'" aria-haspopup="dialog"><b>'+esc(r.name)+'</b></button>'+(r.system?'<small class="tm-system">Встроенная</small>':'')+'</td>'+TSECS.map(name=>{const summary=tpSummaryCell(r,name),section=tpSection(name);if(!section)return '<td class="tm-role-level">'+esc(summary)+'</td>';const id=esc(r.id+':'+section.id),label=esc(r.name+' — '+name+': '+summary);return '<td class="tm-role-level" data-tact="role-permission-view" data-tid="'+id+'"><button type="button" class="tm-role-permission-link" data-tact="role-permission-view" data-tid="'+id+'" aria-haspopup="dialog" aria-label="'+label+'" title="'+label+'">'+esc(summary)+'</button></td>';}).join('')+'<td>'+tCount(r.id)+'</td><td><div class="tm-role-date">'+uiTableDateTime(tRoleModified(r))+'</div></td></tr>').join('')+'</tbody></table></div></section>';
}
function tCanRestoreRole(r){return !!r&&!r.system&&r.archived&&!tUsed(r.id)&&tpCanAssign({...r,archived:false});}
function tRoleArchive(){const rows=TROLES.filter(r=>r.archived).slice().sort((a,b)=>(b.archivedAt||0)-(a.archivedAt||0)||a.name.localeCompare(b.name,'ru'));const date=r=>r.archivedAt?new Date(r.archivedAt).toLocaleString('ru-RU',{timeZone:'Asia/Dubai'}):tRoleModified(r);show('Архив',rows.length?table(['Роль','Дата архивации',''],rows.map(r=>tr([esc(r.name),uiTableDateTime(date(r)),tbtn('role-restore','Восстановить',r.id,'btn quiet positive compact',!tCanRestoreRole(r))])))+tErr():'<div class="tm-cardempty">В архиве пока нет ролей</div>',null,'','',false);}
function tRestoreRole(r){if(!tCanRestoreRole(r))return;if(tActiveRoles().some(x=>x.name.trim().toLowerCase()===r.name.trim().toLowerCase())){tError('Уже есть активная роль с таким названием. Переименуйте её перед восстановлением.');return;}if(!window.confirm('Восстановить роль «'+r.name+'»? Она снова будет доступна для назначения.'))return;r.archived=false;delete r.archivedAt;tLog('Изменение роли',r.name,'Восстановлена из архива',{roleId:r.id,field:'Статус роли',before:'В архиве',after:'Активна',rights:true});tRefresh();tRoleArchive();notify('Роль восстановлена');}
function tCompareRows(a,b){return tpCompareRows(a,b);}
function tCompareOptions(other,current){return tOptions(tActiveRoles().filter(r=>r.id!==other).map(r=>[r.id,r.name,false,tRoleOptionDescription(r)]),current);}
function tCompare(){const rs=tActiveRoles();if(rs.length<2){notify('Для сравнения нужны две роли');return;}const a=rs[0].id,b=rs[1].id;TM.comparePair=[a,b];show('Сравнить роли','<div class="tm-compare-select"><select id="tm-compare-a" class="select" aria-label="Первая роль">'+tCompareOptions(b,a)+'</select><select id="tm-compare-b" class="select" aria-label="Вторая роль">'+tCompareOptions(a,b)+'</select></div><div id="tm-compare-body" class="table-scroll">'+tCompareRows(rs[0],rs[1])+'</div><small>Сравнение отдельных демонстрационных разрешений.</small>');}
function tCompareChanged(){const a=$('#tm-compare-a'),b=$('#tm-compare-b'),active=tActiveRoles().map(r=>r.id),only=!!$('#tp-differences')?.checked;if(!a||!b)return;let pair=[a.value,b.value];if(pair[0]===pair[1]||pair.some(id=>!active.includes(id)))pair=TM.comparePair;if(!pair||pair[0]===pair[1]||pair.some(id=>!active.includes(id)))return;TM.comparePair=pair;a.innerHTML=tCompareOptions(pair[1],pair[0]);b.innerHTML=tCompareOptions(pair[0],pair[1]);uiSelectSync(a);uiSelectSync(b);$('#tm-compare-body').innerHTML=tCompareRows(tRole(pair[0]),tRole(pair[1]));$('#tp-differences').checked=only;tpCompareFilter(only);}

function tNeedsAction(s){return !s.disabled&&s.way==='Ключ'&&!s.keys.length;}
function tJob(s){return s.job||'';}
function tSeedJobs(){const jobs={s1:'Руководитель',s2:'Менеджер',s3:'Администратор',s4:'Старший смены',s5:'Специалист поддержки',s6:'Тестировщик',s7:'Аналитик',s8:'Специалист',s9:'Оператор'};D.team.forEach(s=>{if(s.job===undefined)s.job=jobs[s.id]||'';});}
function tBlankFilters(){return {job:[],role:[],section:[],way:[],brands:[]};}
function tCopyFilters(f){return Object.fromEntries(Object.entries(f).map(([k,v])=>[k,[...v]]));}
function tStaffMatches(s,filters=TM.filters){if(Boolean(s.disabled)!==TM.off)return false;if(TM.needs&&!tNeedsAction(s))return false;const r=tEffectiveRole(s);const matches=(k,values)=>!filters[k].length||filters[k].some(v=>values.includes(v));return matches('job',[tJob(s)])&&matches('role',tRoleIds(s))&&matches('way',[s.way])&&matches('section',tRoleSections(r))&&matches('brands',[s.brands?.length?'yes':'no'])&&[s.name,s.email,tJob(s)].join(' ').toLowerCase().includes(TM.staffQuery.trim().toLowerCase());}
function tFilterDefs(){if(TM.tab==='log')return tLogDefs();return [['job','Должность',[...new Set(D.team.map(tJob).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru')).map(v=>[v,v])],['role','Роль',tActiveRoles().map(r=>[r.id,r.name])],['section','Доступ к разделу',[...new Set([...TP_SECTIONS.map(s=>s.name),...tActiveRoles().flatMap(tpLegacy)])].map(v=>[v,v])],['way','Способ входа',['Ключ','Почта','Telegram'].map(v=>[v,v])],['brands','Бренды',[['yes','Есть бренды'],['no','Нет брендов']]]];}
function tFilterCount(f){return Object.values(f).reduce((n,v)=>n+v.length,0);}
function tFilterId(k,v){return k+':'+v;}
function tFilterParts(id){const i=id.indexOf(':');return [id.slice(0,i),id.slice(i+1)];}
function tClearAll(action,cls,hidden=false){return '<button type="button" class="btn quiet tm-clearall '+cls+'" data-tact="'+action+'"'+(hidden?' hidden':'')+'>'+uiTrashIcon()+'Очистить всё</button>';}
function tQuickFilter(action,label,count,active,marker=''){return '<div class="tm-needs-group"><button type="button" class="secondary tm-needs'+(active?' on':'')+'" data-tact="'+action+'" aria-pressed="'+active+'"'+(active?' aria-label="'+esc(label+' · '+count+' — сбросить фильтр')+'"':'')+'>'+marker+esc(label)+' · '+count+(active?'<span class="tm-quick-x" aria-hidden="true">'+uiCloseIcon()+'</span>':'')+'</button></div>';}
function tFilterApplied(){return TM.tab==='log'?TJ.filters:TM.filters;}
function tFilterEmpty(){return TM.tab==='log'?tBlankLogFilters():tBlankFilters();}
function tFilterResultCount(){return TM.tab==='log'?TLOG.filter(x=>tLogMatches(x,TM.filterDraft,TJ.draftScope)).length:D.team.filter(s=>tStaffMatches(s,TM.filterDraft)).length;}
function tEmployeePickerIds(mode){return mode==='role'?(TM.roleDraft?.employeeIds||[]):TM.filterDraft.employee;}
function tEmployeePickerActive(mode){return mode==='role'?!!TM.roleDraft&&modal.open&&!!modal.querySelector('#tm-roleemployee-q')&&tpCanManageMembers(tRole(TM.roleEdit)):TM.filterOpen&&TM.tab==='log';}
function tEmployeePickerChips(mode){const r=mode==='role'?tRole(TM.roleEdit):null;return tEmployeePickerIds(mode).map(id=>{const person=tPerson(id),name=person?.name||id,canRemove=mode!=='role'||!tpMemberIds(r).includes(id)||tpCanRemoveMember(person,r);return '<span class="tm-tag tm-rolechip"><span class="tm-rolechip-label">'+esc(name)+'</span>'+(canRemove?tClose(mode+'-draft-remove','Удалить '+name,id,'tm-role-remove'):'')+'</span>';}).join('');}
function tLogEmployeeChips(){return tEmployeePickerChips('log');}
function tEmployeePickerField(mode){const prefix='tm-'+mode+'employee';return '<div class="tm-logemployee tm-employee-picker">'+(mode==='log'?'<div class="tm-logscope-wrap">'+tLogScopeControls()+'</div>':'')+'<div class="tm-logemployee-chips tm-tags" id="'+prefix+'-chips">'+tEmployeePickerChips(mode)+'</div><div class="tm-logemployee-search"><input class="field" type="search" id="'+prefix+'-q" role="combobox" aria-label="'+(mode==='role'?'Добавить сотрудников':'Поиск сотрудника')+'" aria-autocomplete="list" aria-controls="'+prefix+'-results" aria-expanded="false" autocomplete="off" placeholder="'+(mode==='role'?'Добавить сотрудников':'Имя или почта сотрудника')+'"><div class="tm-logemployee-results" id="'+prefix+'-results" role="listbox" aria-label="Найденные сотрудники" hidden></div></div>'+(mode==='role'?'<small id="tm-roleemployee-warning"'+(tEmployeePickerIds(mode).some(id=>!tpMemberIds(tRole(TM.roleEdit)).includes(id)&&tPerson(id)?.way==='Почта')?'':' hidden')+'>Для выбранных сотрудников со входом по почте потребуется вход по ключу.</small>':'')+'</div>';}
function tLogEmployeeField(){return tEmployeePickerField('log');}
function tEmployeePickerResults(mode){const prefix='tm-'+mode+'employee',input=$('#'+prefix+'-q'),list=$('#'+prefix+'-results');if(!input||!list)return;const q=input.value.trim().toLowerCase();input.removeAttribute('aria-activedescendant');list.hidden=!q;input.setAttribute('aria-expanded',String(!!q));if(!q){list.innerHTML='';return;}const matches=D.team.filter(s=>(mode!=='role'||tpCanAddMember(s,tRole(TM.roleEdit)))&&!tEmployeePickerIds(mode).includes(s.id)&&[s.name,s.email].join(' ').toLowerCase().includes(q)).sort((a,b)=>(a.name||a.email).localeCompare(b.name||b.email,'ru'));list.innerHTML=matches.length?matches.map(s=>'<button type="button" class="tm-logemployee-option" role="option" aria-selected="false" tabindex="-1" id="'+prefix+'-option-'+esc(s.id)+'" data-tact="'+mode+'-draft-add" data-tid="'+esc(s.id)+'">'+uiAvatar(s.name||s.email,s.avatar)+'<span class="stack tm-employee-option-text"><b>'+esc(s.name||s.email)+'</b><small>'+esc(s.email)+'</small></span></button>').join(''):'<div class="tm-logemployee-empty" role="status">Сотрудники не найдены</div>';}
function tLogEmployeeResults(){tEmployeePickerResults('log');}
function tEmployeePickerClose(mode){const prefix='tm-'+mode+'employee',input=$('#'+prefix+'-q'),list=$('#'+prefix+'-results');if(input&&list){list.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');}}
function tLogEmployeeClose(){tEmployeePickerClose('log');}
function tLogEmployeeKey(e){const input=e.target,mode=input.id==='tm-roleemployee-q'?'role':input.id==='tm-logemployee-q'?'log':'';if(!mode||!tEmployeePickerActive(mode))return;const list=$('#tm-'+mode+'employee-results');if(!list)return;if(e.key==='Escape'&&!list.hidden){e.preventDefault();e.stopPropagation();tEmployeePickerClose(mode);return;}if(!['ArrowDown','ArrowUp','Enter'].includes(e.key))return;if(list.hidden&&e.key!=='Enter')tEmployeePickerResults(mode);if(list.hidden)return;const options=[...list.querySelectorAll('[role="option"]')];if(!options.length)return;e.preventDefault();let i=options.findIndex(o=>o.id===input.getAttribute('aria-activedescendant'));if(e.key==='Enter'){(options[i]||options[0]).click();return;}i=e.key==='ArrowDown'?(i+1)%options.length:(i<0?options.length-1:(i+options.length-1)%options.length);options.forEach((o,n)=>o.setAttribute('aria-selected',String(n===i)));input.setAttribute('aria-activedescendant',options[i].id);options[i].scrollIntoView({block:'nearest'});}
function tRoleEmployeeChange(s,add){const r=tRole(TM.roleEdit);if(!tEmployeePickerActive('role')||!s||(add&&!tpCanAddMember(s,r))||(!add&&tpMemberIds(r).includes(s.id)&&!tpCanRemoveMember(s,r)))return;const ids=tEmployeePickerIds('role');TM.roleDraft.employeeIds=add?[...new Set([...ids,s.id])]:ids.filter(id=>id!==s.id);const input=$('#tm-roleemployee-q'),chips=$('#tm-roleemployee-chips'),warning=$('#tm-roleemployee-warning');if(input)input.value='';if(chips)chips.innerHTML=tEmployeePickerChips('role');if(warning)warning.hidden=!TM.roleDraft.employeeIds.some(id=>!tpMemberIds(r).includes(id)&&tPerson(id)?.way==='Почта');tEmployeePickerResults('role');tRoleUpdate();input?.focus();}
// The complete membership delta is validated by tpValidMembers immediately before applying it.
function tLoginImpactText(s){return s.keys?.length?'Вход по почте станет недоступен.':'Нет привязанных ключей: потребуется привязать ключ для входа.';}
function tRoleAssignEmployees(r,ids,add=true){for(const id of ids){const s=tPerson(id);if(!s)continue;const before=tRoleNames(s),way=s.way,roles=tRoleIds(s);tSetRoles(s,add?[...roles,r.id]:roles.filter(x=>x!==r.id));if(!tCanEmail(s))s.way='Ключ';tStaffLog(s,add?'Добавление роли':'Удаление роли','Роли',before,tRoleNames(s));if(way!==s.way)tStaffLog(s,'Изменение сотрудника','Способ входа',way,s.way);}}
function tLogDateValue(){return (TM.filterDraft.period.find(v=>v.startsWith('date:'))||'').slice(5);}
function tLogDateField(){return '<div class="tm-logdate"><label for="tm-logdate">Конкретная дата</label><div class="tm-logdate-control"><input type="date" class="field" id="tm-logdate" aria-label="Конкретная дата" value="'+esc(tLogDateValue())+'">'+tClose('log-date-clear','Очистить дату','','tm-logdate-clear',!tLogDateValue())+'</div></div>';}
function tLogSetDate(value){if(!TM.filterOpen||TM.tab!=='log')return;TM.filterDraft.period=value&&/^\d{4}-\d{2}-\d{2}$/.test(value)?['date:'+value]:TM.filterDraft.period.filter(v=>!v.startsWith('date:'));tUpdateFilterPanel();}
document.addEventListener('keydown',tLogEmployeeKey,true);
document.addEventListener('click',e=>{if(!e.target.closest('.tm-logemployee-search')){if(tEmployeePickerActive('log'))tLogEmployeeClose();if(tEmployeePickerActive('role'))tEmployeePickerClose('role');}});

function tFilterGroup(k,label,opts){const count=TM.filterDraft[k].length;return '<section class="tm-filtergroup"><div class="tm-filterheading"><button type="button" class="tm-filterexpand" data-tact="filter-expand" data-tid="'+k+'" aria-expanded="false" aria-controls="tm-filter-options-'+k+'"><span>'+esc(label)+'</span><span class="tm-filtergroupcount"'+(count?'':' hidden')+'>'+count+'</span><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m6 9 6 6 6-6"/></svg></button><button type="button" class="tm-filterclear" data-tact="filter-clear-group" data-tid="'+k+'" aria-label="'+esc('Очистить: '+label)+'"'+(count?'':' hidden')+'>' + uiTrashIcon() + 'Очистить</button></div><div class="tm-filterchips" id="tm-filter-options-'+k+ '" hidden>'+(TM.tab==='log'&&k==='employee'?tLogEmployeeField():opts.map(([v,n])=>uiToggleChip(n,TM.filterDraft[k].includes(v),'data-tact="filter-value" data-tid="'+esc(tFilterId(k,v))+'"')).join('')+(TM.tab==='log'&&k==='period'?tLogDateField():''))+'</div></section>';}
function tFilterPanel(){return '<div class="modal-inner tm-filterinner"><div class="modal-head"><h2 id="tm-filter-title">Фильтры</h2>'+tClose('filter-close','Закрыть фильтры')+'</div><div class="tm-filtergroups">'+tFilterDefs().map(([k,label,opts])=>tFilterGroup(k,label,opts)).join('')+'</div><div class="modal-actions tm-filteractions">'+tClearAll('filter-clear-draft','tm-filterreset',!tFilterCount(TM.filterDraft))+'<button type="button" class="action" data-tact="filter-apply" id="tm-filter-apply">Показать · '+tFilterResultCount()+'</button></div></div>';}
function tUpdateFilterPanel(){if(TM.tab==='log'){const chips=$('#tm-logemployee-chips');if(chips)chips.innerHTML=tLogEmployeeChips();const date=$('#tm-logdate');if(date){date.value=tLogDateValue();const clear=modal.querySelector('[data-tact="log-date-clear"]');if(clear)clear.hidden=!date.value;}tLogEmployeeResults();}if(TM.tab==='log')modal.querySelectorAll('[data-tact="log-scope"]').forEach(b=>{const on=b.dataset.tid===TJ.draftScope;b.setAttribute('aria-checked',String(on));b.tabIndex=on?0:-1;});modal.querySelectorAll('[data-tact="filter-value"]').forEach(b=>{const [k,v]=tFilterParts(b.dataset.tid);b.setAttribute('aria-pressed',String(TM.filterDraft[k].includes(v)));});modal.querySelectorAll('[data-tact="filter-expand"]').forEach(b=>{const n=TM.filterDraft[b.dataset.tid].length;const count=b.querySelector('.tm-filtergroupcount');count.textContent=n;count.hidden=!n;const clear=b.parentElement.querySelector('.tm-filterclear');if(!n&&document.activeElement===clear)b.focus();clear.hidden=!n;});const reset=modal.querySelector('.tm-filterreset'),apply=$('#tm-filter-apply');if(reset){const empty=!tFilterCount(TM.filterDraft);if(empty&&document.activeElement===reset)apply?.focus();reset.hidden=empty;}if(apply)apply.textContent='Показать · '+tFilterResultCount();}
function tExpandFilter(k){const b=modal.querySelector('[data-tact="filter-expand"][data-tid="'+k+'"]');const panel=document.getElementById(b.getAttribute('aria-controls'));const open=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',String(open));panel.hidden=!open;}
function tOpenFilters(){if(modal.open)return;TM.filterDraft=tCopyFilters(tFilterApplied());TJ.draftScope=TJ.scope;TM.filterOpen=true;modal._save=null;modal.classList.add('tm-filtermodal');modal.setAttribute('aria-labelledby','tm-filter-title');$('#modal-body').innerHTML=tFilterPanel();uiHideModalScroll();$('#modal-body').scrollTop=0;document.querySelector('.tm-filtertrigger')?.setAttribute('aria-expanded','true');uiOpenModal();}
function tFilterClick(a,id){if(a==='filter-toggle'){tOpenFilters();return true;}if(a==='filter-close'){modal.close();return true;}if(a==='filter-expand'){tExpandFilter(id);return true;}if(a==='filter-value'){const [k,v]=tFilterParts(id);const values=TM.tab==='log'&&k==='period'?TM.filterDraft[k].filter(x=>!x.startsWith('date:')):TM.filterDraft[k];TM.filterDraft[k]=values.includes(v)?values.filter(x=>x!==v):[...values,v];tUpdateFilterPanel();return true;}if(a==='filter-clear-group'){TM.filterDraft[id]=[];if(TM.tab==='log'&&id==='employee'){TJ.draftScope='either';const input=$('#tm-logemployee-q');if(input)input.value='';}tUpdateFilterPanel();return true;}if(a==='filter-clear-draft'){TM.filterDraft=tFilterEmpty();TJ.draftScope='either';const input=$('#tm-logemployee-q');if(input)input.value='';tUpdateFilterPanel();return true;}if(a==='filter-clear-all'){if(TM.tab==='log'){TJ.filters=tBlankLogFilters();TJ.scope='either';tSyncJournalEmployee();}else TM.filters=tBlankFilters();tRefresh();document.querySelector('.tm-filtertrigger')?.focus();return true;}if(a==='filter-apply'){if(TM.tab==='log'){TJ.filters=tCopyFilters(TM.filterDraft);TJ.scope=TJ.filters.employee.length?TJ.draftScope:'either';tSyncJournalEmployee();}else TM.filters=tCopyFilters(TM.filterDraft);TM.staffView=null;modal.close();tRefresh();return true;}return false;}
document.addEventListener('close',e=>{if(e.target.id!=='modal'||!TM.filterOpen)return;TM.filterOpen=false;TM.filterDraft=tFilterEmpty();e.target.classList.remove('tm-filtermodal');e.target.removeAttribute('aria-labelledby');const trigger=document.querySelector('.tm-filtertrigger');trigger?.setAttribute('aria-expanded','false');trigger?.focus();},true);
function tSearchFilters(id,label,placeholder,query,clearAction,count,quick){
 const search='<div class="field field-group tm-searchbox">'+uiSearchIcon()+'<input class="field-control search" type="search" id="'+id+'" aria-label="'+esc(label)+'" placeholder="'+esc(placeholder)+'" value="'+esc(query)+'">'+tClose(clearAction,'Очистить поиск','','tm-searchclear',!query)+'<button type="button" class="tm-filtertrigger" data-tact="filter-toggle" aria-haspopup="dialog" aria-expanded="'+TM.filterOpen+'"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.5" fill="var(--n0)"/><circle cx="15" cy="17" r="2.5" fill="var(--n0)"/></svg> Фильтры'+(count?' <span class="tm-count">'+count+'</span>':'')+'</button>'+tClearAll('filter-clear-all','tm-filterreset-inline',!count)+'</div>';
 return '<div class="toolbar tm-filterbar">'+search+'<div class="tm-statusfilters">'+quick+'</div></div>';
}
function tStaffFilters(){
 const stuck=D.team.filter(tNeedsAction).length,off=D.team.filter(s=>s.disabled).length,count=tFilterCount(TM.filters);
 const needs=tQuickFilter('needs','Нужно действие',stuck,TM.needs,'<span class="tm-warning" aria-hidden="true">!</span>');
 const disabled=tQuickFilter('off','Отключённые',off,TM.off);
 return tSearchFilters('tm-staffq','Поиск сотрудников','Поиск по имени, почте или должности',TM.staffQuery,'clear-staff-search',count,needs+disabled);
}
function tStaffSearchChanged(input){
 TM.staffQuery=input.value;
 const clear=document.querySelector('.tm-searchclear');if(clear)clear.hidden=!input.value;
 $('#tm-staffbody').innerHTML=tStaffBody();tpObserveStaffPermissionChips();
 const apply=$('#tm-filter-apply');if(apply)apply.textContent='Показать · '+tFilterResultCount();
}
function tStaffBody(){const rows=tSorted(D.team.filter(s=>tStaffMatches(s)),TM.staffSort,(s,k)=>({name:s.name||s.email,role:tRoleNames(s),access:tRoleSections(tEffectiveRole(s)).length,brands:s.brands?.length||0})[k]);return '<div class="table-scroll"><div class="tm-staffinner"><div class="tm-staffrow tm-header">'+[['name','Сотрудник'],['role','Роли'],['access','Разрешения'],['brands','Бренды']].map(([k,label])=>tSortButton(k,label,'staff')).join('')+'</div>'+rows.map(tStaffRow).join('')+'</div></div>'+(rows.length?'':'<div class="tm-empty"><p>Никого с таким фильтром</p>'+tbtn('reset-staff','Сбросить')+'</div>')+'<div class="tm-foot">Показано '+rows.length+' из '+D.team.filter(s=>Boolean(s.disabled)===TM.off).length+' сотрудников</div>';}
function tStaff(){return (TM.edit==='new'?tForm(true):'')+tStaffFilters()+'<section class="block tm-staff"><div id="tm-staffbody">'+tStaffBody()+'</div></section>';}
function tTabIcon(id){const paths={staff:'<circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 4a3 3 0 0 1 0 6M21 20v-2a5 5 0 0 0-4-4.9"/>',roles:'<path d="M12 3 4 6v6c0 4.5 3.4 7 8 9 4.6-2 8-4.5 8-9V6zM8.5 12l2.5 2.5 4.5-5"/>',log:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>'};return paths[id]?'<svg class="tm-tabicon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[id]+'</svg>':'';}
function tTabButton(id,label,count){return '<button type="button" class="'+(TM.tab===id?'on':'')+'" data-tact="tab" data-tid="'+id+'" aria-pressed="'+(TM.tab===id)+'">'+tTabIcon(id)+label+(count===undefined?'':' <span class="tm-count">'+count+'</span>')+'</button>';}
function teamRender(){tSeedJobs();const staff=TM.tab==='staff';return heading('Команда')+'<div class="tm-tabs"><div class="seg" role="group" aria-label="Раздел Команда">'+tTabButton('staff','Сотрудники',D.team.filter(s=>!s.disabled).length)+tTabButton('roles','Роли',tActiveRoles().length)+tTabButton('log','Журнал изменений')+'</div><span class="sp"></span><div class="tm-tabactions">'+(staff?tbtn('add','＋ Добавить сотрудника','','action'):TM.tab==='roles'?tbtn('role-archive','Архив')+tbtn('compare','Сравнить роли')+tbtn('new-role','＋ Новая роль','','action'):'')+'</div></div>'+(staff?tStaff():TM.tab==='roles'?tRoles():tJournal());}

function tNewStaffDirty(){return TM.edit==='new'&&!!TM.draft&&JSON.stringify(TM.draft)!==TM.createBaseline;}
function tStart(id){TM.roleEdit=null;TM.link=null;TM.edit=id;const s=id==='new'?null:tPerson(id);TM.draft=s?{...s,ips:[...(s.ips||[])],restricted:!!s.ips?.length}:{name:'',email:'',job:'',role:'r1',way:'Ключ',keys:[],ips:[],restricted:false,city:'Москва'};TM.createBaseline=JSON.stringify(TM.draft);tRefresh();}
function tError(msg){const el=$('#tm-error');if(el)el.textContent=msg;else notify(msg);}
function tRoleValid(d,id){return tpRoleValid(d,id);}
function tSave(){const d=TM.draft,add=TM.edit==='new',name=d.name.trim(),email=d.email.trim().toLowerCase();if(!name){tError('Укажите имя.');return;}if(!/^[^\s@]+@example\.invalid$/.test(email)){tError('Используйте тестовую почту @example.invalid.');return;}if(D.team.some(s=>s.id!==TM.edit&&s.email===email)){tError('Эта почта уже в списке.');return;}
 if(d.restricted&&(!d.ips.length||d.ips.some(v=>!/^192\.0\.2\.(?:[0-9]{1,3})(?:\/(?:[0-9]|[12][0-9]|3[0-2]))?$/.test(v)||Number(v.split('.')[3].split('/')[0])>255))){tError('Укажите учебные адреса из диапазона 192.0.2.0/24.');return;}
 if(!tpActorKey()){tError('Для сохранения нужен вход ключом.');return;}if(d.role==='new'){if(!tRoleValid(d))return;const approval=TM.tpApproval;if(!approval||approval.draft!==d||approval.signature!==JSON.stringify(d)){tpConfirmRole(true);return;}TM.tpApproval=null;const r=tpRecord(d,'r'+TM.rseq++);TROLES.push(r);d.role=r.id;tLog('Создание роли',r.name,'Новая роль',{roleId:r.id,field:'Разрешения роли',before:'—',after:tpDescribe(r),reason:approval.reason,rights:true});}else if(!tpCanAssign(tRole(d.role))){tError('Нет права назначить эту роль.');return;}
 const s=add?{id:'s'+TM.seq++,keys:[]}:tPerson(TM.edit),old=add?'—':tRoleNames(s),ids=add?[d.role]:[d.role,...tRoleIds(s).filter(id=>id!==s.role&&id!==d.role)];
 Object.assign(s,{name,email,job:(d.job||'').trim(),role:d.role,way:['support','lead'].includes(d.role)?d.way:'Ключ',ips:d.restricted?d.ips:[],telegram:d.role==='manager'?d.telegram:'',city:d.role==='warehouse'?d.city:''});
 tSetRoles(s,ids);if(!tCanEmail(s))s.way='Ключ';if(add)D.team.push(s);tStaffLog(s,add?'Добавление':'Изменение сотрудника','Роли',old,tRoleNames(s));TM.edit=null;TM.draft=null;if(add&&s.way==='Ключ'){TM.link={id:s.id,value:'DEMO-INVITE-'+s.id};}else if(add){s.sent=true;}tRefresh();if(add&&s.way==='Ключ'){document.querySelector('[data-tact="staff-view"][data-tid="'+s.id+'"]')?.focus();tStaffModal(s);}notify(add&&!tStaffMatches(s)?'Сотрудник создан, но скрыт текущим поиском или фильтрами. Сбросьте фильтры, чтобы увидеть его.':'Сохранено в демо');}
function tConfirm(title,body,fn){show(title,'<p>'+esc(body)+'</p>',()=>{fn();return true;});}
function tInvite(s,fromKeys=false){if(!s||s.self||s.disabled||s.way!=='Ключ')return;TM.link={id:s.id,value:'DEMO-INVITE-'+String(TM.seq++).padStart(4,'0')};tStaffLog(s,'Приглашение','Учебное приглашение','—','Код создан');if(fromKeys&&tCardState(s).keyPanel==null)tKeysModal(s);else tStaffModal(s);notify('Учебный код готов');}
function tFocusStaffAction(s){
 if(!s||!tNeedsAction(s)||TM.cardDraft?.id!==s.id)return;
 const row=modal.querySelector('#tm-staff-login');if(!row)return;
 row.classList.add('tm-action-target');
 (row.querySelector('[data-tact="invite"]')||row).focus({preventScroll:true});
 row.scrollIntoView({block:'center',inline:'nearest',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
function tClearCardView(){Object.assign(TM,{cardDraft:null,avatarTicket:null,roleView:null,roleEdit:null,roleDraft:null,roleEntrySection:''});TP_OPEN.clear();}
function tCardContext(kind,id,action,tid){const d=TM.cardDraft;return {kind,id,action,tid,scroll:modal.querySelector('.tm-staffcard')?.scrollTop||0,sections:[...TP_OPEN],permissionsOpen:d?.permissionsOpen,keyPanel:d?.keyPanel,entry:TM.roleEntrySection,memberPickerOpen:TM.roleDraft?.memberPickerOpen};}
function tShowCard(kind,id,from){tClearCardView();if(from)from.sections.forEach(x=>TP_OPEN.add(x));if(kind==='staff'){const p=tPerson(id);if(!p){modal.close();return;}const d=tCardState(p);if(from){d.permissionsOpen=from.permissionsOpen;d.keyPanel=p.keys?.[from.keyPanel]!==undefined?from.keyPanel:null;}tStaffModal(p);}else{const r=tRole(id);if(!r||r.archived){modal.close();return;}TM.roleEntrySection=from?.entry||'';if(from){TM.roleEdit=id;TM.roleDraft=tRoleSnapshot(r);TM.roleDraft.memberPickerOpen=from.memberPickerOpen;}tRoleModal(r);}if(from){const body=modal.querySelector('.tm-staffcard');if(body)body.scrollTop=from.scroll;[...modal.querySelectorAll('[data-tact="'+from.action+'"]')].find(b=>b.dataset.tid===from.tid)?.focus({preventScroll:true});}}
function tBackToStaff(){const from=TM.cardTrail.at(-1);if(!from||!tpMayCloseRole())return;TM.cardTrail.pop();tShowCard(from.kind,from.id,from);}
function tNavigateCard(kind,id,from){const previous=TM.cardTrail.at(-1);if(previous?.kind===kind&&previous.id===id){tBackToStaff();return;}if(!tpMayCloseRole())return;TM.cardTrail.push(from);tShowCard(kind,id);}
function tOpenStaffRole(id){const d=TM.cardDraft,r=tRole(id);if(!d||!r||r.archived||!tRoleIds(d).includes(id)||!modal.querySelector('.tm-staffcard:not(.tm-rolecard)'))return;tNavigateCard('role',id,tCardContext('staff',d.id,'staff-role-view',id));}
function tClick(a,id){if(tpHandle(a,id))return;let s=tPerson(id),d=TM.draft;
 if(a==='staff-role-view'){tOpenStaffRole(id);return;}
 if(a==='staff-role-back'){tBackToStaff();return;}
 if(a==='role-draft-add'||a==='role-draft-remove'){tRoleEmployeeChange(s,a==='role-draft-add');return;}
 if(a==='staff-needed-action'){tFocusStaffAction(s);return;}
 if(a==='log-draft-add'||a==='log-draft-remove'){if(!TM.filterOpen||TM.tab!=='log'||!s)return;const ids=TM.filterDraft.employee;TM.filterDraft.employee=a==='log-draft-add'?[...new Set([...ids,id])]:ids.filter(v=>v!==id);if(!TM.filterDraft.employee.length)TJ.draftScope='either';const input=$('#tm-logemployee-q');if(input)input.value='';tUpdateFilterPanel();input?.focus();return;}
 if(a==='log-date-clear'){tLogSetDate('');$('#tm-logdate')?.focus();return;}
 if(a==='staff-log-actor'||a==='staff-log-target'){tOpenStaffJournal(s,a==='staff-log-actor'?'actor':'target');return;}
 if(a==='log-scope'){TJ.draftScope=id;tUpdateFilterPanel();return;}
 if(a==='log-rights'||a==='log-rights-clear'){TJ.rights=a==='log-rights'?!TJ.rights:false;tRefresh();document.querySelector('[data-tact="log-rights"]')?.focus();return;}
 if(a==='clear-log-search'){const input=$('#tm-logq');if(input){input.value='';tLogSearchChanged(input);input.focus();}return;}
 if(a==='reset-log'){tResetJournal();tRefresh();return;}
 if(a==='log-sort'){TJ.sort={key:id,dir:TJ.sort.key===id?-TJ.sort.dir:1};tRefresh();document.querySelector('[data-tact="log-sort"][data-tid="'+id+'"]')?.focus();return;}
 if(a==='avatar-pick'){if(s&&tCardCanEdit(s,'avatar'))$('#tm-avatar-file')?.click();return;}
 if(a==='avatar-remove'){if(s&&tCardCanEdit(s,'avatar')){TM.avatarTicket=null;tCardState(s).avatar='';tStaffModal(s);}return;}
 if(a==='key-detail'){const [sid,index]=id.split(':');tKeyDetail(tPerson(sid),Number(index));return;}
 if(a==='key-panel-close'||a==='key-cancel-revoke'){if(!s||TM.cardDraft?.id!==s.id)return;const index=TM.cardDraft.keyPanel;TM.cardDraft.keyConfirm=null;if(a==='key-panel-close')TM.cardDraft.keyPanel=null;tStaffModal(s);if(a==='key-panel-close')modal.querySelector('[data-tact="key-detail"][data-tid="'+s.id+':'+index+'"]')?.focus({preventScroll:true});else tFocusKeyPanel();return;}
 if(a==='journal-staff-view'){if(s)tOpenJournalStaff(s);return;}
 if(a==='role-staff-view'){if(!s||!modal.querySelector('.tm-rolecard')||!tRole(TM.roleView))return;tNavigateCard('staff',s.id,tCardContext('role',TM.roleView,'role-staff-view',s.id));return;}
 if(a==='log-remove-employee'){TJ.filters.employee=TJ.filters.employee.filter(v=>v!==id);tSyncJournalEmployee();tRefresh();$('#tm-logq')?.focus();return;}
 if(a==='support-way'){
 const pos=id.indexOf(':'),p=tPerson(id.slice(0,pos)),value=id.slice(pos+1);if(!p)return;const draft=tCardState(p);
 if(!tCanManageRoles(p))return;
 if(!tCardCanEdit(draft,'way')||!['Ключ','Почта'].includes(value))return;draft.way=value;draft.keyPanel=null;draft.keyConfirm=null;
 tStaffModal(p);modal.querySelector('[data-tact="'+a+'"][aria-checked="true"]')?.focus();return;}
 if(a==='staff-role-picker'){if(s)tStaffRolePicker(s);return;}
 if(a==='staff-role-cancel'){if(!s)return;const d=tCardState(s);d.rolePickerOpen=false;d.rolePickerValue='';tStaffModal(s);return;}
 if(a==='staff-role-add'){if(!s)return;const error=tApplyStaffRolePicker(tCardState(s),$('#tm-add-role')?.value);if(error){const el=$('#tm-roleerror');if(el)el.textContent=error;return;}tStaffModal(s);return;}
 if(a==='staff-role-remove'){const [sid,rid]=id.split(':'),p=tPerson(sid);if(!p)return;const error=tChangeStaffRole(tCardState(p),rid,false);if(error){notify(error);return;}tStaffModal(p);return;}
 if(a==='card-edit'){const [sid,k]=id.split(':'),p=tPerson(sid);if(p&&['name','email'].includes(k)&&tCardCanEdit(p,k))tStaffModal(p,k);return;}
 if(a==='card-save-all'){if(!s)return;const error=tCardCommit(s);if(error===null)return;if(error){$('#tm-carderror').textContent=error;$('#tm-carderror').scrollIntoView({block:'nearest'});return;}tRefresh();tStaffModal(s);notify('Сохранено в демо');return;}
 if(['disable','restore','invite','guide','key-invite','key-guide','key-remove','key-revoke'].includes(a)&&tCardDirty()){notify('Сначала сохраните изменения карточки или закройте её без сохранения.');return;}
if(a==='tab'){if(TM.tab===id)return;if((TM.draft||TM.roleDraft)&&!window.confirm('Закрыть форму без сохранения?'))return;Object.assign(TM,{tab:id,edit:null,draft:null,roleEdit:null,roleDraft:null,roleView:null,roleEntrySection:'',staffView:null,link:null,led:null,filterOpen:false});tRefresh();document.querySelector('[data-tact="tab"][data-tid="'+id+'"]').focus();return;}
 if(a==='staff-sort'||a==='role-sort'){const k=a==='staff-sort'?'staffSort':'roleSort',old=TM[k];TM[k]={key:id,dir:old.key===id?-old.dir:1};tRefresh();document.querySelector('[data-tact="'+a+'"][data-tid="'+id+'"]')?.focus();return;}
 if(a==='clear-staff-search'){const input=$('#tm-staffq');if(input){input.value='';tStaffSearchChanged(input);input.focus();}return;}
 if(a==='needs'||a==='needs-clear'){TM.needs=a==='needs'?!TM.needs:false;TM.off=false;tRefresh();document.querySelector('[data-tact="needs"]')?.focus();return;}
 if(a==='off'||a==='off-clear'){TM.off=a==='off'?!TM.off:false;TM.needs=false;tRefresh();document.querySelector('[data-tact="off"]')?.focus();return;}
 if(a==='reset-staff'){Object.assign(TM,{staffQuery:'',filters:tBlankFilters(),filterOpen:false,needs:false,off:false});tRefresh();return;}
 if(tFilterClick(a,id))return;
 if(a==='staff-view'||a==='staff-permission-view'){
  const direct=a==='staff-permission-view',[staffId,sectionId]=direct?id.split(':'):[id,''],person=tPerson(staffId);
  if(!person)return;
  const section=direct?tpSection(sectionId):null,legacy=direct&&sectionId==='legacy',all=direct&&sectionId==='all';
  if(direct&&!section&&!legacy&&!all)return;
  if(TM.draft&&!window.confirm('Закрыть форму без сохранения?'))return;
  const refresh=Boolean(TM.edit||TM.filterOpen);
  TM.cardTrail=[];TM.cardDraft=null;TM.edit=null;TM.draft=null;TM.staffView=null;TM.filterOpen=false;
  if(direct){TP_OPEN.clear();if(section)TP_OPEN.add(section.id);tCardState(person).permissionsOpen=true;}
  if(refresh)tRefresh();
  const trigger=direct?document.querySelector('[data-tact="staff-permission-view"][data-tid="'+id+'"]'):document.querySelector('[data-tact="staff-view"][data-tid="'+staffId+'"]');
  trigger?.focus({preventScroll:true});tStaffModal(person);
  if(section)tFocusPermissionSection(section.id,'.tm-staffcard');
  else if(legacy||all){const target=modal.querySelector(legacy?'.tp-staffdetails .tp-legacy':'.tp-staffdetails>summary');target?.scrollIntoView({block:'nearest'});target?.focus({preventScroll:true});}
  return;
 }
 if(a==='role-view'||a==='role-permission-view'){
  const direct=a==='role-permission-view',[roleId,sectionId]=direct?id.split(':'):[id,''],r=tRole(roleId),section=direct?tpSection(sectionId):null;
  if(!r||r.archived||(direct&&!section))return;
  if(TM.roleDraft&&(TM.roleEdit==='new'||tRoleDirty())&&!window.confirm('Закрыть форму без сохранения?'))return;
  TM.cardTrail=[];TM.roleEdit=null;TM.roleDraft=null;TM.roleEntrySection=section?.id||'';
  if(section){TP_OPEN.clear();TP_OPEN.add(section.id);}
  tRefresh();
  const trigger=direct?document.querySelector('button[data-tact="role-permission-view"][data-tid="'+roleId+':'+section.id+'"]'):document.querySelector('[data-tact="role-view"][data-tid="'+roleId+'"]');
  trigger?.focus({preventScroll:true});tRoleModal(r);
  if(section)tFocusPermissionSection(section.id,'.tm-rolecard');
  return;
 }
 if(a==='role-restore'){if(TM.tab==='roles')tRestoreRole(tRole(id));return;}
 if(a==='role-archive'){if(TM.tab==='roles')tRoleArchive();return;}
 if(a==='compare'){tCompare();return;}
 if(a==='add'||a==='edit'){if(modal.open)modal.close();tStart(a==='add'?'new':id);document.querySelector('[data-tfield="name"]')?.focus();return;}
 if(a==='cancel'){TM.edit=null;TM.draft=null;}
 else if(a==='save'){tSave();return;}
 else if(a==='way'){d.way=id;}
 else if(a==='ipadd'){d.ips.push('192.0.2.10');}
 else if(a==='iprm'){d.ips.splice(Number(id),1);}
 else if(a==='led'){const [sid,origin]=id.split(':');tBrandsModal(tPerson(sid),origin);return;}
 else if(a==='keys'){tKeysModal(s);return;}
 else if(a==='staff-card'){if(s)tStaffModal(s);return;}
 else if(a==='invite'||a==='key-invite'){tInvite(s,a==='key-invite');return;}
 else if(a==='copy'){const el=$('#tm-link');el.select();if(navigator.clipboard)navigator.clipboard.writeText(el.value).then(()=>notify('Скопировано')).catch(()=>notify('Код выделен — Ctrl+C'));else notify('Код выделен — Ctrl+C');return;}
 else if(a==='guide'||a==='key-guide'){if(!s||s.self||s.disabled||s.way!=='Почта')return;s.sent=true;tStaffLog(s,'Приглашение','Письмо','—','Имитация отправки');tStaffModal(s);notify('Демо: письмо не отправлено');return;}
 else if(a==='key-remove'){const [sid,i]=id.split(':');const p=tPerson(sid);if(!p||p.self||p.disabled||p.way!=='Ключ'||p.keys[Number(i)]===undefined)return;const draft=tCardState(p);draft.keyConfirm=Number(i);draft.keyPanel=Number(i);tStaffModal(p);tFocusKeyPanel();return;}
 else if(a==='key-revoke'){const [sid,i]=id.split(':');const p=tPerson(sid);if(!p||p.self||p.disabled||p.way!=='Ключ'||p.keys[Number(i)]===undefined||TM.cardDraft?.id!==p.id||TM.cardDraft.keyConfirm!==Number(i))return;const key=p.keys.splice(Number(i),1)[0];tStaffLog(p,'Изменение сотрудника','Ключ',key,'Отозван');TM.cardDraft=null;tRefresh();tKeysModal(p);return;}
 else if(a==='disable'){if(!tCanManageRoles(s))return;show('Отключить сотрудника?','<p class="muted tm-disable-copy">Сотрудник <b>'+esc(s.name||s.email)+'</b> потеряет доступ к демонстрационному кабинету. Его данные, роли и история сохранятся. Сотрудника можно будет восстановить из списка отключённых.</p>',()=>{s.disabled=true;s.disabledDate=new Date().toLocaleDateString('ru-RU');TM.edit=null;TM.draft=null;TM.cardDraft=null;TM.off=true;TM.needs=false;tStaffLog(s,'Отключение','Статус','Активен','Отключён');return true;});modal.querySelector('[data-act="save"]').textContent='Отключить';return;}
 else if(a==='restore'){tConfirm('Вернуть сотрудника','Восстановить демонстрационного сотрудника?',()=>{s.disabled=false;tStaffLog(s,'Восстановление','Статус','Отключён','Активен');});return;}
 else if(a==='new-role'){if(TM.tab==='roles')tNewRoleModal();return;}
 else if(a==='role-name-edit'){const r=tRole(id);if(!r||r.system||r.archived||!tpActorKey()||TM.roleEdit!==id)return;tRoleModal(r,true);return;}
 else if(a==='cancel-role'){if(TM.roleEdit==='new'){TM.roleEdit=null;TM.roleDraft=null;modal.close();return;}const r=tRole(TM.roleEdit);TM.roleEdit=null;TM.roleDraft=null;if(r&&modal.open){tRoleModal(r);return;}}
 else if(a==='level'){const [i,k]=id.split(':').map(Number);const draft=TM.roleDraft||d;if(!draft||!TSECS[i]||!TLEVEL[k]||!tRoleLevelAllowed(i,k))return;draft.levels[i]=TLEVEL[k];if(i===1&&k!==2)draft.extras=[];if(TM.roleDraft&&modal.open&&modal.querySelector('.tm-rolecard')){tRoleEditModal();modal.querySelector('[data-tact="level"][data-tid="'+id+'"]')?.focus({preventScroll:true});return;}}
 else if(a==='save-role'){tpConfirmRole();return;}
 else if(a==='archive'){const r=tRole(id);if(!r||r.system||r.archived||!tpActorKey()||tUsed(id))return;if(tRoleDirty()){notify('Сначала сохраните изменения роли или закройте карточку.');return;}tConfirm('В архив','Архивировать демонстрационную роль?',()=>{r.archived=true;r.archivedAt=Date.now();tLog('Изменение роли',r.name,'В архив',{roleId:r.id,field:'Статус роли',before:'Активна',after:'В архиве'});});return;}
 tRefresh();}
document.addEventListener('click',e=>{const b=e.target.closest('[data-tact]');if(S.view!=='team')return;if(b){tClick(b.dataset.tact,b.dataset.tid||'');return;}if(e.target.closest('button,input,select,a,[tabindex]'))return;const p=e.target.closest('[data-staff]:not(.tm-header)');if(p){tClick('staff-view',p.dataset.staff);return;}const r=e.target.closest('[data-trole]');if(r)tClick('role-view',r.dataset.trole);});
document.addEventListener('input',e=>{if(S.view!=='team')return;const el=e.target,k=el.dataset.tfield;if(el.dataset.cardField&&TM.cardDraft){TM.cardDraft[el.dataset.cardField]=el.value;tCardUpdate();return;}if(el.id==='tm-staffq'){tStaffSearchChanged(el);return;}if(el.id==='tm-logq'){tLogSearchChanged(el);return;}if(el.id==='tm-logemployee-q'){tLogEmployeeResults();return;}if(el.id==='tm-roleemployee-q'){tEmployeePickerResults('role');return;}if(el.id==='tm-logdate'){tLogSetDate(el.value);return;}if(k==='description'&&TM.roleDraft){TM.roleDraft.description=el.value;tRoleUpdate();return;}if(['tm-role-name','tm-new-role-name'].includes(el.id)&&TM.roleDraft){TM.roleDraft.rname=el.value;tRoleUpdate();return;}if(!k||el.tagName==='SELECT'||el.type==='checkbox')return;const d=TM.roleDraft||TM.draft;if(!d)return;if(k.startsWith('ip:'))d.ips[Number(k.slice(3))]=el.value;else d[k]=el.value;});
document.addEventListener('change',e=>{if(S.view!=='team')return;const el=e.target,k=el.dataset.tfield;if(el.id==='tm-add-role'&&TM.cardDraft?.rolePickerOpen){const valid=tStaffRoleChoices(TM.cardDraft).some(([id,,disabled])=>id===el.value&&!disabled);TM.cardDraft.rolePickerValue=valid?el.value:'';const submit=$('[data-tact="staff-role-add"]');if(submit)submit.disabled=!valid;const error=$('#tm-roleerror');if(error)error.textContent='';return;}if(el.id==='tm-logdate'){tLogSetDate(el.value);return;}if(el.id==='tm-avatar-file'){tHandleAvatar(el);return;}if(el.id==='tm-card-restrict'&&TM.cardDraft){TM.cardDraft.restricted=el.checked;$('#tm-card-addresses').hidden=!el.checked;$('#tm-address-label').textContent=el.checked?'Только с указанных адресов':'С любого адреса';tCardUpdate();if(el.checked)$('#tm-card-ips')?.focus();return;}if(el.dataset.cardField&&TM.cardDraft){TM.cardDraft[el.dataset.cardField]=el.value;tCardUpdate();return;}if(['tm-compare-a','tm-compare-b'].includes(el.id)){tCompareChanged();return;}if(el.dataset.textra){const draft=TM.roleDraft||TM.draft;if(!draft||draft.levels?.[1]!=='Правка')return;const x=el.dataset.textra;let set=new Set(draft.extras||[]);if(el.checked)set.add(x);else set.delete(x);if(x==='Проверка личности'&&el.checked)set.add('Данные клиента');if(x==='Данные клиента'&&!el.checked)set.delete('Проверка личности');draft.extras=[...set];if(TM.roleDraft&&modal.open&&modal.querySelector('.tm-rolecard')){tRoleEditModal();[...modal.querySelectorAll('[data-textra]')].find(b=>b.dataset.textra===x)?.focus({preventScroll:true});return;}tRefresh();return;}const d=TM.draft;if(!k||!d)return;if(k==='restricted'){d.restricted=el.checked;if(d.restricted&&!d.ips.length)d.ips=['192.0.2.10'];tRefresh();}else if(k==='role'){d.role=el.value;if(!['support','lead'].includes(d.role))d.way='Ключ';if(d.role==='new'){d.rname='';d.description='';d.permissions=[];d.legacy=[];TM.tpApproval=null;}tRefresh();}else if(k==='city')d.city=el.value;});


// Shared journal data, scoped filters and read-only table.
function tBlankLogFilters(){return {employee:[],action:[],section:[],period:[],client:[]};}
const TJ={origin:null,filters:tBlankLogFilters(),query:'',scope:'either',draftScope:'either',rights:false,sort:{key:'time',dir:-1}};
function tResetJournal(){Object.assign(TJ,{origin:null,filters:tBlankLogFilters(),query:'',scope:'either',draftScope:'either',rights:false,sort:{key:'time',dir:-1}});}
function tSyncJournalEmployee(){if(!TJ.filters.employee.length){TJ.scope='either';TJ.draftScope='either';}if(TJ.origin&&!TJ.filters.employee.includes(TJ.origin.id))TJ.origin=null;}
function tLogTime(x){if(Number.isFinite(x.timestamp))return x.timestamp;const m=String(x.time).match(/(\d{2})\.(\d{2})\.(\d{4}),?\s+(\d{2}):(\d{2})(?::(\d{2}))?/);return m?Date.UTC(+m[3],+m[2]-1,+m[1],+m[4]-4,+m[5],+(m[6]||0)):0;}
function tLogActor(x){return x.actorId||'';}
function tLogRole(x){return x.actorRole||tRoleNames(tPerson(tLogActor(x)));}
function tLogTargets(x){return [...new Set([x.staffId,...(x.staffIds||[])].filter(Boolean))];}
function tLogSection(x){return x.section||'Команда';}
function tLogRights(x){if(x.action==='Изменение роли'&&['Название','Описание'].includes(x.field))return false;return x.rights===true||/роль|ролей|роли|разрешен|разрешён|доступ|ключ|вход|приглашен|приглашён|отключен|отключён|восстановлен/i.test([x.action,x.field].join(' '));}
function tLogChange(x){return [x.before??'—',x.after??x.change??'—'];}
function tRoleLogDisplay(x,value){const safe=esc(value);return x.field==='Разрешения роли'?safe.replace(/: (—|Просмотр|Правка|Поиск)(?= ·|$)/g,(_,v)=>': '+tRoleLevelDisplay(v,'label')):safe;}
function tLogMatches(x,f=TJ.filters,scope=TJ.scope,quick=TJ.rights,query=TJ.query){
 const actor=tLogActor(x),targets=tLogTargets(x),employee=scope==='actor'?[actor]:scope==='target'?targets:[actor,...targets];
 const match=(key,vals)=>!f[key].length||f[key].some(v=>vals.includes(v));
 const ts=tLogTime(x),now=Date.now(),day=86400000,today=Math.floor((now+4*3600000)/day)*day-4*3600000;
 const period=f.period.length===0||f.period.some(v=>v.startsWith('date:')?new Date(ts+4*3600000).toISOString().slice(0,10)===v.slice(5):v==='today'?ts>=today&&ts<today+day:ts>=today-(Number(v)-1)*day&&ts<today+day);
 const client=D.clients.find(c=>c.id===x.clientId);
 return (!quick||tLogRights(x))&&match('employee',employee)&&match('action',[x.action])&&match('section',[tLogSection(x)])&&period&&match('client',[x.clientId])&&[x.who,tLogRole(x),x.action,x.field,x.target,x.change,x.before,x.after,tLogSection(x),x.time,client?.name,client?.id,client?.email,...targets.map(id=>tPerson(id)?.name)].join(' ').toLowerCase().includes(query.trim().toLowerCase());
}
function tLogDefs(){const distinct=values=>[...new Set(values)].sort((a,b)=>a.localeCompare(b,'ru')).map(v=>[v,v]);return [['employee','Сотрудник',D.team.map(s=>[s.id,s.name||s.email])],['action','Тип действия',distinct(TLOG.map(x=>x.action))],['section','Раздел админки',distinct([...TSECS,'Команда','Поддержка','Бренды','Финансы','Поиск','Агенты','Кошельки','Проверка пополнений','White Label',...TLOG.map(tLogSection)])],['period','Период',[['today','Сегодня'],['7','Последние 7 дней'],['30','Последние 30 дней'],['90','Последние 90 дней']]],['client','Клиент',D.clients.map(c=>[c.id,c.name+' · '+c.id])]];}
function tLogScopeControls(){return uiCompactRadioGroup('Участие сотрудника',[['either','Все события'],['actor','Что он менял'],['target','Что меняли у него']].map(([v,label])=>[v,label,false,'data-tact="log-scope" data-tid="'+v+'"']),TJ.draftScope,'tm-logscope');}
function tJournalStaffLink(id,label,extra=''){
 const person=tPerson(id),name=label||person?.name||person?.email||'—';
 return person?'<button type="button" class="tm-person tm-journal-person'+(extra?' '+extra:'')+'" data-tact="journal-staff-view" data-tid="'+esc(id)+'" aria-haspopup="dialog">'+esc(name)+'</button>':esc(name);
}
function tJournalObject(x,client){
 if(client)return esc(client.name+' · '+client.id);
 const direct=tPerson(x.staffId);
 if(direct)return tJournalStaffLink(direct.id,direct.name||direct.email,'tm-journal-object');
 const related=tLogTargets(x).map(tPerson).filter(Boolean);
 return esc(x.target)+(related.length?'<span class="tm-journal-related">'+related.map(s=>tJournalStaffLink(s.id,s.name||s.email,'tm-journal-object')).join('')+'</span>':'');
}
function tLogRows(){const rows=tSorted(TLOG.filter(x=>tLogMatches(x)),TJ.sort,(x,k)=>({employee:x.who,action:x.action,section:tLogSection(x),change:tLogChange(x).join(' → '),time:tLogTime(x)})[k]);const columns=[['employee','Сотрудник'],['action','Действие'],['section','Раздел'],['change','Было → Стало'],['time','Дата и время']];
 return '<div class="table-scroll"><table class="demo-table tm-journal-table"><thead><tr>'+columns.map(([k,label])=>'<th aria-sort="'+(TJ.sort.key===k?(TJ.sort.dir===1?'ascending':'descending'):'none')+'">'+tSortButton(k,label,'log')+'</th>').join('')+'</tr></thead><tbody>'+rows.map(x=>{const [before,after]=tLogChange(x),client=D.clients.find(c=>c.id===x.clientId);return tr(['<div class="stack">'+tJournalStaffLink(tLogActor(x),x.who)+'<small>'+esc(tLogRole(x))+'</small></div>','<div class="stack"><b>'+esc(x.action)+'</b>'+(x.field?'<small>'+esc(x.field)+'</small>':'')+'</div>',esc(tLogSection(x)),'<div class="tm-journal-change"><span class="muted">'+tRoleLogDisplay(x,before)+'</span><span aria-hidden="true">→</span><span>'+tRoleLogDisplay(x,after)+'</span></div>'+(x.reason?'<small class="tp-log-reason">Причина: '+esc(x.reason)+'</small>':'')+'<small class="tm-journal-target">'+tJournalObject(x,client)+'</small>',uiTableDateTime(x.time)]);}).join('')+'</tbody></table></div>'+(rows.length?'':'<div class="tm-empty"><p>Нет событий по заданным условиям</p>'+tbtn('reset-log','Сбросить')+'</div>')+'<div class="tm-foot">Показано '+rows.length+' из '+TLOG.length+' событий</div>';
}
function tJournal(){
 const count=tFilterCount(TJ.filters),quick=tQuickFilter('log-rights','Изменения доступа',TLOG.filter(tLogRights).length,TJ.rights);
 const label=TJ.scope==='actor'?'Автор':TJ.scope==='target'?'Объект':'Сотрудник';
 const scopeLabel=TJ.scope==='actor'?'Что он менял':TJ.scope==='target'?'Что меняли у него':'Все события';
 const chips=TJ.filters.employee.map(id=>{const name=tPerson(id)?.name||id;return '<span class="tm-tag tm-rolechip"><span>'+esc(label+':')+'</span>'+tJournalStaffLink(id,name,'tm-journal-filter-person')+tClose('log-remove-employee','Сбросить фильтр: '+label+' · '+name,id,'tm-role-remove')+'</span>';}).join('');
 const context=chips?'<div class="tm-journal-context"><div class="tm-tags tm-journal-chips"><span class="muted">'+scopeLabel+'</span>'+chips+'</div></div>':'';
 return tSearchFilters('tm-logq','Поиск по журналу','Сотрудник, событие, значение',TJ.query,'clear-log-search',count,quick)+context+'<section class="block tm-journal"><div id="tm-loglist">'+tLogRows()+'</div></section>';
}
function tLogSearchChanged(input){TJ.query=input.value;const clear=document.querySelector('.tm-searchclear');if(clear)clear.hidden=!input.value;$('#tm-loglist').innerHTML=tLogRows();}
function tStaffHistoryLinks(s){
 const row=(scope,label)=>'<button type="button" class="btn quiet tm-history-link" data-tact="staff-log-'+scope+'" data-tid="'+esc(s.id)+'">'+label+'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>';
 return '<section class="tm-cardsection tm-card-history"><h3>История изменений</h3>'+row('actor','Что он менял')+row('target','Что меняли у него')+'</section>';
}
function tOpenStaffJournal(s,scope){
 if(!s||!['actor','target'].includes(scope))return;
 tResetJournal();
 TJ.origin={id:s.id,staffQuery:TM.staffQuery,filters:tCopyFilters(TM.filters),staffSort:{...TM.staffSort},off:TM.off,needs:TM.needs,draft:TM.cardDraft?.id===s.id?TM.cardDraft:null,scroll:modal.querySelector('.tm-staffcard')?.scrollTop||0};
 TJ.filters.employee=[s.id];TJ.scope=scope;TJ.draftScope=scope;
 TM.tab='log';TM.cardDraft=null;TM.avatarTicket=null;
 if(modal.open)modal.close();tRefresh();$('#tm-logq')?.focus({preventScroll:true});
}
function tOpenJournalStaff(s){
 if(TM.tab!=='log'||!s)return;
 const origin=TJ.origin?.id===s.id?TJ.origin:null;
 TM.cardTrail=[];TM.cardDraft=origin?.draft||null;TM.avatarTicket=null;
 if(origin)origin.draft=null;
 tStaffModal(s);
 const body=modal.querySelector('.tm-staffcard');if(body&&origin)body.scrollTop=origin.scroll||0;
}
