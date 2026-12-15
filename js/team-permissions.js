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
function tpStaffPermissionChips(s){
 const r=tpEffective(s),ids=tpIds(r),chips=TP_SECTIONS.map(sec=>{
  const state=tpState(sec,ids),granted=sec.actions.filter(a=>ids.includes(a.id)).length;
  if(!granted)return '';
  const count=state.total?state.count:granted,total=state.total||sec.actions.length;
  const label=sec.name+' · '+count+' из '+total;
  return '<button type="button" class="tm-tag" data-tp-chip data-tact="staff-permission-view" data-tid="'+esc(s.id+':'+sec.id)+'" aria-haspopup="dialog">'+esc(label)+'</button>';
 }).filter(Boolean);
 for(const name of tpLegacy(r))chips.push('<button type="button" class="tm-tag" data-tp-chip data-tact="staff-permission-view" data-tid="'+esc(s.id+':legacy')+'" aria-haspopup="dialog" title="Прежняя возможность без точного соответствия в каталоге">'+esc(name)+'</button>');
 return chips.length?'<div class="tm-tags tm-rowpermissions">'+chips.join('')+'<button type="button" class="tm-tag" data-tp-more data-tact="staff-permission-view" data-tid="'+esc(s.id+':all')+'" aria-haspopup="dialog" hidden></button></div>':'<span class="muted">—</span>';
}
function tpFitStaffPermissionChips(row){
 const chips=[...row.querySelectorAll('[data-tp-chip]')],more=row.querySelector('[data-tp-more]');
 if(!more||!row.clientWidth)return;
 chips.forEach(chip=>chip.hidden=false);more.hidden=true;
 let visible=chips.length;
 if(row.scrollWidth>row.clientWidth){
  more.hidden=false;
  do{chips[--visible].hidden=true;const count=chips.length-visible;more.textContent='+'+count;more.setAttribute('aria-label','Показать все разрешения, скрыто разделов: '+count);}while(visible>0&&row.scrollWidth>row.clientWidth);
 }
}
const TP_CHIP_OBSERVER=new ResizeObserver(entries=>entries.forEach(({target})=>tpFitStaffPermissionChips(target)));
function tpObserveStaffPermissionChips(){TP_CHIP_OBSERVER.disconnect();document.querySelectorAll('.tm-rowpermissions').forEach(row=>{tpFitStaffPermissionChips(row);TP_CHIP_OBSERVER.observe(row);});}
function tpMemberIds(r){return r?D.team.filter(s=>!s.disabled&&tHasRole(s,r.id)).map(s=>s.id).sort():[];}
function tpCanManageMembers(r){return tpActorKey()&&(!r||r.id==='new'||(r.id!=='warehouse'&&tpCanAssign(r)));}
function tpCanAddMember(s,r){return tpCanManageMembers(r)&&tCanManageRoles(s)&&(r?.id!=='owner'||!!s.keys?.length);}
function tpCanRemoveMember(s,r){return tpCanManageMembers(r)&&tCanManageRoles(s)&&tRoleIds(s).length>1;}
function tpMemberDelta(r,d){const before=tpMemberIds(r),after=[...new Set(d.employeeIds??before)].sort();return {added:after.filter(id=>!before.includes(id)),removed:before.filter(id=>!after.includes(id))};}
function tpSnapshot(r){return {rname:r.name,description:r.description||'',permissions:tpIds(r),legacy:tpLegacy(r),employeeIds:tpMemberIds(r)};}
function tpDraft(d){if(!Array.isArray(d.permissions))d.permissions=tpIds(d);if(!Array.isArray(d.legacy))d.legacy=[];return d;}
function tpDirty(r,d){if(!d)return false;return !r||JSON.stringify(tpSnapshot(r))!==JSON.stringify({rname:d.rname,description:d.description||'',permissions:tpNormalize(d.permissions),legacy:d.legacy||[],employeeIds:[...new Set(d.employeeIds??tpMemberIds(r))].sort()});}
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
   return '<div class="tp-action'+(isExclusive&&!on?' tp-muted':'')+'">'+(isExclusive?'<span class="tp-lock">'+tpLock()+'</span>':tpCheck(a.id,on,false,!can,a.label,'action'))+'<div class="tp-action-copy"><span>'+esc(a.label)+'</span>'+(hint?'<small>'+esc(hint)+'</small>':'')+(sourceRoles.length&&on&&(locked||isExclusive)?'<small>Из роли: '+esc(source(a.id))+'</small>':'')+'</div>'+(locked?'<span class="tp-lock" title="Включает только владелец">'+tpLock()+'</span>':'')+'</div>';}).join('')+'</div></section>';}).join('')+(tpLegacy(d).length?'<div class="tp-legacy" tabindex="-1"><small>Прежние возможности без точного соответствия в каталоге</small><div class="tm-tags">'+tpLegacy(d).map(x=>'<span class="tm-tag">'+esc(x)+'</span>').join('')+'</div></div>':'')+'</div>';
}
function tpDelta(before,after){const a=tpIds(before),b=tpIds(after);return {added:b.filter(id=>!a.includes(id)),removed:a.filter(id=>!b.includes(id))};}
function tpAffected(r,d,selected=[]){const before=tpMemberIds(r),after=r?(d.employeeIds??before):selected,staff=[...new Set([...before,...after])].map(tPerson).filter(s=>s&&!s.disabled);let changed=0;for(const s of staff){const other=tRoleIds(s).filter(id=>id!==r?.id).map(tRole),a=tpUnion(before.includes(s.id)?[...other,r]:other),b=tpUnion(after.includes(s.id)?[...other,d]:other);if(JSON.stringify(a)!==JSON.stringify(b))changed++;}return {total:staff.length,changed};}
function tpDescribe(r){return TP_SECTIONS.map(s=>{const ids=tpIds(r),labels=s.actions.filter(a=>ids.includes(a.id)).map(a=>a.label);return labels.length?s.name+': '+labels.join(', '):'';}).filter(Boolean).join(' · ')||'—';}
function tpRoleValid(d,id){if(!tpActorKey()){tError('Для сохранения нужен вход ключом.');return false;}const name=(d.rname||'').trim();if(!name||[...TRSYS,...TROLES].some(r=>r.id!==id&&!r.archived&&r.name.toLowerCase()===name.toLowerCase())){tError('Укажите уникальное название роли.');return false;}if(!tpIds(d).length){tError('Выберите хотя бы одно разрешение.');return false;}const delta=tpDelta(tRole(id),d);if([...delta.added,...delta.removed].some(id=>!tpCanChange(TP_BY_ID.get(id)))){tError('Недостаточно прав для изменения разрешений.');return false;}return true;}
function tpRecord(d,id){return {id,name:d.rname.trim(),description:(d.description||'').trim(),permissions:tpNormalize(tpIds(d)),legacy:[...(d.legacy||[])],version:1};}
function tpHistory(r){return TLOG.filter(x=>x.roleId===r.id||(!x.roleId&&x.target===r.name&&['Создание роли','Изменение роли'].includes(x.action)));}
function tpRoleHistory(r){const rows=tpHistory(r);return rows.length?rows.map(x=>'<div class="tp-history-row"><small>'+esc(x.time+' · '+x.who)+'</small><span>'+esc(x.change||x.action)+'</span>'+(x.reason?'<small>Причина: '+esc(x.reason)+'</small>':'')+'</div>').join(''):'<p class="tm-cardempty">Нет записей</p>';}
function tpRoleMember(s){return '<div role="listitem"><button type="button" class="tm-role-member" data-tact="role-staff-view" data-tid="'+esc(s.id)+'" aria-haspopup="dialog"><span class="tm-staffidentity">'+uiAvatar(s.name||s.email,s.avatar)+'<span class="stack tm-staffcontact"><span class="tm-person">'+esc(s.name||s.email)+'</span><small>'+esc(s.email||'—')+'</small></span></span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button></div>';}
function tpRoleBody(r){const d=TM.roleDraft||tpSnapshot(r),canDescribe=!r.system&&tpActorKey(),canMembers=tpCanManageMembers(r),isNew=r.id==='new',pickerOpen=isNew||!!d.memberPickerOpen;
 const people=(d.employeeIds??tpMemberIds(r)).map(tPerson).filter(Boolean).map(tpRoleMember).join('');
 const description=canDescribe&&d.descriptionEditing?'<textarea class="field tp-description" id="tp-role-description" data-tfield="description" aria-label="Описание роли" rows="2" placeholder="Описание роли">'+esc(d.description||'')+'</textarea>':'<p class="tp-description-text">'+esc(d.description||'—')+'</p>';
 const descHead='<div class="tp-card-heading"><h3>Описание</h3>'+(canDescribe?tEditPencil('Изменить: описание роли','tp-description-edit',r.id):'')+'</div>';
 const memberHead='<div class="tp-card-heading"><h3>Сотрудники</h3>'+(canMembers&&!isNew?'<button type="button" class="btn quiet positive compact" data-tact="tp-members-toggle" aria-expanded="'+pickerOpen+'">'+(pickerOpen?'Закрыть':'＋ Добавить сотрудника')+'</button>':'')+'</div>';
 return '<section class="tm-staff-summary">'+descHead+description+'</section><section class="tm-staff-summary"><h3>Разрешения</h3><small>Демонстрационный набор действий, не реальные права. Новые разрешения автоматически не добавляются.</small>'+tpEditor(d,!!r.system,r.id==='owner')+'</section><section class="tm-staff-summary">'+memberHead+(pickerOpen&&canMembers?tEmployeePickerField('role')+'<small>Изменения состава применятся после сохранения.</small>':(people?'<div class="tm-role-members" role="list" aria-label="Сотрудники">'+people+'</div>':'<p class="tm-cardempty">Нет сотрудников</p>'))+'</section>'+(!isNew?'<section class="tm-staff-summary"><h3>История изменений</h3>'+tpRoleHistory(r)+'</section>':'')+tErr();
}
function tpStaffAccess(s){const roles=tRoleIds(s).map(tRole),r=tpEffective(s);return '<details class="tp-staffdetails"'+(s.permissionsOpen?' open':'')+'><summary class="tm-cardfield"><span>Разрешения</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary>'+(s.self?'<p class="tm-cardhint">Собственная роль и параметры доступа защищены от изменения.</p>':'')+tpEditor(r,true,tRoleIds(s).includes('owner'),roles)+'</details>';}
document.addEventListener('toggle',e=>{if(e.target.matches?.('.tp-staffdetails')&&e.target.isConnected&&modal.contains(e.target)&&TM.cardDraft)TM.cardDraft.permissionsOpen=e.target.open;},true);
function tpCompareRows(a,b){const x=tpIds(a),y=tpIds(b),lx=tpLegacy(a),ly=tpLegacy(b),legacy=[...new Set([...lx,...ly])];const row=(group,label,l,r)=>'<tr data-tp-compare="'+group+'" data-tp-same="'+(l===r)+'" class="'+(l!==r?'tm-different':'')+'"><td>'+esc(label)+'</td><td>'+(l?'✓':'—')+'</td><td>'+(r?'✓':'—')+'</td></tr>';return '<label class="tm-check tp-compare-toggle"><input type="checkbox" id="tp-differences"> Только различия</label><div id="tp-compare-empty" class="tm-cardempty tp-compare-empty" role="status" hidden><b>Различий нет</b><p>Наборы разрешений совпадают.</p></div><table class="demo-table tm-compare tp-compare" id="tp-compare-table"><thead><tr><th>Раздел / действие</th><th>'+esc(a.name)+'</th><th>'+esc(b.name)+'</th></tr></thead><tbody>'+TP_SECTIONS.map(s=>'<tr class="tp-compare-section" data-tp-diff-group="'+s.id+'"><th colspan="3">'+esc(s.name)+'</th></tr>'+s.actions.map(p=>row(s.id,p.label,x.includes(p.id),y.includes(p.id))).join('')).join('')+(legacy.length?'<tr class="tp-compare-section" data-tp-diff-group="legacy"><th colspan="3">Дополнительные разрешения</th></tr>'+legacy.map(n=>row('legacy',n,lx.includes(n),ly.includes(n))).join(''):'')+'</tbody></table>';}
function tpCompareFilter(enabled){const rows=[...document.querySelectorAll('[data-tp-compare]')];rows.forEach(r=>r.hidden=enabled&&r.dataset.tpSame==='true');document.querySelectorAll('[data-tp-diff-group]').forEach(g=>g.hidden=enabled&&!rows.some(r=>r.dataset.tpCompare===g.dataset.tpDiffGroup&&!r.hidden));const empty=enabled&&!rows.some(r=>!r.hidden),message=$('#tp-compare-empty'),table=$('#tp-compare-table');if(message)message.hidden=!empty;if(table)table.hidden=empty;}
function tpSummaryCell(r,name){const sec=tpSection(name);if(!sec)return '—';const ids=tpIds(r),s=tpState(sec,ids);return r.id==='owner'?'Весь':s.state==='all'?'Весь':s.state==='some'?s.count+' из '+s.total:'—';}
function tpList(ids){return ids.length?'<ul class="tp-delta">'+ids.map(id=>{const a=TP_BY_ID.get(id);return '<li>'+esc(tpSection(a.section).name+' — '+a.label)+'</li>';}).join('')+'</ul>':'<p class="muted">Нет изменений</p>';}
let TP_CONFIRM=null;
function tpValidRoleDraft(r,d){if(!d||!tpActorKey())return false;if(r?.system){const original=tpSnapshot(r);if(d.rname!==original.rname||d.description!==original.description||JSON.stringify(tpIds(d))!==JSON.stringify(tpIds(r))||JSON.stringify(d.legacy||[])!==JSON.stringify(original.legacy)){tError('Встроенную роль изменить нельзя.');return false;}}else if(!tpRoleValid(d,r?.id))return false;return true;}
function tpValidMembers(r,d,delta){if(delta.added.length&&(!tpCanManageMembers(r)||!tpCanAssign(r?{...r,permissions:tpIds(d),legacy:d.legacy||[]}: {id:'new',permissions:tpIds(d),legacy:d.legacy||[]}))||delta.added.some(id=>!tpCanAddMember(tPerson(id),r))||delta.removed.some(id=>!tpCanRemoveMember(tPerson(id),r))){tError('Один из сотрудников недоступен для изменения роли.');return false;}return true;}
function tpConfirmRole(inline=false){const d=inline?TM.draft:TM.roleDraft,r=inline?null:tRole(TM.roleEdit);if(!tpValidRoleDraft(r,d))return;
 const members=inline?{added:[],removed:[]}:tpMemberDelta(r,d),employeeIds=members.added;if(!tpValidMembers(r,d,members))return;
 const delta=tpDelta(r,d),secure=[...delta.added,...delta.removed].filter(id=>TP_BY_ID.get(id).type==='protected'),affected=inline?{total:1,changed:1}:tpAffected(r,d,employeeIds);
 const old=r?tpDescribe(r):'—',oldName=r?.name||'',oldDescription=r?.description||'',nameChanged=!!r&&!r.system&&oldName!==d.rname.trim(),descriptionChanged=!!r&&!r.system&&oldDescription!==(d.description||'').trim(),loginChanges=members.added.map(tPerson).filter(s=>s?.way==='Почта'&&!['support','lead'].includes(r?.id));TP_CONFIRM={inline,d,r,employeeIds,members,delta,secure,old,oldName,oldDescription,nameChanged,descriptionChanged,signature:JSON.stringify(d)};
 show('Подтверждение изменений','<div class="tp-confirm"><p>Роль: <b>'+esc(d.rname)+'</b></p>'+(nameChanged?'<h3>Название</h3><p>'+esc(oldName)+' → '+esc(d.rname.trim())+'</p>':'')+(descriptionChanged?'<h3>Описание</h3><p>'+esc(oldDescription||'—')+' → '+esc((d.description||'').trim()||'—')+'</p>':'')+(delta.added.length?'<h3>Откроется</h3>'+tpList(delta.added):'')+(delta.removed.length?'<h3>Закроется</h3>'+tpList(delta.removed):'')+(secure.length?'<h3>Защищённые разрешения</h3>'+tpList(secure)+'<label for="tp-reason">Причина изменения (обязательно)</label><textarea class="field tp-description" id="tp-reason" rows="3"></textarea>':'')+(members.added.length?'<h3>Добавятся сотрудники</h3><p>'+esc(members.added.map(id=>tPerson(id)?.name||id).join(', '))+'</p>':'')+(members.removed.length?'<h3>Будет снята роль у сотрудников</h3><p>'+esc(members.removed.map(id=>tPerson(id)?.name||id).join(', '))+'</p>':'')+(loginChanges.length?'<div class="tm-warning" role="note"><h3>Изменение способа входа: Почта → Ключ</h3><ul>'+loginChanges.map(s=>'<li>'+esc(s.name||s.email)+': '+esc(tLoginImpactText(s))+'</li>').join('')+'</ul></div>':'')+'<p><b>Роль затронет '+affected.total+' сотрудников</b><br>Фактический набор прав изменится у '+affected.changed+'. Изменения вступят в силу сразу.</p><small>Подтверждение ключом имитируется. Реальная авторизация не выполняется.</small>'+tErr()+'</div>',null,tbtn('tp-confirm-back','Отмена')+tbtn('tp-confirm-save','Сохранить — коснуться ключа','','action'),'',false);}
