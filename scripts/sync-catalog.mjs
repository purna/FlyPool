import fs from 'node:fs';
import {airports,slots} from '../functions/catalog.mjs';
for(const f of ['catalog.mjs','core.mjs','demand.mjs'])fs.copyFileSync(new URL('../functions/'+f,import.meta.url),new URL('../web/src/'+f,import.meta.url));
fs.writeFileSync(new URL('../flutter/assets/catalog.json',import.meta.url),JSON.stringify({airports,slots},null,2)+'\n');
