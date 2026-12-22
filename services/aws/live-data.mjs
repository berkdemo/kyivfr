// Radar, alert, wire and article routes, moved as is from the kyivfr-live-data Worker.
const kyiv=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Kyiv",dateStyle:"short",timeStyle:"medium",hour12:false}).format(new Date());
async function read(url,ttl){
 const r=await fetch(url,{headers:{Accept:'application/json'},cf:{cacheEverything:true,cacheTtlByStatus:{'200':ttl,'400-599':0}},signal:AbortSignal.timeout(6700)});
 if(!r.ok)throw Error('HTTP '+r.status);return r.json()
}
async function power(){
 const now=new Date().toISOString(),date=kyiv().slice(0,10),regions={};
 await Promise.allSettled([['kyiv',25,902],['dnipro',3,301]].map(async ([city,region,dso])=>{
 const url='https://app.yasno.ua/api/blackout-service/public/shutdowns/regions/'+region+'/dsos/'+dso+'/planned-outages';
 const data=await read(url,60),queues={}; let updated_at='';
 for(const [id,g] of Object.entries(data)){
 const d=g.today;
 if(!/^\d+\.\d+$/.test(id)||d?.date?.slice(0,10)!==date||d.status!=='ScheduleApplies'||!Array.isArray(d.slots)||!Number.isFinite(Date.parse(g.updatedOn)))continue;
 const cells=Array.from({length:48},(_,i)=>{
 const slots=d.slots.filter(s=>s.start<i*30+30&&s.end>i*30);
 if(!slots.length||slots[0].start>i*30||slots.at(-1).end<i*30+30)return null;
 const type=slots.length===1?slots[0].type:'Possible';
 const state=({Definite:'off',NotPlanned:'on',Possible:'possible'})[type];return state?{state}:null});
 if(cells.every(Boolean)){queues[id]=cells;updated_at=[updated_at,new Date(g.updatedOn).toISOString()].sort().pop()}
 }
 if(updated_at)regions[city]={queues,date,updated_at,operator:'YASNO · '+(city==='kyiv'?'DTEK Kyiv':'DTEK Dnipro')+' · Planned schedule',mode:'scheduled',source_url:url}
 }));
 return {updated_at:now,regions}
}

