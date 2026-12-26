# SkyPool 0.2.0 — interest-only launch candidate

**Start with [LAUNCH.md](LAUNCH.md).** Phase 1 collects passenger and aircraft interest only. The previous booking, ID and payment backend adapters below are retained but disabled by default. The launch-specific instructions supersede any older booking workflow notes. Do not deploy the entire booking suite for Phase 1.

Flutter (Dart) for Android/iOS, Vite for desktop/mobile web, and a common Firebase Authentication, Firestore and Cloud Functions backend. This is a **prototype**, not a live aviation service. No real aircraft inventory, live payments, ticketing or flight operations are connected. No fictional aircraft or fares are displayed.

## Quick start — web

Node.js 22+ recommended. Extract the project, then:

```bash
cd skypool
npm --prefix web ci
npm --prefix web run dev
```

Open the local URL printed by Vite. The default is a local preview, with real CAA directory entries but no aircraft offers. Passenger interests and owner registrations are saved in browser localStorage; no server submission is made. Clear local data from the footer. Do not enter sensitive or real contact information in a public/demo browser.

A prebuilt local preview is included in `web/dist`. To view it without installing npm dependencies:

```bash
cd skypool/web/dist
python3 -m http.server 8080
# open http://localhost:8080 in a browser
```

Rebuild with `npm --prefix web run build`.

## Quick start — Flutter

Install Flutter 3.32+ with Android Studio and/or Xcode, then run:

```bash
cd skypool
flutter doctor
bash scripts/bootstrap-flutter.sh
cd flutter
flutter run
```

The bootstrap generates native Android/iOS host scaffolding and retains authored Dart files. Flutter local preview stores interests in memory for the current session only; configured Firebase stores them persistently. Flutter SDK was not available in the authoring environment, so compile, analyze, device testing and native platform setup remain to be verified on your machine.

## What is implemented

- 114 aerodrome-directory records, 110 selectable expression-of-interest destinations (four known heliport entries excluded); no guarantee of commercial passenger suitability.
- One-way and return date selection, four-hour windows or flexible time.
- No available aircraft shows an explicit empty state; passengers can register interest without reserving seats or paying.
- Owner registration: registration mark, aircraft type, 1–12 passenger seats, owner contact, optional licensed operator/AOC, home airport, current airport, available date range, days of week, and time windows.
- Owners can update the same registration. Current location is the **last self-reported airport**, timestamped by the server, not GPS/ADS-B tracking.
- Owner registration documents are private; all start pending verification. No registration automatically creates an aircraft offer.
- Verified aircraft quote lookup, seat capacity and full-aircraft gate; return bookings are atomic, with confirmation only when both legs are operator-approved.
- Account page: Firebase email/password account linkage and email verification; Stripe Identity hosted document capture, server-checked session status, live-mode verification requirement. Local preview cannot verify identity.
- Real booking is limited to one verified traveller per account until individual identity checks for a multi-passenger party and minor/guardian workflows exist. Group travel interest still supports 1–4 passengers.
- A verified document does not by itself prove the person holding it is its rightful owner. Operator photo ID checks at boarding and a reviewed selfie/liveness flow are future requirements as appropriate.

## Firebase setup (not deployed)

Create a Firebase project (choose suitable UK/EU data location; irreversible Firestore location choice), enable Firestore and Firebase Authentication (Anonymous and Email/Password). Register the web app and Android/iOS apps in the project. Use the Flutter-generated bundle/application IDs.

```bash
npm --prefix functions ci
npm --prefix web ci
npm install -g firebase-tools
firebase login
firebase use --add
```

Copy `web/.env.example` to `web/.env.local` and fill Firebase public web app configuration. Never put provider secrets in the web environment file.

For Flutter, pass **platform-specific** Firebase config using dart defines:

```bash
cd flutter
flutter run \
  --dart-define=FIREBASE_PROJECT_ID=YOUR_PROJECT_ID \
  --dart-define=FIREBASE_API_KEY=YOUR_PUBLIC_FIREBASE_API_KEY \
  --dart-define=FIREBASE_APP_ID=YOUR_PLATFORM_APP_ID \
  --dart-define=FIREBASE_MESSAGING_SENDER_ID=YOUR_SENDER_ID
```

