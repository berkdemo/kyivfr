import sys
from playwright.sync_api import sync_playwright
url=sys.argv[1].rstrip('/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width,lang in [(1440,'en'),(390,'uk'),(320,'tr')]:
  t=b.new_page(viewport={'width':width,'height':860})
  t.set_default_timeout(5000)
  errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.goto(url+'/ukraine/?lang='+lang)
  t.wait_for_selector('html[data-ready]')
  assert t.locator('.places a').count()==54
  btn=t.locator('#uaToggle')
  if width>950:btn.hover()
  else:btn.click()
  t.wait_for_selector('#uaPanel .cities a')
  btn.focus()
  t.keyboard.press('ArrowDown')
  assert t.evaluate("!!document.activeElement.closest('#uaPanel')")
  t.keyboard.press('Escape')
  assert not t.is_visible('#uaPanel')
  btn.click()
  t.locator('#uaPanel .cities a').first.click()
  t.wait_for_selector('#uaQueue')
  assert '/ukraine/kyiv' in t.url
  t.select_option('#uaQueue','3.1')
  assert t.locator('.gridtime i').count()==48
  t.select_option('#uaRegion','odesa')
  assert not t.locator('#uaQueue').count()
  t.select_option('#uaRegion','lviv')
  assert t.input_value('#uaQueue')=='1.1'
  t.select_option('#uaRegion','kyiv')
  assert t.input_value('#uaQueue')=='3.1'
  assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
  t.reload()
  t.wait_for_selector('#hubPage .gridtime')
  assert t.input_value('#uaQueue')=='3.1'
  assert not errors,errors
  print(width,lang,'passed',flush=True)
  t.close()
