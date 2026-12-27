# FlyPool — Source of Truth

**Version:** 1.1 | **Baseline:** 25 December 2026  
**Preferred product name:** FlyPool (legacy implementation name: SkyPool)  
**Tagline:** Fly local. Fly direct. Fly together.  
**Active release:** 0.2.0 — interest-only prototype  
**Status:** Not publicly deployed; no actual bookings, operators, paid passengers or dispatched flights.

This document is the central product specification and decision record for FlyPool. It is authoritative for development priorities, intended behaviour, evidence standards and launch gating. Existing code and test results establish implementation reality, not proof that the business is approved or operational. Legal, regulatory and provider requirements must be rechecked with relevant authorities and qualified advisers before launch.

## 1. Vision

Build a UK regional point-to-point travel marketplace where people register demand for a direct flight rather than relying on fixed airline routes. Pool compatible travellers to use small aircraft from regional airports, creating a demand-led alternative to long rail, coach or car journeys.

The marketplace connects passengers with appropriately authorised commercial operators; FlyPool does not present private owners as an air carrier. The operator retains responsibility for actual aircraft, crew, capacity, airport suitability, approved operations, flight planning and safety.

### Confirmed product decisions

| Decision | Requirement |
|---|---|
| Brand | FlyPool preferred and applied to Vite web presentation; retain existing SkyPool internal package and data identifiers until a controlled rename. Brand/domain clearance pending. |
| Geography | UK domestic regional journeys first. Research data may cover GB only; Northern Ireland requires supplementary sources. |
| Aircraft | Fixed-wing aircraft with at most 12 approved passenger seats, excluding crew. Actual operational capacity may be lower. |
| Journey | Local direct flight, one-way or return, selected date and flexible or fixed time window. |
| Pooling | Aim to fill the operator-approved sellable seats before a flight proceeds. The operator may lower the offered capacity for operational reasons; a filled pool is not a confirmed flight. |
| Launch | Register interest first, then match demand and verified supply. Do not enable bookings or payments at launch. |
| Data integrity | Empty inventory is preferable to fictional aircraft, fake routes, fabricated fares, or unconfirmed availability. |
| Platforms | Flutter/Dart native mobile app, Vite web client, shared Firebase backend. |
| Identity | Government ID, e.g. passport/driving licence, before actual booking; use a specialist hosted identity provider rather than storing images. |
| Payments | Prefer Stripe hosted payment interfaces; platform should not store card information. Production merchant/payout structure not decided. |

### Non-goals for Phase 1
Flight dispatch, instant private-pilot ride matching, distributed aircraft tracking, commercial cost-sharing with private pilots, taking deposits, live reservations, identity-document collection, carrying passengers or promising a schedule/fare.

## 2. Business and regulatory model

FlyPool proposes a demand aggregation and booking intermediary model. The precise contracting party, operator and platform obligations, commissions, fees, passenger rights, refunds, insurance and regulatory approvals are open legal/business decisions.

