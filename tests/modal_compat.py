"""Targeted role-chip and modal-focus regression in Chromium or WebKit."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
import os
import shutil
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
engine = sys.argv[1] if len(sys.argv) > 1 else 'chromium'
assert engine in ('chromium', 'webkit')
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(root)))
Thread(target=server.serve_forever, daemon=True).start()
origin = f'http://127.0.0.1:{server.server_port}'
try:
    with sync_playwright() as p:
        executable = (os.environ.get('CHROMIUM_PATH') or shutil.which('chromium')) if engine == 'chromium' else None
        browser = getattr(p, engine).launch(headless=True, **({'executable_path': executable} if executable else {}))
        for width in (1440, 1024):
            for theme in ('light', 'dark'):
                errors = []
                ctx = browser.new_context(viewport={'width': width, 'height': 900}, color_scheme=theme, service_workers='block')
                def guard(route):
                    url = urlsplit(route.request.url)
                    if f'{url.scheme}://{url.netloc}' != origin or route.request.method != 'GET' or route.request.resource_type in ('fetch','xhr','websocket','eventsource'):
                        errors.append('Forbidden request: ' + route.request.resource_type)
                        route.abort()
                    else:
                        route.continue_()
                ctx.route('**/*', guard)
                page = ctx.new_page()
                page.on('dialog', lambda d: d.accept())
                page.on('pageerror', lambda err: errors.append(str(err)))
                page.add_init_script("window.__cspViolations=[];document.addEventListener('securitypolicyviolation',e=>window.__cspViolations.push(e.violatedDirective));")
                page.goto(origin+'/index.html', wait_until='networkidle')
                assert page.locator('html').get_attribute('data-theme') == theme
                dialog = page.locator('#modal')
                title = dialog.locator('.modal-head h2')
                def assert_neutral_focus():
                    assert title.evaluate("(e)=>document.activeElement===e")
                    assert title.evaluate("(e)=>getComputedStyle(e).outlineStyle") == 'none'
                    assert dialog.locator('.modal-head button:focus').count() == 0
                # Canonical native checkbox geometry in Forms and permission trees.
                page.goto(origin+'/index.html?check=checkbox#design-system', wait_until='networkidle')
                page.locator('[data-ds-tab="components"]').click()
                page.locator('[data-ds-category="forms"]').click()
                checkbox_state = "(e)=>{const c=getComputedStyle(e);return [c.width,c.height,c.accentColor]}"
                reference = page.locator('#ds-forms .tm-check input[type="checkbox"]').evaluate(checkbox_state)
                assert reference[:2] == ['13px','13px']
                page.goto(origin+'/index.html?check=permission-checkbox', wait_until='networkidle')
                page.locator('[data-view="team"]').click()
                page.locator('[data-tact="tab"][data-tid="roles"]').click()
                page.locator('[data-tact="new-role"]').click()
                section = dialog.locator('[data-tp-section="clients"]')
                section.locator('[data-tp-expand]').click()
                for checkbox in dialog.locator('.tp-check input').all():
                    assert checkbox.evaluate(checkbox_state) == reference
                parent = section.locator('[data-tp-id="clients"]')
                assert parent.locator('..').evaluate("(e)=>getComputedStyle(e).width") == '24px'
                parent.locator('..').click(position={'x':2,'y':2})
                assert parent.is_checked()
                action = section.locator('[data-tp-id="clients.find"]')
                action.focus()
                page.keyboard.press('Space')
                assert parent.evaluate("(e)=>e.indeterminate")
                page.locator('[data-tact="cancel-role"]').click()
                page.locator('[data-tact="role-view"][data-tid="owner"]').click()
                assert dialog.locator('.tp-check input:disabled').count() > 0
                for checkbox in dialog.locator('.tp-check input').all():
                    assert checkbox.evaluate(checkbox_state) == reference
                dialog.locator('.modal-head .icon-close').click()
                print(f'PASS checkbox size: {engine} / {width}px / {theme}', flush=True)
                # New role uses the existing right drawer; cancellation leaves active roles unchanged.
                page.goto(origin+'/index.html?check=new-role', wait_until='networkidle')
                page.locator('[data-view="team"]').click()
                page.locator('[data-tact="tab"][data-tid="roles"]').click()
                active_roles = page.locator('.tm-rolelist tbody tr')
                count = active_roles.count()
                new_role = page.locator('[data-tact="new-role"]')
                new_role.click()
                assert title.inner_text() == 'Новая роль'
                page.wait_for_function("()=>!document.querySelector('#modal').getAnimations().some(a=>a.playState==='running')")
                box = dialog.bounding_box()
                assert abs(box['width']-width/2)<2 and abs(box['x']+box['width']-width)<2
                assert abs(box['height']-900)<2 and abs(box['y'])<2
                assert dialog.locator('.tm-rolecard').is_visible()
                assert page.locator('.tm-roles .tm-edit').count() == 0
                assert active_roles.count() == count
                name = dialog.locator('#tm-new-role-name')
                assert name.input_value() == ''
                assert dialog.locator('label[for="tm-new-role-name"]').count() == 0
                employee = dialog.locator('#tm-roleemployee-q')
                chips = dialog.locator('#tm-roleemployee-chips .tm-rolechip')
                employee.fill('Олег')
                assert dialog.locator('#tm-roleemployee-results [role="option"] .ui-staffavatar').count() > 0
                assert dialog.locator('.modal-actions').evaluate("e => getComputedStyle(e).borderTopWidth") == '0px'
                employee.press('ArrowDown')
                employee.press('Enter')
                assert chips.count() == 1
                employee.fill('Елена')
                dialog.locator('[data-tact="role-draft-add"][data-tid="s6"]').click()
                assert chips.count() == 2
                dialog.locator('[data-tact="role-draft-remove"][data-tid="s6"]').click()
                assert chips.count() == 1
                employee.fill('Олег')
                assert dialog.locator('[data-tact="role-draft-add"][data-tid="s7"]').count() == 0
                employee.fill('')
                save = dialog.locator('[data-tact="save-role"]')
                assert save.is_visible()
                save.click()
                assert dialog.locator('#tm-error').inner_text() == 'Укажите уникальное название роли.'
                name.fill('Временная роль')
                save.click()
                assert dialog.locator('#tm-error').inner_text() == 'Выберите хотя бы одно разрешение.'
                dialog.locator('[data-tp-id="clients"]').check()
                if dialog.locator('[data-tp-expand="clients"]').get_attribute('aria-expanded') == 'false':
                    dialog.locator('[data-tp-expand="clients"]').click()
                assert dialog.locator('[data-tp-id="clients.edit"]').is_checked()
                assert name.input_value() == 'Временная роль'
                assert chips.count() == 1
                dialog.locator('[data-tact="cancel-role"]').click()
                assert not dialog.is_visible() and active_roles.count() == count
                new_role.click()
                assert name.input_value() == ''
                assert not dialog.locator('[data-tp-id="clients"]').is_checked()
                assert chips.count() == 0
                name.fill('Проверочная роль')
                dialog.locator('[data-tp-id="clients"]').check()
                employee.fill('Олег')
                employee.press('Enter')
                assert chips.count() == 1
                save.click()
                dialog.locator('#tp-reason').fill('Проверка')
                dialog.locator('[data-tact="tp-confirm-save"]').click()
                assert not dialog.is_visible() and active_roles.count() == count+1
                page.locator('.tm-rolelist').get_by_role('button', name='Проверочная роль', exact=True).click()
                assert title.inner_text() == 'Проверочная роль'
                assert dialog.locator('[data-tact="role-staff-view"][data-tid="s7"]').is_visible()
                assert dialog.locator('[data-tp-id="clients.edit"]').is_checked()
                assert dialog.locator('[data-tp-id="clients"]').is_checked()
                assert dialog.get_by_text('Версия 1', exact=True).count() == 0
                assert dialog.locator('.tm-rolecard > .tm-staff-summary').nth(1).evaluate("e => getComputedStyle(e).marginTop") == '18px'
                dialog.locator('[data-tact="tp-description-edit"]').click()
                description = dialog.locator('#tp-role-description')
                description.fill('Обновлённое описание')
                dialog.locator('[data-tact="tp-members-toggle"]').click()
                assert dialog.locator('.tp-description-text').inner_text() == 'Обновлённое описание'
                assert chips.count() == 1
                employee.fill('Елена')
                dialog.locator('[data-tact="role-draft-add"][data-tid="s6"]').click()
                assert chips.count() == 2
                dialog.locator('[data-tact="role-draft-remove"][data-tid="s7"]').click()
                assert chips.count() == 1
                dialog.locator('[data-tact="save-role"]').click()
                assert dialog.get_by_text('Добавятся сотрудники', exact=True).is_visible()
                assert dialog.get_by_text('Будет снята роль у сотрудников', exact=True).is_visible()
                dialog.locator('[data-tact="tp-confirm-save"]').click()
                assert dialog.locator('.tp-description-text').inner_text() == 'Обновлённое описание'
                assert dialog.locator('[data-tact="role-staff-view"][data-tid="s6"]').is_visible()
                assert dialog.locator('[data-tact="role-staff-view"][data-tid="s7"]').count() == 0
                dialog.locator('.modal-head .icon-close').click()
                page.locator('[data-tact="role-view"][data-tid="owner"]').click()
                assert dialog.locator('[data-tact="tp-description-edit"]').count() == 0
                assert dialog.locator('[data-tact="tp-members-toggle"]').is_visible()
                assert dialog.get_by_text('Версия 1', exact=True).count() == 0
                dialog.locator('.modal-head .icon-close').click()
                new_role.click()
                name.fill('Не сохранять')
                page.keyboard.press('Escape')
                assert not dialog.is_visible() and active_roles.count() == count+1
                new_role.click()
                assert name.input_value() == ''
                dialog.locator('.modal-head .icon-close').click()
                print(f'PASS new role drawer: {engine} / {width}px / {theme}', flush=True)
                page.goto(origin+'/index.html?check=modal-focus', wait_until='networkidle')
                page.locator('[data-view="team"]').click()
                page.locator('[data-tact="staff-view"][data-tid="s1"]').click()
                assert_neutral_focus()
                assert dialog.locator('.tm-avatarbutton:focus').count() == 0
                page.keyboard.press('Tab')
                focused = dialog.locator(':focus')
                assert focused.count() == 1
                assert focused.evaluate("(e)=>e.matches('button,a,input,[tabindex]') && e!==document.querySelector('#demo-modal-title')")
                assert focused.evaluate("(e)=>e.matches(':focus-visible')")
                page.keyboard.press('Escape')
                assert not dialog.is_visible()
                # Single-line permission chips: hidden count matches the actual available width.
                permission_rows = page.locator('.tm-rowpermissions')
                assert permission_rows.count() > 0
                assert permission_rows.evaluate_all("""rows=>rows.every(row=>{
                    const chips=[...row.querySelectorAll('[data-tp-chip]')],more=row.querySelector('[data-tp-more]'),visible=chips.filter(c=>!c.hidden);
                    return row.scrollWidth<=row.clientWidth+1 && more.hidden===(visible.length===chips.length) &&
                    (more.hidden||more.textContent==='+'+(chips.length-visible.length)) &&
                    [...visible,...(more.hidden?[]:[more])].every(c=>Math.abs(c.getBoundingClientRect().top-row.getBoundingClientRect().top)<2);
                })""")
                overflow = page.locator('[data-tp-more]:visible').first
                assert overflow.is_visible()
                overflow.click()
                assert dialog.locator('.tp-staffdetails').evaluate("e=>e.open")
                page.keyboard.press('Escape')
                assert not dialog.is_visible()
                # Inline editing and actionable missing-key status, in both engines.
                page.locator('[data-tact="staff-view"][data-tid="s6"]').click()
                assert_neutral_focus()
                name_row = dialog.locator('.tm-cardtitle')
                email_row = dialog.locator('.tm-cardemailrow')
                issue = name_row.get_by_role('button', name='Нужно действие', exact=True)
                assert issue.is_visible()
                name_row.locator('[data-tact="card-edit"]').click()
                name_input = name_row.locator('#tm-card-name')
                assert name_input.is_visible() and name_input.evaluate("(e)=>document.activeElement===e")
                assert name_row.locator('h2').evaluate("(e)=>getComputedStyle(e).clipPath !== 'none'")
                assert name_row.locator('[data-tact="card-edit"]').count() == 0
                assert name_row.evaluate("(e)=>e.nextElementSibling.classList.contains('tm-cardemailrow')")
                name_input.fill('Елена Проверка')
                email_row.locator('[data-tact="card-edit"]').click()
                email_input = email_row.locator('#tm-card-email')
                assert email_input.is_visible() and email_input.evaluate("(e)=>document.activeElement===e")
                assert email_row.locator('.tm-cardemail').count() == 0
                assert email_row.locator('[data-tact="card-edit"]').count() == 0
                assert name_row.locator('h2').inner_text() == 'Елена Проверка'
                email_input.fill('qa2@example.invalid')
                # Click outside on a noninteractive label: only the editing row collapses.
                dialog.locator('.tm-staff-summary label[for="tm-card-telegramId"]').click()
                email_input.wait_for(state='detached')
                assert email_row.locator('.tm-cardemail').inner_text() == 'qa2@example.invalid'
                assert email_row.locator('[data-tact="card-edit"]').is_visible()
                assert page.locator('[data-staff="s6"]').get_by_text('Елена Демо', exact=True).count() == 1
                assert page.locator('[data-staff="s6"]').get_by_text('qa@example.invalid', exact=True).count() == 1
                name_row.locator('[data-tact="card-edit"]').click()
                name_input.press('Tab')
                name_input.wait_for(state='detached')
                assert name_row.locator('h2').inner_text() == 'Елена Проверка'
                assert name_row.locator('[data-tact="card-edit"]').is_visible()
                email_row.locator('[data-tact="card-edit"]').click()
                assert email_input.input_value() == 'qa2@example.invalid'
                assert dialog.locator('[data-tact="card-save-all"]').is_visible()
                page.emulate_media(reduced_motion='reduce')
                issue.click()
                target = dialog.locator('#tm-staff-login')
                assert target.evaluate("(e)=>e.classList.contains('tm-action-target')")
                assert target.locator('[data-tact="invite"]').evaluate("(e)=>document.activeElement===e")
                assert target.locator('#tm-link').count() == 0
                email_input.wait_for(state='detached')
                assert email_row.locator('.tm-cardemail').inner_text() == 'qa2@example.invalid'
                assert target.evaluate("(e)=>{const a=e.getBoundingClientRect(),b=e.closest('.tm-staffcard').getBoundingClientRect();return a.bottom>b.top&&a.top<b.bottom}")
                assert dialog.locator('[data-tact="card-save-all"]').is_visible()
                dialog.locator('.modal-head .icon-close').click()
                page.locator('[data-tact="staff-view"][data-tid="s6"]').click()
                assert name_row.locator('h2').inner_text() == 'Елена Демо'
                assert email_row.locator('.tm-cardemail').inner_text() == 'qa@example.invalid'
                assert not dialog.locator('[data-tact="card-save-all"]').is_visible()
                name_row.locator('[data-tact="card-edit"]').click()
                name_row.locator('#tm-card-name').fill('Елена Проверка')
                email_row.locator('[data-tact="card-edit"]').click()
                email_row.locator('#tm-card-email').fill('qa2@example.invalid')
                dialog.locator('[data-tact="card-save-all"]').click()
                assert name_row.locator('h2').inner_text() == 'Елена Проверка'
                assert email_row.locator('.tm-cardemail').inner_text() == 'qa2@example.invalid'
                assert page.locator('[data-staff="s6"]').get_by_text('Елена Проверка', exact=True).count() == 1
                issue.click()
                assert target.locator('[data-tact="invite"]').evaluate("(e)=>document.activeElement===e")
                dialog.locator('.modal-head .icon-close').click()
                page.locator('[data-tact="staff-view"][data-tid="s7"]').click()
                assert_neutral_focus()
                dialog.locator('[data-tact="staff-role-picker"]').click()
                assert dialog.locator('#tm-add-role').count() == 1
                dialog.locator('[data-select-for="tm-add-role"]').click()
                menu = page.locator('.ui-select-panel:popover-open')
                menu.get_by_role('option', name='Аккаунт-менеджер', exact=False).click()
                dialog.locator('[data-tact="staff-role-add"]').click()
                assert dialog.locator('[data-tact="staff-role-picker"]').evaluate("(e)=>document.activeElement===e")
                assert dialog.locator('.tm-avatarbutton:focus,.modal-head .icon-close:focus').count() == 0
                chips = dialog.locator('.tm-staffroles .tm-rolechip')
                assert chips.count() == 2
                assert 'Дизайнер' in chips.nth(0).inner_text()
                assert 'Аккаунт-менеджер' in chips.nth(1).inner_text()
                for chip in chips.all():
                    label = chip.locator('.tm-rolechip-label')
                    assert label.evaluate("(e)=>getComputedStyle(e).whiteSpace") == 'nowrap'
                    assert label.evaluate("(e)=>{const r=document.createRange();r.selectNodeContents(e);return r.getClientRects().length===1}")
                    assert chip.evaluate("(e)=>getComputedStyle(e).flexShrink") == '0'
                    assert label.evaluate("(e)=>e.scrollWidth<=e.clientWidth+1")
                assert page.locator('[data-staff="s7"] .tm-rowroles .tm-tag').count() == 1
                dialog.locator('[data-tact="staff-role-remove"][data-tid="s7:manager"]').click()
                assert chips.count() == 1
                assert_neutral_focus()
                dialog.locator('.modal-head .icon-close').click()
                page.locator('[data-tact="filter-toggle"]').click()
                assert_neutral_focus()
                page.keyboard.press('Tab')
                assert dialog.locator('.modal-head .icon-close').evaluate("(e)=>document.activeElement===e && e.matches(':focus-visible')")
                assert dialog.locator('.modal-head .icon-close').evaluate("(e)=>getComputedStyle(e).outlineStyle") != 'none'
                page.keyboard.press('Escape')
                assert not dialog.is_visible()
                page.locator('[data-view="brands"]').click()
                page.locator('[data-detail^="brand:"]').first.click()
                assert_neutral_focus()
                close = dialog.locator('.modal-head .icon-close')
                assert close.evaluate("(e)=>getComputedStyle(e).outlineStyle") == 'none'
                page.keyboard.press('Tab')
                assert close.evaluate("(e)=>document.activeElement===e && e.matches(':focus-visible')")
                assert close.evaluate("(e)=>getComputedStyle(e).outlineStyle") != 'none'
                page.keyboard.press('Escape')
                assert not dialog.is_visible()
                # Symmetric card navigation and dirty staff draft protection.
                page.goto(origin+'/index.html?check=card-navigation', wait_until='networkidle')
                page.locator('[data-view="team"]').click()
                page.locator('[data-tact="staff-view"][data-tid="s8"]').click()
                page.locator('[data-tact="staff-role-view"][data-tid="warehouse"]').click()
                assert dialog.get_by_role('button', name='Назад к сотруднику').is_visible()
                dialog.get_by_role('button', name='Назад к сотруднику').click()
                assert title.inner_text() == 'Наталья Макетова'
                dialog.locator('.modal-head [data-act="close"]').click()
                page.locator('[data-tact="tab"][data-tid="roles"]').click()
                page.locator('[data-tact="role-view"][data-tid="warehouse"]').click()
                dialog.locator('[data-tact="role-staff-view"][data-tid="s8"]').click()
                dialog.get_by_role('button', name='Назад к роли').click()
                assert title.inner_text() == 'Офис и склады'
                assert dialog.locator('[data-tact="role-staff-view"][data-tid="s8"]').evaluate('(e)=>e===document.activeElement')
                dialog.locator('.modal-head [data-act="close"]').click()
                page.locator('[data-tact="tab"][data-tid="staff"]').click()
                page.locator('[data-tact="staff-view"][data-tid="s2"]').click()
                field = dialog.locator('#tm-card-telegram')
                original = field.input_value()
                field.fill('@ux_test')
                page.keyboard.press('Escape')  # Global dialog handler accepts the discard warning.
                assert not dialog.is_visible()
                page.locator('[data-tact="staff-view"][data-tid="s2"]').click()
                assert field.input_value() == original
                dialog.locator('.modal-head [data-act="close"]').click()
                # Archived roles: seeded data, archive, restore and exclusion from comparison.
                page.goto(origin+'/index.html?check=archive', wait_until='networkidle')
                page.locator('[data-view="team"]').click()
                page.locator('[data-tact="tab"][data-tid="roles"]').click()
                archive = page.locator('[data-tact="role-archive"]')
                compare = page.locator('[data-tact="compare"]')
                assert archive.inner_text() == 'Архив'
                assert archive.evaluate("(e)=>e.nextElementSibling.dataset.tact==='compare'")
                archive.click()
                assert title.inner_text() == 'Архив'
                assert dialog.locator('tbody tr').count() == 2
                assert dialog.locator('[data-tact="role-restore"]').count() == 2
                dialog.locator('.modal-head .icon-close').click()
                active = page.locator('.tm-rolelist tbody tr')
                count = active.count()
                page.locator('[data-tact="role-view"][data-tid="r2"]').click()
                dialog.locator('[data-tact="archive"]').click()
                dialog.locator('[data-act="save"]').click()
                assert active.count() == count-1
                assert page.locator('[data-trole="r2"]').count() == 0
                archive.click()
                assert title.inner_text() == 'Архив'
                assert dialog.locator('tbody tr').count() == 3
                archived = dialog.locator('tbody tr').filter(has_text='Маркетолог')
                assert archived.locator('td').nth(1).inner_text() != '—'
                archived.locator('[data-tact="role-restore"]').click()
                assert active.count() == count
                assert dialog.locator('tbody tr').count() == 2
                dialog.locator('.modal-head .icon-close').click()
                page.locator('[data-tact="role-view"][data-tid="r2"]').click()
                dialog.locator('[data-tact="archive"]').click()
                dialog.locator('[data-act="save"]').click()
                archive.click()
                dialog.locator('.modal-head .icon-close').click()
                compare.click()
                assert dialog.locator('#tm-compare-a option[value="r2"]').count() == 0
                assert dialog.locator('#tm-compare-b option[value="r2"]').count() == 0
                dialog.locator('.modal-head .icon-close').click()
                page.locator('[data-tact="tab"][data-tid="staff"]').click()
                assert archive.count() == 0
                print(f'PASS role archive: {engine} / {width}px / {theme}', flush=True)
                # Shared field state: pointer and keyboard use the same single border as icon search.
                page.goto(origin+'/index.html?check=fields#design-system', wait_until='networkidle')
                page.locator('[data-ds-tab="components"]').click()
                page.locator('[data-ds-category="forms"]').click()
                search_input = page.locator('#ds-input-search')
                search_surface = search_input.locator('..')
                state = "(e)=>{const c=getComputedStyle(e);return [c.borderTopColor,c.borderTopWidth,c.outlineStyle,c.boxShadow,c.borderRadius,c.minHeight]}"
                resting = search_surface.evaluate(state)
                search_input.click()
                canonical = search_surface.evaluate(state)
                assert canonical[0] != resting[0] and canonical[1] == '1px'
                assert canonical[2:4] == ['none','none']
                for selector in ('#ds-name','#ds-telegram','#ds-email','#ds-text'):
                    control = page.locator(selector)
                    control.click()
                    assert control.evaluate(state) == canonical
                    assert search_surface.evaluate(state) == resting
                    page.keyboard.press('Tab')
                    assert control.evaluate(state) == resting
                for id in ('ds-select','ds-role-select'):
                    control = page.locator('[data-select-for="'+id+'"]')
                    control.click()
                    assert control.get_attribute('aria-expanded') == 'true'
                    assert control.evaluate(state) == canonical
                    page.keyboard.press('Escape')
                    assert control.get_attribute('aria-expanded') == 'false'
                    assert control.evaluate(state) == canonical
                    page.locator('#ds-name').click()
                    assert control.evaluate(state) == resting
                for selector in ('#ds-disabled','[data-select-for="ds-disabled-select"]'):
                    control = page.locator(selector)
                    assert control.is_disabled()
                    assert control.evaluate(state) == resting
                # Existing application fields, not merely the component catalogue.
                page.goto(origin+'/index.html?check=app-fields', wait_until='networkidle')
                page.locator('[data-view="team"]').click()
                page.locator('[data-tact="staff-view"][data-tid="s6"]').click()
                control = dialog.locator('#tm-card-telegram')
                control.click()
                assert control.evaluate(state) == canonical
                dialog.locator('.modal-head .icon-close').click()
                page.locator('[data-tact="filter-toggle"]').click()
                dialog.locator('.modal-head .icon-close').click()
                page.locator('[data-tact="tab"][data-tid="log"]').click()
                page.locator('[data-tact="filter-toggle"]').click()
                dialog.locator('[data-tact="filter-expand"][data-tid="period"]').click()
                date = dialog.locator('#tm-logdate')
                date.focus()
                assert date.evaluate(state) == canonical
                dialog.locator('.modal-head .icon-close').click()
                print(f'PASS field states: {engine} / {width}px / {theme}', flush=True)
                errors.extend(page.evaluate("window.__cspViolations"))
                assert not errors, errors
                print(f'PASS modal compatibility: {engine} / {width}px / {theme}', flush=True)
                ctx.close()
        browser.close()
finally:
    server.shutdown()
    server.server_close()
