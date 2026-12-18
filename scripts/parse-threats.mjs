import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {validate} from '../worker/radar-proxy.js'
const parsed=spawnSync('python3',['scripts/telegram-threat-listener.py','--stdin'],{input:readFileSync(0),encoding:'utf8'})
if(parsed.status!==0)throw Error(parsed.stderr)
for(const s of parsed.stdout.trim().split('\n').filter(Boolean)){
 const record=JSON.parse(s)
 if(!record)continue
 const item=validate(record,Date.now())
 if(!process.argv.includes('--send'))console.log(JSON.stringify(item))
 else{
 const base=new URL('/api/threats',process.env.RADAR_API_BASE)
 if(base.protocol!=='https:'||!process.env.INGEST_SECRET)throw Error('Missing configuration')
 const res=await fetch(base,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',INGEST_SECRET:process.env.INGEST_SECRET},body:JSON.stringify(item)})
 if(!res.ok)throw Error('Ingest '+res.status)
 }
}
