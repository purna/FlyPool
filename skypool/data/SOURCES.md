# Airport and operator discovery sources

Snapshot date: 25 December 2026.

The CSV records the 114 entries in these two UK Civil Aviation Authority lists (41 certificated and 73 permanent licences), normalized to plain names and ICAO codes:
- UK certificated aerodromes: https://www.caa.co.uk/commercial-industry/aerodromes/aerodrome-licences/certificates/uk-certificated-aerodromes/
- Permanent aerodrome licences: https://www.caa.co.uk/data-and-analysis/approved-persons-and-organisations/approved-organisations/aerodrome-licences/

This is not a list of every private or unlicensed landing site, and regulatory listing does not imply suitability for commercial fixed-wing passenger transport. The client excludes London Heliport, Penzance, Portland and Tresco as known heliports; other restrictions require verification. The app has no confirmed airport partners. Coordinates are not available for all directory entries; only the 13 earlier mapped candidate airports have been plotted.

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
