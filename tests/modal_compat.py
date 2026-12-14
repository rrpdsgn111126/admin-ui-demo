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
                page.locator('[data-tact="staff-view"][data-tid="s7"]').click()
                assert_neutral_focus()
                dialog.locator('[data-tact="staff-role-picker"]').click()
                assert dialog.locator('#tm-add-role').count() == 1
                dialog.locator('[data-select-for="tm-add-role"]').click()
                menu = page.locator('.ui-select-panel:popover-open')
                menu.get_by_role('option', name='Аккаунт-менеджер', exact=False).click()
                dialog.locator('[data-tact="staff-role-add"]').click()
                assert_neutral_focus()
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
                errors.extend(page.evaluate("window.__cspViolations"))
                assert not errors, errors
                print(f'PASS modal compatibility: {engine} / {width}px / {theme}', flush=True)
                ctx.close()
        browser.close()
finally:
    server.shutdown()
    server.server_close()
