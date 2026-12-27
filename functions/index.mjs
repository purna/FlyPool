import {initializeApp} from 'firebase-admin/app';
import {getFirestore,FieldValue} from 'firebase-admin/firestore';
import {onCall,onRequest,HttpsError} from 'firebase-functions/v2/https';
import Stripe from 'stripe';
import {requireSandboxKey,validatePayableBooking,checkoutKey,verifyCheckout,checkoutUrls} from './payments.mjs';
import {defineSecret,defineString} from 'firebase-functions/params';
import {requireVerifiedAccount,identityResult,retrieveSession,newSession} from './identity.mjs';
import {validatePassengerInterest,aggregateDemand,matchAircraft,rankCorridors} from './demand.mjs';
import {validateRequest,validateInterest,validateAircraftInterest,validateAirstripInterest,validateContact,flightId,isVerifiedOffer,reserveFlight,approveFlight} from './core.mjs';
initializeApp();
const db=getFirestore(), region='europe-west2';
const stripeKey=defineSecret('STRIPE_IDENTITY_SECRET');
const paymentKey=defineSecret('STRIPE_PAYMENTS_SECRET');
const webhookKey=defineSecret('STRIPE_CHECKOUT_WEBHOOK_SECRET');
const paymentReturn=defineString('PAYMENT_RETURN_URL',{default:'https://example.invalid/'});
const launchMode=defineString('LAUNCH_MODE',{default:'interest'});
function requireBookingPhase(){if(launchMode.value()!=='booking')throw new HttpsError('failed-precondition','SkyPool is accepting expressions of interest only. Bookings and payments are disabled.');}
const identityReturn=defineString('IDENTITY_RETURN_URL',{default:'https://example.invalid/'});
const todayUK=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function auth(request){if(!request.auth)throw new HttpsError('unauthenticated','Sign in first.');return request.auth.uid;}
export const reserveJourney=onCall({region,secrets:[stripeKey]},async request=>{
 requireBookingPhase();
 const uid=requireVerifiedAccount(request.auth);
 let journey;
 try{journey=validateRequest(request.data,todayUK());}catch(e){throw new HttpsError('invalid-argument',e.message);}
 if(journey.passengers!==1)throw new HttpsError('failed-precondition','Real reservations currently require one verified traveller per account. Group identity checks are not implemented.');
 const key=request.data.requestId;
 if(typeof key!=='string'||!/^[a-zA-Z0-9_-]{8,80}$/.test(key)) throw new HttpsError('invalid-argument','Invalid request ID.');
 const id=uid+'_'+key, bookingRef=db.collection('bookings').doc(id);
 const identityRef=db.collection('identities').doc(uid),identitySnap=await identityRef.get();
 const identityRecord=identitySnap.data();if(identityRecord?.status!=='verified'||identityRecord?.liveMode!==true)throw new HttpsError('failed-precondition','Government ID verification is required before booking.');
 const latest=identityResult(await retrieveSession(stripeKey.value(),identityRecord.sessionId),uid);
 if(latest.status!=='verified'||!latest.liveMode)throw new HttpsError('failed-precondition','Government ID verification is no longer valid.');
 const legs=[journey.outbound,...(journey.inbound?[journey.inbound]:[])];
 const refs=legs.map(l=>db.collection('flights').doc(flightId(l)));
 return db.runTransaction(async tx=>{
  const existing=await tx.get(bookingRef);
  if(existing.exists)return {id,...existing.data()};
  const identity=await tx.get(identityRef);
  if(identity.data()?.status!=='verified'||identity.data()?.liveMode!==true||identity.data()?.sessionId!==latest.sessionId)throw new HttpsError('failed-precondition','Government ID verification is required before booking.');
  const docs=await Promise.all(refs.map(r=>tx.get(r)));
  let flights;
  try{flights=legs.map((l,i)=>{const f=docs[i].data();if(!isVerifiedOffer(f)||f.id!==flightId(l)||f.from!==l.from||f.to!==l.to||f.date!==l.date||f.slot!==l.slot)throw Error("No verified aircraft available for this journey.");return reserveFlight(f,journey.passengers)});}catch(e){throw new HttpsError('failed-precondition',e.message);}
  flights.forEach((f,i)=>tx.set(refs[i],{...f,updatedAt:FieldValue.serverTimestamp()}));
  const booking={uid,flightIds:flights.map(f=>f.id),passengers:journey.passengers,totalPence:flights.reduce((s,f)=>s+f.farePence*journey.passengers,0),returnProtected:!!journey.inbound,paymentStatus:'unpaid'};
  tx.create(bookingRef,{...booking,createdAt:FieldValue.serverTimestamp()});
  return {id,...booking};
 });
});
export const approveFullFlight=onCall({region},async request=>{
 requireBookingPhase();
 auth(request);
 if(request.auth.token.operator!==true)throw new HttpsError('permission-denied','Operator access required.');
 const id=request.data?.flightId;
 if(typeof id!=='string'||! /^[A-Z]{3,4}_[A-Z]{3,4}_\d{4}-\d{2}-\d{2}_[0-3]$/.test(id))throw new HttpsError('invalid-argument','Invalid flight ID.');
 const ref=db.collection('flights').doc(id);
 return db.runTransaction(async tx=>{
  const snap=await tx.get(ref);if(!snap.exists)throw new HttpsError('not-found','Flight not found.');
  if(!isVerifiedOffer(snap.data())||typeof request.auth.token.operatorId!=='string'||request.auth.token.operatorId!==snap.data().operatorId)throw new HttpsError('permission-denied','Only the verified aircraft operator may approve this flight.');
  let flight;try{flight=approveFlight(snap.data());}catch(e){throw new HttpsError('failed-precondition',e.message);}
  tx.update(ref,{status:flight.status,approvedAt:FieldValue.serverTimestamp()});return {id,status:flight.status};
 });
});

