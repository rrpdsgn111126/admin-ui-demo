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
                assert response and response.ok, 'Entry point failed'
                csp = page.locator('meta[http-equiv="Content-Security-Policy"]').get_attribute('content') or ''
                directives = {part.strip().split()[0]: part.strip().split()[1:] for part in csp.split(';') if part.strip()}
                for key in ('connect-src', 'object-src', 'base-uri', 'form-action'):
                    assert directives.get(key) == ["'none'"], 'Missing restrictive CSP: ' + key
                assert page.locator('body').is_visible(), 'Page body not visible'
                errors.extend(page.evaluate('window.__cspViolations'))
                assert not errors, errors
                print(f'PASS: {width}px / {theme}')
                context.close()
        browser.close()
finally:
    server.shutdown()
    server.server_close()
