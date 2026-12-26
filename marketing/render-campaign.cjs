const fs=require('node:fs'),path=require('node:path');
const sharp=require('sharp');
const root=__dirname,brand=path.join(root,'../web/public/brand');
const mark=fs.readFileSync(path.join(brand,'logo-mark.svg'),'utf8');
const ads=[
 {id:'passenger-routes',tag:'FOR TRAVELLERS',title:'Where would<br>you <em>fly?</em>',sub:'Tell us which UK regional airports you want to connect.',cta:'Register travel interest',type:'route',theme:'dark'},
 {id:'passenger-time',tag:'YOUR TRAVEL, YOUR WAY',title:'Closer to<br><em>what matters.</em>',sub:'Choose your preferred airports, dates and time windows.',cta:'Register travel interest',type:'time',theme:'light'},
 {id:'aircraft-owners',tag:'FOR AIRCRAFT OWNERS & OPERATORS',title:'Your aircraft.<br><em>New possibilities.</em>',sub:'Register your aircraft, home airport and flying availability.',cta:'Register aircraft interest',type:'owner',theme:'dark'},
 {id:'flypool-launch',tag:'HELP SHAPE REGIONAL TRAVEL',title:'Fly local.<br>Fly direct.<br><em>Fly together.</em>',sub:'Connecting people and aircraft through shared route interest.',cta:'Register interest',type:'pool',theme:'light'}
];
const sizes=[['square',1080,1080],['story',1080,1920],['landscape',1200,630]];
const motif={
 route:'<path d="M35 320 C100 80 295 400 555 65" class="route"/><circle cx="35" cy="320" r="18"/><circle cx="555" cy="65" r="18"/><circle cx="252" cy="229" r="10"/><path d="M462 106l98-42-41 96-16-36z" class="plane"/>',
 time:'<rect x="65" y="45" width="440" height="350" rx="38" class="panel"/><path d="M65 120h440M158 20v55M410 20v55" class="route"/><rect x="115" y="175" width="155" height="64" rx="16" class="plane"/><rect x="295" y="175" width="155" height="64" rx="16" class="panel"/><rect x="115" y="258" width="155" height="64" rx="16" class="panel"/><rect x="295" y="258" width="155" height="64" rx="16" class="plane"/><circle cx="450" cy="369" r="58" class="plane"/><path d="M450 334v36l26 15" class="clock"/>',
 owner:'<path d="M32 345 C114 348 171 237 247 205 S420 129 550 70" class="route"/><circle cx="32" cy="345" r="17"/><g transform="translate(326 195) rotate(-35)"><path d="M0-165 C25-160 28-132 28-95L29-26 156 44 156 69 28 40 23 123 65 152 65 168 0 155 -65 168 -65 152 -23 123 -28 40 -156 69 -156 44 -29-26 -28-95 C-28-132 -25-160 0-165Z" class="plane"/></g><circle cx="550" cy="70" r="17"/>',
 pool:'<path d="M50 72 C180 72 150 213 285 213S415 72 550 72M50 350 C180 350 150 213 285 213S415 350 550 350M285 213V400" class="route"/><circle cx="50" cy="72" r="16"/><circle cx="50" cy="350" r="16"/><circle cx="550" cy="72" r="16"/><circle cx="550" cy="350" r="16"/><circle cx="285" cy="400" r="16"/><circle cx="285" cy="213" r="48" class="plane"/><path d="M263 213l16 16 31-35" class="clock"/>'
};
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const logoInner=mark.replace(/^.*?<svg[^>]*>/s,'').replace(/<\/svg>\s*$/,'');
function svg(a,w,h,f){
 const light=a.theme==='light', bg=light?'#eaf3e7':'#10353c',ink=light?'#10353c':'#f9f8ed',accent=light?'#167557':'#bdf5c8',muted=light?'#38665f':'#aac6bf';
 const story=f==='story',land=f==='landscape',x=land?58:80,logoY=land?35:story?220: sixty(),logoSize=land?55:76;
 function sixty(){return 60}
 const titleY=land?242:story?535:325, lineSize=land?(a.type==='pool'?65: a.type==='owner'?71:80):story?(a.type==='owner'?96:108):(a.type==='pool'?92:a.type==='owner'?89:100);
 const lineGap=lineSize*1.06,lines=a.title.split('<br>'),subY=titleY+(lines.length-1)*lineGap+(land?64:story?100:80);
 const subLines=a.type==='route'?['Tell us which UK regional airports','you want to connect.']:a.type==='time'?['Choose your preferred airports, dates','and time windows.']:a.type==='owner'?['Register your aircraft, home airport','and flying availability.']:['Connecting people and aircraft','through shared route interest.'];
 const subSize=land?27:story?40:34,tagSize=land?16:story?25:22,tagY=land?145:story?375:201;
 const ctaY=land?497:story?1505:850,ctaSize=land?25:story?36:32,ctaH=land?57:story?88:74,ctaW=land?(a.type==='owner'?365:335):story?(a.type==='owner'?535:480):(a.type==='owner'?490:435);
 const motifPos=land?[805,170,350]:story?[190,a.type==='pool'?1070:1010,a.type==='route'?700:650]:[665,595,400];
 const motifOpacity=land?.76:story?.75:.48;
 const text=(s,x,y,size,fill,weight=500,extra='')=>`<text x="${x}" y="${y}" font-family="Inter, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}" ${extra}>${s}</text>`;
 const title=lines.map((s,i)=>text(esc(s.replace(/<\/?em>/g,'')),x,titleY+i*lineGap,lineSize,s.includes('<em>')?accent:ink,800,'letter-spacing="-4"')).join('');
 const word=land?34:45;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><style>.route{stroke:${accent};stroke-width:6;stroke-linecap:round;stroke-dasharray:13 17;fill:none}.motif circle{fill:${bg};stroke:${accent};stroke-width:6}.motif .plane{fill:${accent};stroke:none}.panel{fill:none;stroke:${accent};stroke-width:6;opacity:.65}.clock{stroke:${bg};stroke-width:8;stroke-linecap:round;stroke-linejoin:round;fill:none}</style><rect width="100%" height="100%" fill="${bg}"/><g opacity=".13" fill="none" stroke="${muted}"><circle cx="${w+20}" cy="-40" r="320"/><circle cx="${w+20}" cy="-40" r="400"/><circle cx="${w+20}" cy="-40" r="480"/></g><g transform="translate(${x} ${logoY}) scale(${logoSize/100})">${logoInner}</g>${text('Fly<tspan fill="'+accent+'">Pool</tspan>',x+logoSize+13,logoY+logoSize*.72,word,ink,800,'letter-spacing="-2"')}<g class="motif" opacity="${motifOpacity}" transform="translate(${motifPos[0]} ${motifPos[1]}) scale(${motifPos[2]/600})">${motif[a.type]}</g>${text(esc(a.tag),x,tagY,tagSize,accent,700,'letter-spacing="2"')}${title}${subLines.map((s,i)=>text(esc(s),x,subY+i*subSize*1.3,subSize,ink,500,'letter-spacing="-.8"')).join('')}<rect x="${x}" y="${ctaY}" width="${ctaW}" height="${ctaH}" rx="${ctaH/2}" fill="${accent}"/>${text(esc(a.cta),x+25,ctaY+ctaH*.65,ctaSize,bg,750,'letter-spacing="-1"')}${text('↗',x+ctaW-52,ctaY+ctaH*.66,ctaSize+3,bg,700)}${text('Expressions of interest only · No bookings',x,ctaY+ctaH+(land?30:story?54:43),land?17:story?26:20,muted,600)}</svg>`;
}
(async()=>{fs.mkdirSync(path.join(root,'ads'),{recursive:true});for(const a of ads)for(const [f,w,h] of sizes){const art=svg(a,w,h,f);const base=path.join(root,'ads',a.id+'-'+f);fs.writeFileSync(base+'.svg',art);await sharp(Buffer.from(art)).jpeg({quality:95,chromaSubsampling:'4:4:4'}).toFile(base+'.jpg');console.log(a.id,f);} })().catch(e=>{console.error(e);process.exit(1)});
