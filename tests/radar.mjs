import assert from 'node:assert/strict'
import worker,{normalize,validate} from '../worker/radar-proxy.js'
const now=Date.now(),stamp=new Date(now).toISOString()
const alert={location_uid:31,location_type:'city',alert_type:'air_raid',started_at:stamp}
const {regions}=normalize({alerts:[alert,{...alert,location_oblast_uid:19,location_uid:555,location_title:'Example'}]})
assert.equal(regions.length,27)
assert.equal(regions.find(r=>r.uid==='31').status,'full')
assert.equal(regions.find(r=>r.uid==='19').status,'partial')
assert.throws(()=>normalize({alerts:[{}]}))
const sample={id:'sample',type:'kab',lon:31,lat:49,reportedAt:stamp,source:'@example',location:'Example'}
assert.equal(Date.parse(validate(sample,now).expiresAt),now+1500000)
assert.throws(()=>validate(sample,now+1500001))
const send=(headers={},method='GET')=>worker.fetch(new Request('https://example.org/api/threats',{headers,method}),{INGEST_SECRET:'test'})
assert.equal((await send({Origin:'https://invalid.example'})).status,403)
assert.equal((await send({},'POST')).status,403)
console.log('Radar validation passed')
