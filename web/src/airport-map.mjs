// Interactive UK airport map: pan, zoom, GPS "near me", tap-to-select.
// Coordinates are display-only (WGS84 approximations, Natural Earth 1:50m context).
// The static hero map and the picker map share one rendering core.
import {coastlines,coastlinePath,project,mapWidth,mapHeight} from './uk-coastline.mjs';

const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const located=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon);
const land=coastlines.map(s=>`<path class="uk-land${s.uk?'':' context'}" data-land="${escape(s.name)}" d="${coastlinePath(s.polygons)}"/>`).join('');
const textAt=(text,lon,lat,cls)=>{const [x,y]=project(lon,lat);return `<text class="${cls}" x="${x}" y="${y}" text-anchor="middle">${text}</text>`;};
const geography=[
 textAt('SCOTLAND',-4.3,56.9,'uk-place-label'),
 textAt('ENGLAND',-1.7,52.7,'uk-place-label'),
 textAt('WALES',-4.1,52.4,'uk-place-label'),
 textAt('N. IRELAND',-7.0,54.78,'uk-place-label'),
 textAt('IRELAND',-8.05,53.2,'uk-place-label'),
 textAt('ATLANTIC',-12.45,56.0,'uk-sea-label'),
 textAt('NORTH SEA',3.2,55.3,'uk-sea-label'),
 textAt('ENGLISH CHANNEL',-1.65,49.72,'uk-sea-label')
].join('');

// Static hero map (kept for the landing hero, now interactive-safe by default).
export function renderAirportMap(airports,from,to){
 if(!from||!to)return '';
 const routeLocated=located(from)&&located(to)&&from.id!==to.id;
 let route='';
 if(routeLocated){
  const [x1,y1]=project(from.lon,from.lat),[x2,y2]=project(to.lon,to.lat);
  const distance=Math.hypot(x2-x1,y2-y1);
  const lift=Math.min(32,Math.max(7,distance*.20));
  const cy=Math.max(9,(y1+y2)/2-lift);
  const d=`M${x1},${y1} Q${(x1+x2)/2},${cy} ${x2},${y2}`;
  route=`<path class="uk-route-glow" d="${d}"/><path class="uk-route-line" d="${d}"/>`;
 }
 const markers=airports.filter(located).map(p=>{
  const [x,y]=project(p.lon,p.lat),active=p.id===from.id||p.id===to.id;
  const other=p.id===from.id?to:from;
  let side=x>mapWidth-35?-1:1;
  if(active&&located(other)){
   const [ox,oy]=project(other.lon,other.lat);
   if(Math.hypot(x-ox,y-oy)<45)side=x<ox?-1:1;
  }
  const dot=`<circle class="uk-airport${active?' active':''}" cx="${x}" cy="${y}" r="${active?4.8:2.3}"><title>${escape(p.name||p.city)} · ${escape(p.icao||p.id)}</title></circle>`;
  return active?`<circle class="uk-airport-halo" cx="${x}" cy="${y}" r="10"/>${dot}<text class="uk-airport-code" x="${x+side*9}" y="${y>15?y-8:y+12}" text-anchor="${side<0?'end':'start'}">${escape(p.id)}</text>`:dot;
 }).join('');
 const status=routeLocated?'Selected route · illustrative':'Selected airport coordinates unavailable';
 return `<div class="map-title"><span class="map-dot"></span> UK airport network <small>${status}</small></div><svg class="uk-network" viewBox="0 0 ${mapWidth} ${mapHeight}" role="img" aria-label="Geographic UK airport network: ${escape(from.city)} to ${escape(to.city)}. Illustrative, not for navigation."><defs><pattern id="uk-grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="#719d97" stroke-width=".45" opacity=".2"/></pattern></defs><rect width="${mapWidth}" height="${mapHeight}" fill="url(#uk-grid)"/>${land}${geography}${route}${markers}<text x="10" y="331" fill="#88aaa6" font-size="8">Natural Earth · mapped airports only</text></svg><div class="map-route"><span>${escape(from.city)}</span><b>↗</b><span>${escape(to.city)}</span></div>`;
}

