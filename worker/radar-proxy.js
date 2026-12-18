const ids='3 4 5 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31'.split(' ')
const types=['shahed','cruise_missile','ballistic','kab','recon_uav']
export function normalize(data,now=Date.now()){
 if(!Array.isArray(data.alerts))throw Error('Missing alerts')
 const regions=ids.map(uid=>({uid,status:'safe',raions:[],alerts:[]}))
 for(const a of data.alerts){
 if(a.finished_at)continue
 const uid=String(a.location_oblast_uid||a.location_uid)
 const r=regions.find(x=>x.uid===uid)
 if(!r||!a.location_type||!a.alert_type||!Number.isFinite(Date.parse(a.started_at)))throw Error('Invalid alert')
 const full=String(a.location_uid)===uid&&a.alert_type==='air_raid'
 const district=String(a.location_uid)!==uid?(a.location_raion||a.location_title):null
 const status=a.occupied===true?'occupied':full?'full':'partial'
 const rank={safe:0,occupied:1,partial:2,full:3}
 if(rank[status]>rank[r.status]||status===r.status&&Date.parse(a.started_at)<Date.parse(r.startedAt))Object.assign(r,{status,alertType:a.alert_type,startedAt:a.started_at})
 if(district&&!r.raions.includes(district))r.raions.push(district)
 r.alerts.push({alertType:a.alert_type,startedAt:a.started_at,area:a.location_title||'',district})
 }
 return {updatedAt:new Date(now).toISOString(),source:'alerts.in.ua',regions}
}
export function validate(t,now){
 const start=Date.parse(t.reportedAt),end=t.expiresAt?Date.parse(t.expiresAt):start+1500000
 if(!types.includes(t.type)||!Number.isFinite(start)||!Number.isFinite(end)||start>now+30000||end<=now||end>start+1500000||!Number.isFinite(t.lon)||!Number.isFinite(t.lat)||t.lon<22||t.lon>41||t.lat<44||t.lat>53||t.bearing!=null&&(!Number.isFinite(t.bearing)||t.bearing<0||t.bearing>=360)||!/^[\w-]{1,96}$/.test(t.id||'')||!/^@[a-zA-Z0-9_]{5,32}$/.test(t.source)||typeof t.location!=='string'||!t.location.trim()||t.location.length>150)throw Error('Invalid observation')
 return {id:t.id,type:t.type,lon:t.lon,lat:t.lat,location:t.location,bearing:t.bearing??null,source:t.source,reportedAt:new Date(start).toISOString(),expiresAt:new Date(end).toISOString()}
}
export default {async fetch(req,env,ctx){
 const url=new URL(req.url),origin=req.headers.get('Origin')
 if(origin&&!(env.ALLOWED_ORIGIN||'').split(',').map(x=>x.trim()).includes(origin))return new Response(null,{status:403})
 const headers={'Cache-Control':'no-store','Vary':'Origin',...(origin?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, OPTIONS'}:{})}
 const json=(x,status=200)=>Response.json(x,{status,headers})
 if(req.method==='OPTIONS')return new Response(null,{headers,status:204})
 try{
 if(url.pathname==='/api/alerts'&&req.method==='GET'){
 if(!env.ALERTS_API_TOKEN)return json({error:'not configured'},503)
 const cache=caches.default,key=url.origin+'/cached-alerts-v1'
 const cached=await cache.match(key)
 if(cached)return json(await cached.json())
 const upstream=await fetch('https://api.alerts.in.ua/v1/alerts/active.json',{headers:{Authorization:'Bearer '+env.ALERTS_API_TOKEN,Accept:'application/json'},signal:AbortSignal.timeout(9000)})
 if(!upstream.ok)throw Error()
 const result=normalize(await upstream.json())
 ctx.waitUntil(cache.put(key,Response.json(result,{headers:{'Cache-Control':'public,max-age=15'}})))
 return json(result)
 }
 if(url.pathname!=='/api/threats')return json({error:'not found'},404)
 if(req.method==='POST'){
 if(!env.INGEST_SECRET||req.headers.get('INGEST_SECRET')!==env.INGEST_SECRET)return json({error:'denied'},403)
 const raw=await req.text()
 if(raw.length>4096)return json({error:'too large'},413)
 let item
 try{item=JSON.parse(raw);if(item.heartbeat===true){await env.THREATS.put('heartbeat',String(Date.now()),{expirationTtl:180});return json({ok:true})}
 item=validate(item,Date.now())}catch{return json({error:'bad observation'},400)}
 await env.THREATS.put('report:'+item.id,JSON.stringify(item),{expirationTtl:Math.max(60,Math.ceil((Date.parse(item.expiresAt)-Date.now())/1000))})
 return json({ok:true},201)
 }
 if(req.method!=='GET')return json({error:'method'},405)
 const heartbeat=Number(await env.THREATS.get('heartbeat'))
 if(!heartbeat||Date.now()-heartbeat>150000)return json({error:'listener offline'},503)
 const list=await env.THREATS.list({prefix:'report:',limit:100})
 const values=list.keys.length?await env.THREATS.get(list.keys.map(x=>x.name),{type:'json'}):new Map()
 const threats=[...values.values()].filter(x=>x&&Date.parse(x.expiresAt)>Date.now()).sort((a,b)=>Date.parse(b.reportedAt)-Date.parse(a.reportedAt))
 return json({updatedAt:new Date().toISOString(),threats,truncated:!list.list_complete})
 }catch{return json({error:'provider unavailable'},503)}
}}
