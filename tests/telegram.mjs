import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import {telegram,parse} from '../worker.mjs'
const db=new DatabaseSync(':memory:')
const DB={prepare(q){return {args:[],bind(...a){this.args=a;return this},run(){db.prepare(q).run(...this.args)}}},batch(list){list.forEach(x=>x.run())}}
const env={DB,TELEGRAM_CHANNEL:'@testdesk',TELEGRAM_SECRET:crypto.randomUUID()}
async function post(secret,username='testdesk',text='First',kind='channel_post'){
 const body=JSON.stringify({[kind]:{chat:{type:'channel',username},date:Math.floor(Date.now()/1000),message_id:5,text}})
 return (await telegram(new Request('https://example.org/api/telegram',{method:'POST',headers:{'X-Telegram-Bot-Api-Secret-Token':secret},body}),env)).status
}
assert.equal(await post('invalid'),403)
assert.equal(await post(env.TELEGRAM_SECRET,'wrongchannel'),204)
assert.equal(db.prepare("SELECT count(*) n FROM sqlite_master WHERE name='telegram'").get().n,0)
assert.equal(await post(env.TELEGRAM_SECRET),204)
await post(env.TELEGRAM_SECRET)
await post(env.TELEGRAM_SECRET,'testdesk','Revised','edited_channel_post')
assert.deepEqual(db.prepare('SELECT title FROM telegram').all().map(x=>x.title),['Revised'])
assert.throws(()=>parse('<item><title>Test</title><link>javascript:alert(1)</link><pubDate>2026-01-01</pubDate></item>','en'))
console.log('Webhook auth, channel filtering, deduplication, edits and RSS URL safety passed')