export const registerInterest=onCall({region},async request=>{
 const uid=auth(request);let journey;
 try{journey=validatePassengerInterest(request.data,todayUK());}catch(e){throw new HttpsError('invalid-argument',e.message);}
 const key=request.data.requestId;
 if(typeof key!=='string'||!/^[a-zA-Z0-9_-]{8,80}$/.test(key))throw new HttpsError('invalid-argument','Invalid request ID.');
 const id=uid+'_'+key, ref=db.collection('interests').doc(id);
 return db.runTransaction(async tx=>{
  const prior=await tx.get(ref);if(prior.exists)return {id,status:'interest'};
  tx.create(ref,{...journey,uid,status:'interest',createdAt:FieldValue.serverTimestamp()});
  return {id,status:'interest'};
 });
});

export const registerAircraftInterest=onCall({region},async request=>{
 const uid=auth(request);let aircraft;
 try{aircraft=validateAircraftInterest(request.data,todayUK());}catch(e){throw new HttpsError('invalid-argument',e.message);}
 // One privately owned registration record per user and registration; self-declarations never create offers.
 const id=uid+'_'+aircraft.registration,ref=db.collection('aircraftInterests').doc(id);
 await db.runTransaction(async tx=>{
  const existing=await tx.get(ref);
  tx.set(ref,{...aircraft,uid,status:'pending_verification',locationReportedAt:FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp(),...(existing.exists?{}:{createdAt:FieldValue.serverTimestamp()})},{merge:true});
 });
 return {id,status:'pending_verification'};
});

// Airstrip/aerodrome registration — separate from aircraft registration. Describes a
// landing site and its published facilities; never creates flights or offers.
export const registerAirstripInterest=onCall({region},async request=>{
 const uid=auth(request);let strip;
 try{strip=validateAirstripInterest(request.data,todayUK());}catch(e){throw new HttpsError('invalid-argument',e.message);}
 const id=uid+'_'+crypto.randomUUID(),ref=db.collection('airstripInterests').doc(id);
 await ref.set({...strip,uid,createdAt:FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp()});
 return {id,status:'pending_verification'};
});