function tpConfirmBack(){const c=TP_CONFIRM;TP_CONFIRM=null;if(!c)return;if(c.inline){modal.close();return;}if(c.r)tRoleModal(c.r);else tpShowNew(c.d);}
function tpConfirmSave(){const c=TP_CONFIRM;if(!c||JSON.stringify(c.d)!==c.signature||!tpValidRoleDraft(c.r,c.d)||!tpValidMembers(c.r,c.d,c.members))return;const reason=($('#tp-reason')?.value||'').trim();if(c.secure.length&&!reason){tError('Укажите причину изменения защищённых разрешений.');$('#tp-reason')?.focus();return;}
 TP_CONFIRM=null;if(c.inline){TM.tpApproval={draft:c.d,signature:c.signature,reason};modal.close();tSave();return;}
 const d=c.d,r=c.r||tpRecord(d,'r'+TM.rseq++),staffIds=[...new Set([...tpMemberIds(c.r),...c.members.added])];
 if(c.r&&!r.system){Object.assign(r,{name:d.rname.trim(),description:(d.description||'').trim(),permissions:tpNormalize(tpIds(d)),legacy:[...(d.legacy||[])],version:(r.version||1)+1});}else if(!c.r)TROLES.push(r);
 if(!r.system&&(!c.r||c.delta.added.length||c.delta.removed.length))tLog(c.r?'Изменение роли':'Создание роли',r.name,'Разрешения: +'+c.delta.added.length+' / −'+c.delta.removed.length,{roleId:r.id,staffIds,field:'Разрешения роли',before:c.old,after:tpDescribe(r),reason,rights:true});
 if(c.nameChanged)tLog('Изменение роли',r.name,'Название изменено',{roleId:r.id,staffIds,field:'Название',before:c.oldName,after:r.name});
 if(c.descriptionChanged)tLog('Изменение роли',r.name,'Описание изменено',{roleId:r.id,staffIds,field:'Описание',before:c.oldDescription||'—',after:r.description||'—'});
 if(c.members.added.length||c.members.removed.length)tLog('Изменение роли',r.name,'Состав сотрудников изменён',{roleId:r.id,staffIds:[...c.members.added,...c.members.removed],field:'Сотрудники',before:tpMemberIds(r).map(id=>tPerson(id)?.name||id).join(', ')||'—',after:(d.employeeIds||[]).map(id=>tPerson(id)?.name||id).join(', ')||'—',rights:true});
 tRoleAssignEmployees(r,c.members.added,true);tRoleAssignEmployees(r,c.members.removed,false);
 if(c.r){TM.roleDraft=tpSnapshot(r);tRefresh();tRoleModal(r);}else{TM.roleEdit=null;TM.roleDraft=null;modal.close();tRefresh();}notify('Роль сохранена');}
