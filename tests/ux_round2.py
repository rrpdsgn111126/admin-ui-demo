"""Regression tests for the second UX audit; serve checkout assets through offline routing."""
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
import mimetypes, os, shutil, re, sys

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://demo.invalid'
INJECT = '--inject' in sys.argv
HTML = (ROOT/'index.html').read_text()
STYLES = re.findall(r'<link rel="stylesheet" href="\./([^"]+)"[^>]*>',HTML)
SCRIPTS = re.findall(r'<script src="\./([^"]+)"[^>]*></script>',HTML)
MARKUP = re.sub(r'<link rel="stylesheet" href="\./[^" ]+"[^>]*>','',HTML)
MARKUP = re.sub(r'<script src="\./[^" ]+"[^>]*></script>','',MARKUP)
def load(page):
    if not INJECT:
        page.goto(ORIGIN+'/index.html'); return
    page.set_content(MARKUP)
    for f in STYLES: page.add_style_tag(content=(ROOT/f).read_text())
    for f in SCRIPTS: page.add_script_tag(content=(ROOT/f).read_text())

def test(page, case, dialogs, accept):
    l = page.locator
    def a(act, tid=None):
        return l('[data-tact="'+act+'"]'+('' if tid is None else '[data-tid="'+tid+'"]'))
    def close():
        l('#modal .modal-head [data-act="close"]').click()
    def roles():
        a('tab','roles').click()
    def choose(which, name):
        l('[data-select-for="tm-compare-'+which+'"]').click()
        page.get_by_role('option').filter(has=page.get_by_text(name, exact=True)).click()
    if case == 'creation-guard':
        a('add').click(); l('[data-tfield="name"]').fill('UX тест'); l('[data-tfield="email"]').fill('ux@example.invalid')
        l('[data-view="clients"]').click(); assert dialogs and 'без сохранения' in dialogs[-1]
        assert l('[data-tfield="email"]').input_value() == 'ux@example.invalid'
        accept[0] = True; l('[data-view="clients"]').click(); l('[data-view="team"]').click()
        assert not l('[data-tfield="name"]').count()
    elif case == 'role-login-impact':
        roles(); a('role-view','r1').click(); a('tp-members-toggle').click(); l('#tm-roleemployee-q').fill('Павел'); a('role-draft-add','s5').click(); a('save-role').click()
        t=l('#modal').inner_text(); assert 'Почта → Ключ' in t and 'Нет привязанных ключей' in t and 'Павел' in t
        a('tp-confirm-back').click(); assert page.evaluate("()=>tPerson('s5').way")=='Почта'
        a('save-role').click(); a('tp-confirm-save').click(); assert page.evaluate("()=>tPerson('s5').way")=='Ключ'
    elif case == 'staff-login-impact':
        a('staff-view','s5').click()
        # Support-family roles use a replacement picker, not additive assignment.
        # Verify the direct card path using a synthetic employee with two email-compatible roles.
        close(); page.evaluate("()=>{const s=tPerson('s5');s.roles=['support','lead'];s.role='support';tRefresh()}")
        a('staff-view','s5').click(); a('staff-role-picker','s5').click(); l('#tm-add-role').select_option('r1',force=True); a('staff-role-add','s5').click(); a('card-save-all','s5').click()
        assert dialogs and 'Почта → Ключ' in dialogs[-1]; assert page.evaluate("()=>tPerson('s5').way")=='Почта'
        accept[0]=True; a('card-save-all','s5').click(); assert page.evaluate("()=>tPerson('s5').way")=='Ключ'
    elif case == 'rename-log':
        roles(); a('role-view','r1').click(); a('role-name-edit','r1').click(); l('#tm-role-name').fill('Дизайнер UX Тест'); a('save-role').click()
        t=l('#modal').inner_text(); assert 'Дизайнер → Дизайнер UX Тест' in t and 'Нет изменений' not in t
        a('tp-confirm-save').click(); close(); a('tab','log').click(); u=l('#tm-loglist tbody tr').first.inner_text()
        assert 'Название' in u and 'Дизайнер UX Тест' in u; assert page.evaluate("()=>TLOG[0].field")=='Название'; assert not page.evaluate("()=>tLogRights(TLOG[0])")
    elif case == 'description-log':
        roles(); a('role-view','r1').click(); a('tp-description-edit').click(); l('#tp-role-description').fill('Тестовое описание'); a('save-role').click()
        assert 'Тестовое описание' in l('#modal').inner_text() and 'Нет изменений' not in l('#modal').inner_text(); a('tp-confirm-save').click()
        assert page.evaluate("()=>TLOG[0].field")=='Описание'; assert not page.evaluate("()=>tLogRights(TLOG[0])")
    elif case == 'compare-distinct':
        roles(); a('compare').click(); assert l('#tm-compare-b option[value="owner"]').count()==0
        l('#tp-differences').check(); choose('b','Дизайнер'); assert l('#tp-differences').is_checked()
        assert l('#tm-compare-a option[value="r1"]').count()==0 and l('#tm-compare-b option[value="owner"]').count()==0
        choose('a','Маркетолог'); assert l('#tp-differences').is_checked() and l('#tm-compare-b option[value="r2"]').count()==0
        assert l('[data-tp-same="true"]:visible').count()==0
    elif case == 'compare-equal':
        # Independent roles with identical sets: synthetic fixture limited to this context.
        page.evaluate("()=>TROLES.push({id:'ux-equal',name:'UX копия дизайнера',permissions:tpIds(tRole('r1')),legacy:tpLegacy(tRole('r1'))})")
        roles(); a('compare').click(); choose('a','Дизайнер'); choose('b','UX копия дизайнера'); l('#tp-differences').check()
        assert l('#tp-compare-empty').is_visible() and 'Различий нет' in l('#tp-compare-empty').inner_text(); assert not l('#tp-compare-table').is_visible()
        l('#tp-differences').uncheck(); assert l('#tp-compare-table').is_visible() and not l('#tp-compare-empty').is_visible()
        l('#tp-differences').check(); choose('b','Маркетолог'); assert l('#tp-differences').is_checked() and not l('#tp-compare-empty').is_visible()
    elif case == 'filtered-create':
        l('#tm-staffq').fill('Мария'); a('add').click(); l('[data-tfield="name"]').fill('UX тест'); l('[data-tfield="email"]').fill('ux@example.invalid'); a('save').click()
        assert 'скрыт текущим поиском или фильтрами' in l('#toast').inner_text(); close(); assert l('[data-staff="s10"]').count()==0
        a('clear-staff-search').click(); assert l('[data-staff="s10"]').count()==1
    elif case == 'journal-filter':
        a('tab','log').click(); assert 'Изменения доступа' in a('log-rights').inner_text(); a('log-rights').click()
        assert a('log-rights').get_attribute('aria-pressed')=='true'

