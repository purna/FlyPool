// Generate the Flutter assets from the same source as the web app.
// Directory-only records remain separate from the backend travel catalogue.
import fs from 'node:fs';
import {airports,slots} from '../functions/catalog.mjs';
import {airportDirectoryData,hasAirportDirections,airportDirections} from '../web/src/airport-directory.mjs';
import {coastlines} from '../web/src/uk-coastline.mjs';
const directory=airportDirectoryData(airports).map(a=>({
 ...a,directions:hasAirportDirections(a)?airportDirections(a):null
}));
if (new Set(directory.map(a=>a.id)).size!==directory.length)throw Error('Duplicate directory IDs');
const ids=new Set(airports.map(a=>a.id));
if(directory.some(a=>a.directoryOnly&&ids.has(a.id)))throw Error('Directory-only site in route catalogue');
if(airports.some(a=>!directory.some(d=>d.id===a.id)))throw Error('Route catalogue not represented in directory');
fs.writeFileSync(new URL('../flutter/assets/catalog.json',import.meta.url),JSON.stringify({airports,slots},null,2)+'\n');
fs.writeFileSync(new URL('../flutter/assets/airport-directory.json',import.meta.url),JSON.stringify({airports:directory,coastlines},null,0)+'\n');
console.log(`Flutter catalogue: ${airports.length} route locations; ${directory.length} directory locations.`);
