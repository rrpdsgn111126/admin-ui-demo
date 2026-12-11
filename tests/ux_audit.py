"""Offline UX/QA runner for the synthetic admin demo. No LLM or paid service."""
import argparse
import hashlib
import html
import json
import mimetypes
import os
import re
import shutil
import sys
import time
from collections import deque
from datetime import datetime
from pathlib import Path
from urllib.parse import urlsplit, unquote

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
APP_ROOT = None
SOURCE_META = None
URL = "http://admin-demo.test/index.html"
ORIGIN = "http://admin-demo.test"
TEAM = '[data-view="team"]'
ROWS = '#tm-staffbody [data-staff]'
MODAL = '#modal'
ALLOWED = {"index.html", "css", "js", "mocks", "assets", "fonts", "images", "icons"}
TESTS = []

def case(name, level="P2"):
    def decorate(fn):
        TESTS.append((name, level, fn))
        return fn
    return decorate

def check(condition, message):
    if not condition:
        raise AssertionError(message)

def button(p, action, value=None, scope=None):
    selector = '[data-tact="' + action + '"]'
    if value is not None:
        selector += '[data-tid="' + value + '"]'
    return (scope or p).locator(selector)

def click(p, action, value=None, scope=None):
    button(p, action, value, scope).click()

def staff(p, sid):
    click(p, "staff-view", sid)
    expect(p.locator(MODAL)).to_be_visible()

def tab(p, value):
    click(p, "tab", value)
    expect(button(p, "tab", value)).to_have_attribute("aria-pressed", "true")

def close(p):
    p.locator('#modal [data-act="close"]').first.click()
    expect(p.locator(MODAL)).not_to_be_visible()

def choose(p, selector, value):
    native = p.locator(selector)
    index = native.locator("option").evaluate_all(
        "(opts, v) => opts.findIndex(o => o.value === v && !o.disabled)", value)
    check(index >= 0, "Unavailable option: " + value)
    if native.is_visible():
        native.select_option(value)
    else:
        native.locator("xpath=following-sibling::button[1]").click()
        p.locator('.ui-select-panel:popover-open [data-option-index="%s"]' % index).click()
    expect(native).to_have_value(value)

def fresh(browser, width, theme, video_dir=None, source_root=None, start_team=True):
    app_root = Path(source_root or APP_ROOT).resolve() if (source_root or APP_ROOT) else None
    if app_root is None:
        raise RuntimeError('No pinned prototype snapshot; run via main or pass source_root')
    video_options = {"record_video_dir": str(video_dir),
                     "record_video_size": {"width": width, "height": 900}} if video_dir is not None else {}
    ctx = browser.new_context(viewport={"width": width, "height": 900},
                              color_scheme=theme, locale="ru-RU",
                              service_workers="block", accept_downloads=False, **video_options)
    p = ctx.new_page()
    p.set_default_timeout(3500)
    expect.set_options(timeout=3500)
    errors, blocked, steps = [], [], []
    def route(r):
        u = urlsplit(r.request.url)
        if (u.scheme, u.netloc) != ("http", "admin-demo.test"):
            blocked.append(r.request.url)
            r.abort()
            return
        rel = unquote(u.path).lstrip("/") or "index.html"
        path = (app_root / rel).resolve()
        if not path.is_relative_to(app_root) or rel.split("/")[0] not in ALLOWED or not path.is_file():
            errors.append("Missing/disallowed local asset: " + rel)
            r.abort()
            return
        mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        r.fulfill(path=str(path), content_type=mime)
    ctx.route("**/*", route)
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
    p.on("dialog", lambda d: (steps.append("native dialog: " + d.message), d.dismiss()))
    p.on("popup", lambda popup: popup.close())
    p.on("requestfailed", lambda req: errors.append("Request failed: " + req.url + " / " + str(req.failure)) if req.url.startswith(ORIGIN+"/") else None)
    try:
        p.goto(URL, wait_until="load")
        if start_team:
            p.locator(TEAM).click()
            expect(button(p, "tab", "staff")).to_be_visible()
        expect(p.locator("html")).to_have_attribute("data-theme", theme)
        return ctx, p, errors, blocked, steps
    except Exception:
        ctx.close()
        raise

