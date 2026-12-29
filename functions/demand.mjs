// Expressions of interest, not seats booked. Flexible demand appears once per route/day.
import {validateInterest} from './core.mjs';
import {airports} from './catalog.mjs';

// Great-circle distance in km between two {lat,lon} points (display-only approximations).
export function haversineKm(a,b){
 const R=6371,toR=d=>d*Math.PI/180;
 const dLat=toR(b.lat-a.lat),dLon=toR(b.lon-a.lon);
 const h=Math.sin(dLat/2)**2+Math.cos(toR(a.lat))*Math.cos(toR(b.lat))*Math.sin(dLon/2)**2;
 return 2*R*Math.asin(Math.sqrt(h));
}
const airportKm=(idA,idB)=>{
 const a=airports.find(x=>x.id===idA),b=airports.find(x=>x.id===idB);
 return a&&b&&Number.isFinite(a.lat)&&Number.isFinite(b.lat)?haversineKm(a,b):null;
};
export function validatePassengerInterest(input,today) {
 const journey=validateInterest(input,today);
 const contactEmail=typeof input.contactEmail==='string'?input.contactEmail.trim().toLowerCase():'';
 if(contactEmail.length>160||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail))throw Error('Enter a contact email.');
 if(input.contactConsent!==true)throw Error('Consent to contact about this journey is required.');
 return {...journey,contactEmail,contactConsent:true,contactVerified:false};
}
const timestamp=v=>v?.toMillis?.()??Date.parse(v||'')??0;
export function aggregateDemand(interests,now='0000-00-00'){
 const unique=new Map();
 for(const i of interests){
  if(i.status!=='interest'||!i.contactConsent||!i.contactEmail||!Number.isInteger(i.passengers)||i.passengers<1||i.passengers>12)continue;
  // Legs are stored as arrays (multi-airport selection); older records may hold a single leg.
  const legList=v=>Array.isArray(v)?v:v?[v]:[];
  const legs=[...legList(i.outbound),...legList(i.inbound)];
  for(const l of legs){
   // Date ranges (dateFrom..dateTo, legacy single date) contribute to each covered day.
   const dFrom=l.dateFrom??l.date,dTo=l.dateTo??l.dateFrom??l.date;
   const span=Math.min(Math.max(0,Math.round((Date.parse(dTo)-Date.parse(dFrom))/864e5)),13);
   for(let k=0;k<=span;k++){
    const d=new Date(Date.parse(dFrom+'T00:00:00Z')+k*864e5).toISOString().slice(0,10);
    if(d<now)continue;
    const day={...l,date:d};
    const key=[i.contactEmail.trim().toLowerCase(),l.from,l.to,d].join('|'),old=unique.get(key);
    const ms=timestamp(i.createdAt)||0;if(!old||ms>=old.ms)unique.set(key,{l:day,passengers:i.passengers,ms});
   }
  }
 }
 const groups=new Map();
 for(const {l,passengers} of unique.values()){
  const key=[l.from,l.to,l.date].join('|');
  const g=groups.get(key)||{from:l.from,to:l.to,date:l.date,people:0,requests:0,flexible:0,flexRequests:0,windows:[0,0,0,0],windowRequests:[0,0,0,0]};
  g.people+=passengers;g.requests++;
  if(Array.isArray(l.slots)&&l.slots.length){
   // Alternative windows count once per route/day and once in each eligible window.
   for(const w of new Set(l.slots))if(Number.isInteger(w)&&w>=0&&w<4){g.windows[w]+=passengers;g.windowRequests[w]++}
  }else if(l.slot===null){g.flexible+=passengers;g.flexRequests++}else if(Number.isInteger(l.slot)&&l.slot>=0&&l.slot<4){g.windows[l.slot]+=passengers;g.windowRequests[l.slot]++}
  groups.set(key,g);
 }
 return [...groups.values()].sort((a,b)=>b.people-a.people||a.date.localeCompare(b.date));
}
export function matchAircraft(routes,aircraft,{privacyMinimum=1}={}){
 const results=[];
 for(const a of aircraft){
  if(a.status!=='pending_verification'||!a.contactConsent||!Array.isArray(a.windows)||!Array.isArray(a.weekdays))continue;
  for(const r of routes){
   if(r.requests<privacyMinimum||r.date<a.startDate||r.date>a.endDate||!a.weekdays.includes(new Date(r.date+'T12:00:00Z').getUTCDay()))continue;
   // Preferred destinations: array (current) or single id (legacy records); empty = any destination.
   const prefs=Array.isArray(a.preferredDestinations)?a.preferredDestinations:a.preferredDestinations?[a.preferredDestinations]:a.preferredDestination?[a.preferredDestination]:[];
   if(prefs.length&&!prefs.includes(r.to))continue;
   // Respect the owner's declared maximum range; unknown distances fail open so bad data never hides demand.
   if(Number.isFinite(a.maxRangeKm)&&a.maxRangeKm>0){const legKm=airportKm(r.from,r.to);if(legKm!==null&&legKm>a.maxRangeKm)continue;}
   let location=a.currentAirport===r.from?'reported_current_airport':a.homeAirport===r.from?'home_base_requires_position_check':null;
   if(!location&&Array.isArray(a.serviceAirports)&&a.serviceAirports.includes(r.from))location='listed_service_airport';
   if(!location&&Number.isFinite(a.maxDistanceKm)&&a.maxDistanceKm>0){const repositionKm=airportKm(a.currentAirport,r.from);if(repositionKm!==null&&repositionKm<=a.maxDistanceKm)location='within_declared_range_requires_position_check';}
   if(!location)continue;
   const options=a.windows.filter(w=>Number.isInteger(w)&&w>=0&&w<4).map(w=>({slot:w,interested:r.windows[w]+r.flexible,requests:r.windowRequests[w]+r.flexRequests})).filter(x=>x.interested>0&&x.requests>=privacyMinimum).sort((x,y)=>y.interested-x.interested);
   if(!options.length)continue;
   const best=options[0];
   results.push({from:r.from,to:r.to,date:r.date,slot:best.slot,interested:best.interested,requestCount:best.requests,aircraftId:a.id||a.registration,registration:a.registration,seats:a.seats,location,capacityFit:best.interested>=a.seats});
  }
 }
 return results.sort((a,b)=>Number(b.capacityFit)-Number(a.capacityFit)||b.interested-a.interested||a.date.localeCompare(b.date));
}
export function rankCorridors(routes){
 const m=new Map();
 for(const r of routes){
  const key=r.from+'|'+r.to, c=m.get(key)||{from:r.from,to:r.to,passengerLegs:0,routeDays:0,peakDate:r.date,peakWindow:0,peakWindowInterest:0};
  c.passengerLegs+=r.people;c.routeDays++;
  for(let slot=0;slot<4;slot++){const value=r.windows[slot]+r.flexible;if(value>c.peakWindowInterest){c.peakWindowInterest=value;c.peakDate=r.date;c.peakWindow=slot;}}
  m.set(key,c);
 }
 return [...m.values()].sort((a,b)=>b.passengerLegs-a.passengerLegs);
}
