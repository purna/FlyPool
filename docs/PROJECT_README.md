# FlyPool

**Fly local. Fly direct. Fly together.**

FlyPool is a proposed UK regional aviation marketplace that connects people wanting to travel between regional airports with appropriately authorised aircraft operators. The goal is to pool compatible journeys onto small aircraft with **up to 12 approved passenger seats**, making direct regional travel more practical.

**Current release: 0.2.0 interest-only prototype — 25 December 2026.**  
**Status: development; not a public booking or flight service.**

The current source code and earlier archives still use the working name **SkyPool**. FlyPool is the preferred product name; domain, trademark and company-name checks are outstanding. The Vite web interface now uses FlyPool branding. Flutter, Firebase/backend package names and existing stored data identifiers retain legacy SkyPool names until a controlled migration.

## Start here

Read [SOURCE_OF_TRUTH.md](SOURCE_OF_TRUTH.md) for the authoritative product requirements, launch gates, research sources, database definitions and development roadmap. It supersedes earlier conceptual booking plans where they conflict with the interest-only first release.

## What the prototype does

- Passengers choose UK departure and destination aerodromes, outbound and optional return dates, four-hour or flexible time windows, and 1–4 travellers.
- Passengers submit interest and permission for relevant follow-up; they can review or withdraw requests within their session/account.
- Owners and operators register an aircraft, declared seat count, home and current airport, availability dates/weekdays/windows, optional preferred destination, contact details, and operator/AOC information if applicable.
- The app aggregates directional route/date demand, compares compatible aircraft declarations and shows anonymous opportunities when the privacy threshold is met.
- A private web administration dashboard shows interested routes and candidate supply.

There are **no bookable flights, confirmed aircraft allocations, live prices, payments, passport uploads or tickets** in Phase 1. Interest does not guarantee a flight. No fictitious inventory is seeded.

## Technology

| Layer | Technology |
|---|---|
| Web | Vite, JavaScript modules, Firebase SDK |
| Mobile | Dart / Flutter (Android and iOS) |
| Backend | Firebase Authentication, Cloud Firestore, Cloud Functions (Node.js 22, europe-west2) |
| Research | SQLite, CSV and JSON |
| Future identity | Stripe Identity hosted verification adapter; disabled in Phase 1 |
| Future payment | Stripe Checkout sandbox adapter; future marketplace payment structure requires review |

## Project files

Use the latest interest-only project archive and the expanded research archive together.

| Artifact | Purpose |
|---|---|
| `SkyPool-interest-launch.zip` | Current Vite/Flutter/Firebase prototype, including local web build |
| `SkyPool-prototype.zip` | Earlier booking-oriented prototype; historical only |
| `FlyPool-expanded-database.zip` | Latest master research database, CSV/JSON and travel-demand source catalogue |
| `FlyPool-email-contacts-expanded.csv` | 143 deduplicated organisational email records |
| `SOURCE_OF_TRUTH.md` | Product decisions, development status, data semantics and roadmap |

After extraction, the prototype root contains:

```text
skypool/
  LAUNCH.md              # Phase 1-specific deployment guidance
  README.md              # Existing technical setup and adapter notes
  web/                   # Vite web client
  flutter/               # Flutter source and bootstrap-generated native scaffolding
  functions/             # Firebase backend
  firestore.rules
  firebase.json
  scripts/
  test/
  data/                  # Airport catalogue and source references
```

Keep this project-level README and SOURCE_OF_TRUTH.md alongside the extracted project, or place them in the future repository root. Preserve the existing technical README and LAUNCH.md.

## Run the web prototype

Install Node.js 22+ and npm, extract the latest prototype, then:

```bash
cd skypool
npm --prefix web ci
npm --prefix web run dev
```

Open the local Vite URL. Local-mode requests are stored in browser localStorage, not Firebase. Use test data only; no actual passengers or owner contacts should be entered into a shared demo.

A previously built web preview is also included:

