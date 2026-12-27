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
 'PRIVATE-EGKL': {
  operator:'Deanland Airfield (David Brook & Charles Price, managing partners)',
  address:'Ripe Lane, Ripe, East Sussex, BN8 6AR',
  publishedAccess:'PPR mandatory by phone or online form before every visit; unauthorised landings charged £100; short grass runway — pilots must confirm aircraft performance; the operator strongly recommends a road recce before flying in',
  publishedFees:'SEP landing £15 · helicopters £60 day / £120 night · parking £15/night',
  publishedRunway:'Grass 06/24 · 600 m take-off / 500 m landing (24 RH, 06 LH); the short winter runway on the east side is not available to visitors',
  publishedFacilities:'Runway/helipad edge lighting on request (non-compliant); helicopters accepted — fly the fixed-wing circuit; landing and parking at own risk',
  contactPhone:'07785 316368',
  contactEmail:'david@deanland-airfield.co.uk',
  operatorWebsite:'https://www.deanland-airfield.co.uk/procedures',
  additionalSource:'https://www.deanland-airfield.co.uk/online-ppr',
  checkedDate:'2026-12-27'
 },
 'PRIVATE-EGMJ': {
  operator:'Mark & John Jefferies (Little Gransden Aerodrome)',
  publishedAccess:'Strictly PPR by phone (Mark 07785 538317 · John 07770 922682; WhatsApp available); overseas/returning pilots must file sGAR 24 h ahead and send the confirmation to the airfield before arrival',
  publishedFees:'£10 landing, payable in the club room; the flight records book must be completed (planning condition limits daily movements)',
  publishedRunway:'Grass 10/28 · 810 m TORA (landing distance shorter due to a hedge at the 28 threshold)',
  publishedFacilities:'EGMJ radio a/g 130.855; aerobatics in the overhead; paramotor NOTAMs likely when winds <10 mph; Gransden Lodge gliding site 1.5 nm NE — winch cables to 3,000 ft, cross above 2,500 ft',
  operatorWebsite:'https://littlegransdenflyingclub.co.uk/index.php/egmj-a-f-info/',
  checkedDate:'2026-12-27'
 },
 'PRIVATE-EGTD': {
  operator:'Dunsfold Park Ltd (Dunsfold Aerodrome)',
  publishedAccess:'Strictly PPR — call Aerodrome Ops; PPR window 07:30–19:30 Mon–Fri and 07:30–15:00 Sat (+1 BST)',
  publishedRunway:'Asphalt 07/25 · 1,525 × 45 m (25: 1,374 m TODA with avoid area on approach); runway edge lighting by appointment; dedicated helicopter landing area (PPR as above)',
  publishedFacilities:'DUNSFOLD RADIO 119.105 MHz from 10 nm; hangarage by mutual agreement with Dunsfold Park Ltd',
  publishedFuel:'Avgas and Jet A-1 available by arrangement (prices not published)',
  contactPhone:'01483 200900',
  operatorWebsite:'https://www.dunsfoldpark.com/?catid=0&id=10',
  checkedDate:'2026-12-27'
 },
 'PRIVATE-EGTW': {
  operator:'Austen Aviation Services Ltd (Oaksey Park Airfield)',
  publishedAccess:'PPR highly recommended (email or phone); no overhead joins, live-side joins only, 1,000 ft QFE; radio blind calls required at all times (132.230); no visitor landings outside operating hours — out of hours £50/h (£75/h after 21:00 local) by arrangement; no visitors by road unless prearranged',
  publishedFees:'Single-engine £15 · twin £25 · landing fee waived with 75 L+ fuel uplift',
  publishedFuel:'Avgas 100LL £2.14 · UL94 £2.42 · Jet A-1 (F35) £1.50 per litre incl VAT; Jet A-1 purchases require an HMRC Excise Notice 554 declaration for private pleasure flying',
  publishedOpening:'Daily 09:00–16:00 local (winter) / 10:00–18:00 local (summer)',
  publishedRunway:'Grass 04/22 · 1,014 × 25 m (17 take-off only, 35 landing only) and 17/35 · 736 × 22 m',
  contactPhone:'01666 577 130',
  contactEmail:'oakseyppr@gmail.com',
  operatorWebsite:'https://www.oakseyparkairfield.co.uk/pilot-information',
  checkedDate:'2026-12-27'
 },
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
