"""Exercise actual checkout HTML, styles and JS, offline via Playwright.
HTTP navigation in the hosted test environment is blocked, so --inject loads
all local sources directly with CSP bypass; this mode does not validate CSP.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re, sys, shutil, os
root=Path(sys.argv[1]).resolve(); shots=Path(sys.argv[2]) if len(sys.argv)>2 else None
html=(root/'index.html').read_text();styles=re.findall(r'<link rel="stylesheet" href="\./([^"]+)"[^>]*>',html);scripts=re.findall(r'<script src="\./([^"]+)"[^>]*></script>',html)
assert "connect-src 'none'" in html and "form-action 'none'" in html
assert all((root/x).is_file() for x in styles+scripts)
markup=re.sub(r'<link rel="stylesheet" href="\./[^"]+"[^>]*>','',html);markup=re.sub(r'<script src="\./[^"]+"[^>]*></script>','',markup)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
 for width in (1440,1024):
  for theme in ('light','dark'):
   ctx=b.new_context(viewport={'width':width,'height':900},color_scheme=theme,bypass_csp=True,service_workers='block',reduced_motion='reduce');page=ctx.new_page();errs=[];requests=[];page.on('pageerror',lambda e:errs.append(str(e)));ctx.route('**/*',lambda r:(requests.append(r.request.url),r.abort()));page.on('dialog',lambda d:d.accept());page.set_default_timeout(5000)
   page.set_content(markup)
   for f in styles:page.add_style_tag(content=(root/f).read_text())
   for f in scripts:page.add_script_tag(content=(root/f).read_text())
   page.locator('[data-view="team"]').click();page.locator('[data-tact="tab"][data-tid="roles"]').click()
   # Every permission summary, including empty and full, deep-links without editing.
   for rid in ('r1','owner','tester'):
    for sid in ('summary','clients','transactions','funnel','affiliate','journal'):
     trigger=page.locator('button[data-tact="role-permission-view"][data-tid="'+rid+':'+sid+'"]')
     assert trigger.count()==1
     before=page.evaluate("(id)=>JSON.stringify(tpIds(tRole(id)))",rid)
     trigger.click()
     role=page.locator('.tm-rolecard');sec=role.locator('[data-tp-section="'+sid+'"]');expand=sec.locator('[data-tp-expand]')
     assert role.is_visible() and expand.get_attribute('aria-expanded')=='true'
     assert sec.locator('.tp-actions').is_visible()
     assert role.locator('.tp-expand[aria-expanded="true"]').count()==1
     assert expand.evaluate("(e)=>{const r=e.getBoundingClientRect(),b=e.closest('.tm-rolecard').getBoundingClientRect();return r.top>=b.top-1&&r.bottom<=b.bottom+1}")
     assert expand.evaluate("(e)=>e===document.activeElement")
     assert page.evaluate("(id)=>JSON.stringify(tpIds(tRole(id)))",rid)==before
     assert not page.evaluate("()=>tRoleDirty()")
     if rid=='owner':assert role.locator('.tp-editor input:not(:disabled)').count()==0
     page.locator('#modal .modal-head [data-act="close"]').click()
     assert trigger.evaluate("(e)=>e===document.activeElement")
   # Click the full cell as well as the text, then verify keyboard activation.
   page.locator('td[data-tact="role-permission-view"][data-tid="r1:clients"]').click(position={'x':2,'y':2})
   assert page.locator('.tm-rolecard [data-tp-expand="clients"]').get_attribute('aria-expanded')=='true'
   page.locator('#modal .modal-head [data-act="close"]').click()
   trigger=page.locator('button[data-tact="role-permission-view"][data-tid="r1:clients"]')
   trigger.focus();trigger.press('Enter')
   assert page.locator('.tm-rolecard [data-tp-expand="clients"]').get_attribute('aria-expanded')=='true'
   page.locator('#modal .modal-head [data-act="close"]').click()
   page.locator('button[data-tact="role-permission-view"][data-tid="r1:clients"]').click()
   assert page.locator('html').get_attribute('data-theme')==theme
   assert page.locator('.tp-editor').is_visible()
   assert page.locator('.tp-check input').evaluate_all("(nodes)=>nodes.every(e=>getComputedStyle(e).width==='13px'&&getComputedStyle(e).height==='13px')")
   assert page.locator('.tp-check').first.evaluate("(e)=>getComputedStyle(e).width")=='24px'
   sec=page.locator('[data-tp-section="clients"]');assert sec.locator('[data-tp-expand]').get_attribute('aria-expanded')=='true'
   parent=sec.locator('[data-tp-id="clients"]');assert parent.evaluate('(e)=>e.indeterminate')
   assert sec.locator('[data-tp-id="clients.balance"]').is_enabled()
   assert sec.locator('[data-tp-id="clients.limit"]').count()==0
   if shots:
    shots.mkdir(exist_ok=True,parents=True);page.wait_for_timeout(100);page.screenshot(path=str(shots/f'editor-{width}-{theme}.png'))
   parent.click();assert page.locator('[data-tp-id="clients"]').is_checked();assert page.locator('[data-tp-id="clients.balance"]').is_checked()
   page.locator('[data-tp-id="clients.note"]').click();assert page.locator('[data-tp-id="clients"]').evaluate('(e)=>e.indeterminate')
   page.locator('[data-tact="save-role"]').click();assert page.locator('#demo-modal-title').inner_text()=='Подтверждение изменений';assert page.locator('#tp-reason').is_visible()
   page.locator('[data-tact="tp-confirm-save"]').click();assert 'Укажите причину' in page.locator('#tm-error').inner_text();assert page.evaluate("()=>!tpIds(tRole('r1')).includes('clients.balance')")
   page.locator('[data-tact="tp-confirm-back"]').click();assert page.locator('[data-tp-id="clients.balance"]').is_checked()
   page.locator('[data-tact="save-role"]').click();page.locator('#tp-reason').fill('Учебная проверка');page.locator('[data-tact="tp-confirm-save"]').click();assert page.evaluate("()=>tpIds(tRole('r1')).includes('clients.balance')");assert page.evaluate("()=>TLOG[0].reason==='Учебная проверка' && TLOG[0].roleId==='r1'")
   assert page.evaluate("()=>tRole('r1').version===2")
   page.locator('#modal .modal-head [data-act="close"]').click()
   # Built-in roles cannot be edited; copies contain no exclusive permissions.
   page.locator('[data-tact="role-view"][data-tid="owner"]').click();assert page.locator('.tp-editor input:not(:disabled)').count()==0
   page.locator('[data-tact="tp-copy"]').click();assert page.evaluate("()=>TM.roleDraft.permissions.every(id=>TP_BY_ID.get(id).type!=='exclusive')");assert page.locator('#tm-new-role-name').input_value().startswith('Владелец')
   page.locator('[data-tact="cancel-role"]').click()
   # A new role persists only after confirmation.
   page.locator('[data-tact="new-role"]').click();page.locator('#tm-new-role-name').fill('Тест T05');page.locator('[data-tp-id="summary"]').click();page.locator('#tm-roleemployee-q').fill('Олег');page.locator('[data-tact="role-draft-add"][data-tid="s7"]').click();page.locator('[data-tact="save-role"]').click();page.locator('[data-tact="tp-confirm-save"]').click();assert page.evaluate("()=>TROLES.some(r=>r.name==='Тест T05'&&r.permissions.includes('summary.view')&&tHasRole(tPerson('s7'),r.id))")
   page.locator('[data-tact="compare"]').click();assert page.locator('[data-tp-compare]').count()>20;page.locator('#tp-differences').check();assert page.locator('[data-tp-same="true"]:visible').count()==0;page.locator('#modal .modal-head [data-act="close"]').click()
   # Staff role union and journal remain connected to the same state.
   page.locator('[data-tact="tab"][data-tid="staff"]').click();page.locator('[data-tact="staff-view"][data-tid="s7"]').click();assert page.locator('.tp-staffdetails').count()==1
   page.locator('.tp-staffdetails summary').click();assert page.locator('.tp-staffdetails .tp-editor').is_visible();assert page.evaluate("()=>tpIds(tEffectiveRole(tPerson('s7'))).includes('clients.balance')");page.locator('#modal .modal-head [data-act="close"]').click()
   assert page.evaluate("()=>{const before=tpIds(tRole('r1'));const actor={roles:['r1'],role:'r1',way:'Ключ',keys:['DEMO']};const d={permissions:['clients.balance','clients.find']};tpSet(d,'clients',false,actor);return d.permissions.includes('clients.balance')&&!d.permissions.includes('clients.find')&&before.includes('clients.balance')}")
   assert page.evaluate("()=>!tpCanChange(TP_BY_ID.get('clients.balance'),{role:'r1',way:'Ключ',keys:['DEMO']})&&!tpCanAssign(tRole('r1'),{role:'r1',way:'Ключ',keys:['DEMO']})&&!tpCanChange(TP_BY_ID.get('summary.view'),{role:'owner',way:'Почта',keys:['DEMO']})")
   page.locator('[data-tact="tab"][data-tid="log"]').click();assert 'Разрешения' in page.locator('#tm-loglist').inner_text();assert 'Учебная проверка' in page.locator('#tm-loglist').inner_text()
   assert page.evaluate('()=>document.documentElement.scrollWidth<=innerWidth+1');assert not errs,errs;assert not requests,requests
   print(f'PASS {width} / {theme}: editor, mixed, protected, confirm, copy, create, compare, staff, journal, no network',flush=True);ctx.close()
 b.close()