const areas=[["4","vinnytsia-oblast","Вінницька область"],["8","volyn-oblast","Волинська область"],["9","dnipropetrovsk-oblast","Дніпропетровська область"],["28","donetsk-oblast","Донецька область"],["10","zhytomyr-oblast","Житомирська область"],["11","zakarpattia-oblast","Закарпатська область"],["12","zaporizhzhia-oblast","Запорізька область"],["13","ivano-frankivsk-oblast","Івано-Франківська область"],["14","kyiv-oblast","Київська область"],["15","kirovohrad-oblast","Кіровоградська область"],["16","luhansk-oblast","Луганська область"],["27","lviv-oblast","Львівська область"],["17","mykolaiv-oblast","Миколаївська область"],["18","odesa-oblast","Одеська область"],["19","poltava-oblast","Полтавська область"],["5","rivne-oblast","Рівненська область"],["20","sumy-oblast","Сумська область"],["21","ternopil-oblast","Тернопільська область"],["22","kharkiv-oblast","Харківська область"],["23","kherson-oblast","Херсонська область"],["3","khmelnytskyi-oblast","Хмельницька область"],["24","cherkasy-oblast","Черкаська область"],["26","chernivtsi-oblast","Чернівецька область"],["25","chernihiv-oblast","Чернігівська область"],["31","kyiv","м. Київ"]];
async function alerts(hub){
 const d=await read("https://ubilling.net.ua/aerialalerts/",15);
 const wall=s=>Date.parse(s.replace(" ","T")+"Z");
 const age=wall(kyiv())-wall(d.cachedat);
 if(!Number.isFinite(age)||age < -10000||age>75000)throw Error('stale');
 const updatedAt=new Date(Date.now()-Math.max(0,age)).toISOString(),regions=[],rows={};
 for(const [uid,key,name] of areas){
 const active=d.states?.[name]?.alertnow;
 if(typeof active!=='boolean')continue;
 regions.push({uid,status:active?'full':'safe'});
 rows[key]={alert_active:active,updated_at:updatedAt,threat_level:'Regional alert',summary_en:'uBilling · Regional status only. Follow official warnings and local sirens.',summary_ua:'uBilling · Дані на рівні регіону. Стежте за офіційними сповіщеннями та сиренами.'}
 }
 if(!regions.length)throw Error('empty');
 return hub?{updated_at:updatedAt,regions:rows}:{source:'uBilling',updatedAt,regions}
}
const plain=s=>s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim().slice(0,230);
async function wire(tg){
 const url=tg?'https://t.me/s/thekyivfrontline':'https://www.ukrinform.net/rss/block-lastnews';
 const r=await fetch(url,{signal:AbortSignal.timeout(8000),cf:{cacheEverything:true,cacheTtl:600}});
 if(!r.ok)throw Error('upstream '+r.status);
 const raw=await r.text(),items=[];
 for(const part of raw.split(tg?/data-post="thekyivfrontline\//i:/<item>/i).slice(1)){
 const link=tg?'https://t.me/thekyivfrontline/'+part.match(/^\d+/)?.[0]:part.match(/<link>([^<]+)<\/link>/i)?.[1];
 const title=plain((tg?part.match(/class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/)?.[1]?.split(/<br\s*\/?>/i)[0]:part.match(/<title>([\s\S]*?)<\/title>/)?.[1])||'');
 const ts=Date.parse(tg?part.match(/<time[^>]+datetime="([^"]+)"/)?.[1]:part.match(/<pubDate>([^<]+)/i)?.[1]);
 if(!/^https:\/\/(?:www\.ukrinform\.net\/|t\.me\/thekyivfrontline\/\d+$)/.test(link)||title.length<10||!Number.isFinite(ts)||ts>Date.now()+60000||items.some(x=>x.title===title))continue;
 items.push({title,link,date:new Date(ts).toISOString()})
 }
 return items.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,12)
}
async function refresh(env){
 await Promise.all(['tg','en'].map(async key=>{
 let value=key==='power'?await power():await wire(key==='tg');
 if(key==='power'?Object.keys(value.regions).length:value.length)await env.FEEDS.put(key,JSON.stringify(value),{expirationTtl:key==='power'?3600:259200});
 }))
}
async function loadWire(env,key){
 const items=await env.FEEDS.get(key,'json')||await wire(key==='tg').catch(()=>[]);
 return items.filter(i=>Date.now()-Date.parse(i.date)<3*86400000)
}

