from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
import os
import shutil
import sys
from playwright.sync_api import sync_playwright

root = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parents[1]
assert (root / 'index.html').is_file(), 'Demo index.html is missing'
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(root)))
Thread(target=server.serve_forever, daemon=True).start()
origin = f'http://127.0.0.1:{server.server_port}'
try:
    with sync_playwright() as p:
        executable = os.environ.get('CHROMIUM_PATH') or shutil.which('chromium')
        browser = p.chromium.launch(headless=True, **({'executable_path': executable} if executable else {}))
        # T-02 independently exercises the journal in all four desktop combinations,
        # before the legacy end-to-end scenarios (which also cover live mutations).
        for width in (1440, 1024):
            for theme in ('light', 'dark'):
                journal_errors = []
                ctx = browser.new_context(viewport={'width': width, 'height': 900}, color_scheme=theme, service_workers='block')
                def journal_guard(route):
                    url = urlsplit(route.request.url)
                    if f'{url.scheme}://{url.netloc}' != origin or route.request.method != 'GET' or route.request.resource_type in ('fetch', 'xhr', 'websocket', 'eventsource'):
                        journal_errors.append('Forbidden request: ' + route.request.resource_type)
                        route.abort()
                    else:
                        route.continue_()
                ctx.route('**/*', journal_guard)
                page = ctx.new_page()
                page.on('pageerror', lambda err: journal_errors.append(str(err)))
                page.add_init_script("window.__cspViolations=[]; document.addEventListener('securitypolicyviolation',e=>window.__cspViolations.push(e.violatedDirective));")
                page.goto(origin + '/index.html', wait_until='networkidle')
                assert page.locator('html').get_attribute('data-theme') == theme
                page.locator('[data-view="team"]').click()
                assert page.locator('.tm-tabs .seg button').count() == 3
                main_nav = page.locator('.top nav.ui-primary-nav')
                assert main_nav.count() == 1
                assert main_nav.evaluate("(e)=>getComputedStyle(e).backgroundColor") == 'rgba(0, 0, 0, 0)'
                assert main_nav.locator('button.on').get_attribute('data-view') == 'team'
                assert main_nav.locator('button.on').evaluate("(e)=>getComputedStyle(e,'::after').height") == '2px'
                toolbar = page.locator('.toolbar.tm-filterbar')
                staff_table = page.locator('.block.tm-staff')
                assert staff_table.locator('.tm-filterbar').count() == 0
                assert toolbar.evaluate("(e)=>getComputedStyle(e).backgroundColor") == 'rgba(0, 0, 0, 0)'
                assert toolbar.evaluate("(e)=>getComputedStyle(e).marginBottom") == '32px'
                assert toolbar.evaluate("(e)=>getComputedStyle(e).paddingLeft") == '0px'
                assert toolbar.evaluate("(e)=>getComputedStyle(e).paddingBottom") == '0px'
                assert staff_table.evaluate("(e)=>getComputedStyle(e).borderTopLeftRadius") == '20px'
                assert staff_table.evaluate("(e)=>getComputedStyle(e).overflow") == 'hidden'
                tb, st = toolbar.bounding_box(), staff_table.bounding_box()
                assert abs(st['y'] - (tb['y'] + tb['height']) - 32) < 2
                tabs = page.locator('.tm-tabs').bounding_box()
                assert abs(tb['y'] - (tabs['y'] + tabs['height']) - 32) < 2
                assert abs(st['x'] - tb['x']) < 2
                assert main_nav.evaluate("(e)=>e.scrollWidth<=e.clientWidth+1")
                assert page.locator('.tm-tabs .seg').evaluate("(e)=>getComputedStyle(e).backgroundColor") != 'rgba(0, 0, 0, 0)'
                for tab_id in ('staff', 'roles', 'log'):
                    tab_icon = page.locator('[data-tact="tab"][data-tid="' + tab_id + '"] > svg.tm-tabicon')
                    assert tab_icon.count() == 1 and tab_icon.is_visible()
                    assert tab_icon.bounding_box()['width'] == 18
                    assert tab_icon.get_attribute('aria-hidden') == 'true'
                assert page.locator('[data-view="team-log"]').count() == 0
                page.locator('[data-tact="tab"][data-tid="log"]').click()
                assert page.locator('#main h1').inner_text() == 'Команда'
                assert page.locator('[data-tact="tab"][data-tid="log"] .tm-count').count() == 0
                assert page.locator('.tm-tabactions button').count() == 0
                assert page.locator('.block.tm-journal .tm-filterbar').count() == 0
                assert page.locator('.block.tm-journal').evaluate("(e)=>getComputedStyle(e).borderTopLeftRadius") == '20px'
                assert page.locator('.tm-journal-table th').first.evaluate("(e)=>getComputedStyle(e).borderBottomWidth") == '1px'
                journal = page.locator('#tm-loglist')
                rows = journal.locator('tbody tr')
                dialog = page.locator('dialog')
                assert rows.count() == 6
                assert journal.locator('th').count() == 5
                assert journal.locator('th').last.get_attribute('aria-sort') == 'descending'
                assert '10.12.2026' in rows.first.inner_text()
                assert '12.11.2026' in rows.last.inner_text()
                assert rows.locator('button').count() == 0
                assert page.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1")
                page.locator('[data-tact="log-sort"][data-tid="time"]').click()
                assert '12.11.2026' in rows.first.inner_text()
                page.locator('#tm-logq').fill('DEMO-C001')
                assert rows.count() == 1
                page.locator('[data-tact="clear-log-search"]').click()
                assert rows.count() == 6
                page.locator('[data-tact="filter-toggle"]').click()
                assert dialog.locator('.tm-filtergroup').count() == 5
                bounds = dialog.bounding_box()
                assert abs(bounds['x']+bounds['width']/2-width/2)<20
                assert abs(bounds['y']+bounds['height']/2-450)<20
                dialog.locator('[data-tact="filter-expand"][data-tid="employee"]').click()
                employee_input = dialog.locator('#tm-logemployee-q')
                assert dialog.locator('[data-tact="filter-value"][data-tid^="employee:"]').count() == 0
                scope = dialog.locator('.tm-logscope')
                assert scope.bounding_box()['width'] < dialog.locator('.tm-logscope-wrap').bounding_box()['width']
                employee_input.fill('Анна')
                assert dialog.locator('#tm-logemployee-results').is_visible()
                assert dialog.locator('#tm-logemployee-results [role="option"] .ui-staffavatar').count() == dialog.locator('#tm-logemployee-results [role="option"]').count()
                assert dialog.locator('.modal-actions').evaluate("e => getComputedStyle(e).borderTopWidth") == '0px'
                assert dialog.locator('.tm-filtergroup').last.evaluate("e => getComputedStyle(e).borderBottomWidth") == '0px'
                assert dialog.locator('.tm-logscope[role="radiogroup"] [aria-checked="true"]').count() == 1
                employee_input.press('ArrowDown')
                employee_input.press('Enter')
                assert dialog.locator('#tm-logemployee-chips').get_by_text('Анна Тестова').is_visible()
                employee_input.fill('Иван')
                dialog.locator('[data-tact="log-draft-add"][data-tid="s3"]').click()
                assert dialog.locator('#tm-logemployee-chips .tm-rolechip').count() == 2
                dialog.locator('[data-tact="log-draft-remove"][data-tid="s3"]').click()
                assert dialog.locator('#tm-logemployee-chips .tm-rolechip').count() == 1
                for key, value in [('action','Изменение клиента'),('section','Клиенты'),('client','DEMO-C002')]:
                    dialog.locator('[data-tact="filter-expand"][data-tid="'+key+'"]').click()
                    dialog.locator('[data-tact="filter-value"][data-tid="'+key+':'+value+'"]').click()
                dialog.locator('[data-tact="log-scope"][data-tid="actor"]').click()
                assert dialog.locator('#tm-filter-apply').inner_text().endswith('1')
                dialog.locator('[data-tact="filter-apply"]').click()
                assert rows.count() == 1
                assert 'Анна Тестова' in rows.first.inner_text()
                page.locator('[data-tact="filter-toggle"]').click()
                dialog.locator('[data-tact="filter-expand"][data-tid="period"]').click()
                dialog.locator('#tm-logdate').fill('2026-12-10')
                assert dialog.locator('#tm-filter-apply').inner_text().endswith('1')
                dialog.locator('#tm-logdate').fill('2026-12-09')
                assert dialog.locator('#tm-filter-apply').inner_text().endswith('0')
                page.keyboard.press('Escape')
                assert rows.count() == 1
                page.locator('[data-tact="filter-toggle"]').click()
                dialog.locator('[data-tact="filter-expand"][data-tid="period"]').click()
                dialog.locator('#tm-logdate').fill('2026-12-10')
                dialog.locator('[data-tact="filter-apply"]').click()
                assert rows.count() == 1
                page.locator('[data-tact="filter-toggle"]').click()
                dialog.locator('[data-tact="filter-expand"][data-tid="period"]').click()
                assert dialog.locator('#tm-logdate').input_value() == '2026-12-10'
                dialog.locator('[data-tact="log-date-clear"]').click()
                assert dialog.locator('#tm-logdate').input_value() == ''
                dialog.locator('[data-tact="filter-value"][data-tid="period:today"]').click()
                assert dialog.locator('#tm-logdate').input_value() == ''
                page.keyboard.press('Escape')
                admins = page.locator('[data-tact="log-rights"]')
                assert 'Изменения доступа' in admins.inner_text()
                admins.click()
                assert admins.locator('.tm-quick-x svg').count() == 1
                assert page.locator('[data-tact="log-rights-clear"]').count() == 0
                assert rows.count() == 0
                admins.locator('.tm-quick-x').click()
                assert rows.count() == 1
                admins.click()
                assert journal.get_by_text('Нет событий по заданным условиям',exact=True).is_visible()
                page.locator('[data-tact="reset-log"]').click()
                assert rows.count() == 6
                # T-03: direct links, filter edits, zero results and exact return context.
                page.locator('[data-tact="filter-toggle"]').click()
                dialog.locator('[data-tact="filter-expand"][data-tid="section"]').click()
                dialog.locator('[data-tact="filter-value"][data-tid="section:Клиенты"]').click()
                dialog.locator('[data-tact="filter-apply"]').click()
                page.locator('#tm-logq').fill('DEMO-C001')
                page.locator('[data-tact="log-rights"]').click()
                page.locator('[data-tact="tab"][data-tid="staff"]').click()
                assert page.locator('[data-staff]').count() == 8
                off_filter = page.locator('[data-tact="off"]')
                off_filter.click()
                assert off_filter.get_attribute('aria-pressed') == 'true'
                assert off_filter.locator('.tm-quick-x svg').count() == 1
                assert page.locator('[data-tact="off-clear"]').count() == 0
                assert page.locator('[data-staff]').count() == 1
                off_filter.locator('.tm-quick-x').click()
                assert off_filter.get_attribute('aria-pressed') == 'false'
                assert page.locator('[data-staff]').count() == 8
                page.locator('#tm-staffq').fill('Анна')
                page.locator('[data-tact="filter-toggle"]').click()
                dialog.locator('[data-tact="filter-expand"][data-tid="role"]').click()
                dialog.locator('[data-tact="filter-value"][data-tid="role:lead"]').click()
                dialog.locator('[data-tact="filter-apply"]').click()
                page.locator('[data-tact="staff-sort"][data-tid="role"]').click()
                saved_sort = page.locator('[data-tact="staff-sort"][data-tid="role"]').get_attribute('aria-label')
                page.locator('[data-tact="staff-view"][data-tid="s4"]').click()
                assert dialog.locator('.tm-card-history').get_by_role('heading').inner_text() == 'История изменений'
                assert dialog.locator('.tm-card-history table').count() == 0
                dialog.locator('[data-tact="staff-log-target"]').click()
                assert not dialog.is_visible()
                assert page.locator('[data-tact="tab"][data-tid="log"]').get_attribute('aria-pressed') == 'true'
                assert page.locator('#tm-logq').input_value() == ''
                assert page.locator('[data-tact="log-rights"]').get_attribute('aria-pressed') == 'false'
                assert page.locator('.tm-filtertrigger .tm-count').inner_text() == '1'
                assert page.locator('.tm-journal-chips .tm-rolechip').get_by_role('button', name='Анна Тестова', exact=True).is_visible()
                assert page.locator('.tm-journal-chips .tm-rolechip').get_by_text('Объект:', exact=True).is_visible()
                assert rows.count() == 1
                assert 'Способ входа' in rows.first.inner_text()
                rows.first.locator('[data-tact="journal-staff-view"][data-tid="s1"]').click()
                assert dialog.locator('#demo-modal-title').inner_text() == 'Александр Дёмин'
                assert dialog.locator('.tm-staffcard').is_visible()
                dialog.locator('.modal-head .icon-close').click()
                assert rows.count() == 1
                rows.first.locator('[data-tact="journal-staff-view"][data-tid="s4"]').click()
                assert dialog.locator('#demo-modal-title').inner_text() == 'Анна Тестова'
                dialog.locator('.modal-head .icon-close').click()
                assert page.locator('[data-tact="tab"][data-tid="log"]').get_attribute('aria-pressed') == 'true'
                page.locator('[data-tact="filter-toggle"]').click()
                dialog.locator('[data-tact="filter-expand"][data-tid="employee"]').click()
                dialog.locator('[data-tact="log-scope"][data-tid="actor"]').click()
                dialog.locator('[data-tact="filter-apply"]').click()
                assert 'DEMO-C002' in rows.first.inner_text()
                assert page.locator('.tm-journal-chips .tm-rolechip').get_by_text('Автор:', exact=True).is_visible()
                page.locator('#tm-logq').fill('несуществующее событие')
                assert rows.count() == 0
                page.locator('[data-tact="reset-log"]').click()
                assert rows.count() == 6
                assert page.locator('[data-tact="staff-log-return"]').count() == 0
                rows.locator('[data-tact="journal-staff-view"][data-tid="s4"]').first.click()
                assert dialog.is_visible()
                assert dialog.locator('#demo-modal-title').inner_text() == 'Анна Тестова'
                dialog.locator('.modal-head .icon-close').click()
                page.locator('[data-tact="tab"][data-tid="staff"]').click()
                assert page.locator('#tm-staffq').input_value() == 'Анна'
                assert page.locator('.tm-filtertrigger .tm-count').inner_text() == '1'
                assert page.locator('[data-tact="staff-sort"][data-tid="role"]').get_attribute('aria-label') == saved_sort
                page.locator('[data-tact="staff-view"][data-tid="s4"]').click()
                dialog.locator('[data-tact="staff-log-actor"]').click()
                assert rows.count() == 1
                assert 'DEMO-C002' in rows.first.inner_text()
                page.locator('[data-tact="log-remove-employee"][data-tid="s4"]').click()
                assert rows.count() == 6
                assert page.locator('.tm-journal-chips').count() == 0
                page.locator('.tm-journal-origin [data-tact="journal-staff-view"][data-tid="s4"]').click()
                assert dialog.is_visible()
                dialog.locator('.modal-head .icon-close').click()
                page.locator('[data-tact="tab"][data-tid="staff"]').click()
                page.locator('[data-tact="filter-clear-all"]').click()
                page.locator('[data-tact="clear-staff-search"]').click()
                page.locator('[data-tact="staff-view"][data-tid="s6"]').click()
                dialog.locator('[data-tact="staff-log-actor"]').click()
                assert rows.count() == 0
                page.locator('.tm-journal-chips [data-tact="journal-staff-view"][data-tid="s6"]').click()
                assert dialog.locator('#demo-modal-title').inner_text() == 'Елена Демо'
                dialog.locator('.icon-close').click()
                journal_errors.extend(page.evaluate("window.__cspViolations"))
                assert not journal_errors, journal_errors
                print(f'PASS T-02: {width}px / {theme}', flush=True)
                ctx.close()
        for width in (1440, 1024):
            for theme in ('light', 'dark'):
                errors = []
                context = browser.new_context(viewport={'width': width, 'height': 900}, color_scheme=theme, service_workers='block')
                def guard(route):
                    url = urlsplit(route.request.url)
                    if f'{url.scheme}://{url.netloc}' != origin or route.request.method != 'GET' or url.path.startswith('/api/') or route.request.resource_type in ('fetch', 'xhr', 'websocket', 'eventsource'):
                        errors.append('Forbidden request: ' + route.request.resource_type)
                        route.abort()
                    else:
                        route.continue_()
                context.route('**/*', guard)
                page = context.new_page()
                page.on('pageerror', lambda err: errors.append(str(err)))
                page.on('websocket', lambda _: errors.append('WebSocket attempted'))
                page.add_init_script("window.__cspViolations=[]; document.addEventListener('securitypolicyviolation', e=>window.__cspViolations.push(e.violatedDirective));")
                response = page.goto(origin + '/index.html', wait_until='networkidle')
                assert response and response.ok
                csp = page.locator('meta[http-equiv="Content-Security-Policy"]').get_attribute('content') or ''
                directives = {part.strip().split()[0]: part.strip().split()[1:] for part in csp.split(';') if part.strip()}
                for key in ('connect-src', 'object-src', 'base-uri', 'form-action'):
                    assert directives.get(key) == ["'none'"], 'Missing restrictive CSP: ' + key
                assert page.locator('h1').inner_text() == 'Сводка'
                assert page.locator('html').get_attribute('data-theme') == theme
                for tab in ('clients','atx','fun','team','sup','dash','brands','dash'):
                    page.locator('[data-view="'+tab+'"]').click()
                    assert page.locator('#main h1').is_visible()
                assert page.locator('.top nav.tabs button').count() == 5
                assert page.locator('.top .who .header-icon').count() == 8
                assert page.locator('[data-view="team-log"]').count() == 0
                assert page.locator('.demo-footer, #extra').count() == 0
                assert page.locator('#theme').is_visible()
                assert page.locator('#ds-theme-home + .header-language').count() == 1
                page.locator('#theme').click()
                assert page.locator('html').get_attribute('data-theme') != theme
                page.locator('#theme').click()
                assert page.locator('html').get_attribute('data-theme') == theme
                for route in ('marketing','finance'):
                    page.goto(origin + '/index.html?view=' + route + '#' + route, wait_until='networkidle')
                    assert page.locator('#main h1').is_visible()
                page.locator('[data-view="team"]').click()
                assert page.locator('[data-staff]').count() == 8
                # T-01.3: four columns; details and brand drilldown use the shared dialog.
                assert page.locator('.tm-header [data-tact="staff-sort"]').count() == 4
                assert page.locator('.tm-header [data-tid="job"], .tm-header [data-tid="login"]').count() == 0
                assert page.locator('[data-staff="s1"]').locator(':scope > *').count() == 4
                assert page.locator('[data-staff="s1"] [data-tact="keys"]').count() == 0
                search_border = page.locator('.tm-searchbox').evaluate("(e)=>getComputedStyle(e).borderTopColor")
                divider = page.locator('[data-staff="s1"]').evaluate("(e)=>getComputedStyle(e).borderTopColor")
                assert page.locator('.tm-staffinner > .tm-header').evaluate("(e)=>getComputedStyle(e).borderTopWidth") == '0px'
                assert page.locator('.tm-staffinner > .tm-header').evaluate("(e)=>getComputedStyle(e).borderBottomWidth") == '1px'
                assert page.locator('.tm-staffinner > .tm-header + .tm-staffrow').evaluate("(e)=>getComputedStyle(e).borderTopWidth") == '0px'
                assert page.locator('.tm-staffinner > [data-staff]').nth(1).evaluate("(e)=>getComputedStyle(e).borderTopWidth") == '1px'
                page.locator('[data-tact="staff-view"][data-tid="s1"]').click()
                card = page.locator('dialog')
                assert card.locator('.tm-cardhead [data-staff-role="owner"]').is_visible()
                assert card.locator('.tm-cardtitle .status.ok').count() == 0
                assert card.locator('.tm-staffcard').get_by_text('Руководитель', exact=True).count() == 0
                assert card.locator('.tm-staffcard').get_by_text('Статус', exact=True).count() == 0
                assert card.locator('.tm-cardjob').count() == 0
                assert card.locator('.tm-cardemailrow').evaluate("(e)=>e.previousElementSibling.classList.contains('tm-cardtitle')")
                assert card.locator('.tm-cardemailrow').evaluate("(e)=>e.nextElementSibling.classList.contains('tm-staffroles')")
                assert card.locator('.tm-accessrow').get_by_text('Сводка', exact=True).is_visible()
                assert card.locator('.tm-accessrow').get_by_text('Партнёрка', exact=True).is_visible()
                assert card.locator('.tm-accessrow').get_by_text('Бренды', exact=True).is_visible()
                assert card.locator('.tp-staffdetails').count() == 1
                assert card.locator('.tm-brandsrow .tm-brandlink').count() == 1
                assert card.locator('.tm-cardemail svg').count() == 1
                assert card.locator('.tm-cardemail').evaluate("(e)=>getComputedStyle(e).textDecorationLine") == 'none'
                # T-01.6: contact, protected own access, transient scrollbar.
                assert card.locator('.tm-cardhead a.tm-cardemail').get_attribute('href') == 'mailto:owner@example.invalid'
                assert card.locator('.tm-staffcard').get_by_text('owner@example.invalid', exact=True).count() == 0
                assert card.locator('.tm-cardtitle [data-tact="card-edit"]').is_visible()
                assert card.locator('.tm-cardemailrow [data-tact="card-edit"]').is_visible()
                assert card.locator('[data-tid="s1:role"][data-tact="card-edit"]').count() == 0
                # Right-side staff drawer: half viewport, fixed header/footer and inner scroll.
                page.wait_for_function("() => !document.querySelector('#modal').getAnimations().some(a=>a.playState==='running')")
                assert card.locator('#tm-card-telegramId').evaluate("(e)=>getComputedStyle(e).borderTopColor") == search_border
                assert card.locator('.tm-accessrow').evaluate("(e)=>getComputedStyle(e).borderBottomColor") == divider
                scrollbody = card.locator('.tm-staffcard')
                drawer_box = card.bounding_box()
                assert abs(drawer_box['width'] - width * .5) < 2
                assert abs(drawer_box['x'] + drawer_box['width'] - width) < 2
                assert abs(drawer_box['y']) < 2 and abs(drawer_box['height'] - 900) < 2
                assert scrollbody.evaluate("(e)=>getComputedStyle(e).scrollbarWidth") == 'none'
                assert scrollbody.evaluate("(e)=>e.clientWidth===e.offsetWidth")
                inner = card.locator('.modal-inner').bounding_box()
                field = card.locator('#tm-card-telegramId').bounding_box()
                close = card.locator('.modal-head > .icon-close').bounding_box()
                col = card.locator('#tm-card-telegramId').locator('..').bounding_box()
                assert abs(field['width'] - max(173, col['width'] * .36)) < 2
                assert abs(card.locator('.tm-accessrow .tm-cardfieldbody').bounding_box()['width'] - col['width']) < 2
                assert abs(card.locator('.tm-brandsrow .tm-cardfieldbody').bounding_box()['width'] - col['width']) < 2
                summary = card.locator('.tm-staff-summary')
                plate = summary.bounding_box()
                assert abs((field['x'] + field['width']) - (plate['x'] + plate['width'] - 16)) < 2
                assert abs((close['x'] + close['width']) - (plate['x'] + plate['width'])) < 2
                assert summary.evaluate("(e)=>getComputedStyle(e).backgroundColor") == page.locator('.tm-staff').evaluate("(e)=>getComputedStyle(e).backgroundColor")
                assert summary.evaluate("(e)=>getComputedStyle(e).backgroundColor") != card.evaluate("(e)=>getComputedStyle(e).backgroundColor")
                assert summary.locator('.tm-accessrow, .tm-brandsrow').count() == 2
                assert summary.locator('.tm-card-history').count() == 0
                page.set_viewport_size({'width': width, 'height': 480})
                assert scrollbody.evaluate("(e)=>e.scrollHeight>e.clientHeight")
                page.wait_for_function("()=>document.querySelector('.tm-staffcard').classList.contains('tm-more-below')")
                assert scrollbody.evaluate("(e)=>getComputedStyle(e).maskImage") != 'none'
                scrollbody.evaluate("(e)=>{e.scrollTop=e.scrollHeight;}")
                page.wait_for_function("()=>!document.querySelector('.tm-staffcard').classList.contains('tm-more-below')")
                assert scrollbody.evaluate("(e)=>getComputedStyle(e).maskImage") == 'none'
                scrollbody.evaluate("(e)=>{e.scrollTop=0;}")
                page.wait_for_function("()=>document.querySelector('.tm-staffcard').classList.contains('tm-more-below')")
                head_before = card.locator('.modal-head').bounding_box()
                footer_before = card.locator('.modal-actions').bounding_box()
                scrollbody.evaluate("(e)=>{e.scrollTop=40;}")
                assert scrollbody.evaluate("(e)=>e.scrollTop") > 0
                assert card.locator('.modal-head').bounding_box() == head_before
                assert card.locator('.modal-actions').bounding_box() == footer_before
                assert card.locator('#modal-body').evaluate("(e)=>e.scrollTop") == 0
                page.wait_for_function("() => document.querySelector('#modal-scroll-thumb').classList.contains('is-visible')")
                assert scrollbody.evaluate("(e)=>e.clientWidth===e.offsetWidth")
                page.wait_for_function("() => !document.querySelector('#modal-scroll-thumb').classList.contains('is-visible')")
                page.set_viewport_size({'width': width, 'height': 900})
                scrollbody.evaluate("(e)=>{e.scrollTop=0;}")
                # Help remains in the accessible tooltip, not below the input.
                for label, hint in [('Telegram ID', 'Учебный бот'), ('Telegram', 'Бренды увидят'), ('Адреса входа', 'Включите')]:
                    help_button = card.get_by_role('button', name='Подсказка: ' + label, exact=True)
                    tip = card.locator('#' + help_button.get_attribute('aria-describedby'))
                    assert not tip.is_visible()
                    help_button.hover()
                    assert tip.is_visible() and hint in tip.inner_text()
                    assert tip.evaluate("(e)=>getComputedStyle(e).backgroundColor") == card.evaluate("(e)=>{const p=document.createElement('span');p.style.backgroundColor='var(--tip-bg)';e.append(p);const color=getComputedStyle(p).backgroundColor;p.remove();return color;}")
                    page.mouse.move(0, 0)
                    help_button.focus()
                    assert tip.is_visible()
                    page.keyboard.press('Escape')
                    assert card.is_visible() and not tip.is_visible()
                track = card.locator('.tm-switchtrack').bounding_box()
                address = card.locator('#tm-address-label').bounding_box()
                assert address['x'] + address['width'] <= track['x'] + 1
                assert abs(track['x'] + track['width'] - (field['x'] + field['width'])) < 2
                assert card.get_by_text('Способ входа', exact=True).is_visible()
                assert card.locator('#tm-card-way').count() == 0
                login = card.locator('.tm-loginrow .ui-compact-radio')
                assert login.get_by_role('radio', name='Ключ', exact=True).get_attribute('aria-checked') == 'true'
                assert login.get_by_role('radio', name='Почта', exact=True).is_disabled()
                assert login.get_by_role('radio', name='Ключ', exact=True).is_disabled()
                assert card.locator('.tm-loginrow .toggle-chip').count() == 0
                assert card.locator('.tm-loginkeys .toggle-chip').count() == 2
                card.get_by_role('button', name='Ключ 1', exact=True).click()
                assert card.locator('#demo-modal-title').inner_text() == 'Ключ 1'
                key_box = card.bounding_box()
                assert abs(key_box['width'] - 540) < 2
                assert abs(key_box['y'] + key_box['height']/2 - 450) < 20
                assert card.get_by_text('MacBook · Chrome', exact=True).is_visible()
                assert card.get_by_text('iPhone · Safari', exact=True).count() == 0
                assert card.get_by_role('button', name='Отозвать').count() == 0
                card.get_by_role('button', name='К сотруднику').click()
                card.get_by_role('button', name='Ключ 2', exact=True).click()
                assert card.get_by_text('iPhone · Safari', exact=True).is_visible()
                card.get_by_role('button', name='К сотруднику').click()
                assert card.locator('#demo-modal-title').inner_text() == 'Александр Дёмин'
                card.get_by_role('link', name='Demo One', exact=True).click()
                assert page.locator('#main h1').inner_text() == 'Бренды · White Label'
                assert card.locator('#demo-modal-title').inner_text() == 'Demo One'
                card.locator('.icon-close').click()
                page.locator('[data-view="team"]').click()
                brandrow = page.locator('[data-staff="s2"] .tm-brandchips')
                assert brandrow.get_by_role('link').count() == 2
                assert brandrow.get_by_role('button', name='+1').is_visible()
                brandrow.get_by_role('button', name='+1').click()
                assert card.locator('#demo-modal-title').inner_text() == 'Бренды сотрудника'
                assert card.locator('.tm-brandchips a').count() == 3
                card.get_by_role('link', name='Demo Three', exact=True).click()
                assert card.locator('#demo-modal-title').inner_text() == 'Demo Three'
                assert card.get_by_text('На проверке', exact=True).is_visible()
                card.locator('.icon-close').click()
                page.locator('[data-view="team"]').click()
                page.locator('[data-tact="staff-view"][data-tid="s2"]').click()
                assert card.locator('.tm-brandsrow .tm-brandlink').count() == 3
                assert card.locator('.tm-brandsrow .tm-brandmore').count() == 0
                for selector in ('.tm-accessrow', '.tm-brandsrow'):
                    assert card.locator(selector + ' .tm-tags').evaluate("(e)=>getComputedStyle(e).justifyContent") == 'flex-end'
                assert card.locator('.modal-actions [data-act="close"]').count() == 0
                assert card.locator('.modal-head [data-act="close"]').count() == 1
                disable = card.locator('[data-tact="disable"]')
                assert disable.locator('svg').count() == 1
                assert disable.evaluate("(e)=>e===e.parentElement.firstElementChild")
                add_role = card.locator('[data-tact="staff-role-picker"]')
                assert add_role.evaluate("(e)=>getComputedStyle(e).backgroundColor") == 'rgba(0, 0, 0, 0)'
                assert add_role.evaluate("(e)=>getComputedStyle(e).height") == '32px'
                card.locator('.icon-close').click()
                page.locator('[data-tact="staff-view"][data-tid="s5"]').click()
                assert card.locator('.tm-loginrow .ui-compact-radio').get_by_role('radio', name='Почта', exact=True).get_attribute('aria-checked') == 'true'
                assert card.get_by_role('button', name='Письмо ещё раз').is_visible()
                card.locator('.icon-close').click()
                # Employee avatars: generated test image, draft, save, remove, discard.
                row_avatar = page.locator('[data-staff="s7"] .ui-staffavatar')
                assert row_avatar.inner_text() == 'ОП'
                assert row_avatar.bounding_box()['width'] == 36
                for sid in ('s4','s6','s7'):
                    identity = page.locator('[data-staff="'+sid+'"] .tm-staffidentity')
                    avatar_box = identity.locator('.ui-staffavatar').bounding_box()
                    contact_box = identity.locator('.tm-staffcontact').bounding_box()
                    assert abs(avatar_box['y'] + avatar_box['height']/2 - contact_box['y'] - contact_box['height']/2) < 1.5
                page.locator('[data-tact="staff-view"][data-tid="s7"]').click()
                large_avatar = card.locator('.tm-avatarblock .ui-staffavatar')
                assert large_avatar.inner_text() == 'ОП'
                assert large_avatar.bounding_box()['width'] == 72
                assert large_avatar.bounding_box()['height'] == 72
                assert large_avatar.bounding_box()['x'] < card.locator('.tm-cardtitle').bounding_box()['x']
                import base64
                png = base64.b64decode(page.evaluate("() => {const c=document.createElement('canvas'); c.width=c.height=32; const x=c.getContext('2d'); x.fillStyle='#4477aa'; x.fillRect(0,0,32,32); return c.toDataURL('image/png').split(',')[1];}"))
                photo_input = card.locator('#tm-avatar-file')
                photo_input.set_input_files({'name':'demo.png','mimeType':'image/png','buffer':png})
                large_avatar.locator('img').wait_for(state='visible')
                assert row_avatar.locator('img').count() == 0
                card.locator('[data-tact="card-save-all"]').click()
                assert row_avatar.locator('img').count() == 1
                assert row_avatar.locator('img').get_attribute('src').startswith('data:image/jpeg;base64,')
                card.locator('[data-tact="avatar-remove"]').click()
                assert large_avatar.inner_text() == 'ОП'
                card.locator('.icon-close').click()
                page.locator('[data-tact="staff-view"][data-tid="s7"]').click()
                assert large_avatar.locator('img').count() == 1
                card.locator('[data-tact="avatar-remove"]').click()
                card.locator('[data-tact="card-save-all"]').click()
                assert row_avatar.inner_text() == 'ОП'
                card.locator('.icon-close').click()
                # T-01.1: clear remains visible after blur; clearing preserves other filters.
                search = page.locator('#tm-staffq')
                clear = page.locator('[data-tact="clear-staff-search"]')
                assert not clear.is_visible()
                for _ in range(2):
                    search.fill('no-such-employee')
                    page.locator('h1').click()
                    assert clear.is_visible() and page.locator('[data-staff]').count() == 0
                    clear.click()
                    assert search.input_value() == '' and page.locator('[data-staff]').count() == 8
                    assert not clear.is_visible() and search.evaluate('(e) => e === document.activeElement')
                assert page.locator('.tm-filterbar [data-tact="needs"]').is_visible()
                assert page.locator('.tm-filtertrigger').evaluate("(e)=>getComputedStyle(e).backgroundColor") == 'rgba(0, 0, 0, 0)'
                assert page.locator('[data-tact="needs"]').evaluate("(e)=>getComputedStyle(e).backgroundColor") != page.locator('[data-tact="off"]').evaluate("(e)=>getComputedStyle(e).backgroundColor")
                needs = page.locator('[data-tact="needs"]')
                needs.click()
                assert needs.get_attribute('aria-pressed') == 'true'
                assert page.locator('[data-staff]').count() == 1
                assert page.locator('[data-staff="s6"]').is_visible()
                reset = needs.locator('.tm-quick-x')
                assert reset.is_visible()
                assert reset.locator('svg').count() == 1
                assert page.locator('[data-tact="needs-clear"]').count() == 0
                search.fill('nothing')
                clear.click()
                assert needs.get_attribute('aria-pressed') == 'true' and page.locator('[data-staff]').count() == 1
                reset.click()
                assert needs.get_attribute('aria-pressed') == 'false' and not reset.is_visible()
                assert page.locator('[data-staff]').count() == 8
                # Quick filters share a style, sit together, and remain mutually exclusive.
                disabled_filter = page.locator('[data-tact="off"]')
                assert disabled_filter.is_visible()
                assert disabled_filter.evaluate('(e) => e.classList.contains("tm-needs")')
                assert disabled_filter.bounding_box()['x'] >= needs.bounding_box()['x'] + needs.bounding_box()['width']
                assert abs(disabled_filter.bounding_box()['y'] - needs.bounding_box()['y']) < 2
                needs.click()
                disabled_filter.click()
                assert disabled_filter.get_attribute('aria-pressed') == 'true'
                assert needs.get_attribute('aria-pressed') == 'false'
                assert page.locator('[data-staff]').count() == 1
                assert disabled_filter.locator('.tm-quick-x svg').count() == 1
                assert page.locator('[data-tact="off-clear"]').count() == 0
                disabled_filter.click()
                assert disabled_filter.get_attribute('aria-pressed') == 'false'
                assert page.locator('[data-staff]').count() == 8
                # Team filter accordions: collapse, multiple categories, clear and apply.
                trigger = page.locator('[data-tact="filter-toggle"]')
                trigger.click()
                dialog = page.locator('dialog')
                assert dialog.is_visible()
                box = dialog.bounding_box()
                assert abs(box['x'] + box['width']/2 - page.viewport_size['width']/2) < 20
                assert abs(box['y'] + box['height']/2 - page.viewport_size['height']/2) < 20
                assert dialog.locator('[data-tact="filter-expand"][aria-expanded="false"]').count() == 5
                assert dialog.locator('.toggle-chip:visible').count() == 0
                assert dialog.locator('.tm-filterclear:visible').count() == 0
                draft_reset = dialog.locator('[data-tact="filter-clear-draft"]')
                inline_reset = page.locator('[data-tact="filter-clear-all"]')
                assert not draft_reset.is_visible() and not inline_reset.is_visible()
                assert dialog.get_by_role('button', name='Отмена', exact=True).count() == 0
                job = dialog.locator('[data-tact="filter-expand"][data-tid="job"]')
                role = dialog.locator('[data-tact="filter-expand"][data-tid="role"]')
                job.click()
                role.click()
                assert job.get_attribute('aria-expanded') == 'true' and role.get_attribute('aria-expanded') == 'true'
                tester = dialog.locator('[data-tact="filter-value"][data-tid="job:Тестировщик"]')
                other = dialog.locator('[data-tact="filter-value"][data-tid^="job:"]').filter(has_not_text='Тестировщик').first
                clear_job = dialog.locator('[data-tact="filter-clear-group"][data-tid="job"]')
                clear_role = dialog.locator('[data-tact="filter-clear-group"][data-tid="role"]')
                tester.click()
                other.click()
                assert tester.get_attribute('aria-pressed') == 'true' and other.get_attribute('aria-pressed') == 'true'
                assert clear_job.is_visible() and not clear_role.is_visible()
                assert clear_job.inner_text() == 'Очистить'
                assert draft_reset.is_visible() and draft_reset.inner_text() == 'Очистить всё'
                assert draft_reset.evaluate("(e)=>getComputedStyle(e).backgroundColor") == 'rgba(0, 0, 0, 0)'
                assert draft_reset.locator('svg path').get_attribute('d') == clear_job.locator('svg path').get_attribute('d')
                assert clear_job.locator('svg').count() == 1
                assert clear_job.bounding_box()['x'] + clear_job.bounding_box()['width'] <= job.locator('svg').bounding_box()['x']
                assert tester.evaluate('(e) => getComputedStyle(e).borderRadius') == '999px'
                assert tester.evaluate('(e) => e.classList.contains("toggle-chip")')
                assert job.locator('.tm-filtergroupcount').inner_text() == '2'
                role_choice = dialog.locator('[data-tact="filter-value"][data-tid^="role:"]').first
                role_choice.click()
                assert clear_role.is_visible()
                job.click()
                assert not tester.is_visible() and clear_job.is_visible()
                clear_job.click()
                assert not clear_job.is_visible() and clear_role.is_visible()
                assert job.evaluate('(e) => e === document.activeElement')
                clear_role.click()
                job.click()
                tester.click()
                other.click()
                assert page.locator('[data-staff]').count() == 8
                dialog.locator('[data-tact="filter-apply"]').click()
                assert trigger.locator('.tm-count').inner_text() == '2'
                assert inline_reset.is_visible() and inline_reset.inner_text() == 'Очистить всё'
                assert inline_reset.evaluate("(e)=>getComputedStyle(e).backgroundColor") == 'rgba(0, 0, 0, 0)'
                assert inline_reset.bounding_box()['x'] >= trigger.bounding_box()['x'] + trigger.bounding_box()['width']
                assert inline_reset.locator('svg path').get_attribute('d') == clear_job.locator('svg path').get_attribute('d')
                assert page.locator('.tm-activefilters').count() == 0
                assert page.locator('[data-tact="filter-remove"]').count() == 0
                trigger.click()
                assert not tester.is_visible() and clear_job.is_visible()
                job.click()
                assert tester.get_attribute('aria-pressed') == 'true'
                other.click()
                assert job.locator('.tm-filtergroupcount').inner_text() == '1'
                dialog.locator('[data-tact="filter-apply"]').click()
                assert trigger.locator('.tm-count').inner_text() == '1'
                assert page.locator('[data-staff]').count() == 1
                trigger.click()
                clear_job.click()
                assert not clear_job.is_visible()
                page.keyboard.press('Escape')
                assert not dialog.is_visible()
                assert trigger.locator('.tm-count').inner_text() == '1'
                trigger.click()
                draft_reset.click()
                assert not draft_reset.is_visible()
                assert dialog.locator('.tm-filterclear:visible').count() == 0
                dialog.locator('[data-tact="filter-apply"]').click()
                assert trigger.locator('.tm-count').count() == 0
                assert not inline_reset.is_visible()
                assert page.locator('[data-staff]').count() == 8
                trigger.click()
                job.click()
                tester.click()
                dialog.locator('[data-tact="filter-apply"]').click()
                assert inline_reset.is_visible()
                inline_reset.click()
                assert not inline_reset.is_visible() and page.locator('[data-staff]').count() == 8
                trigger.click()
                page.mouse.click(2, 2)
                assert not dialog.is_visible()
                trigger.click()
                dialog.locator('.icon-close').click()
                assert not dialog.is_visible()
                page.locator('[data-tact="staff-view"][data-tid="s6"]').click()
                assert page.locator('dialog').is_visible()
                assert page.locator('#demo-modal-title').inner_text() == 'Елена Демо'
                assert not page.locator('#tm-staffbody .tm-role-detail').count()
                close = page.locator('dialog .icon-close')
                assert close.bounding_box()['width'] == 36 and close.locator('svg').bounding_box()['width'] == 20
                close.click()
                assert not page.locator('dialog').is_visible()
                page.locator('[data-staff="s6"] > span').first.click()
                assert page.locator('dialog').is_visible()
                page.keyboard.press('Escape')
                assert not page.locator('dialog').is_visible()
                page.locator('[data-tact="add"]').click()
                page.locator('[data-tfield="name"]').fill('Новый Демо')
                page.locator('[data-tfield="email"]').fill('new@example.invalid')
                page.locator('[data-tact="save"]').click()
                assert page.locator('dialog').get_by_text('new@example.invalid', exact=True).is_visible()
                assert page.locator('dialog #tm-link').input_value() == 'DEMO-INVITE-s10'
                # T-01.5: pencil size, leading position and shared typography.
                assert card.locator('[data-staff-role="r1"]').is_visible()
                pencil = card.locator('[data-tact="card-edit"][data-tid="s10:name"]')
                assert pencil.bounding_box()['width'] == 36
                assert pencil.locator('svg').bounding_box()['width'] == 16
                assert card.locator('.tm-cardtitle [data-tid="s10:name"]').is_visible()
                assert card.locator('.tm-cardjob').count() == 0
                assert card.locator('.tm-cardemailrow').evaluate("(e)=>e.previousElementSibling.classList.contains('tm-cardtitle')")
                assert card.locator('.tm-cardemailrow').evaluate("(e)=>e.nextElementSibling.classList.contains('tm-staffroles')")
                assert card.locator('.tm-cardtitle .status.warn').inner_text() == 'Нужно действие'
                assert pencil.evaluate("(e)=>e.previousElementSibling.tagName === 'H2'")
                assert card.locator('.tm-accessrow > span').evaluate("(e)=>[getComputedStyle(e).fontSize,getComputedStyle(e).lineHeight,getComputedStyle(e).fontWeight]") == ['16px','24px','400']
                # Card changes are staged until the single save action.
                save_card = card.locator('[data-tact="card-save-all"]')
                assert not save_card.is_visible()
                card.locator('[data-tact="card-edit"][data-tid="s10:name"]').click()
                assert card.locator('.tm-cardtitle > #tm-card-name').is_visible()
                assert card.locator('.tm-cardtitle h2.tm-card-heading-hidden').count() == 1
                card.locator('#tm-card-name').fill('')
                assert save_card.is_visible()
                save_card.click()
                assert card.locator('#tm-carderror').inner_text() == 'Укажите имя.'
                card.locator('#tm-card-name').wait_for(state='detached')
                card.locator('[data-tact="card-edit"][data-tid="s10:name"]').click()
                card.locator('#tm-card-name').fill('Обновлённый Демо')
                assert page.locator('[data-staff="s10"]').get_by_text('Новый Демо', exact=True).count() == 1
                save_card.click()
                assert card.locator('#demo-modal-title').inner_text() == 'Обновлённый Демо'
                assert not save_card.is_visible()
                card.locator('[data-tact="card-edit"][data-tid="s10:name"]').click()
                card.locator('#tm-card-name').fill('Не сохранять')
                card.locator('.icon-close').click()
                page.locator('[data-tact="staff-view"][data-tid="s10"]').click()
                assert card.locator('#demo-modal-title').inner_text() == 'Обновлённый Демо'
                assert not save_card.is_visible()
                # Assign a second role, validate effective permissions and employee history.
                card.locator('[data-tact="staff-role-picker"]').click()
                assert card.locator('.tm-rolepicker-block').is_visible()
                assert card.locator('#tm-rolepicker-title').inner_text() == 'Добавить роль'
                assert card.locator('.tm-rolepicker-block').evaluate("(e)=>e.nextElementSibling.classList.contains('tm-staff-summary')")
                assert card.locator('#demo-modal-title').inner_text() == 'Обновлённый Демо'
                assert card.locator('.tm-rolepicker-block label').count() == 0
                card.locator('[data-tact="staff-role-cancel"]').click()
                assert card.locator('.tm-rolepicker-block').count() == 0
                card.locator('[data-tact="staff-role-picker"]').click()
                assert card.locator('#tm-add-role option[value="owner"]').is_disabled()
                assert card.locator('#tm-add-role option[value="r1"]').count() == 0
                role_select = card.locator('[data-select-for="tm-add-role"]')
                role_select.click()
                menu = page.locator('.ui-select-panel:popover-open')
                assert menu.is_visible()
                assert menu.get_by_role('option', name='Владелец', exact=False).get_attribute('aria-disabled') == 'true'
                assert menu.get_by_role('option', name='Маркетолог', exact=False).locator('.ui-select-optiondesc').inner_text() == 'Воронка'
                menu.get_by_role('option', name='Маркетолог', exact=False).click()
                assert card.locator('#tm-add-role').input_value() == 'r2'
                assert role_select.get_attribute('aria-expanded') == 'false'
                card.locator('[data-tact="staff-role-add"]').click()
                assert card.locator('.tm-rolepicker-block').count() == 0
                assert card.locator('[data-staff-role]').count() == 2
                assert card.locator('.tm-accessrow').get_by_text('Воронка', exact=True).is_visible()
                assert page.locator('[data-staff="s10"] .tm-rowroles .tm-tag').count() == 1
                save_card.click()
                assert page.locator('[data-staff="s10"] .tm-rowroles .tm-tag').count() == 2
                assert card.locator('.tm-card-history').is_visible()
                assert card.locator('.tm-card-history table').count() == 0
                card.locator('[data-tact="staff-log-target"]').click()
                assert not card.is_visible()
                assert page.locator('[data-tact="tab"][data-tid="log"]').get_attribute('aria-pressed') == 'true'
                assert page.locator('#tm-loglist tbody tr').count() == 3
                assert page.locator('#tm-loglist tbody tr').first.get_by_text('Дизайнер, Маркетолог', exact=True).is_visible()
                page.locator('[data-tact="tab"][data-tid="staff"]').click()
                page.locator('[data-tact="filter-toggle"]').click()
                card.locator('[data-tact="filter-expand"][data-tid="role"]').click()
                card.locator('[data-tact="filter-value"][data-tid="role:r2"]').click()
                card.locator('[data-tact="filter-apply"]').click()
                assert page.locator('[data-staff="s10"]').is_visible()
                page.locator('[data-tact="filter-clear-all"]').click()
                page.locator('[data-tact="staff-view"][data-tid="s10"]').click()
                card.locator('[data-tact="staff-role-remove"][data-tid="s10:r2"]').click()
                assert card.locator('[data-staff-role]').count() == 1
                assert card.locator('[data-tact="staff-role-remove"]').count() == 0
                save_card.click()
                card.locator('[data-tact="staff-log-target"]').click()
                assert page.locator('#tm-loglist tbody tr').count() == 4
                assert page.locator('#tm-loglist tbody tr').first.get_by_text('Дизайнер', exact=True).is_visible()
                page.locator('[data-tact="tab"][data-tid="staff"]').click()
                page.locator('[data-tact="staff-view"][data-tid="s10"]').click()
                card.locator('[data-tact="disable"]').click()
                assert card.get_by_text('потеряет доступ', exact=False).is_visible()
                copy = card.locator('.tm-disable-copy')
                assert copy.evaluate("(e)=>{const s=document.createElement('span');s.style.color='var(--n500)';e.append(s);const c=getComputedStyle(s).color;s.remove();return getComputedStyle(e).color===c;}")
                assert copy.locator('b').evaluate("(e)=>{const s=document.createElement('span');s.style.color='var(--n900)';e.append(s);const c=getComputedStyle(s).color;s.remove();return getComputedStyle(e).color===c;}")
                assert copy.locator('b').evaluate("(e)=>getComputedStyle(e).fontWeight") == '600'
                assert card.locator('[data-act="save"]').inner_text() == 'Отключить'
                card.locator('[data-act="close"]').last.click()
                assert page.locator('[data-staff="s10"]').is_visible()
                page.locator('[data-tact="staff-view"][data-tid="s10"]').click()
                card.locator('[data-tact="disable"]').click()
                page.locator('[data-act="save"]').click()
                page.locator('[data-tact="staff-view"][data-tid="s10"]').click()
                assert page.locator('dialog [data-tact="restore"][data-tid="s10"]').is_visible()
                page.locator('[data-tact="restore"][data-tid="s10"]').click()
                page.locator('[data-act="save"]').click()
                page.locator('[data-tact="off"]').click()
                assert page.locator('[data-staff="s10"]').is_visible()
                page.locator('[data-tact="tab"][data-tid="roles"]').click()
                page.locator('[data-tact="new-role"]').click()
                assert card.locator('.tm-rolecard').is_visible()
                assert card.locator('#demo-modal-title').inner_text() == 'Новая роль'
                card.locator('#tm-new-role-name').fill('Новая тестовая роль')
                page.locator('[data-tp-id="summary"]').click()
                page.locator('[data-tact="save-role"]').click()
                page.locator('[data-tact="tp-confirm-save"]').click()
                assert not card.is_visible()
                assert page.get_by_text('Новая тестовая роль', exact=True).is_visible()
                page.locator('[data-tact="tab"][data-tid="log"]').click()
                assert page.locator('#main h1').inner_text() == 'Команда'
                assert page.locator('[data-tact="tab"][data-tid="log"] .tm-count').count() == 0
                assert page.locator('.tm-tabactions button').count() == 0
                page.locator('[data-tact="filter-clear-all"]').click()
                page.locator('#tm-logq').fill('new@example.invalid')
                assert page.locator('#tm-loglist tbody tr').count() == 6
                page.locator('[data-tact="clear-log-search"]').click()
                assert page.locator('#tm-loglist th').count() == 5
                assert page.locator('#tm-loglist th').last.get_attribute('aria-sort') == 'descending'
                page.locator('[data-tact="log-sort"][data-tid="time"]').click()
                assert page.locator('#tm-loglist th').last.get_attribute('aria-sort') == 'ascending'
                page.locator('[data-tact="filter-toggle"]').click()
                card.locator('[data-tact="filter-expand"][data-tid="employee"]').click()
                card.locator('#tm-logemployee-q').fill('Александр')
                card.locator('[data-tact="log-draft-add"][data-tid="s1"]').click()
                card.locator('[data-tact="log-scope"][data-tid="actor"]').click()
                card.locator('[data-tact="filter-expand"][data-tid="action"]').click()
                card.locator('[data-tact="filter-value"][data-tid="action:Создание роли"]').click()
                card.locator('[data-tact="filter-expand"][data-tid="section"]').click()
                card.locator('[data-tact="filter-value"][data-tid="section:Команда"]').click()
                card.locator('[data-tact="filter-expand"][data-tid="period"]').click()
                card.locator('[data-tact="filter-value"][data-tid="period:today"]').click()
                card.locator('[data-tact="filter-apply"]').click()
                assert page.locator('#tm-loglist tbody tr').count() == 1
                page.locator('[data-tact="filter-toggle"]').click()
                card.locator('[data-tact="filter-clear-draft"]').click()
                card.locator('[data-tact="filter-expand"][data-tid="employee"]').click()
                assert card.locator('[data-tact="log-scope"][data-tid="either"]').get_attribute('aria-checked') == 'true'
                page.keyboard.press('Escape')
                assert page.locator('#tm-loglist tbody tr').count() == 1
                page.locator('[data-tact="filter-clear-all"]').click()
                page.locator('[data-tact="filter-toggle"]').click()
                assert card.locator('.tm-filtergroup').count() == 5
                card.locator('[data-tact="filter-expand"][data-tid="client"]').click()
                card.locator('[data-tact="filter-value"][data-tid="client:DEMO-C001"]').click()
                card.locator('[data-tact="filter-apply"]').click()
                assert page.locator('#tm-loglist tbody tr').count() == 1
                page.locator('[data-tact="log-rights"]').click()
                assert page.locator('#tm-loglist tbody tr').count() == 0
                assert page.get_by_text('Нет событий по заданным условиям', exact=True).is_visible()
                page.locator('[data-tact="reset-log"]').click()
                page.locator('[data-tact="tab"][data-tid="staff"]').click()
                page.locator('[data-tact="staff-view"][data-tid="s4"]').click()
                card.locator('[data-tact="staff-log-actor"]').click()
                assert page.locator('#tm-loglist tbody tr').count() == 1
                assert page.locator('.tm-journal-context').get_by_text('Что он менял', exact=False).is_visible()
                page.locator('[data-tact="tab"][data-tid="staff"]').click()
                page.locator('[data-tact="staff-view"][data-tid="s5"]').click()
                assert card.locator('#tm-card-telegram').get_attribute('placeholder') == '@username'
                assert card.locator('#tm-card-telegramId').get_attribute('placeholder') == 'Не задан'
                assert not save_card.is_visible()
                card.locator('#tm-card-telegram').fill('demo_support')
                card.locator('#tm-card-telegramId').fill('bad')
                save_card.click()
                assert card.locator('#tm-carderror').is_visible()
                card.locator('#tm-card-telegramId').fill('10000001')
                assert not card.locator('#tm-card-restrict').is_checked()
                assert not card.locator('#tm-card-ips').is_visible()
                card.locator('#tm-card-restrict').check()
                save_card.click()
                assert card.locator('#tm-carderror').is_visible()
                card.locator('#tm-card-ips').fill('192.0.2.10')
                card.locator('[data-tact="card-edit"][data-tid="s5:email"]').click()
                assert card.locator('.tm-cardemailrow > #tm-card-email').is_visible()
                assert card.locator('.tm-cardemailrow .tm-cardemail').count() == 0
                card.locator('#tm-card-email').fill('support2@example.invalid')
                save_card.click()
                assert card.locator('#tm-card-telegram').input_value() == '@demo_support'
                assert card.locator('#tm-card-telegramId').input_value() == '10000001'
                assert card.locator('#tm-card-ips').input_value() == '192.0.2.10'
                assert card.locator('.tm-cardemail').inner_text() == 'support2@example.invalid'
                assert card.locator('.tm-loginrow .ui-compact-radio').get_by_role('radio', name='Почта', exact=True).get_attribute('aria-checked') == 'true'
                assert card.get_by_role('button', name='Письмо ещё раз').is_visible()
                assert not save_card.is_visible()
                card.locator('#tm-card-restrict').uncheck()
                save_card.click()
                assert card.locator('#tm-address-label').inner_text() == 'С любого адреса'
                card.locator('.icon-close').click()
                # Support-specific role and login controls: draft, commit, restore.
                page.locator('[data-tact="staff-view"][data-tid="s4"]').click()
                def select_support_role(role):
                    card.locator('[data-tact="staff-role-picker"]').click()
                    assert card.locator('.tm-rolepicker-block').is_visible()
                    assert card.locator('.tm-rolepicker-block #tm-add-role option').count() == 3
                    card.locator('[data-select-for="tm-add-role"]').click()
                    page.locator('.ui-select-panel:popover-open').get_by_role('option', name=role, exact=False).click()
                    card.locator('[data-tact="staff-role-add"]').click()
                    assert card.locator('.tm-rolepicker-block').count() == 0
                assert card.locator('[data-staff-role="lead"]').is_visible()
                assert card.locator('.tm-supportrole').count() == 0
                assert card.locator('#tm-card-telegramId').input_value() == '10000004'
                assert card.locator('.tm-loginkeys .toggle-chip').count() == 1
                login = card.locator('.tm-loginrow .ui-compact-radio')
                assert login.get_by_role('radio', name='Ключ', exact=True).get_attribute('aria-checked') == 'true'
                assert login.get_by_role('radio', name='Почта', exact=True).is_enabled()
                select_support_role('Владелец')
                assert card.locator('.tm-loginrow .ui-compact-radio').get_by_role('radio', name='Почта').is_disabled()
                assert page.locator('[data-staff="s4"] .tm-rowroles').inner_text() == 'Саппорт'
                card.locator('[data-tact="card-save-all"]').click()
                assert page.locator('[data-staff="s4"] .tm-rowroles').inner_text() == 'Владелец'
                assert card.locator('[data-staff-role="owner"]').is_visible()
                select_support_role('Саппорт')
                card.locator('[data-tact="card-save-all"]').click()
                card.locator('.icon-close').click()
                page.locator('[data-tact="staff-view"][data-tid="s5"]').click()
                assert card.locator('[data-staff-role="support"]').is_visible()
                card.locator('[data-tact="staff-role-picker"]').click()
                assert card.locator('#tm-add-role option[value="owner"]').is_disabled()
                card.locator('[data-tact="staff-role-cancel"]').click()
                select_support_role('Саппорт')
                card.locator('.tm-loginrow .ui-compact-radio').get_by_role('radio', name='Ключ').click()
                card.locator('[data-tact="card-save-all"]').click()
                assert page.locator('[data-staff="s5"] .tm-rowroles').inner_text() == 'Саппорт'
                assert card.get_by_role('button', name='Ссылка на ключ').is_visible()
                select_support_role('Сотрудник службы поддержки')
                card.locator('.tm-loginrow .ui-compact-radio').get_by_role('radio', name='Почта').click()
                card.locator('[data-tact="card-save-all"]').click()
                assert card.get_by_role('button', name='Письмо ещё раз').is_visible()
                card.locator('.icon-close').click()
                page.locator('[data-view="team"]').click()
                page.locator('[data-tact="staff-view"][data-tid="s2"]').click()
                login = card.locator('.tm-loginrow .ui-compact-radio')
                assert login.get_by_role('radio', name='Ключ', exact=True).get_attribute('aria-checked') == 'true'
                assert login.get_by_role('radio', name='Почта', exact=True).is_disabled()
                card.locator('.tm-loginkeys').get_by_role('button', name='Ключ', exact=True).click()
                assert card.get_by_text('Windows · Chrome', exact=True).is_visible()
                assert card.get_by_text('Привязан:', exact=False).is_visible()
                more_key = card.get_by_role('button', name='Ещё ключ')
                revoke_key = card.get_by_role('button', name='Отозвать', exact=True)
                back_key = card.get_by_role('button', name='К сотруднику')
                assert card.locator('.modal-actions [data-act="close"]').count() == 0
                assert card.locator('.modal-head .icon-close').count() == 1
                assert more_key.evaluate("(e)=>e.classList.contains('action')")
                assert revoke_key.evaluate("(e)=>e.matches('.btn.quiet.negative.ico')")
                assert revoke_key.locator('svg').count() == 1
                assert revoke_key.evaluate("(e)=>e.parentElement.classList.contains('tm-keyrow')")
                assert back_key.locator('svg').count() == 1
                assert back_key.bounding_box()['x'] < more_key.bounding_box()['x']
                assert revoke_key.bounding_box()['x'] > card.locator('.tm-keyinfo').bounding_box()['x']
                assert card.locator('.tm-keynotes p').count() == 2
                assert card.locator('.tm-keynotes').bounding_box()['y'] >= card.locator('.tm-cardkeys').bounding_box()['y'] + card.locator('.tm-cardkeys').bounding_box()['height'] - 1
                assert card.locator('.tm-keynotes').get_by_text('Потерян телефон', exact=False).is_visible()
                assert card.locator('.tm-keynotes').get_by_text('Ключ из Связки iCloud', exact=False).is_visible()
                revoke_key.click()
                assert card.locator('#demo-modal-title').inner_text() == 'Отозвать ключ'
                card.locator('[data-tact="key-revoke"]').click()
                assert card.get_by_text('Нет привязанных ключей', exact=True).is_visible()
                assert card.get_by_role('button', name='Ссылка на ключ').is_visible()
                card.get_by_role('button', name='Ссылка на ключ').click()
                assert card.locator('#tm-link').input_value().startswith('DEMO-INVITE-')
                card.locator('.icon-close').click()
                page.locator('[data-view="clients"]').click()
                page.locator('#search').fill('DEMO-C001')
                assert page.locator('[data-detail^="client:"]').count() == 1
                page.locator('h1').click()
                assert page.locator('#search-clear').is_visible()
                page.locator('#search-clear').click()
                assert page.locator('#search').input_value() == ''
                page.locator('#search').fill('DEMO-C001')
                page.locator('[data-detail="client:DEMO-C001"]').click()
                assert 'Алексей' in page.locator('h1').inner_text()
                page.locator('[data-act="edit-client"]').click()
                page.locator('#f-name').fill('Тестовый клиент')
                page.locator('[data-act="save"]').click()
                assert 'Тестовый клиент' in page.locator('h1').inner_text()
                page.locator('[data-view="atx"]').click()
                page.locator('[data-detail^="tx:"]').first.click()
                assert page.locator('dialog').is_visible()
                page.keyboard.press('Escape')
                assert not page.locator('dialog').is_visible()
                page.goto(origin + '/index.html?view=ds#design-system', wait_until='networkidle')
                page.locator('#theme').click()
                assert page.locator('html').get_attribute('data-theme') != theme
                page.locator('[data-ds-tab="components"]').click()
                page.locator('[data-ds-category="chips"]').click()
                chips = page.locator('#ds-chips .toggle-chip')
                assert page.locator('#ds-navigation .toggle-chip').count() == 0
                assert page.locator('#ds-switches .toggle-chip').count() == 0
                assert chips.count() == 3
                assert chips.nth(0).get_attribute('aria-pressed') == 'false'
                assert chips.nth(1).get_attribute('aria-pressed') == 'true'
                assert chips.nth(0).evaluate('(e) => getComputedStyle(e).borderRadius') == '999px'
                chips.nth(0).click()
                assert chips.nth(0).get_attribute('aria-pressed') == 'true'
                assert chips.nth(1).get_attribute('aria-pressed') == 'true'
                chips.nth(1).click()
                assert chips.nth(1).get_attribute('aria-pressed') == 'false'

                # Shared hover: stable geometry, uniform fade, no disabled/nested fade.
                def assert_hover(el):
                    page.mouse.move(0, 0)
                    page.wait_for_function("(e) => getComputedStyle(e).filter === 'none'", arg=el.element_handle())
                    before = el.evaluate("(e) => {const s=getComputedStyle(e);const r=e.getBoundingClientRect();return [s.backgroundColor,s.borderColor,s.color,s.boxShadow,r.width,r.height]}")
                    el.hover()
                    page.wait_for_function("(e) => getComputedStyle(e).filter === 'opacity(0.82)'", arg=el.element_handle())
                    assert el.evaluate("(e) => getComputedStyle(e).transitionDuration") == '0.15s'
                    assert el.evaluate("(e) => {const s=getComputedStyle(e);const r=e.getBoundingClientRect();return [s.backgroundColor,s.borderColor,s.color,s.boxShadow,r.width,r.height]}") == before
                    page.mouse.move(0, 0)
                    page.wait_for_function("(e) => getComputedStyle(e).filter === 'none'", arg=el.element_handle())

                # Access-level component catalog uses the same renderer as role editing.
                page.locator('[data-ds-category="switches"]').click()
                levels = page.locator('#ds-switches .tm-level')
                assert levels.count() == 6
                assert page.locator('#ds-switches .tm-level [role="radio"][aria-checked="true"]').count() == 6
                client = levels.nth(1)
                extras = page.locator('#ds-switches .tm-extra')
                assert extras.is_visible()
                assert extras.locator('input').first.is_checked()
                assert_hover(client.get_by_role('radio', name='Просмотр', exact=True))
                client.get_by_role('radio', name='Просмотр', exact=True).click()
                assert not extras.is_visible()
                assert client.get_by_role('radio', name='Просмотр', exact=True).get_attribute('aria-checked') == 'true'
                client.get_by_role('radio', name='Просмотр', exact=True).press('ArrowRight')
                assert client.get_by_role('radio', name='Правка', exact=True).get_attribute('aria-checked') == 'true'
                assert extras.is_visible()
                assert levels.first.get_by_role('radio', name='Правка', exact=True).count() == 0
                client.get_by_role('radio', name='Правка', exact=True).click()
                assert extras.is_visible()
                assert not extras.locator('input').first.is_checked()
                extras.locator('input').first.check()
                assert extras.locator('input').first.is_checked()
                assert page.locator('#ds-switches .tm-level [role="radio"][aria-checked="true"]').count() == 6
                page.locator('#ds-switches .ds-section-spec > summary').click()
                assert page.locator('#ds-switches .ds-section-spec').get_attribute('open') is not None
                page.locator('[data-ds-category="chips"]').click()
                assert chips.nth(0).get_attribute('aria-pressed') == 'true'
                assert_hover(chips.nth(0))
                page.locator('#ds-chips .ds-section-spec > summary').click()
                assert page.locator('#ds-chips .ds-section-spec').get_attribute('open') is not None
                assert_hover(page.locator('[data-ds-tab="components"]'))
                assert_hover(page.locator('#theme'))
                page.locator('[data-ds-category="buttons"]').click()
                assert_hover(page.locator('#ds-buttons .action').first)
                assert_hover(page.locator('#ds-buttons .secondary').first)
                green_text = page.locator('#ds-buttons .btn.quiet.positive')
                assert green_text.is_visible()
                assert green_text.evaluate("(e)=>getComputedStyle(e).backgroundColor") == 'rgba(0, 0, 0, 0)'
                assert_hover(green_text)
                assert page.locator('#ds-buttons .btn.quiet.negative svg').count() == 1
                disabled = page.locator('#ds-buttons button:disabled').first
                disabled.hover(force=True)
                assert disabled.evaluate("(e) => getComputedStyle(e).filter") == 'none'
                page.locator('[data-ds-category="forms"]').click()
                assert_hover(page.locator('#ds-name'))
                normal = page.locator('#ds-telegram')
                search = page.locator('#ds-input-search').locator('..')
                for prop in ('borderTopColor', 'borderTopWidth', 'borderRadius', 'backgroundColor', 'minHeight'):
                    assert normal.evaluate("(e,p)=>getComputedStyle(e)[p]", prop) == search.evaluate("(e,p)=>getComputedStyle(e)[p]", prop)
                assert search.get_by_role('button', name='Очистить поиск').is_visible()
                search.get_by_role('button', name='Очистить поиск').click()
                assert page.locator('#ds-input-search').input_value() == ''
                page.locator('#ds-input-search').fill('Демо')
                assert search.get_by_role('button', name='Очистить поиск').is_visible()
                select_control = page.locator('[data-select-for="ds-select"]')
                assert_hover(select_control)
                select_control.click()
                menu = page.locator('.ui-select-panel:popover-open')
                assert menu.get_by_role('option', name='Все').get_attribute('aria-selected') == 'true'
                assert menu.locator('.ui-select-check').count() == 1
                page.keyboard.press('ArrowDown')
                page.keyboard.press('Enter')
                assert page.locator('#ds-select').input_value() == 'Активен'
                assert not menu.is_visible()
                rich_select = page.locator('[data-select-for="ds-role-select"]')
                rich_select.click()
                assert menu.get_by_role('option', name='Дизайнер', exact=False).locator('.ui-select-optiondesc').is_visible()
                assert menu.get_by_role('option', name='Владелец', exact=False).get_attribute('aria-disabled') == 'true'
                page.keyboard.press('Escape')
                assert rich_select.get_attribute('aria-expanded') == 'false'
                assert page.locator('[data-select-for="ds-disabled-select"]').is_disabled()
                page.locator('[data-ds-category="tables"]').click()
                assert_hover(page.locator('#ds-search'))
                page.locator('[data-ds-tab="tokens"]').click()
                page.locator('[data-ds-category="type"]').click()
                assert_hover(page.locator('#ds-type summary').first)
                page.goto(origin + '/index.html', wait_until='networkidle')
                page.locator('[data-view="clients"]').click()
                row = page.locator('[data-detail^="client:"]').first
                row.locator('td').first.hover()
                page.wait_for_function("(e) => getComputedStyle(e).filter === 'opacity(0.82)'", arg=row.element_handle())
                page.locator('[data-view="team"]').click()
                staff = page.locator('[data-staff]').first
                def assert_team_hover(row, target):
                    page.mouse.move(1, 1)
                    before = row.evaluate("(e)=>getComputedStyle(e).backgroundColor")
                    target.hover()
                    page.wait_for_function("(e)=>getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)'", arg=row.element_handle())
                    page.wait_for_function("(e)=>getComputedStyle(e).backgroundColor === getComputedStyle(document.body).backgroundColor", arg=row.element_handle())
                    assert row.evaluate("(e)=>getComputedStyle(e).backgroundColor") != before
                    assert row.evaluate("(e)=>getComputedStyle(e).filter") == 'none'
                    assert target.evaluate("(e)=>getComputedStyle(e).filter") == 'none'
                assert_team_hover(staff, staff.locator('button.tm-person'))
                page.locator('[data-tact="tab"][data-tid="roles"]').click()
                role_row = page.locator('[data-trole]').first
                assert role_row.locator('[aria-label="Открыть роль"]').count() == 0
                assert_team_hover(role_row, role_row.locator('.tm-role-name'))
                role_row.locator('td').last.click()
                assert page.locator('.tm-rolecard').is_visible()
                page.locator('#modal [data-act="close"]').click()
                role_row.locator('button.tm-role-permission-link').last.click()
                permission_card = page.locator('.tm-rolecard')
                assert permission_card.locator('[data-tp-expand="journal"]').get_attribute('aria-expanded') == 'true'
                assert permission_card.locator('[data-tp-section="journal"] .tp-actions').is_visible()
                assert not page.evaluate("()=>tRoleDirty()")
                page.locator('#modal [data-act="close"]').click()
                assert page.locator('.tm-roles .tm-foot').count() == 0
                assert page.locator('.tm-rolelist tbody tr').last.locator('td').last.evaluate("(e)=>getComputedStyle(e).borderBottomWidth") == '0px'
                for cell in (page.locator('.tm-rolelist th').last, page.locator('.tm-rolelist tbody tr').first.locator('td').last):
                    assert cell.evaluate("(e)=>getComputedStyle(e).textAlign") == 'right'
                    assert cell.evaluate("(e)=>getComputedStyle(e).paddingRight") == '24px'
                page.locator('[data-tact="role-view"][data-tid="tester"]').click()
                role_card = page.locator('.tm-rolecard')
                assert role_card.is_visible()
                tag = page.locator('.tm-role-system-tag')
                assert tag.get_by_text('Встроенная', exact=True).is_visible()
                help_button = tag.get_by_role('button', name='Подсказка: Встроенная роль', exact=True)
                help_button.hover()
                assert tag.get_by_role('tooltip').is_visible()
                assert tag.get_by_role('tooltip').inner_text() == 'Изменить роль нельзя.'
                help_button.click()
                assert tag.get_by_role('tooltip').is_visible()
                for last in role_card.locator('[role="table"] > .tm-cardfield:last-child').all():
                    assert last.evaluate("(e)=>getComputedStyle(e).borderBottomWidth") == '0px'
                employee = role_card.locator('[data-tact="role-staff-view"]').first
                employee_name = employee.inner_text()
                employee.click()
                assert page.locator('.tm-staffcard:not(.tm-rolecard)').is_visible()
                assert page.locator('#demo-modal-title').inner_text() == employee_name
                page.locator('#modal [data-act="close"]').click()
                page.locator('[data-tact="tab"][data-tid="log"]').click()
                for cell in (page.locator('.tm-journal-table th').last, page.locator('.tm-journal-table tbody tr').first.locator('td').last):
                    assert cell.evaluate("(e)=>getComputedStyle(e).textAlign") == 'right'
                    assert cell.evaluate("(e)=>getComputedStyle(e).paddingRight") == '24px'
                page.goto(origin + '/index.html?view=ds#design-system', wait_until='networkidle')
                page.emulate_media(reduced_motion='reduce')
                assert page.locator('#theme').evaluate("(e) => getComputedStyle(e).transitionDuration") == '0s'
                errors.extend(page.evaluate('window.__cspViolations'))
                assert not errors, errors
                print(f'PASS: {width}px / {theme}')
                context.close()
        browser.close()
finally:
    server.shutdown()
    server.server_close()
