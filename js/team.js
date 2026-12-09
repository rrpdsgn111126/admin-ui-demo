'use strict';
const TM={edit:null,draft:null,roleEdit:null,roleDraft:null,off:false,led:null,log:false,query:'',action:'Все',seq:10,rseq:3,link:null};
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
const TLOG=[{time:'08.12.2026, 14:20',who:'Александр Дёмин',action:'Изменение роли',target:'Аналитик',change:'Демонстрационная роль обновлена'},{time:'08.12.2026, 11:40',who:'Александр Дёмин',action:'Отключение',target:'former@example.invalid',change:'Активен → Отключён'}];
const tbtn=(action,label,id='',cls='secondary')=>'<button type="button" class="'+cls+'" data-tact="'+action+'" data-tid="'+esc(id)+'">'+esc(label)+'</button>';
const tRole=id=>[...TRSYS,...TROLES].find(r=>r.id===id);
const tPerson=id=>D.team.find(s=>s.id===id);
const tCount=id=>D.team.filter(s=>s.role===id&&!s.disabled).length;
const tUsed=id=>D.team.some(s=>s.role===id);
const tLog=(action,target,change)=>TLOG.unshift({time:new Date().toLocaleString('ru-RU',{timeZone:'Asia/Dubai'}),who:'Александр Дёмин',action,target,change});
const tRefresh=()=>{if(S.view==='team')render();};
const tNote=s=>s.keys.length?'ключи: '+s.keys.join(', '):s.way==='Почта'?'входит кодом из письма':'ключа нет — ожидает привязки';
const tInput=(key,label,v='',type='text')=>'<input class="field tm-input" data-tfield="'+key+'" aria-label="'+esc(label)+'" type="'+type+'" value="'+esc(v)+'" autocomplete="off">';
const tRow=(label,content)=>'<div class="tm-fieldrow"><span>'+esc(label)+'</span><div>'+content+'</div></div>';
const tGroup=name=>'<h3 class="tm-group">'+name+'</h3>';
const tErr=()=>'<p class="tm-error" role="alert" id="tm-error"></p>';
const tOptions=(list,cur)=>list.map(([v,n,dis])=>'<option value="'+esc(v)+'"'+(v===cur?' selected':'')+(dis?' disabled':'')+'>'+esc(n)+'</option>').join('');
function teamLeave(){Object.assign(TM,{edit:null,draft:null,roleEdit:null,roleDraft:null,off:false,led:null,log:false,link:null,query:'',action:'Все'});}
function tStaffRow(s){const open=TM.edit===s.id;let action='';
 if(!s.self&&!s.disabled)action=s.way==='Почта'?tbtn('guide',s.sent?'Письмо ещё раз':'Письмо со входом',s.id):s.keys.length?tbtn('keys','Ключи',s.id):tbtn('invite','Ссылка на ключ',s.id);
 return '<div class="tm-staffrow'+(open?' tm-open':'')+(s.disabled?' tm-off':'')+'" data-staff="'+s.id+'"><div class="stack"><b>'+esc(s.name||s.email)+'</b><small>'+esc(s.email)+'</small><small class="'+(!s.keys.length&&s.way==='Ключ'&&!s.disabled?'tm-warning':'')+'">'+esc(s.disabled?'отключён '+s.disabledDate:tNote(s))+'</small></div><span>'+esc(tRole(s.role)?.name||'—')+'</span><span>'+esc(s.disabled?'—':s.way.toLowerCase())+'</span><span>'+(!s.disabled&&s.brands?.length?tbtn('led',s.brands.length+' '+(s.brands.length===1?'бренд':'бренда'),s.id,'tm-text'):'—')+'</span><div>'+action+'</div><div>'+(s.disabled?tbtn('restore','Вернуть',s.id):s.self||open||s.role==='warehouse'?'':tbtn('edit','Изменить',s.id))+'</div></div>'+
 (TM.led===s.id?'<div class="tm-led"><small>Ведёт аккаунт-менеджером:</small>'+s.brands.map(b=>tbtn('brand',b,'','secondary')).join('')+'</div>':'')+
 (open?tForm(false):'')+(TM.link?.id===s.id?'<div class="tm-link"><b>Ссылка на ключ для '+esc(s.email)+' — демонстрация</b><div class="tm-inline"><input class="field" readonly id="tm-link" value="'+esc(TM.link.value)+'">'+tbtn('copy','Скопировать',s.id)+'</div><small>Учебная ссылка не открывает кабинет и не привязывает устройство.</small></div>':'');}
