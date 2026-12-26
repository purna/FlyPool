import {airports,slots} from './catalog.mjs';
export const CAPACITY=12;
export const flightId = ({from,to,date,slot}) => [from,to,date,slot].join('_');
export function validateLeg(leg,today='0000-00-00') {
 if(!leg || !airports.some(a=>a.id===leg.from) || !airports.some(a=>a.id===leg.to) || leg.from===leg.to) throw Error('Choose two different airports.');
 if(typeof leg.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(leg.date)) throw Error('Choose a valid future date.');
 const date=new Date(leg.date+'T00:00:00Z');
 if(isNaN(date.getTime())||date.toISOString().slice(0,10)!==leg.date||leg.date<today) throw Error('Choose a valid future date.');
 if(!Number.isInteger(leg.slot)||leg.slot<0||leg.slot>=slots.length) throw Error('Choose a flight window.');
 return {from:leg.from,to:leg.to,date:leg.date,slot:leg.slot};
}
export function validateRequest(input,today) {
 if(!input||!Number.isInteger(input.passengers)||input.passengers<1||input.passengers>4) throw Error('Choose 1–4 passengers.');
 const outbound=validateLeg(input.outbound,today), inbound=input.inbound?validateLeg(input.inbound,today):null;
 if(inbound&&(outbound.from!==inbound.to||outbound.to!==inbound.from||inbound.date<outbound.date||(inbound.date===outbound.date&&inbound.slot<=outbound.slot))) throw Error('Return must follow the outward journey.');
 return {outbound,inbound,passengers:input.passengers};
}
// An interest request can specify any window (slot=null), unlike a reservation.
export function validateInterest(input,today) {
 if(!input||!Number.isInteger(input.passengers)||input.passengers<1||input.passengers>4) throw Error('Choose 1–4 passengers.');
 const leg=l=>{if(!l)throw Error('Choose a journey.');const validated=validateLeg({...l,slot:l.slot===null?0:l.slot},today);return {...validated,slot:l.slot===null?null:validated.slot};};
 const outbound=leg(input.outbound),inbound=input.inbound?leg(input.inbound):null;
 if(inbound&&(inbound.from!==outbound.to||inbound.to!==outbound.from||inbound.date<outbound.date||(inbound.date===outbound.date&&outbound.slot!==null&&inbound.slot!==null&&inbound.slot<=outbound.slot)))throw Error('Return must follow the outward journey.');
 return {outbound,inbound,passengers:input.passengers};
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
 const preferredDestination=input.preferredDestination||null;if(preferredDestination&&!airports.some(a=>a.id===preferredDestination))throw Error('Choose a valid preferred destination.');
 return {registration,aircraftType,ownerName,email,operatorName,aocNumber,homeAirport,currentAirport,seats,startDate:start,endDate:end,weekdays:[...new Set(weekdays)].sort(),windows:[...new Set(windows)].sort(),locationConfirmed:true,contactConsent:true,preferredDestination,status:'pending_verification'};
}
