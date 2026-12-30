import {airports,slots} from './catalog.mjs';
import {validateRequest,validateInterest,validateAircraftInterest} from './core.mjs';
import {validatePassengerInterest} from './demand.mjs';
import {makeStore} from './store.mjs';
import {renderAirportMap,createPickerMap,renderRangeMap,haversineKm} from './airport-map.mjs';
import {airportDirectoryMarkup,initAirportDirectory} from './airport-directory.mjs';
import {loadSettings,saveSettings,applySettings,watchSystemTheme} from './settings.mjs';
const $=s=>document.querySelector(s), money=p=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(p/100), airport=id=>airports.find(a=>a.id===id), label=id=>airport(id)?.city||id;
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const dateOffset=n=>{let d=new Date(today()+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names={filling:'Filling seats',awaiting_operator:'Awaiting operator',confirmed:'Operator approved',payment_due:'Payment due',sandbox_paid:'Sandbox paid',provisional:'Provisional',cancelled:'Cancelled'};
let pendingInterest=null;let store, trip='return', matches=null, tab='search', requestId=null, busy=false, searchGeneration=0;
export const getSelection=()=>selection;
export const uiSync=()=>syncPickersRef?.();
let syncPickersRef=null;
const optionAirports=airports.map(a=>`<option value="${a.id}">${a.city} · ${a.icao}</option>`).join('');
const optionSlots=slots.map((s,i)=>`<option value="${i}">${s}</option>`).join('')+'<option value="flex">Any window</option>';
$('#app').innerHTML=`<header class="top"><a class="brand" href="#search" aria-label="FlyPool home"><img class="brandmark" src="./brand/logo-animated.svg" width="44" height="44" alt=""><span>Fly<span>Pool</span><small>FLY LOCAL. FLY DIRECT.</small></span></a><nav id="mainNav"><button class="nav active" data-tab="search">Register travel interest</button><button class="nav" data-tab="airports">Airports</button><button class="nav" data-tab="bookings">My interests</button><button class="nav" data-tab="owner">Aircraft owners</button><button class="nav" data-tab="airstrip">Airstrip owners</button><button class="nav" data-tab="operator" id="adminNav" hidden>Demand dashboard</button><button class="nav" data-tab="account">Account</button></nav><div class="top-actions"><div class="mode" id="mode">Connecting…</div><button id="menuToggle" class="menu-toggle" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="mainNav"><span class="menu-icon" aria-hidden="true"></span></button></div></header>
<main><section id="search"><div class="hero"><div><div class="eyebrow">REGISTER YOUR INTEREST · UK REGIONAL AIR TRAVEL</div><h1>Fly local. Fly direct.<br><em>Fly together.</em></h1><p>Tell us where you want to fly. We’ll explore matching journeys with aircraft-owner interest and licensed operators.</p><div class="hero-note"><span>✦</span> Up to 12 passengers <span>·</span> Flexible departure windows</div></div><div class="map" id="map"></div></div>
<section class="panel flypool-intro" aria-labelledby="flypoolIntroHeading">
  <div class="flypool-intro-copy">
    <h2 id="flypoolIntroHeading">Discover FlyPool</h2>
    <p>In 42 seconds, discover how shared regional travel could work and how you can help shape it.</p>
    <div class="flypool-intro-actions">
      <button type="button" class="primary" id="introPassenger">Register travel interest <span aria-hidden="true">→</span></button>
      <button type="button" class="airport-secondary" id="introAircraft">Register aircraft interest <span aria-hidden="true">→</span></button>
    </div>
    <p class="info">Expressions of interest only. There are no bookings or payments yet.</p>
  </div>
  <div class="flypool-intro-media">
    <video id="flypoolIntroVideo" controls playsinline preload="none" poster="./media/flypool-intro-poster.jpg" aria-label="FlyPool introduction video, 42 seconds">
      <source src="./media/flypool-intro.mp4" type="video/mp4">
      <track kind="captions" src="./media/flypool-intro.en.vtt" srclang="en-GB" label="English (UK)" default>
      Your browser does not support video playback. <a href="./media/flypool-intro.mp4">Download the introduction video.</a>
    </video>
    <details class="flypool-intro-transcript">
      <summary>Read the video transcript</summary>
      <p>Imagine a new way to travel across the UK. FlyPool is exploring the potential for shared journeys between regional airports, using smaller aircraft.</p>
      <p>The idea is simple. People interested in similar routes could share the available seats, bringing together enough demand for a flight.</p>
      <p>If you're a passenger, choose where you'd like to fly and when, then register your interest. Aircraft owners and licensed operators can tell us where they're based and when they might be available.</p>
      <p>We're building the community first. There are no bookings or payments yet, and any future flights would need an approved operator. Visit FlyPool, register your interest, and help shape the next chapter of regional travel.</p>
    </details>
  </div>
</section>
<div class="search-grid"><section class="panel form-panel"><div class="section-heading"><div><h2>Register travel interest</h2><p>Tell us where and when you would travel.</p></div><span class="small-icon">↗</span></div>
<form id="bookingForm"><div class="segments"><button type="button" class="selected" data-trip="return">Return</button><button type="button" data-trip="one">One way</button></div>
<div class="route-fields">
<div class="route-field"><label class="route-label" id="fromLabel">Flying from <span class="route-count" id="fromCount">1 selected</span></label><div id="fromPicker"></div><div class="chip-list" id="fromChips" aria-label="Selected origin airports"></div></div>
<button class="swap" type="button" id="swap" aria-label="Swap airports">⇄</button>
<div class="route-field"><label class="route-label" id="toLabel">Flying to <span class="route-count" id="toCount">1 selected</span></label><div id="toPicker"></div><div class="chip-list" id="toChips" aria-label="Selected destination airports"></div></div>
</div>
<div class="journey-block"><h3 class="journey-heading">Outbound</h3><div class="field-row"><label>Depart between<input type="date" id="outDateFrom" required min="${today()}" value="${dateOffset(1)}" aria-label="Earliest departure date"></label><label>and (optional)<input type="date" id="outDateTo" min="${today()}" value="${dateOffset(3)}" aria-label="Latest departure date"></label><label>Departure window<select id="outSlot">${optionSlots}</select></label></div></div>
<div class="journey-block" id="returnRow"><h3 class="journey-heading">Return</h3><div class="field-row"><label>Return between<input type="date" id="inDateFrom" required min="${dateOffset(1)}" value="${dateOffset(3)}" aria-label="Earliest return date"></label><label>and (optional)<input type="date" id="inDateTo" min="${dateOffset(1)}" value="${dateOffset(5)}" aria-label="Latest return date"></label><label>Return window<select id="inSlot">${optionSlots}</select></label></div></div>
<label>Passengers<select id="people">${[...Array(12)].map((_,i)=>i+1).map(n=>`<option value="${n}">${n} passenger${n>1?'s':''}</option>`).join('')}</select></label>
<label>Contact email<input id="contactEmail" type="email" required maxlength="160" autocomplete="email"></label><label class="check"><input id="contactConsent" type="checkbox" required> FlyPool may contact me about this requested journey.</label><button class="primary wide" id="find" type="submit">Register travel interest <span>→</span></button><p id="formError" role="alert" class="error"></p></form>
</section><section class="panel results-panel" aria-live="polite" id="results"><div class="section-heading"><div><h2>How it works</h2><p>Help shape future regional routes.</p></div></div><div class="empty"><div class="empty-icon">✈</div><h3>1. Tell us your route</h3><p>Choose a departure and return window.</p><h3>2. We group demand</h3><p>We compare genuine passenger interest with aircraft availability.</p><h3>3. We contact you</h3><p>If a commercially viable, verified route becomes available, we can invite you to book later.</p></div><div class="info"><strong>No booking or payment.</strong> This is a registration of interest, not a reservation. No aircraft is currently offered.</div></section></div>
</section>${airportDirectoryMarkup()}<section id="bookings" hidden><div class="page-heading"><h1>My travel interests</h1><p>Manage your requests and withdraw them at any time.</p></div><div id="bookingList" class="booking-list"></div></section>
<section id="owner" hidden><div class="page-heading"><h1>Register your aircraft</h1><p>Tell us where your aircraft is based, where it is now and when it is available. Registration is an expression of interest, not approval to carry paying passengers.</p></div>
<div class="panel info"><strong>Offering a landing site, not an aircraft?</strong> Airstrip and aerodrome owners register on the <a href="#airstrip" data-tab="airstrip">Airstrip owners</a> tab — it is a separate registration for private landing locations.</div>
<div class="search-grid"><section class="panel"><h2>Aircraft details</h2><form id="ownerForm" class="owner-form">
<div class="field-row"><label>Aircraft registration<input id="registration" required maxlength="20" placeholder="Registration mark"></label><label>Aircraft type<input id="aircraftType" required maxlength="80" placeholder="Aircraft make and model"></label></div>
<div class="field-row"><label>Passenger seats<input id="seats" type="number" min="1" max="12" required value="4"></label><label>Owner or representative<input id="ownerName" required maxlength="100" autocomplete="name"></label></div>
<label>Contact email<input id="email" type="email" required maxlength="160" autocomplete="email"></label>
<div class="field-row"><label>Licensed operator (if applicable)<input id="operatorName" maxlength="100"></label><label>AOC number (if applicable)<input id="aocNumber" maxlength="50"></label></div>
<h3>Aircraft location</h3><div class="field-row"><label>Home airport<select id="homeAirport">${optionAirports}</select></label><label>Current airport<select id="currentAirport">${optionAirports}</select></label></div>
<div class="operating-area"><p class="area-title">Where else can you operate from? <small>(optional)</small></p><div id="servicePicker"></div><div class="chip-list" id="serviceChips" aria-label="Additional operating airports"></div><label>Or anywhere within<select id="serviceDistance"><option value="">Listed airports only</option><option value="25">25 km of the current airport</option><option value="50">50 km of the current airport</option><option value="100">100 km of the current airport</option><option value="150">150 km of the current airport</option><option value="250">250 km of the current airport</option><option value="350">350 km of the current airport</option><option value="500">500 km of the current airport</option></select></label><p class="field-note">Use ◎ Near me on the map to highlight airports close to your location, tap dots to add them, or set a distance radius instead. Applies to the departure airport of matched routes.</p></div>
<div class="range-preview" id="rangePreview" aria-label="Aircraft location and range preview"></div>
<label class="check"><input type="checkbox" id="locationConfirmed" required> I confirm this is the aircraft's current airport.</label>
<p class="info">Location is self-reported at submission time. This is not aircraft tracking. Resubmit your registration to update location and availability.</p>
<h3>Availability</h3><div class="multiselect" id="prefDestBox"><label id="prefDestLabel" for="prefDestToggle">Preferred destinations (optional)</label><button type="button" id="prefDestToggle" class="multiselect-toggle" aria-haspopup="listbox" aria-expanded="false"><span id="prefDestValue">Any destination</span><span class="ms-caret" aria-hidden="true">▾</span></button><div class="multiselect-panel" id="prefDestPanel" hidden><input type="search" id="prefDestSearch" placeholder="Search airports" aria-label="Search airports"><div class="multiselect-list" id="prefDestList" role="listbox" aria-multiselectable="true">${airports.map(a=>`<label class="ms-option"><input type="checkbox" value="${safe(a.id)}"> ${safe(a.name)} · ${safe(a.icao)}${a.city&&a.city!==a.name?` <small>${safe(a.city)}</small>`:''}</label>`).join('')}</div></div></div><div class="chip-list" id="prefDestChips" aria-label="Preferred destinations"></div><div class="field-row"><label>Maximum range (km, optional)<input id="maxRangeKm" type="number" inputmode="numeric" min="50" max="2000" step="10" placeholder="Any distance"><small class="field-note">How far this aircraft can comfortably fly on one leg. Roughly: small piston 300, twin/turboprop 700, light jet 1200.</small></label><div></div></div><div class="field-row"><label>From date<input id="startDate" type="date" min="${today()}" value="${dateOffset(1)}" required></label><label>Until date<input id="endDate" type="date" min="${today()}" value="${dateOffset(31)}" required></label></div>
<label>Days available</label><div class="check-grid">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d,i)=>`<label class="check"><input name="weekday" type="checkbox" value="${i}" checked>${d}</label>`).join('')}</div>
<label>Time windows</label><div class="check-grid">${slots.map((s,i)=>`<label class="check"><input name="window" type="checkbox" value="${i}" checked>${s}</label>`).join('')}</div>
<label class="check"><input id="ownerContactConsent" type="checkbox" required> FlyPool may contact me about potential routes and aircraft verification.</label><button class="primary wide" id="submitAircraft">Register aircraft interest →</button><p id="ownerError" role="alert" class="error"></p><p id="ownerSuccess" role="status" class="info" hidden></p>
</form></section><section class="panel"><h2>Your aircraft registrations</h2><div id="ownerList" class="owner-list"></div><div class="info"><strong>Private and pending verification.</strong> Registration never creates a public flight or confirms a price. A licensed operator must be verified before any commercial passenger service is arranged.</div><h2 class="owner-match-heading">Potential route matches</h2><p>Based on your self-reported location and availability. Demand is anonymised and shown only when at least three distinct contacts overlap in a window.</p><div id="ownerMatches"></div></section></div></section>
<section id="airstrip" hidden><div class="page-heading"><h1>Register your airstrip</h1><p>Own or operate a private airstrip, farm strip or aerodrome? List the landing site and what it offers visiting pilots. This is a separate registration from aircraft ownership — no aircraft details are needed.</p></div>
<div class="panel airstrip-deal"><h2>The deal during this research phase</h2><ul><li><strong>Demand, not bookings.</strong> We collect real travel interest aimed at your area and share anonymised demand with you — no allocation, no commission, no fees.</li><li><strong>You stay in control.</strong> Your access rules (PPR, soft field, no night operations) travel with the listing. FlyPool never grants or confirms access — pilots contact you.</li><li><strong>Ground services reach pilots.</strong> Tell visitors about overnight parking, hangarage, toilets and refuelling, and it shows with your entry.</li><li><strong>Revenue stays yours.</strong> Any landing, parking or hangar fee is agreed between you and the visiting pilot directly.</li></ul><p class="field-note">Nothing is published until we verify the details with you. Unverified airstrip candidates are shown on the Airports map for reference only — inclusion is not proof of suitability or permission.</p></div>
<div class="search-grid"><section class="panel"><h2>Airstrip details</h2><form id="stripForm" class="owner-form">
<div class="field-row"><label>Listed in the FlyPool directory?<select id="stripSelect"><option value="">Not listed — type the name below</option>${airports.map(a=>`<option value="${safe(a.id)}">${safe(a.name)}${a.icao&&a.icao!==a.id?` · ${safe(a.icao)}`:''}</option>`).join('')}</select></label><label>Name as it should appear<input id="airstripName" required maxlength="120" placeholder="e.g. Swanborough Farm"></label></div>
<div class="field-row"><label>Operator or owner<input id="stripOperator" required maxlength="100" autocomplete="name"></label><label>Contact email<input id="stripEmail" type="email" required maxlength="160" autocomplete="email"></label></div>
<div class="field-row"><label>Phone (optional)<input id="stripPhone" type="tel" maxlength="40"></label><label>Website (optional)<input id="stripWebsite" maxlength="200" placeholder="https://"></label></div>
<label>Location / nearest town<input id="stripLocation" maxlength="160" placeholder="Village, county or postcode"></label>
<h3>Access rules</h3><div class="check-grid"><label class="check"><input type="checkbox" id="stripPPR"> Prior permission required (PPR) to land</label></div><label>Notes for visiting pilots<input id="stripNotes" maxlength="200" placeholder="e.g. soft field, dogs on lead, no night ops, gliding in use"></label>
<h3>Ground facilities</h3><div class="check-grid"><label class="check"><input type="checkbox" id="stripOvernight"> Overnight stay for visiting aircraft</label><label class="check"><input type="checkbox" id="stripHangarage"> Hangar or covered parking</label><label class="check"><input type="checkbox" id="stripToilets"> Toilets accessible to visiting pilots</label></div><div class="field-row"><label>Refuelling<select id="stripRefuelling"><option value="">Not offered</option><option>Avgas</option><option>Jet A-1</option><option>Avgas and Jet A-1</option><option>Mogas</option></select></label><label>Landing / parking fees (optional)<input id="stripFees" maxlength="120" placeholder="e.g. £10 landing, £8 overnight"></label></div>
<label class="check"><input id="stripConsent" type="checkbox" required> FlyPool may contact me about my airstrip listing and visiting pilot enquiries. I confirm I own or operate this site or am authorised by its owner.</label><button class="primary wide" id="submitAirstrip">Register airstrip →</button><p id="stripError" role="alert" class="error"></p><p id="stripSuccess" role="status" class="info" hidden></p>
</form></section><section class="panel"><h2>Your airstrip listings</h2><div id="stripList" class="owner-list"></div><div class="info"><strong>Private and pending verification.</strong> FlyPool never grants access to your site — pilots contact you directly, and nothing is published until we verify the details with you.</div></section></div></section>
<section id="privacy" hidden><div class="page-heading"><h1>Privacy policy</h1><p>Last updated 26 December 2026. Questions? Use the contact form and choose “Privacy &amp; my data”.</p></div><div class="panel legal">
<h2>Who we are</h2><p>FlyPool is a UK regional air-travel interest platform operated from England. During the current pre-launch phase the site collects expressions of interest only. For privacy matters use the contact form and choose “Privacy &amp; my data”.</p>
<h2>What we collect</h2><ul><li><strong>Travel interest:</strong> chosen origin and destination airports, travel dates, time windows, passenger count and a self-reported contact email.</li><li><strong>Aircraft registrations:</strong> registration mark, aircraft type, seat count, self-reported home and current airport, additional operating airports or radius, maximum range, availability, and a contact email.</li><li><strong>Contact messages:</strong> your name, email, subject and message.</li><li><strong>Account (optional):</strong> if you create an account, an email address and sign-in credentials managed by our authentication provider. No passport or driving-licence data is requested during this phase.</li></ul>
<h2>Why we collect it</h2><p>Only to evaluate demand for potential regional routes, match registered aircraft against anonymised demand, and reply to your messages. We never sell personal data and we never publish your email, name, aircraft location or contact details publicly. Matching results shown to aircraft owners aggregate at least three distinct contacts before anything is displayed.</p>
<h2>Lawful basis and consent</h2><p>We process this data with your consent, given when you submit a form or tick a consent box. You can withdraw an interest or registration at any time from the site; the stored record is then deleted.</p>
<h2>Where it is stored and for how long</h2><p>Data is stored on Google Firebase (Cloud Firestore), hosted in the UK/EU, and in your own browser during local preview. Interest and registration records are retained for up to 12 months from your last activity, then deleted. Contact messages are retained for up to 12 months after we respond. In local preview mode nothing leaves your device.</p>
<h2>Sharing</h2><p>We share data only with infrastructure providers needed to run the site (currently Google Firebase) and, in future phases, with licensed aircraft operators for verified bookings — and only with your explicit consent at that time. Aggregated, anonymised demand statistics (counts of interested passengers per route and window) may be published; these contain no names, emails or contact details.</p>
<h2>Your rights</h2><p>You may request access, correction, erasure or a copy of your data at any time. Withdraw interests from “My interests” and registrations from “Aircraft owners”, or use the contact form choosing “Privacy &amp; my data”. If you are unhappy with our response you can complain to the ICO (ico.org.uk).</p>
<h2>Cookies</h2><p>The site sets no tracking or advertising cookies. Local preview stores your own submissions in your browser’s localStorage; connected mode uses session cookies required for sign-in.</p>
</div></section>
<section id="terms" hidden><div class="page-heading"><h1>Terms &amp; conditions</h1><p>Last updated 26 December 2026.</p></div><div class="panel legal">
<h2>Expression of interest only</h2><p>FlyPool is a pre-launch research platform. Submitting a travel interest or registering an aircraft creates no contract, no booking, no seat, no charter agreement and no payment obligation, and does not approve any route, operator or aircraft. Nothing on this site is an offer to carry passengers.</p>
<h2>Accuracy of information</h2><p>Aircraft locations, capabilities and availability are self-reported and unverified. Demand statistics are anonymised aggregates. Maps and airport coordinates are illustrative approximations and must not be used for navigation or operational planning. Airport listings come from a CAA directory snapshot and are not route or aircraft approvals.</p>
<h2>Eligibility and acceptable use</h2><p>You must be 18 or older to submit forms. Do not submit false, misleading or third-party personal data without permission, and do not attempt to access others’ records or interfere with the service. We may remove submissions that breach these terms.</p>
<h2>Future phases</h2><p>Bookings, payments and passenger service will only ever be offered by licensed operators, under separate terms presented at that time, with government-ID verification where required. These terms govern the current interest phase only.</p>
<h2>Liability</h2><p>The site is provided “as is” without warranties. To the fullest extent permitted by law, FlyPool is not liable for losses arising from reliance on interest data, unverified aircraft reports or illustrative maps. Nothing limits liability for death or personal injury caused by negligence, or for fraud.</p>
<h2>Changes and governing law</h2><p>We may update these terms; the “last updated” date above changes when we do, and continued use means acceptance. These terms are governed by the laws of England and Wales; the courts of England and Wales have exclusive jurisdiction.</p>
<h2>Contact</h2><p>Questions about these terms: use the contact form and choose “General enquiry”.</p>
</div></section>
<section id="contact" hidden><div class="page-heading"><h1>Contact us</h1><p>Questions about FlyPool, your data, aircraft registration or operator participation — send us a message. No account needed.</p></div><div class="search-grid"><section class="panel form-panel"><div class="section-heading"><div><h2>Send a message</h2><p>We reply to the email you provide.</p></div><span class="small-icon">✉</span></div>
<form id="contactForm"><label>Your name<input id="contactName" type="text" maxlength="80" required placeholder="Full name"></label><label>Email<input id="cEmail" type="email" maxlength="160" required placeholder="you@example.com"></label><label>Subject<select id="contactSubject"><option value="general">General enquiry</option><option value="aircraft">Aircraft owners &amp; operators</option><option value="operator">Licensed operator participation</option><option value="privacy">Privacy &amp; my data</option></select></label><label>Message<textarea id="contactMessage" rows="6" maxlength="2000" required placeholder="How can we help? (10–2000 characters)"></textarea></label><label class="check"><input type="checkbox" id="cConsent" required> I consent to FlyPool storing this message and contacting me about it, as described in the privacy policy.</label><div class="form-actions"><button type="submit" id="cSubmit" class="primary">Send message</button></div><p class="error" id="cError" role="alert"></p><p class="success" id="cSuccess" hidden>Message received. We will reply to your email — no booking or payment has been taken.</p></form></section><section class="panel"><div class="section-heading"><div><h2>Before you write</h2><p>Quick answers to common questions.</p></div><span class="small-icon">↗</span></div><ul class="contact-faq"><li><strong>Can I book a flight?</strong> No — FlyPool is interest-only in this phase. No seats are held and no payment is taken.</li><li><strong>How do I remove my data?</strong> Withdraw interests and registrations from the site, or choose “Privacy &amp; my data” and we will erase them.</li><li><strong>Is my aircraft location public?</strong> Never. Aircraft details are private and only used for anonymised demand matching.</li><li><strong>Are the maps operational?</strong> No — all maps and coordinates are illustrative approximations, not for navigation.</li></ul></section></div></div></section>
<section id="account" hidden><div class="page-heading"><h1>Your account</h1><p>Optional account for accessing your interests across devices. No passport or driving licence is requested during this phase.</p></div><div class="account-grid"><div class="panel account-panel" id="accountPanel"></div><div class="panel account-panel settings-panel" id="settingsPanel"></div></div></section>
<section id="operator" hidden><div class="page-heading"><h1>Route demand dashboard</h1><p>Compare passenger requests against self-reported aircraft availability. Leads only, never bookings or confirmed fleet.</p></div><div id="operatorList" class="booking-list"></div><div class="panel"><div class="section-heading"><div><h2>Contact messages</h2><p>Enquiries sent through the Contact us form. Netlify also emails each new submission if you enable email notifications for the “contact” form.</p></div></div><div id="messagesList" class="owner-list"></div></div></section>
<footer><strong>FlyPool</strong><span>Expression of interest only · No bookings or payments · CAA directory snapshot: 25 Dec 2026.</span><nav class="footer-links" aria-label="Legal"><a class="footer-link" href="#privacy" data-tab="privacy">Privacy policy</a><a class="footer-link" href="#terms" data-tab="terms">Terms &amp; conditions</a><a class="footer-link" href="#contact" data-tab="contact">Contact us</a></nav><button id="reset" hidden>Clear local data</button></footer></main>`;
const defaultFrom=['ESH'],defaultTo=['NQY'];
let selection={from:[...defaultFrom],to:[...defaultTo]};$('#inSlot').value='1';
function map(){
 const a=airport(selection.from[0]),b=airport(selection.to[0]);
 $('#map').innerHTML=renderAirportMap(airports,a,b);
}
map();
let fromPicker=null,toPicker=null;
function chips(id,list){
 const el=$(id);
 el.innerHTML=list.map(a=>`<span class="chip"><span>${safe(a.city)} · ${safe(a.id)}</span><button type="button" class="chip-x" data-id="${safe(a.id)}" aria-label="Remove ${safe(a.city)}">×</button></span>`).join('')||'<span class="chip-empty">None selected</span>';
 el.querySelectorAll('.chip-x').forEach(b=>b.onclick=()=>{
  const key=id==='#fromChips'?'from':'to';
  if(selection[key].length<=1)return;
  selection[key]=selection[key].filter(x=>x!==b.dataset.id);invalidate();syncPickers();
 });
}
function syncPickers(){
 $('#fromCount').textContent=selection.from.length+' selected';
 $('#toCount').textContent=selection.to.length+' selected';
 chips('#fromChips',selection.from.map(airport));
 chips('#toChips',selection.to.map(airport));
 fromPicker?.refresh();toPicker?.refresh();
 map();
}
function mountPickers(){
 fromPicker=createPickerMap($('#fromPicker'),{airports,selected:()=>selection.from,maxSelect:6,onSelect:p=>{
  const list=selection.from;
  if(list.includes(p.id))selection.from=list.filter(x=>x!==p.id);
  else{if(list.length>=6)return;selection.from=[...list,p.id];}
  invalidate();syncPickers();
 }});
 toPicker=createPickerMap($('#toPicker'),{airports,selected:()=>selection.to,maxSelect:6,onSelect:p=>{
  const list=selection.to;
  if(list.includes(p.id))selection.to=list.filter(x=>x!==p.id);
  else{if(list.length>=6)return;selection.to=[...list,p.id];}
  invalidate();syncPickers();
 }});
}
mountPickers();syncPickersRef=syncPickers;syncPickers();
let servicePicker=null,serviceAirports=[];
function serviceChips(){
 const el=$('#serviceChips');
 el.innerHTML=serviceAirports.map(airport).map(a=>`<span class="chip"><span>${safe(a?.city||a?.id)} · ${safe(a?.id)}</span><button type="button" class="chip-x" data-id="${safe(a?.id)}" aria-label="Remove ${safe(a?.city||a?.id)}">×</button></span>`).join('')||'<span class="chip-empty">Current airport only</span>';
 el.querySelectorAll('.chip-x').forEach(b=>b.onclick=()=>{serviceAirports=serviceAirports.filter(x=>x!==b.dataset.id);serviceChips();servicePicker?.refresh();updateRangePreview();});
}
servicePicker=createPickerMap($('#servicePicker'),{airports,selected:()=>serviceAirports,maxSelect:12,onSelect:p=>{
 if(serviceAirports.includes(p.id))serviceAirports=serviceAirports.filter(x=>x!==p.id);
 else{if(serviceAirports.length>=12)return;serviceAirports=[...serviceAirports,p.id];}
 serviceChips();servicePicker.refresh();updateRangePreview();
}});
serviceChips();

// Preferred destinations: multi-select combobox with search + chips.
let preferredDest=[];
const prefBox=$('#prefDestBox'),prefToggle=$('#prefDestToggle'),prefPanel=$('#prefDestPanel'),prefList=$('#prefDestList'),prefSearch=$('#prefDestSearch'),prefChips=$('#prefDestChips'),prefValue=$('#prefDestValue');
const renderPref=()=>{
 prefValue.textContent=preferredDest.length?`${preferredDest.length} selected`:'Any destination';
 prefChips.innerHTML=preferredDest.map(id=>{const a=airports.find(x=>x.id===id);return `<span class="chip">${safe(a?a.name:id)} · ${safe(a?.icao||id)}<button type="button" class="chip-x" data-id="${safe(id)}" aria-label="Remove ${safe(a?a.name:id)}">×</button></span>`;}).join('')||'<span class="chip-empty">Any destination</span>';
 prefChips.querySelectorAll('.chip-x').forEach(b=>b.onclick=()=>{preferredDest=preferredDest.filter(x=>x!==b.dataset.id);renderPref();});
 syncPrefChecks();
};
const syncPrefChecks=()=>{prefList.querySelectorAll('input').forEach(c=>{c.checked=preferredDest.includes(c.value);});};
prefToggle.onclick=()=>{const open=prefPanel.hidden;prefPanel.hidden=!open;prefToggle.setAttribute('aria-expanded',String(open));if(open){prefSearch.value='';prefList.querySelectorAll('.ms-option').forEach(o=>o.style.display='');prefSearch.focus();}};
prefSearch.oninput=()=>{const q=prefSearch.value.trim().toLowerCase();prefList.querySelectorAll('.ms-option').forEach(o=>{o.style.display=o.textContent.toLowerCase().includes(q)?'':'none';});};
prefList.onchange=e=>{if(e.target.type!=='checkbox')return;const id=e.target.value;if(e.target.checked){if(preferredDest.length>=12){e.target.checked=false;return;}preferredDest.push(id);}else preferredDest=preferredDest.filter(x=>x!==id);renderPref();};
document.addEventListener('click',e=>{if(prefPanel.hidden)return;if(prefBox.contains(e.target))return;prefPanel.hidden=true;prefToggle.setAttribute('aria-expanded','false');});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!prefPanel.hidden){prefPanel.hidden=true;prefToggle.setAttribute('aria-expanded','false');}});
renderPref();
function updateRangePreview(){
 $('#rangePreview').innerHTML=renderRangeMap(airport($('#currentAirport').value),{rangeKm:$('#maxRangeKm').value.trim()===''?null:Number($('#maxRangeKm').value),radiusKm:$('#serviceDistance').value===''?null:Number($('#serviceDistance').value),serviceAirports:serviceAirports.map(airport)});
}
updateRangePreview();
$('#maxRangeKm').addEventListener('input',updateRangePreview);
$('#serviceDistance').addEventListener('change',updateRangePreview);
$('#currentAirport').addEventListener('change',updateRangePreview);
function invalidate(){requestId=null;$('#formError').textContent='';}
initAirportDirectory($('#airports'),airports,(direction,id)=>{
 const other=direction==='from'?'to':'from';
 if(selection[other].includes(id)){
  const remaining=selection[other].filter(value=>value!==id);
  const replacement=selection[direction].find(value=>value!==id);
  if(remaining.length||replacement)selection[other]=remaining.length?remaining:[replacement];
 }
 selection[direction]=[id];invalidate();syncPickers();switchTab('search');$('#'+direction+'Picker .picker-canvas').focus();
});
document.querySelectorAll('[data-trip]').forEach(b=>b.onclick=()=>{trip=b.dataset.trip;document.querySelectorAll('[data-trip]').forEach(x=>x.classList.toggle('selected',x===b));$('#returnRow').hidden=trip==='one';$('#inDateFrom').required=trip==='return';invalidate()});
$('#bookingForm').addEventListener('change',e=>{if(e.target?.id==='from'||e.target?.id==='to')return;$('#outDateTo').min=$('#outDateFrom').value;if($('#outDateTo').value<$('#outDateFrom').value)$('#outDateTo').value=$('#outDateFrom').value;$('#inDateFrom').min=$('#outDateFrom').value;if($('#inDateFrom').value<$('#outDateFrom').value)$('#inDateFrom').value=$('#outDateFrom').value;$('#inDateTo').min=$('#inDateFrom').value;if($('#inDateTo').value<$('#inDateFrom').value)$('#inDateTo').value=$('#inDateFrom').value;invalidate()});
$('#swap').onclick=()=>{const f=selection.from;selection.from=selection.to;selection.to=f;invalidate();syncPickers()};
$('#bookingForm').onsubmit=async e=>{
 e.preventDefault();if(!store||busy)return;busy=true;$('#formError').textContent='';$('#find').disabled=true;
 try{const fromIds=selection.from,toIds=selection.to,passengers=Number($('#people').value);
 const legs=(fromList,toId,dateFrom,dateTo,slot)=>fromList.map(f=>({from:f,to:toId,dateFrom,dateTo:dateTo||dateFrom,slot:slot==='flex'?null:Number(slot)}));
 const outbound=toIds.flatMap(to=>legs(fromIds,to,$('#outDateFrom').value,$('#outDateTo').value,$('#outSlot').value));
 // Each return leg must mirror its outbound pair exactly.
 const inbound=trip==='return'?outbound.map(o=>({from:o.to,to:o.from,dateFrom:$('#inDateFrom').value,dateTo:$('#inDateTo').value||$('#inDateFrom').value,slot:$('#inSlot').value==='flex'?null:Number($('#inSlot').value)})):null;
 const data=validatePassengerInterest({outbound,inbound,passengers,contactEmail:$('#contactEmail').value,contactConsent:$('#contactConsent').checked},today());
 requestId??=crypto.randomUUID();
 await store.registerInterest({...data,requestId});requestId=null;await switchTab('bookings');
 }catch(e){$('#formError').textContent=e.message}finally{busy=false;$('#find').disabled=false}
};
function interestCard(i){
 // Submissions store either a single leg or an array of legs (multi-airport selection).
 const normLegs=v=>Array.isArray(v)?v:[v];
 const legLine=(l,tag)=>`<p>${tag?tag+': ':''}${safe(label(l.from))} → ${safe(label(l.to))} · ${safe(l.date)} · ${Array.isArray(l.slots)?l.slots.map(w=>safe(slots[w])).join(', '):l.slot===null?'Any window':safe(slots[l.slot])}</p>`;
 const outs=normLegs(i.outbound),backs=i.inbound?normLegs(i.inbound):null;
 const heading=outs.length===1?`${safe(label(outs[0].from))} → ${safe(label(outs[0].to))}`:`${outs.length} route${outs.length>1?'s':''}${backs?` · ${backs.length}-leg return`:''}`;
 return `<article class="panel booking"><div class="section-heading"><h2>${heading}</h2><span class="pill filling">Interest only</span></div>${outs.map(l=>legLine(l)).join('')}${backs?backs.map(l=>legLine(l,'Return')).join(''):''}<p>${i.passengers} passenger(s) per route</p><p class="info">No seats held or payment taken. ${store.mode==='Local preview'?'Saved locally only.':'We may contact you about this route.'}</p><button class="plain withdraw-interest" data-id="${safe(i.id)}">Withdraw interest</button></article>`}
