let disposeMap,wireObserver
function advert(key){
 const cfg=payload.config.ads,slot=cfg?.slots?.[key]
 if(!cfg?.enabled||!slot?.enabled)return ''
 const box=['article_inline','article_sidebar_sticky'].includes(key)
 let content=''
 const s=slot.sponsor
 if(s&&safe(s.url)!=='#'&&(/^(https:\/\/|media\/)/.test(s.image))){
 content='<a rel="sponsored noopener" target="_blank" href="'+safe(s.url)+'"><img width="'+(box?300:728)+'" height="'+(box?250:90)+'" alt="'+esc(s.alt||tr('Advertisement'))+'" src="'+esc(s.image)+'"></a>'
 }else if(cfg.provider==='adsense'&&/^ca-pub-\d+$/.test(cfg.adsenseClient)&&/^\d+$/.test(slot.slotId)){
 content='<ins class="adsbygoogle" style="display:block" data-ad-client="'+cfg.adsenseClient+'" data-ad-slot="'+slot.slotId+'" data-ad-format="auto" data-full-width-responsive="true"></ins>'
 }
 return content?'<div class="ad '+key+'"><small>'+tr('Advertisement')+'</small>'+content+'</div>':''
}
function mountAds(){
 if(window.prebuilding)return
 const units=document.querySelectorAll('ins.adsbygoogle:not([data-ad-status]):not([data-pending])')
 if(!units.length)return
 if(!document.querySelector('script[data-provider]')){
 const script=document.createElement('script');script.dataset.provider='adsense';script.async=true;script.crossOrigin='anonymous'
 script.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+payload.config.ads.adsenseClient;document.head.append(script)
 }
 for(const unit of units)if(unit.offsetWidth){unit.dataset.pending='true';(window.adsbygoogle=window.adsbygoogle||[]).push({})}
}
function newsroom(){
 const pool=latest.filter(x=>!['lead','left1','right1','left2','right2'].includes(x.position))
 function take(n,where){
 const list=pool.filter(where).slice(0,n)
 for(const s of list)pool.splice(pool.indexOf(s),1)
 return list
 }
 const picks=take(3,s=>s.slot==='pick')
 const defense=take(5,s=>['War in Ukraine','Defense'].includes(s.desk))
 const energy=take(4,s=>['Energy','Economy'].includes(s.desk))
 const focus=take(3,s=>['Diplomacy','Black Sea'].includes(s.desk)||s.kind===tr('Analysis'))
 const cards=list=>list.map(x=>card(x)).join('')
 const split=(c,title)=>{const list=take(4,x=>x.desk===c);return '<section>'+bar(tr(title),url(c))+card(list.shift())+rows(list)+'</section>'}
 const desks='<div class="deskduo">'+split('Kyiv','Kyiv')+split('Culture','Culture & Society')+'</div>'
 return radarShell()+bar(tr('Editors’ picks'),'#latest','Latest news')+'<div class="trio">'+cards(picks)+'</div>'+advert('home_mid_1')+
 bar(tr('War in Ukraine & Defense'),url('Defense'),tr('View all Defense'))+'<div class="defdesk">'+spread(defense.shift())+'<div>'+cards(defense)+'</div></div>'+
 bar(tr('Energy & Economy'),url('Economy'))+'<div class="quartet energy">'+cards(energy)+'</div>'+advert('home_mid_2')+
 '<section class="focusband"><div class="wrap">'+bar(tr('In focus & analysis'),url('Diplomacy'))+'<div class="trio">'+cards(focus)+'</div></div></section>'+desks
}
function enhance(s){
 updateSections()
 if(s){
 const paragraphs=main.querySelectorAll('.copy>p')
 if(paragraphs.length>=5){
 paragraphs[2].insertAdjacentHTML('afterend',advert('article_inline'))
 const side=advert('article_sidebar_sticky')
 if(side){main.classList.add('sponsored');main.insertAdjacentHTML('beforeend','<div class="stick">'+side+'</div>')}
 }
 main.querySelector('article').insertAdjacentHTML('afterend',advert('article_bottom'))
 }
 if(window.prebuilding)return
 mountAds()
 const root=main.querySelector('.radar')
 if(root){
 const start=()=>startRadar(root,payload.config.radarApiBase)
 if(root.classList.contains('expanded')||!window.IntersectionObserver)disposeMap=start()
 else {
 let radar,closed=false
 const observer=new IntersectionObserver(entries=>{if(!closed&&entries.some(e=>e.isIntersecting)){observer.disconnect();radar=start()}},{rootMargin:'200px'})
 observer.observe(root);disposeMap=()=>{closed=true;observer.disconnect();radar?.()}
 }
 }
}