def staff_ids(p):
    return p.locator(ROWS).evaluate_all("(rows) => rows.map(r => r.dataset.staff)")

def new_staff(p, name="UX Test", email="ux-test@example.invalid", role="support"):
    click(p, "add")
    p.locator('[data-tfield="name"]').fill(name)
    p.locator('[data-tfield="email"]').fill(email)
    choose(p, '[data-tfield="role"]', role)
    if role == "support":
        click(p, "way", "Почта")

def find_staff(p, email):
    p.locator("#tm-staffq").fill(email)
    expect(p.locator(ROWS)).to_have_count(1)
    return staff_ids(p)[0]

@case("Navigation / three tabs")
def navigation(p):
    for v in ("roles", "log", "staff"):
        tab(p, v)
        expect(p.locator("h1")).to_have_text("Команда")

@case("Search / case, spaces, empty state, clear")
def search(p):
    original = staff_ids(p)
    p.locator("#tm-staffq").fill("  MANAGER@EXAMPLE.INVALID  ")
    expect(p.locator(ROWS)).to_have_count(1)
    check(staff_ids(p) == ["s2"], "Search returned wrong employee")
    p.locator("#tm-staffq").fill("not-found-ux")
    expect(p.locator(ROWS)).to_have_count(0)
    click(p, "reset-staff")
    check(staff_ids(p) == original, "Reset did not restore rows")

@case("Staff sorting / reverses order")
def sorting(p):
    original = staff_ids(p)
    click(p, "staff-sort", "name")
    check(staff_ids(p) == original[::-1], "Name sort did not reverse")

@case("Staff filters / OR within role, clear")
def filter_roles(p):
    click(p, "filter-toggle")
    click(p, "filter-expand", "role")
    click(p, "filter-value", "role:manager")
    click(p, "filter-value", "role:admin")
    click(p, "filter-apply")
    check(set(staff_ids(p)) == {"s2", "s3"}, "Role filter is not OR")
    click(p, "filter-clear-all")
    check(len(staff_ids(p)) >= 8, "Clear filter did not restore list")

@case("Staff filters / cancel leaves applied state")
def filter_cancel(p):
    before = staff_ids(p)
    click(p, "filter-toggle")
    click(p, "filter-expand", "role")
    click(p, "filter-value", "role:manager")
    click(p, "filter-close")
    check(staff_ids(p) == before, "Unapplied filter changed list")

@case("Quick filters / missing key and disabled")
def quick_filters(p):
    click(p, "needs")
    check("s6" in staff_ids(p) and "s9" not in staff_ids(p), "Wrong missing-key list")
    click(p, "off")
    check(staff_ids(p) == ["s9"], "Wrong disabled list")

@case("New staff / empty name", "P1")
def empty_name(p):
    new_staff(p, name="")
    click(p, "save")
    expect(p.locator("#tm-error")).to_contain_text("имя")

@case("New staff / duplicate email", "P1")
def duplicate_email(p):
    new_staff(p, email="manager@example.invalid")
    click(p, "save")
    expect(p.locator("#tm-error")).to_contain_text("уже")

@case("New staff / invalid email", "P1")
def invalid_email(p):
    new_staff(p, email="ux-test@invalid")
    click(p, "save")
    expect(p.locator("#tm-error")).to_contain_text("example.invalid")

@case("New staff / save and open card", "P1")
def add_staff(p):
    new_staff(p)
    click(p, "save")
    sid = find_staff(p, "ux-test@example.invalid")
    staff(p, sid)
    expect(p.locator("#demo-modal-title")).to_have_text("UX Test")

@case("New staff / name length agrees with edit")
def length_validation(p):
    new_staff(p, name="A" * 61)
    click(p, "save")
    expect(p.locator("#tm-error")).not_to_be_empty()

@case("Card / save name and journal", "P1")
def edit_name(p):
    staff(p, "s2")
    click(p, "card-edit", "s2:name", p.locator(MODAL))
    p.locator("#tm-card-name").fill("UX Edited")
    click(p, "card-save-all", "s2")
    expect(p.locator("#demo-modal-title")).to_have_text("UX Edited")
    click(p, "staff-log-target", "s2")
    expect(p.locator("#tm-loglist")).to_contain_text("UX Edited")
    expect(p.locator("#tm-loglist")).to_contain_text("Мария Примерова")

