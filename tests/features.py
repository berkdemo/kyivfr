import sys,json,xml.etree.ElementTree as E
from playwright.sync_api import sync_playwright
base=sys.argv[1].rstrip('/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page()
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 def visit(path):
  response=t.goto(base+path)
  assert response.ok,(path,response.status)
  t.wait_for_selector('html[data-ready]')
 visit('/#article/26121709')
 assert '/article/civil-protection' in t.url,t.url
 for l in ['tr','uk','en']:
  t.select_option('#lang',l)
  assert '?lang='+l in t.url
  assert t.evaluate("document.querySelector('h1').innerText===lookup.get('26121709').translations[lang].title")
  assert t.locator('.actions .sharebar a').count()==4
  assert t.locator('.actions [data-share-copy]').count()==1
  schema=json.loads(t.locator('script[type="application/ld+json"]').text_content())
  assert schema['inLanguage']==l and schema['headline']==t.inner_text('h1')
  print(l,t.inner_text('h1'),flush=True)
 t.evaluate("localStorage.setItem('reading-20261217','[26121709]')")
 visit('/saved')
 assert t.locator('.news').count()==1
 t.click('#clear')
 assert not t.locator('.news').count()
 t.keyboard.press('/')
 assert t.evaluate("document.activeElement.id==='query'")
 for term in ['kiyiv','Kıyiv','Київ','enerji','ab uyeligi']:
  t.fill('#query',term);t.wait_for_timeout(230)
  assert t.locator('.news').count(),term
 t.keyboard.press('Escape')
 assert not t.evaluate("document.activeElement.id==='query'")
 t.fill('#query','');t.click('[data-section="Kyiv"]')
 assert t.locator('.news').count()==t.evaluate("desk('Kyiv').length")
 t.fill('#date','2020-01-01');assert not t.locator('.news').count()
 t.select_option('#sort','newest')
 assert 'sort=newest' in t.url
 visit('/#q/air%20defense')
 assert t.input_value('#query')=='air defense'
 t.click('header button');t.keyboard.press('Escape')
 assert not t.is_visible('dialog')
 visit('/about?lang=uk')
 assert 'Вихідні дані' in t.inner_text('main')
 for key in ['rss','rss-tr','rss-uk','sitemap']:
  x=E.fromstring(t.evaluate('async path=>{const r=await fetch(path);if(!r.ok)throw Error(r.status);return r.text()}', '/'+key+'.xml'))
  if key!='sitemap':assert len(x.findall('.//item'))==t.evaluate("payload.stories.length")
 t.route('**/data/*.json',lambda r:r.abort())
 visit('/?lang=tr')
 assert t.locator('.feature').count()==1
 assert not errors,errors
 print('features passed')