function locationTime(value){try{const d=value?.toDate?value.toDate():new Date(value);return isNaN(d.getTime())?'Not reported':d.toLocaleString('en-GB',{timeZone:'Europe/London'});}catch{return 'Not reported'}}
async function loadOwners(){const list=$('#ownerList');list.textContent='Loading…';try{const records=await store.aircraftInterests();list.innerHTML=records.length?records.map(r=>`<div class="flight-card"><div class="flight-header"><div><h3>${safe(r.registration)}</h3><p>${safe(r.aircraftType)} · ${r.seats} passenger seats</p></div><span class="pill filling">Pending verification</span></div><div class="card-map">${renderRangeMap(airport(r.currentAirport),{rangeKm:r.maxRangeKm,radiusKm:r.maxDistanceKm,serviceAirports:Array.isArray(r.serviceAirports)?r.serviceAirports.map(airport):[]})}</div><p>Current airport: <strong>${safe(label(r.currentAirport))}</strong> (self-reported)</p><p>Reported: ${safe(locationTime(r.locationReportedAt))} UK time</p><p>Base: ${safe(label(r.homeAirport))}</p>${Array.isArray(r.serviceAirports)&&r.serviceAirports.length?`<p>Also operates from: ${r.serviceAirports.map(a=>safe(label(a))).join(', ')}</p>`:''}${Number.isFinite(r.maxDistanceKm)?`<p>Operating distance: <strong>within ${r.maxDistanceKm} km</strong> of the current airport</p>`:''}${Number.isFinite(r.maxRangeKm)?`<p>Maximum range: <strong>${r.maxRangeKm} km</strong></p>`:''}<p>${safe(r.startDate)} – ${safe(r.endDate)}</p><p>${r.weekdays.map(d=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d]).join(', ')} · ${r.windows.map(w=>slots[w]).join(', ')}</p><button class="plain edit-aircraft" data-id="${safe(r.id)}">Update registration</button> <button class="plain withdraw-aircraft" data-id="${safe(r.id)}">Withdraw</button></div>`).join(''):'<div class="empty">No aircraft registered.</div>';
 list.querySelectorAll('.edit-aircraft').forEach(b=>b.onclick=()=>{const r=records.find(x=>x.id===b.dataset.id);for(const k of ['registration','aircraftType','seats','ownerName','email','operatorName','aocNumber','homeAirport','currentAirport','startDate','endDate'])$('#'+k).value=r[k]??'';$('#maxRangeKm').value=r.maxRangeKm??'';$('#serviceDistance').value=Number.isFinite(r.maxDistanceKm)?String(r.maxDistanceKm):'';preferredDest=Array.isArray(r.preferredDestinations)?[...r.preferredDestinations]:r.preferredDestination?[r.preferredDestination]:[];renderPref();serviceAirports=Array.isArray(r.serviceAirports)?[...r.serviceAirports]:[];serviceChips();servicePicker?.refresh();updateRangePreview();document.querySelectorAll('[name=weekday]').forEach(c=>c.checked=r.weekdays.includes(Number(c.value)));document.querySelectorAll('[name=window]').forEach(c=>c.checked=r.windows.includes(Number(c.value)));$('#locationConfirmed').checked=false;$('#ownerContactConsent').checked=false;$('#registration').focus()});
 list.querySelectorAll('.withdraw-aircraft').forEach(b=>b.onclick=async()=>{try{await store.withdrawAircraft(b.dataset.id);await loadOwners()}catch(e){list.textContent=e.message}});
 const matches=await store.ownerMatches();$('#ownerMatches').innerHTML=matches.matches.length?matches.matches.map(matchCard).join(''):'<p class="info">No compatible demand currently meets the privacy threshold.</p>';
 }catch(e){list.textContent=e.message}}
