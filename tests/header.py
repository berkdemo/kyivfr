from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page()
 t.goto(sys.argv[1])
 t.wait_for_selector('html[data-ready]')
 t.evaluate("window.unchanged=true")
 for l in ['tr','uk','en']:
  t.select_option('#lang',l)
  assert t.evaluate('window.unchanged')
  assert t.locator('html').get_attribute('lang')==l
  assert t.locator('.subscribe').get_attribute('href')=='https://t.me/thekyivfrontline'
  assert t.locator('#wire,#rates,#mode').count()==0
  assert t.locator('main a[href^="/article/"]').count()>=36
  for w in [320,390,820,821,1024,1051,1440]:
   t.set_viewport_size({'width':w,'height':850})
   assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,l)
   assert t.evaluate("innerWidth<=820||document.querySelector('header .logo').getBoundingClientRect().right<document.querySelector('.globe').getBoundingClientRect().left"),(w,l)
  print(l,t.inner_text('.subscribe'))