// Static range map: shows an aircraft's base, how far it can fly (maxRangeKm) and
// its operating radius around that base (maxDistanceKm), plus listed service airports.
export function renderRangeMap(base,{rangeKm=null,radiusKm=null,serviceAirports=[]}={}){
 const kmToUnits=27.2/111;
 const hasBase=located(base);
 const [bx,by]=hasBase?project(base.lon,base.lat):[mapWidth/2,mapHeight/2];
 const ring=(km,cls,label)=>{
  const r=km*kmToUnits;
  return `<circle class="${cls}" cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="${r.toFixed(1)}"/>${label?`<text class="range-ring-label" x="${bx.toFixed(1)}" y="${(by-r-5).toFixed(1)}" text-anchor="middle">${label}</text>`:''}`;
 };
 let layers='';
 if(Number.isFinite(radiusKm)&&radiusKm>0)layers+=ring(radiusKm,'range-ring operating',`${radiusKm} km`);
 if(Number.isFinite(rangeKm)&&rangeKm>0)layers+=ring(rangeKm,'range-ring flight',`${rangeKm} km`);
 const service=serviceAirports.filter(a=>located(a)&&a.id!==base?.id).map(a=>{
  const [x,y]=project(a.lon,a.lat);
  return `<circle class="picker-dot near" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3"/>`;
 }).join('');
 const marker=hasBase?`<circle class="range-base-halo" cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="11"/><circle class="range-base" cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="5"/><text class="range-base-glyph" x="${bx.toFixed(1)}" y="${(by+4.5).toFixed(1)}" text-anchor="middle">✈</text><text class="uk-airport-code" x="${(bx+9).toFixed(1)}" y="${(by-9).toFixed(1)}">${escape(base.icao||base.id)}</text>`:'';
 return `<svg class="range-svg" viewBox="0 0 ${mapWidth} ${mapHeight}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Aircraft base map${hasBase?`: ${escape(base.city||base.id)}${Number.isFinite(rangeKm)&&rangeKm>0?`, maximum range ${rangeKm} km`:''}${Number.isFinite(radiusKm)&&radiusKm>0?`, operating radius ${radiusKm} km`:''}. Illustrative, not for navigation.`:'. Illustrative, not for navigation.'}"><rect width="${mapWidth}" height="${mapHeight}" fill="url(#uk-grid)"/>${land}${layers}${service}${marker}</svg>`;
}

// ---------- Interactive picker map ----------