@case("Card / duplicate email rejected", "P1")
def edit_duplicate(p):
    staff(p, "s2")
    click(p, "card-edit", "s2:email")
    p.locator("#tm-card-email").fill("admin@example.invalid")
    click(p, "card-save-all", "s2")
    expect(p.locator("#tm-carderror")).to_contain_text("уже")

@case("Card / unsaved close must warn or preserve", "P1")
def dirty_close(p):
    staff(p, "s2")
    click(p, "card-edit", "s2:name")
    p.locator("#tm-card-name").fill("UX Unsaved")
    p.locator('#modal [data-act="close"]').first.click()
    if p.locator(MODAL).is_visible():
        return
    staff(p, "s2")
    check(p.locator("#demo-modal-title").inner_text() == "UX Unsaved" or
          p.locator("#tm-card-name").count() and p.locator("#tm-card-name").input_value() == "UX Unsaved",
          "Unsaved edit discarded without confirmation")

@case("Card / IP validation and save", "P1")
def ip_validation(p):
    staff(p, "s2")
    p.locator("#tm-card-restrict").check()
    p.locator("#tm-card-ips").fill("192.0.2.256")
    click(p, "card-save-all", "s2")
    expect(p.locator("#tm-carderror")).not_to_be_empty()
    p.locator("#tm-card-ips").fill("192.0.2.10, 192.0.2.10")
    click(p, "card-save-all", "s2")
    expect(p.locator("#tm-card-ips")).to_have_value("192.0.2.10")

@case("Card / assign and remove additional role", "P1")
def staff_role(p):
    staff(p, "s7")
    click(p, "staff-role-picker", "s7")
    choose(p, "#tm-add-role", "admin")
    click(p, "staff-role-add", "s7")
    click(p, "card-save-all", "s7")
    expect(p.locator("#modal [data-staff-role='admin']")).to_be_visible()
    click(p, "staff-role-remove", "s7:admin")
    click(p, "card-save-all", "s7")
    expect(p.locator("#modal [data-staff-role='admin']")).to_have_count(0)
    expect(button(p, "staff-role-remove", "s7:r1")).to_have_count(0)

@case("Card / disable and restore with journal", "P1")
def disable_restore(p):
    staff(p, "s2")
    click(p, "disable", "s2")
    p.locator('#modal [data-act="save"]').click()
    check("s2" in staff_ids(p), "Disabled employee missing in disabled list")
    staff(p, "s2")
    click(p, "restore", "s2")
    p.locator('#modal [data-act="save"]').click()
    check("s2" not in staff_ids(p), "Restored employee remains disabled")
    click(p, "off")
    staff(p, "s2")
    click(p, "staff-log-target", "s2")
    expect(p.locator("#tm-loglist")).to_contain_text("Отключение")
    expect(p.locator("#tm-loglist")).to_contain_text("Восстановление")

@case("Card / invite code stays synthetic", "P1")
def invitation(p):
    staff(p, "s6")
    click(p, "invite", "s6")
    expect(p.locator("#tm-link")).to_have_value(re.compile("^DEMO-INVITE-"))

@case("Card / key revoke confirmation cancel", "P1")
def key_cancel(p):
    staff(p, "s2")
    click(p, "key-detail", "s2:0")
    click(p, "key-remove", "s2:0")
    click(p, "keys", "s2")
    expect(button(p, "key-remove", "s2:0")).to_be_visible()

@case("Card / revoke existing key, missing-key state", "P1")
def revoke_key(p):
    staff(p, "s2")
    click(p, "key-detail", "s2:0")
    click(p, "key-remove", "s2:0")
    click(p, "key-revoke", "s2:0")
    click(p, "staff-card", "s2")
    expect(p.locator("#modal")).to_contain_text("Нет привязанных ключей")

@case("Roles / compare must include special permissions", "P1")
def compare_roles(p):
    tab(p, "roles")
    click(p, "compare")
    choose(p, "#tm-compare-a", "admin")
    choose(p, "#tm-compare-b", "support")
    content = p.locator("#tm-compare-body")
    expect(content).to_contain_text("Проверка пополнений")
    expect(content).to_contain_text("Проверка личности")

