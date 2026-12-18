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
}
