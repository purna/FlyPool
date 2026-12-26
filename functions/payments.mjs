import {createHash} from 'node:crypto';
import {HttpsError} from 'firebase-functions/v2/https';
export function requireSandboxKey(key) {
 if(typeof key!=='string'||! /^(sk|rk)_test_/.test(key))throw new HttpsError('failed-precondition','Prototype checkout requires a Stripe sandbox key. Live payments are disabled.');
 return key;
}
export function validatePayableBooking(booking,flights,uid) {
 if(!booking||booking.uid!==uid)throw new HttpsError('permission-denied','This booking is not yours.');
 if(!Array.isArray(booking.flightIds)||!booking.flightIds.length||flights.length!==booking.flightIds.length||!flights.every((f,i)=>f&&f.id===booking.flightIds[i]&&f.verified===true&&f.status==='confirmed'&&f.reserved===f.capacity&&f.capacity>=1&&f.capacity<=12))throw new HttpsError('failed-precondition','All journey flights must be full and operator-approved before checkout.');
 if(!Number.isSafeInteger(booking.totalPence)||booking.totalPence<=0)throw new HttpsError('failed-precondition','Invalid booking amount.');
 if(booking.paymentStatus==='sandbox_paid'||booking.paymentStatus==='paid')throw new HttpsError('already-exists','This booking has already been paid.');
 return booking.totalPence;
}
export function checkoutKey(bookingId,previous='first') {return 'skypool-'+createHash('sha256').update(bookingId+'|'+previous).digest('hex');}
export function verifyCheckout(session,booking,id) {
 if(!session||session.livemode!==false||session.mode!=='payment'||session.client_reference_id!==id||session.metadata?.bookingId!==id||session.metadata?.uid!==booking.uid||session.currency!=='gbp'||session.amount_total!==booking.totalPence)throw new HttpsError('failed-precondition','Checkout does not match this booking.');
 return session.payment_status==='paid'&&session.status==='complete'?'sandbox_paid':session.status==='expired'?'checkout_expired':'checkout_pending';
}
export function checkoutUrls(returnUrl) {
 const u=new URL(returnUrl);
 if(u.protocol!=='https:'||u.hostname.endsWith('.invalid'))throw new HttpsError('failed-precondition','Configure an HTTPS payment return URL.');
 const success=new URL(u),cancel=new URL(u);success.searchParams.set('checkout_return','1');cancel.searchParams.set('checkout_cancel','1');success.hash='bookings';cancel.hash='bookings';
 return {success_url:success.href,cancel_url:cancel.href};
}