function tForm(add){const d=TM.draft;const own=[...TROLES.filter(r=>!r.archived).map(r=>[r.id,r.name]),...TRSYS.map(r=>[r.id,r.name,r.id==='owner'&&(add||!d.keys?.length)]),['new','Новая роль']];
 const support=['support','lead'].includes(d.role);
 const levels=d.role==='new'?tRoleFields(d):'';
 return '<div class="'+(add?'block tm-add':'tm-edit')+'">'+(add?'<div class="bh"><h2>Новый сотрудник</h2><span class="sp"></span><span class="note">Демонстрационное добавление</span></div>':'')+
 tGroup('Контакты')+tRow('Имя',tInput('name','Имя',d.name))+tRow('Почта',add?tInput('email','Почта',d.email,'email'):'<span>'+esc(d.email)+'</span>')+(d.role==='manager'?tRow('Telegram',tInput('telegram','Telegram',d.telegram||'')):'')+
 tGroup('Доступ')+tRow('Роль','<select class="select tm-input" data-tfield="role" aria-label="Роль">'+tOptions(own,d.role)+'</select>')+
 (d.role==='warehouse'?tRow('Город склада','<select class="select" data-tfield="city" aria-label="Город склада">'+tOptions([['Москва','Москва'],['Дубай','Дубай']],d.city||'Москва')+'</select>'):'')+levels+
 tRow('Вход',support?'<div class="seg">'+['Ключ','Почта'].map(v=>tbtn('way',v,v,d.way===v?'on':'')).join('')+'</div>':'<span>только ключ</span>')+
 tRow('Адреса входа','<label class="tm-check"><input type="checkbox" data-tfield="restricted" '+(d.restricted?'checked':'')+'> Только с указанных адресов</label>'+(d.restricted?'<div class="stack">'+d.ips.map((v,i)=>'<div class="tm-inline">'+tInput('ip:'+i,'Тестовый IP '+(i+1),v)+tbtn('iprm','×',String(i))+'</div>').join('')+tbtn('ipadd','Добавить IP')+'<small>Используйте только учебные адреса, например 192.0.2.10.</small></div>':''))+
 tErr()+'<div class="tm-actions"><small>Изменения действуют только в демо.</small>'+(!add?tbtn('disable','Отключить',TM.edit):'')+tbtn('cancel','Отмена')+tbtn('save',add?'Добавить сотрудника':'Сохранить','','action')+'</div></div>';}
