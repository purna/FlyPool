// Individually researched public operator information. Not operating or commercial approval.
// Keep this independent of automated OurAirports refreshes.
//
// Research rules (see SOURCE_OF_TRUTH.md):
// - Record only what the operator (or the aerodrome's own governing body) publishes.
// - Every entry carries operatorWebsite/additionalSource and the date checked.
// - Absent fields mean "not yet researched", never "not offered".
// - Nothing here grants passenger-carrying approval; the UI states this wherever
//   the details appear. Keys: airstrip-candidate ids (OA-*) or CAA catalog ids.
export const airstripOperatorDetails = {
 'OA-320853': {
  operator:'Swanborough Aero Club Ltd',
  address:'The Droveway, Swanborough, Lewes, BN7 3NF',
  description:'Private grass airstrip on the Iford Estate near Lewes.',
  publishedAccess:'Prior permission required (PPR)',
  publishedRunway:'Grass · 650 × 25 m',
  contactEmail:'fly@swanboroughaeroclub.co.uk',
  operatorWebsite:'https://swanboroughaeroclub.co.uk/about',
  additionalSource:'https://www.ifordestate.com/airstrip.php',
  checkedDate:'2026-12-27'
 },
 'OA-2396': {
  operator:'Turweston Flight Centre Ltd',
  publishedAccess:'Strictly PPR — permission from the Duty Manager before each flight; the company reserves the right to refuse use of the airfield',
  publishedFees:'Single 2-seat piston £15 · single 4+ seat piston £20 · multi piston £30 · single-engine turboprop £35 (incl VAT; reduced landing fee with minimum fuel uplift)',
  publishedFuel:'Avgas 100LL; rotors-running refuelling available',
  publishedOpening:'See operator website and NOTAM before flight',
  flyingClubs:'Turweston Flight Centre (aerodrome operator and flying school)',
  contactPhone:'01280 705400',
  operatorWebsite:'https://turwestonflight.com/flying-in/',
  additionalSource:'https://turwestonflight.com/wp-content/uploads/2025/12/Aerodrome-Rules-January-2026.pdf',
  checkedDate:'2026-12-27'
 },
 'OA-2478': {
  operator:'Epping Forest District Council (North Weald Airfield)',
  publishedAccess:'PPR by telephone in advance; airborne PPR no longer accepted. No visiting-aircraft circuits. Landing fee paid via the online portal before arrival.',
  publishedFees:'Single-engine £15 · twin £22.50 · overnight parking single £12 / twin £21 · touch-and-go £6.50 (based and training traffic only)',
  publishedFuel:'Avgas 100LL, Jet A-1',
  publishedOpening:'Daily 08:30–19:00 (summer) / 08:30 to sunset+30 min (winter); closed Christmas Day, Boxing Day and New Year\'s Day',
  publishedFacilities:'Overnight parking; licensed engineering tenants on site (Vintage Aero, Weald Aviation)',
  contactPhone:'01992 564303',
  operatorWebsite:'https://www.eppingforestdc.gov.uk/leisure/northweald/information-for-pilots/',
  additionalSource:'https://www.eppingforestdc.gov.uk/app/uploads/2026/10/North-Weald-Airfield-Pilot-Safety-Brief.pdf',
  checkedDate:'2026-12-27'
 },
 'OA-29109': {
  operator:'Sywell Aerodrome',
  publishedAccess:'Strictly PPR for all non-based arriving aircraft — online inbound PPR form; PPR granted by email only, never by radio. Closed some weekends for events; check NOTAM and the airfield status page.',
  publishedFees:'Microlights £15 · single-engine piston £20 · turbine single/twin ≤2500 kg £35 (landing, incl VAT; heavier categories on the operator charges page)',
  publishedFuel:'Avgas 100LL £2.30/L · Jet A-1 £1.50/L · Mogas £2.30/L (prices as of 1 Nov 2026)',
  publishedOpening:'Sat–Sun 09:00–18:00 or sunset, whichever is earlier; closed Monday–Friday except based aircraft',
  publishedFacilities:'Grass apron parking; landing fees payable at the fuel kiosk; not available to aircraft requiring a licensed aerodrome',
  flyingClubs:'Flying schools operate from the aerodrome (see operator website)',
  operatorWebsite:'https://www.sywellaerodrome.co.uk/aviation/sywell-aerodrome-ppr/',
  additionalSource:'https://www.sywellaerodrome.co.uk/aviation/charges/',
  checkedDate:'2026-12-27'
 },
 'OA-29147': {
  operator:'Popham Airfield',
  publishedAccess:'PPR not required; calls welcome to establish airfield conditions and fuel availability. Operation after 17:00 (summer) is subject to prior permission.',
  publishedFees:'Singles £10 · twins £15 · turbines £20',
  publishedOpening:'Summer 08:00–20:00 · winter 08:00–16:00 or 20 minutes after sunset (whichever is later)',
  publishedFacilities:'Dual grass runways; Spitfire Café and Runway Terrace; caravan/motorhome/camping pitches at events; public welcome',
  contactPhone:'01256 397733',
  operatorWebsite:'https://www.popham-airfield.co.uk/information-for-pilots',
  additionalSource:'https://www.popham-airfield.co.uk/events-2',
  checkedDate:'2026-12-27'
 },
 'EGHA': {
  operator:'Compton Abbas Airfield',
  publishedAccess:'PPR — auto-PPR online (Wed–Sun, up to 5 days ahead) or call on the day; out-of-hours arrivals by request. Closed to visiting aircraft late December to early January.',
  publishedFees:'£18 standard light SEP including microlights and autogyros; touch-and-go charged at the landing rate',
  publishedFuel:'Avgas 100LL and UL94 (card only, no contactless)',
  publishedOpening:'Oct–Mar: Wed–Fri 09:30–17:00, Sat 11:00–17:00, Sun 09:30–17:00, Mon–Tue closed; summer hours on the operator website',
  publishedFacilities:'Lore of the Sky restaurant and bar (card only); refuelling pumps during operating hours; check in at the Operations Desk on arrival',
  contactPhone:'01747 811767',
  operatorWebsite:'https://www.comptonairfield.com/visiting-us-by-air/',
  additionalSource:'https://www.comptonairfield.com/',
  checkedDate:'2026-12-27'
 },
 'EGCV': {
  operator:'Shropshire Aero Club Ltd (Sleap Airfield)',
  address:'Sleap Aerodrome, Harmer Hill, Shrewsbury, Shropshire, SY4 3HE',
  publishedAccess:'PPR by phone or online form; out-of-hours landings available by prior arrangement',
  publishedFees:'SEP £15 · jet/turbine £40 · helicopter £40 · circuit session £30 · overnight parking £10–£15 (online out-of-hours rates)',
  publishedFuel:'Avgas 100LL and Jet A-1 self-service; rotors-running refuelling available',
  publishedOpening:'Daily 08:30–16:30 (winter) / 08:30–18:00 (summer)',
  publishedFacilities:'Hangar space for visiting aircraft (per NATS AIP entry); on-airfield maintenance',
  contactPhone:'01939 232882',
  contactEmail:'info@shropshireaeroclub.co.uk',
  operatorWebsite:'https://www.shropshireaeroclub.com/landingfee',
  additionalSource:'https://www.aurora.nats.co.uk/htmlAIP/Publications/2026-01-22-AIRAC/html/eAIP/EG-AD-2.EGCV-en-GB.html',
  checkedDate:'2026-12-27'
 }
};
