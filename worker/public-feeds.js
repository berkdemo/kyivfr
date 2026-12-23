// Read-only mirror for the static edition. Never forward client input or credentials.
const site='https://thekyivfrontline.com'
const awsThreats='http://ec2-18-196-80-3.eu-central-1.compute.amazonaws.com/api/threats'
const routes={'/api/alerts':15,'/data/threats.json':15,'/data/power.json':120,'/api/threats':15}
export default {async fetch(req,env,ctx){
 const {origin,pathname}=new URL(req.url)
 if(req.method!=='GET'||!Object.hasOwn(routes,pathname))return new Response(null,{status:404})
 const caller=req.headers.get('Origin')||site
 const headers={Vary:'Origin','Access-Control-Allow-Origin':caller,'Cache-Control':'no-store'}
 if(![site,'https://thekyivfrontline.com','https://www.thekyivfrontline.com'].includes(caller))return new Response(null,{status:403})
 let stage=1
 try{
 const r=pathname==='/api/threats'?await fetch(awsThreats,{headers:{Accept:'application/json'}}):await (pathname==='/data/power.json'?env.POWER:env.ALERTS).fetch(new Request('https://thekyivfrontline.com'+pathname))
 if(!r.ok)return Response.json({error:'Upstream',status:r.status},{status:503,headers})
 stage=2;const body=await r.json();stage=3
 const age=Date.now()-Date.parse(body?.updatedAt||body?.updated_at)
 if(pathname==='/api/threats'){if(!Array.isArray(body?.threats)||!(Math.abs(Date.now()-Date.parse(body.updatedAt))<90000))return Response.json({error:'Stale or missing'},{status:503,headers});return Response.json(body,{headers:{...headers,'Cache-Control':'public, max-age=15'}})}
 if(body?.demo||!body?.regions||!Object.keys(body.regions).length||!(age>=-30000&&age<(pathname==='/data/power.json'?86400000:90000)))return Response.json({error:'Stale or missing',age},{status:503,headers})
 const response=Response.json(body,{headers:{...headers,'Cache-Control':'public, max-age='+routes[pathname]}})
 return response
 }catch(e){return Response.json({error:e.name,stage,reason:['fetch failed','Illegal invocation','Invalid URL','Cannot read properties','not a function','Network connection','Service binding','not allowed','loop','redirect','Failed to fetch'].find(x=>e.message.includes(x))},{status:503,headers})}
}}