@case("Roles / create, edit, archive")
def role_lifecycle(p):
    tab(p, "roles")
    click(p, "new-role")
    p.locator('[data-tfield="rname"]').fill("UX Role")
    click(p, "level", "0:1")
    click(p, "save-role")
    row = p.locator("[data-trole]").filter(has_text="UX Role")
    expect(row).to_have_count(1)
    rid = row.get_attribute("data-trole")
    click(p, "role-view", rid)
    click(p, "edit-role", rid)
    p.locator('[data-tfield="rname"]').fill("UX Role Updated")
    click(p, "save-role")
    expect(p.locator('[data-trole="%s"]' % rid)).to_contain_text("UX Role Updated")
    click(p, "role-view", rid)
    click(p, "archive", rid)
    p.locator('#modal [data-act="save"]').click()
    expect(p.locator('[data-trole="%s"]' % rid)).to_have_count(0)

@case("Roles / duplicate name rejected")
def role_duplicate(p):
    tab(p, "roles")
    click(p, "new-role")
    p.locator('[data-tfield="rname"]').fill("дизайнер")
    click(p, "level", "0:1")
    click(p, "save-role")
    expect(p.locator("#tm-error")).to_contain_text("уникальное")

@case("Roles / dependent permissions")
def role_dependencies(p):
    tab(p, "roles")
    click(p, "new-role")
    click(p, "level", "1:2")
    p.locator('[data-textra="Проверка личности"]').check()
    expect(p.locator('[data-textra="Данные клиента"]')).to_be_checked()
    p.locator('[data-textra="Данные клиента"]').uncheck()
    expect(p.locator('[data-textra="Проверка личности"]')).not_to_be_checked()

@case("Journal / actor, target, return to previous search", "P1")
def journal_links(p):
    p.locator("#tm-staffq").fill("manager@example.invalid")
    staff(p, "s2")
    click(p, "staff-log-target", "s2")
    expect(button(p, "tab", "log")).to_have_attribute("aria-pressed", "true")
    expect(p.locator(".tm-journal-context")).to_contain_text("Что меняли у него")
    click(p, "staff-log-return")
    expect(p.locator(MODAL)).to_be_visible()
    expect(p.locator("#tm-staffq")).to_have_value("manager@example.invalid")
    click(p, "staff-log-actor", "s2")
    expect(p.locator(".tm-journal-context")).to_contain_text("Что он менял")
    click(p, "log-remove-employee", "s2")
    expect(p.locator(".tm-journal-chips")).to_have_count(0)

@case("Journal / search and empty reset")
def journal_search(p):
    tab(p, "log")
    p.locator("#tm-logq").fill("not-found-ux")
    expect(p.locator(".tm-journal-table tbody tr")).to_have_count(0)
    click(p, "reset-log")
    check(p.locator(".tm-journal-table tbody tr").count() > 0, "Journal reset failed")

@case("Keyboard / modal Escape and focus")
def keyboard(p):
    trigger = button(p, "staff-view", "s2")
    trigger.focus()
    trigger.press("Enter")
    expect(p.locator(MODAL)).to_be_visible()
    p.keyboard.press("Escape")
    expect(p.locator(MODAL)).not_to_be_visible()
    expect(trigger).to_be_focused()

@case("Layout / no page-level horizontal overflow")
def layout(p):
    for v in ("staff", "roles", "log"):
        tab(p, v)
        size = p.evaluate("({actual:document.documentElement.scrollWidth, available:innerWidth})")
        check(size["actual"] <= size["available"] + 1, v + ": " + str(size))

# Bounded, replayable explorer. No arbitrary clicks: only reversible UI actions.
SAFE = {"tab", "staff-view", "role-view", "staff-sort", "role-sort", "log-sort",
        "filter-toggle", "filter-expand", "filter-value", "filter-close",
        "filter-apply", "filter-clear-all", "needs", "off", "reset-staff",
        "log-rights", "reset-log", "compare", "key-detail", "staff-card",
        "staff-log-actor", "staff-log-target", "staff-log-return",
        "log-remove-employee", "staff-role-picker", "add", "cancel",
        "new-role", "cancel-role", "edit-role", "level", "card-edit"}