// Pan/zoom state is per mounted map instance.
export function createPickerMap(container,{airports,onSelect,selected=()=>[],maxSelect=0}){
 const maxScale=8,minScale=1;
 const state={scale:1,x:0,y:0,userPos:null,userAccuracy:null,nearbyOnly:false,searchPos:null,searchLabel:null};
 const clampPan=()=>{
  const vw=mapWidth*state.scale,vh=mapHeight*state.scale;
  state.x=Math.min(0,Math.max(mapWidth-vw,state.x));
  state.y=Math.min(0,Math.max(mapHeight-vh,state.y));
 };
 const nearby=()=>state.userPos
  ?airports.filter(located).map(p=>({p,km:haversineKm(state.userPos,{lat:p.lat,lon:p.lon})}))
   .sort((a,b)=>a.km-b.km).slice(0,8)
  :[];

 container.innerHTML=`<div class="picker-map" role="group" aria-label="Airport map picker">
  <div class="picker-canvas" tabindex="0" aria-label="Map. Drag to pan, scroll or buttons to zoom, tap an airport dot to select.">
   <svg class="picker-svg" viewBox="0 0 ${mapWidth} ${mapHeight}" preserveAspectRatio="xMidYMid meet"><defs><pattern id="picker-grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="#719d97" stroke-width=".45" opacity=".2"/></pattern></defs><g class="picker-world"><rect width="${mapWidth}" height="${mapHeight}" fill="url(#picker-grid)"/>${land}${geography}<g class="picker-airports"></g><g class="picker-user"></g></g></svg>
  </div>
  <div class="picker-search" role="search"><input type="search" class="picker-search-input" placeholder="Town, city or postcode" aria-label="Search for a town, city or postcode" autocomplete="off"><button type="button" class="picker-btn picker-search-go" data-act="search-go" aria-label="Search location">Go</button></div>
  <div class="picker-controls">
   <button type="button" class="picker-btn" data-act="zoom-in" aria-label="Zoom in">+</button>
   <button type="button" class="picker-btn" data-act="zoom-out" aria-label="Zoom out">−</button>
   <button type="button" class="picker-btn picker-btn-near" data-act="near-me" aria-label="Show airports near me">◎ Near me</button>
   <div class="pan-cluster" role="group" aria-label="Pan the map">
    <button type="button" class="picker-btn pan-up" data-act="pan-up" aria-label="Pan up">▲</button>
    <button type="button" class="picker-btn pan-left" data-act="pan-left" aria-label="Pan left">◀</button>
    <button type="button" class="picker-btn pan-right" data-act="pan-right" aria-label="Pan right">▶</button>
    <button type="button" class="picker-btn pan-down" data-act="pan-down" aria-label="Pan down">▼</button>
   </div>
  </div>
  <div class="picker-hint" role="status" aria-live="polite"></div>
  <div class="picker-tip" role="tooltip" hidden></div>
 </div>`;

 const svg=container.querySelector('.picker-svg');
 const world=container.querySelector('.picker-world');
 const gAirports=container.querySelector('.picker-airports');
 const gUser=container.querySelector('.picker-user');
 const hint=container.querySelector('.picker-hint');
 const nearBtn=container.querySelector('[data-act="near-me"]');

 const apply=()=>{
  clampPan();
  world.setAttribute('transform',`translate(${state.x},${state.y}) scale(${state.scale})`);
  svg.classList.toggle('zoomed',state.scale>1.05);
  renderAirports();renderUser();
 };
 const toMapCoords=(clientX,clientY)=>{
  const r=svg.getBoundingClientRect();
  // preserveAspectRatio="xMidYMid meet" letterboxes; account for it.
  const s=Math.min(r.width/mapWidth,r.height/mapHeight);
  const offX=(r.width-mapWidth*s)/2,offY=(r.height-mapHeight*s)/2;
  return [((clientX-r.left-offX)/s-state.x)/state.scale,((clientY-r.top-offY)/s-state.y)/state.scale];
 };
 const focus=(lon,lat,scale)=>{
  state.scale=scale||Math.max(state.scale,2.6);
  const [x,y]=project(lon,lat);
  state.x=mapWidth/2-x*state.scale;
  state.y=mapHeight/2-y*state.scale;
  clampPan();apply();
 };

 function renderAirports(){
  // Read the live getter: a mount-time snapshot goes stale after onSelect.
  const chosen=new Set(selected());
  const nearIds=new Set(nearby().map(n=>n.p.id));
  const k=state.scale;
  gAirports.innerHTML=airports.filter(located).map(p=>{
   const [x,y]=project(p.lon,p.lat);
   const isSel=chosen.has(p.id),isNear=nearIds.has(p.id);
   let dot=`<circle class="picker-dot${isSel?' selected':''}${isNear?' near':''}" data-id="${escape(p.id)}" cx="${x}" cy="${y}" r="${(isSel?5:isNear?4:2.6)/k}" tabindex="0" role="button" aria-label="${escape(isSel?'Deselect':'Select')} ${escape(p.name||p.city)} (${escape(p.icao||p.id)})"><title>${escape(p.name||p.city)} · ${escape(p.icao||p.id)}</title></circle>`;
   if(isSel)dot=`<circle class="uk-airport-halo" cx="${x}" cy="${y}" r="${10/k}"/>`+dot;
   // Dedicated class: .uk-airport-code's CSS font-size would override the
   // zoom-compensating font-size attribute and blow the codes up when zoomed.
   if((isSel||isNear)&&k>1.4)dot+=`<text class="picker-code" x="${x+7/k}" y="${y-7/k}" font-size="${11/k}" stroke-width="${3/k}">${escape(p.id)}</text>`;
   return dot;
  }).join('');
 }
 function renderUser(){
  let html='';
  if(state.searchPos){
   const [sx,sy]=project(state.searchPos.lon,state.searchPos.lat);
   const k=state.scale;
   html+=`<g class="picker-search-pin" transform="translate(${sx.toFixed(1)},${sy.toFixed(1)}) scale(${(1/k).toFixed(2)})"><path d="M0 1C-4.5 1 -7 -1.8 -7 -5.4 -7 -9.9 -3.8 -12 0 -12 3.8 -12 7 -9.9 7 -5.4 7 -1.8 4.5 1 0 1Z" class="picker-search-pin-body"/><circle cy="-5.4" r="2.1" class="picker-search-pin-hole"/><text class="picker-search-pin-label" y="-15" text-anchor="middle" font-size="8.5">${escape(state.searchLabel||'')}</text></g>`;
  }
  if(!state.userPos){gUser.innerHTML=html;return;}
  const [x,y]=project(state.userPos.lon,state.userPos.lat);
  // 1° of latitude ≈ 111 km; the projection uses 27.2 map units per degree.
  const kmToUnits=27.2/111;
  const k=state.scale;
  const rings=[10,25,50,100].map(km=>{
   const r=km*kmToUnits;
   return `<circle class="picker-ring" cx="${x}" cy="${y}" r="${r.toFixed(1)}" vector-effect="non-scaling-stroke"/><text class="picker-ring-label" x="${x}" y="${(y-r-3/k).toFixed(1)}" font-size="${(8.5/k).toFixed(1)}">${km} km</text>`;
  }).join('');
  const acc=Math.max(2,(state.userAccuracy||0)*0.008);
  gUser.innerHTML=`${html}${rings}<circle class="picker-user-accuracy" cx="${x}" cy="${y}" r="${acc.toFixed(1)}"/><circle class="picker-user-loc" cx="${x}" cy="${y}" r="${(4.5/k).toFixed(1)}"/><circle class="picker-user-pulse" cx="${x}" cy="${y}" r="${(9/k).toFixed(1)}"/>`;
 }
 function setHint(text){hint.textContent=text||'';}

 nearBtn.onclick=()=>{
  if(!('geolocation' in navigator)){setHint('Location not available in this browser.');return;}
  setHint('Finding your location…');
  navigator.geolocation.getCurrentPosition(pos=>{
   state.userPos={lat:pos.coords.latitude,lon:pos.coords.longitude};
   state.userAccuracy=pos.coords.accuracy;
   focus(state.userPos.lon,state.userPos.lat,3.2);
   const list=nearby();
   setHint(list.length?`Nearest: ${list.slice(0,5).map(n=>`${n.p.city} (${Math.round(n.km)} km)`).join(' · ')}. Tap a dot to select.`:'No mapped airports within range.');
   nearBtn.classList.add('on');
  },err=>setHint(err.code===err.PERMISSION_DENIED?'Location permission denied. Pan and zoom to find airports instead.':'Could not get your location. Pan and zoom to find airports instead.'),{enableHighAccuracy:true,timeout:10000,maximumAge:60000});
 };
 container.querySelector('[data-act="zoom-in"]').onclick=()=>{const c=[mapWidth/2,mapHeight/2];zoomAt(c[0],c[1],1.5);};
 container.querySelector('[data-act="zoom-out"]').onclick=()=>{const c=[mapWidth/2,mapHeight/2];zoomAt(c[0],c[1],1/1.5);};
 const canvas=container.querySelector('.picker-canvas');
 // Pan pad: move the map a quarter-canvas per press.
 const panBy=dx=>{state.x+=dx[0];state.y+=dx[1];clampPan();apply();};
 container.querySelector('[data-act="pan-up"]').onclick=()=>panBy([0,0.3*mapHeight]);
 container.querySelector('[data-act="pan-down"]').onclick=()=>panBy([0,-0.3*mapHeight]);
 container.querySelector('[data-act="pan-left"]').onclick=()=>panBy([0.3*mapWidth,0]);
 container.querySelector('[data-act="pan-right"]').onclick=()=>panBy([-0.3*mapWidth,0]);
 // Hover tooltip: richer details for the airport under the pointer.
 const tip=container.querySelector('.picker-tip');
 // Static 3×2 OpenStreetMap tile mosaic for the hover tooltip: shows the airport's
 // surroundings (towns, roads) without spinning up a Leaflet instance per hover.
 const TILE=80,HOVER_Z=11;
 const hoverMap=p=>{
  const n=2**HOVER_Z,cols=3,rows=2;
  const xf=(p.lon+180)/360*n;
  const latR=p.lat*Math.PI/180;
  const yf=(1-Math.log(Math.tan(latR)+1/Math.cos(latR))/Math.PI)/2*n;
  const x0=Math.floor(xf)-1,y0=Math.floor(yf)-1;
  let imgs='';
  for(let dy=0;dy<rows;dy++)for(let dx=0;dx<cols;dx++){
   const x=((x0+dx)%n+n)%n,y=Math.min(Math.max(y0+dy,0),n-1);
   imgs+=`<img src="https://tile.openstreetmap.org/${HOVER_Z}/${x}/${y}.png" alt="" loading="lazy" draggable="false">`;
  }
  const mx=((xf-x0)*TILE).toFixed(1),my=((yf-y0)*TILE).toFixed(1);
  return `<div class="picker-tip-map" aria-hidden="true">${imgs}<span class="picker-tip-marker" style="left:${mx}px;top:${my}px"></span>${p.city?`<span class="picker-tip-near">Near ${escape(p.city)}</span>`:''}<span class="picker-tip-attrib">© OpenStreetMap</span></div>`;
 };
 const kmText=p=>{let ref=null,refLabel='';if(state.userPos){ref=state.userPos;refLabel='from you';}else if(state.searchPos){ref=state.searchPos;refLabel=`from ${state.searchLabel||'your search'}`;}
  return ref?` · ${Math.round(haversineKm(ref,{lat:p.lat,lon:p.lon}))} km ${refLabel}`:'';};
 canvas.addEventListener('pointerover',e=>{
  const dot=e.target.closest?e.target.closest('.picker-dot'):null;
  if(!dot){tip.hidden=true;return;}
  const p=airports.find(a=>a.id===dot.dataset.id);if(!p)return;
  const isSel=selected().includes(p.id);
  const bits=[p.icao&&p.icao!==p.id?p.icao:p.id,p.size&&p.size!=='small_airport'?p.size.replace(/_/g,' '):null].filter(Boolean);
  tip.innerHTML=`<strong>${escape(p.name||p.city)}</strong><span>${escape(bits.join(' · '))}${kmText(p)}</span><em>${p.scheduled?'Scheduled airline service listed':'No scheduled airline service'} · tap to ${isSel?'remove from':'add to'} selection</em>${hoverMap(p)}`;
  tip.hidden=false;
 });
 canvas.addEventListener('pointermove',e=>{
  if(tip.hidden)return;
  const r=canvas.getBoundingClientRect();
  tip.style.left=Math.max(8,Math.min(r.width-190,e.clientX-r.left+12))+'px';
  tip.style.top=Math.max(8,e.clientY-r.top+12)+'px';
 });
 canvas.addEventListener('pointerout',e=>{if(!e.relatedTarget||!e.relatedTarget.closest||!e.relatedTarget.closest('.picker-dot'))tip.hidden=true;});
 function zoomAt(mx,my,factor){
  const ns=Math.min(maxScale,Math.max(minScale,state.scale*factor));
  const k=ns/state.scale;
  state.x=mx-(mx-state.x)*k;
  state.y=my-(my-state.y)*k;
  state.scale=ns;clampPan();apply();
 }

 // Pointer events: pan by drag, tap (no movement) to select, pinch to zoom.
 let dragging=null;
 const pointers=new Map();
 let pinch=null;
 canvas.addEventListener('pointerdown',e=>{
  e.preventDefault();
  dragging={x:e.clientX,y:e.clientY,moved:false};
  pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(pointers.size===2){dragging=null;const [a,b]=[...pointers.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),cx:(a[0]+b[0])/2,cy:(a[1]+b[1])/2};}
  canvas.setPointerCapture(e.pointerId);
 });
 canvas.addEventListener('pointermove',e=>{
  if(!dragging)return;
  const dx=e.clientX-dragging.x,dy=e.clientY-dragging.y;
  if(Math.abs(dx)+Math.abs(dy)>4)dragging.moved=true;
  if(!dragging.moved)return;
  const r=svg.getBoundingClientRect();
  const s=Math.min(r.width/mapWidth,r.height/mapHeight);
  state.x+=dx/s;state.y+=dy/s;
  dragging.x=e.clientX;dragging.y=e.clientY;
  clampPan();apply();
 });
 // Keyboard: Enter or Space activates a focused airport dot.
 canvas.addEventListener('keydown',e=>{
  if(e.key!=='Enter'&&e.key!==' ')return;
  const dot=e.target&&e.target.closest?e.target.closest('.picker-dot'):null;
  if(!dot)return;
  e.preventDefault();
  const p=airports.find(a=>a.id===dot.dataset.id);
  if(p&&onSelect)onSelect(p);
 });

 canvas.addEventListener('pointerup',e=>{
  dropPointer(e);
  const wasTap=dragging&&!dragging.moved;
  dragging=null;
  if(!wasTap)return;
  const [mx,my]=toMapCoords(e.clientX,e.clientY);
  // Nearest airport within a tap tolerance (12 map units).
  let best=null,bestD=12;
  for(const p of airports.filter(located)){
   const [x,y]=project(p.lon,p.lat);
   const d=Math.hypot(x-mx,y-my);
   if(d<bestD){bestD=d;best=p;}
  }
  if(best&&onSelect)onSelect(best);
  else if(bestD>=12)setHint('Tap directly on an airport dot.');
 });

 canvas.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId))return;
  pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(pointers.size===2&&pinch){
   const [a,b]=[...pointers.values()];
   const d=Math.hypot(a[0]-b[0],a[1]-b[1]);
   const r=svg.getBoundingClientRect();
   const s=Math.min(r.width/mapWidth,r.height/mapHeight);
   const offX=(r.width-mapWidth*s)/2,offY=(r.height-mapHeight*s)/2;
   // zoomAt expects viewBox (screen) coords, not world coords.
   const mx=(pinch.cx-r.left-offX)/s;
   const my=(pinch.cy-r.top-offY)/s;
   if(d>10)zoomAt(mx,my,d/pinch.d);
   pinch.d=d;pinch.cx=(a[0]+b[0])/2;pinch.cy=(a[1]+b[1])/2;
  }
 });
 const dropPointer=e=>{pointers.delete(e.pointerId);if(pointers.size<2)pinch=null;};
 canvas.addEventListener('pointerup',dropPointer);
 canvas.addEventListener('pointercancel',dropPointer);

 // Wheel zoom around the cursor.
 canvas.addEventListener('wheel',e=>{
  e.preventDefault();
  const r=svg.getBoundingClientRect();
  const s=Math.min(r.width/mapWidth,r.height/mapHeight);
  const offX=(r.width-mapWidth*s)/2,offY=(r.height-mapHeight*s)/2;
  // zoomAt expects viewBox (screen) coords, not world coords.
  const mx=(e.clientX-r.left-offX)/s;
  const my=(e.clientY-r.top-offY)/s;
  zoomAt(mx,my,e.deltaY<0?1.18:1/1.18);
 },{passive:false});

 // Location search: town, city or postcode via free postcodes.io lookups.
 const searchForm=container.querySelector('.picker-search');
 const searchInput=container.querySelector('.picker-search-input');
 const FULL_POSTCODE=/^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/;
 const OUTWARD_CODE=/^[A-Z]{1,2}\d[A-Z\d]?$/;
 const searchCache=new Map();
 async function geocodeLocation(q){
  const norm=q.trim().toUpperCase();
  if(!norm)return null;
  if(searchCache.has(norm))return searchCache.get(norm);
  let out=null;
  const compact=norm.replace(/\s+/g,'');
  try{
   if(FULL_POSTCODE.test(norm)){
    const j=await(await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(compact)}`)).json();
    if(j&&j.status===200&&j.result)out={lat:j.result.latitude,lon:j.result.longitude,label:j.result.postcode};
   }else if(OUTWARD_CODE.test(norm)){
    const j=await(await fetch(`https://api.postcodes.io/outcodes/${encodeURIComponent(compact)}`)).json();
    if(j&&j.status===200&&j.result)out={lat:j.result.latitude,lon:j.result.longitude,label:j.result.outcode};
   }
   if(!out){
    const j=await(await fetch(`https://api.postcodes.io/places?q=${encodeURIComponent(norm)}&limit=10`)).json();
    if(j&&j.status===200&&Array.isArray(j.result)&&j.result.length){
     // Several places share a name (a minor "Brighton" hamlet sits near Newquay).
     // Keep exact-name matches in the API's relevance order, but prefer
     // City/Town-classified results when any exist.
     const lower=norm.toLowerCase();
     const exact=j.result.filter(p=>(p.name_1||'').toLowerCase()===lower);
     const major=exact.filter(p=>['city','town'].includes((p.local_type||'').toLowerCase()));
     const p=major[0]||exact[0]||j.result[0];
     out={lat:p.latitude,lon:p.longitude,label:p.name_1||p.name1||p.parish||'match'};
    }
   }
  }catch{}
  searchCache.set(norm,out);
  return out;
 }
 // Enter in the input triggers the search (a <form> can't be used here:
 // the travel pickers already sit inside the outer booking <form>).
 const runSearch=async()=>{
  const q=searchInput.value.trim();
  if(!q)return;
  setHint('Searching…');
  const res=await geocodeLocation(q);
  if(!res){setHint(`No place found for “${q}”. Try a town, city or full postcode.`);return;}
  state.searchPos={lat:res.lat,lon:res.lon};state.searchLabel=res.label;
  focus(res.lon,res.lat,Math.max(state.scale,3.2));
  setHint(`Showing near ${res.label}. Tap an airport dot to select it.`);
 };
 searchForm.addEventListener('submit',e=>e.preventDefault());
 searchForm.querySelector('[data-act="search-go"]').addEventListener('click',runSearch);
 searchInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();runSearch();}});

 apply();
 return {
  focus,
  setUser(lat,lon,accuracy){state.userPos={lat,lon};state.userAccuracy=accuracy;apply();},
  refresh(){renderAirports();},
  state,
  haversineKm
 };
}

// Great-circle distance in km between two {lat,lon} points.
export function haversineKm(a,b){
 const R=6371,toR=d=>d*Math.PI/180;
 const dLat=toR(b.lat-a.lat),dLon=toR(b.lon-a.lon);
 const h=Math.sin(dLat/2)**2+Math.cos(toR(a.lat))*Math.cos(toR(b.lat))*Math.sin(dLon/2)**2;
 return 2*R*Math.asin(Math.sqrt(h));
}
