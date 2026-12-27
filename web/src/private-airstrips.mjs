import {airstripCandidates} from './private-airstrip-candidates.mjs';
// Publicly documented private, unlicensed and permission-controlled aerodromes.
// Display-only references, reviewed 26 December 2026. Coordinates are approximate
// map points, not navigation data. Inclusion is not proof of commercial suitability.
const entries = [
 ['EGKL','Deanland Airfield','Ripe, East Sussex','GB-ENG',50.8789,0.1564,'Private, unlicensed; contact operator before visiting','https://www.deanland-airfield.co.uk/','https://www.smartppr.co.uk/airfields/deanland-lewes-airfield/'],
 ['EGMJ','Little Gransden Airfield','Little Gransden, Cambridgeshire','GB-ENG',52.1667,-0.1539,'Strict prior permission required (PPR)','https://littlegransdenflyingclub.co.uk/','https://www.smartppr.co.uk/airfields/little-gransden-airfield/'],
 ['EGTD','Dunsfold Aerodrome','Dunsfold, Surrey','GB-ENG',51.1167,-0.5338,'Private, unlicensed; strict PPR','https://www.dunsfoldpark.com/?catid=0&id=10','https://www.dunsfoldpark.com/?catid=0&id=10'],
 ['EGDD','Bicester Aerodrome','Bicester, Oxfordshire','GB-ENG',51.9167,-1.1319,'Private, unlicensed; permission on request','https://bicestermotion.com/fly','https://www.smartppr.co.uk/airfields/bicester-airfield/'],
 ['CHILBOLTON','Chilbolton Airfield','Chilbolton, Hampshire','GB-ENG',51.1391,-1.4189,'Private aviation club; enquire about access',null,'https://www.smartppr.co.uk/airfields/chilbolton-airfield/'],
 ['EGBR','Breighton Aerodrome','Breighton, East Riding of Yorkshire','GB-ENG',53.8024,-0.9160,'Private general aviation airfield; contact operator',null,'https://www.smartppr.co.uk/airfields/breighton-airfield/'],
 ['EGSA','Shipdham Aerodrome','Shipdham, Norfolk','GB-ENG',52.6294,0.9281,'Unlicensed; contact aerodrome before visiting',null,'https://www.smartppr.co.uk/airfields/shipdham-aerodrome/'],
 ['EGTW','Oaksey Park Airfield','Oaksey, Wiltshire','GB-ENG',51.6322,-2.0147,'Operator recommends PPR','https://www.oakseyparkairfield.co.uk/pilot-information','https://www.smartppr.co.uk/airfields/oaksey-park-airport/'],
 ['EGPJ','Fife Airport','Glenrothes, Fife','GB-SCT',56.1833,-3.2203,'Unlicensed; commercial operations need separate operator approval','https://www.fifeairport.com/airfieldinfo-copy','https://www.smartppr.co.uk/airfields/fife-airport/'],
 ['EGFD','Llanbedr Airfield','Llanbedr, Gwynedd','GB-WLS',52.8117,-4.1236,'Contact operator for access and operational status',null,'https://www.smartppr.co.uk/airfields/llanbedr-airport/'],
 ['KERNAN','Kernan Airfield','Tandragee, County Armagh','GB-NIR',54.3872,-6.4005,'Flying club; visiting pilots must request PPR','https://www.kernanvalleyflyingclub.org/for-pilots/airfield-information','https://afors.uk/airfields/kernan']
];
const documentedAirstrips = entries.map(([key,name,town,region,lat,lon,access,website,source]) => {
 const icao=/^EG[A-Z]{2}$/.test(key)?key:null;
 return {id:'PRIVATE-'+key,icao:icao||'Not listed',referenceIcao:icao||'Not listed',name,catalogueName:name,city:town,town,region,lat,lon,access,website,source,size:'private_airstrip',category:'directory_only',directoryOnly:true,scheduled:false,operationallyVerified:false};
});

export const privateAirstrips = [...documentedAirstrips, ...airstripCandidates];
