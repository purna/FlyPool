import {airports,slots} from './catalog.mjs';
export const CAPACITY=12;
export const flightId = ({from,to,date,slot}) => [from,to,date,slot].join('_');
export function validateLeg(leg,today='0000-00-00') {
 if(!leg || !airports.some(a=>a.id===leg.from) || !airports.some(a=>a.id===leg.to) || leg.from===leg.to) throw Error('Choose two different airports.');
 const rawFrom=leg.date??leg.dateFrom;
 if(typeof rawFrom!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(rawFrom)) throw Error('Choose a valid future date.');
 const date=new Date(rawFrom+'T00:00:00Z');
 if(isNaN(date.getTime())||date.toISOString().slice(0,10)!==rawFrom||rawFrom<today) throw Error('Choose a valid future date.');
 let dateTo=leg.dateTo??null;
 if(dateTo===undefined||dateTo===null||dateTo==='')dateTo=rawFrom;
 if(typeof dateTo!=='string'||!/^[123]\d{3}-\d{2}-\d{2}$/.test(dateTo)) throw Error('Choose a valid latest date.');
 const toDate=new Date(dateTo+'T00:00:00Z');
 if(isNaN(toDate.getTime())||toDate.toISOString().slice(0,10)!==dateTo) throw Error('Choose a valid latest date.');
 if(dateTo<rawFrom) throw Error('The latest date must be on or after the earliest date.');
 if(dateTo>rawFrom&&(toDate-date)>13*864e5) throw Error('Keep each date range within two weeks.');
 if(!Number.isInteger(leg.slot)||leg.slot<0||leg.slot>=slots.length) throw Error('Choose a flight window.');
 return {from:leg.from,to:leg.to,date:rawFrom,dateFrom:rawFrom,dateTo,slot:leg.slot};
}
export function validateRequest(input,today) {
 if(!input||!Number.isInteger(input.passengers)||input.passengers<1||input.passengers>4) throw Error('Choose 1–4 passengers.');
 const outbound=validateLeg(input.outbound,today), inbound=input.inbound?validateLeg(input.inbound,today):null;
 if(inbound&&(outbound.from!==inbound.to||outbound.to!==inbound.from||inbound.date<outbound.date||(inbound.date===outbound.date&&inbound.slot<=outbound.slot))) throw Error('Return must follow the outward journey.');
 return {outbound,inbound,passengers:input.passengers};
}
// An interest request can specify any window (slot=null), unlike a reservation.
// Multi-airport selection: outbound/inbound may be a single leg or an array of legs
// (one per selected origin/destination pair). Stored normalised as arrays.
export function validateInterest(input,today) {
 if(!input||!Number.isInteger(input.passengers)||input.passengers<1||input.passengers>12) throw Error('Choose 1–12 passengers.');
 const leg=l=>{
  if(!l||Array.isArray(l))throw Error('Choose a journey.');
  const validated=validateLeg({...l,slot:l.slot===null?0:l.slot},today);
  if(l.slots===undefined)return {...validated,slot:l.slot===null?null:validated.slot};
  if(!Array.isArray(l.slots)||!l.slots.length||l.slots.length>slots.length||l.slots.some(s=>!Number.isInteger(s)||s<0||s>=slots.length))throw Error('Choose valid time windows.');
  const selected=[...new Set(l.slots)].sort((a,b)=>a-b);
  return {...validated,slot:selected.length===1?selected[0]:null,...(selected.length>1?{slots:selected}:{})};
 };
 const legs=(v)=>{const single=!Array.isArray(v);const list=single?[v]:v;if(!list.length||list.length>36)throw Error('Choose up to thirty-six routes (six origins × six destinations).');return {single,legs:list.map(leg)};};
 const out=legs(input.outbound),inb=input.inbound?legs(input.inbound,out.legs.length):null;
 const outbound=out.legs,inbound=inb?.legs||null;
 if(inbound){
  if(inbound.length!==outbound.length)throw Error('Return routes must mirror the outward routes.');
  for(const [i,o] of outbound.entries()){
   const back=inbound[i];
   const windows=l=>l.slots??(l.slot===null?[]:[l.slot]);
   const outWindows=windows(o),backWindows=windows(back);
   if(back.from!==o.to||back.to!==o.from||back.date<o.date||(back.date===o.date&&outWindows.length&&backWindows.length&&Math.min(...backWindows)<=Math.max(...outWindows)))throw Error('For a same-day return, every selected return window must follow the outward windows.');
  }
 }
 // Preserve the caller's shape: single legs stay single, multi-airport selections become arrays.
 return {outbound:out.single?outbound[0]:outbound,inbound:inb?(inb.single?inbound[0]:inbound):null,passengers:input.passengers};
}
// Contact form: name/email/subject/message + consent. Used by the public contact page.
export function validateContact(input) {
 if(!input||typeof input!=='object')throw Error('Fill in the form.');
 const name=typeof input.name==='string'?input.name.trim():'';
 if(!name||name.length>80)throw Error('Enter your name.');
 const email=typeof input.email==='string'?input.email.trim().toLowerCase():'';
 if(email.length>160||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Enter a valid email address.');
 if(!['general','aircraft','operator','privacy'].includes(input.subject))throw Error('Choose a subject.');
 const message=typeof input.message==='string'?input.message.trim():'';
 if(message.length<10||message.length>2000)throw Error('Your message needs between 10 and 2000 characters.');
 if(input.consent!==true)throw Error('Consent to be contacted about your message is required.');
 return {name,email,subject:input.subject,message,consent:true};
}
export function isVerifiedOffer(f,now=Date.now()) {
 return !!f&&f.verified===true&&typeof f.operatorId==='string'&&!!f.operatorId&&typeof f.operatorName==='string'&&!!f.operatorName&&typeof f.aocNumber==='string'&&!!f.aocNumber&&typeof f.aircraftRegistration==='string'&&!!f.aircraftRegistration&&typeof f.aircraftType==='string'&&!!f.aircraftType&&Number.isInteger(f.capacity)&&f.capacity>0&&f.capacity<=12&&Number.isInteger(f.reserved)&&f.reserved>=0&&f.reserved<=f.capacity&&Number.isInteger(f.farePence)&&f.farePence>0&&Number.isFinite(f.quoteExpiresAtMs)&&f.quoteExpiresAtMs>now;
}
export function reserveFlight(flight,passengers) {
 if(!Number.isInteger(passengers)||passengers<1||passengers>4) throw Error('Choose 1–4 passengers.');
 if(flight.status!=='filling'||flight.reserved+passengers>flight.capacity) throw Error('Not enough seats in this window. Try another.');
 const reserved=flight.reserved+passengers;
 return {...flight,reserved,status:reserved===flight.capacity?'awaiting_operator':'filling'};
}
export function approveFlight(flight) {
 if(flight.status!=='awaiting_operator'||flight.reserved!==flight.capacity) throw Error('Flight must be full before approval.');
 return {...flight,status:'confirmed'};
}
export function bookingStatus(flights,paymentStatus) {
 if(flights.some(f=>f.status==='cancelled')) return 'cancelled';
 return flights.every(f=>f.status==='confirmed')?(paymentStatus==='sandbox_paid'?'sandbox_paid':'payment_due'):'provisional';
}
export function validateAircraftInterest(input,today='0000-00-00') {
 if(!input)throw Error('Complete the aircraft form.');
 const text=(key,max,required=true)=>{
  const value=typeof input[key]==='string'?input[key].trim():'';
  if((required&&!value)||value.length>max)throw Error('Check '+key+'.');
  return value;
 };
 const registration=text('registration',20).toUpperCase();
 if(!/^[A-Z0-9-]{2,20}$/.test(registration))throw Error('Enter a valid aircraft registration format.');
 const aircraftType=text('aircraftType',80),ownerName=text('ownerName',100),email=text('email',160);
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Enter a contact email.');
 const operatorName=text('operatorName',100,false),aocNumber=text('aocNumber',50,false);
 const homeAirport=input.homeAirport,currentAirport=input.currentAirport;
 if(!airports.some(a=>a.id===homeAirport)||!airports.some(a=>a.id===currentAirport))throw Error('Choose the aircraft home and current airports.');
 const seats=input.seats;
 if(!Number.isInteger(seats)||seats<1||seats>12)throw Error('Enter 1–12 passenger seats.');
 const start=validateLeg({from:homeAirport,to:airports.find(a=>a.id!==homeAirport).id,date:input.startDate,slot:0},today).date;
 const end=validateLeg({from:homeAirport,to:airports.find(a=>a.id!==homeAirport).id,date:input.endDate,slot:0},today).date;
 if(end<start)throw Error('Availability end must follow its start.');
 const weekdays=input.weekdays,windows=input.windows;
 if(!Array.isArray(weekdays)||!weekdays.length||weekdays.some(d=>!Number.isInteger(d)||d<0||d>6))throw Error('Select available days.');
 if(!Array.isArray(windows)||!windows.length||windows.some(s=>!Number.isInteger(s)||s<0||s>=slots.length))throw Error('Select available time windows.');
 if(input.locationConfirmed!==true)throw Error('Confirm the aircraft current airport is accurate.');
 if(input.contactConsent!==true)throw Error('Consent to contact about this aircraft is required.');
 // Optional operating area beyond the current airport: extra airports the owner lists,
 // and/or a maximum repositioning distance (km) from the current airport.
 let serviceAirports=[];
 if(input.serviceAirports===undefined||input.serviceAirports===null||input.serviceAirports==='')serviceAirports=[];
 else if(!Array.isArray(input.serviceAirports))throw Error('Choose valid operating airports.');
 else{
  serviceAirports=[...new Set(input.serviceAirports)];
  if(serviceAirports.length>12)throw Error('List up to twelve airports you can operate from.');
  for(const id of serviceAirports)if(!airports.some(a=>a.id===id))throw Error('Choose valid operating airports.');
  serviceAirports.sort();
 }
 let maxDistanceKm=null;
 if(input.maxDistanceKm!==undefined&&input.maxDistanceKm!==null&&input.maxDistanceKm!==''){
  maxDistanceKm=Number(input.maxDistanceKm);
  if(!Number.isFinite(maxDistanceKm)||maxDistanceKm<10||maxDistanceKm>500)throw Error('Enter an operating distance between 10 and 500 km, or leave it blank.');
  maxDistanceKm=Math.round(maxDistanceKm);
 }
 // Optional maximum range the owner is willing to fly, in km. Derived from aircraft size/performance; 0/blank = any distance.
 let maxRangeKm=null;
 if(input.maxRangeKm!==undefined&&input.maxRangeKm!==null&&input.maxRangeKm!==''){
  maxRangeKm=Number(input.maxRangeKm);
  if(!Number.isFinite(maxRangeKm)||maxRangeKm<50||maxRangeKm>2000)throw Error('Enter a maximum range between 50 and 2000 km, or leave it blank for any distance.');
  maxRangeKm=Math.round(maxRangeKm);
 }
 // Preferred destinations: single id (legacy records) or array of ids, up to 12.
 let preferredDestinations=[];
 const rawPref=input.preferredDestinations??input.preferredDestination;
 if(rawPref!==undefined&&rawPref!==null&&rawPref!==''){
  preferredDestinations=[...new Set(Array.isArray(rawPref)?rawPref:[rawPref])];
  if(preferredDestinations.length>12)throw Error('Choose up to twelve preferred destinations.');
  for(const id of preferredDestinations)if(!airports.some(a=>a.id===id))throw Error('Choose valid preferred destinations.');
  preferredDestinations.sort();
 }
 return {registration,aircraftType,ownerName,email,operatorName,aocNumber,homeAirport,currentAirport,seats,startDate:start,endDate:end,weekdays:[...new Set(weekdays)].sort(),windows:[...new Set(windows)].sort(),locationConfirmed:true,contactConsent:true,preferredDestinations,serviceAirports,maxDistanceKm,maxRangeKm,status:'pending_verification'};
}
// Airstrip/aerodrome registration is separate from aircraft registration: it describes
// a landing site and what it offers visiting pilots, never an aircraft or a flight.
export function validateAirstripInterest(input,today='0000-00-00') {
 if(!input)throw Error('Complete the airstrip form.');
 const airstripName=typeof input.airstripName==='string'?input.airstripName.trim():'';
 if(airstripName.length<3||airstripName.length>120)throw Error('Name the airstrip or aerodrome.');
 let airstripId=null;
 if(input.airstripId!==undefined&&input.airstripId!==null&&input.airstripId!==''){
  if(!airports.some(a=>a.id===input.airstripId))throw Error('Choose a listed airstrip or pick “not listed”.');
  airstripId=input.airstripId;
 }
 const text=(key,max,required=true)=>{
  const value=typeof input[key]==='string'?input[key].trim():'';
  if((required&&!value)||value.length>max)throw Error('Check '+key+'.');
  return value;
 };
 const operatorName=text('operatorName',100),email=text('email',160);
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Enter a contact email.');
 const phone=text('phone',40,false);
 const website=text('website',200,false);
 if(website&&!/^https?:\/\/[^\s]+$/i.test(website))throw Error('The website address must start with http:// or https://.');
 const location=text('location',160,false);
 const bool=v=>v===true;
 const refuelling=typeof input.refuelling==='string'?input.refuelling:'';
 if(!['','Avgas','Jet A-1','Avgas and Jet A-1','Mogas'].includes(refuelling))throw Error('Check the refuelling option.');
 const surface=typeof input.surface==='string'?input.surface:'';
 if(!['','Grass','Gravel','Asphalt or concrete','Tarmac or sealed','Sand','Water'].includes(surface))throw Error('Check the runway surface option.');
 if(input.contactConsent!==true)throw Error('Consent to contact about your airstrip is required.');
 return {airstripName,airstripId,operatorName,email,phone,website,location,ppr:bool(input.ppr),overnightParking:bool(input.overnightParking),hangarage:bool(input.hangarage),toilets:bool(input.toilets),refuelling,landingFees:typeof input.landingFees==='string'?input.landingFees.trim().slice(0,120):'',accessNotes:typeof input.accessNotes==='string'?input.accessNotes.trim().slice(0,200):'',contactConsent:true,status:'pending_verification'};
}