$('#homeAirport').value='ESH';$('#currentAirport').value='ESH';$('#currentAirport').onchange=()=>{$('#locationConfirmed').checked=false};
$('#ownerForm').onsubmit=async e=>{e.preventDefault();if(!store)return;$('#ownerError').textContent='';$('#ownerSuccess').hidden=true;$('#submitAircraft').disabled=true;
 try{const input={};for(const k of ['registration','aircraftType','ownerName','email','operatorName','aocNumber','homeAirport','currentAirport','startDate','endDate'])input[k]=$('#'+k).value;input.preferredDestinations=[...preferredDest];
 input.maxRangeKm=$('#maxRangeKm').value.trim()===''?null:Number($('#maxRangeKm').value);
 input.seats=Number($('#seats').value);input.weekdays=[...document.querySelectorAll('[name=weekday]:checked')].map(c=>Number(c.value));input.windows=[...document.querySelectorAll('[name=window]:checked')].map(c=>Number(c.value));input.locationConfirmed=$('#locationConfirmed').checked;input.contactConsent=$('#ownerContactConsent').checked;
 input.serviceAirports=[...serviceAirports];input.maxDistanceKm=$('#serviceDistance').value===''?null:Number($('#serviceDistance').value);
 await store.registerAircraft(validateAircraftInterest(input,today()));$('#ownerSuccess').textContent=store.mode==='Local preview'?'Saved locally on this device. No submission has been sent.':'Registration received for review. No aircraft is listed publicly.';$('#ownerSuccess').hidden=false;preferredDest=[];renderPref();await loadOwners();
 }catch(e){$('#ownerError').textContent=e.message}finally{$('#submitAircraft').disabled=false}};
