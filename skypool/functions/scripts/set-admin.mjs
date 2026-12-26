// Run explicitly by the Firebase project owner with Admin SDK credentials.
// No role changes are ever performed by app clients.
import {initializeApp, applicationDefault} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
const [projectId,email]=process.argv.slice(2);
if(!projectId||!email){console.error('Usage: node scripts/set-admin.mjs PROJECT_ID ADMIN_EMAIL');process.exit(1)}
initializeApp({credential:applicationDefault(),projectId});
const auth=getAuth(),user=await auth.getUserByEmail(email);
if(!user.emailVerified)throw Error('Administrator email must already be verified.');
await auth.setCustomUserClaims(user.uid,{...user.customClaims,admin:true});
console.log('Administrator claim granted for verified account. Sign out and back in.');