// The daily edition also serves a separate copy of app.js.
Object.assign(dictionary,{Sport:['Spor','Спорт'],War:['Savaş','Війна']})
document.addEventListener('DOMContentLoaded',()=>{
 if(!sections.includes('Sport')){
  sections.push('Sport')
  if(document.querySelector('#uaToggle'))render(false)
 }
})
function updateSections(){
 const bar=document.querySelector('nav div'), toggle=el('uaToggle')
 if(toggle)toggle.textContent=toggle.textContent.replace(/\s*▾/,'')
 for(const root of [bar,menu]){
  for(const a of root.querySelectorAll('a')){
   const path=decodeURIComponent(a.getAttribute('href')||'').toLowerCase()
   if(path.endsWith('section/kyiv'))a.remove()
   if(/section\/war[ -]in[ -]ukraine$/.test(path))a.textContent=tr('War')
  }
 }
 const links=[...bar.querySelectorAll('a')]
 if(toggle&&links.length){
  const left=document.createElement('span'),right=document.createElement('span')
  left.append(...links.slice(0,5));right.append(...links.slice(5))
  bar.replaceChildren(left,toggle,right)
  bar.classList.add('sectionbar')
 }
 if(location.pathname.replace(/\/$/,'')==='/section/sport')sportPage()
}
function sportPage(){
 const page=main.querySelector('.page')
 if(!page)return
 page.classList.add('sp')
 const labels={
  12417:'Referee Maksym Kozyriatskyi ends his UPL career in Rivne',
  12415:'Voting opens for December’s UPL player and coach of the month',
  12412:'Obolon’s Oleh Slobodian sets league record with two quick penalties against Epitsentr',
  12410:'Veres takes player and coach awards in matchweek 16',
  12409:'Seven Premier League clubs learn their Ukrainian Cup quarter-final opponents',
  12408:'Matchweek 16 in numbers',
  12407:'Karpaty and Kryvbas draw for the first time in 14 years'
 }
 const fmt=d=>{const t=new Date(d+(d.length<11?'T12:00:00Z':''));const h=(Date.now()-t)/36e5;return h<24&&d.length>10?Math.max(1,Math.round(h))+'h':t.toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'Europe/Kyiv'})}
 const ph=['pitch','navy','crimson','gold','slate']
 const thumb=(x,i)=>x.img?'<img src="'+x.img+'" alt="" loading="lazy">':'<div class="sp-ph sp-ph-'+ph[i%ph.length]+'"><span>'+esc(x.badge)+'</span></div>'
 const card=(x,i,cls)=>'<a class="sp-card '+(cls||'')+'" href="'+x.url+'"'+(x.ext?' target="_blank" rel="noopener noreferrer"':'')+'>'+thumb(x,i)+'<b>'+esc(x.title)+'</b>'+(x.deck&&cls==='sp-lead'?'<p>'+esc(x.deck)+'</p>':'')+'<small><span>'+esc(x.tag)+'</span> · '+x.when+'</small></a>'
 const text=x=>'<a class="sp-text" href="'+x.url+'"'+(x.ext?' target="_blank" rel="noopener noreferrer"':'')+'><b>'+esc(x.title)+'</b><small><span>'+esc(x.tag)+'</span> · '+x.when+'</small></a>'
 const sub='<nav class="sp-sub"><a href="/section/sport" aria-current="page">Home</a><a href="#sp-football">Football</a><a href="#sp-upl">Ukrainian Premier League</a><a href="#sp-athletes">Athletes</a><a href="https://upl.ua/ua/tournaments/games" target="_blank" rel="noopener noreferrer">Scores &amp; Fixtures</a></nav>'
 page.innerHTML='<div class="sp-banner"><h1>SPORT</h1></div>'+sub+'<div class="sp-body"><p class="sp-loading">Loading sport news…</p></div>'
 const own=latest.filter(s=>s.desk==='Sport'||s.topicKey==='Sport').map(s=>({title:s.rawTitle||s.original?.title||'',deck:s.original?.deck||'',url:href(s),img:s.image?(s.image.src||s.image.url||s.image):null,tag:s.topic||'Sport',badge:'Sport',when:fmt(s.publishedAt)}))
 const done=data=>{
  const league=(data.league||[]).map(x=>({title:labels[x.id]||x.title,url:x.url,ext:true,tag:'Ukrainian Premier League',badge:'UPL',when:fmt(x.date),date:x.date}))
  const ath=(data.athletes||[]).map(x=>({title:x.title,url:x.url,ext:true,tag:'Ukraine Sport',badge:'UA Sport',when:fmt(x.date),date:x.date}))
  const mix=[];for(let i=0;i<Math.max(league.length,ath.length);i++){if(ath[i])mix.push(ath[i]);if(league[i])mix.push(league[i])}
  const all=[...own,...mix].filter(x=>typeof x.img==='string'||x.img==null)
  if(!all.length){page.querySelector('.sp-body').innerHTML='<p class="sp-loading">No sport stories right now.</p>';return}
  const take=n=>all.splice(0,n)
  const lead=take(1),mid=take(2),side=take(4),row=take(5),more=take(7)
  let h='<section class="sp-top">'+lead.map((x,i)=>card(x,i,'sp-lead')).join('')+'<div class="sp-mid">'+mid.map((x,i)=>card(x,i+1)).join('')+'</div><div class="sp-side">'+side.map(text).join('')+'</div></section>'
  if(row.length)h+='<section class="sp-row">'+row.map((x,i)=>card(x,i+3)).join('')+'</section>'
  if(more.length)h+='<h2 class="sp-h" id="sp-football">More sports news</h2><section class="sp-more">'+card(more[0],2,'sp-lead')+'<div class="sp-grid">'+more.slice(1).map((x,i)=>card(x,i+4)).join('')+'</div></section>'
  if(all.length)h+='<h2 class="sp-h">More news &amp; analysis</h2><section class="sp-list">'+all.map(text).join('')+'</section>'
  h+='<h2 class="sp-h" id="sp-upl">Things you need to know</h2><section class="sp-know">'
   +[['https://upl.ua/ua/tournaments/games','Ukrainian Premier League scores & fixtures','UPL','pitch'],['https://upl.ua/ua/news','Latest from the Ukrainian Premier League','UPL','navy'],['https://www.ukrinform.net/rubric-sports','Ukrainian athletes and teams abroad','UA Sport','crimson'],['https://t.me/thekyivfrontline','Get sport headlines on Telegram','Telegram','gold']]
     .map(([u,t,b,c])=>'<a class="sp-card" id="'+(b==='UA Sport'?'sp-athletes':'')+'" href="'+u+'" target="_blank" rel="noopener noreferrer"><div class="sp-ph sp-ph-'+c+'"><span>'+b+'</span></div><b>'+t+'</b></a>').join('')+'</section>'
  h+='<h2 class="sp-h">Find us here</h2><section class="sp-social"><a href="https://t.me/thekyivfrontline" target="_blank" rel="noopener noreferrer"><i class="tg"><svg viewBox="0 0 24 24"><path d="M21.8 4.2 2.9 11.4c-.8.3-.8.8-.1 1l4.6 1.4 1.8 5.6c.2.6.6.7 1 .4l2.6-2.1 4.8 3.5c.6.4 1.1.2 1.2-.6l2.8-14.2c.2-1-.4-1.5-1.2-1.2z"/></svg></i>Telegram</a><a href="https://x.com/kyivfrontline" target="_blank" rel="noopener noreferrer"><i class="x"><svg viewBox="0 0 24 24"><path d="M14.6 10.4 21.9 2h-1.7l-6.4 7.1L8.6 2H2.2l7.7 10.7L2.2 22h1.7l6.8-7.6 5.4 7.6h6.4z"/></svg></i>X</a><a href="/rss.xml"><i class="rss"><svg viewBox="0 0 24 24"><circle cx="6" cy="18" r="2"/><path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16" fill="none" stroke="#fff" stroke-width="2.4"/></svg></i>RSS</a></section>'
  h+='<div class="sp-findmore"><span>Find out more</span><a href="/about">About us</a><a href="/contact">Send a tip</a></div>'
  page.querySelector('.sp-body').innerHTML=h
 }
 fetch('/data/sport.json',{signal:AbortSignal.timeout(10000)}).then(r=>r.json()).then(done).catch(()=>done({}))
}