CASES=['creation-guard','role-login-impact','staff-login-impact','rename-log','description-log','compare-distinct','compare-equal','filtered-create','journal-filter']
with sync_playwright() as p:
    executable=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium')
    browser=p.chromium.launch(headless=True, **({'executable_path':executable} if executable else {}))
    failures=[]
    for width in (1440,1024):
        for theme in ('light','dark'):
            for case in CASES:
                errors=[]; dialogs=[]; accept=[False]; ctx=browser.new_context(viewport={'width':width,'height':900},color_scheme=theme,service_workers='block',bypass_csp=INJECT)
                def route(r):
                    url=urlsplit(r.request.url); path=(ROOT/url.path.lstrip('/')).resolve()
                    if url.scheme+'://'+url.netloc!=ORIGIN or not path.is_relative_to(ROOT) or not path.is_file() or r.request.method!='GET' or r.request.resource_type not in ('document','stylesheet','script','image','font'):
                        errors.append('Unexpected request: '+r.request.url); r.abort(); return
                    r.fulfill(path=str(path),content_type=mimetypes.guess_type(path)[0] or 'application/octet-stream')
                ctx.route('**/*',route); page=ctx.new_page(); page.set_default_timeout(3000)
                page.on('pageerror',lambda e:errors.append(str(e))); page.on('dialog',lambda d:(dialogs.append(d.message),d.accept() if accept[0] else d.dismiss()))
                page.add_init_script("window.__csp=[];document.addEventListener('securitypolicyviolation',e=>window.__csp.push(e.violatedDirective));")
                try:
                    load(page); page.locator('[data-view="team"]').click(); test(page,case,dialogs,accept)
                    assert not errors,errors; assert INJECT or not page.evaluate('()=>window.__csp'),page.evaluate('()=>window.__csp')
                    print('PASS',width,theme,case,flush=True)
                except Exception as e:
                    failures.append((width,theme,case,str(e))); print('FAIL',width,theme,case,repr(e),flush=True)
                finally: ctx.close()
    browser.close()
    assert not failures,failures
