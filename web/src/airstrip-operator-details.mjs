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
  sourceType:'operator',
  operator:'Swanborough Aero Club Ltd',
  address:'The Droveway, Swanborough, Lewes, BN7 3NF',
  description:'Private grass airstrip on the Iford Estate near Lewes.',
  publishedAccess:'Prior permission required (PPR)',
  publishedRunway:'Grass · 650 × 25 m',
  contactEmail:'fly@swanboroughaeroclub.co.uk',
  roadDestination:'Swanborough Farm, The Droveway, Swanborough, Lewes BN7 3NF',
  roadVisit:'Use the operator-published address for road access; reference coordinates are not a road entrance.',
  operatorWebsite:'https://swanboroughaeroclub.co.uk/about',
  additionalSource:'https://www.ifordestate.com/airstrip.php',
  checkedDate:'2026-12-27'
 },
 "OA-29152": {
   "sourceType": "operator",
   "operator": "Kent Gliding Club",
   "description": "Club-owned gliding airfield on the North Downs between Charing and Challock.",
   "address": "Squids Gate, Challock, Ashford, Kent TN25 4DR",
   "publishedAccess": "Powered aircraft movements are restricted; contact the club. Ground visitors should call before travelling.",
   "contactEmail": "enquiries@kentglidingclub.co.uk",
   "contactPhone": "01233 740274",
   "facilities": "Gliding lessons and introductory experiences; clubhouse.",
   "roadVisit": "Contact the office before travelling to the clubhouse.",
   "roadDestination": "Kent Gliding Centre, Squids Gate, Challock, Ashford, Kent TN25 4DR, United Kingdom",
   "operatorWebsite": "https://www.kent-gliding-club.co.uk/home/find-us/",
   "additionalSource": "https://www.kent-gliding-club.co.uk/",
   "checkedDate": "2026-12-27"
 },
 "OA-315670": {
   "sourceType": "historical-reference",
   "description": "Also recorded as Southwater; aviation archive documents an unpaved general aviation site from 2002.",
   "referenceWebsite": "https://www.abct.org.uk/airfields/jackrells-farm/",
   "checkedDate": "2026-12-27"
 },
 "OA-316482": {
   "sourceType": "historical-reference",
   "description": "Also known as Postling; aviation archive records an unpaved general aviation site opened in 1992. Current club and access not confirmed.",
   "referenceWebsite": "https://www.abct.org.uk/airfields/pent-farm/",
   "checkedDate": "2026-12-27"
 },
 "OA-316529": {
   "sourceType": "based-organisation",
   "organisation": "Kent Scouts Air Activities (site user, not confirmed operator)",
   "description": "Private grass airfield near Paddock Wood. A Kent Scouts document dated February 2026 describes its microlight activity at the site.",
   "publishedAccess": "Strict PPR according to Kent Scouts; confirm with the airfield operator.",
   "publishedRunway": "Grass surfaces documented in 2026; check current status.",
   "operatorWebsite": "https://www.kentscouts.org.uk/imgs/microlight_flying_risk_assessment_march_2026101.pdf",
   "additionalSource": "https://www.abct.org.uk/airfields/old-hay/",
   "checkedDate": "2026-12-27"
 },
 "OA-316530": {
   "sourceType": "operator",
   "operator": "Laddingford Aerodrome",
   "description": "Private airfield near Paddock Wood, Kent.",
   "publishedAccess": "Strict prior permission; operator publishes an experienced-pilot restriction.",
   "contactEmail": "laddingfordaerodrome@gmail.com",
   "operatorWebsite": "https://laddingford-aerodrome.webador.co.uk/",
   "additionalSource": "https://www.ataviation.co.uk/single-engine-aircraft/1-10th-share---laddingford-aerodrome",
   "checkedDate": "2026-12-27"
 },
 "OA-317452": {
   "sourceType": "operator",
   "description": "Farm airstrip near Barham and the Elham Valley.",
   "operator": "Clipgate Farm Airstrip",
   "publishedAccess": "Strict prior permission policy published by the farm.",
   "publishedRunway": "Grass · 490 m",
   "contactEmail": "clipgate.airfield@gmail.com",
   "contactPhone": "01227 831327",
   "operatorWebsite": "https://clipgate.co.uk/air_strip.htm",
   "additionalSource": "https://clipgate.co.uk/Visit.htm",
   "checkedDate": "2026-12-27"
 },
 "OA-320049": {
   "sourceType": "operator",
   "operator": "Medway Airsports Ltd",
   "description": "Microlight and light aviation airfield on the Isle of Grain, north Kent.",
   "address": "Burrows Lane, Middle Stoke, Rochester, Kent",
   "publishedAccess": "Operator headline requests PPR; page also describes PPR as preferred. Confirm directly before arranging a visit.",
   "publishedRunway": "Published length · 450 m",
   "contactEmail": "info@stokemedwayairfield.co.uk",
   "facilities": "Café and on-site aviation activities; fuel listed by advance arrangement.",
   "operatorWebsite": "https://www.stokemedwayairfield.co.uk/airfield-information",
   "additionalSource": "https://www.stokemedwayairfield.co.uk/about",
   "checkedDate": "2026-12-27"
 },
 "OA-320479": {
   "sourceType": "operator",
   "operator": "Southdown Gliding Club",
   "description": "Gliding club at Parham Airfield, Cootham, close to the South Downs.",
   "address": "Pulborough Road, Cootham, Pulborough, West Sussex RH20 4HP",
   "publishedAccess": "Powered aircraft require permission and must be connected with gliding; general aviation normally refused.",
   "contactEmail": "office@southdowngliding.co.uk",
   "contactPhone": "01903 742137",
   "facilities": "Gliding lessons and introductory flights.",
   "operatorWebsite": "https://www.southdowngliding.co.uk/contact-us/",
   "additionalSource": "https://www.southdowngliding.co.uk/arrivals-by-air/",
   "checkedDate": "2026-12-27"
 },
 "OA-320554": {
   "sourceType": "historical-reference",
   "description": "Aviation archive lists an unpaved site also called Frensham or Wishanger Estate, with a recorded history from 1986.",
   "referenceWebsite": "https://www.abct.org.uk/airfields/frensham/",
   "checkedDate": "2026-12-27"
 },
 "OA-320869": {
   "sourceType": "historical-reference",
   "description": "Also known as Northiam; the archive records aviation from 1970 and a historic association with Witherenden Flying Club.",
   "referenceWebsite": "https://www.abct.org.uk/airfields/witherenden/",
   "checkedDate": "2026-12-27"
 },
 "OA-320929": {
   "sourceType": "based-organisation",
   "organisation": "Cristal Air",
   "description": "Farm airfield at Sedlescombe, north of Hastings. Cristal Air publishes the airfield contact and visitor policy.",
   "address": "Spilsted Farm, Stream Lane, Sedlescombe, East Sussex TN33 0PB",
   "publishedAccess": "Prior permission mandatory; arrange with airfield contact.",
   "contactEmail": "info@cristalair.co.uk",
   "contactPhone": "01424 870984",
   "operatorWebsite": "https://www.cristalair.co.uk/spilstedfarm-airfield",
   "additionalSource": "https://www.cristalair.co.uk/contact",
   "checkedDate": "2026-12-27"
 },
 "OA-321690": {
   "sourceType": "based-organisation",
   "organisation": "Bognor Regis Gliding Club",
   "description": "LEC airfield is the published base of Bognor Regis Gliding Club.",
   "address": "LEC Airfield, Railside Retail Park, Shripney Road, Bognor Regis, West Sussex PO22 9FL",
   "facilities": "Gliding tuition and trial lessons advertised by the club.",
   "operatorWebsite": "https://www.brgc.co.uk/bognor-regis-gliding-club/",
   "additionalSource": "https://www.abct.org.uk/airfields/bognor-regis/",
   "checkedDate": "2026-12-27"
 },
 "OA-331556": {
   "sourceType": "historical-reference",
   "description": "Also known as Hailsham; an aviation archive records unpaved general aviation activity from 1992.",
   "referenceWebsite": "https://www.abct.org.uk/airfields/westfield-farm/",
   "checkedDate": "2026-12-27"
 },
 "OA-331648": {
   "sourceType": "operator",
   "operator": "East Sussex Gliding Club",
   "description": "Member-run gliding club at Kitson Field, near Ringmer.",
   "address": "Kitson Field, The Broyle, Ringmer, Lewes BN8 5AP",
   "publishedAccess": "Gliding and permitted motor gliders only; other powered aircraft prohibited except emergencies.",
   "contactEmail": "accounts@sussexgliding.co.uk",
   "contactPhone": "01825 840347",
   "facilities": "Gliding instruction and experience flights.",
   "operatorWebsite": "https://www.sussexgliding.co.uk/",
   "additionalSource": "https://www.sussexgliding.co.uk/visiting-pilots",
   "checkedDate": "2026-12-27"
 },
 "OA-331747": {
   "sourceType": "historical-reference",
   "description": "Also known as Edburton; the aviation archive records an unpaved general aviation airstrip dating to the 1960s.",
   "referenceWebsite": "https://www.abct.org.uk/airfields/truleigh-manor-farm/",
   "checkedDate": "2026-12-27"
 },
 "OA-333354": {
   "sourceType": "historical-reference",
   "description": "Known historically as Adversane (Hadfold Farm), an unpaved general aviation site recorded from 2001.",
   "referenceWebsite": "https://www.abct.org.uk/airfields/adversane-hadfold-farm/",
   "checkedDate": "2026-12-27"
 },
 "OA-333441": {
   "sourceType": "historical-reference",
   "description": "Aviation archive identifies Rushett Farm as an unpaved general aviation site dating to the 1950s.",
   "referenceWebsite": "https://www.abct.org.uk/airfields/rushett-farm/",
   "checkedDate": "2026-12-27"
 },
 "OA-333504": {
   "sourceType": "historical-reference",
   "description": "An aviation archive records an unpaved general aviation airstrip at Danehill from 2001.",
   "referenceWebsite": "https://www.abct.org.uk/airfields/danehill/",
   "checkedDate": "2026-12-27"
 },
 "OA-333568": {
   "sourceType": "historical-reference",
   "description": "Also known as Cranleigh; the aviation archive records an unpaved general aviation site from 1999.",
   "referenceWebsite": "https://www.abct.org.uk/airfields/baynards-park/",
   "checkedDate": "2026-12-27"
 },
 "OA-333596": {
   "sourceType": "historical-reference",
   "description": "Southern Strut published a fly-in briefing for this farm airstrip in 2022. Current site status and visitor arrangements have not been established.",
   "referenceWebsite": "https://southernstrut.org/wp-content/uploads/2022/06/airfield-info-6.8.22.pdf",
   "historicalRunway": "Grass · 600 × 30 m (2022 event document; not current)",
   "checkedDate": "2026-12-27"
 },
 "OA-333853": {
   "sourceType": "historical-reference",
   "description": "Aviation archive records an unpaved general aviation site at Piltdown from 1992.",
   "referenceWebsite": "https://www.abct.org.uk/airfields/piltdown/",
   "checkedDate": "2026-12-27"
 },
 "OA-333878": {
   "sourceType": "operator",
   "operator": "Kittyhawk Aerodrome",
   "description": "Independent general aviation airfield near Lewes and the South Downs.",
   "address": "Darp Lane, Ripe, East Sussex BN8 6BB",
   "publishedAccess": "Advance permission request required; commercial enquiries handled separately.",
   "contactEmail": "info@kittyhawk.uk",
   "contactPhone": "01273 921 446",
   "facilities": "Trial lessons; hangar waiting list; aviation academy.",
   "fuel": "The operator lists AVGAS 100LL by advance arrangement; confirm availability.",
   "operatorWebsite": "https://kittyhawk.uk/info",
   "additionalSource": "https://kittyhawk.uk/ppr/",
   "checkedDate": "2026-12-27"
 },
 "OA-333943": {
   "sourceType": "historical-reference",
   "description": "Also known as South Mundham; the aviation archive documents an unpaved general aviation site.",
   "referenceWebsite": "https://www.abct.org.uk/airfields/north-honer-farm/",
   "checkedDate": "2026-12-27"
 },
 "OA-333980": {
   "sourceType": "historical-reference",
   "description": "The aviation archive records this site under Washington, also Frieslands Farm, with aviation activity documented from 1992.",
   "referenceWebsite": "https://www.abct.org.uk/airfields/washington/",
   "checkedDate": "2026-12-27"
 },
 "OA-337099": {
   "sourceType": "historical-reference",
   "description": "Also known as Heathfield; the aviation archive records an unpaved general aviation site from 2003.",
   "referenceWebsite": "https://www.abct.org.uk/airfields/bradleys-lawn/",
   "checkedDate": "2026-12-27"
 },
 "PRIVATE-EGDD": {
   "sourceType": "operator",
   "operator": "Bicester Motion",
   "description": "Historic aerodrome now operated as a private business aviation and aviation research site.",
   "address": "Building 123, Buckingham Road, Bicester, Oxfordshire OX27 8AL (organisation office)",
   "publishedAccess": "Airfield and landing access on request.",
   "publishedRunway": "Grass",
   "contactEmail": "hq@bicestermotion.com",
   "contactPhone": "01869 327 928",
   "operatorWebsite": "https://bicestermotion.com/fly",
   "additionalSource": "https://bicestermotion.com/contact",
   "checkedDate": "2026-12-27"
 },
 "PRIVATE-EGKL": {
   "sourceType": "operator",
   "operator": "Deanland Airfield Partnership and Deanland Airfield LLP",
   "description": "Private unlicensed light aviation site near Ripe.",
   "address": "Ripe Lane, Ripe, East Sussex BN8 6AR",
   "publishedAccess": "Private unlicensed field; operator offers online PPR.",
   "facilities": "Hangarage, parking, flight training and published local taxi contacts.",
   "operatorWebsite": "https://www.deanland-airfield.co.uk/",
   "additionalSource": "https://www.deanland-airfield.co.uk/contacts",
   "checkedDate": "2026-12-27"
 },
 "PRIVATE-EGMJ": {
   "sourceType": "operator",
   "operator": "Little Gransden Airfield",
   "description": "Grass airfield with flying and paramotoring clubs.",
   "address": "Fullers Hill, Little Gransden, Sandy SG19 3BP",
   "publishedAccess": "Strict prior permission policy.",
   "publishedRunway": "Grass · 810 m",
   "facilities": "Hangarage and outdoor parking enquiries; flying school.",
   "operatorWebsite": "https://littlegransdenflyingclub.co.uk/",
   "additionalSource": "https://littlegransdenflyingclub.co.uk/index.php/contact/",
   "checkedDate": "2026-12-27"
 },
 "PRIVATE-EGPJ": {
   "sourceType": "operator",
   "operator": "Fife Airport",
   "description": "Regional general aviation airport near Glenrothes.",
   "address": "Fife Airport, Glenrothes KY6 2SL",
   "publishedAccess": "PPR; commercial operations require separate written permission. Visiting-aircraft cost-sharing prohibited.",
   "contactEmail": "ops@fifeairport.com",
   "contactPhone": "0800 0903787",
   "facilities": "Café, outside parking, hangar enquiries.",
   "fuel": "AVGAS 100LL listed; arrange service in advance.",
   "operatorWebsite": "https://www.fifeairport.com/airfieldinfo-copy",
   "additionalSource": "https://www.fifeairport.com/",
   "checkedDate": "2026-12-27"
 },
 "PRIVATE-EGTD": {
   "sourceType": "operator",
   "operator": "Dunsfold Airport Ltd",
   "description": "Private unlicensed aerodrome near Cranleigh, with aviation maintenance and aircraft storage.",
   "address": "Dunsfold Park, Canada Avenue, Cranleigh, Surrey GU6 8TB",
   "publishedAccess": "Strict PPR.",
   "publishedRunway": "Asphalt (operator publishes directional declared distances separately).",
   "contactPhone": "01483 200 900",
   "facilities": "Aircraft maintenance, storage, hangarage and apron parking.",
   "operatorWebsite": "https://www.dunsfoldpark.com/?catid=0&id=10",
   "additionalSource": "https://www.dunsfoldpark.com/aviation.html",
   "checkedDate": "2026-12-27"
 },
 "PRIVATE-EGTW": {
   "sourceType": "operator",
   "operator": "Oaksey Park Airfield",
   "description": "General aviation airfield near Oaksey, Wiltshire.",
   "publishedAccess": "PPR strongly recommended; road visitors by arrangement only.",
   "roadVisit": "No road visits unless prearranged.",
   "roadRestricted": true,
   "contactEmail": "oakseyops@gmail.com",
   "contactPhone": "01666 577130",
   "facilities": "Clubhouse; operator lists fuel and landing charges.",
   "fuel": "AVGAS 100LL, UL94 and Jet A1 listed by operator; confirm stock.",
   "operatorWebsite": "https://www.oakseyparkairfield.co.uk/",
   "additionalSource": "https://www.oakseyparkairfield.co.uk/pilot-information",
   "checkedDate": "2026-12-27"
 },
 "PRIVATE-KERNAN": {
   "sourceType": "operator",
   "operator": "Kernan Valley Flying Club",
   "description": "Flying club and training airfield near Tandragee, County Armagh.",
   "address": "56 Mullahead Road, Tandragee, BT62 2LA",
   "publishedAccess": "Contact club for permission and visitor information.",
   "contactEmail": "hello@kernanvalleyflyingclub.org",
   "facilities": "Clubhouse, designated visitor and accessible parking.",
   "roadVisit": "Club welcomes ground visitors during opening hours; follow club instructions.",
   "roadDestination": "Kernan Valley Flying Club, 56 Mullahead Road, Tandragee BT62 2LA, United Kingdom",
   "operatorWebsite": "https://www.kernanvalleyflyingclub.org/contact-us",
   "additionalSource": "https://www.kernanvalleyflyingclub.org/for-pilots/airfield-information",
   "checkedDate": "2026-12-27"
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
 },

 'OA-29679': {
  operator:'Bagby Airfield (Bagby Thirsk)',
  address:'Bagby Airfield, Bagby, Thirsk, North Yorkshire, YO7 2PH',
  publishedAccess:'PPR required for all non-resident aircraft at all times (planning-related); the airfield operates under strict planning conditions — movement limits per day/week/month/year, noise-certificate thresholds for all aircraft, visitor hours narrower than based-aircraft hours, weekend/public-holiday helicopter restrictions, and limits on circuits and touch-and-goes. Check the planning-constraints page before every visit.',
  publishedFuel:'Avgas 100LL, Jet A-1 and UL91 via automated credit-card self-service (operator fuel page; prices shown there date from 2021 — confirm current rates)',
  contactPhone:'01845 597385 · mobile 07484 540176',
  contactEmail:'operations@bagbyairfield.com',
  operatorWebsite:'https://bagby.aero/contact-us',
  additionalSource:'https://bagby.aero/planning-constraints',
  checkedDate:'2026-12-27'
 },
 'OA-29186': {
  operator:'Beccles Aerodrome',
  address:'Beccles Aerodrome, Brock Road, Ellough, Beccles, Suffolk, NR34 7PJ',
  publishedAccess:'PPR required — book via the online form or phone; Beccles Radio 120.38 contacted ~10 min out; downwind joins preferred; non-radio aircraft only by special arrangement; parachuting drop zone — observe the five-minute rule; grass apron may be unavailable to heavier aircraft in prolonged wet weather',
  publishedFees:'£12.50 microlight/paramotor/gyro/fixed-wing · £20 helicopter · commercial movements higher (per the airfield fee listing); PPR gets 10% off at the on-site café; pay at the Virage Helicopter Academy office on arrival',
  publishedFacilities:'Hard runway with grass extension; hangarage available (per published airfield data); flight training on site (aeroplane, helicopter, gyroplane, microlight)',
  contactPhone:'07795 950106 · 447920067285',
  operatorWebsite:'https://www.becclesaerodrome.co.uk/ppr',
  additionalSource:'https://airfieldfees.co.uk/airfields/beccles/',
  checkedDate:'2026-12-27'
 },
 'OA-2439': {
  operator:'Carlisle Lake District Airport',
  address:'The Terminal, Aviation Way, Carlisle, Cumbria, CA6 4NZ',
  publishedAccess:'PPR mandatory for all aircraft and visitors — online PPR form, acknowledged and confirmed by operations; designated customs and excise airport (customs by arrangement); no commercial passenger flights',
  publishedFuel:'Avgas 100LL, Jet A-1 and F-34 available on request (prices not published — confirm with operations)',
  publishedOpening:'Open daily 09:00–17:00 local; landings outside these hours by arrangement',
  publishedFacilities:'Limited hangar space for visiting aircraft (prior arrangement only, per published AIP data); maintenance organisation on site; GA lounge and café in the terminal',
  contactPhone:'01228 573641',
  contactEmail:'operations@carlisleairport.co.uk',
  operatorWebsite:'https://carlisleairport.co.uk/ppr-form/',
  additionalSource:'https://www.aurora.nats.co.uk/htmlAIP/Publications/2023-12-28-AIRAC/html/eAIP/EG-AD-2.EGNC-en-GB.html',
  checkedDate:'2026-12-27'
 },
 'OA-307576': {
  operator:'Hinton-in-the-Hedges Airfield (Hinton Skydiving Centre)',
  publishedAccess:'PPR via the online form — permission considered granted once submitted; unlicensed airfield (unlicensed rules apply); Hinton Traffic 119.45 is a traffic-only frequency (blind calls, no reply expected); strictly no overhead or crosswind joins; no circuit training; very busy with parachuting from 12,000 ft and gliding; visitors asked to delay or seek advice if unfamiliar with the airspace; conditions can be checked by phone but the centre cannot give definitive permission advice',
  publishedRunway:'Asphalt 06/24 · 700 × 18 m for visiting aircraft; two further hard runways not suitable for landing or take-off',
  contactPhone:'01295 811235 · conditions 01295 812 300',
  contactEmail:'info@hintonairfield.co.uk',
  operatorWebsite:'https://www.holdcroftaviation.co.uk/ppr',
  additionalSource:'https://www.hintonairfield.co.uk/',
  checkedDate:'2026-12-27'
 },
 'OA-307401': {
  operator:'GS Aviation (Europe) Ltd (Clench Common Airfield)',
  address:'Clench Common Airfield, Marlborough, Wiltshire, SN8 4NZ',
  publishedAccess:'PPR before visiting on 01672 515535; Clench Radio 119.305 (Air/Ground) contacted 5 nm out; overhead join at 1,500 ft QFE, circuit height 500 ft; overhead departure staying at 1,000 ft QFE until clear; avoid the restricted areas north and west of the airfield; grass surface uneven in places',
  publishedFees:'£5.00 landing fee',
  publishedOpening:'Monday–Saturday 08:00–20:00; Sunday and bank holidays 10:00–19:00; no aircraft movements outside these hours',
  contactPhone:'01672 515535',
  contactEmail:'info@gsaviation.co.uk',
  operatorWebsite:'https://www.gsaviation.co.uk/joinsdepartures/',
  additionalSource:'https://www.gsaviation.co.uk/airfield-information/',
  checkedDate:'2026-12-27'
 }
};