function tpShowNew(d={rname:'',description:'',permissions:[],legacy:[],employeeIds:[]}){TM.edit=null;TM.draft=null;TM.roleView='new';TM.roleEdit='new';TM.roleDraft=d;const header='<div class="tm-newrole-head"><h2 id="demo-modal-title">Новая роль</h2><input class="field" id="tm-new-role-name" data-tfield="rname" aria-label="Название роли" placeholder="Введите название" autocomplete="off" value="'+esc(d.rname)+'"></div>';show('Новая роль','<div class="tm-staffcard tm-rolecard">'+tpRoleBody({id:'new'})+'</div>',null,tbtn('cancel-role','Отмена')+tbtn('save-role','Сохранить','','action'),header,false);$('#tm-new-role-name')?.focus({preventScroll:true});}
function tpCopy(r){if(!r||!tpActorKey())return;const existing=new Set(tActiveRoles().map(r=>r.name.toLowerCase()));let n=r.name+' — копия',i=2;while(existing.has(n.toLowerCase()))n=r.name+' — копия '+i++;const ids=tpIds(r).filter(id=>tpCanChange(TP_BY_ID.get(id)));tpShowNew({rname:n,description:r.description||'',permissions:ids,legacy:[],employeeIds:[]});}
function tpSyncMixed(root=document){root.querySelectorAll('[data-tp-mixed]').forEach(el=>el.indeterminate=true);}
function tpHandle(a,id){if(a==='tp-confirm-back'){tpConfirmBack();return true;}if(a==='tp-confirm-save'){tpConfirmSave();return true;}if(a==='tp-copy'){tpCopy(tRole(id));return true;}if(a==='tp-description-edit'){const r=tRole(TM.roleEdit);if(TM.roleDraft&&!r?.system&&tpActorKey()&&modal.querySelector('.tm-rolecard')){TM.roleDraft.descriptionEditing=true;tRoleEditModal();$('#tp-role-description')?.focus();}return true;}if(a==='tp-members-toggle'){const r=tRole(TM.roleEdit);if(TM.roleDraft&&r&&tpCanManageMembers(r)&&modal.querySelector('.tm-rolecard')){TM.roleDraft.memberPickerOpen=!TM.roleDraft.memberPickerOpen;tRoleEditModal();(TM.roleDraft.memberPickerOpen?$('#tm-roleemployee-q'):modal.querySelector('[data-tact="tp-members-toggle"]'))?.focus({preventScroll:true});}return true;}return false;}
document.addEventListener('focusout',e=>{const el=e.target;if(el.id!=='tp-role-description'||!TM.roleDraft)return;TM.roleDraft.descriptionEditing=false;if(el.isConnected){const p=document.createElement('p');p.className='tp-description-text';p.textContent=TM.roleDraft.description||'—';el.replaceWith(p);}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-tp-expand]');if(!b||typeof S==='undefined'||S.view!=='team')return;const id=b.dataset.tpExpand,section=b.closest('.tp-section'),open=b.getAttribute('aria-expanded')!=='true';if(open)TP_OPEN.add(id);else TP_OPEN.delete(id);b.setAttribute('aria-expanded',String(open));section.querySelector('.tp-actions').hidden=!open;});
document.addEventListener('change',e=>{const el=e.target;if(typeof S==='undefined'||S.view!=='team')return;if(el.id==='tp-differences'){tpCompareFilter(el.checked);return;}if(!el.dataset.tpCheck||el.disabled)return;const d=TM.roleDraft||(TM.draft?.role==='new'?TM.draft:null);if(!d)return;const key=el.dataset.tpId,sec=TP_SECTIONS.find(s=>s.id===key),editable=sec?.actions.filter(a=>tpCanChange(a))||[],allEditable=editable.length&&editable.every(a=>tpIds(d).includes(a.id));tpSet(d,key,sec?!allEditable:el.checked);if(TM.roleDraft){tRoleEditModal();}else{tRefresh();}tpSyncMixed();[...document.querySelectorAll('[data-tp-id]')].find(x=>x.dataset.tpId===key&&!x.disabled)?.focus({preventScroll:true});});
document.addEventListener('close',e=>{if(e.target.id==='modal'&&!e.target.open)TP_CONFIRM=null;},true);
new MutationObserver(()=>tpSyncMixed()).observe(document.documentElement,{childList:true,subtree:true});
function tpMayCloseRole(){if(TP_CONFIRM){tpConfirmBack();return false;}if(modal.querySelector('.tm-staffcard:not(.tm-rolecard)')&&tCardDirty())return window.confirm('Закрыть карточку без сохранения изменений?');if(TM.roleView&&TM.roleDraft&&(TM.roleEdit==='new'||tRoleDirty()))return window.confirm('Закрыть роль без сохранения?');return true;}
document.addEventListener('cancel',e=>{if(e.target.id==='modal'&&!tpMayCloseRole())e.preventDefault();},true);
document.addEventListener('click',e=>{if(e.target.id==='modal'&&!tpMayCloseRole()){e.preventDefault();e.stopImmediatePropagation();}},true);