function tRoleFields(d){return tRow('Название роли',tInput('rname','Название роли',d.rname||''))+tRow('Разделы','<div class="tm-levels">'+TSECS.map((sec,i)=>'<div class="tm-level"><span>'+sec+'</span><div class="seg">'+TLEVEL.map((v,k)=>tbtn('level',v,i+':'+k,(d.levels?.[i]||'—')===v?'on':'')).join('')+'</div></div>').join('')+(d.levels?.[1]==='Правка'?'<div class="tm-extra"><small>Дополнительные права в разделе «Клиенты»</small>'+TEXTRAS.map(x=>'<label class="tm-check"><input type="checkbox" data-textra="'+esc(x)+'" '+((d.extras||[]).includes(x)?'checked':'')+'>'+esc(x)+'</label>').join('')+'</div>':'')+'</div>');}
function tRoleEditor(){return '<div class="tm-edit">'+tRoleFields(TM.roleDraft)+tErr()+'<div class="tm-actions"><small>Настройки применятся к демонстрационной роли.</small>'+tbtn('cancel-role','Отмена')+tbtn('save-role','Сохранить','','action')+'</div></div>';}
function tRoles(){return '<section class="block tm-roles"><div class="bh"><h2>Роли</h2><span class="sp"></span>'+tbtn('new-role','Новая роль')+'</div><div class="table-scroll"><table class="demo-table tm-matrix"><thead><tr>'+['Роль',...TSECS,'Людей',''].map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+[...TRSYS,...TROLES.filter(r=>!r.archived)].map(r=>'<tr data-role="'+r.id+'"><td><b>'+esc(r.name)+'</b>'+(r.system?'<small class="tm-system">Встроенная</small>':'')+'</td>'+TSECS.map((_,i)=>{const v=r.levels[i]||'—';return '<td><span class="tm-leveltag '+(v==='Правка'?'tm-edit-tag':v==='Просмотр'?'tm-view-tag':'')+'">'+esc(v.toLowerCase())+'</span></td>';}).join('')+'<td>'+(tCount(r.id)||'—')+'</td><td>'+(!r.system?tbtn('edit-role','Изменить',r.id)+(tUsed(r.id)?'':tbtn('archive','В архив',r.id)):'')+'</td></tr>'+(TM.roleEdit===r.id?'<tr><td colspan="10">'+tRoleEditor()+'</td></tr>':'')).join('')+'</tbody></table></div>'+(TM.roleEdit==='new'?tRoleEditor():'')+'<div class="tm-foot">Просмотр — только просмотр раздела. Правка — работа в разделе. «—» — раздел недоступен. Матрица демонстрационная, реальный доступ не меняется.</div></section>';}
function tLogRows(){let rows=TLOG.filter(x=>(TM.action==='Все'||x.action===TM.action)&&Object.values(x).join(' ').toLowerCase().includes(TM.query.toLowerCase()));return rows.length?table(['Время','Сотрудник','Действие','Объект','Изменение'],rows.map(x=>tr([esc(x.time),esc(x.who),esc(x.action),esc(x.target),esc(x.change)]))):noRows;}
function tJournal(){return '<section class="block"><button type="button" class="tm-fold" data-tact="log" aria-expanded="'+TM.log+'"><h2>Журнал изменений</h2><span class="sp"></span><small>записи нельзя изменить или удалить</small><span>'+ (TM.log?'⌃':'⌄')+'</span></button>'+(TM.log?'<div class="tm-logbar"><input class="search" id="tm-logq" placeholder="Сотрудник, событие, значение" aria-label="Поиск по журналу" value="'+esc(TM.query)+'"><select class="select" id="tm-logaction" aria-label="Действие">'+tOptions(['Все',...new Set(TLOG.map(x=>x.action))].map(x=>[x,x]),TM.action)+'</select></div><div id="tm-loglist">'+tLogRows()+'</div>':'')+'</section>';}
function teamRender(){const live=D.team.filter(s=>!s.disabled),off=D.team.filter(s=>s.disabled),stuck=live.filter(s=>s.way==='Ключ'&&!s.keys.length).length;
 return heading('Команда')+(TM.edit==='new'?tForm(true):'')+'<section class="block tm-staff"><div class="bh"><h2>Сотрудники</h2><span class="sp"></span>'+(stuck?'<span class="status warn">'+stuck+' ожидают привязки ключа</span>':'')+(TM.edit==='new'?'':tbtn('add','＋ Добавить сотрудника'))+'</div><div class="table-scroll"><div class="tm-staffinner"><div class="tm-staffrow tm-header"><span>Имя и почта</span><span>Роль</span><span>Вход</span><span>Ведёт брендов</span><span></span><span></span></div>'+live.map(tStaffRow).join('')+(off.length?'<button type="button" class="tm-offbtn" data-tact="off" aria-expanded="'+TM.off+'">Отключённые <span class="status">'+off.length+'</span> '+(TM.off?'⌃':'⌄')+'</button>':'')+(TM.off?off.map(tStaffRow).join(''):'')+'</div></div><div class="tm-foot">Сотрудники и способы входа — вымышленные. Приглашения, отключение и восстановление имитируются в браузере.</div></section>'+tRoles()+tJournal();}