// Airstrip registration — separate from aircraft: lists a landing site, never an aircraft.
$('#stripSelect').onchange=()=>{const a=airport($('#stripSelect').value);if(a){$('#airstripName').value=a.name;if(!$('#stripLocation').value&&a.city)$('#stripLocation').value=a.city;}};
$('#stripForm').onsubmit=async e=>{e.preventDefault();if(!store)return;$('#stripError').textContent='';$('#stripSuccess').hidden=true;$('#submitAirstrip').disabled=true;
 const input={airstripId:$('#stripSelect').value||null,airstripName:$('#airstripName').value,operatorName:$('#stripOperator').value,email:$('#stripEmail').value,phone:$('#stripPhone').value,website:$('#stripWebsite').value,location:$('#stripLocation').value,ppr:$('#stripPPR').checked,overnightParking:$('#stripOvernight').checked,hangarage:$('#stripHangarage').checked,toilets:$('#stripToilets').checked,refuelling:$('#stripRefuelling').value,landingFees:$('#stripFees').value,accessNotes:$('#stripNotes').value,contactConsent:$('#stripConsent').checked};
 try{await store.registerAirstrip(input);$('#stripSuccess').textContent=store.mode==='Local preview'?'Saved locally on this device. No submission has been sent.':'Airstrip registration received for review. Nothing is published until we verify the details with you.';$('#stripSuccess').hidden=false;$('#stripForm').reset();$('#airstripName').value='';await loadStrips();}
 catch(e){$('#stripError').textContent=e.message}finally{$('#submitAirstrip').disabled=false}};
