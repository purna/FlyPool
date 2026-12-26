import {flightId,validateInterest,validateAircraftInterest,bookingStatus,isVerifiedOffer} from './core.mjs';
import {validatePassengerInterest,aggregateDemand,matchAircraft,rankCorridors} from './demand.mjs';
const env=import.meta.env||{};
const demoKey='skypool-interest-v2',ownerKey='skypool-aircraft-interest-v1';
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
  async bookings(){return []},
  async interests(){return read()},
 async withdrawInterest(id){save(read().filter(r=>r.id!==id))},
 async withdrawAircraft(id){localStorage.setItem(ownerKey,JSON.stringify((await this.aircraftInterests()).filter(r=>r.id!==id)))},
 async ownerMatches(){return {matches:matchAircraft(aggregateDemand(read()),await this.aircraftInterests(),{privacyMinimum:3}),capped:false}},
 async demandDashboard(){return {routes:aggregateDemand(read()),corridors:rankCorridors(aggregateDemand(read())),matches:matchAircraft(aggregateDemand(read()),await this.aircraftInterests()),capped:false}},
  async approve(){throw Error('No verified aircraft available.')},
  reset(){localStorage.removeItem(demoKey);localStorage.removeItem(ownerKey)}
 };
 const [{initializeApp},{getAuth,signInAnonymously,connectAuthEmulator,EmailAuthProvider,linkWithCredential,signInWithEmailAndPassword,sendEmailVerification,signOut},{getFirestore,doc,getDoc,getDocs,collection,query,where,connectFirestoreEmulator},{getFunctions,httpsCallable,connectFunctionsEmulator}]=await Promise.all([import('firebase/app'),import('firebase/auth'),import('firebase/firestore'),import('firebase/functions')]);
 const app=initializeApp({apiKey:env.VITE_FIREBASE_API_KEY,authDomain:env.VITE_FIREBASE_AUTH_DOMAIN,projectId:env.VITE_FIREBASE_PROJECT_ID,appId:env.VITE_FIREBASE_APP_ID});
 const auth=getAuth(app),db=getFirestore(app),fn=getFunctions(app,'europe-west2');
 if(env.VITE_FIREBASE_USE_EMULATORS==='true'){connectAuthEmulator(auth,'http://localhost:9099',{disableWarnings:true});connectFirestoreEmulator(db,'localhost',8080);connectFunctionsEmulator(fn,'localhost',5001)}
 await auth.authStateReady();if(!auth.currentUser)await signInAnonymously(auth);
 return {mode:'Firebase',
 async account(){const u=auth.currentUser;await u.reload();await u.getIdToken(true);const token=await u.getIdTokenResult();return {email:u.email,emailVerified:u.emailVerified,admin:token.claims.admin===true}},
 async createAccount(email,password){const user=auth.currentUser;if(!user.isAnonymous)throw Error('You already have an account.');await linkWithCredential(user,EmailAuthProvider.credential(email,password));await sendEmailVerification(auth.currentUser)},
 async signIn(email,password){await signInWithEmailAndPassword(auth,email,password)},
 async logout(){await signOut(auth);await signInAnonymously(auth)},
 async resendEmail(){await sendEmailVerification(auth.currentUser)},
 async beginCheckout(bookingId){return (await httpsCallable(fn,'beginCheckout')({bookingId})).data},
 async refreshCheckout(bookingId){return (await httpsCallable(fn,'refreshCheckout')({bookingId})).data},
 async beginIdentity(){return (await httpsCallable(fn,'beginIdentityVerification')()).data},
 async flight(leg){const snap=await getDoc(doc(db,'flights',flightId(leg)));const f=snap.data();return isVerifiedOffer(f)?f:null},
 async reserve(input){const r=await httpsCallable(fn,'reserveJourney')({...input,requestId:input.requestId||crypto.randomUUID()});return r.data},
 async registerInterest(input){const r=await httpsCallable(fn,'registerInterest')({...input,requestId:input.requestId||crypto.randomUUID()});return r.data},
 async registerAircraft(input){return (await httpsCallable(fn,'registerAircraftInterest')(input)).data},
 async aircraftInterests(){const ss=await getDocs(query(collection(db,'aircraftInterests'),where('uid','==',auth.currentUser.uid)));return ss.docs.map(d=>({...d.data(),id:d.id}))},
 async withdrawInterest(id){await httpsCallable(fn,'withdrawInterest')({id})},
 async withdrawAircraft(id){await httpsCallable(fn,'withdrawAircraftInterest')({id})},
 async ownerMatches(){return (await httpsCallable(fn,'ownerMatches')()).data},
 async demandDashboard(){return (await httpsCallable(fn,'demandDashboard')()).data},
 async interests(){const ss=await getDocs(query(collection(db,'interests'),where('uid','==',auth.currentUser.uid)));return ss.docs.map(d=>({...d.data(),id:d.id}))},
 async bookings(){const ss=await getDocs(query(collection(db,'bookings'),where('uid','==',auth.currentUser.uid)));return Promise.all(ss.docs.map(async d=>{const b=d.data(),flights=await Promise.all(b.flightIds.map(async id=>(await getDoc(doc(db,'flights',id))).data()));return {...b,id:d.id,flights,status:bookingStatus(flights,b.paymentStatus)}}))},
 async approve(id){await httpsCallable(fn,'approveFullFlight')({flightId:id})}};
}
