from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w in [1440,390,320,820]:
  t=b.new_page(viewport={'width':w,'height':900})
  errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.goto('http://127.0.0.1:8392/')
  t.wait_for_timeout(200)
  assert t.is_visible('.topics') and t.is_visible('.loss')
  links=t.locator('main a[href^="#article"]').evaluate_all('els=>els.map(e=>e.hash)')
  assert len(set(links))==len(links)==20
  t.evaluate("async()=>{for(const img of document.images){img.loading='eager';await img.decode()}}")
  assert t.locator("nav a").count()==9
  assert t.evaluate("new Set(stories.map(s=>s.source)).size===20 && new Set(stories.map(s=>s.image)).size===20")
  assert t.evaluate("sections.slice(1).every(s=>desk(s).length)")
  print(w,t.locator('main a[href^="#article"]').count(),errors,flush=True)
  for h in ['','#section/Diplomacy/Baltics','#section/War%20in%20Ukraine','#section/Economy','#saved','#q/100%','#latest','#about']+links:
   t.evaluate('(h)=>location.hash=h',h);t.wait_for_function('h=>location.hash===h',arg=h.replace('100%', '100%25'));t.wait_for_timeout(60)
   assert t.evaluate('document.documentElement.scrollWidth')<=w,(w,h)
   assert t.is_visible('.loss')==(h in ['', '#section/War%20in%20Ukraine']),h
   if h.startswith('#article'):
    assert t.is_visible('#save') and t.is_visible('.byline a') and t.is_visible('.credit a')
    t.locator('article img').evaluate('(img)=>img.decode()')
   if h.startswith('#section'): assert t.locator('.news').count()>0
   assert t.locator('main h1').count()==1,(h,errors)
  t.click('#save');t.click('#size');t.reload();t.wait_for_selector('#save')
  assert t.inner_text('#save')=='Remove from saved'
  t.click('header button');t.click('dialog a[href="#saved"]');t.wait_for_selector('.news')
  assert t.locator('.news').count()==1
  assert not errors,errors
