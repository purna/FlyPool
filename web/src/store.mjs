import {flightId,validateInterest,validateAircraftInterest,validateAirstripInterest,validateContact,bookingStatus,isVerifiedOffer} from './core.mjs';
import {validatePassengerInterest,aggregateDemand,matchAircraft,rankCorridors} from './demand.mjs';
const env=import.meta.env||{};
const demoKey='skypool-interest-v2',ownerKey='skypool-aircraft-interest-v1',stripKey='skypool-airstrip-interest-v1';
const read=()=>{try{return JSON.parse(localStorage.getItem(demoKey))||[]}catch{return []}};
const save=s=>localStorage.setItem(demoKey,JSON.stringify(s));
export async function makeStore(){
 if(!env.VITE_FIREBASE_PROJECT_ID)return {
  mode:'Local preview',
  async account(){return {status:'not_connected',email:null,emailVerified:false}},
  async flight(){return null},
  async reserve(){throw Error('No verified aircraft available.')},
  async registerInterest(input){const data=validatePassengerInterest(input),s=read();const prior=s.find(b=>b.id===input.requestId);if(prior)return prior;const b={...data,id:input.requestId,status:'interest',createdAt:new Date().toISOString()};s.unshift(b);save(s);return b},
  async registerAircraft(input){const data=validateAircraftInterest(input),records=JSON.parse(localStorage.getItem(ownerKey)||'[]');const record={...data,id:data.registration,locationReportedAt:new Date().toISOString()};localStorage.setItem(ownerKey,JSON.stringify([record,...records.filter(r=>r.id!==record.id)]));return record},
  async aircraftInterests(){return JSON.parse(localStorage.getItem(ownerKey)||'[]')},
  async registerAirstrip(input){const data=validateAirstripInterest(input),records=JSON.parse(localStorage.getItem(stripKey)||'[]');const record={...data,id:crypto.randomUUID(),createdAt:new Date().toISOString()};localStorage.setItem(stripKey,JSON.stringify([record,...records]));return record},
  async airstripInterests(){return JSON.parse(localStorage.getItem(stripKey)||'[]')},
  async withdrawAirstrip(id){localStorage.setItem(stripKey,JSON.stringify((await this.airstripInterests()).filter(r=>r.id!==id)))},
  async bookings(){return []},
  async interests(){return read()},
 async withdrawInterest(id){save(read().filter(r=>r.id!==id))},
 async withdrawAircraft(id){localStorage.setItem(ownerKey,JSON.stringify((await this.aircraftInterests()).filter(r=>r.id!==id)))},
 async resetPassword(){throw Error('Password reset needs the connected account service — not available in local preview.')},
 async updateProfile(){throw Error('Profiles need the connected account service — not available in local preview.')},
 async beginEmailChange(){throw Error('Email changes need the connected account service — not available in local preview.')},
 async changePassword(){throw Error('Password changes need the connected account service — not available in local preview.')},
 async mfaFactors(){return []},
 async startTotpEnrollment(){throw Error('Two-factor authentication needs the connected account service — not available in local preview.')},
 async ownerMatches(){return {matches:matchAircraft(aggregateDemand(read()),await this.aircraftInterests(),{privacyMinimum:3}),capped:false}},
 async demandDashboard(){return {routes:aggregateDemand(read()),corridors:rankCorridors(aggregateDemand(read())),matches:matchAircraft(aggregateDemand(read()),await this.aircraftInterests()),capped:false}},
  async approve(){throw Error('No verified aircraft available.')},
  async registerContact(input){const data=validateContact(input),key='skypool-messages-v1';const ms=JSON.parse(localStorage.getItem(key)||'[]');const m={...data,id:'msg_'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),createdAt:new Date().toISOString(),status:'received'};ms.unshift(m);localStorage.setItem(key,JSON.stringify(ms));return m},
  async contactMessages(){return JSON.parse(localStorage.getItem('skypool-messages-v1')||'[]')},
  async markContactMessage(id,read=true){const key='skypool-messages-v1',ms=JSON.parse(localStorage.getItem(key)||'[]').map(m=>m.id===id?{...m,status:read?'read':'new'}:m);localStorage.setItem(key,JSON.stringify(ms));return {status:'ok'}},
 };
 const [{initializeApp},{getAuth,signInAnonymously,connectAuthEmulator,EmailAuthProvider,linkWithCredential,signInWithEmailAndPassword,sendEmailVerification,signOut,sendPasswordResetEmail,updateProfile,updatePassword,reauthenticateWithCredential,verifyBeforeEmailUpdate,multiFactor,getMultiFactorResolver,TotpMultiFactorGenerator},{getFirestore,doc,getDoc,getDocs,collection,query,where,connectFirestoreEmulator},{getFunctions,httpsCallable,connectFunctionsEmulator}]=await Promise.all([import('firebase/app'),import('firebase/auth'),import('firebase/firestore'),import('firebase/functions')]);
 const app=initializeApp({apiKey:env.VITE_FIREBASE_API_KEY,authDomain:env.VITE_FIREBASE_AUTH_DOMAIN,projectId:env.VITE_FIREBASE_PROJECT_ID,appId:env.VITE_FIREBASE_APP_ID});
 const auth=getAuth(app),db=getFirestore(app),fn=getFunctions(app,'europe-west2');
 if(env.VITE_FIREBASE_USE_EMULATORS==='true'){connectAuthEmulator(auth,'http://localhost:9099',{disableWarnings:true});connectFirestoreEmulator(db,'localhost',8080);connectFunctionsEmulator(fn,'localhost',5001)}
 await auth.authStateReady();if(!auth.currentUser)await signInAnonymously(auth);
 return {mode:'Firebase',
 async account(){const u=auth.currentUser;await u.reload();await u.getIdToken(true);const token=await u.getIdTokenResult();return {email:u.email,emailVerified:u.emailVerified,displayName:u.displayName,admin:token.claims.admin===true}},
 async createAccount(email,password){const user=auth.currentUser;if(!user.isAnonymous)throw Error('You already have an account.');await linkWithCredential(user,EmailAuthProvider.credential(email,password));await sendEmailVerification(auth.currentUser)},
 async signIn(email,password){await signInWithEmailAndPassword(auth,email,password)},
 async logout(){await signOut(auth);await signInAnonymously(auth)},
 async resendEmail(){await sendEmailVerification(auth.currentUser)},
 async resetPassword(email){await sendPasswordResetEmail(auth,email)},
 async updateProfile(displayName){await updateProfile(auth.currentUser,{displayName})},
 async beginEmailChange(newEmail){await verifyBeforeEmailUpdate(auth.currentUser,newEmail)},
 async changePassword(currentPassword,newPassword){const u=auth.currentUser;await reauthenticateWithCredential(u,EmailAuthProvider.credential(u.email,currentPassword));await updatePassword(u,newPassword)},
 async mfaFactors(){return multiFactor(auth.currentUser).enrolledFactors.map(f=>({id:f.uid,displayName:f.displayName||'Authenticator app',factorId:f.factorId}))},
 async startTotpEnrollment(){const session=await multiFactor(auth.currentUser).getSession();const secret=await TotpMultiFactorGenerator.generateSecret(session);return {secret,uri:secret.generateQrCodeUrl(auth.currentUser.email,'FlyPool')}},
 async finishTotpEnrollment(secret,code){const assertion=TotpMultiFactorGenerator.assertionWithTotp(secret,code);await multiFactor(auth.currentUser).enrollWithAssertion(assertion,'Authenticator app')},
 async unenrollMfa(id){await multiFactor(auth.currentUser).unenroll(id)},
 async signIn(email,password){try{await signInWithEmailAndPassword(auth,email,password)}catch(e){
  // A 2FA-enabled account asks for the TOTP code at sign-in.
  if(e?.code==='auth/multi-factor-auth-required'){const err=new Error('Enter the 6-digit code from your authenticator app.');err.mfaResolver=getMultiFactorResolver(auth,e);throw err}
  throw e}},
 async resolveMfa(resolver,code){const hint=resolver.hints.find(h=>h.factorId===TotpMultiFactorGenerator.FACTOR_ID)||resolver.hints[0];await resolver.resolveSignIn(TotpMultiFactorGenerator.assertion(hint,code))},
 async beginCheckout(bookingId){return (await httpsCallable(fn,'beginCheckout')({bookingId})).data},
 async refreshCheckout(bookingId){return (await httpsCallable(fn,'refreshCheckout')({bookingId})).data},
 async beginIdentity(){return (await httpsCallable(fn,'beginIdentityVerification')()).data},
 async flight(leg){const snap=await getDoc(doc(db,'flights',flightId(leg)));const f=snap.data();return isVerifiedOffer(f)?f:null},
 async reserve(input){const r=await httpsCallable(fn,'reserveJourney')({...input,requestId:input.requestId||crypto.randomUUID()});return r.data},
 async registerInterest(input){const r=await httpsCallable(fn,'registerInterest')({...input,requestId:input.requestId||crypto.randomUUID()});return r.data},
 async registerAircraft(input){return (await httpsCallable(fn,'registerAircraftInterest')(input)).data},
 async registerAirstrip(input){return (await httpsCallable(fn,'registerAirstripInterest')(input)).data},
 async airstripInterests(){const ss=await getDocs(query(collection(db,'airstripInterests'),where('uid','==',auth.currentUser.uid)));return ss.docs.map(d=>({...d.data(),id:d.id}))},
 async withdrawAirstrip(id){await httpsCallable(fn,'withdrawAirstripInterest')({id})},
 async aircraftInterests(){const ss=await getDocs(query(collection(db,'aircraftInterests'),where('uid','==',auth.currentUser.uid)));return ss.docs.map(d=>({...d.data(),id:d.id}))},
 async withdrawInterest(id){await httpsCallable(fn,'withdrawInterest')({id})},
 async withdrawAircraft(id){await httpsCallable(fn,'withdrawAircraftInterest')({id})},
 async ownerMatches(){return (await httpsCallable(fn,'ownerMatches')()).data},
 async demandDashboard(){return (await httpsCallable(fn,'demandDashboard')()).data},
 async interests(){const ss=await getDocs(query(collection(db,'interests'),where('uid','==',auth.currentUser.uid)));return ss.docs.map(d=>({...d.data(),id:d.id}))},
 async bookings(){const ss=await getDocs(query(collection(db,'bookings'),where('uid','==',auth.currentUser.uid)));return Promise.all(ss.docs.map(async d=>{const b=d.data(),flights=await Promise.all(b.flightIds.map(async id=>(await getDoc(doc(db,'flights',id))).data()));return {...b,id:d.id,flights,status:bookingStatus(flights,b.paymentStatus)}}))},
 async approve(id){await httpsCallable(fn,'approveFullFlight')({flightId:id})},
 async registerContact(input){return (await httpsCallable(fn,'registerContact')(input)).data},
 async contactMessages(){return (await httpsCallable(fn,'listContactMessages')()).messages},
 async markContactMessage(id,read=true){return (await httpsCallable(fn,'markContactMessage')({id,read})).data}};
}
