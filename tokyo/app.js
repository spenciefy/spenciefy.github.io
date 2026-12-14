const $ = s=>document.querySelector(s)
const mark='<svg width="18" height="21" viewBox="0 0 18 21" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 2h14v17l-7-5-7 5z"/></svg>'
const map=L.map('map',{zoomSnap:.25,zoomControl:false}).setView([35.68,139.75],12)
L.control.zoom({position:'bottomright'}).addTo(map)
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
 attribution:'© <a href="https://osm.org/copyright">OpenStreetMap</a>',maxZoom:19
}).addTo(map)
const pins=L.markerClusterGroup({maxClusterRadius:36,animate:false,showCoverageOnHover:false,
 iconCreateFunction:c=>L.divIcon({className:'pin cluster',html:'<i>'+c.getChildCount()+'</i>',iconSize:[34,34]})}).addTo(map), modal=$('dialog'), search=$('input'), cuisine=$('#food'), booking=$('#booking')
let saved=JSON.parse(localStorage.getItem('shoku-v1')||'{}'), all=false, planning=false, shown=[], markers={}
const clock=()=> $('time').textContent='Tokyo  ·  '+new Date().toLocaleTimeString('en-US',{timeZone:'Asia/Tokyo',hour:'numeric',minute:'2-digit'})
clock()
setInterval(clock,30000)
;[...new Set(places.map(p=>p.food))].sort().forEach(f=>cuisine.add(new Option(f)))
const saveButton=p=>`<button data-save="${p.id}" aria-label="${saved[p.id]?'Remove':'Save'} ${p.name}" aria-pressed="${!!saved[p.id]}">${mark}</button>`
const rating=$('#rating')
const levels=['','Worth a stop','Go out of your way','Plan your day','Shokunin Award']
for(const p of places){
 const original=reviews[p.id]
 p.stars=original?.stars||0
 if(original)p.note=original.summary
}
places.sort((a,b)=>b.stars-a.stars).forEach((p,i)=>p.n=i+1)
const score=p=>p.stars?`<span class="score"><b>${p.stars===4?'♛':'★'.repeat(p.stars)}</b> ${levels[p.stars]}</span>`:''
function showReview(p){
 const review=reviews[p.id]?.review
 if(!review)return
 const details=document.createElement('details')
 details.innerHTML='<summary>Read the original review</summary><small>JL Tokyo Food · 2025 archive</small>'
 for(const line of review){
 const item=document.createElement(line.startsWith('#')?'h3':'p')
 item.textContent=line.replace(/^#+ */,'').replace(/^[*-] /,'• ').replaceAll('**','')
 details.append(item)
 }
 modal.querySelector('hr').before(details)
}
const badge=p=>`<span class="badge b${p.status[0]}">${p.status}</span>`
const meta=p=>`<small>${p.area} &nbsp;·&nbsp; ${p.food} &nbsp;·&nbsp; ${p.price}</small>`
function fit(){
 if(shown.length) map.fitBounds(shown.map(p=>p.point),{padding:[40,55],maxZoom:15,animate:false})
}
function render(refit=true){
 $('#trip').innerHTML=planning?'← &nbsp; Explore':mark+' My trip <b>'+Object.keys(saved).length+'</b>'
 const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s-]/g,'')
 const full=all||!!(rating.value||search.value||booking.value||cuisine.value)
 $('nav').hidden=planning
 $('#all').textContent='All '+places.length+' places'
 $('#all').classList.toggle('active',full)
 $('#picks').classList.toggle('active',!full)
 shown=places.filter(p=>(planning||full||p.stars>=3)&&(!planning||saved[p.id])&&(!rating.value||p.stars===Number(rating.value))&&(!booking.value||p.status===booking.value)&&(!cuisine.value||p.food===cuisine.value)&&norm([p.name,p.jp,p.food,p.address,p.area,p.note].join(' ')).includes(norm(search.value)))
 const when=p=>(saved[p.id]?.date||'z')+(saved[p.id]?.time||'z')
 if(planning) shown.sort((a,b)=>when(a).localeCompare(when(b)))
 $('#intro').innerHTML=planning?'<h1>My trip</h1><p>Open a place to set a date and time in Tokyo. Plans stay in this browser. Saving a meal doesn’t reserve a table.</p>':
 '<h1>Where to eat in Tokyo</h1>'
 $('#results').innerHTML=`<aside>${shown.length} ${shown.length===1?'place':'places'}<button id="clear">${rating.value||search.value||booking.value||cuisine.value?'Clear filters':''}</button></aside>`+
 (shown.map(p=>`<article data-id="${p.id}">
 <button class="open"><div>${meta(p)}<h2><i>${p.n}</i>${p.name}</h2>
 <p>${p.note}</p>${score(p)}${badge(p)} ${planning?'<strong>'+(saved[p.id].date||'Unscheduled')+' '+(saved[p.id].time||'')+'</strong>':''}</div></button>${saveButton(p)}</article>`).join('')||
 (planning&&!Object.keys(saved).length?'<p>Bookmark places in the guide to start your trip.</p><button class="action" id="explore">Explore Tokyo</button>':'<p>No matches. Try a different neighborhood or clear the filters.</p>'))
 pins.clearLayers()
 markers={}
 for(const p of shown){
 const pin=L.marker(p.point,{title:p.name,icon:L.divIcon({className:'pin',html:'<i>'+p.n+'</i>',iconSize:[34,34]})}).addTo(pins)
 pin.bindTooltip(p.name,{direction:'top',offset:[0,-16]})
 pin.on('click',()=>detail(p))
 markers[p.id]=pin
 const row=$('[data-id="'+p.id+'"]')
 row.onmouseenter=()=>{
 const visible=pins.getVisibleParent(pin)
 if(visible===pin)pin.openTooltip()
 else visible?.getElement()?.classList.add('lit')
 }
 row.onmouseleave=()=>{
 pin.closeTooltip()
 pins.getVisibleParent(pin)?.getElement()?.classList.remove('lit')
 }
 row.querySelector('.open').onclick=()=>detail(p)
 }
 $('#clear').onclick=()=>reset(planning,all)
 if($('#explore')) $('#explore').onclick=()=>reset(false)
 if(refit)fit()
}
function reset(mode,full=false){
 all=full
 planning=mode
 rating.value=search.value=cuisine.value=booking.value=''
 $('#panel').scrollTop=0
 document.body.classList.remove('mapped')
 render()
}
function persist(){
 localStorage.setItem('shoku-v1',JSON.stringify(saved))
 render(false)
}
function detail(p){
 const s=saved[p.id]
 modal.innerHTML=`<button id="close" aria-label="Close">×</button>
 ${meta(p)}<h2>${p.name}</h2>${p.jp}<p>${p.note}</p>
 <hr>${score(p)}${badge(p)}<p>${p.how}</p>
 ${p.url?`<a class="action" href="${p.url}" target="_blank" rel="noopener">${p.action} ↗</a>`:''}
 <a href="${p.info}" target="_blank" rel="noopener">Listing & hours ↗</a>
 ${p.site?`<a target="_blank" rel="noopener" href="${p.site}">Website ↗</a>`:''}
 <hr>${p.address}<p><a href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent((p.jp||p.name)+' '+p.address+' Tokyo')}" target="_blank" rel="noopener">Directions ↗</a><button id="locate">Show on map</button></p>
 <button class="action" data-save="${p.id}">${s?'Remove from trip':'+ Save to my trip'}</button>
 ${s?`<p>Meal plan · Tokyo time</p><input aria-label="Meal date" type="date" value="${s.date||''}"> <input aria-label="Meal time" type="time" value="${s.time||''}"><p>Saved here only. Book separately.</p>`:''}`
 showReview(p)
 modal.querySelectorAll('input').forEach(el=>el.onchange=()=>{s[el.type]=el.value; persist()})
 $('#locate').onclick=()=>{
  modal.close()
  document.body.classList.add('mapped')
  map.setView(p.point,17,{animate:false})
  const pin=markers[p.id]
  if(pin)pins.zoomToShowLayer(pin,()=>pin.openTooltip())
 }
 $('#close').onclick=()=>modal.close()
 if(!modal.open){modal.showModal();modal.scrollTop=0}
 else if(s)modal.querySelector('input').scrollIntoView({block:'nearest'})
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-save]')
 if(!btn)return
 const id=+btn.dataset.save
 if(saved[id])delete saved[id]
 else saved[id]={}
 persist()
 if(modal.open)detail(places.find(p=>p.id===id))
})
modal.addEventListener('click',e=>{
 if(e.target!==modal)return
 const r=modal.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()
})
$('#fit').onclick=fit
$('#trip').onclick=()=>reset(!planning)
$('#picks').onclick=()=>reset(false)
$('#all').onclick=()=>reset(false,true)
$('#home').onclick=()=>reset(false)
$('#toggle').onclick=()=>document.body.classList.toggle('mapped')
new MutationObserver(()=>$('#toggle').textContent=document.body.classList.contains('mapped')?'List':'Map').observe(document.body,{attributes:true,attributeFilter:['class']})
rating.onchange=search.oninput=cuisine.onchange=booking.onchange=()=>render()
window.addEventListener('resize',()=>{map.invalidateSize();fit()})
render()
