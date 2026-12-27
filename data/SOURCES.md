# Airport and operator discovery sources

Snapshot date: 25 December 2026.

The CSV records the 114 entries in these two UK Civil Aviation Authority lists (41 certificated and 73 permanent licences), normalized to plain names and ICAO codes:
- UK certificated aerodromes: https://www.caa.co.uk/commercial-industry/aerodromes/aerodrome-licences/certificates/uk-certificated-aerodromes/
- Permanent aerodrome licences: https://www.caa.co.uk/data-and-analysis/approved-persons-and-organisations/approved-organisations/aerodrome-licences/

This is not a list of every private or unlicensed landing site, and regulatory listing does not imply suitability for commercial fixed-wing passenger transport. The client excludes London Heliport, Penzance, Portland and Tresco as known heliports; other restrictions require verification. The app has no confirmed airport partners. The web airport directory enriches all 110 selectable records with public-domain OurAirports reference coordinates, location, size, elevation, IATA code where available, and listed website. Source: https://ourairports.com/data/ (airport CSV retrieved 26 December 2026, GitHub blob a783fc3ac1f56df9ae39433b56d7405e9beb5cbe). Matches are by CAA ICAO code or historical identifier, including EGDX / EGSY at St Athan and EGCM / EGXG for Leeds East. These are airport reference points, not road entrances, and listing does not confirm landing permissions or suitability. The Flutter/backend catalogue remains unchanged. The site uses name-based Google Maps and Waze destination links to help travellers find the appropriate entrance.

Aircraft/operator records must be verified against:
- UK AOC holders (operator and aircraft types): https://www.caa.co.uk/data-and-analysis/approved-persons-and-organisations/approved-organisations/holders-of-air-operator-certificates/
- UK G-INFO aircraft register (search by AOC holder/registration): https://www.caa.co.uk/aircraft-register/g-info/search-g-info/
- G-INFO downloadable product (subscription or one-off purchase): https://www.caa.co.uk/aircraft-register/g-info/g-info-download/
- Commercial air taxi regulation: https://www.caa.co.uk/air-passengers/about-your-trip/charters-and-air-taxi-flights/

None of these registers guarantees an aircraft is available or based at an airport today. Direct operator registration and verified quotes are the primary approach. Potential commercial fleet integrations include Avinode (membership/API agreement required; evaluate coverage of small regional aircraft): https://avinode.com/api/

Identity verification provider implemented as an optional adapter:
- Stripe Identity: https://stripe.com/gb/identity
- Session API: https://docs.stripe.com/api/identity/verification_sessions/create
- Verification checks: https://docs.stripe.com/identity/verification-checks?type=document
- Alternative UK provider: https://developers.yoti.com/identity-verification/overview
- UK GDPR data minimisation guidance: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-protection-principles/a-guide-to-the-data-protection-principles/data-minimisation/

Payment service sources:
- Stripe Checkout hosted interface: https://docs.stripe.com/payments/checkout
- Stripe Checkout fulfillment: https://docs.stripe.com/checkout/fulfillment
- Stripe Connect marketplace payment routes: https://docs.stripe.com/connect/charges
- Stripe authorization windows: https://docs.stripe.com/payments/place-a-hold-on-a-payment-method

## Airstrip enrichment (27 December 2026)

The existing 904-record additional directory remains the source of record IDs and permissions. Run `python3 scripts/enrich-uk-airstrips.py` from the project root after each base directory import (or provide `--airports` and `--runways` with local CSV paths). The generated `web/src/airstrip-details-data.mjs` contains a record for each stable ID, source hashes and coverage. Official documentation: https://ourairports.com/data/ and https://ourairports.com/help/data-dictionary.html. Matches use stable source ID with coordinate/region checks, or unique ICAO/name plus proximity for previously documented airfields. Missing values remain missing. Published runway entries are reference information, not a current operating status or safe landing assessment. No new permission, commercial approval or booking eligibility is inferred.

Operator research is maintained independently in `web/src/airstrip-operator-details.mjs`. Swanborough sources: https://swanboroughaeroclub.co.uk/about and https://www.ifordestate.com/airstrip.php (checked 27 December 2026). Published access policy does not grant permission. The uploader stores these two datasets inside each Firestore airstrip's importer-owned directory map, preserving independent admin fields.

### Individually researched batch 2 — 27 December 2026

The operator research module now includes source classification, publicly listed organisation contacts, access policy, facilities and source links. 33 records are individually researched: 15 operator sources, 3 based-organisation sources (not necessarily site operators), and 15 archive references. Archive descriptions are historical evidence only; they do not confirm present operating status. The source checked date is the research date, not a guarantee that the source itself is current. For conflicting published visitor instructions, retain the conservative restriction and link to the source. Do not display road directions to Oaksey Park without arrangements; explicitly published visitor destinations at Kent Gliding Centre and Kernan support named road routes with a visitor note. None of these records grants FlyPool journey eligibility. Individual source URLs are stored on the record and shown in the UI.