```bash
cd skypool/web/dist
python3 -m http.server 8080
```

Open http://localhost:8080.

## Run the Flutter prototype

Install Flutter (3.32+ recommended) and the Android/iOS toolchain, then:

```bash
cd skypool
flutter doctor
bash scripts/bootstrap-flutter.sh
cd flutter
flutter pub get
flutter run
```

The bootstrap generates native host scaffolding while retaining the Dart code. Local Flutter interest data is in-memory only. Flutter compilation and device testing have not yet been verified.

## Firebase setup

Use a separate staging project before production. Configure Firebase Auth (anonymous and email/password), Firestore and the client environment settings; follow `skypool/LAUNCH.md`.

**Do not deploy booking, identity or payment endpoints in Phase 1.** Keep `LAUNCH_MODE=interest` and deploy only the six interest-related callables and Firestore rules. Do not place secrets or service account keys in web/Flutter code, commit them to Git, or include them in chat. No live Firebase project has been configured or deployed.

## Research database

Snapshot: 25 December 2026.

| Dataset | Records |
|---|---:|
| Public organisational email leads | 143 |
| CAA aerodrome catalogue | 114 |
| Selectable prototype aerodromes | 110 |
| Initial AOC operator leads | 18 |
| Initial aviation network leads | 8 |
| Travel-demand source references | 8 |
| Registered/verified aircraft in research database | 0 |
| Passenger and pilot/owner interest records in research database | 0 |
| Imported route-demand observations | 0 |
| Outreach history | 0 |

These datasets overlap; do not add their counts to estimate unique businesses. Email records are not private-owner profiles or marketing consent. Aircraft and airport eligibility must be verified individually. The aerodrome list is not exhaustive; the prototype map only plots 13 locations.

The next research priority is to obtain the ORR 2025–26 rail origin–destination matrix, import appropriately licensed and attributed transport statistics and join rail/city catchments to realistic regional airport options. Do not seed suggested routes as proven demand.

## Test and build

```bash
cd skypool
npm --prefix functions ci
npm --prefix web ci
node --test test/pooling.test.mjs web/src/ui.test.mjs
npm --prefix web run build

# When Flutter is installed:
cd flutter
flutter analyze
flutter test
```

Recorded result from the existing prototype: **12 automated Node/DOM tests passed; Vite production build succeeded.** Flutter, Firebase emulator/staging, physical devices, live integrations and browser visual QA remain unverified.

## Launch sequence

1. Confirm naming, privacy, security and legal requirements.
2. Finish Phase 1 and launch the registration-of-interest website.
3. Recruit operators and owners through permitted organisational outreach; collect genuine opt-in passenger interest.
4. Import and analyse real transport-demand data; prioritise regional corridors.
5. Verify commercial operators and negotiate actual flight quotes.
6. Introduce controlled offers, individual ID verification, hosted payments and booking only after all readiness gates in SOURCE_OF_TRUTH.md are met.

For paid passenger operations, consult the [CAA charter and air taxi guidance](https://www.caa.co.uk/air-passengers/about-your-trip/charters-and-air-taxi-flights/). Private pilots or private aircraft registration alone do not authorise commercial carriage. The interest-first launch is a market validation exercise, not a way around aviation requirements.

## Web branding and social campaign — 25 December 2026

The web source includes an animated FlyPool route-and-aircraft mark, reduced-motion support, static SVG logo, favicon formats, Apple touch icon, app manifest icons, and Open Graph/Twitter metadata. The marketing folder contains four campaign concepts in three sizes (12 JPEGs plus editable SVGs), a silent four-second logo reveal, preview gallery and draft captions. No aircraft photograph is part of this campaign. Set `FLYPOOL_PUBLIC_URL` to the final public HTTPS URL before deployment. 12 existing automated tests and local/production-URL Vite builds passed; a real-browser visual check and live social crawler validation remain pending. No public deployment or advertising has been performed.