export const withdrawAirstripInterest=onCall({region},async request=>{
 const uid=auth(request),id=request.data?.id;
 if(typeof id!=='string'||!id.startsWith(uid+'_')||! /^[A-Za-z0-9_-]+$/.test(id)||id.length>220)throw new HttpsError('invalid-argument','Invalid registration.');
 const ref=db.collection('airstripInterests').doc(id),snap=await ref.get();
 if(!snap.exists||snap.data().uid!==uid)throw new HttpsError('permission-denied','Registration not found.');
 await ref.delete();return {status:'withdrawn'};
});

export const identityStatus=onCall({region,secrets:[stripeKey]},async request=>{
 requireBookingPhase();
 const uid=auth(request);
 const ref=db.collection('identities').doc(uid),snap=await ref.get();
 if(!snap.exists)return {status:'not_started'};
 const data=snap.data();
 const result=identityResult(await retrieveSession(stripeKey.value(),data.sessionId),uid);
 // Ignore an outdated concurrent response for an earlier session.
 await db.runTransaction(async tx=>{const current=await tx.get(ref);if(current.data()?.sessionId===result.sessionId)tx.set(ref,{...result,updatedAt:FieldValue.serverTimestamp()},{merge:true});});
 return {status:result.status,provider:result.provider};
});
export const beginIdentityVerification=onCall({region,secrets:[stripeKey]},async request=>{
 requireBookingPhase();
 const uid=requireVerifiedAccount(request.auth);
 const returnUrl=identityReturn.value();if(returnUrl.includes('example.invalid'))throw new HttpsError('failed-precondition','Identity provider is not configured.');
 const ref=db.collection('identities').doc(uid),snap=await ref.get();let session;
 if(snap.exists){session=await retrieveSession(stripeKey.value(),snap.data().sessionId);const r=identityResult(session,uid);if(r.status==='verified'||r.status==='sandbox_verified'||r.status==='processing')return {status:r.status};if(r.status==='cancelled')session=null;}
 if(!session)session=await newSession(stripeKey.value(),uid,returnUrl);
 const result=identityResult(session,uid);
 await ref.set({...result,updatedAt:FieldValue.serverTimestamp()},{merge:true});
 const url=session.url?new URL(session.url):null;
 if(url&&(url.protocol!=='https:'||!(url.hostname==='stripe.com'||url.hostname.endsWith('.stripe.com'))))throw new HttpsError('internal','Invalid identity link.');
 return {status:result.status,url:url?.href||null};
});