### Identity provider configuration

Stripe Identity is implemented as an optional hosted API adapter. Activate Stripe Identity for your business, review product eligibility and UK privacy requirements first. Start with a sandbox/test credential, **not a live credential**. Store your own secret in Firebase Secret Manager, never in the client or repository:

```bash
firebase functions:secrets:set STRIPE_IDENTITY_SECRET
```

Create `functions/.env` locally with `IDENTITY_RETURN_URL=https://YOUR_HTTPS_WEB_APP/`. The URL must be your own deployed HTTPS app. The default placeholder refuses session creation. The hosted Stripe page captures the passport or driving licence; SkyPool stores only provider, session ID, status, live/test flag and update time. It does not retrieve raw documents or biometric outputs. The user returns to the app and selects Account → Refresh status. Sandbox status is visibly distinct and NEVER authorizes real reservations. Verified email alone is insufficient. Reservation rechecks the provider from the server.

This is document verification only; biometric matching is not enabled. Before production, establish legitimate necessity, lawful basis, privacy notice, retention/deletion, data processor agreement, DPIA if applicable, accessibility/manual alternative and boarding checks. Add provider webhooks or an equivalent robust monitoring/revocation process, rate limiting and abuse controls, security review and App Check. Anonymous accounts are for interest only; verify account and passenger identities before actual booking.

No Stripe credentials were provided. Live verification and deployment are not tested. For interest-only Firebase testing without Stripe configuration, deploy only the interest endpoints and Firestore rules, not an actual booking or verification service.

### Stripe Checkout (sandbox-only)

The prototype includes Stripe-hosted Checkout for GBP card payments. The app never requests or stores card numbers, CVV, bank details or payment method data. Both web and Flutter open the hosted page in a browser. Firestore contains booking ID, session ID, amount and payment state only. The callable creates Checkout from the server-stored booking fare; validates booking ownership and full, operator-approved flights (both legs for returns); and uses a stable idempotency key. The verified signed webhook and user-triggered server refresh reconfirm the session amount, currency, booking/account reference and Stripe sandbox mode before recording `sandbox_paid`. Sandbox payments never approve dispatch.

To configure in a test Firebase project:

```bash
firebase functions:secrets:set STRIPE_PAYMENTS_SECRET
firebase functions:secrets:set STRIPE_CHECKOUT_WEBHOOK_SECRET
```

Use only a Stripe sandbox key (sk_test_ or rk_test_). Set `PAYMENT_RETURN_URL=https://YOUR_HTTPS_WEB_APP/` in functions/.env along with the identity return URL. Create a **test-mode** Stripe webhook pointing to the deployed stripeCheckoutWebhook HTTPS function and subscribe to checkout.session.completed, checkout.session.async_payment_succeeded and checkout.session.expired. Set the sandbox endpoint signing secret in Firebase Secret Manager. Use the Stripe CLI or sandbox test event workflow for testing. Never provide card or secret details in chat.

There is no live payment switch in the prototype: live keys and live events are rejected in code. No actual bookings or inventory are seeded. End-to-end sandbox checkout requires an isolated developer test fixture/verification flow (the default passenger flow enforces live identity, so ordinary local preview cannot exercise payment). Automated synthetic fixtures are restricted to tests. Provider calls, webhook deployment and operator payment onboarding have not been tested here.

For a launch, agree the legal merchant/payment structure with licensed operators, Stripe and appropriate advisers before modifying the live-key restriction. Stripe Connect is designed for platform fees and licensed operator payouts. A production payment coordinator must define quote/seat expiry, payment deadlines, failed payment and cancellations/reallocation, refunds, chargebacks, operator payout timing, and confirm a dispatch only when all required passengers have paid. Return journeys should be paid once both legs are full and operator-approved. A card authorization is time-limited and not appropriate for an indefinitely pooling route. Avoid any early charge; customers receive a time-limited payment request after operator approval. No payment until the flight conditions are met. No real-money payment or payouts are enabled.

### Emulator

