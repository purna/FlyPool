import {test} from 'node:test';
import assert from 'node:assert/strict';
import {flightId,reserveFlight,approveFlight,validateRequest,validateInterest,validateAircraftInterest,isVerifiedOffer,bookingStatus} from '../functions/core.mjs';
import {airports} from '../functions/catalog.mjs';
import fs from 'node:fs';
const leg={from:'ESH',to:'NQY',date:'2027-01-16',dateFrom:'2027-01-16',dateTo:'2027-01-16',slot:0};
const back={from:'NQY',to:'ESH',date:'2027-01-18',dateFrom:'2027-01-18',dateTo:'2027-01-18',slot:1};
// Synthetic fixture strictly confined to automated tests. Never persisted or exposed in the app.
const fixture=(l,reserved=0)=>({...l,id:flightId(l),capacity:12,reserved,status:'filling',farePence:12900});
const owner={registration:'TEST-ONLY',aircraftType:'TEST FIXTURE',ownerName:'Test',email:'test@example.invalid',homeAirport:'ESH',currentAirport:'NQY',seats:6,startDate:'2027-01-16',endDate:'2027-01-18',weekdays:[1,2],windows:[0,1],locationConfirmed:true,contactConsent:true};
test('valid return and deterministic IDs',()=>{assert.equal(flightId(leg),'ESH_NQY_2027-01-16_0');assert.deepEqual(validateRequest({outbound:leg,inbound:back,passengers:4}),{outbound:leg,inbound:back,passengers:4})});
test('capacity is never exceeded; full is not automatically confirmed',()=>{const full=reserveFlight(fixture(leg,8),4);assert.equal(full.reserved,12);assert.equal(full.status,'awaiting_operator');assert.throws(()=>reserveFlight(full,1));assert.equal(approveFlight(full).status,'confirmed');assert.throws(()=>approveFlight(fixture(leg,8)))});
test('return protection requires both flights to be approved',()=>{const f=approveFlight(reserveFlight(fixture(leg,8),4));const r=fixture(back,8);assert.equal(bookingStatus([f,r]),'provisional');assert.equal(bookingStatus([f,approveFlight(reserveFlight(r,4))]),'payment_due');assert.equal(bookingStatus([f,{...r,status:'cancelled'}]),'cancelled')});
test('invalid inputs cannot be reserved',()=>{for(const change of [{from:'BAD'},{to:'ESH'},{date:'2027-02-30'},{slot:4}])assert.throws(()=>validateRequest({outbound:{...leg,...change},passengers:1}));assert.throws(()=>validateRequest({outbound:leg,passengers:5}));assert.throws(()=>validateRequest({outbound:leg,inbound:{...back,date:'2027-01-15'},passengers:1}));assert.throws(()=>validateRequest({outbound:leg,passengers:1},'2027-01-17'))});
test('unverified, missing and expired aircraft cannot be offered',()=>{assert.equal(isVerifiedOffer(null),false);assert.equal(isVerifiedOffer(fixture(leg)),false);const f={...fixture(leg),verified:true,operatorId:'test',operatorName:'TEST',aocNumber:'TEST',aircraftRegistration:'TEST',aircraftType:'TEST',quoteExpiresAtMs:Date.now()+60000};assert.equal(isVerifiedOffer(f),true);assert.equal(isVerifiedOffer({...f,quoteExpiresAtMs:0}),false);assert.equal(isVerifiedOffer({...f,capacity:13}),false)});
test('flexible travel interest holds no flight or seat',()=>{const out={...leg,slot:null};assert.deepEqual(validateInterest({outbound:out,inbound:back,passengers:2}),{outbound:out,inbound:back,passengers:2});assert.throws(()=>validateInterest({outbound:leg,inbound:{...back,date:'2027-01-10'},passengers:2}))});
test('owner interest remains pending and validates location, seats, date and windows',()=>{const d=validateAircraftInterest({...owner,status:'confirmed',verified:true});assert.equal(d.status,'pending_verification');assert.equal(d.verified,undefined);assert.equal(d.currentAirport,'NQY');for(const change of [{seats:13},{currentAirport:'BAD'},{weekdays:[]},{windows:[5]},{locationConfirmed:false},{endDate:'2027-01-01'}])assert.throws(()=>validateAircraftInterest({...owner,...change}))});
test('web and backend share identical rules and catalog',()=>{for(const f of ['core.mjs','catalog.mjs','demand.mjs'])assert.equal(fs.readFileSync(new URL('../functions/'+f,import.meta.url),'utf8'),fs.readFileSync(new URL('../web/src/'+f,import.meta.url),'utf8'));assert.equal(airports.length,110);assert.equal(new Set(airports.map(a=>a.icao)).size,110)});
test('identity API result cannot be forged by sandbox or another account',async()=>{
 const {identityResult,requireVerifiedAccount}=await import('../functions/identity.mjs');
 const id={id:'vs_TEST',client_reference_id:'uid',status:'verified',livemode:false};
 assert.equal(identityResult(id,'uid').status,'sandbox_verified');
 assert.equal(identityResult({...id,livemode:true},'uid').status,'verified');
 assert.throws(()=>identityResult(id,'other'));
 assert.throws(()=>requireVerifiedAccount({uid:'uid',token:{email_verified:false}}));
 assert.throws(()=>requireVerifiedAccount({uid:'uid',token:{email_verified:true,firebase:{sign_in_provider:'anonymous'}}}));
 assert.equal(requireVerifiedAccount({uid:'uid',token:{email_verified:true,firebase:{sign_in_provider:'password'}}}),'uid');
});

