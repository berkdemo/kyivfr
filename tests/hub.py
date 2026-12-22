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
  assert '/ukraine/kyiv' in t.url
  assert not t.locator('mark').count()
  for region in ['odesa','lviv','kyiv']:
   t.select_option('#uaRegion',region)
   assert '/ukraine/'+region in t.url
   assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
   assert not t.locator('mark').count()
  t.reload()
  t.wait_for_selector('#hubPage #ua-economy')
  assert t.locator('#fxTicker').count()==1
  assert t.locator('.region-mast .region-title').count()==1
  assert t.locator('#ua-pulse').count()==0 or 'Unavailable' not in t.inner_text('#ua-pulse')
  assert not errors,errors
  print(width,lang,'passed',flush=True)
  t.close()