async function loadStrips(){const list=$('#stripList');list.textContent='Loading…';try{const records=await store.airstripInterests();list.innerHTML=records.length?records.map(r=>`<div class="flight-card"><div class="flight-header"><div><h3>${safe(r.airstripName)}</h3><p>${r.airstripId?safe(label(r.airstripId))+' · ':''}${safe(r.operatorName)}</p></div><span class="pill filling">Pending verification</span></div><p>${[r.ppr?'PPR to land':'',r.overnightParking?'overnight stay':'',r.hangarage?'hangarage':'',r.toilets?'toilets':'',r.refuelling?`refuelling: ${safe(r.refuelling)}`:''].filter(Boolean).join(' · ')||'No published facilities yet'}</p>${r.landingFees?`<p>Fees: ${safe(r.landingFees)}</p>`:''}${r.website?`<p><a href="${safe(r.website)}" target="_blank" rel="noopener noreferrer">Operator website</a></p>`:''}${r.location?`<p>Location: ${safe(r.location)}</p>`:''}${r.accessNotes?`<p class="info">${safe(r.accessNotes)}</p>`:''}<button class="plain edit-strip" data-id="${safe(r.id)}">Update listing</button> <button class="plain withdraw-strip" data-id="${safe(r.id)}">Withdraw</button></div>`).join(''):'<div class="empty">No airstrip registered.</div>';
 list.querySelectorAll('.withdraw-strip').forEach(b=>b.onclick=async()=>{try{await store.withdrawAirstrip(b.dataset.id);await loadStrips()}catch(e){list.textContent=e.message}});
 list.querySelectorAll('.edit-strip').forEach(b=>b.onclick=()=>{const r=records.find(x=>x.id===b.dataset.id);$('#stripSelect').value=r.airstripId||'';$('#airstripName').value=r.airstripName;$('#stripOperator').value=r.operatorName;$('#stripEmail').value=r.email;$('#stripPhone').value=r.phone||'';$('#stripWebsite').value=r.website||'';$('#stripLocation').value=r.location||'';$('#stripPPR').checked=!!r.ppr;$('#stripOvernight').checked=!!r.overnightParking;$('#stripHangarage').checked=!!r.hangarage;$('#stripToilets').checked=!!r.toilets;$('#stripRefuelling').value=r.refuelling||'';$('#stripFees').value=r.landingFees||'';$('#stripNotes').value=r.accessNotes||'';$('#stripConsent').checked=false;$('#airstripName').focus()});
}catch(e){list.textContent='Could not load airstrip listings.'}}
// Contact message inbox (admin / Demand dashboard): read and mark enquiries handled.
async function loadMessages(){const list=$('#messagesList');if(!list)return;list.textContent='Loading…';try{const messages=await store.contactMessages();list.innerHTML=messages.length?messages.map(m=>{const when=m.createdAt?.toDate?m.createdAt.toDate():new Date(m.createdAt||0);const isNew=m.status!=='read';return `<div class="flight-card message-card${isNew?' message-new':''}"><div class="flight-header"><div><h3>${safe(m.subject==='privacy'?'Privacy & my data':m.subject==='aircraft'?'Aircraft owners & operators':m.subject==='operator'?'Licensed operator participation':'General enquiry')}</h3><p>${safe(m.name)} · ${safe(m.email)} · ${isNaN(when)?'' : when.toLocaleString('en-GB')}</p></div><span class="pill ${isNew?'filling':'confirmed'}">${isNew?'New':'Read'}</span></div><p>${safe(m.message)}</p><button class="plain mark-message" data-id="${safe(m.id)}" data-read="${isNew?'true':'false'}">${isNew?'Mark as read':'Mark as new'}</button></div>`}).join(''):'<div class="empty">No messages yet.</div>';
 list.querySelectorAll('.mark-message').forEach(b=>b.onclick=async()=>{try{await store.markContactMessage(b.dataset.id,b.dataset.read==='true');await loadMessages()}catch(e){list.textContent=e.message}});
}catch(e){list.textContent=e.message}}
function matchCard(m){return `<article class="flight-card"><h3>${safe(label(m.from))} → ${safe(label(m.to))}}</h3><p>${safe(m.date)} · ${slots[m.slot]}</p><p><strong>${m.interested} interested passengers</strong> · aircraft ${safe(m.registration)} · ${m.seats} seats</p><p>${m.capacityFit?'Potential full-aircraft demand':'Demand below aircraft capacity'} · ${{reported_current_airport:'Reported at origin',home_base_requires_position_check:'Home base · repositioning needs checking',listed_service_airport:'Listed operating airport',within_declared_range_requires_position_check:'Within declared operating distance'}[m.location]||'Positioning needs checking'}</p><p class="info">Unverified lead, not an aircraft allocation or confirmed route.</p></article>`}
let mfaResolver=null;
async function loadAccount(){const p=$('#accountPanel');p.textContent='Loading account…';try{const a=await store.account();
 if(store.mode==='Local preview'){p.innerHTML='<h2>Local preview</h2><p>Sign-in, profiles, password reset and two-factor authentication need Firebase. Appearance and accessibility settings below work everywhere.</p>';return}
 if(!a.email){p.innerHTML=`<h2>Create or sign in to your account</h2><p>Creating an account preserves this guest’s interests. Existing account sign-in switches to that account’s records.</p><form id="authForm"><label>Email<input type="email" id="authEmail" required autocomplete="email"></label><label>Password<input type="password" id="authPassword" minlength="8" required autocomplete="current-password"></label><button class="primary" type="submit" value="create">Create account</button> <button class="primary" type="submit" value="signin">Sign in</button></form><button class="plain" id="forgotBtn">Forgot password?</button><div id="mfaBox" hidden><label>Two-factor code<input id="mfaCode" inputmode="numeric" maxlength="8" autocomplete="one-time-code" required></label><button class="primary" id="mfaVerify" type="button">Verify code</button></div><p class="error" id="accountError" role="alert"></p>`;
 $('#authForm').onsubmit=async e=>{e.preventDefault();try{if(e.submitter?.value==='signin')await store.signIn($('#authEmail').value,$('#authPassword').value);else await store.createAccount($('#authEmail').value,$('#authPassword').value);await loadAccount()}catch(e){
  if(e.mfaResolver){mfaResolver=e.mfaResolver;$('#mfaBox').hidden=false;$('#accountError').textContent=e.message}
  else $('#accountError').textContent=e.message}};
 $('#mfaVerify').onclick=async()=>{try{await store.resolveMfa(mfaResolver,$('#mfaCode').value.trim());mfaResolver=null;await loadAccount()}catch(e){$('#accountError').textContent=e.message}};
 $('#forgotBtn').onclick=async()=>{try{await store.resetPassword($('#authEmail').value);$('#accountError').textContent='Password reset email sent — check your inbox.'}catch(e){$('#accountError').textContent=e.message}};
 return}
 const factors=await store.mfaFactors().catch(()=>[]);
 $('#adminNav').hidden=!(a.admin&&a.emailVerified);p.innerHTML=`<h2>${safe(a.email)}</h2><p>Email: ${a.emailVerified?'Verified':'Verification required'}${a.displayName?` · ${safe(a.displayName)}`:''}</p>${!a.emailVerified?'<button class="plain" id="resendEmail">Send verification email</button>':''}<button class="plain" id="refreshAccount">Refresh</button> <button class="plain" id="logout">Sign out</button>
 <h3>Profile</h3><form id="profileForm"><label>Display name<input id="displayName" maxlength="80" autocomplete="name" value="${safe(a.displayName||'')}"></label><button class="primary" type="submit">Save profile</button></form>
 <h3>Email address</h3><form id="emailForm"><label>New email<input type="email" id="newEmail" required autocomplete="email"></label><button class="secondary" type="submit">Send confirmation to new address</button><p class="field-note">We email the new address to confirm the change before it takes effect.</p></form>
 <h3>Password</h3><form id="passwordForm"><label>Current password<input type="password" id="currentPassword" required autocomplete="current-password"></label><label>New password<input type="password" id="newPassword" minlength="8" required autocomplete="new-password"></label><button class="primary" type="submit">Change password</button></form>
 <h3>Two-factor authentication</h3><p>Protect sign-in with a 6-digit code from an authenticator app (Google Authenticator, Authy, 1Password…).</p><ul class="mfa-list">${factors.length?factors.map(f=>`<li><span>${safe(f.displayName)}</span> <button class="plain unenroll-mfa" data-id="${safe(f.id)}" type="button">Remove</button></li>`).join(''):'<li class="field-note">Not enrolled.</li>'}</ul>
 <button class="plain" id="totpStart" type="button">Set up authenticator app</button>
 <div id="totpBox" hidden><p class="field-note">1. Add this key in your authenticator app (tap to copy):</p><code class="totp-uri" id="totpUri" title="Copy this key into your authenticator app"></code><p class="field-note">2. Enter the 6-digit code it shows:</p><form id="totpForm"><label>Code<input id="totpCode" inputmode="numeric" maxlength="8" autocomplete="one-time-code" required></label><button class="primary" type="submit">Enable two-factor</button></form></div>
 <p class="error" id="accountError" role="alert"></p>`;
 $('#refreshAccount').onclick=()=>loadAccount();$('#logout').onclick=async()=>{await store.logout();$('#adminNav').hidden=true;await loadAccount()};if($('#resendEmail'))$('#resendEmail').onclick=async()=>{try{await store.resendEmail();$('#accountError').textContent='Verification email sent.'}catch(e){$('#accountError').textContent=e.message}};
 $('#profileForm').onsubmit=async e=>{e.preventDefault();try{await store.updateProfile($('#displayName').value.trim());$('#accountError').textContent='Profile saved.';await loadAccount()}catch(e){$('#accountError').textContent=e.message}};
 $('#emailForm').onsubmit=async e=>{e.preventDefault();try{await store.beginEmailChange($('#newEmail').value.trim());$('#accountError').textContent='Confirmation email sent to the new address.'}catch(e){$('#accountError').textContent=e.message}};
 $('#passwordForm').onsubmit=async e=>{e.preventDefault();try{await store.changePassword($('#currentPassword').value,$('#newPassword').value);$('#passwordForm').reset();$('#accountError').textContent='Password changed.'}catch(e){$('#accountError').textContent=e.message}};
 let pendingTotpSecret=null;
 $('#totpStart').onclick=async()=>{try{const r=await store.startTotpEnrollment();pendingTotpSecret=r.secret;$('#totpUri').textContent=r.uri;$('#totpBox').hidden=false;$('#totpUri').onclick=()=>{navigator.clipboard?.writeText(r.uri);$('#accountError').textContent='Key copied to the clipboard.'}}catch(e){$('#accountError').textContent=mfaHint(e)}};
 $('#totpForm').onsubmit=async e=>{e.preventDefault();try{await store.finishTotpEnrollment(pendingTotpSecret,$('#totpCode').value.trim());pendingTotpSecret=null;await loadAccount()}catch(e){$('#accountError').textContent=mfaHint(e)}};
 p.querySelectorAll('.unenroll-mfa').forEach(b=>b.onclick=async()=>{try{await store.unenrollMfa(b.dataset.id);await loadAccount()}catch(e){$('#accountError').textContent=mfaHint(e)}});
 }catch(e){p.textContent=e.message}}
