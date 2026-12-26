// The app receives only a status and a session ID. Identity document capture stays on Stripe.
import {HttpsError} from 'firebase-functions/v2/https';
export function requireVerifiedAccount(auth) {
 if(!auth||auth.token.email_verified!==true||auth.token.firebase?.sign_in_provider==='anonymous')throw new HttpsError('failed-precondition','Create an account and verify your email first.');
 return auth.uid;
}
export function identityResult(s,uid) {
 if(!s||s.client_reference_id!==uid)throw new HttpsError('permission-denied','Identity session does not belong to this account.');
 const status=s.status==='verified'?(s.livemode===true?'verified':'sandbox_verified'):s.status==='processing'?'processing':s.status==='canceled'?'cancelled':'requires_input';
 return {status,provider:'stripe',sessionId:s.id,liveMode:s.livemode===true};
}
async function stripeRequest(secret,path,params,idempotencyKey) {
 const response=await fetch('https://api.stripe.com/v1/identity/verification_sessions'+path,{
  method:params?'POST':'GET',headers:{Authorization:'Bearer '+secret,...(params?{'Content-Type':'application/x-www-form-urlencoded'}:{}),...(idempotencyKey?{'Idempotency-Key':idempotencyKey}:{})},...(params?{body:params}:{}),signal:AbortSignal.timeout(20000)
 });
 if(!response.ok)throw new HttpsError('unavailable','Identity provider could not complete the request. Try again later.');
 return response.json();
}
export async function retrieveSession(secret,id) {
 if(typeof id!=='string'||!/^vs_[A-Za-z0-9]+$/.test(id))throw new HttpsError('failed-precondition','Invalid verification session.');
 return stripeRequest(secret,'/'+id);
}
export async function newSession(secret,uid,returnUrl) {
 const url=new URL(returnUrl);if(url.protocol!=='https:')throw new HttpsError('failed-precondition','Configure an HTTPS identity return URL.');
 const params=new URLSearchParams({type:'document',client_reference_id:uid,return_url:url.href});
 params.append('options[document][allowed_types][]','passport');
 params.append('options[document][allowed_types][]','driving_license');
 // Live document capture only. Selfie biometric matching is deliberately not enabled by default.
 params.set('options[document][require_live_capture]','true');
 return stripeRequest(secret,'',params,'sky-id-'+uid+'-'+new Date().toISOString().slice(0,10));
}
