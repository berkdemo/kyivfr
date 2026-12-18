import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page()
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8392/')
 for w,l in [(1440,'en'),(390,'tr'),(320,'uk')]:
  t.set_viewport_size({'width':w,'height':900})
  if l!='en':
   with t.expect_navigation(): t.select_option('#lang',l)
  t.wait_for_selector('#dispatch a',timeout=20000)
  assert t.locator('html').get_attribute('lang')==l
  t.wait_for_selector('#rates small',timeout=20000)
  t.wait_for_selector('#channel a',timeout=20000)
  assert t.locator('#channel a').count()==4
  assert t.locator('#channel a').first.get_attribute('href').startswith('https://t.me/kyivfrontline/')
  print(t.locator('#channel a').first.get_attribute('href'),flush=True)
  print(w,t.inner_text('#rates'),t.locator('#dispatch b').first.inner_text(),flush=True)
  assert t.evaluate('document.documentElement.scrollWidth')<=w
  assert t.locator('#dispatch a').count()==4
  t.click('#mode')
  theme=t.locator('html').get_attribute('data-theme')
  t.reload()
  assert t.locator('html').get_attribute('data-theme')==theme
  t.click('#allwire')
  t.wait_for_selector('#dispatch a:nth-child(5)')
  assert not errors, errors
  t.goto(t.url.split('#')[0])