// Radar consistency: an oblast with an active drone/missile report is shown as under alert,
// even when the official alert feed is late. No AI: point-in-polygon on the oblast map.
;(()=>{
 if(window.__tkfAlertMerge)return;window.__tkfAlertMerge=true
 const nativeFetch=window.fetch.bind(window)
 let geo,threatCache={at:0,list:[]}
 const getGeo=()=>geo||(geo=nativeFetch('/data/geo/ukraine-oblasts.geojson').then(r=>r.json()).catch(()=>null))
 const getThreats=async base=>{
  if(Date.now()-threatCache.at<25000)return threatCache.list
  try{const j=await nativeFetch(base+'/api/threats',{cache:'no-store'}).then(r=>r.json());threatCache={at:Date.now(),list:(j.threats||[]).filter(t=>!t.expiresAt||Date.parse(t.expiresAt)>Date.now())}}catch{}
  return threatCache.list
 }
 const inRing=(x,y,ring)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const[xi,yi]=ring[i],[xj,yj]=ring[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c}
 const inGeom=(x,y,g)=>(g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[]).some(p=>inRing(x,y,p[0])&&!p.slice(1).some(h=>inRing(x,y,h)))
 const hotOblasts=async base=>{
  const[g,list]=await Promise.all([getGeo(),getThreats(base)])
  if(!g||!list.length)return[]
  const hit=new Set()
  for(const t of list)for(const f of g.features)if(typeof t.lon==='number'&&inGeom(t.lon,t.lat,f.geometry)){hit.add(f);break}
  return[...hit]
 }
 const slug=f=>f.properties.name_en.toLowerCase().replace(/ city$/,'').replace(/[^a-z]+/g,'-').replace(/-$/,'')
 window.fetch=async(input,init)=>{
  const res=await nativeFetch(input,init)
  try{
   const u=new URL(typeof input==='string'?input:input.url,location.href)
   const isAlerts=/\/api\/alerts$/.test(u.pathname),isThreatMap=/\/data\/threats\.json$/.test(u.pathname)
   if(!res.ok||!(isAlerts||isThreatMap))return res
   const base=u.origin===location.origin?location.origin:u.origin
   const data=await res.clone().json()
   const hot=await hotOblasts(base)
   if(!hot.length)return res
   if(isAlerts&&Array.isArray(data.regions)){
    for(const f of hot){const uid=String(f.properties.uid);const r=data.regions.find(x=>String(x.uid)===uid);if(r){if(r.status!=='full')r.status='full'}else data.regions.push({uid,status:'full'})}
   }
   if(isThreatMap&&data.regions){
    for(const f of hot){const k=slug(f);const r=data.regions[k];if(r)r.alert_active=true}
   }
   return new Response(JSON.stringify(data),{status:res.status,headers:{'Content-Type':'application/json'}})
  }catch{return res}
 }
})()
