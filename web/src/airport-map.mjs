import {coastlines,coastlinePath,project,mapWidth,mapHeight} from './uk-coastline.mjs';

const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const located=p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lon);
const label=(text,lon,lat,cls='uk-place-label')=>{
 const [x,y]=project(lon,lat);
 return `<text class="${cls}" x="${x}" y="${y}" text-anchor="middle">${escape(text)}</text>`;
};
const land=coastlines.map(s=>`<path class="uk-land${s.uk?'':' context'}" data-land="${escape(s.name)}" d="${coastlinePath(s.polygons)}"/>`).join('');
const geography=[
 label('SCOTLAND',-4.3,56.9),
 label('ENGLAND',-1.7,52.7),
 label('WALES',-4.1,52.4),
 label('N. IRELAND',-7.0,54.78),
 label('IRELAND',-8.05,53.2),
 label('ATLANTIC',-12.45,56.0,'uk-sea-label'),
 label('NORTH SEA',3.2,55.3,'uk-sea-label'),
 label('ENGLISH CHANNEL',-1.65,49.72,'uk-sea-label')
].join('');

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
 const status=routeLocated?'Selected route · illustrative':located(from)&&located(to)?'Choose different airports':'Selected airport coordinates unavailable';
 return `<div class="map-title"><span class="map-dot"></span> UK airport network <small>${status}</small></div><svg class="uk-network" viewBox="0 0 ${mapWidth} ${mapHeight}" role="img" aria-label="Geographic UK airport network: ${escape(from.city)} to ${escape(to.city)}. Illustrative, not for navigation."><defs><pattern id="uk-grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="#719d97" stroke-width=".45" opacity=".2"/></pattern></defs><rect width="${mapWidth}" height="${mapHeight}" fill="url(#uk-grid)"/>${land}${geography}${route}${markers}<text x="10" y="331" fill="#88aaa6" font-size="8">Natural Earth · mapped airports only</text></svg><div class="map-route"><span>${escape(from.city)}</span><b>↗</b><span>${escape(to.city)}</span></div>`;
}