// Hosted Stripe Checkout: sandbox-only. No card data is captured by SkyPool.
function stripePayments(){return new Stripe(requireSandboxKey(paymentKey.value()));}
function bookingDocumentId(value,uid){if(typeof value!=='string'||!value.startsWith(uid+'_')||value.length>220||! /^[A-Za-z0-9_-]+$/.test(value))throw new HttpsError('invalid-argument','Invalid booking ID.');return value;}
async function recordCheckout(session){
 const id=session.client_reference_id;
 if(typeof id!=='string'||! /^[A-Za-z0-9_-]{8,220}$/.test(id))throw new HttpsError('invalid-argument','Invalid checkout reference.');
 const ref=db.collection('bookings').doc(id);
 return db.runTransaction(async tx=>{
  const snap=await tx.get(ref),b=snap.data();
  if(!b||b.paymentSessionId!==session.id)throw new HttpsError('failed-precondition','Checkout session not registered.');
  const status=verifyCheckout(session,b,id);
  if(b.paymentStatus==='sandbox_paid'||b.paymentStatus==='paid')return {status:b.paymentStatus};
  tx.update(ref,{paymentStatus:status,paymentUpdatedAt:FieldValue.serverTimestamp(),...(status==='sandbox_paid'?{paymentCompletedAt:FieldValue.serverTimestamp()}:{})});
  return {status};
 });
}
export const beginCheckout=onCall({region,secrets:[paymentKey]},async request=>{
 requireBookingPhase();
 const uid=requireVerifiedAccount(request.auth),id=bookingDocumentId(request.data?.bookingId,uid);
 const ref=db.collection('bookings').doc(id),snap=await ref.get(),b=snap.data();
 if(!b||b.uid!==uid)throw new HttpsError('permission-denied','Booking not found.');
 const identity=(await db.collection('identities').doc(uid).get()).data();
 if(identity?.status!=='verified'||identity?.liveMode!==true)throw new HttpsError('failed-precondition','Identity verification is required before checkout.');
 const flights=await Promise.all(b.flightIds.map(async fid=>(await db.collection('flights').doc(fid).get()).data()));
 const total=validatePayableBooking(b,flights,uid),stripe=stripePayments();
 let previous=b.paymentSessionId||'first';
 if(b.paymentSessionId){
  const existing=await stripe.checkout.sessions.retrieve(b.paymentSessionId);
  const status=verifyCheckout(existing,b,id);
  if(status==='sandbox_paid'){await recordCheckout(existing);return {status};}
  if(existing.status==='open'&&existing.url)return {status:'checkout_pending',url:existing.url,sandbox:true};
  if(existing.status!=='expired')throw new HttpsError('failed-precondition','Previous checkout is still processing. Refresh your payment status.');
 }
 const urls=checkoutUrls(paymentReturn.value());
 const session=await stripe.checkout.sessions.create({mode:'payment',payment_method_types:['card'],line_items:[{quantity:1,price_data:{currency:'gbp',unit_amount:total,product_data:{name:'SkyPool prototype journey (sandbox)'}}}],client_reference_id:id,metadata:{bookingId:id,uid},...urls},{idempotencyKey:checkoutKey(id,previous)});
 if(session.livemode!==false)throw new HttpsError('failed-precondition','Live payments are disabled.');
 await db.runTransaction(async tx=>{
  const current=(await tx.get(ref)).data();
  const docs=await Promise.all(current.flightIds.map(fid=>tx.get(db.collection('flights').doc(fid))));
  validatePayableBooking(current,docs.map(d=>d.data()),uid);
  if((current.paymentSessionId||'first')!==previous&&current.paymentSessionId!==session.id)throw new HttpsError('aborted','Checkout changed. Please refresh.');
  tx.update(ref,{paymentSessionId:session.id,paymentStatus:'checkout_pending',paymentUpdatedAt:FieldValue.serverTimestamp()});
 });
 const url=new URL(session.url);
 if(url.protocol!=='https:'||!(url.hostname==='stripe.com'||url.hostname.endsWith('.stripe.com')))throw new HttpsError('internal','Invalid checkout URL.');
 return {status:'checkout_pending',url:url.href,sandbox:true};
});
export const refreshCheckout=onCall({region,secrets:[paymentKey]},async request=>{
 requireBookingPhase();
 const uid=auth(request),id=bookingDocumentId(request.data?.bookingId,uid);
 const b=(await db.collection('bookings').doc(id).get()).data();
 if(!b||b.uid!==uid)throw new HttpsError('permission-denied','Booking not found.');
 if(!b.paymentSessionId)return {status:'unpaid'};
 return recordCheckout(await stripePayments().checkout.sessions.retrieve(b.paymentSessionId));
});
export const stripeCheckoutWebhook=onRequest({region,secrets:[paymentKey,webhookKey]},async(req,res)=>{
 if(launchMode.value()!=='booking'){res.status(403).send('Interest-only release');return;}
 if(req.method!=='POST'){res.status(405).send('Method not allowed');return;}
 let event,stripe;
 try{stripe=stripePayments();event=stripe.webhooks.constructEvent(req.rawBody,req.get('stripe-signature'),webhookKey.value());}
 catch{res.status(400).send('Invalid webhook');return;}
 if(event.livemode!==false){res.status(400).send('Live events disabled');return;}
 if(['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.expired'].includes(event.type)){
  try{await recordCheckout(await stripe.checkout.sessions.retrieve(event.data.object.id));}
  catch{res.status(500).send('Retry webhook');return;}
 }
 res.status(200).send('OK');
});