Install Java and Firebase CLI. Create a demo project ID or use your own test project. Set `VITE_FIREBASE_USE_EMULATORS=true` in web local env and corresponding Flutter `FIREBASE_USE_EMULATORS=true` define. Android emulator uses host `10.0.2.2` via `FIREBASE_EMULATOR_HOST`; iOS simulator usually localhost. Configure the required provider secrets (identity, checkout and checkout webhook) in `functions/.secret.local` using test values. Never use live keys. Start:

```bash
firebase emulators:start --only auth,firestore,functions
```

Functions are in europe-west2 region. Firebase emulators have not been executed in the authoring environment.

When ready and only after explicit authorization to deploy, build and deploy:

```bash
npm --prefix web run build
firebase deploy --only firestore:rules,functions,hosting
```

## Firestore collections and authorization

- `interests/{uid_requestId}`: passenger request, route dates/windows, count, server timestamp, status interest.
- `aircraftInterests/{uid_registration}`: owner-private self-declared aircraft, contact, current/home airports, availability, server location timestamp, pending verification status.
- `identities/{uid}`: server-only provider session/status metadata. No document images or numbers.
- `flights/{from_to_date_slot}`: verified public quote/offer only, no PII. Intentionally empty until trusted admin/operator onboarding creates genuine quotes via admin SDK. Direct client writes denied; no automatic offer from owner registration.
- `bookings/{uid_requestId}`: owner-private reservations with selected legs, count, quoted price and return-protection flag. Transaction prevents exceeding capacity. Driver/aircraft operator approval requires matching operatorId custom claim and full verified flight.

For a genuine flight to become visible, a controlled admin ingestion process must independently verify commercial operator certificate, operating licence, aircraft registration, approved passenger capacity, aircraft/crew availability, aerodrome suitability and quote; then populate the verified offer record. This prototype includes the validation gate but not the production admin onboarding workflow. No public user can set verified=true.

A flight record needs `id`, `from`, `to`, `date`, `slot`, `capacity` (1–12), `reserved`, `status` ('filling'), `farePence`, `operatorId`, `operatorName`, `aocNumber`, `aircraftRegistration`, `aircraftType`, `verified` (true only after verification), and `quoteExpiresAtMs` (timestamp in milliseconds). This is a schema, not an example fictional offer.

Separate owner and passenger data and only allow account owners to read their records. Use Firebase console Admin SDK with service account securely; never expose admin credentials. No fake registrations/aircraft ship in this archive. Synthetic test fixtures are only in tests.

## Tests

```bash
npm --prefix functions ci
npm --prefix web ci
node --test test/pooling.test.mjs web/src/ui.test.mjs
npm --prefix web run build
# After native scaffold and Flutter SDK installation:
cd flutter
flutter analyze
flutter test
```

Verified here: 11 Node tests including DOM-level flow for empty aircraft inventory, passenger interest, owner registration and update, account gate; Vite production build. Not verified: actual browser visual layout (Chromium executable missing), Flutter SDK compilation, live Firebase, Stripe calls or device operation. Do not use this for actual flight booking until those and the regulatory, security, privacy and operational workflow checks are completed.

## Data sources

The source snapshot is `data/caa-aerodromes.csv`; see `data/SOURCES.md` for provenance. No real aircraft inventory or real-time location list is included. The airport schematic only plots the 13 prototype airports with coordinates; other directory locations remain selectable without a plotted position.

## Next stage

Build operator verification and offer management; demand aggregation by route and overlapping windows; real fleet availability integrations; individual traveller/child identity and manifest workflows; live payment/Connect and refund/cancellation handling; authenticated account-based notifications; map coordinates for all airports; airport eligibility matrix; accessibility and physical-device testing. Licensed operators must confirm capacity, payload, routes, weather and operational feasibility. No commercial transport may be arranged through an unverified owner.

## FlyPool visual identity and launch campaign

The Vite presentation now uses FlyPool; legacy internal identifiers remain unchanged. See [marketing/README.md](marketing/README.md) and [docs/SOURCE_OF_TRUTH.md](docs/SOURCE_OF_TRUTH.md). Set `FLYPOOL_PUBLIC_URL` to the final public HTTPS app URL before building for deployment. No live bookings or advertising are enabled.