function mfaHint(e){const m=String(e?.message||e);return /operation-not-allowed|admin-restricted|configuration-not-found/i.test(m)?'Two-factor authentication must be enabled for this Firebase project first (Identity Platform, second-factor TOTP). '+m:m}
function renderAccountSettings(){
 const panel=$('#settingsPanel');if(!panel)return;const s=loadSettings();
 panel.innerHTML=`<h2>Appearance & accessibility</h2><p>Saved on this device. Dark mode follows your system until you pick a side.</p>
 <label>Theme<select id="setTheme"><option value="auto">Auto (system)</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
 <label>Text size<select id="setTextSize"><option value="normal">Normal</option><option value="large">Larger</option><option value="xlarge">Largest</option></select></label>
 <label class="check"><input type="checkbox" id="setContrast"> High contrast</label>
 <label class="check"><input type="checkbox" id="setMotion"> Reduce motion</label>`;
 $('#setTheme').value=s.theme;$('#setTextSize').value=s.textSize;$('#setContrast').checked=s.contrast==='high';$('#setMotion').checked=s.motion==='reduced';
 const save=()=>{applySettings(saveSettings({theme:$('#setTheme').value,textSize:$('#setTextSize').value,contrast:$('#setContrast').checked?'high':'normal',motion:$('#setMotion').checked?'reduced':'full'}))};
 panel.querySelectorAll('select').forEach(x=>x.onchange=save);
 panel.querySelectorAll('input[type=checkbox]').forEach(x=>x.onchange=save);
}
function routeCard(r){return `<article class="panel booking"><div class="section-heading"><h2>${safe(label(r.from))} → ${safe(label(r.to))}</h2><span class="pill filling">${r.people} interested</span></div><p>${safe(r.date)} · ${r.requests} distinct email contacts (unverified)</p><div class="demand-windows">${r.windows.map((n,i)=>`<div><span>${slots[i]}</span><strong>${n}</strong><div class="bar"><i style="width:${r.people?100*n/r.people:0}%"></i></div></div>`).join('')}</div><p>Flexible window: ${r.flexible} (counted once, not allocated)</p></article>`}
async function switchTab(next){const intro=$('#flypoolIntroVideo');if(next!=='search'&&intro&&!intro.paused)intro.pause();tab=next;document.querySelectorAll('main>section').forEach(s=>s.hidden=s.id!==next);document.querySelectorAll('.nav').forEach(b=>b.classList.toggle('active',b.dataset.tab===next));if(next==='search'||next==='airports'||!store)return;if(next==='owner'){await loadOwners();return}if(next==='airstrip'){await loadStrips();return}if(next==='operator'){loadMessages()}if(next==='account'){await loadAccount();return}if(next==='privacy'||next==='terms'||next==='contact')return;
 const target=next==='bookings'?$('#bookingList'):$('#operatorList');target.innerHTML='<p>Loading…</p>';try{if(next==='bookings'){const is=await store.interests();target.innerHTML=is.length?is.map(interestCard).join(''):'<div class="panel empty"><h2>No travel interests yet</h2><p>Register your preferred route to get started.</p></div>';target.querySelectorAll('.withdraw-interest').forEach(b=>b.onclick=async()=>{try{await store.withdrawInterest(b.dataset.id);await switchTab('bookings')}catch(e){target.textContent=e.message}})}
 else{const data=await store.demandDashboard();target.innerHTML=`<div class="panel demand-summary"><h2>${data.routes.length} route-date groups</h2><p>${data.matches.length} possible aircraft/route matches. Passenger counts are unverified expressions of interest, not bookings. Flexible passengers are not counted in multiple route totals. Matches are alternatives, not allocations.</p>${data.capped?'<p>Dataset limit reached; results incomplete.</p>':''}</div>`+(data.corridors?.length?`<div class="panel demand-summary"><h2>Highest-interest routes</h2>${data.corridors.map(c=>`<div class="corridor"><strong>${safe(label(c.from))} → ${safe(label(c.to))}</strong><span>${c.passengerLegs} interested passenger-legs · ${c.routeDays} dates</span></div>`).join('')}</div>`:'')+data.routes.map(routeCard).join('')+(data.matches.length?`<div class="panel demand-summary"><h2>Potential matches</h2>${data.matches.map(matchCard).join('')}</div>`:'<div class="panel empty">No matching aircraft availability registered.</div>') }}catch(e){target.textContent=e.message}}