const MAX_RECORDS=5000;
async function interestSnapshot(){const snap=await db.collection('interests').where('status','==','interest').limit(MAX_RECORDS).get();return {routes:aggregateDemand(snap.docs.map(d=>d.data()),todayUK()),capped:snap.size===MAX_RECORDS};}
export const ownerMatches=onCall({region},async request=>{
 const uid=auth(request);
 const owned=await db.collection('aircraftInterests').where('uid','==',uid).get();
 if(owned.empty)return {matches:[],capped:false};
 const demand=await interestSnapshot();
 return {matches:matchAircraft(demand.routes,owned.docs.map(d=>({...d.data(),id:d.id})),{privacyMinimum:3}),capped:demand.capped};
});
export const demandDashboard=onCall({region},async request=>{
 requireVerifiedAccount(request.auth);if(request.auth.token.admin!==true)throw new HttpsError('permission-denied','SkyPool administrator access required.');
 const demand=await interestSnapshot();
 const fleet=await db.collection('aircraftInterests').where('status','==','pending_verification').limit(MAX_RECORDS).get();
 return {routes:demand.routes,corridors:rankCorridors(demand.routes),matches:matchAircraft(demand.routes,fleet.docs.map(d=>({...d.data(),id:d.id}))),capped:demand.capped||fleet.size===MAX_RECORDS};
});
export const withdrawInterest=onCall({region},async request=>{
 const uid=auth(request),id=request.data?.id;
 if(typeof id!=='string'||!id.startsWith(uid+'_')||! /^[A-Za-z0-9_-]+$/.test(id)||id.length>220)throw new HttpsError('invalid-argument','Invalid interest.');
 const ref=db.collection('interests').doc(id),snap=await ref.get();
 if(!snap.exists||snap.data().uid!==uid)throw new HttpsError('permission-denied','Interest not found.');
 await ref.delete();return {status:'withdrawn'};
});
export const withdrawAircraftInterest=onCall({region},async request=>{
 const uid=auth(request),id=request.data?.id;
 if(typeof id!=='string'||!id.startsWith(uid+'_')||! /^[A-Za-z0-9_-]+$/.test(id)||id.length>220)throw new HttpsError('invalid-argument','Invalid registration.');
 const ref=db.collection('aircraftInterests').doc(id),snap=await ref.get();
 if(!snap.exists||snap.data().uid!==uid)throw new HttpsError('permission-denied','Registration not found.');
 await ref.delete();return {status:'withdrawn'};
});
// Admin inbox: read contact messages inside the app and mark them handled.
export const listContactMessages=onCall({region},async request=>{
 requireVerifiedAccount(request.auth);if(request.auth.token.admin!==true)throw new HttpsError('permission-denied','SkyPool administrator access required.');
 const ss=await db.collection('messages').orderBy('createdAt','desc').limit(200).get();
 return {messages:ss.docs.map(d=>({message:d.data().message,subject:d.data().subject,name:d.data().name,email:d.data().email,status:d.data().status,createdAt:d.data().createdAt,id:d.id}))};
});
export const markContactMessage=onCall({region},async request=>{
 requireVerifiedAccount(request.auth);if(request.auth.token.admin!==true)throw new HttpsError('permission-denied','SkyPool administrator access required.');
 const id=request.data?.id,read=request.data?.read!==false;
 if(typeof id!=='string'||!/^[A-Za-z0-9_-]{1,120}$/.test(id))throw new HttpsError('invalid-argument','Invalid message.');
 await db.collection('messages').doc(id).set({status:read?'read':'new',updatedAt:FieldValue.serverTimestamp()},{merge:true});
 return {status:'ok'};
});
// Public contact form. Sign-in optional; messages are owner-private (admin-only reads).
export const registerContact=onCall({region},async request=>{
 let data;
 try{data=validateContact(request.data);}catch(e){throw new HttpsError('invalid-argument',e.message);}
 await db.collection('messages').doc().set({...data,uid:request.auth?.uid??null,createdAt:FieldValue.serverTimestamp(),status:'new'});
 return {status:'received'};
});
