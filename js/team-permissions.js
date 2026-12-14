'use strict';
// T-05: one synthetic permission catalogue for role editor, staff and comparison.
// Explicit action sets only: future actions are never automatically granted.
const TP_SECTIONS = [
 ['summary','Сводка',[['view','Смотреть сводку','read']]],
 ['clients','Клиенты',[
  ['find','Найти клиента','read'],['list','Смотреть список','read'],['contacts','Смотреть контакты','read'],['note','Добавить заметку','write'],['status','Изменить статус','write'],['request','Работать с заявками','write'],['archive','Архивировать запись','write'],
  ['edit','Изменить данные','protected'],['verify','Проверка личности','protected'],['balance','Изменить тестовый баланс','protected'],['tariff','Изменить тестовый тариф','protected'],['limit','Системная настройка','exclusive'],['personal','Особые настройки','exclusive']]],
 ['transactions','Транзакции',[['view','Смотреть операции','read'],['approve','Подтвердить тестовое действие','protected']]],
 ['funnel','Воронка',[['view','Смотреть отчёт','read'],['edit','Изменить настройки','write'],['chains','Системная настройка','exclusive']]],
 ['affiliate','Партнёрка',[['view','Смотреть настройки','read'],['edit','Изменить настройки','write']]],
 ['support','Поддержка',[['read','Смотреть обращения','read'],['reply','Ответить на обращение','write'],['agent','Системная настройка','exclusive']]],
 ['brands','Бренды',[['view','Смотреть бренды','read'],['apply','Создать тестовую заявку','write'],['launch','Изменить статус заявки','write']]],
 ['topup','Проверка пополнений',[['view','Смотреть список','read'],['escalate','Добавить комментарий','write'],['decision','Подтвердить тестовое действие','protected']]],
 ['plastic','Пластик',[['view','Смотреть список','read'],['shipping','Изменить статус','write']]],
 ['agents','Агенты',[['view','Смотреть список','read'],['stop','Изменить статус','write']]],
 ['checks','Проверки',[['view','Смотреть список','read']]],
 ['journal','Журнал изменений',[['view','Смотреть журнал','read']]],
 ['team','Команда',[['manage','Управлять тестовой командой','exclusive']]],
 ['wallets','Кошельки',[['access','Доступ','exclusive']]],['rollback','Откат выкатки',[['access','Доступ','exclusive']]]
].map(([id,name,actions])=>({id,name,actions:actions.map(([key,label,type])=>({id:id+'.'+key,label,type,section:id}))}));
const TP_ACTIONS = TP_SECTIONS.flatMap(s=>s.actions), TP_BY_ID = new Map(TP_ACTIONS.map(a=>[a.id,a]));
const TP_ALIASES={'Журнал':'journal','Журнал изменений':'journal','White Label':'brands','White Labels':'brands','Бренды':'brands','Команда поддержки':'team'};
const TP_LEGACY_EXTRA={'Данные клиента':'clients.edit','Проверка личности':'clients.verify','Тарифы клиента':'clients.tariff','Корректировка баланса':'clients.balance','Личные разрешения':'clients.personal','Личные разрешения клиентам':'clients.personal'};
// Known built-in capabilities without a matching action in the approved catalogue are kept
// as legacy, read-only notices; no speculative permission escalation.
const tpSection = name=>TP_SECTIONS.find(s=>s.id===name||s.name===name||s.id===TP_ALIASES[name]);
function tpNormalize(ids){const set=new Set(ids||[]);return TP_ACTIONS.filter(a=>set.has(a.id)).map(a=>a.id);}
function tpIds(r){
 if(!r)return [];
 if(Array.isArray(r.permissions))return tpNormalize(r.permissions);
 if(r.system&&r.id==='owner')return TP_ACTIONS.map(a=>a.id);
 const ids=[];
 (r.levels||[]).forEach((level,i)=>{const sec=tpSection(TSECS[i]);if(!sec||!level||level==='—')return;
  if(level==='Поиск'){if(sec.id==='clients')ids.push('clients.find');return;}
  ids.push(...sec.actions.filter(a=>a.type==='read'||(level==='Правка'&&a.type==='write')).map(a=>a.id));});
 for(const name of r.specialSections||[]){const sec=tpSection(name);if(sec)ids.push(...sec.actions.filter(a=>a.type==='read').map(a=>a.id));}
 for(const name of r.extras||[]){const id=TP_LEGACY_EXTRA[name];if(id&&TP_BY_ID.get(id).type!=='exclusive')ids.push(id);}
 return tpNormalize(ids);
}
function tpUnion(roles){return tpNormalize(roles.flatMap(tpIds));}
function tpState(sec,ids){const available=sec.actions.filter(a=>a.type!=='exclusive'),count=available.filter(a=>ids.includes(a.id)).length;return {count,total:available.length,state:count===0?'none':count===available.length?'all':'some'};}
function tpActor(){return D.team.find(s=>s.self);}
function tpActorOwner(actor=tpActor()){return !!actor&&!actor.disabled&&tRoleIds(actor).includes('owner');}
function tpActorKey(actor=tpActor()){return !!actor&&!actor.disabled&&actor.way==='Ключ'&&!!actor.keys?.length;}
function tpCanChange(a,actor=tpActor()){
 if(!a||a.type==='exclusive'||!tpActorKey(actor))return false;
 if(tpActorOwner(actor))return true;
 return a.type!=='protected'&&tpUnion(tRoleIds(actor).map(tRole)).includes(a.id);
}
function tpCanManageStaff(s,actor=tpActor()){if(!tpActorKey(actor)||!s||s.self||s.disabled||tHasRole(s,'warehouse'))return false;if(tpActorOwner(actor))return !tHasRole(s,'owner')||D.team.filter(p=>!p.disabled&&tHasRole(p,'owner')).length>1;return tHasRole(actor,'lead')&&tRoleIds(s).every(id=>['support','lead'].includes(id));}
function tpCanAssign(r,actor=tpActor()){
 if(!r||r.archived||!tpActorKey(actor))return false;
 if(tpActorOwner(actor))return true;
 const own=tpUnion(tRoleIds(actor).map(tRole));return r.id!=='owner'&&tpIds(r).every(id=>TP_BY_ID.get(id)?.type!=='protected'&&own.includes(id))&&tpLegacy(r).length===0;
}
function tpLegacy(r){if(r?.system&&r.id==='owner')return [];return [...new Set([...(r?.legacy||[]),...(r?.specialSections||[]).filter(n=>!tpSection(n)||n==='Команда поддержки'||tpSection(n).actions.every(a=>a.type==='exclusive')),...(r?.extras||[]).filter(n=>!TP_LEGACY_EXTRA[n]||TP_BY_ID.get(TP_LEGACY_EXTRA[n])?.type==='exclusive')])];}
function tpLabels(r){const ids=tpIds(r);return [...new Set([...TP_SECTIONS.filter(s=>s.actions.some(a=>ids.includes(a.id))).map(s=>s.name),...tpLegacy(r)])];}
function tpEffective(s){const roles=tRoleIds(s).map(tRole);return {permissions:tpUnion(roles),legacy:[...new Set(roles.flatMap(tpLegacy))]};}
function tpSnapshot(r){return {rname:r.name,description:r.description||'',permissions:tpIds(r),legacy:tpLegacy(r)};}
function tpDraft(d){if(!Array.isArray(d.permissions))d.permissions=tpIds(d);if(!Array.isArray(d.legacy))d.legacy=[];return d;}
function tpDirty(r,d){if(!d)return false;return !r||JSON.stringify(tpSnapshot(r))!==JSON.stringify({rname:d.rname,description:d.description||'',permissions:tpNormalize(d.permissions),legacy:d.legacy||[]});}
const TP_OPEN=new Set();
function tpSet(d,key,checked,actor=tpActor()){
 tpDraft(d);const sec=TP_SECTIONS.find(s=>s.id===key),a=TP_BY_ID.get(key),items=(sec?sec.actions:[a]).filter(x=>tpCanChange(x,actor));
 const ids=new Set(d.permissions);for(const item of items){if(checked)ids.add(item.id);else ids.delete(item.id);}d.permissions=tpNormalize([...ids]);return d.permissions;
}
function tpLock(){return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';}
function tpArrow(){return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';}
function tpCheck(id,checked,mixed,disabled,label,kind){return '<label class="tp-check'+(disabled?' is-disabled':'')+'"><input type="checkbox" data-tp-check="'+kind+'" data-tp-id="'+esc(id)+'" aria-label="'+esc(label)+'"'+(mixed?' data-tp-mixed="1" aria-checked="mixed"':'')+(checked?' checked':'')+(disabled?' disabled':'')+'><span class="tp-checkmark" aria-hidden="true"></span></label>';}
function tpEditor(d,readOnly=false,ownerRole=false,sourceRoles=[]){
 const ids=tpIds(d),actor=tpActor();readOnly=readOnly||!tpActorKey(actor);
 const source=id=>sourceRoles.filter(r=>tpIds(r).includes(id)).map(r=>r.name).join(', ');
 return '<div class="tp-editor">'+(!tpActorKey(actor)&&!sourceRoles.length?'<p class="tp-hint">Для изменения разрешений нужен вход ключом.</p>':'')+TP_SECTIONS.map(sec=>{
  const state=tpState(sec,ids),exclusive=!state.total,open=TP_OPEN.has(sec.id),allowed=sec.actions.some(a=>tpCanChange(a,actor)),owned=ownerRole&&sec.actions.every(a=>ids.includes(a.id));
  const summary=owned?'Весь раздел':exclusive?'Только у владельца':state.state==='all'?'Весь раздел':state.state==='some'?'Выбрано '+state.count+' из '+state.total:'Нет доступа';
  return '<section class="tp-section" data-tp-section="'+sec.id+'"><div class="tp-section-head">'+(exclusive?'<span class="tp-lock">'+tpLock()+'</span>':tpCheck(sec.id,owned||state.state==='all',state.state==='some',readOnly||!allowed,sec.name+' — все действия','section'))+'<button class="tp-expand" type="button" data-tp-expand="'+sec.id+'" aria-expanded="'+open+'"><span class="tp-section-title'+(exclusive&&!owned?' tp-muted':'')+'">'+esc(sec.name)+'</span><span class="tp-status">'+esc(summary)+'</span>'+tpArrow()+'</button></div><div class="tp-actions"'+(open?'':' hidden')+'>'+sec.actions.map(a=>{
   const on=ids.includes(a.id),isExclusive=a.type==='exclusive',locked=a.type==='protected',can=!readOnly&&tpCanChange(a,actor),hint=isExclusive?'Только у владельца — не раздаётся':locked?'Включает только владелец':!can&&!readOnly?'Нет права назначать':sourceRoles.length&&on?'Из роли: '+source(a.id):'';
   return '<div class="tp-action'+(isExclusive&&!on?' tp-muted':'')+'">'+(isExclusive?'<span class="tp-lock">'+tpLock()+'</span>':tpCheck(a.id,on,false,!can,a.label,'action'))+'<div class="tp-action-copy"><span>'+esc(a.label)+'</span>'+(hint?'<small>'+esc(hint)+'</small>':'')+(sourceRoles.length&&on&&(locked||isExclusive)?'<small>Из роли: '+esc(source(a.id))+'</small>':'')+'</div>'+(locked?'<span class="tp-lock" title="Включает только владелец">'+tpLock()+'</span>':'')+'</div>';}).join('')+'</div></section>';}).join('')+(tpLegacy(d).length?'<div class="tp-legacy"><small>Прежние возможности без точного соответствия в каталоге</small><div class="tm-tags">'+tpLegacy(d).map(x=>'<span class="tm-tag">'+esc(x)+'</span>').join('')+'</div></div>':'')+'</div>';
}
function tpDelta(before,after){const a=tpIds(before),b=tpIds(after);return {added:b.filter(id=>!a.includes(id)),removed:a.filter(id=>!b.includes(id))};}
function tpAffected(r,d,selected=[]){const staff=r?D.team.filter(s=>!s.disabled&&tHasRole(s,r.id)):selected.map(tPerson).filter(s=>s&&!s.disabled);let changed=0;for(const s of staff){const other=tRoleIds(s).filter(id=>id!==r?.id).map(tRole),a=tpUnion(r?[...other,r]:other),b=tpUnion([...other,d]);if(JSON.stringify(a)!==JSON.stringify(b))changed++;}return {total:staff.length,changed};}
function tpDescribe(r){return TP_SECTIONS.map(s=>{const ids=tpIds(r),labels=s.actions.filter(a=>ids.includes(a.id)).map(a=>a.label);return labels.length?s.name+': '+labels.join(', '):'';}).filter(Boolean).join(' · ')||'—';}
function tpRoleValid(d,id){if(!tpActorKey()){tError('Для сохранения нужен вход ключом.');return false;}const name=(d.rname||'').trim();if(!name||[...TRSYS,...TROLES].some(r=>r.id!==id&&!r.archived&&r.name.toLowerCase()===name.toLowerCase())){tError('Укажите уникальное название роли.');return false;}if(!tpIds(d).length){tError('Выберите хотя бы одно разрешение.');return false;}const delta=tpDelta(tRole(id),d);if([...delta.added,...delta.removed].some(id=>!tpCanChange(TP_BY_ID.get(id)))){tError('Недостаточно прав для изменения разрешений.');return false;}return true;}
function tpRecord(d,id){return {id,name:d.rname.trim(),description:(d.description||'').trim(),permissions:tpNormalize(tpIds(d)),legacy:[...(d.legacy||[])],version:1};}
function tpHistory(r){return TLOG.filter(x=>x.roleId===r.id||(!x.roleId&&x.target===r.name&&['Создание роли','Изменение роли'].includes(x.action)));}
function tpRoleHistory(r){const rows=tpHistory(r);return rows.length?rows.map(x=>'<div class="tp-history-row"><small>'+esc(x.time+' · '+x.who)+'</small><span>'+esc(x.change||x.action)+'</span>'+(x.reason?'<small>Причина: '+esc(x.reason)+'</small>':'')+'</div>').join(''):'<p class="tm-cardempty">Нет записей</p>';}
function tpRoleBody(r){const d=r.system?tpSnapshot(r):tpDraft(TM.roleDraft),readValue=v=>'<div class="tm-tags">'+esc(v)+'</div>';
 const people=D.team.filter(s=>tHasRole(s,r.id)&&!s.disabled).map(s=>tRoleCardRow(s.name||s.email,readValue(s.email||'—'),'<button type="button" class="tm-person" data-tact="role-staff-view" data-tid="'+esc(s.id)+'" aria-haspopup="dialog">'+esc(s.name||s.email)+'</button>')).join('');
 const description=r.system||!tpActorKey()?'<p>'+esc(d.description||'—')+'</p>':'<textarea class="field tp-description" data-tfield="description" aria-label="Описание роли" rows="2" placeholder="Описание роли">'+esc(d.description||'')+'</textarea>';
 const meta=r.id==='new'?'':'<div class="tp-meta"><small>Версия '+(r.version||1)+'</small><small>'+esc(tpHistory(r)[0]?.who||'—')+' · '+esc(tRoleModified(r))+'</small></div>';
 return '<section class="tm-staff-summary"><h3>Описание</h3>'+description+meta+'</section><section class="tm-staff-summary"><h3>Разрешения</h3><small>Демонстрационный набор действий, не реальные права. Новые разрешения автоматически не добавляются.</small>'+tpEditor(d,!!r.system,r.id==='owner')+'</section>'+(r.id==='new'?'<section class="tm-staff-summary tm-card-history"><h3>Сотрудники</h3>'+tEmployeePickerField('role')+'<small>Роль будет назначена выбранным сотрудникам после сохранения.</small></section>':tRoleTable('Сотрудники',people||'<p class="tm-cardempty" role="row"><span role="cell">Нет сотрудников</span></p>','',true)+'<section class="tm-staff-summary tm-card-history"><h3>История изменений</h3>'+tpRoleHistory(r)+'</section>')+(r.system?'':tErr());
}
function tpStaffAccess(s){const roles=tRoleIds(s).map(tRole),r=tpEffective(s),parts=tpLabels(r);return '<details class="tp-staffdetails"'+(s.permissionsOpen?' open':'')+'><summary class="tm-cardfield"><span>Разрешения</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary>'+tpEditor(r,true,tRoleIds(s).includes('owner'),roles)+'</details>'+tCardChipRow('Доступ',parts.length?'<div class="tm-tags">'+parts.map(x=>'<span class="tm-tag">'+esc(x)+'</span>').join('')+'</div>':'<span class="muted">—</span>','tm-accessrow');}
document.addEventListener('toggle',e=>{if(e.target.matches?.('.tp-staffdetails')&&e.target.isConnected&&modal.contains(e.target)&&TM.cardDraft)TM.cardDraft.permissionsOpen=e.target.open;},true);
function tpCompareRows(a,b){const x=tpIds(a),y=tpIds(b);return '<label class="tm-check tp-compare-toggle"><input type="checkbox" id="tp-differences"> Только различия</label><table class="demo-table tm-compare tp-compare"><thead><tr><th>Раздел / действие</th><th>'+esc(a.name)+'</th><th>'+esc(b.name)+'</th></tr></thead><tbody>'+TP_SECTIONS.map(s=>'<tr class="tp-compare-section" data-tp-diff-group="'+s.id+'"><th colspan="3">'+esc(s.name)+'</th></tr>'+s.actions.map(p=>{const l=x.includes(p.id),r=y.includes(p.id);return '<tr data-tp-compare="'+s.id+'" data-tp-same="'+(l===r)+'" class="'+(l!==r?'tm-different':'')+'"><td>'+esc(p.label)+'</td><td>'+ (l?'✓':'—')+'</td><td>'+(r?'✓':'—')+'</td></tr>';}).join('')).join('')+'</tbody></table>';}
function tpCompareFilter(enabled){const rows=[...document.querySelectorAll('[data-tp-compare]')];rows.forEach(r=>r.hidden=enabled&&r.dataset.tpSame==='true');document.querySelectorAll('[data-tp-diff-group]').forEach(g=>g.hidden=enabled&&!rows.some(r=>r.dataset.tpCompare===g.dataset.tpDiffGroup&&!r.hidden));}
function tpSummaryCell(r,name){const sec=tpSection(name);if(!sec)return '—';const ids=tpIds(r),s=tpState(sec,ids);return r.id==='owner'?'Весь':s.state==='all'?'Весь':s.state==='some'?s.count+' из '+s.total:'—';}
function tpList(ids){return ids.length?'<ul class="tp-delta">'+ids.map(id=>{const a=TP_BY_ID.get(id);return '<li>'+esc(tpSection(a.section).name+' — '+a.label)+'</li>';}).join('')+'</ul>':'<p class="muted">Нет изменений</p>';}
let TP_CONFIRM=null;
function tpConfirmRole(inline=false){const d=inline?TM.draft:TM.roleDraft,r=inline?null:tRole(TM.roleEdit);if(!d||r?.system||!tpRoleValid(d,r?.id))return;
 const employeeIds=inline?[]:[...new Set(d.employeeIds||[])];if(employeeIds.some(id=>!tCanManageRoles(tPerson(id)))){tError('Один из сотрудников недоступен для назначения роли.');return;}
 const delta=tpDelta(r,d),secure=[...delta.added,...delta.removed].filter(id=>TP_BY_ID.get(id).type==='protected'),affected=inline?{total:1,changed:1}:tpAffected(r,d,employeeIds);
 const old=r?tpDescribe(r):'—';TP_CONFIRM={inline,d,r,employeeIds,delta,secure,old,signature:JSON.stringify(d)};
 show('Подтверждение изменений','<div class="tp-confirm"><p>Роль: <b>'+esc(d.rname)+'</b></p><h3>Откроется</h3>'+tpList(delta.added)+'<h3>Закроется</h3>'+tpList(delta.removed)+(secure.length?'<h3>Защищённые разрешения</h3>'+tpList(secure)+'<label for="tp-reason">Причина изменения (обязательно)</label><textarea class="field tp-description" id="tp-reason" rows="3"></textarea>':'')+'<p><b>Роль затронет '+affected.total+' сотрудников</b><br>Фактический набор прав изменится у '+affected.changed+'. Изменения вступят в силу сразу.</p><small>Подтверждение ключом имитируется. Реальная авторизация не выполняется.</small>'+tErr()+'</div>',null,tbtn('tp-confirm-back','Отмена')+tbtn('tp-confirm-save','Сохранить — коснуться ключа','','action'),'',false);}
function tpConfirmBack(){const c=TP_CONFIRM;TP_CONFIRM=null;if(!c)return;if(c.inline){modal.close();return;}if(c.r)tRoleModal(c.r);else tpShowNew(c.d);}
function tpConfirmSave(){const c=TP_CONFIRM;if(!c||JSON.stringify(c.d)!==c.signature||!tpRoleValid(c.d,c.r?.id))return;const reason=($('#tp-reason')?.value||'').trim();if(c.secure.length&&!reason){tError('Укажите причину изменения защищённых разрешений.');$('#tp-reason')?.focus();return;}if(c.employeeIds.some(id=>!tCanManageRoles(tPerson(id)))){tError('Один из сотрудников недоступен для назначения роли.');return;}
 TP_CONFIRM=null;if(c.inline){TM.tpApproval={draft:c.d,signature:c.signature,reason};modal.close();tSave();return;}
 const d=c.d,r=c.r||tpRecord(d,'r'+TM.rseq++),staffIds=c.r?D.team.filter(s=>tHasRole(s,r.id)).map(s=>s.id):c.employeeIds;
 if(c.r){Object.assign(r,{name:d.rname.trim(),description:(d.description||'').trim(),permissions:tpNormalize(tpIds(d)),legacy:[...(d.legacy||[])],version:(r.version||1)+1});}else TROLES.push(r);
 tLog(c.r?'Изменение роли':'Создание роли',r.name,'Разрешения: +'+c.delta.added.length+' / −'+c.delta.removed.length,{roleId:r.id,staffIds,field:'Разрешения роли',before:c.old,after:tpDescribe(r),reason,rights:true});
 if(!c.r&&c.employeeIds.length)tRoleAssignEmployees(r,c.employeeIds);
 if(c.r){TM.roleDraft=tpSnapshot(r);tRefresh();tRoleModal(r);}else{TM.roleEdit=null;TM.roleDraft=null;modal.close();tRefresh();}notify('Роль сохранена');}
function tpShowNew(d={rname:'',description:'',permissions:[],legacy:[],employeeIds:[]}){TM.edit=null;TM.draft=null;TM.roleView='new';TM.roleEdit='new';TM.roleDraft=d;const header='<div class="tm-newrole-head"><h2 id="demo-modal-title">Новая роль</h2><input class="field" id="tm-new-role-name" data-tfield="rname" aria-label="Название роли" placeholder="Введите название" autocomplete="off" value="'+esc(d.rname)+'"></div>';show('Новая роль','<div class="tm-staffcard tm-rolecard">'+tpRoleBody({id:'new'})+'</div>',null,tbtn('cancel-role','Отмена')+tbtn('save-role','Сохранить','','action'),header,false);$('#tm-new-role-name')?.focus({preventScroll:true});}
function tpCopy(r){if(!r||!tpActorKey())return;const existing=new Set(tActiveRoles().map(r=>r.name.toLowerCase()));let n=r.name+' — копия',i=2;while(existing.has(n.toLowerCase()))n=r.name+' — копия '+i++;const ids=tpIds(r).filter(id=>tpCanChange(TP_BY_ID.get(id)));tpShowNew({rname:n,description:r.description||'',permissions:ids,legacy:[],employeeIds:[]});}
function tpSyncMixed(root=document){root.querySelectorAll('[data-tp-mixed]').forEach(el=>el.indeterminate=true);}
function tpHandle(a,id){if(a==='tp-confirm-back'){tpConfirmBack();return true;}if(a==='tp-confirm-save'){tpConfirmSave();return true;}if(a==='tp-copy'){tpCopy(tRole(id));return true;}return false;}
document.addEventListener('click',e=>{const b=e.target.closest('[data-tp-expand]');if(!b||typeof S==='undefined'||S.view!=='team')return;const id=b.dataset.tpExpand,section=b.closest('.tp-section'),open=b.getAttribute('aria-expanded')!=='true';if(open)TP_OPEN.add(id);else TP_OPEN.delete(id);b.setAttribute('aria-expanded',String(open));section.querySelector('.tp-actions').hidden=!open;});
document.addEventListener('change',e=>{const el=e.target;if(typeof S==='undefined'||S.view!=='team')return;if(el.id==='tp-differences'){tpCompareFilter(el.checked);return;}if(!el.dataset.tpCheck||el.disabled)return;const d=TM.roleDraft||(TM.draft?.role==='new'?TM.draft:null);if(!d)return;const key=el.dataset.tpId,sec=TP_SECTIONS.find(s=>s.id===key),editable=sec?.actions.filter(a=>tpCanChange(a))||[],allEditable=editable.length&&editable.every(a=>tpIds(d).includes(a.id));tpSet(d,key,sec?!allEditable:el.checked);if(TM.roleDraft){tRoleEditModal();}else{tRefresh();}tpSyncMixed();[...document.querySelectorAll('[data-tp-id]')].find(x=>x.dataset.tpId===key&&!x.disabled)?.focus({preventScroll:true});});
document.addEventListener('close',e=>{if(e.target.id==='modal'&&!e.target.open)TP_CONFIRM=null;},true);
new MutationObserver(()=>tpSyncMixed()).observe(document.documentElement,{childList:true,subtree:true});
function tpMayCloseRole(){if(TP_CONFIRM){tpConfirmBack();return false;}if(TM.roleView&&TM.roleDraft&&(TM.roleEdit==='new'||tRoleDirty()))return window.confirm('Закрыть роль без сохранения?');return true;}
document.addEventListener('cancel',e=>{if(e.target.id==='modal'&&!tpMayCloseRole())e.preventDefault();},true);
document.addEventListener('click',e=>{if(e.target.id==='modal'&&!tpMayCloseRole()){e.preventDefault();e.stopImmediatePropagation();}},true);
