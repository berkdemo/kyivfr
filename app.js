const main=document.querySelector('main'),dialog=document.querySelector('dialog'),sections=['Home','War in Ukraine','Ukraine','World','Politics','Economy','Analysis','Opinion','Culture','Sport'],url=s=>s==='Home'?'#':'#section/'+encodeURIComponent(s),tag=s=>'<span class="tag">'+s+'</span>',meta=i=>'<span class="meta">'+stories[i][0]+' Kyiv time &nbsp; · &nbsp; Dec 18, 2026</span>',pic=i=>stories[i][4]==null?'':'<img alt="'+['Kyiv skyline and Ukrainian flag','Soldier in uniform','European Union flags','Power lines at sunset','Grain ship in a Black Sea port'][stories[i][4]]+'" src="'+images[stories[i][4]]+'">',ids=stories.map((_,i)=>i)
let saved=JSON.parse(localStorage.getItem('reading')||'[]')
function rows(list){return list.map(i=>'<a class="news" href="#article/'+i+'"><time>'+stories[i][0]+'</time><span>'+stories[i][2]+'</span></a>').join('')}
function links(current,menu=false){return (menu?sections:['Home','War in Ukraine','Politics','World','Economy','Analysis','Culture','Sport']).map(s=>'<a class="'+(current===s?'active':'')+'" href="'+url(s)+'">'+(s==='Home'?'Top Stories':s)+'</a>').join('')}
dialog.innerHTML='<div class="flex"><b>Sections</b><button aria-label="Close menu" onclick="dialog.close()" style="font-size:30px">×</button></div>'+links(null,true)+'<a href="#latest">Latest news</a><a href="#saved">Saved stories</a><a href="#about">About this edition</a>'
dialog.onclick=e=>{if(e.target.closest('a'))dialog.close()}
function home(){
 const heads=['','Why air defense tops Kyiv’s winter agenda','What comes next for Ukraine’s EU bid','How Ukraine keeps the power grid running','Black Sea shipping costs reach inland farms']
 const categories=['Ukraine / In Depth','Defense','Europe','Energy','Business']
 const stamps=['12 min ago','18 min ago','26 min ago','42 min ago','1 hour ago']
 const stamp=i=>'<span class="meta">'+(i?'':'The Kyiv Frontline · ')+stamps[i]+' · '+(i?3:6)+' min read</span>'
 const side=i=>'<a class="brief" href="#article/'+i+'">'+pic(i)+tag(categories[i])+'<h3>'+heads[i]+'</h3>'+stamp(i)+'</a>'
 return '<div class="lead"><a class="feature" href="#article/0">'+pic(0)+'<div>'+tag(categories[0])+'<h1>'+stories[0][2]+'</h1><p>'+stories[0][3]+'</p>'+stamp(0)+'</div></a><div class="rail left">'+side(1)+side(3)+'</div><div class="rail right">'+side(2)+side(4)+'</div></div><div class="more"><h2>More from Ukraine</h2><a href="#latest">All news</a></div>'+rows(ids.slice(5))
}
function article(i){
let [t,c,h,d,img,...body]=stories[i]
return '<div class="flex"><a href="'+url(c)+'">'+tag(c)+'</a><button id="save">'+(saved.includes(i)?'Remove from saved':'Save story')+'</button></div><h1>'+h+'</h1><p>'+d+'</p>'+meta(i)+'<br><small>Sample article'+(img==null?'':' · AI-generated illustration')+'</small>'+pic(i)+body.map(s=>s.length<55?'<h3>'+s+'</h3>':'<p>'+s+'</p>').join('')+'<h2 class="section">Related stories</h2>'+rows([[3,1,7],[0,3,2],[6,7,4],[0,1,4],[3,2,6],[8,9,6],[7,2,0],[6,8,0],[5,7,6],[5,8,0]][i])}
function search(q){let found=ids.filter(i=>stories[i].join(' ').toLowerCase().includes(q.trim().toLowerCase()));document.querySelector('#results').innerHTML=rows(found)||'<p>No matching stories. Try another keyword.</p>'}
function render(){
let [r,v]=decodeURIComponent(location.hash.slice(1)).split('/'),i=Number(v),content='',title=''
document.querySelector('nav div').innerHTML=links(!r?'Home':r==='article'?stories[i]?.[1]:v)
if(r==='article'&&stories[i]){title=stories[i][2];content=article(i)}
else if(r==='section'||r==='latest'||r==='saved'){title=r==='latest'?'Latest News':r==='saved'?'Saved stories':sections.includes(v)?v:'News';content='<h1>'+title+'</h1>'+(rows(r==='latest'?ids:r==='saved'?saved:ids.filter(j=>stories[j][1]===v))||'<p>Open a story and select “Save story” to keep it on this device.</p>')}
else if(r==='search'||r==='q'){title='Search';content='<h1>Search</h1><input type="search" aria-label="Search articles" placeholder="Search by topic or keyword"><div id="results"></div>'}
else if(r==='about'){title='About this edition';content='<h1>About this edition</h1><p>The Kyiv Frontline is an English-language news site prototype focused on Ukraine. This private edition uses sample articles and illustrative timestamps dated December 18, 2026. All images are AI-generated and do not document actual events.</p><p>Saved stories stay in this browser. Search covers this edition only.</p>'}
main.innerHTML=content?'<div class="page">'+content+'</div>':home()
document.title=(title?title+' | ':'')+'The Kyiv Frontline'
let b=document.querySelector('#save');if(b)b.onclick=()=>{saved=saved.includes(i)?saved.filter(n=>n!==i):[i,...saved];localStorage.setItem('reading',JSON.stringify(saved));b.textContent=saved.includes(i)?'Remove from saved':'Save story'}
let field=main.querySelector('input');if(field){field.value=v||'';field.oninput=()=>search(field.value);search(field.value);field.focus()}
scrollTo(0,0)}
onhashchange=render;render()