function tStart(id){TM.roleEdit=null;TM.link=null;TM.edit=id;const s=id==='new'?null:tPerson(id);TM.draft=s?{...s,ips:[...(s.ips||[])],restricted:!!s.ips?.length}:{name:'',email:'',role:'r1',way:'Ключ',keys:[],ips:[],restricted:false,city:'Москва'};tRefresh();}
function tError(msg){const el=$('#tm-error');if(el)el.textContent=msg;else notify(msg);}
function tRoleValid(d,id){const name=(d.rname||'').trim();if(!name||[...TRSYS,...TROLES].some(r=>r.id!==id&&!r.archived&&r.name.toLowerCase()===name.toLowerCase())){tError('Укажите уникальное название роли.');return false;}if(!d.levels?.some(v=>v!=='—')){tError('Выберите хотя бы один раздел.');return false;}return true;}
function tSave(){const d=TM.draft,add=TM.edit==='new',name=d.name.trim(),email=d.email.trim().toLowerCase();if(!name){tError('Укажите имя.');return;}if(!/^[^\s@]+@example\.invalid$/.test(email)){tError('Используйте тестовую почту @example.invalid.');return;}if(D.team.some(s=>s.id!==TM.edit&&s.email===email)){tError('Эта почта уже в списке.');return;}
 if(d.restricted&&(!d.ips.length||d.ips.some(v=>!/^192\.0\.2\.(?:[0-9]{1,3})(?:\/(?:[0-9]|[12][0-9]|3[0-2]))?$/.test(v)||Number(v.split('.')[3].split('/')[0])>255))){tError('Укажите учебные адреса из диапазона 192.0.2.0/24.');return;}
 if(d.role==='new'){if(!tRoleValid(d))return;const r={id:'r'+TM.rseq++,name:d.rname.trim(),levels:[...d.levels],extras:[...(d.extras||[])]};TROLES.push(r);d.role=r.id;tLog('Создание роли',r.name,'Новая роль');}
 const s=add?{id:'s'+TM.seq++,keys:[]}:tPerson(TM.edit),old=add?'Новый сотрудник':tRole(s.role)?.name;
 Object.assign(s,{name,email,role:d.role,way:['support','lead'].includes(d.role)?d.way:'Ключ',ips:d.restricted?d.ips:[],telegram:d.role==='manager'?d.telegram:'',city:d.role==='warehouse'?d.city:''});
 if(add)D.team.push(s);tLog(add?'Добавление':'Изменение сотрудника',s.email,old+' → '+tRole(s.role).name);TM.edit=null;TM.draft=null;if(add&&s.way==='Ключ'){TM.link={id:s.id,value:'DEMO-INVITE-'+s.id};}else if(add){s.sent=true;}tRefresh();notify('Сохранено в демо');}
