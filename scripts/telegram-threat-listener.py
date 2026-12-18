"""Forward explicitly named public alert locations only. Never infer an exact aircraft position."""
import asyncio, json, math, os, re, sys, time
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen

places=json.loads((Path(__file__).resolve().parents[1]/'data/geo/ua-places.json').read_text())
names={}
for p in places:
 if p['uk']:names.setdefault(p['uk'].casefold(),[]).append(p)
patterns=[('ballistic','баліст|кинджал|іскандер'),('cruise_missile','крилат|калібр|х-101'),('kab',r'\bкаб'),('recon_uav','розвід'),('shahed','шахед|бпла|ударн.*безпілот')]
def locate(text):
 matches=[v[0] for k,v in names.items() if len(v)==1 and re.search(r'(?<!\w)'+re.escape(k)+r'(?!\w)',text)]
 return matches[0] if len(matches)==1 else None
def parse(text,source,mid,date):
 text=text.casefold()
 if re.search('відбій|знищен|навчан|скасован|імітаці|не підтвер',text):return
 kinds=[k for k,p in patterns if re.search(p,text)]
 if 'recon_uav' in kinds and 'shahed' in kinds:kinds.remove('shahed')
 if len(kinds)!=1:return
 parts=re.split(r'курс(?:ом)?\s+на|у напрямку|в напрямку|→',text,maxsplit=1)
 a=locate(parts[0]);b=locate(parts[1]) if len(parts)>1 else None
 if not a:return
 lon,lat=a['coordinates']
 bearing=None
 if b and a!=b:
  x,y=b['coordinates'];d=math.radians(x-lon);p,q=map(math.radians,[lat,y])
  bearing=round(math.degrees(math.atan2(math.sin(d)*math.cos(q),math.cos(p)*math.sin(q)-math.sin(p)*math.cos(q)*math.cos(d))))%360
 return dict(id=f'{source[1:]}-{mid}',type=kinds[0],lon=lon,lat=lat,bearing=bearing,location=a['uk']+(' → '+b['uk'] if b else ''),reportedAt=date.isoformat(),source=source)
def push(data):
 base=os.environ['RADAR_API_BASE'].rstrip('/')
 if not base.startswith('https://'):raise ValueError('HTTPS required')
 req=Request(base+'/api/threats',json.dumps(data).encode(),{'Content-Type':'application/json','INGEST_SECRET':os.environ['INGEST_SECRET']})
 with urlopen(req,timeout=8) as response:response.read()
async def run():
 from telethon import TelegramClient,events
 client=TelegramClient(os.environ.get('TG_SESSION','radar'),int(os.environ['TG_API_ID']),os.environ['TG_API_HASH'])
 channels=['kpszsu']+[x.strip().lstrip('@') for x in os.getenv('TG_CHANNELS','').split(',') if x.strip()]
 @client.on(events.NewMessage(chats=channels))
 async def receive(event):
  chat=await event.get_chat()
  if not getattr(chat,'username',None) or not getattr(chat,'broadcast',False):return
  if abs(time.time()-event.date.timestamp())>=1500:return
  row=parse(event.raw_text,'@'+chat.username,event.id,event.date)
  if row:await asyncio.to_thread(push,row)
 await client.start()
 await client.get_entity('kpszsu')
 while client.is_connected():
  await asyncio.to_thread(push,{'heartbeat':True})
  await asyncio.sleep(60)
 raise ConnectionError('Disconnected')
if __name__=='__main__':
 if '--stdin' in sys.argv:
  for line in sys.stdin:
   x=json.loads(line);print(json.dumps(parse(x['text'],x['source'],x['id'],datetime.fromisoformat(x['reportedAt'])),ensure_ascii=False))
 else:asyncio.run(run())