def candidates(p):
    return p.evaluate("""safe => {
      const root=document.querySelector('dialog[open]')||document.querySelector('#main');
      const out=[];
      for(const el of root.querySelectorAll('button[data-tact]')){
        if(!safe.includes(el.dataset.tact)||el.disabled||el.hidden||!el.getClientRects().length)continue;
        const a=el.dataset.tact, id=el.dataset.tid||'';
        if(!out.some(x=>x[0]===a&&x[1]===id))out.push([a,id]);
      }
      if(root.matches('dialog')&&root.querySelector('[data-act="close"]'))out.unshift(['@close','']);
      return out;
    }""", sorted(SAFE))

def signature(p):
    state = p.evaluate("""() => {
      const root=document.querySelector('dialog[open]')||document.querySelector('#main');
      return [root.innerText, Array.from(root.querySelectorAll('input,select,button[aria-pressed]')).map(e=>[e.id,e.value,e.checked,e.getAttribute('aria-pressed')])];
    }""")
    return hashlib.sha256(json.dumps(state, ensure_ascii=False).encode()).hexdigest()

def explorer(browser, width, theme, limit, depth):
    queue = deque([[]])
    seen, findings = set(), []
    paths = 0
    while queue and paths < limit:
        path = queue.popleft()
        ctx = None
        paths += 1
        try:
            ctx, p, errors, blocked, _ = fresh(browser, width, theme)
            last = None
            for action, value in path:
                last = signature(p)
                if action == "@close":
                    close(p)
                else:
                    click(p, action, value)
            sig = signature(p)
            if errors or blocked:
                findings.append({"path":path,"kind":"runtime/network","details":errors+blocked})
            if last == sig and path:
                findings.append({"path":path,"kind":"review-no-visible-change","details":"May be intentional"})
            if sig in seen:
                continue
            seen.add(sig)
            if len(path) < depth:
                for a in candidates(p):
                    if len(queue) >= limit * 4:
                        break
                    queue.append(path + [a])
        except Exception as e:
            findings.append({"path":path,"kind":"replay-error","details":str(e)[:800]})
        finally:
            if ctx:
                ctx.close()
    return {"paths":paths,"unique_states":len(seen),"pending_paths":len(queue),"findings":findings}

def axe_audit(p, source):
    p.evaluate(source)
    return p.evaluate("""async () => {
      const r=await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
      return r.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));
    }""")

def run_one(browser, name, priority, fn, width, theme, out):
    ctx = None
    start = time.monotonic()
    item = {"name":name,"priority":priority,"width":width,"theme":theme,"status":"PASS"}
    try:
        ctx, p, errors, blocked, steps = fresh(browser, width, theme)
        ctx.tracing.start(screenshots=True, snapshots=True, sources=False)
        try:
            fn(p)
            check(not errors, "Browser errors: " + str(errors))
            check(not blocked, "External requests blocked: " + str(blocked))
        except Exception as e:
            item.update(status="FAIL", error=str(e)[:2500])
        item.update(browser_errors=errors, external_requests=blocked, dialogs=steps)
        if item["status"] == "FAIL":
            stem = hashlib.sha256((name+str(width)+theme).encode()).hexdigest()[:12]
            try:
                p.screenshot(path=str(out/(stem+".png")), full_page=True, timeout=3000)
                item["screenshot"] = stem+".png"
            except Exception:
                pass
            try:
                ctx.tracing.stop(path=str(out/(stem+".zip")))
                item["trace"] = stem+".zip"
            except Exception:
                pass
        else:
            ctx.tracing.stop()
    except Exception as e:
        item.update(status="BLOCKED", error=str(e)[:2500])
    finally:
        if ctx:
            ctx.close()
    item["seconds"] = round(time.monotonic()-start,2)
    return item

