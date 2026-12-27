// Trusted local administration only. Never import this module in the browser.
import {readFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {airstripDetails,airstripDetailsMetadata} from '../../web/src/airstrip-details-data.mjs';
import {airstripOperatorDetails} from '../../web/src/airstrip-operator-details.mjs';

const PROJECT='flypool-5e52f', COLLECTION='airstrips';
const SOURCE='https://davidmegginson.github.io/ourairports-data/airports.csv';
const regions=new Set(['GB-ENG','GB-SCT','GB-WLS','GB-NIR']);
const allowed=['id','sourceId','sourceIdent','name','catalogueName','town','city','region','lat','lon','icao','referenceIcao','elevationFt','size','sourceType','accessStatus','access','website','source','category','scheduled','directoryOnly','operationallyVerified','commercialApproved'];
function requireCondition(value,message){if(!value)throw new Error(message);}
export function validateImport(records,meta){
 requireCondition(Array.isArray(records),'Expected an array of airstrip records');
 requireCondition(meta?.source===SOURCE&&/^[a-f0-9]{64}$/.test(meta.source_sha256||''),'Unexpected source metadata');
 requireCondition(Number.isInteger(meta.coverage?.['GB source records'])&&meta.coverage['GB source records']>=300,'Incomplete GB source dataset; refusing to write');
 requireCondition(Number.isInteger(meta.documented)&&meta.documented>=11&&Number.isInteger(meta.unverified_candidates)&&meta.unverified_candidates>=100,'Incomplete or fixture-only dataset; refusing to write');
 requireCondition(records.length===meta.documented+meta.unverified_candidates,'Record count does not match import metadata');
 let confirmed=0,candidates=0;const ids=new Set();
 const list=records.map(record=>{
  const r=Object.fromEntries(allowed.filter(k=>Object.hasOwn(record,k)).map(k=>[k,record[k]]));
  requireCondition(typeof r.id==='string'&&/^(?:PRIVATE-[A-Z0-9-]+|OA-\d+)$/.test(r.id)&&!ids.has(r.id),'Invalid or duplicate document ID');
  ids.add(r.id);
  requireCondition(typeof r.name==='string'&&r.name.trim()&&r.name.length<=300,'Invalid airstrip name');
  requireCondition(regions.has(r.region)&&Number.isFinite(r.lat)&&Number.isFinite(r.lon)&&r.lat>=49&&r.lat<=61&&r.lon>=-9&&r.lon<=3,'Invalid region or location');
  requireCondition(r.directoryOnly===true&&r.operationallyVerified===false&&r.commercialApproved===false,'Only informational, unapproved locations may be imported');
  requireCondition(typeof r.source==='string'&&r.source.startsWith('https://'),'Missing HTTPS source');
  requireCondition(r.accessStatus==='documented'&&r.size==='private_airstrip'&&r.id.startsWith('PRIVATE-')||r.accessStatus==='unverified'&&r.size==='airstrip_candidate'&&r.id.startsWith('OA-'),'Unexpected status or category');
  if(r.accessStatus==='documented')confirmed++;else candidates++;
  return r;
 });
 requireCondition(confirmed===meta.documented&&candidates===meta.unverified_candidates,'Status counts do not match metadata');
 return list;
}
export async function main(){
 const args=process.argv.slice(2), flags=new Set(args);
 requireCondition(args.every(v=>v==='--apply'||v==='--dry-run'),'Usage: node functions/scripts/upload-airstrips.mjs [--dry-run|--apply]');
 requireCondition(!(flags.has('--apply')&&flags.has('--dry-run')),'Choose one mode');
 const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
 const config=JSON.parse(await readFile(resolve(root,'.firebaserc'),'utf8'));
 requireCondition(config.projects?.production===PROJECT,'Unexpected Firebase production alias');
 let records,meta;
 try{
  records=JSON.parse(await readFile(resolve(root,'data/uk-airstrips.json'),'utf8'));
  meta=JSON.parse(await readFile(resolve(root,'data/uk-airstrips-import.json'),'utf8'));
 }catch(e){if(e.code==='ENOENT')throw new Error('Full dataset missing. Run python3 scripts/import-uk-airstrips.py from the project root first.');throw e;}
 const valid=validateImport(records,meta);
 requireCondition(airstripDetailsMetadata.directorySourceSha256===meta.source_sha256&&airstripDetailsMetadata.recordCount===valid.length&&Object.keys(airstripDetails).length===valid.length&&valid.every(r=>Object.hasOwn(airstripDetails,r.id)),'Reference details missing or stale. Rerun scripts/enrich-uk-airstrips.py after refreshing the base directory.');
 const ids=new Set(valid.map(r=>r.id));
 const researchEntries=Object.entries(airstripOperatorDetails);
 requireCondition(researchEntries.every(([id,r])=>ids.has(id)&&['operator','based-organisation','historical-reference'].includes(r.sourceType)&&typeof r.description==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(r.checkedDate)&&[r.operatorWebsite,r.referenceWebsite].some(url=>typeof url==='string'&&url.startsWith('https://'))),'Research records must reference known IDs and published sources.');
 const researchCoverage=Object.fromEntries(['operator','based-organisation','historical-reference'].map(type=>[type,researchEntries.filter(([,r])=>r.sourceType===type).length]));
 const enriched=valid.map(r=>({...r,referenceDetails:airstripDetails[r.id],operatorDetails:airstripOperatorDetails[r.id]??null}));
 const hash=createHash('sha256').update(JSON.stringify(enriched)).digest('hex');
 console.log(JSON.stringify({mode:flags.has('--apply')?'APPLY':'DRY RUN',project:PROJECT,collection:COLLECTION,documents:valid.length,documented:meta.documented,unverified:meta.unverified_candidates,byRegion:meta.by_region,referenceCoverage:airstripDetailsMetadata,researchCoverage,digest:hash},null,2));
 if(!flags.has('--apply')){console.log('No database changes made. Rerun with --apply to upload.');return;}
 requireCondition(!process.env.FIRESTORE_EMULATOR_HOST,'FIRESTORE_EMULATOR_HOST is set; unset it before running the production import.');
 const {initializeApp,applicationDefault,deleteApp}=await import('firebase-admin/app');
 const {getFirestore,FieldValue}=await import('firebase-admin/firestore');
 const app=initializeApp({projectId:PROJECT,credential:applicationDefault()});
 const db=getFirestore(app);
 try{
  const col=db.collection(COLLECTION);
  for(let i=0;i<valid.length;i+=300){
   const batch=db.batch();
   for(const r of enriched.slice(i,i+300)){
    // Only replace importer-owned fields. Keep any independent operator verification,
    // notes or admin fields intact. The imported data is never commercial approval.
    batch.set(col.doc(r.id),{directory:r,sourceDigest:hash,syncedAt:FieldValue.serverTimestamp()},{mergeFields:['directory','sourceDigest','syncedAt']});
   }
   await batch.commit();
   console.log('Committed '+Math.min(i+300,valid.length)+' of '+valid.length);
  }
  let count=0;
  for(let i=0;i<valid.length;i+=100){
   const docs=await db.getAll(...valid.slice(i,i+100).map(r=>col.doc(r.id)));
   for(const doc of docs)if(doc.exists&&doc.get('sourceDigest')===hash)count++;
  }
  requireCondition(count===valid.length,'Read-back count mismatch; rerun the same import to repair');
  await db.collection('airstripImports').doc(hash).set({source:meta.source,sourceSha256:meta.source_sha256,documentCount:count,documented:meta.documented,unverified:meta.unverified_candidates,byRegion:meta.by_region,referenceCoverage:airstripDetailsMetadata,researchCoverage,completedAt:FieldValue.serverTimestamp()},{merge:true});
  console.log('Verified '+count+' Firestore documents in '+PROJECT+'/'+COLLECTION+'.');
 }finally{await deleteApp(app);}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 main().catch(e=>{console.error('Import failed: '+e.message);console.error('Re-running the same import is safe; completed batches use stable document IDs.');process.exitCode=1;});
}
