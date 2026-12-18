import json,subprocess,sys,concurrent.futures,html
base=sys.argv[1].rstrip('/')
def check(s):
 url=base+'/article/'+s['id']
 raw=subprocess.check_output(['curl','--max-time','25','--retry','2','-fsSL',url]).decode()
 assert 'application/ld+json' in raw and 'property="og:title"' in raw and 'name="twitter:image"' in raw,url
 assert '<title>'+s['translations']['en']['title']+' | The Kyiv Frontline</title>' in html.unescape(raw),url
 assert 'href="'+url+'"' in raw and '<article>' in raw,url
 return url
with concurrent.futures.ThreadPoolExecutor(4) as pool:
 print(len(list(pool.map(check,json.load(open('data/stories.json'))))),'published article pages verified')
