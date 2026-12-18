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
 const l=(en,tr,uk)=>lang==='uk'?uk:lang==='tr'?tr:en
 const box=document.createElement('section')
 box.className='sportdesk'
 const league=l('Ukrainian Premier League','Ukrayna Premier Ligi','Українська Прем’єр-ліга')
 const athletes=l('Ukrainian athletes & teams','Ukraynalı sporcular ve takımlar','Українські спортсмени та команди')
 const labels={
  12417:['Referee Maksym Kozyriatskyi ends his UPL career in Rivne','Hakem Maksım Kozıryatskıy Premier Lig kariyerini Rivne’de noktaladı'],
  12415:['Voting opens for December’s UPL player and coach of the month','Aralık ayının futbolcusu ve teknik direktörü için oylama başladı'],
  12412:['Obolon’s Oleh Slobodian sets league record with two quick penalties against Epitsentr','Obolon’dan Oleh Slobodyan, Epitsentr karşısında iki penaltı golüyle lig rekoru kırdı'],
  12410:['Veres takes player and coach awards in matchweek 16','16. haftanın oyuncu ve teknik direktör ödülleri Veres’e gitti'],
  12409:['Seven Premier League clubs learn their Ukrainian Cup quarter-final opponents','Yedi Premier Lig takımının Ukrayna Kupası çeyrek finalindeki rakipleri belli oldu'],
  12408:['Matchweek 16 in numbers','Rakamlarla 16. hafta'],
  12407:['Karpaty and Kryvbas draw for the first time in 14 years','Karpatı ile Krıvbas 14 yıl sonra ilk kez berabere kaldı']
 }
 box.innerHTML='<div><h2>'+league+'</h2><a class="fixture" href="https://upl.ua/ua/tournaments/games">'+l('Fixtures & results','Fikstür ve sonuçlar','Розклад і результати')+' ↗</a><div data-league></div></div><div><h2>'+athletes+'</h2><div data-athletes></div></div>'
 const page=main.querySelector('.page')
 page.replaceChildren(page.querySelector('h1'),box)
 const sport=latest.filter(s=>s.desk==='Sport'||s.topicKey==='Sport')
 if(sport.length)page.insertAdjacentHTML('beforeend',rows(sport))
 for(const [k,url] of [['league','https://upl.ua/ua/news'],['athletes','https://www.ukrinform.net/rubric-sports']]){
  box.querySelector('[data-'+k+']').innerHTML='<a class="sportlink" href="'+url+'">'+(k==='league'?'UPL':'Ukrinform')+' ↗</a>'
 }
 fetch('/data/sport.json',{signal:AbortSignal.timeout(10000)}).then(r=>r.json()).then(data=>{
  for(const key of ['league','athletes']){
   if(!data[key]?.length)continue
   box.querySelector('[data-'+key+']').innerHTML=data[key].map(x=>{
    const text=lang!=='uk'&&labels[x.id]?labels[x.id][lang==='tr'?1:0]:x.title
    const date=new Date(x.date+'T12:00:00Z').toLocaleDateString(lang==='en'?'en-GB':lang,{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/Kyiv'})
    return '<a class="sportlink" href="'+safe(x.url)+'" target="_blank" rel="noopener noreferrer"><small>'+date+' · '+(key==='league'?'UPL · UA':'Ukrinform · EN')+' ↗</small>'+esc(text)+'</a>'
   }).join('')
  }
 }).catch(()=>{})
}
