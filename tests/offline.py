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
                for tab in ('clients','atx','fun','wlpart','wlset','team','sup','dash'):
                    page.locator('[data-view="'+tab+'"]').click()
                    assert page.locator('#main h1').is_visible()
                page.locator('[data-view="team"]').click()
                assert page.locator('[data-staff]').count() == 8
                page.locator('[data-tact="add"]').click()
                page.locator('[data-tfield="name"]').fill('Новый Демо')
                page.locator('[data-tfield="email"]').fill('new@example.invalid')
                page.locator('[data-tact="save"]').click()
                assert page.get_by_text('new@example.invalid', exact=True).is_visible()
                page.locator('[data-tact="edit"][data-tid="s10"]').click()
                page.locator('[data-tfield="name"]').fill('Обновлённый Демо')
                page.locator('[data-tact="save"]').click()
                assert page.get_by_text('Обновлённый Демо', exact=True).is_visible()
                page.locator('[data-tact="edit"][data-tid="s10"]').click()
                page.locator('[data-tact="disable"]').click()
                page.locator('[data-act="save"]').click()
                assert page.locator('[data-tact="restore"][data-tid="s10"]').is_visible()
                page.locator('[data-tact="restore"][data-tid="s10"]').click()
                page.locator('[data-act="save"]').click()
                assert page.locator('[data-tact="edit"][data-tid="s10"]').is_visible()
                page.locator('[data-tact="new-role"]').click()
                page.locator('[data-tfield="rname"]').fill('Новая тестовая роль')
                page.locator('[data-tact="level"][data-tid="0:1"]').click()
                page.locator('[data-tact="save-role"]').click()
                assert page.get_by_text('Новая тестовая роль', exact=True).is_visible()
                page.locator('[data-tact="log"]').click()
                page.locator('#tm-logq').fill('new@example.invalid')
                assert page.locator('#tm-loglist tbody tr').count() == 4
                page.locator('[data-view="clients"]').click()
                page.locator('#search').fill('DEMO-C001')
                assert page.locator('[data-detail^="client:"]').count() == 1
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
                page.locator('#theme').click()
                assert page.locator('html').get_attribute('data-theme') != theme
                errors.extend(page.evaluate('window.__cspViolations'))
                assert not errors, errors
                print(f'PASS: {width}px / {theme}')
                context.close()
        browser.close()
finally:
    server.shutdown()
    server.server_close()