test('checkout only for own fully reserved operator-approved flights, and never live keys',async()=>{
 const {validatePayableBooking,verifyCheckout,requireSandboxKey,checkoutKey,checkoutUrls}=await import('../functions/payments.mjs');
 const f={...approveFlight(reserveFlight(fixture(leg,8),4)),verified:true};
 const b={uid:'uid',flightIds:[f.id],totalPence:12900,paymentStatus:'unpaid'};
 assert.equal(validatePayableBooking(b,[f],'uid'),12900);
 assert.throws(()=>validatePayableBooking(b,[{...f,status:'filling'}],'uid'));
 assert.throws(()=>validatePayableBooking(b,[{...f,reserved:11}],'uid'));
 assert.throws(()=>validatePayableBooking(b,[f],'other'));
 assert.throws(()=>validatePayableBooking({...b,paymentStatus:'sandbox_paid'},[f],'uid'));
 const s={livemode:false,mode:'payment',client_reference_id:'booking',metadata:{bookingId:'booking',uid:'uid'},currency:'gbp',amount_total:12900,payment_status:'paid',status:'complete'};
 assert.equal(verifyCheckout(s,b,'booking'),'sandbox_paid');
 assert.equal(verifyCheckout({...s,payment_status:'unpaid'},b,'booking'),'checkout_pending');
 assert.throws(()=>verifyCheckout({...s,livemode:true},b,'booking'));
 assert.throws(()=>verifyCheckout({...s,amount_total:1},b,'booking'));
 assert.throws(()=>requireSandboxKey('sk_live_forbidden'));
 assert.equal(requireSandboxKey('sk_test_fixture'),'sk_test_fixture');
 assert.notEqual(checkoutKey('booking'),checkoutKey('booking','expired'));
 assert.equal(new URL(checkoutUrls('https://example.com/app').success_url).hash,'#bookings');
 assert.equal(bookingStatus([f],'sandbox_paid'),'sandbox_paid');
});

test('deduplicate route demand, count flexible seats once, match compatible aircraft, protect contact privacy',async()=>{
 const {validatePassengerInterest,aggregateDemand,matchAircraft,rankCorridors}=await import('../functions/demand.mjs');
 const base={outbound:leg,inbound:null,passengers:2,contactEmail:'a@example.invalid',contactConsent:true};
 assert.throws(()=>validatePassengerInterest({...base,contactConsent:false}));
 assert.throws(()=>validatePassengerInterest({...base,contactEmail:'bad'}));
 const requests=[{...base,status:'interest',createdAt:'2027-01-01T00:00:00Z'},{...base,status:'interest',passengers:3,createdAt:'2027-01-02T00:00:00Z'},{...base,status:'interest',contactEmail:'b@example.invalid',outbound:{...leg,slot:null}}, {...base,status:'interest',contactEmail:'c@example.invalid'}];
 const routes=aggregateDemand(requests,'2027-01-01');
 assert.equal(routes.length,1);assert.equal(routes[0].people,7);assert.equal(routes[0].requests,3);assert.equal(routes[0].flexible,2);assert.equal(routes[0].windows[0],5);
 const aircraft={...owner,status:'pending_verification',currentAirport:'ESH',weekdays:[6],windows:[0,1],id:'test'};
 const ms=matchAircraft(routes,[aircraft],{privacyMinimum:3});assert.equal(ms.length,1);assert.equal(ms[0].interested,7);assert.equal(ms[0].capacityFit,true);assert.equal(ms[0].slot,0);assert.equal(ms[0].contactEmail,undefined);
 assert.equal(matchAircraft(routes,[{...aircraft,windows:[1]}],{privacyMinimum:3}).length,0);assert.equal(matchAircraft(routes,[{...aircraft,preferredDestination:'EGKB'}]).length,0);
 assert.equal(rankCorridors(routes)[0].passengerLegs,7);
});