def visual_audit(p, width, theme, baseline, update, out):
    from PIL import Image, ImageChops
    results = []
    baseline.mkdir(parents=True, exist_ok=True)
    for state in ("staff", "roles", "log", "card"):
        if state == "card":
            tab(p,"staff")
            staff(p,"s2")
        else:
            tab(p,state)
        key = "visual-%s-%s-%s.png" % (width,theme,state)
        target, previous = out/key, baseline/key
        p.evaluate("async () => { await document.fonts.ready; }")
        p.screenshot(path=str(target), animations="disabled", caret="hide", full_page=True)
        row = {"width":width,"theme":theme,"state":state,"image":key}
        if update:
            shutil.copyfile(target,previous)
            row["status"] = "BASELINE_SAVED"
        elif not previous.exists():
            row["status"] = "NO_BASELINE"
        else:
            with Image.open(previous) as old, Image.open(target) as new:
                if old.size != new.size:
                    row.update(status="REVIEW",reason="Image dimensions differ",before=list(old.size),after=list(new.size))
                else:
                    diff = ImageChops.difference(old.convert("RGB"),new.convert("RGB"))
                    # Any RGB channel difference, including differences rounded away by luminance conversion.
                    from PIL import ImageChops as Chops
                    r,g,b = diff.split()
                    mask = Chops.lighter(Chops.lighter(r,g),b).point(lambda v: 255 if v else 0)
                    changed = mask.histogram()[255]
                    ratio = changed/(new.width*new.height)
                    row.update(status="REVIEW" if changed else "MATCH",changed_fraction=ratio)
                    if changed:
                        diff_name = key.replace(".png","-diff.png")
                        diff.save(out/diff_name)
                        row["diff"] = diff_name
        results.append(row)
    return results