const channels=['KyivCityOfficial','air_alert_ua','kyivoda','dsns_telegram','dnipropetrovskaODA','odeskaODA','monitoring_zaxid','kpszsu'];
async function bulletin(id){
 const r=await fetch('https://t.me/s/'+id,{signal:AbortSignal.timeout(6000),cf:{cacheEverything:true,cacheTtl:60}});
 if(!r.ok)throw Error();
 const parts=(await r.text()).split(/data-post="/).slice(1);
 if(!parts.length)throw Error();
 let rows=[];
 for(const p of parts){
 const post=p.split('"')[0];
 if(!post.toLowerCase().startsWith(id.toLowerCase()+'/')||!/^\d+$/.test(post.split('/')[1]))continue;
 const title=plain(p.match(/class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/)?.[1]||'');
 const ts=Date.parse(p.match(/<time[^>]+datetime="([^"]+)"/)?.[1]);
 if(!Number.isFinite(ts)||ts>Date.now()||Date.now()-ts>3600000||!/повітрян\p{L}*\s+тривог|укритт|відбій тривоги/iu.test(title))continue;
 rows.push({post,ts})
 }
 return rows.sort((a,b)=>b.ts-a.ts).slice(0,3)
}
async function civil(){
 const settled=await Promise.allSettled(channels.map(bulletin));
 return channels.map((id,i)=>({id,posts:settled[i].value??null}))
}

export default {async scheduled(e,env){await refresh(env)},async fetch(req,env){
 const u=new URL(req.url),path=u.pathname;
 const json=x=>Response.json(x,{headers:{'Cache-Control':'no-store'}});
 if(path.startsWith('/article/')){
 const slug=path.slice(9).replace(/\/$/,'');
 const missing=()=>new Response('Article not found',{status:404});
 if(!/^[a-zA-Z0-9_-]+$/.test(slug))return missing();
 const feed=await fetch(u.origin+'/data/stories.json');
 if(!feed.ok)return new Response('Feed unavailable',{status:503});
 const story=(await feed.json()).find(s=>s.id===slug||String(s.legacyId??'')===slug);
 if(!story)return missing();
 const page=await fetch(u.origin+'/');
 if(!page.ok)return page;
 const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const lang=['tr','uk'].includes(u.searchParams.get('lang'))?u.searchParams.get('lang'):'en';
 const v=story.translations[lang]||story.translations.en;
 const title=esc(v.title),deck=esc(v.deck),base='https://thekyivfrontline.com',canonical=base+'/article/'+story.id+(lang==='en'?'':'?lang='+lang);
 const meta='<title>'+title+' | The Kyiv Frontline</title><link data-seo rel="canonical" href="'+esc(canonical)+'"><meta data-seo property="og:type" content="article"><meta data-seo property="og:url" content="'+esc(canonical)+'"><meta data-seo property="og:title" content="'+title+'"><meta data-seo name="description" content="'+deck+'"><meta data-seo property="og:description" content="'+deck+'"><meta data-seo property="og:image" content="'+esc(new URL(story.image||'/media/fallback.webp',base).href)+'">';
 const body='<main tabindex="-1"><div class="page"><article><h1>'+title+'</h1><p class="deck">'+deck+'</p><div class="copy">'+v.body.map(x=>'<p>'+esc(x.heading||x)+'</p>').join('')+'</div><a href="'+esc(story.source.url)+'">'+esc(story.source.name)+' ↗</a></article></div></main>';
 const html=(await page.text()).replace(/<html[^>]*>/i,'$&<head><base href="/">').replace(/(src|href)="(?![a-z]+:|\/|#)/gi,'$1="/').replace(/<title>[^<]*<\/title>/i,()=>meta).replace(/<main\b[^>]*>[\s\S]*?<\/main>/i,()=>body);
 return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'}})
}
if(path==='/api/civil-notices')return json(await civil());
const edits={"/app.js":[["    newsroom()","    '<section id=\"tkf-wire\" style=\"border-top:3px solid currentColor;padding:18px 0;margin:24px 0\" hidden></section>'+newsroom()"],["  hub.mount(v);","  hub.mount(v);tkfWire();"],["\nstart();","\nasync function tkfWire(){\n const root=document.getElementById('tkf-wire');\n if(!root||document.hidden)return;\n try{\n const r=await fetch('/data/wire.json',{signal:AbortSignal.timeout(12000)});\n if(!r.ok)return;\n const data=await r.json(),idx=lang==='uk'?1:lang==='tr'?2:0;\n const list=(key,label)=>data[key]?.length?'<div><h3 style=\"font:700 13px system-ui;letter-spacing:.08em;text-transform:uppercase;margin:0 0 10px\">'+label+'</h3>'+data[key].slice(0,5).map(x=>'<a target=\"_blank\" rel=\"noopener noreferrer\" href=\"'+safe(x.link)+'\" style=\"display:block;padding:10px 0;border-top:1px solid #8885;font-size:17px;line-height:1.35\"><time style=\"font:600 12px system-ui;color:inherit;opacity:.72;margin-right:9px\">'+esc(new Date(x.date).toLocaleString(\"en-GB\",{day:\"numeric\",month:\"short\",hour:\"2-digit\",minute:\"2-digit\",timeZone:\"Europe/Kyiv\"}))+'</time>'+esc(x.title)+' ↗</a>').join('')+'</div>':'';\n const en=list('en','Ukrinform · EN'),uk=list('tg','The Kyiv Frontline · Telegram · UA');\n if(!en&&!uk){root.hidden=true;return}\n root.innerHTML='<h2 style=\"margin:0 0 16px\">'+['News updates','Оновлення новин','Haber akışı'][idx]+' <small style=\"font:12px system-ui\">'+['Kyiv time','Київський час','Kyiv saati'][idx]+'</small></h2><div style=\"display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:26px\">'+(idx===1?uk+en:en+uk)+'</div>';\n root.hidden=false\n }catch{}\n}\nsetInterval(tkfWire,1800000);\ndocument.addEventListener('visibilitychange',tkfWire);\nstart();"],["payload.config.siteUrl.replace(/\\/$/, \"\")","\"https://thekyivfrontline.com\""]],"/radar-core.js":[["function drawCivilPins(){","function drawCivilPins(){return;"],["String(base || \"\")","String(base || location.origin)"],["regional?null:get(\"threats\")","get(\"threats\")"],["l(\"Reports unavailable\", \"Raporlar alınamadı\", \"Немає повідомлень\")","l(\"uBilling · Regional alerts only · Follow official warnings\", \"uBilling · Bölgesel alarm · Resmî uyarıları izleyin\", \"uBilling · Лише регіональні тривоги · Стежте за офіційними сповіщеннями\")"],["No active alert","No regional alert reported"],["full:'Air raid alert'","full:'Regional air alert'"],["setInterval(poll, 15000)","setInterval(poll, 30000)"],["const style = q(\"select\"),","if(!embedded){\nconst btn=document.createElement('button'),dlg=document.createElement('dialog');\nbtn.textContent='TG';btn.setAttribute('aria-label',l('Telegram notices','Telegram duyuruları','Сповіщення Telegram'));\nbtn.title=btn.getAttribute('aria-label');btn.style.fontSize='13px';\nq('.zoomkeys').append(btn);\ndlg.style.cssText='margin:auto;background:#111b2a;color:white;border:1px solid #456;border-radius:15px;width:min(430px,92vw);padding:20px;max-height:80vh;overflow:auto;font:15px/1.5 system-ui';\nconst closeBtn=document.createElement('button'),box=document.createElement('div');\ncloseBtn.textContent='×';closeBtn.style.cssText='float:right;color:white;font-size:26px;background:none;border:none;cursor:pointer';\nconst h=document.createElement('strong');h.textContent=btn.title;\nconst info=document.createElement('p');info.textContent=l('Recent public notices · Kyiv time. Not a current alarm status. Follow official warnings.','Son duyurular · Kyiv saati. Güncel alarm durumu için resmî uyarıları izleyin.','Останні повідомлення · Київський час. Не статус тривоги. Стежте за офіційними сповіщеннями.');\ndlg.append(closeBtn,h,info,box);document.body.append(dlg);\nlet busyTG=false;\nasync function updateTG(){\nif(!dlg.open||document.hidden||busyTG)return;\nbusyTG=true;\ntry{\nconst r=await fetch('/api/civil-notices',{signal:AbortSignal.timeout(9500)});if(!r.ok)throw Error();\nconst data=await r.json();box.replaceChildren();\nfor(const {id,posts} of data){\nconst row=document.createElement('div');row.style.cssText='border-top:1px solid #384459;padding:10px 0';\nfunction link(txt,url){const a=document.createElement('a');a.href='https://t.me/'+url;a.target='_blank';a.rel='noopener noreferrer';a.style.cssText='display:inline-block;color:#93dcff;margin-right:12px;text-decoration:underline';a.textContent=txt;row.append(a)}\nlink('@'+id,id);row.append(document.createElement('br'));\nconst recent=posts?.filter(p=>Date.now()-p.ts<3600000);\nif(!recent?.length)row.append(posts?l('No matching posts in the last hour','Son saatte eşleşen duyuru yok','Немає відповідних дописів за годину'):l('Unavailable','Veri yok','Недоступно'));\nelse for(const p of recent)link(new Date(p.ts).toLocaleTimeString('en-GB',{timeZone:'Europe/Kyiv',hour:'2-digit',minute:'2-digit'})+' ↗',p.post);\nbox.append(row)\n}\n}catch{box.textContent=l('Unavailable','Veri yok','Недоступно')}finally{busyTG=false}\n}\non(btn,'click',()=>{box.textContent='…';dlg.showModal();updateTG()});on(closeBtn,'click',()=>dlg.close());\nconst timerTG=setInterval(updateTG,60000);on(document,'visibilitychange',updateTG);abort.signal.addEventListener('abort',()=>{clearInterval(timerTG);dlg.remove();btn.remove()})\n}\nconst style = q(\"select\"),"],["function paint() {","const civilPins=new Map();\n function drawCivilPins(){\n const current=new Set();\n if(alertsAt && Date.now()-alertsAt<90000 && cursor==null){\n for(const area of areas){\n if(!['full','partial'].includes(state(area).status)||!Number.isFinite(area.lon)||!Number.isFinite(area.lat))continue;\n current.add(area.uid);\n if(!civilPins.has(area.uid)){\n const pin=document.createElement('div');\n pin.className='tkf-civil-alarm';\n pin.setAttribute('role','img');\n pin.style.cssText='pointer-events:none;z-index:3;width:clamp(16px,2vw,26px);height:clamp(16px,2vw,26px);filter:drop-shadow(0 2px 3px #0009)';\n pin.innerHTML='<svg viewBox=\"0 0 32 32\" width=\"100%\" height=\"100%\" aria-hidden=\"true\"><path d=\"M14 4Q16 1 18 4L30 26Q31 29 28 29H4Q1 29 2 26Z\" fill=\"#ffda67\" stroke=\"#271c10\" stroke-width=\"2\"/><path d=\"M16 11v7\" stroke=\"#241908\" stroke-width=\"3.6\" stroke-linecap=\"round\"/><circle cx=\"16\" cy=\"23\" r=\"2\" fill=\"#241908\"/></svg>';\n pin.setAttribute('aria-label',l(area.name_en+' · Regional alert',area.name_tr+' · Bölgesel alarm',area.name_uk+' · Повітряна тривога'));\n civilPins.set(area.uid,marker(pin,[area.lon,area.lat]));\n }\n }}\n for(const [id,m] of civilPins)if(!current.has(id)){m.remove();civilPins.delete(id)}\n }\n function paint() {\n drawCivilPins();"],["uBilling · Regional alerts only · Follow official warnings","⚠ Regional alert · uBilling · Follow official warnings"],["uBilling · Bölgesel alarm · Resmî uyarıları izleyin","⚠ Bölgesel alarm · uBilling · Resmî uyarıları izleyin"],["uBilling · Лише регіональні тривоги · Стежте за офіційними сповіщеннями","⚠ Тривога в регіоні · uBilling · Стежте за офіційними сповіщеннями"]],"/hub.js":[["t = results[0] || t;","t = results[0] || null;"],["< 15","< 1.5"],["Math.floor((Date.now() - Date.parse(t)) / 60000)","(Date.now() - Date.parse(t)) / 60000"],["age(t) +","Math.floor(age(t)) +"],["l(\"Alert lifted\", \"Відбій\", \"Alarm sona erdi\")","l(\"No regional alert reported\", \"Немає повідомлень про тривогу\", \"Bölgesel alarm bildirilmedi\")"],["timer = setInterval(() => {","setInterval(()=>{if(t && age(t.updated_at)>=1.5){t=null;update()}},1000);timer = setInterval(() => {"],["if (summaries && t && !t.demo) {","if(!t||age(t.updated_at)>=1.5){\n if(summaries){summaries.hidden=true;summaries.replaceChildren()}\n document.querySelectorAll('.alertpin').forEach(n=>n.remove());\n const badge=document.querySelector('.regionstatus');\n if(badge)badge.textContent=l('Regional alerts unavailable','Немає даних про тривоги','Alarm verisi yok')\n }\n if (summaries && t && !t.demo && age(t.updated_at)<1.5) {"],["t = results[0] || null;","t = results[0] && age(results[0].updated_at)<1.5 ? results[0] : null;"],["p && age(p.updated_at) < 1440 ? mode(p.national_status) : \"—\"","(()=>{const dayKey=new Date().toLocaleDateString(\"sv-SE\",{timeZone:\"Europe/Kyiv\"}), rows=Object.values(p?.regions||{}).filter(r=>r.date===dayKey&&r.queues&&Object.keys(r.queues).length);if(!rows.length||age(p.updated_at)>60)return \"—\";const n=rows.filter(r=>r.mode===\"scheduled\").length;return l(n+\" of \"+rows.length+\" areas\",n+\" з \"+rows.length+\" регіонів\",rows.length+\" bölgeden \"+n+\" tanesi\")})()"]]};
 if(Object.hasOwn(edits,path)){
 let orig=await fetch(u.origin+path);if(path==='/radar-core.js'){try{const g=await fetch('https://raw.githubusercontent.com/berkdemo/kyivfr/1bbacb8a13ff6d5306d3df0e1bbb97d96140cd79/radar-core.js',{cf:{cacheEverything:true,cacheTtl:600}});if(g.ok&&(await g.clone().text()).includes('kf-radar-basemap-v3'))orig=g}catch{}}
 if(!orig.ok)return orig;
 let js=await orig.text();
 for(const [a,b] of edits[path])js=js.replaceAll(a,()=>b);
 if(path==='/radar-core.js')js+="\ntry{document.head.append(Object.assign(document.createElement('style'),{textContent:\".fieldmap .contact{--c:#ffb020;width:34px;height:34px;border:0;background:radial-gradient(circle,color-mix(in srgb,var(--c) 38%,transparent) 0,transparent 68%);border-radius:50%;cursor:pointer;padding:0;display:grid;place-items:center}.fieldmap .contact[data-type=recon_uav]{--c:#7dd3fc}.fieldmap .contact[data-type=cruise_missile]{--c:#ff6b6b}.fieldmap .contact[data-type=ballistic]{--c:#ff3b5c}.fieldmap .contact[data-type=kab]{--c:#c084fc}.fieldmap .contact svg{width:21px;height:21px;fill:var(--c);stroke:#05080d;stroke-width:1;stroke-linejoin:round;filter:drop-shadow(0 0 5px var(--c))}.fieldmap .contact.confirmed{animation:kfpulse 2s ease-out infinite}@keyframes kfpulse{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--c) 55%,transparent)}100%{box-shadow:0 0 0 16px transparent}}.fieldmap .maplibregl-popup h3 .dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:8px;vertical-align:1px}.fieldmap .maplibregl-popup p{margin:4px 0;color:#dbe4ef}.fieldmap .maplibregl-popup p span{color:#8a97a8}\"}))}catch{}\n";if(path==='/radar-core.js')js="try{if(!localStorage.getItem('kf-radar-dark-default-1')){localStorage.setItem('kf-radar-basemap-v2','dark');localStorage.setItem('kf-radar-dark-default-1','1')}}catch{}\n"+js;
 return new Response(js,{headers:{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'public,max-age=120'}})
 }
 if(path==='/data/power.json'){
 const live=await power();
 if(Object.keys(live.regions).length<2){
 const prev=await env.FEEDS.get('power','json').catch(()=>null);
 if(prev&&Date.now()-Date.parse(prev.updated_at)<1800000)for(const [k,v] of Object.entries(prev.regions))if(v.date===kyiv().slice(0,10)&&!live.regions[k])live.regions[k]=v
 }
 return json(live)
 }
if(path==='/api/alerts'||path==='/data/threats.json'){
 try{return json(await alerts(path.startsWith('/data')))}catch(e){return json({updated_at:new Date(0).toISOString(),regions:{},unavailable:true,reason:e.message.slice(0,30)})}}
 if(path==='/data/wire.json'){const [tg,en]=await Promise.all(['tg','en'].map(k=>loadWire(env,k)));return json({en,tg})}

 if(path==='/data/power.json')return json(await power());
 if(/^\/ukraine(?:\/[^/]*)?\/?$/.test(path)||path==='/radar'||path==='/radar/'){
 const page=await fetch(u.origin+'/');
 if(!page.ok)return page;
 const html=(await page.text()).replace(/<html[^>]*>/i,'$&<head><base href="/">').replace(/(src|href)="(?![a-z]+:|\/|#)/gi,'$1="/');
 return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})
 }
 return new Response('Unavailable',{status:404})
}}
