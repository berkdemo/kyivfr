import sys
from playwright.sync_api import sync_playwright
base=sys.argv[1].rstrip('/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 t=b.new_page()
 errors=[]
 t.on('pageerror',lambda e:print(e,flush=True) or errors.append(str(e)))
 t.on('console',lambda e:errors.append(e.text[:150]) if e.type=='error' else None)
 for w in [1360,390]:
  t.set_viewport_size({'width':w,'height':840})
  for path in ['/','/radar/']:
   t.goto(base+path,wait_until='domcontentloaded')
   t.wait_for_selector('html[data-ready]')
   for lang in ['en','tr','uk']:
    t.select_option('#lang',lang)
    t.locator('.radar').scroll_into_view_if_needed()
    t.wait_for_selector('.fieldmap canvas')
    assert t.locator('.town').count()==5
    assert not t.locator('.rpanel,.rad-head,.caution,.fieldmap .demo').count()
    assert not t.is_visible('.archive')
    if path=='/radar/':
     assert t.evaluate('Math.abs(document.querySelector(".fieldmap").getBoundingClientRect().bottom-innerHeight)<2')
    else:
     assert t.is_visible('.home-radar-title a[href="/radar"]')
    t.click('[data-layers]')
    assert not t.is_checked('[data-control]')
    if not t.is_visible("[data-history]"):
     assert t.evaluate("payload.config.regionalAlertsOnly")
     t.keyboard.press("Escape")
     continue
    t.check('[data-history]')
    assert t.is_visible('.archive')
    t.click('[data-period="1"]')
    t.click('[data-live]')
    t.click('[data-layers]')
    t.uncheck('[data-history]')
    assert not t.is_visible('.archive')
    print(w,path,lang,errors,flush=True)
 assert not errors,errors