def report(out, rows, exploration, accessibility, visual):
    payload = {"source":SOURCE_META,"cases":rows,"explorer":exploration,"accessibility":accessibility,"visual":visual}
    (out/"report.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    esc = lambda v: html.escape(str(v))
    counts = {s:sum(r["status"]==s for r in rows) for s in ("PASS","FAIL","BLOCKED")}
    body = ["<!doctype html><meta charset='utf-8'><title>UX audit</title>",
            "<style>body{font:15px system-ui;margin:32px;max-width:1200px}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ccc;padding:8px;text-align:left;vertical-align:top}pre{white-space:pre-wrap;overflow-wrap:anywhere}.FAIL{color:#a00}.PASS{color:#075}</style>",
            "<h1>Offline UX audit</h1><p>"+esc(counts)+"</p><p>Prototype: "+esc(SOURCE_META)+"</p>",
            "<table><tr><th>Test</th><th>Viewport</th><th>Result</th><th>Evidence</th></tr>"]
    for r in rows:
        links = " ".join("<a href='"+esc(r[k])+"'>"+k+"</a>" for k in ("screenshot","trace") if k in r)
        body.append("<tr><td>"+esc(r["name"])+"</td><td>"+esc(str(r["width"])+" / "+r["theme"])+"</td><td class='"+r["status"]+"'>"+r["status"]+"</td><td>"+links+"<pre>"+esc(r.get("error",""))+"</pre></td></tr>")
    body.extend(["</table><h2>Explorer (review candidates, not confirmed defects)</h2><pre>"+esc(json.dumps(exploration,ensure_ascii=False,indent=2))+"</pre>",
                 "<h2>Accessibility</h2><pre>"+esc(json.dumps(accessibility,ensure_ascii=False,indent=2))+"</pre>"])
    body.append("<h2>Visual regression (review, not automatic defects)</h2><pre>"+esc(json.dumps(visual,ensure_ascii=False,indent=2))+"</pre>")
    (out/"report.html").write_text("".join(body),encoding="utf-8")
    failures = [r for r in rows if r["status"]!="PASS"]
    # Compact machine-generated input for an optional AI review.
    lines = ["# UX audit — failures only", str(SOURCE_META), str(counts)]
    for r in failures:
        lines += ["", "- "+r["status"]+" / "+r["priority"]+" / "+r["name"]+" / "+str(r["width"])+" "+r["theme"],
                  "  "+r.get("error","").replace("\n"," ")[:750],
                  "  screenshot: "+r.get("screenshot","-")+"; trace: "+r.get("trace","-")]
    (out/"failures.md").write_text("\n".join(lines),encoding="utf-8")
    return counts

def main():
    global APP_ROOT, SOURCE_META
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--offline", action="store_true", help="Explicitly use cached origin/main instead of fetching")
    ap.add_argument("--quick", action="store_true", help="1440/light only")
    ap.add_argument("--match", default="", help="case name substring")
    ap.add_argument("--list", action="store_true", help="list tests without browser")
    ap.add_argument("--explore", type=int, default=0, help="max replay paths per configuration")
    ap.add_argument("--depth", type=int, default=3)
    ap.add_argument("--axe", type=Path, help="local axe.min.js; no automatic download")
    ap.add_argument("--visual-baseline", type=Path, help="local approved screenshots folder outside repository")
    ap.add_argument("--update-baseline", action="store_true", help="explicitly accept current screenshots as baseline")
    ap.add_argument("--browser", help="local Chromium/Chrome executable")
    ap.add_argument("--headed", action="store_true")
    ap.add_argument("--out", type=Path, default=Path.home()/ "admin-ui-ux-reports")
    args = ap.parse_args()
    if args.list:
        for name, priority, _ in TESTS:
            print(priority, name)
        return 0
    selected = [t for t in TESTS if args.match.casefold() in t[0].casefold()]
    if not selected:
        ap.error("No matching tests")
    if args.explore < 0 or not 0 <= args.depth <= 5:
        ap.error("Use non-negative --explore and depth 0..5")
    out = args.out.resolve()/datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    if out.is_relative_to(ROOT):
        ap.error("Reports must be outside repository (avoid accidental publication)")
    out.mkdir(parents=True)
    if args.update_baseline and not args.visual_baseline:
        ap.error("--update-baseline requires --visual-baseline")
    if args.visual_baseline and args.visual_baseline.resolve().is_relative_to(ROOT):
        ap.error("Visual baseline must be outside repository")
    from demo_source import prepare_latest
    try:
        APP_ROOT, SOURCE_META = prepare_latest(ROOT, offline=args.offline)
    except Exception as e:
        print("Prototype update blocked:",e,file=sys.stderr)
        return 2
    rows, exploration, accessibility, visual = [], [], [], []
    matrix = [(1440,"light")] if args.quick else [(w,t) for w in (1440,1024) for t in ("light","dark")]
    with sync_playwright() as pw:
        executable = args.browser or os.environ.get("UX_CHROMIUM") or shutil.which("chromium")
        options = {"headless":not args.headed}
        if executable:
            options["executable_path"] = executable
        try:
            browser = pw.chromium.launch(**options)
        except Exception as e:
            print("Browser launch blocked:",e,file=sys.stderr)
            return 2
        for width, theme in matrix:
            for name, priority, fn in selected:
                item = run_one(browser,name,priority,fn,width,theme,out)
                rows.append(item)
                print(width,theme,item["status"],name,flush=True)
            if args.explore:
                exploration.append({"width":width,"theme":theme,**explorer(browser,width,theme,args.explore,args.depth)})
            if args.axe:
                ctx = None
                try:
                    source = args.axe.read_text(encoding="utf-8")
                    ctx,p,errors,blocked,_ = fresh(browser,width,theme)
                    for state in ("staff","roles","log","card"):
                        if state == "card":
                            tab(p,"staff")
                            staff(p,"s2")
                        else:
                            tab(p,state)
                        accessibility.append({"width":width,"theme":theme,"state":state,"violations":axe_audit(p,source),"status":"COMPLETE"})
                except Exception as e:
                    accessibility.append({"width":width,"theme":theme,"status":"BLOCKED","error":str(e)[:1000]})
                finally:
                    if ctx:
                        ctx.close()
            else:
                accessibility.append({"width":width,"theme":theme,"status":"SKIPPED","reason":"No local --axe file"})
            if args.visual_baseline:
                ctx = None
                try:
                    ctx,p,_,_,_ = fresh(browser,width,theme)
                    visual.extend(visual_audit(p,width,theme,args.visual_baseline.resolve(),args.update_baseline,out))
                except Exception as e:
                    visual.append({"width":width,"theme":theme,"status":"BLOCKED","error":str(e)[:1000]})
                finally:
                    if ctx:
                        ctx.close()
            report(out,rows,exploration,accessibility,visual)
        browser.close()
    print("Report:",out/"report.html")
    return 1 if any(r["status"]!="PASS" for r in rows) else 0

if __name__ == "__main__":
    raise SystemExit(main())