CAA guidance treats paid air taxi/charter flights as commercial air transport and requires the operator to hold the appropriate certificate, licences and insurance. Aircraft ownership, a private pilot licence, club membership or G-INFO registration alone is not approval to carry paying passengers. Private cost-sharing is a separate, limited regulatory category (up to six occupants including pilot under CAA guidance, direct costs and no pilot profit); it is not a shortcut for the planned 12-passenger commercial pooling service. References: [CAA charter and air taxi](https://www.caa.co.uk/air-passengers/about-your-trip/charters-and-air-taxi-flights/), [CAA cost-sharing flights](https://www.caa.co.uk/general-aviation/aircraft-ownership-and-maintenance/cost-sharing-flights).

Before any flight is offered, independently establish:
- Legal operator identity and operating permissions (including relevant AOC/operating licence, aircraft and route scope).
- Appropriate insurance, aircraft airworthiness/registration, approved configuration and actual sellable seats.
- Crew and operational capability, suitable departure/destination aerodromes, operating hours, runway/payload, baggage, accessibility and operational constraints.
- Actual date/window availability, location/repositioning, airport fees and operator-issued quote/expiry.
- Agreed commercial/consumer obligations, cancellations, disruption, refunds, complaints, boarding and dispatch.

No public user registration can self-approve an aircraft. Any real inventory needs operator verification and controlled admin ingestion.

## 3. Phase 1 user experience — implemented prototype

### Passenger
1. Select departure and destination from the aerodrome catalogue; exclude invalid same-airport journeys.
2. Select outbound date and travel window; optionally return date/window.
3. Enter 1–4 travellers (current form limit, not aircraft capacity), email and explicit permission for journey-related contact.
4. Submit an expression of interest, not a reservation. Review or withdraw from the same session or linked account.
5. If an opportunity emerges, the team may contact the passenger manually following approved contact procedures. No automated email or notifications yet.

Guest email is self-reported and unverified. Optional guest-account linking supports durable identity when Firebase is configured. A different sign-in identity cannot automatically access a previous guest's records. A support-based withdrawal path must be created.

### Aircraft owner / operator
1. Register aircraft registration mark, type, declared passenger capacity (1–12), home/current airport, availability range, allowed weekdays/windows, optional target destination, optional ground facilities (overnight stay, hangarage, toilets, PPR, refuelling, free-text notes) and contact/permission.
2. Enter operator name/AOC details if applicable.
3. Update or withdraw the private lead; all registrations remain pending verification.
4. View compatible anonymous route demand for their own aircraft only. A compatible result is not a flight offer or live availability.

The reported airport is a timestamped self-declaration. Do not call it live GPS/ADS-B or infer current aircraft position from registration.

### Administration
Restricted to verified Firebase account with an admin claim. Review demand by direction/date/time window, ranked corridors, candidate owners/aircraft and data quality. Local preview only sees locally entered data. Production staff access, audit records, exports and deletion workflows still require implementation/review.

## 4. Matching and pooling semantics

Implemented in the interest prototype:
- Group directional route/date requests, deduplicate repeat email/route/date by latest record.
- Exact four-hour and flexible demand are separate. Flexible seats count once in total demand. A flexible passenger may appear in several alternative candidate windows; those results must not be summed.
- Rank corridors by interested passenger-legs across dates rather than unique people.
- Match available day/date/window, current or home airport (repositioning must be checked), optional destination and declared seats.
- Show the compatible window with most demand and whether declared demand reaches capacity.
- Owner views require at least three distinct contact emails in a compatible window. Self-reported emails are not proof of separate or authentic people. No passenger names or email addresses appear in owner results.
- Global scans are capped at 5,000 records per collection and flag incompleteness; replace with incremental indexed aggregates before scale.

Future commercial sequence (proposed, not implemented live):
```text
Interest -> compatible demand -> verified operator quote -> proposed offer
-> individual identity checks -> time-limited provisional reservations
-> sellable pool filled and operator approval -> hosted payment window
-> full payment and final operational clearance -> booking confirmation / dispatch
```

A failed payment, cancellation, quote expiry, weather or unfit aircraft must not create an overbooked or unsafe departure. Reallocate or cancel fairly, notify passengers, refund as required. Return journeys need both legs viable; the prototype already contains atomic return-reservation and approval checks but a full production journey lifecycle is outstanding.

## 5. Architecture and implementation

| System | Current responsibility |
|---|---|
| Vite web | Responsive interest interface, account linkage, staff dashboard. Local preview uses localStorage. |
| Flutter | Mobile interest interface and optional account. Local preview uses session memory. Native hosts generated by bootstrap. |
| Firebase Auth | Guest and linked email/password accounts; verified email/admin claims for staff. |
| Cloud Functions | Validations and private writes, demand aggregation, matching, withdrawal. Node.js 22; europe-west2. |
| Firestore | User/owner-private interest data, restricted future flight/bookings/identity records. |
| SQLite / CSV / JSON | Offline operational research leads and demand-source catalogue, not live marketplace data. |
| Stripe Identity | Optional hosted passport/driving licence verification adapter. Disabled in Phase 1; provider calls not tested. |
| Stripe Checkout | Hosted sandbox-only GBP payment adapter, server price and ownership checks, signed webhook. Disabled in Phase 1; live keys and live events rejected. |

Firestore collections in the existing prototype:

| Collection | Intended data / access |
|---|---|
| interests/{uid_requestId} | Route/date/windows (single leg, or one leg per selected origin/destination pair when several airports are chosen), travellers, self-reported email, permission, status, timestamps; owner-private. |
| aircraftInterests/{uid_registration} | Declared registration/model/seats, airports, optional maxRangeKm (50–2000 km, filters matched routes by great-circle leg distance), optional ground facilities (overnightParking, hangarage, toilets, ppr, refuelling enum, groundNotes ≤200 chars), availability, permission, verification status; owner-private. |
| flights/{route_date_window} | Future verified offers only; authenticated read, server/admin writes. Empty by design. |
| bookings/{uid_requestId} | Future reservations, selected legs, fare and payment metadata; owner-private. |
| identities/{uid} | Future verification status and provider references; server-only. |
| messages/{auto-id} | Public contact form submissions (name, email, subject, message, consent, optional uid); written only via registerContact callable, no client read/write. |

Phase 1 allowlist: registerInterest, registerAircraftInterest, ownerMatches, demandDashboard, withdrawInterest, withdrawAircraftInterest, registerContact. Keep LAUNCH_MODE=interest. Deploy only allowlisted callables and relevant rules to staging. See the existing LAUNCH.md for exact commands. Public hosting and live booking require explicit approval.

Future private admin research collections (proposed): outreachOperators, outreachNetworks, outreachAirports, outreachEmailContacts, travelDemandSources, routeDemandObservations. They are not deployed; keep all organisational contact data, consent/suppression and outreach history separate from public route aggregates. Use controlled merge imports that preserve status fields; never overwrite an opt-out with seed defaults.

## 6. Data inventory and provenance

All counts below are confirmed against the local expanded SQLite database or existing prototype catalogue on 25 December 2026.

| Table / dataset | Records | Meaning |
|---|---:|---|
| email_contacts | 143 | Unique published organisational or role email addresses; 63 original + 80 additional |
| airports | 114 | CAA snapshot: 41 certificated and 73 permanently licensed entries |
| selectable app airports | 110 | Four known heliports omitted; not all are confirmed suitable |
| operators | 18 | Initial CAA AOC-list leads (3 Dec 2026 snapshot) |
| aviation_networks | 8 | Initial association/flying school contacts |
| travel_demand_sources | 8 | Dataset references and limitations, not observations |
| route_demand_observations | 0 | Prepared schema; import not performed |
| registered_aircraft | 0 | No verified or declared inventory in research seed |
| passenger_interest | 0 | No genuine passenger records in research seed |
| pilot_owner_interest | 0 | No genuine owner records in research seed |
| outreach_history | 0 | No outreach sent |
| suppression | 0 | Empty initial list, not a statement of permission |

These sets overlap; they are not additive unique organisations. The prototype maps only 13 aerodromes with coordinates; 110 directory choices are not 110 approved commercial destinations.

### Operator and airport sources

- [CAA certificated aerodromes](https://www.caa.co.uk/commercial-industry/aerodromes/aerodrome-licences/certificates/uk-certificated-aerodromes/)
- [CAA permanent aerodrome licences](https://www.caa.co.uk/data-and-analysis/approved-persons-and-organisations/approved-organisations/aerodrome-licences/)
- [CAA AOC holders directory](https://www.caa.co.uk/data-and-analysis/approved-persons-and-organisations/approved-organisations/holders-of-air-operator-certificates/)
- [CAA AOC holders snapshot, 3 December 2026](https://www.caa.co.uk/media/mzvmlxgk/20261203-aoc-holders-list.pdf)
- [G-INFO search](https://www.caa.co.uk/aircraft-register/g-info/search-g-info/)
- [G-INFO download](https://www.caa.co.uk/aircraft-register/g-info/g-info-download/) — CAA describes over 18,000 UK-registered aircraft, with technical/ownership details available through a monthly paid product. Not acquired or imported. It is not a live hire inventory; respect licensing and privacy. Do not build a private-owner mailing list from personal details.
- [AOPA UK schools/clubs](https://www.aopa.co.uk/classifieds/aopa-uk-flying-schools-and-clubs), [LAA clubs](https://www.laa.uk.com/clubsandstruts), [BBGA member companies](https://bbga.aero/bbga-member-companies/) — recruitment/referral networks, not automatically commercial suppliers.
- [Avinode API](https://avinode.com/api/) — possible commercial fleet integration, subject to contract, coverage and economics; not connected.

Potential aircraft type examples: Tecnam P2012, Britten-Norman Islander, Pilatus PC-12, Beech King Air, Piper PA31/34, Diamond DA62 and Partenavia P68. These are type candidates, not individual available aircraft. Seat capacity and operating approval must be checked for each configuration.

### Email outreach dataset

The latest master = FlyPool-expanded-database.zip; export = FlyPool-email-contacts-expanded.csv. The email table has organisation, category, region, email, source URL, review date, source kind, existing lead ID, status, permission-review flag, commercial-eligibility flag, opt-out and notes.

| Category | Emails |
|---|---:|
| Airport | 29 |
| Flying club | 30 |
| Flight school | 27 |
| Aircraft maintenance | 14 |
| Aircraft operator | 13 |
| Aircraft management | 7 |
| Aircraft sales | 4 |
| Owner association | 6 |
| Owner group | 3 |
| Other associations | 6 |
| Broker | 3 |
| Aviation charity | 1 |
| Total | 143 |

Published mailboxes are research leads only; do not interpret public publication as consent. Avoid ATC, safety, emergency and operational mailboxes for marketing; verify purpose and company status. Do not infer personal addresses or use private-owner/pilot lists for unsolicited campaigns. Respect consent, applicable lawful basis, opt-outs, PECR/UK GDPR, and suppression. ICO guidance distinguishes corporate subscribers from sole traders and some unincorporated organisations; see [ICO B2B marketing](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/business-to-business-marketing/). No emails have been sent or deliverability confirmed.

Proposed outreach workflow: verify lead/source and recipient type -> assess permitted contact route -> send reviewed interest invitation where appropriate -> log response/opt-out -> invite organisation to distribute opt-in link to members -> verify returned registrations. Staff must not obtain club member databases without appropriate lawful arrangements.

## 7. Travel demand research and Route Opportunity Index

No public comprehensive list of identifiable frequent flyers with contact details has been located. Airline loyalty data is private. Use public aggregate travel statistics, research partnerships and independent opt-in registration instead.

| Priority | Source | Data use and limitations |
|---|---|---|
| 1 | [ORR Origin-Destination Matrix 2025–26](https://raildata.org.uk/dataProduct/P-4b52b4bc-d0fb-46fb-9651-8c76f909a983/overview) | Estimated mainline rail journeys between station pairs, GB; free OGL3 subscription via marketplace; excludes ticketless/non-mainline journeys. |
| 2 | [ORR station and regional usage](https://dataportal.orr.gov.uk/statistics/usage/regional-rail-usage/) | Regional trips, busiest flows, station entries/exits/interchanges; not unique passengers. |
| 3 | [CAA 2025 annual airport traffic](https://www.caa.co.uk/data-and-analysis/uk-aviation-market/airports/uk-airport-data/uk-airport-data-2025/annual-2025/) | Domestic route passenger counts, table 12.2; avoid double count from reporting-airport table 12.3. Attribute and respect CAA onward-sale restrictions. |
| 4 | [Coach open data](https://data.bus-data.dft.gov.uk/coach/download) | Scheduled route/stop/service frequency only; not passenger counts. Verify coverage/licence. |
| 5 | [National Travel Survey time patterns](https://www.gov.uk/government/statistical-data-sets/nts05-trips) | Hour/day/month/purpose/mode patterns from England-resident survey of GB trips; not UK-wide exact counts. |
| 6 | [CAA Departing Passenger Survey bespoke data](https://www.caa.co.uk/data-and-analysis/uk-aviation-market/consumer-research/departing-passenger-survey/detailed-survey-results/) | Surveyed airport/passenger characteristics; tailored extracts subject to quotation and terms. Public summaries available. |
| 7 | [Survey-calibrated England/Wales OD matrices](https://zenodo.org/records/22546252) | Modelled trips between MSOAs by mode, reference Sep 2024–Sep 2025; check licence, volume, assumptions. |
| 8 | [Great Britain domestic tourism survey](https://www.visitbritain.org/media/4438/download) | Regional leisure/day/overnight demand indicators; survey estimates not exact route flows. |

All eight catalogued; none imported into route_demand_observations. Do not claim an existing demand heatmap, volumes or confirmed popular routes yet.

### Proposed analysis pipeline
1. Obtain ORR ODM and data dictionary; catalogue release, licence, date, checksum and coverage.
2. Import validated rows into route_demand_observations with source_id, origin_area, destination_area, mode, dates, metric_type, metric_value, units, geography_version, provenance and estimation_note.
3. Resolve station/area geography and join to independently verified regional airport catchments. Account for road transfer to/from the airport instead of assuming nearest airport is always ideal.
4. Compare door-to-door rail, coach, car and air time using actual timetables/transfer estimates; include realistic airport check-in, boarding and weather allowances.
5. Calculate route attractiveness using historic trip volume, travel time saved, current service availability, price sensitivity, actual opt-in demand, verified supply and bidirectional/return potential. Treat historic trips as an opportunity proxy, not bookings.
6. Keep count types separate: air passengers, rail journeys, coach departures, survey/modelled trips and FlyPool opt-in seats cannot be added as interchangeable measures.
7. Design an auditable opportunity index with documented weightings and missing-data handling; test for sensitivity and separate confidence/operational eligibility from score.
8. Generate research-only route heatmap and ranked corridors, distinguishing historical evidence, modelled proxy and current first-party interest. No route should become a bookable offer from a score.

Initial route hypotheses (not validated): Brighton City–Newcastle, Exeter–Manchester, Bournemouth–Edinburgh, Gloucestershire–Newquay, Norwich–Cardiff and Southampton–Liverpool. Verify airport access, geography, historical evidence and operator economics before ranking. No estimates have been invented.

## 8. Future identity, payment and flight confirmation

- Interest only: no government ID or payment details needed. Contact permission is specific to the requested journey/aircraft follow-up, not blanket marketing.
- Booking: verify individual traveller identity using an approved provider and appropriate boarding checks; define age/minor/guardian, multi-person, accessibility, alternative verification and account recovery flows. The existing prototype only allows one verified booking traveller per account; group interest is 1–4.
- Stripe Identity hosted adapter stores provider/session/status/live-mode metadata rather than raw document images or passport numbers. Sandbox results cannot authorise live booking. Document verification alone does not prove holder identity; review necessary liveness/manual checks.
- Stripe Checkout sandbox adapter never requests or stores card number/CVV; future booking uses verified server quotation, stable idempotency key and signed webhook. Live keys/events rejected by current implementation.
- Review Stripe Connect or appropriate alternative only after operator and merchant-of-record arrangements are agreed. No real payouts, transaction fees or platform commission model have been approved.
- Do not charge or hold money indefinitely while filling a pool. Future time-limited checkout after required occupancy/operator approval, with a complete payment deadline, expiry, seat release, refund, chargeback, return and payout policy.
- No dispatch or airline-like confirmation until all requirements are met: actual paid and verified travellers, operator final approval, flight safety conditions, applicable permissions. An operator-approved full pool without payment is not confirmed carriage.

Provider references recorded in prototype: [Stripe Identity](https://stripe.com/gb/identity), [Stripe Checkout](https://docs.stripe.com/payments/checkout), [Stripe Connect](https://docs.stripe.com/connect/charges), [Yoti alternative](https://developers.yoti.com/identity-verification/overview). Product availability and implementation details must be revalidated before production; no provider configuration has been tested.

## 9. Privacy, security, accessibility

- Appropriate transparent privacy notice and identified controller, purpose-specific permission records and documented lawful basis; retention/deletion/withdrawal and subject-rights procedures.
- Separate personal account identities and owner submissions from public demand aggregates; do not expose emails, private owner lead details or identity data to other users.
- Minimise PII. Provider-hosted document and payment capture; no card or ID image storage in the app.
- Keep credentials and provider secrets in secure administrative/secret storage. Least privilege custom claims, verified staff, deny default Firestore rules, separate staging project, access logs and revocation.
- Implement email verification, anti-abuse controls, rate limits and App Check/CAPTCHA as appropriate, monitoring and request throttling before launch; prevent fake/duplicate interest.
- Verify security rules and functions via emulator and staging, account linking, withdrawal and admin authorization. Do not rely solely on client validation.
- Review accessibility, mobile layouts, error states, touch controls, screen reader, keyboard navigation, date/time input and UK timezone.

## 10. Project state and evidence

| Area | State on 25 Dec 2026 |
|---|---|
| Vite interface and static build | Implemented, recorded build passed |
| Flutter source | Implemented draft; SDK compile/device testing outstanding |
| Interest aggregation and owner matching | Implemented and automated tests passed |
| Web admin dashboard | Implemented local/guarded backend; no live staging check |
| Airport directory | 114 real CAA entries; 110 options; only 13 mapped |
| Research outreach directory | 143 unique email records; SQLite integrity check passed |
| Operator and owner verification | Workflow design only; no verified supply |
| Travel data | 8 references, zero imported observations |
| Firebase project | Not configured or deployed |
| Stripe integrations | Disabled in Phase 1; no live calls, no live checkout/payouts |
| Automated testing | 12 recorded Node/DOM tests passing, Vite 6.4.6 build succeeded |
| Actual browser visual QA | Not verified in previous authoring environment |
| Flutter native, Firebase emulator/staging, physical devices | Outstanding |
| Public website, emails, actual passenger/aircraft registrations | None published/sent/confirmed |

Evidence locations: skypool/LAUNCH.md, skypool/test/test-results.txt, skypool/firestore.rules, skypool/functions/index.mjs, skypool/data/SOURCES.md, flypool-expanded/flypool-outreach.sqlite. Earlier technical README records 11 tests; the later test-results.txt and LAUNCH.md record 12 and take precedence. No fresh full software test run was performed for this document update.

## 11. Roadmap and acceptance criteria

This is a suggested sequence, not a committed date schedule. Timing depends on business decisions, data availability, regulatory advice, development effort and recruitment.

| Stage | Work | Exit gate |
|---|---|---|
| 0 — Consolidate | Confirm brand/domain, business owner, repository, documentation, staging, data sources | Clear source of truth, ownership, launch scope and no invented evidence |
| 1 — Interest pilot | Rename safely, configure staging Auth/Firestore, improve mobile, verified email, privacy/consent, owner registration and admin, security tests | Interest-only service verified on web and Flutter; no booking/payment possible |
| 2 — Demand intelligence | Import ORR OD; airport coordinates/catchments; CAA air, coach schedules and tourism research; build route heatmap | Attributed data with coverage, time periods, provenance and quality tests; no fake demand |
| 3 — Recruitment | Review outreach leads, send permitted invitation, recruit operators, collect passenger opt-ins | Genuine independently contactable users, confirmed operator interest and route quotes |
| 4 — Controlled commercial pilot | Verification/admin workflow, quote validity, seat pool, ID, payment orchestration, returns/refunds/disruption | Documented compliance, commercial approval, sandbox/staging tests, operator readiness, security review |
| 5 — Live marketplace | Limited confirmed routes and verified operators, real payment/dispatch, support and monitoring | Explicit go-live approval after all applicable operational and legal requirements are satisfied |
| 6 — Expand | More UK airports/regions, route scheduling, operator partnerships, scale and analytics | Measured service viability, reliability and repeat demand |

Recommended next work: Phase 1 staging + remaining internal brand rename and rail ODM import pipeline in parallel; prioritise a few evidence-backed corridors before a nationwide marketing launch.

### Metrics to track (proposed, not achieved)
Unique verified interested contacts, route/date/window seat interest, flexible demand, repeat demand, return/bidirectional balance, opt-in conversion, verified operators, actual quoted viable routes, per-seat economics, full-pool conversion, payment failure/refund rate, cancellation rate, time saved and repeat booking. Always label the metric denominator and period. Do not confuse 143 outreach addresses with 143 onboarded owners.

## 12. Open decisions and project governance

- Brand/domain/trademark and owning company/controller identity.
- Regional launch geography, airport shortlist and target passengers.
- Legal marketplace model, licensed operator contracting, responsibilities, pricing/commission and risk.
- Full seat threshold vs operator-approved sellable capacity, offer expiry, cancellation and return rules.
- Contact verification, alerts, support and retention policy.
- Firebase project, billing, security and data location; web hosting/domain; mobile signing and release.
- Approved data licence/access for rail, CAA, coach, mobility and aircraft register.
- Whether to contract commercial inventory API or rely on verified operator self-registration.
- Competition analysis and customer pricing validation (not treated as proven in this spec).
- Regulatory sign-off, operator verification, insurance, boarding checks, payment/refund terms, monitoring and go-live authority.

When a decision changes, update this file and record date, decision, reason and owner; update README, code, tests and schema/API documentation as applicable. When source data changes, retain date/version and provenance, validate counts and preserve consent/status. Do not silently turn suggestions into confirmed requirements.

### Change log

| Date | Version | Change |
|---|---|---|
| 25 Dec 2026 | 1.0 | Consolidated existing interest prototype, 143-email research database, travel demand catalogue and confirmed user decisions; documented test status, outstanding work and commercial launch gates. |
| 25 Dec 2026 | 1.1 | Vite presentation branding and graphic interest-launch campaign created; animated logo, web icons and social metadata; build/tests passed. No deployment. |

### Brand and campaign implementation

- Web identity: evergreen #10353C, mint #BDF5C8, light #EAF3E7 and green #167557; symbolic route and aircraft mark. The Vite web header displays the new brand and one-shot animated SVG with reduced-motion support. Flutter/internal identifiers are not migrated.
- Campaign: four concepts, each in square 1080×1080, story 1080×1920 and landscape 1200×630 formats; 12 JPEGs and 12 editable SVGs. Graphic-only, no illustrative or real aircraft photo. Four-second silent logo reveal; marketing review gallery and suggested captions. All advertise interest, not flights/availability, fares or bookings.
- Website: static SVG and raster icons plus ICO, Apple touch icon, web manifest, Open Graph and Twitter card metadata; configure the final HTTPS URL via `FLYPOOL_PUBLIC_URL`. This does not establish a live site or an offline-installable PWA.
- Verified: 12 existing automated tests passed; Vite production build, configured absolute metadata and local build passed. Ads visually inspected as raster outputs. Interactive browser visual QA and public crawler/preview checks remain unverified because the browser executable and public domain are unavailable.
- Launch dependencies remain unchanged: brand/domain clearance, configured staging, consent/privacy review, verified participants and regulatory gates. No uploads to social networks, paid campaign, or public deployment.

## Airfield directory research phase (progressive, 904 airstrip records)

- Goal: progressively enrich every directory record with operator-published information —
  operator name, published address and passenger entrance, contact email/phone, published
  access restrictions for visiting powered aircraft, facilities (overnight parking, hangarage,
  toilets), fuel, landing fees and opening arrangements, flying clubs and based aircraft,
  nearby transport/accommodation — WITHOUT marking unconfirmed sites as approved for
  passenger journeys.
- Data lives in `web/src/airstrip-operator-details.mjs` (one curated entry per airfield, keyed
  by airstrip-candidate id `OA-*` or CAA catalog id). Runway/elevation reference data is the
  generated snapshot in `web/src/airstrip-details-data.mjs` (OurAirports + runways sources).
- Rules: record only what the operator publishes; every entry carries `operatorWebsite`
  and/or `additionalSource` plus `checkedDate`; absent fields mean *not yet researched*, never
  *not offered*; historical OurAirports data is labelled "historical reference" and rendered
  separately from operator-published facts; every researched airfield detail panel states that
  no passenger service is confirmed and FlyPool availability is informational only.
- Researched so far (checked 2026-12-27): Swanborough Farm (OA-320853), Turweston (OA-2396),
  North Weald (OA-2478), Sywell (OA-29109), Popham (OA-29147), Compton Abbas (EGHA), Sleap (EGCV).
  Remaining records are shown with an explicit "operator research not yet carried out" notice.
- Directory search matches operator names and published addresses; Google Maps and Waze links
  appear for researched visitor destinations where appropriate.