// Homepage introduction CTAs use the existing registration forms.
$('#introPassenger').onclick=()=>{
  $('#bookingForm').scrollIntoView?.({block:'start',behavior:'auto'});
  $('#bookingForm button')?.focus({preventScroll:true});
};
$('#introAircraft').onclick=async()=>{
  await switchTab('owner');
  const heading=$('#owner h1');
  heading?.setAttribute('tabindex','-1');
  heading?.scrollIntoView?.({block:'start',behavior:'auto'});
  heading?.focus({preventScroll:true});
};
document.querySelectorAll('.nav').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));document.querySelectorAll('.footer-link').forEach(a=>a.onclick=e=>{e.preventDefault();switchTab(a.dataset.tab)});$('.brand').onclick=e=>{e.preventDefault();switchTab('search')};$('#reset').onclick=()=>{store.reset();invalidate();switchTab('search')};
// Hamburger menu: toggles the nav on small screens; any nav choice closes it.
const menuToggle=$('#menuToggle'),mainNav=$('#mainNav');
const closeMenu=()=>{mainNav.classList.remove('open');menuToggle.classList.remove('open');menuToggle.setAttribute('aria-expanded','false');menuToggle.setAttribute('aria-label','Open menu');};
menuToggle.onclick=()=>{const open=mainNav.classList.toggle('open');menuToggle.classList.toggle('open',open);menuToggle.setAttribute('aria-expanded',String(open));menuToggle.setAttribute('aria-label',open?'Close menu':'Open menu');};
document.addEventListener('click',e=>{if(mainNav.classList.contains('open')&&!mainNav.contains(e.target)&&!menuToggle.contains(e.target))closeMenu();});
mainNav.addEventListener('click',e=>{if(e.target.closest('.nav'))closeMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mainNav.classList.contains('open'))closeMenu();});
let contactBusy=false;
$('#contactForm').onsubmit=async e=>{e.preventDefault();if(!store||contactBusy)return;contactBusy=true;$('#cError').textContent='';$('#cSuccess').hidden=true;$('#cSubmit').disabled=true;
 try{const values={name:$('#contactName').value,email:$('#cEmail').value,subject:$('#contactSubject').value,message:$('#contactMessage').value,consent:$('#cConsent').checked};
  // Netlify Forms: the hidden static form in index.html registers the form at
  // deploy time; posting here creates the submission that powers the email
  // notifications configured in the Netlify dashboard. Off Netlify this 404s and is ignored.
  try{const labels={general:'General enquiry',aircraft:'Aircraft owners & operators',operator:'Licensed operator participation',privacy:'Privacy & my data'};const body=new URLSearchParams({'form-name':'contact','bot-field':'',name:values.name,email:values.email,subject:labels[values.subject]||values.subject,message:values.message}).toString();await fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body});}catch{/* not on Netlify */}
  await store.registerContact(values);$('#contactForm').reset();$('#cSuccess').hidden=false;}catch(err){$('#cError').textContent=err.message}finally{contactBusy=false;$('#cSubmit').disabled=false}};
applySettings();renderAccountSettings();watchSystemTheme();
try{store=await makeStore();$('#mode').textContent=store.mode==='Local preview'?'● Local preview':'● Firebase connected';$('#reset').hidden=store.mode!=='Local preview';const a=await store.account();$('#adminNav').hidden=!(store.mode==='Local preview'||(a.admin&&a.emailVerified));const entry=globalThis.location?.hash?.slice(1);if(['search','airports','bookings','owner','airstrip','account','privacy','terms','contact'].includes(entry))await switchTab(entry)}catch(e){$('#mode').textContent='Connection failed';$('#formError').textContent='Firebase connection failed: '+e.message;$('#find').disabled=true}