function tConfirm(title,body,fn){show(title,'<p>'+esc(body)+'</p>',()=>{fn();return true;});}
function tKeys(id){const s=tPerson(id);show('Ключи','<p class="muted">'+esc(s.email)+'</p>'+s.keys.map((k,i)=>'<div class="demo-row"><span class="stack">'+esc(k)+'</span>'+tbtn('key-remove','Отозвать',id+':'+i)+'</div>').join('')+'<div class="modal-inner">'+tbtn('key-more','Ещё ключ',id)+'</div><small>Только демонстрационные устройства.</small>');}
function tInvite(s){TM.link={id:s.id,value:'DEMO-INVITE-'+String(TM.seq++).padStart(4,'0')};tLog('Приглашение',s.email,'Создан учебный код');tRefresh();notify('Учебный код готов');}
function tClick(a,id){let s=tPerson(id),d=TM.draft;
 if(a==='add'||a==='edit'){tStart(a==='add'?'new':id);return;}
 if(a==='cancel'){TM.edit=null;TM.draft=null;}
 else if(a==='save'){tSave();return;}
 else if(a==='way'){d.way=id;}
 else if(a==='ipadd'){d.ips.push('192.0.2.10');}
 else if(a==='iprm'){d.ips.splice(Number(id),1);}
 else if(a==='off'){TM.off=!TM.off;}
 else if(a==='led'){TM.led=TM.led===id?null:id;}
 else if(a==='brand'){go('brands');return;}
 else if(a==='invite'){tInvite(s);return;}
 else if(a==='copy'){const el=$('#tm-link');el.select();if(navigator.clipboard)navigator.clipboard.writeText(el.value).then(()=>notify('Скопировано')).catch(()=>notify('Код выделен — Ctrl+C'));else notify('Код выделен — Ctrl+C');return;}
 else if(a==='guide'){s.sent=true;tLog('Приглашение',s.email,'Имитация письма');notify('Демо: письмо не отправлено');}
 else if(a==='keys'){tKeys(id);return;}
 else if(a==='key-more'){modal.close();tInvite(s);return;}
 else if(a==='key-remove'){const [sid,i]=id.split(':');const p=tPerson(sid);modal.close();tConfirm('Отозвать ключ','Отозвать тестовое устройство?',()=>{p.keys.splice(Number(i),1);tLog('Изменение сотрудника',p.email,'Учебный ключ отозван');});return;}
 else if(a==='disable'){tConfirm('Отключить сотрудника','Сотрудник переместится в список отключённых.',()=>{s.disabled=true;s.disabledDate=new Date().toLocaleDateString('ru-RU');TM.edit=null;TM.draft=null;TM.off=true;tLog('Отключение',s.email,'Активен → Отключён');});return;}
 else if(a==='restore'){tConfirm('Вернуть сотрудника','Восстановить демонстрационного сотрудника?',()=>{s.disabled=false;tLog('Восстановление',s.email,'Отключён → Активен');});return;}
 else if(a==='new-role'||a==='edit-role'){TM.edit=null;TM.draft=null;TM.roleEdit=a==='new-role'?'new':id;const r=tRole(id);TM.roleDraft={rname:r?.name||'',levels:TSECS.map((_,i)=>r?.levels[i]||'—'),extras:[...(r?.extras||[])]};}
 else if(a==='cancel-role'){TM.roleEdit=null;TM.roleDraft=null;}
 else if(a==='level'){const [i,k]=id.split(':').map(Number);const draft=TM.roleDraft||d;draft.levels[i]=TLEVEL[k];if(i===1&&k!==2)draft.extras=[];}
 else if(a==='save-role'){const r=TM.roleDraft;if(!tRoleValid(r,TM.roleEdit))return;const existing=tRole(TM.roleEdit);if(existing){existing.name=r.rname.trim();existing.levels=[...r.levels];existing.extras=[...(r.extras||[])];}else TROLES.push({id:'r'+TM.rseq++,name:r.rname.trim(),levels:[...r.levels],extras:[...(r.extras||[])]});tLog(existing?'Изменение роли':'Создание роли',r.rname,'Настройки обновлены');TM.roleEdit=null;TM.roleDraft=null;notify('Роль сохранена');}
 else if(a==='archive'){const r=tRole(id);if(tUsed(id))return;tConfirm('В архив','Архивировать демонстрационную роль?',()=>{r.archived=true;tLog('Изменение роли',r.name,'В архив');});return;}
 else if(a==='log'){TM.log=!TM.log;}
 tRefresh();}
document.addEventListener('click',e=>{const b=e.target.closest('[data-tact]');if(b&&S.view==='team')tClick(b.dataset.tact,b.dataset.tid||'');});
document.addEventListener('input',e=>{if(S.view!=='team')return;const el=e.target,k=el.dataset.tfield;if(el.id==='tm-logq'){TM.query=el.value;$('#tm-loglist').innerHTML=tLogRows();return;}if(!k||el.tagName==='SELECT'||el.type==='checkbox')return;const d=TM.roleDraft||TM.draft;if(!d)return;if(k.startsWith('ip:'))d.ips[Number(k.slice(3))]=el.value;else d[k]=el.value;});
document.addEventListener('change',e=>{if(S.view!=='team')return;const el=e.target,k=el.dataset.tfield;if(el.dataset.textra){const draft=TM.roleDraft||TM.draft;const x=el.dataset.textra;let set=new Set(draft.extras||[]);if(el.checked)set.add(x);else set.delete(x);if(x==='Проверка личности'&&el.checked)set.add('Данные клиента');if(x==='Данные клиента'&&!el.checked)set.delete('Проверка личности');draft.extras=[...set];tRefresh();return;}if(el.id==='tm-logaction'){TM.action=el.value;$('#tm-loglist').innerHTML=tLogRows();return;}const d=TM.draft;if(!k||!d)return;if(k==='restricted'){d.restricted=el.checked;if(d.restricted&&!d.ips.length)d.ips=['192.0.2.10'];tRefresh();}else if(k==='role'){d.role=el.value;if(!['support','lead'].includes(d.role))d.way='Ключ';if(d.role==='new'){d.rname='';d.levels=TSECS.map(()=> '—');d.extras=[];}tRefresh();}else if(k==='city')d.city=el.value;});