const regionColors={full:'#dc2626',partial:'#d97706',safe:'#16a34a',occupied:'#475569',unknown:'#64748b'}
const statusText={full:'Air raid alert',partial:'Partial alert',safe:'No active alert',occupied:'Occupied / special status',unknown:'Unknown'}
const eventText={air_raid:'Air raid alert',artillery_shelling:'Artillery threat',urban_fights:'Urban combat',chemical:'Chemical threat',nuclear:'Nuclear threat',shahed:'Strike UAV',cruise_missile:'Cruise missile',ballistic:'Ballistic missile',kab:'Guided bomb',recon_uav:'Recon UAV'}
const radarIcons={shahed:'M12 1L23 20L12 16L1 20Z',cruise_missile:'M12 1L15 10L23 15V18L14 15L16 23L12 21L8 23L10 15L1 18V15L9 10Z',ballistic:'M12 1Q17 5 15 15L20 22L12 19L4 22L9 15Q7 5 12 1',kab:'M12 1Q20 7 14 16L18 22H6L10 16Q4 7 12 1',recon_uav:'M12 1L14 8L23 10V14L14 13V18L18 20V22H6V20L10 18V13L1 14V10L10 8Z'}
function radarShell(full=false){
 const t=tr
 return `<section class="radar ${full?'expanded':'embedded'}" aria-label="${t('Live Radar')}">
 <div class="rad-head">${full?'<h1>':'<h2>'}${t('Air alerts & reported threats')}${full?'</h1>':'</h2>'}<span class="mode" role="status">${t('Connecting')}</span>${full?'':'<div class="counts summary"></div><a href="/radar">'+t('Full screen radar')+' ↗</a>'}</div>
 ${full?'<div hidden id="uaReports"></div>':''}
 <div class="workspace"><div class="mapbox"><div class="atlas" aria-label="${t('Map of Ukraine')}"></div>
 <div class="maptools"><select aria-label="${t('Map style')}">${['Editorial Light','Tactical Dark','Satellite'].map((k,i)=>'<option value="'+['positron','dark','satellite'][i]+'">'+t(k)+'</option>').join('')}</select>
 <button data-act="reset" title="${t('Reset view')}">⌂ ${t('Reset view')}</button><button data-act="kyiv" aria-label="${t('Center on Kyiv')}">◎ ${t('Kyiv')}</button></div>
 <div class="mapzoom"><button data-act="in" aria-label="${t('Zoom in')}">+</button><button data-act="out" aria-label="${t('Zoom out')}">−</button></div>
 <div class="maphint">${full?'':t('Use buttons to zoom')+' · '}<a href="https://data.humdata.org/dataset/cod-ab-ukr" target="_blank" rel="noopener">OCHA</a></div><div class="maptip" hidden></div><div class="info" hidden></div></div>
 <button class="drawer" data-act="drawer" aria-label="${t('Toggle panel')}">›</button>
 <div class="rpanel"><div class="sync"><button class="grab" data-act="drawer" aria-label="${t('Toggle panel')}">━━</button><span></span><button data-act="refresh" aria-label="${t('Refresh')}">↻</button></div>${full?'<div class="counts"></div>':''}
 <div class="tabs">${['Alerts','Threats','Layers & legend'].map((v,i)=>'<button data-tab="'+i+'">'+t(v)+'</button>').join('')}</div>
 <div class="filter"><input type="search" aria-label="${t('Filter region or district')}" placeholder="${t('Filter region or district')}…"><div>${['All','Full alerts','Partial','No alert'].map((v,i)=>'<button data-filter="'+['all','full','partial','safe'][i]+'">'+t(v)+'</button>').join('')}</div></div>
 <div class="rlist"></div></div></div>
 <p class="caution">${t('Reports show approximate areas, not verified flight paths. Follow official civil defense instructions and local sirens.')}</p></section>`
}
const radarCache=new Map()
async function radarFile(path){
 if(!radarCache.has(path))radarCache.set(path,fetch(path).then(r=>{if(!r.ok)throw Error(path);return r.json()}).catch(e=>{radarCache.delete(path);throw e}))
 return radarCache.get(path)
}
function elapsed(time){
 if(!time)return ''
 const s=Math.max(0,Math.floor((Date.now()-Date.parse(time))/1000))
 return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':')
}
const keyName=x=>normalize(String(x||'').replace(/['’ʼ]/g,'').replace(/ район$/,''))
function startRadar(root,base){
 const full=root.classList.contains('expanded'),q=s=>root.querySelector(s),all=s=>root.querySelectorAll(s)
 const stop=new AbortController(),on=(node,event,fn)=>node.addEventListener(event,fn,{signal:stop.signal})
 const options={oblast:true,raion:false,targets:true,vectors:true,tint:true,sound:false}
 const t=tr,settings=['Oblasts','Districts','Aerial threats','Heading vectors','No-alert tint','Sound for watched regions']
 settings[0]='Regions'
 let regions=[],districts=[],places=[],threats=[],loaded=false,tab=0,filter='all',watch=new Set(),selected=null,map=null,demo=false,failed=false,unavailable=false,busy=false,synced=0,next=0,styleId=0,markers=[],audio,dragStart,view='peek',pollController,regionGeo,districtGeo
 let cacheBase=String(base||'').replace(/\/$/,'')
 let start=Date.now(),minute=0
 const iso=age=>new Date(start-age*60000).toISOString()
 try{watch=new Set(JSON.parse(localStorage.getItem('kf-radar-watch')||'[]'));q('select').value=localStorage.getItem('kf-radar-basemap')||'positron'}catch{}
 if(!q('select').value)q('select').value='positron'
 const name=r=>r?.['name_'+lang]||r?.name_en||''
 const status=r=>t(statusText[r.status]||'Unknown')
 const timer=r=>r.startedAt?'<time data-start="'+esc(r.startedAt)+'">'+elapsed(r.startedAt)+'</time>':''
 const icon=(x)=>'<svg width="25" height="25" viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate('+(Number(x.bearing)||0)+'deg)"><path fill="currentColor" stroke="white" stroke-width="1" d="'+radarIcons[x.type]+'"/></svg>'
 const event=x=>t(eventText[x.type||x.alertType]||'Unknown')
 const find=id=>regions.find(r=>r.uid===id)||districts.find(r=>r.uid===id)
 const source=x=>demo?t('Simulation'):esc(x.source)
 const where=x=>x.region?esc(name(find(x.region))):esc(x.location)
 const coords=x=>[x.lon,x.lat]
 const age=x=>Math.max(0,Math.floor((Date.now()-Date.parse(x.reportedAt))/60000))
 function show(id,fly=true,refresh=false){
 selected=id
 const x=threats.find(a=>a.id===id),r=find(id)
 if(!x&&!r){q('.info').hidden=true;return}
 const item=x||r
 if(fly)map?.flyTo({center:coords(item),zoom:r?.oblastId===r?.uid?6.4:7.5,duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:650})
 const a=r&&find(r.oblastId)
 const list=a?.raions?.map(z=>name(districts.find(d=>d.oblastId===a.uid&&keyName(d.name_uk)===keyName(z)))||z)||[]
 q('.info').innerHTML='<button data-act="close" aria-label="'+t('Close')+'">×</button>'+(demo?'<b>'+t('Simulation')+'</b>':'')+
 (x?`<h3>${icon(x)} ${event(x)}</h3>${where(x)}<br>${t('Reported heading')} · ${x.bearing??'—'}${x.bearing==null?'':'°'}<br>${clock(x.reportedAt)} ${t('Kyiv')} · ${age(x)} ${t('min ago')}<br>${source(x)}`:
 `<h3>${esc(name(r))}</h3><strong class="flag ${r.status}">${status(r)}</strong>${r.alertType?'<p>⚠ '+event(r)+'</p>':''}
 ${r.startedAt?clock(r.startedAt)+' '+t('Kyiv')+' · '+timer(r):''}
 ${list.length?'<p>'+esc(list.join(', '))+'</p>':''}
 <button class="watch" data-watch="${a.uid}">${watch.has(a.uid)?'★ '+t('Watching'):'☆ '+t('Watch region')} · ${name(a)}</button>`)
 q('.info').hidden=false
 if(!refresh&&matchMedia('(max-width:950px)').matches&&full)setView('peek')
 }
 function panel(){
 all('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.tab===tab))
 all('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===filter))
 q('.filter').hidden=tab!==0
 const counts=['full','partial','safe'].map(k=>loaded?regions.filter(r=>r.status===k).length:'—')
 const active=!demo&&loaded&&(counts[0]>0||counts[1]>0)
 document.querySelectorAll('.radar-link').forEach(n=>n.classList.toggle('active-alerts',active))
 q('.counts').innerHTML=['Full alerts','Partial','No alert','Threats'].map((k,i)=>'<div><b>'+[...counts,unavailable||!loaded?'—':threats.length][i]+'</b>'+t(k)+'</div>').join('')
 const term=normalize(q('input').value)
 const order={full:0,partial:1,occupied:2,unknown:3,safe:4}
 const list=(term?[...regions,...districts]:regions).filter(r=>(filter==='all'||r.status===filter)&&normalize([r.name_en,r.name_uk,r.name_tr].join(' ')).includes(term)).sort((a,b)=>Number(watch.has(b.oblastId))-Number(watch.has(a.oblastId))||order[a.status]-order[b.status]||name(a).localeCompare(name(b),lang))
 const host=q('.rlist'),old=host.scrollTop
 const focused=host.querySelector(':focus')?.dataset.id
 host.innerHTML=tab===0?list.map(r=>`<button class="rrow" data-id="${r.uid}"><i class="${r.status}"></i><span>${watch.has(r.oblastId)?'★ ':''}${esc(name(r))}<small>${status(r)}</small></span>${timer(r)}</button>`).join('')||t(loaded?'No matches':'Connecting'):
 tab===1?unavailable?t('Unavailable'):threats.map(x=>`<button class="rrow" data-id="${esc(x.id)}">${icon(x)}<span>${event(x)}<small>${where(x)} · ${x.bearing==null?'—':x.bearing+'°'}</small></span>${age(x)} ${t('min ago')}</button>`).join('')||t('Nothing reported'):
 Object.keys(options).map((k,i)=>'<label><input type="checkbox" data-layer="'+k+'" '+(options[k]?'checked':'')+'> '+t(settings[i])+'</label>').join('')+'<hr>'+Object.keys(statusText).map(k=>'<p><i class="'+k+'"></i>'+t(statusText[k])+'</p>').join('')+'<p>'+t('Reports show approximate areas, not verified flight paths. Follow official civil defense instructions and local sirens.')+'</p><a href="https://alerts.in.ua/" target="_blank" rel="noopener">alerts.in.ua ↗</a>'
 host.scrollTop=old
 if(focused)[...host.querySelectorAll('[data-id]')].find(b=>b.dataset.id===focused)?.focus({preventScroll:true})
 }
 function tick(){
 const now=Date.now()
 all('[data-start]').forEach(n=>n.textContent=elapsed(n.dataset.start))
 q('.sync span').textContent=(failed?t('Reconnecting'):demo?t('Simulation'):loaded?t('Live'):t('Connecting'))+(synced?' · '+Math.max(0,Math.floor((now-synced)/1000))+' '+t('s ago'):'')+(cacheBase&&next>now?' · ↻ '+Math.ceil((next-now)/1000)+'s':'')
 if(threats.some(x=>Date.parse(x.expiresAt)<=now)){threats=threats.filter(x=>Date.parse(x.expiresAt)>now);panel();draw();if(selected)show(selected,false,true)}
 const current=Math.floor((now-start)/60000)
 if(demo&&current!==minute&&loaded&&!busy){
 minute=current
 if(current>=25){start=now;minute=0;poll()}
 else{draw();if(tab===1)panel();if(selected)show(selected,false,true)}
 }
 if(ready&&map?.getLayer('recent')&&regions.some(r=>r.startedAt&&now-Date.parse(r.startedAt)<181000))map.setPaintProperty('recent','line-opacity',Math.floor(now/1000)%2?.3:1)
 }
 function setView(v){view=v;root.dataset.view=v}
 function chime(){
 if(!audio||!options.sound||demo)return
 const osc=audio.createOscillator(),gain=audio.createGain();osc.frequency.value=660;gain.gain.setValueAtTime(.08,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.45);osc.connect(gain).connect(audio.destination);osc.start();osc.stop(audio.currentTime+.5)
 }
 async function sample(){
 const [a,b]=await Promise.all(['alerts','threats'].map(x=>radarFile('data/'+x+'-demo.json')))
 return [{regions:a.regions.map(x=>({...x,startedAt:x.age?iso(x.age):null}))},{threats:b.threats.map(x=>({...x,reportedAt:iso(x.age),expiresAt:iso(x.age-25)}))}]
 }
 async function poll(){
 if(busy||document.hidden||stop.signal.aborted||!regionGeo)return
 busy=true;pollController=new AbortController()
 const timeout=setTimeout(()=>pollController.abort(),11000)
 async function fetchPart(part){
 const res=await fetch(cacheBase+'/api/'+part,{signal:pollController.signal,cache:'no-store'})
 if(!res.ok)throw Error()
 const data=await res.json()
 if(!Number.isFinite(Date.parse(data.updatedAt))||Math.abs(Date.now()-Date.parse(data.updatedAt))>120000)throw Error()
 return data
 }
 try{
 let a,b
 if(cacheBase)try{
 ;[a,b]=await Promise.all([fetchPart('alerts'),fetchPart('threats').catch(()=>null)])
 if(!regionGeo.features.every(f=>a.regions?.some(r=>r.uid===f.properties.uid&&Object.hasOwn(statusText,r.status))))throw Error()
 failed=false
 }catch{a=null;failed=true}
 if(stop.signal.aborted||document.hidden)return
 const wasLive=loaded&&!demo
 demo=!a
 if(demo)[a,b]=await sample()
 if(stop.signal.aborted)return
 unavailable=!Array.isArray(b?.threats)
 const old=regions
 regions=regionGeo.features.map(f=>{
 const alert=a.regions.find(r=>r.uid===f.properties.uid)
 return {...f.properties,status:demo?'safe':'unknown',raions:[],...alert}
 })
 districts=districtGeo.features.map(f=>{
 const p=f.properties,r=find(p.oblastId)
 const affected=r.raions?.some(z=>keyName(z)===keyName(p.name_uk))
 return {...p,status:r.status==='partial'&&!affected?'unknown':r.status,alertType:affected||r.status==='full'?r.alertType:null,startedAt:affected||r.status==='full'?r.startedAt:null,affected}
 })
 if(wasLive&&!demo&&regions.some(r=>watch.has(r.uid)&&['full','partial'].includes(r.status)&&old.find(x=>x.uid===r.uid)?.status!==r.status))chime()
 threats=(unavailable?[]:b.threats).map(x=>({...x,expiresAt:x.expiresAt||new Date(Date.parse(x.reportedAt)+1500000).toISOString()})).filter(x=>Object.hasOwn(radarIcons,x.type)&&Date.parse(x.expiresAt)>Date.now()&&Number.isFinite(x.lon)&&Number.isFinite(x.lat)).sort((a,b)=>Date.parse(b.reportedAt)-Date.parse(a.reportedAt))
 loaded=true;synced=demo?Date.now():Date.parse(a.updatedAt)
 root.classList.toggle('demo',demo)
 root.classList.toggle('live',!demo)
 q('.mode').textContent=demo?t('Demo · Simulated alerts, not live'):t('Live')+' · alerts.in.ua'
 panel();draw();if(selected)show(selected,false,true)
 }catch{q('.mode').textContent=t('Unavailable');failed=true}
 finally{busy=false;clearTimeout(timeout);next=Date.now()+15000;tick()}
 }
 const center=[31.1656,48.3794]
 let ready=false,svgMode=false,svgCenter=center,svgZoom=1
 function reset(){svgCenter=center;svgZoom=1;if(map)map.fitBounds([[22,44.3],[40.4,52.5]],{padding:{top:60,right:24,bottom:32,left:24},duration:0});else draw()}
 function tooltip(r,x,y){
 const n=q('.maptip');n.hidden=!r
 if(!r)return
 n.innerHTML='<b>'+esc(name(r))+'</b><br>'+status(r)+' '+timer(r)
 n.style.left=Math.max(4,Math.min(x+10,q('.atlas').clientWidth-n.offsetWidth-8))+'px'
 n.style.top=Math.max(4,y-55)+'px'
 }
 function vector(x){
 const a=x.bearing*Math.PI/180
 return [x.lon+.48*Math.sin(a)/Math.cos(x.lat*Math.PI/180),x.lat+.48*Math.cos(a)]
 }
 function geo(list,src){
 return {type:'FeatureCollection',features:src.features.map((f,i)=>{
 const r=list[i],recent=r.startedAt&&Date.now()-Date.parse(r.startedAt)<180000
 return {...f,properties:{...f.properties,status:r.status,affected:!!r.affected,recent:!!recent}}
 })}
 }
 function draw(){
 if(!loaded||stop.signal.aborted)return
 if(svgMode){svgDraw();return}
 if(!ready||!map?.getSource('oblast'))return
 map.getSource('oblast').setData(geo(regions,regionGeo))
 map.getSource('raion').setData(geo(districts,districtGeo))
 const vectors=threats.filter(x=>x.bearing!=null).map(x=>({type:'Feature',properties:{dim:age(x)>15},geometry:{type:'LineString',coordinates:[coords(x),vector(x)]}}))
 map.getSource('tracks').setData({type:'FeatureCollection',features:vectors})
 for(const k of ['oblast','raion'])for(const id of [k,k+'-border']){
 map.setLayoutProperty(id,'visibility',k==='raion'||options.oblast?'visible':'none')
 if(k==='raion')map.setLayerZoomRange(id,options.raion?0:6.5,24)
 }
 map.setLayoutProperty('recent','visibility',options.oblast?'visible':'none')
 map.setLayoutProperty('direction','visibility',options.vectors&&options.targets?'visible':'none')
 map.setPaintProperty('oblast','fill-opacity',['step',['zoom'],['match',['get','status'],'full',.42,'partial',options.raion?0:.38,'safe',options.tint&&q('select').value!=='satellite'?.14:0,'occupied',.32,.04],6.5,['match',['get','status'],'full',.42,'safe',options.tint?.14:0,'occupied',.32,0]])
 markers.forEach(m=>m.remove());markers=[]
 if(options.targets)for(const x of threats){
 const b=document.createElement('button');b.className='blip'+(age(x)<5?' fresh':'')+(age(x)>15?' dim':'');b.innerHTML=icon(x);b.title=event(x);b.setAttribute('aria-label',event(x))
 b.onclick=e=>{e.stopPropagation();show(x.id,false)}
 markers.push(new maplibregl.Marker({element:b}).setLngLat(coords(x)).addTo(map))
 }
 }
 const blank={version:8,sources:{},layers:[{id:'paper',type:'background',paint:{'background-color':'#e6ebee'}}]}
 async function baseStyle(){
 const choice=q('select').value
 const data=await radarFile('https://tiles.openfreemap.org/styles/'+(choice==='dark'?'dark':'positron'))
 const style=structuredClone(data)
 if(choice==='satellite'){
 style.sources.imagery={type:'raster',tiles:['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],tileSize:256,attribution:'Imagery © Esri & partners'}
 style.layers=[{id:'imagery',type:'raster',source:'imagery'},...style.layers.filter(x=>x.type==='symbol'||x.id.includes('boundary')).map(x=>x.type==='symbol'?{...x,paint:{...x.paint,'text-color':'white','text-halo-color':'#0a1c36','text-halo-width':1.5}}:x)]
 }
 return style
 }
 function layers(){
 if(!map||stop.signal.aborted||map.getSource('oblast'))return
 const empty={type:'FeatureCollection',features:[]}
 const color=['match',['get','status'],'full','#dc2626','partial','#d97706','safe','#16a34a','occupied','#475569','#64748b']
 const before=map.getStyle().layers.find(x=>x.type==='symbol')?.id
 for(const k of ['oblast','raion']){
 const sub=k==='raion'
 map.addSource(k,{type:'geojson',data:empty})
 map.addLayer({id:k,type:'fill',source:k,paint:{'fill-color':sub?'#ed5c17':['match',['get','status'],'partial','#f59e0b',color],'fill-opacity':sub?['case',['get','affected'],.62,0]:.14}},before)
 map.addLayer({id:k+'-border',type:'line',source:k,paint:{'line-color':sub?['case',['get','affected'],'#c2410c','#778899']:color,'line-width':sub?.8:['match',['get','status'],'full',1.6,'partial',1.5,1]}},before)
 }
 map.addLayer({id:'recent',type:'line',source:'oblast',filter:['==',['get','recent'],true],paint:{'line-color':color,'line-width':3}})
 for(const k of ['oblast','raion'])map.addLayer({id:k+'-hover',type:'line',source:k,filter:['==','uid',''],paint:{'line-width':2.5,'line-color':q('select').value==='positron'?'#081831':'#ffda33'}})
 map.addSource('tracks',{type:'geojson',data:empty})
 map.addLayer({id:'direction',type:'line',source:'tracks',paint:{'line-color':'#be123c','line-width':2.4,'line-dasharray':[3,2],'line-opacity':['case',['get','dim'],.35,1]}})
 ready=true;draw()
 }
 async function style(){
 const id=++styleId
 if(svgMode){draw();return}
 const data=await baseStyle().catch(()=>null)
 if(!map||id!==styleId||!data)return
 ready=false;map.setStyle(data,{diff:false})
 }
 function setup(){
 const box=q('.atlas')
 try{
 if(!window.maplibregl)throw Error()
 map=new maplibregl.Map({container:box,style:blank,center,zoom:full?5.6:4.8,minZoom:2,maxZoom:14,maxPitch:0,dragRotate:false,scrollZoom:full,touchPitch:false,cooperativeGestures:false,attributionControl:false})
 map.touchZoomRotate.disableRotation()
 if(!full)map.touchZoomRotate.disable(),map.dragPan.disable(),map.doubleClickZoom.disable()
 map.addControl(new maplibregl.AttributionControl({compact:true}))
 map.on('style.load',layers)
 map.on('error',()=>{if(!map?.getSource('oblast')&&!ready)fallbackMap()})
 map.on('click',e=>{if(!full){map.dragPan.enable();map.touchZoomRotate.enable();map.touchZoomRotate.disableRotation()}const r=at(e);show(r?.uid,false)})
 function at(e){if(!ready)return;const f=map.queryRenderedFeatures(e.point,{layers:['raion','oblast']})[0];return f&&find(f.properties.uid)}
 function hover(e){const r=e&&at(e);tooltip(r,e?.point.x,e?.point.y);if(ready)for(const k of ['oblast','raion'])map.setFilter(k+'-hover',['==','uid',r?.uid||''])}
 map.on('mousemove',hover);map.on('mouseout',()=>hover())
 reset();style()
 }catch{fallbackMap()}
 }
 function fallbackMap(){
 if(svgMode||stop.signal.aborted)return
 ready=false;svgMode=true;map?.remove();map=null
 q('.maphint').prepend(t('Boundary map')+' · ');draw()
 }
 function svgDraw(){
 const box=q('.atlas'),dark=q('select').value==='dark'
 const project=([x,y])=>[(500+(x-svgCenter[0])*50*svgZoom).toFixed(1),(320+(svgCenter[1]-y)*75*svgZoom).toFixed(1)]
 const shape=(f,r,sub)=>{
 const paths=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates
 const d=paths.flatMap(p=>p.map(z=>'M'+z.map(project).join('L')+'Z')).join('')
 const color=regionColors[r.status]||'#657588'
 const opacity=sub?(r.affected?.6:0):r.status==='partial'&&(svgZoom>1.5||options.raion)?0:r.status==='safe'?options.tint?.14:0:r.status==='full'?.42:.32
 return '<path data-id="'+r.uid+'" fill="'+(sub?'#ed5c17':color)+'" fill-opacity="'+opacity+'" stroke="'+(sub?'#718098':color)+'" stroke-width="'+(sub?.7:1.6)+'" d="'+d+'"/>'
 }
 const rendered=(src,list,sub)=>src.features.map((f,i)=>shape(f,list[i],sub)).join('')
 box.innerHTML='<svg class="flat" viewBox="0 0 1000 640" style="background:'+(dark?'#172635':'#e8eff4')+'">'+(options.oblast?rendered(regionGeo,regions,false):'')+(options.raion||svgZoom>1.5?rendered(districtGeo,districts,true):'')+
 places.filter(x=>x.capital).map(p=>{const [x,y]=project(p.coordinates);return '<text x="'+x+'" y="'+y+'" fill="'+(dark?'white':'#0a1c36')+'">'+esc(lang==='uk'?p.uk:p.name)+'</text>'}).join('')+
 (options.targets?threats.map(x=>{const [a,b]=project(coords(x)),[c,d]=project(vector(x));return '<g data-id="'+esc(x.id)+'" opacity="'+(age(x)>15?.4:1)+'">'+(options.vectors&&x.bearing!=null?'<line x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+d+'" stroke="#b91c1c" stroke-width="3" stroke-dasharray="6 6"/>':'')+'<g transform="translate('+a+' '+b+') rotate('+(x.bearing||0)+') scale(1.6) translate(-12 -12)"><path fill="#a21127" stroke="white" d="'+radarIcons[x.type]+'"/></g></g>'}).join(''):'')+'</svg>'
 box.onmousemove=e=>{const b=box.getBoundingClientRect();tooltip(find(e.target.closest('[data-id]')?.dataset.id),e.clientX-b.x,e.clientY-b.y)}
 box.onmouseleave=()=>tooltip()
 }
 function changeStyle(){
 try{localStorage.setItem('kf-radar-basemap',q('select').value)}catch{}
 style()
 }
 function act(k){
 if(k==='close')show(null)
 if(k==='drawer'){if(full&&matchMedia('(max-width:950px)').matches)setView(({peek:'half',half:'full',full:'peek'})[view]);else{root.classList.toggle('collapsed');map?.resize()}}
 if(k==='reset')reset()
 if(k==='kyiv'){map?.flyTo({center:[30.52,50.45],zoom:8});svgCenter=[30.52,50.45];svgZoom=3;if(svgMode)draw()}
 if(k==='in'||k==='out'){map?.[k==='in'?'zoomIn':'zoomOut']();svgZoom=Math.max(1,Math.min(10,svgZoom*(k==='in'?1.6:.625)));if(svgMode)draw()}
 if(k==='refresh')poll()
 }
 on(root,'click',e=>{
 const b=e.target.closest('button,[data-id]');if(!b)return
 const d=b.dataset
 if(d.act)act(d.act)
 if(d.tab!=null){tab=+d.tab;panel()}
 if(d.filter){filter=d.filter;panel()}
 if(d.id){show(d.id,!b.closest('.atlas'));if(svgMode&&!b.closest('.atlas')){const r=find(d.id)||threats.find(x=>x.id===d.id);svgCenter=coords(r);svgZoom=2.5;draw()}}
 if(d.watch){watch.has(d.watch)?watch.delete(d.watch):watch.add(d.watch);try{localStorage.setItem('kf-radar-watch',JSON.stringify([...watch]))}catch{}panel();show(selected,false)}
 })
 on(q('input'),'input',panel);on(q('select'),'change',changeStyle)
 on(root,'change',e=>{const k=e.target.dataset.layer;if(!k)return;options[k]=e.target.checked;if(k==='sound'&&options.sound){audio??=new AudioContext();audio.resume()}draw()})
 on(q('.sync'),'pointerdown',e=>{dragStart=e.clientY})
 on(window,'pointerup',e=>{if(dragStart!=null&&Math.abs(e.clientY-dragStart)>35)setView(e.clientY<dragStart?view==='peek'?'half':'full':view==='full'?'half':'peek');dragStart=null})
 on(document,'keydown',e=>{
 if(e.target.closest('input,select,textarea,[contenteditable]')||e.ctrlKey||e.metaKey||e.altKey||menu.open)return
 if(!full&&(root.getBoundingClientRect().top>innerHeight||root.getBoundingClientRect().bottom<0))return
 if(e.key==='Escape'){if(selected)show(null);else if(full&&innerWidth<=950)setView('peek');else if(!root.classList.contains('collapsed'))act('drawer')}
 if(e.key.toLowerCase()==='r')reset()
 if(e.key.toLowerCase()==='l'){q('select').selectedIndex=(q('select').selectedIndex+1)%3;changeStyle()}
 })
 on(document,'visibilitychange',()=>{if(document.hidden)pollController?.abort();else poll()})
 on(window,'focus',()=>{if(!document.hidden&&cacheBase)poll()})
 const every=setInterval(()=>{if(!document.hidden){tick();if(cacheBase&&next&&Date.now()>=next)poll()}},1000)
 const resize=new ResizeObserver(()=>map?.resize());resize.observe(q('.atlas'))
 setView('peek');panel()
 Promise.all(['ukraine-oblasts.geojson','ukraine-raions.geojson','ua-places.json'].map(x=>radarFile('data/geo/'+x))).then(data=>{
 if(stop.signal.aborted)return
 ;[regionGeo,districtGeo,places]=data
 poll();setup()
 }).catch(()=>q('.mode').textContent=t('Unavailable'))
 return ()=>{stop.abort();clearInterval(every);resize.disconnect();pollController?.abort();audio?.close();map?.remove();map=null}
}
