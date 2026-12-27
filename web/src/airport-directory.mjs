import {privateAirstrips} from './private-airstrips.mjs';
import {airstripDetails,airstripDetailsMetadata} from './airstrip-details-data.mjs';
import {airstripOperatorDetails} from './airstrip-operator-details.mjs';
import {directoryAirport} from './airport-details.mjs';
import {coastlines,coastlinePath,project,mapWidth,mapHeight} from './uk-coastline.mjs';

const regions={'GB-ENG':'England','GB-SCT':'Scotland','GB-WLS':'Wales','GB-NIR':'Northern Ireland'};
// Free UK postcode geocoding: postcodes.io (open data, no API key). Full postcodes and outward codes.
const FULL_POSTCODE=/^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;
const OUTWARD_CODE=/^[A-Z]{1,2}\d[A-Z\d]?$/i;
async function geocodePostcode(query){
 const norm=query.toUpperCase().replace(/[^A-Z0-9]/g,'');
 try{
  if(FULL_POSTCODE.test(norm)){
   const j=await(await fetch(`https://api.postcodes.io/postcodes/${norm}`)).json();
   if(j.status===200&&j.result?.latitude)return {lat:j.result.latitude,lon:j.result.longitude,label:j.result.postcode};
  }
  if(OUTWARD_CODE.test(norm)){
   const j=await(await fetch(`https://api.postcodes.io/outcodes/${norm}`)).json();
   if(j.status===200&&j.result?.latitude)return {lat:j.result.latitude,lon:j.result.longitude,label:j.result.outcode};
  }
 }catch{/* offline or unknown: fall through to text search */}
 return null;
}
const distanceKm=(a,spot)=>{
 const R=6371,toR=d=>d*Math.PI/180;
 const dLat=toR(spot.lat-a.lat),dLon=toR(spot.lon-a.lon);
 const h=Math.sin(dLat/2)**2+Math.cos(toR(spot.lat))*Math.cos(toR(a.lat))*Math.sin(dLon/2)**2;
 return 2*R*Math.asin(Math.sqrt(h));
};
const sizes={airstrip_candidate:'Unverified airstrip candidate',private_airstrip:'Private / permission-controlled',small_airport:'Small airfield',medium_airport:'Regional / medium airport',large_airport:'Large airport'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const located=a=>Number.isFinite(a?.lat)&&Number.isFinite(a?.lon);
const land=coastlines.map(s=>`<path class="uk-land${s.uk?'':' context'}" d="${coastlinePath(s.polygons)}"/>`).join('');
const sizeLabel=a=>sizes[a.size]||'Aerodrome';
const metric=ft=>Number.isFinite(ft)?Math.round(ft*0.3048).toLocaleString('en-GB')+' m':'';
const link=(url,label)=>typeof url==='string'&&/^https:\/\//.test(url)?`<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)} ↗</a>`:'';
const surfaceLabel=s=>({GRASS:'Grass',TURF:'Grass / turf',GRS:'Grass',ASPH:'Asphalt',CONC:'Concrete',GRVL:'Gravel'}[String(s).toUpperCase()]||s);
function runwayText(r){
 const dimensions=[metric(r.lengthFt),metric(r.widthFt)].filter(Boolean).join(' × ');
 return [dimensions,surfaceLabel(r.surface),r.listedClosed===true?'Listed closed':null].filter(Boolean).join(' · ')||'Dimensions / surface not published';
}
function researchLabel(a){
 const type=a.operatorDetails?.sourceType;
 return type==='historical-reference'?'Archive reference available':type==='based-organisation'?'Based organisation information':a.operatorDetails?'Operator information available':sizeLabel(a);
}
function referenceFacts(a,compact=false){
 const d=a.referenceDetails,o=a.operatorDetails;
 if(!a.directoryOnly)return [];
 const runway=o?.publishedRunway||d?.runways?.map(runwayText).join('; ');
 const facts=[['Operator',o?.operator],['Based organisation',o?.organisation],['Published access',o?.publishedAccess],['Runway reference',runway],['Historical runway reference',o?.historicalRunway],['Elevation',Number.isFinite(a.elevationFt??d?.elevationFt)?(a.elevationFt??d.elevationFt).toLocaleString('en-GB')+' ft':null],['Address',o?.address],['Facilities',o?.facilities]];
 if(!compact&&o)facts.push(['Fuel (published)',o.fuel],['Road visits',o.roadVisit],['Public contact email',o.contactEmail],['Public contact phone',o.contactPhone],['Research source',researchLabel(a)],['Source checked',o.checkedDate]);
 if(!compact)facts.push(['Local reference code',d?.localCode],['Runway data',runway?null:'No published runway details in source']);
 return facts.filter(([,v])=>v);
}
function referenceLinks(a){
 const d=a.referenceDetails,o=a.operatorDetails;
 return [...new Map([
  [o?.operatorWebsite,o?.sourceType==='based-organisation'?'Based organisation information':'Operator information'],
  [o?.referenceWebsite,'Historical reference'],[o?.additionalSource,'Additional source'],
  [a.website||d?.website,'Listed website'],[d?.wiki,'Wikipedia'],[d?.sourceUrl||a.source,'Airfield reference']
 ].filter(([url])=>url).reverse()).entries()].reverse().map(([url,label])=>link(url,label)).filter(Boolean).join(' · ');
}
function operatorFacts(a){
 const o=a.operatorDetails;if(!o||o.sourceType==='historical-reference')return null;
 const contact=[o.contactEmail,o.contactPhone].filter(Boolean).join(' · ');
 const facts=[[o.sourceType==='based-organisation'?'Based organisation':'Operator',o.operator||o.organisation],['Published address',o.address],['Published contact',contact],['Published access policy',o.publishedAccess],['Landing fees (published)',o.publishedFees],['Opening hours (published)',o.publishedOpening],['Facilities (published)',o.publishedFacilities||o.facilities],['Fuel (published)',o.publishedFuel||o.fuel],['Flying clubs',o.flyingClubs],['Runway (published)',o.publishedRunway]];
 return {checked:o.checkedDate,facts:facts.filter(([,v])=>v)};

}
function referenceNotice(a){
 if(a.operatorDetails?.sourceType==='historical-reference')return 'Historical evidence only; present operating status and access have not been confirmed.';
 return a.operatorDetails?.publishedAccess?'Published access policy is not current permission. Confirm with the operator. Information only; not for flight planning.':'Access and operating status unverified. Confirm with the operator. Information only; not for flight planning.';
}

export function airportDirectoryData(airports){
 const existingCodes=new Set(airports.map(a=>a.icao));
 return [...airports.map(a=>({...directoryAirport(a),operatorDetails:airstripOperatorDetails[a.id]||null})),...privateAirstrips.filter(a=>!existingCodes.has(a.icao)).map(a=>({...a,referenceDetails:airstripDetails[a.id],operatorDetails:airstripOperatorDetails[a.id]}))].sort((a,b)=>a.catalogueName.localeCompare(b.catalogueName,'en-GB'));
}
export function hasAirportDirections(a){
 if(a.operatorDetails?.roadRestricted===true)return false;
 return !a.directoryOnly||Boolean(a.operatorDetails?.roadDestination)||a.size==='private_airstrip';
}
export function airportDirections(a){
 // Search by public airport name and town: airfield reference coordinates can be on a runway rather than at a road entrance.
 const destination=a.operatorDetails?.roadDestination||[a.name||a.catalogueName,a.town||a.city,'United Kingdom'].filter(Boolean).join(', ');
 return {
  google:`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}&travelmode=driving`,
  waze:`https://waze.com/ul?q=${encodeURIComponent(destination)}&utm_source=flypool`
 };
}
export function airportDirectoryMarkup(){
 return `<section id="airports" hidden><div class="page-heading airport-page-heading"><div><h1>Explore UK airports</h1><p>Discover regional airports and smaller airfields near you.</p></div><span class="airport-directory-total" id="airportDirectoryTotal"></span></div>
 <div class="airport-filters panel"><label>Search airports<input type="search" id="airportSearch" placeholder="Airfield, operator, place or postcode" autocomplete="off"></label><label>Country<select id="airportRegion"><option value="">All UK countries</option><option value="GB-ENG">England</option><option value="GB-SCT">Scotland</option><option value="GB-WLS">Wales</option><option value="GB-NIR">Northern Ireland</option></select></label><label>Airport type<select id="airportSize"><option value="">All airport types</option><option value="private_airstrip">Documented private / permission-controlled</option><option value="airstrip_candidate">Unverified airstrip candidates</option><option value="small_airport">Small airfields</option><option value="medium_airport">Regional / medium airports</option><option value="large_airport">Large airports</option></select></label><button type="button" class="plain" id="airportClear">Clear filters</button></div>
 <div class="airport-explorer"><div class="airport-map-panel panel"><div class="airport-map-heading"><div><h2>Airport network</h2><p id="airportCount" role="status"></p></div><div class="airport-map-controls"><button type="button" id="airportZoomOut" aria-label="Zoom out">−</button><button type="button" id="airportZoomIn" aria-label="Zoom in">+</button><button type="button" id="airportMapReset" aria-label="Reset map view">↺</button></div></div><div class="airport-map-canvas" id="airportMapCanvas"></div><div class="airport-leaflet" id="airportLeaflet" hidden></div><div class="airport-map-legend"><span><i class="airport-legend-private"></i> Documented private / permission-controlled</span><span><i class="airport-legend-candidate"></i> Unverified candidate</span><span><i class="airport-legend-small"></i> Small</span><span><i class="airport-legend-medium"></i> Regional</span><span><i class="airport-legend-large"></i> Large</span><span><i class="airport-legend-selected"></i> Selected</span></div><p class="airport-map-credit">Coastline: Natural Earth · Map data © OpenStreetMap contributors · Airport reference data: OurAirports · Not for flight navigation</p></div>
 <div class="airport-sidebar"><div class="panel airport-details" id="airportDetails" aria-live="polite"><h2>Select an airport</h2><p>Choose a marker or an airport from the list to view its details and directions.</p></div><div class="panel airport-list-panel"><div class="section-heading"><h2>Airport directory</h2><span id="airportListCount" class="airport-list-count"></span></div><div id="airportDirectoryList" class="airport-directory-list"></div></div></div></div>
 <div class="info airport-disclaimer"><strong>Directory, not confirmed services.</strong> Combines the existing CAA directory snapshot with additional publicly documented private, unlicensed and permission-controlled sites. Purple markers are documented additional sites; grey markers are unverified candidates from OurAirports, not confirmed private airstrips. Neither is available for FlyPool travel requests. Some sites are private, restricted, seasonal or require prior permission. Airfield category and scheduled service information do not establish suitability for small aircraft or commercial passenger operations. Confirm access and the appropriate passenger entrance with the airport before travelling.</div></section>`;
}

export function initAirportDirectory(root,airports,onUse){
 const data=airportDirectoryData(airports), byId=new Map(data.map(a=>[a.id,a]));
 const $=s=>root.querySelector(s);
 let selected=null,zoom=1,center=[mapWidth/2,mapHeight/2],results=data,postcodeSpot=null,postcodeTimer=null,postcodeSeq=0,postcodePin=null;
 $('#airportDirectoryTotal').textContent=`${data.length} aerodromes`;
 function getResults(){
  const q=$('#airportSearch').value.toLowerCase().trim(), region=$('#airportRegion').value,size=$('#airportSize').value;
  const filtered=data.filter(a=>(!region||a.region===region)&&(!size||a.size===size)&&(!q||postcodeSpot||[a.name,a.catalogueName,a.city,a.town,a.icao,a.referenceIcao,a.iata,regions[a.region],a.operatorDetails?.operator,a.operatorDetails?.organisation,a.operatorDetails?.address,a.referenceDetails?.municipality].join(' ').toLowerCase().includes(q)));

  // Postcode search: rank mapped airports by distance from the resolved location.
  if(postcodeSpot)return filtered.filter(located).map(a=>({...a,postcodeKm:distanceKm(a,postcodeSpot)})).sort((a,b)=>a.postcodeKm-b.postcodeKm);
  return filtered;
 }
 function updateView(){
  const svg=$('#airportMapCanvas svg');if(!svg)return;
  const w=mapWidth/zoom,h=mapHeight/zoom;
  center=[Math.min(mapWidth-w/2,Math.max(w/2,center[0])),Math.min(mapHeight-h/2,Math.max(h/2,center[1]))];
  svg.setAttribute('viewBox',`${center[0]-w/2} ${center[1]-h/2} ${w} ${h}`);
  svg.querySelectorAll('.airport-marker').forEach(m=>m.setAttribute('transform',`translate(${m.dataset.x} ${m.dataset.y}) scale(${1/Math.sqrt(zoom)})`));
  $('#airportZoomOut').disabled=zoom<=1;$('#airportZoomIn').disabled=zoom>=5;
 }
 function drawMap(){
  const markers=results.filter(located).sort((a,b)=>Number(a.id===selected)-Number(b.id===selected)).map(a=>{
   const [x,y]=project(a.lon,a.lat),active=a.id===selected,cls=a.size==='airstrip_candidate'?'candidate':a.directoryOnly?'private':a.size==='small_airport'?'small':a.size==='large_airport'?'large':'medium';
   return `<g class="airport-marker ${cls}${active?' selected':''}" role="button" tabindex="0" aria-label="${esc(a.catalogueName)} · ${esc(a.icao)}" aria-pressed="${active}" data-airport-id="${esc(a.id)}" data-x="${x}" data-y="${y}" transform="translate(${x} ${y})"><title>${esc(a.name)} · ${esc(a.icao)}</title><circle class="airport-marker-hit" r="7"/>${active?'<circle class="airport-selected-ring" r="8"/>':''}<circle class="airport-marker-dot" r="${active?4.5:3}"/>${active?`<text class="airport-marker-code" x="8" y="-7">${esc(a.iata||a.icao)}</text>`:''}</g>`;
  }).join('');
  let spot='';
  if(postcodeSpot&&located(postcodeSpot)){
   const [x,y]=project(postcodeSpot.lon,postcodeSpot.lat);
   spot=`<g id="postcodeSpotSvg" transform="translate(${x} ${y})"><circle r="6" class="postcode-pin"/><circle r="11" class="postcode-pin-ring"/><text class="postcode-pin-label" x="9" y="-9">${esc(postcodeSpot.label)}</text></g>`;
  }
  $('#airportMapCanvas').innerHTML=`<svg viewBox="0 0 ${mapWidth} ${mapHeight}" role="group" aria-label="Interactive map of UK aerodromes"><defs><pattern id="airport-directory-grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" stroke="#89b2ae" stroke-width=".5" fill="none" opacity=".16"/></pattern></defs><rect width="${mapWidth}" height="${mapHeight}" fill="url(#airport-directory-grid)"/>${land}${spot}<g>${markers}</g></svg>`;
  updateView();
 }
 function drawList(){
  $('#airportDirectoryList').innerHTML=results.length?results.map(a=>`<button type="button" class="airport-list-item${a.id===selected?' selected':''}" data-airport-id="${esc(a.id)}" aria-pressed="${a.id===selected}"><span><strong>${esc(a.catalogueName)}</strong><small>${esc([regions[a.region],sizeLabel(a)].filter(Boolean).join(' · '))}${Number.isFinite(a.postcodeKm)?` · ${a.postcodeKm<1?'<1':Math.round(a.postcodeKm)} km from ${esc(postcodeSpot.label)}`:''}</small></span><span class="airport-list-code">${esc(a.icao)}</span></button>`).join(''):'<p class="airport-no-results">No matching airports. Try clearing the filters.</p>';
 }
 function drawDetails(){
  const a=byId.get(selected),el=$('#airportDetails');
  if(!a){el.innerHTML='<h2>Select an airport</h2><p>Select a marker or airport from the directory.</p>';return;}
  const directions=airportDirections(a);
  const sourceLink=a.directoryOnly?`<a class="airport-website" target="_blank" rel="noopener noreferrer" href="${esc(a.source)}">Public airfield reference ↗</a>`:'';
  const website=a.website&&/^https?:\/\//.test(a.website)?`<a class="airport-website" target="_blank" rel="noopener noreferrer" href="${esc(a.website)}">Listed airport website ↗</a>`:'';
  const infoLink=a.wiki&&/^https?:\/\//.test(a.wiki)?`<a class="airport-website" target="_blank" rel="noopener noreferrer" href="${esc(a.wiki)}">More airport information ↗</a>`:'';
  const list=[['ICAO',a.icao],['IATA',a.iata||'Not listed'],['Location',a.town||a.city],['Country',regions[a.region]||'United Kingdom'],['Airport type',sizeLabel(a)],['CAA directory',a.directoryOnly?'Separate directory listing; licence not verified':a.category==='certificate'?'Certificated aerodrome':'Permanent licence'],['Elevation',Number.isFinite(a.elevationFt)?`${a.elevationFt.toLocaleString('en-GB')} ft`:'Not listed'],['Scheduled airline service',a.scheduled?'Listed':'Not listed'],['Reference coordinates',located(a)?`${a.lat.toFixed(4)}°, ${a.lon.toFixed(4)}°`:'Not available']];
  if(a.directoryOnly){
   const extra=referenceFacts(a).filter(([k])=>!['Elevation','Published access','Operator','Address','Operator contact'].includes(k));
   const elevation=a.elevationFt??a.referenceDetails?.elevationFt;
   if(Number.isFinite(elevation))list.find(([k])=>k==='Elevation')[1]=elevation.toLocaleString('en-GB')+' ft';
   list.push(...extra,['Access',a.operatorDetails?.publishedAccess||a.access],['FlyPool availability','Information only — not approved for passenger journeys']);
  }
  if(a.referenceIcao!==a.icao)list.push(['Reference code',a.referenceIcao+' (confirm current code with airport)']);
  const op=operatorFacts(a);
  const opBlock=op?`<h3 class="facts-heading operator-heading">${a.operatorDetails?.sourceType==='based-organisation'?'Based organisation information':'Operator-published information'} <small>(checked ${esc(op.checked||'date not recorded')})</small></h3><dl class="airport-detail-facts operator-facts">${op.facts.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`:a.directoryOnly?`<p class="private-airfield-note"><strong>Operator information not confirmed.</strong> Access, facilities and suitability remain unconfirmed; no passenger use is assumed.</p>`:'';
  el.innerHTML=`<div class="airport-detail-title"><span class="airport-detail-code">${esc(a.iata||a.icao)}</span><h2>${esc(a.catalogueName)}</h2><p>${esc(a.operatorDetails?.description||a.name)}</p></div><div class="airport-detail-map" id="airportDetailMap" aria-label="Airport location map"></div>${opBlock}<dl class="airport-detail-facts">${list.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><div class="airport-external-links">${a.directoryOnly?referenceLinks(a):website+infoLink+sourceLink}</div>${a.directoryOnly&&a.referenceDetails?.matchMethod?`<small>OurAirports reference snapshot: ${esc(airstripDetailsMetadata.generatedAt.slice(0,10))}. Not for flight planning.</small>`:''}${!hasAirportDirections(a)?`<p class="private-airfield-note">${esc(referenceNotice(a))} ${esc(a.operatorDetails?.roadVisit||'No directions provided until access is confirmed.')}</p>`:`<h3 class="airport-directions-heading">${a.operatorDetails?.roadDestination?'Visitor location':'How to get here'}</h3><div class="airport-directions"><a class="airport-direction google" href="${esc(directions.google)}" target="_blank" rel="noopener noreferrer">Google Maps <span>↗</span></a><a class="airport-direction waze" href="${esc(directions.waze)}" target="_blank" rel="noopener noreferrer">Waze <span>↗</span></a></div>`}${a.directoryOnly?(hasAirportDirections(a)?`<p class="airport-entry-note private-airfield-note">${esc(a.operatorDetails?.roadVisit||'Contact the operator and obtain permission before travelling. Do not use reference coordinates as a road entrance.')} No passenger service is confirmed.</p>`:''):'<p class="airport-entry-note">Check the correct public or passenger entrance in your navigation app. Airport reference coordinates are not road entrances.</p><button type="button" class="primary wide" data-use-airport="from">Fly from here <span>→</span></button><button type="button" class="airport-secondary" data-use-airport="to">Fly to here</button>'}`;

  drawDetailMap(a);
 }
 function select(id,{focus=false,zoomTo=false}={}){
  if(!byId.has(id))return;
  selected=id;
  if(leafletActive){for(const [mid,m] of markerById){const a=byId.get(mid);m.setStyle(mid===selected?{radius:a.size==='large_airport'?8.5:a.size==='medium_airport'?7:6,weight:2.5,fillColor:'#5fd6a4'}:{radius:a.size==='large_airport'?6.5:a.size==='medium_airport'?5:4,weight:1.5,fillColor:a.size==='airstrip_candidate'?'#94a3b8':a.directoryOnly?'#c49af5':a.size==='small_airport'?'#7fd6a8':a.size==='large_airport'?'#f4c76f':'#8fd0e8'});}
   if(zoomTo)revealOnMap(true);else{/* Leaflet opens the marker's popup itself on click. */}
  }else if(zoomTo&&located(byId.get(id))){center=project(byId.get(id).lon,byId.get(id).lat);zoom=Math.max(2,zoom);}
  drawMap();drawList();drawDetails();
  if(focus)$('#airportDetails h2')?.scrollIntoView?.({block:'nearest',behavior:'auto'});
 }
 function refresh(){
  results=getResults();if(!results.some(a=>a.id===selected))selected=null;
  const q=$('#airportSearch').value.trim();
  const airstripIds=data.filter(a=>a.directoryOnly).map(a=>a.id);
  const researched=airstripIds.filter(id=>airstripOperatorDetails[id]).length;
  const research=` · operator research ${researched}/${airstripIds.length}`;
  $('#airportCount').textContent=leafletActive?`${results.filter(located).length} airports · click a marker for details${research}`:`${results.filter(located).length} mapped airports · select a marker${research}`;
  $('#airportListCount').textContent=String(results.length);
  updateMarkers();drawPostcodeSpot();updateView();drawMap();drawList();drawDetails();
 }
 // Postcode pin on the Leaflet map (SVG pin is rendered by drawMap) plus panning to the area.
 function drawPostcodeSpot(){
  if(!leafletActive)return;
  if(postcodePin){leafletMap.removeLayer(postcodePin);postcodePin=null;}
  if(postcodeSpot){
   postcodePin=leafletLib.circleMarker([postcodeSpot.lat,postcodeSpot.lon],{radius:7,color:'#0b795c',weight:2,fillColor:'#a5ebc5',fillOpacity:.9}).addTo(leafletMap);
   postcodePin.bindTooltip(`Near ${postcodeSpot.label}`,{direction:'top'});
  }
 }
 // Postcode search: debounced lookup, ranks airports by distance from the resolved location.
 function onSearchInput(){
  const q=$('#airportSearch').value.trim();
  clearTimeout(postcodeTimer);
  if(!q||!(FULL_POSTCODE.test(q)||OUTWARD_CODE.test(q))){
   postcodeSpot=null;postcodeSeq++;
   if(leafletActive)leafletMap.setView([54.5,-3.4],6,{animate:true});
   refresh();return;
  }
  const seq=++postcodeSeq;
  postcodeTimer=setTimeout(async()=>{
   const spot=await geocodePostcode(q);
   if(seq!==postcodeSeq)return;
   if(spot){
    postcodeSpot=spot;
    if(leafletActive){drawPostcodeSpot();leafletMap.setView([spot.lat,spot.lon],Math.max(leafletMap.getZoom(),9),{animate:true});}
    else{center=project(spot.lon,spot.lat);zoom=Math.max(2,zoom);}
   }else postcodeSpot=null;
   refresh();
   if(spot)$('#airportCount').textContent=`Airports nearest to ${spot.label} · Clear search to see all`;
  },350);
  postcodeSpot=null;
  refresh();
 }
 for(const id of ['#airportSearch','#airportRegion','#airportSize']){
  $(id).addEventListener(id==='#airportSearch'?'input':(id==='#airportRegion'?'change':'change'),id==='#airportSearch'?onSearchInput:refresh);
 }
 // Real tile map (Leaflet + OpenStreetMap). Falls back to the stylised SVG map when
 // Leaflet cannot run (e.g. test DOM): hidden behind devicePixelRatio, which real browsers have.
 let leafletLib=null,leafletMap=null,markerById=new Map(),leafletActive=false,detailLeaflet=null;
 const sizeClass=a=>a.size==='airstrip_candidate'?'candidate':a.directoryOnly?'private':a.size==='small_airport'?'small':a.size==='large_airport'?'large':'medium';
 // Small location map in the details panel: Leaflet close-up when the main map is
 // Leaflet-based, otherwise a key-free OpenStreetMap embed iframe.
 function drawDetailMap(a){
  const el=$('#airportDetailMap');if(!el)return;
  if(detailLeaflet){detailLeaflet.remove();detailLeaflet=null;}
  if(!located(a)){el.hidden=true;return;}
  el.hidden=false;
  if(!leafletActive||!leafletLib){
   const bbox=[a.lon-0.012,a.lat-0.007,a.lon+0.012,a.lat+0.007].map(n=>n.toFixed(5)).join(',');
   const src=`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${a.lat},${a.lon}`;
   if(el.dataset.src!==src){el.dataset.src=src;el.innerHTML=`<iframe title="Map showing the location of ${esc(a.name)}" src="${esc(src)}" loading="lazy"></iframe><span class="airport-detail-map-credit">Map © OpenStreetMap contributors</span>`;}
   return;
  }
  detailLeaflet=leafletLib.map(el,{zoomControl:true,attributionControl:false,scrollWheelZoom:false}).setView([a.lat,a.lon],14);
  leafletLib.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18}).addTo(detailLeaflet);
  leafletLib.circleMarker([a.lat,a.lon],{radius:8,color:'#0b795c',weight:2,fillColor:'#5fd6a4',fillOpacity:.95}).addTo(detailLeaflet).bindTooltip(a.catalogueName,{direction:'top'});
  const map=detailLeaflet;
  setTimeout(()=>map.invalidateSize(),60);
 }
 async function tryInitLeaflet(){
  if(leafletActive||leafletMap||typeof window==='undefined'||!window.devicePixelRatio)return;
  try{
   const L=await import('leaflet');leafletLib=L;
   await import('leaflet/dist/leaflet.css');
   const el=$('#airportLeaflet');
   el.hidden=false;
   $('#airportMapCanvas').hidden=true;
   leafletMap=L.map(el,{attributionControl:true,zoomControl:true}).setView([54.5,-3.4],6);
   leafletMap.attributionControl.setPrefix('');
   L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(leafletMap);
   for(const a of data.filter(located)){
    const marker=L.circleMarker([a.lat,a.lon],{radius:a.size==='large_airport'?6.5:a.size==='medium_airport'?5:4,color:'#1d5c50',weight:1.5,fillColor:a.size==='airstrip_candidate'?'#94a3b8':a.directoryOnly?'#c49af5':a.size==='small_airport'?'#7fd6a8':a.size==='large_airport'?'#f4c76f':'#8fd0e8',fillOpacity:.92}).addTo(leafletMap);
    marker.bindPopup(()=>popupHtml(a),{maxWidth:260});
    // Tag the popup so its action buttons know which airport they belong to.
    marker.getPopup()._airportId=a.id;
    marker.on('click',()=>{select(a.id);});
    markerById.set(a.id,marker);
   }
   leafletMap.on('popupopen',e=>{
    const id=e.popup._airportId;
    e.popup.getElement().querySelectorAll('[data-use-airport]').forEach(b=>b.addEventListener('click',()=>{onUse(b.dataset.useAirport,id);leafletMap.closePopup();}));
   });
   leafletActive=true;
   for(const id of ['#airportZoomOut','#airportZoomIn','#airportMapReset'])$(id).hidden=true;
   // The tab may be hidden or later re-hidden; Leaflet needs a nudge whenever size changes 0<->N.
   if(window.ResizeObserver)new ResizeObserver(()=>leafletMap.invalidateSize()).observe(el);
   else setTimeout(()=>leafletMap.invalidateSize(),100);
   updateMarkers();
   if(selected)revealOnMap(false);
  }catch{return; /* keep SVG fallback */}
 }
 function popupHtml(a){
  const d=airportDirections(a);
  if(a.directoryOnly){
   const facts=referenceFacts(a,true);
   return `<div class="airport-popup"><strong>${esc(a.catalogueName)}</strong>${a.icao!=='Not listed'?` <span class="airport-popup-code">${esc(a.icao)}</span>`:''}<br><small>${esc([researchLabel(a),regions[a.region],a.town||a.city].filter(Boolean).join(' · '))}</small>${a.operatorDetails?.description?`<p>${esc(a.operatorDetails.description)}</p>`:''}${facts.length?`<dl class="airport-detail-facts">${facts.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`:'<p>No additional runway or operator facts published in the reference dataset.</p>'}<p>${referenceLinks(a)}</p>${hasAirportDirections(a)?`<div class="airport-popup-links"><a href="${esc(d.google)}" target="_blank" rel="noopener noreferrer">Google Maps ↗</a><a href="${esc(d.waze)}" target="_blank" rel="noopener noreferrer">Waze ↗</a></div>`:''}<p class="private-airfield-note">${esc(referenceNotice(a))}</p></div>`;
  }
  return `<div class="airport-popup"><strong>${esc(a.catalogueName)}</strong> <span class="airport-popup-code">${esc(a.iata||a.icao)}</span><br><small>${esc(sizeLabel(a))} · ${esc(regions[a.region]||'UK')} · ${esc(a.town||a.city)}</small><div class="airport-popup-links"><a href="${esc(d.google)}" target="_blank" rel="noopener noreferrer">Google Maps ↗</a><a href="${esc(d.waze)}" target="_blank" rel="noopener noreferrer">Waze ↗</a></div><div class="airport-popup-actions"><button type="button" class="primary" data-use-airport="from">Fly from here</button><button type="button" data-use-airport="to">Fly to here</button></div></div>`;
 }
 function updateMarkers(){
  if(!leafletActive)return;
  const ids=new Set(results.map(a=>a.id));
  for(const [id,m] of markerById)m.getElement()?.classList.toggle('airport-marker-hidden',!ids.has(id));
 }
 function revealOnMap(zoomTo=true){
  if(!leafletActive)return;
  const a=byId.get(selected);if(!a||!located(a))return;
  if(zoomTo)leafletMap.setView([a.lat,a.lon],Math.max(leafletMap.getZoom(),9),{animate:true});
  const m=markerById.get(selected);
  if(m){m.setStyle({radius:a.size==='large_airport'?8.5:a.size==='medium_airport'?7:6,weight:2.5,fillColor:'#5fd6a4'});leafletMap.openPopup(m.getPopup(),[a.lat,a.lon],{animate:false});}
 }
 $('#airportClear').onclick=()=>{for(const id of ['#airportSearch','#airportRegion','#airportSize'])$(id).value='';zoom=1;center=[mapWidth/2,mapHeight/2];postcodeSpot=null;clearTimeout(postcodeTimer);if(leafletActive)leafletMap.setView([54.5,-3.4],6,{animate:true});refresh();};
 $('#airportDirectoryList').onclick=e=>{const b=e.target.closest('[data-airport-id]');if(b)select(b.dataset.airportId,{zoomTo:true});};
 $('#airportMapCanvas').onclick=e=>{const b=e.target.closest('[data-airport-id]');if(b)select(b.dataset.airportId);};
 $('#airportMapCanvas').addEventListener('keydown',e=>{
  const b=e.target.closest('[data-airport-id]');if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();select(b.dataset.airportId);root.querySelector(`.airport-marker[data-airport-id="${b.dataset.airportId}"]`)?.focus();}
 });
 $('#airportDetails').onclick=e=>{const b=e.target.closest('[data-use-airport]');if(b&&selected&&!byId.get(selected)?.directoryOnly)onUse(b.dataset.useAirport,selected);};
 function changeZoom(next){zoom=Math.min(5,Math.max(1,next));if(selected&&located(byId.get(selected)))center=project(byId.get(selected).lon,byId.get(selected).lat);updateView();}
 $('#airportZoomIn').onclick=()=>changeZoom(zoom*1.5);
 $('#airportZoomOut').onclick=()=>changeZoom(zoom/1.5);
 $('#airportMapReset').onclick=()=>{zoom=1;center=[mapWidth/2,mapHeight/2];updateView();};
 // Pointer pan at zoomed scales; clicks on an airport remain selections.
 let drag=null;
 const canvas=$('#airportMapCanvas');
 canvas.addEventListener('pointerdown',e=>{if(zoom<=1||e.target.closest('[data-airport-id]'))return;drag={x:e.clientX,y:e.clientY,center:[...center]};canvas.setPointerCapture?.(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;const rect=canvas.getBoundingClientRect(),ratio=Math.max(mapWidth/rect.width,mapHeight/rect.height)/zoom;center=[drag.center[0]-(e.clientX-drag.x)*ratio,drag.center[1]-(e.clientY-drag.y)*ratio];updateView();});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>{drag=null;});
 tryInitLeaflet();
 refresh();
 return {select,refresh};
}
