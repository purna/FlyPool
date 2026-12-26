# SkyPool — Phase 1: interest registration

**This is the launch candidate, not a deployed public service.** It replaces the prototype booking interface with a two-sided demand test. No flight inventory, fares, card details, passports, reservations, payment charges or payouts are requested or enabled in this release.

## Experience

Passengers register departure and destination airports, dates/return dates, flexible or exact four-hour time windows, 1–4 travellers, email and permission to contact them about the requested journey. They can review or withdraw their requests from the same guest session, or optionally create an email/password account to preserve the guest identity across devices. Existing-account sign-in changes which records are accessible. Email addresses supplied on guest forms are **self-reported and unverified**; no automated notifications or email-confirmation loop has been implemented for interest submissions.

Aircraft owners register their aircraft, declared capacity, current/home airport, availability dates, weekdays and windows, contact email and permission, optional preferred destination, operator name/AOC if appropriate. They can update/withdraw their registration. Location is last self-reported airport, never live GPS or proof of availability. Owner leads remain pending verification, never offered as bookable aircraft.

## How matching works

- Group distinct passenger contacts by route direction and requested date. Repeated email/route/date requests use the most recent record; names/emails are never sent to owners.
- Store exact-window counts and flexible-window counts separately. Flexible passengers only count once in total route demand. Candidate windows may each include the same flexible demand, so they are alternatives, not additive allocations.
- Rank route corridors by interested passenger-legs across dates, not unique people across all journeys.
- Compare current airport or home airport (requires reposition check), available date range, weekday, declared time windows, optional preferred destination and declared seats.
- For each aircraft/date/route show the compatible window with the most declared demand, its distinct contact count and whether declared demand is at least the stated capacity. This is **not** a reservation, actual capacity guarantee, aircraft allocation, availability confirmation, operational clearance or flight schedule.
- Owners see only their own aircraft opportunities and anonymous aggregate demand from at least three distinct contacts in a compatible window. Contact emails are unverified in this release; threshold is not proof of genuine or independent persons.
- Team dashboard (web) shows route-day demand, ranked corridors and candidate aircraft leads. Access is restricted to verified Firebase accounts with an administrator claim. In local preview, the dashboard displays only locally entered records. No fabricated aircraft or passengers are pre-seeded.
- Currently capped at 5,000 records in each global scan; the dashboard flags incomplete results at the cap. Materialize incremental aggregates and add appropriate indexes/limits before scaling.

## Run locally

```bash
cd skypool
npm --prefix web ci
npm --prefix web run dev
```

The independent static build is in web/dist. For Flutter, run the bootstrap in README.md. The launch UI has Travel, My Interests, Aircraft and optional Account. The web additionally contains the administrator dashboard. Flutter local preview is in-memory; web preview persists locally; Firebase provides actual persistence.

## Deploy the interest-only functions, not booking

1. Create a Firebase project, choose its Firestore region and enable Anonymous and Email/Password authentication. Register the web and mobile clients (see README).
2. Add your public Firebase web app config to web/.env.local (copy .env.example). Configure native Flutter as in README.
3. Set `LAUNCH_MODE=interest` in functions/.env. This is the default. Booking-related callable endpoints and payment webhook are guarded and must remain disabled.
4. Install dependencies and Firebase CLI; select your **test project** before deployment.
5. Deploy only the interest endpoints and rules:

```bash
npm --prefix functions ci
npm --prefix web ci
npm --prefix web run build
firebase deploy --only firestore:rules,functions:registerInterest,functions:registerAircraftInterest,functions:ownerMatches,functions:demandDashboard,functions:withdrawInterest,functions:withdrawAircraftInterest
```

Do not deploy full identity and payment functions during the interest phase. No Stripe secret is required for the interest endpoints.

Create a staff account with verified email. As the authorized project administrator using local Application Default Credentials for your chosen project, run `cd functions && node scripts/set-admin.mjs YOUR_PROJECT_ID YOUR_STAFF_EMAIL`. This grants the named verified user the admin custom claim. Do not put service credentials in an app or the repository. Sign out/in after grant. Test with non-admin and anonymous users too.

Use an isolated Firebase project for staging. Host the web build only after the public-launch checklist is complete. Obtain your own domain/brand check, and deploy Hosting with `firebase deploy --only hosting` once authorized. No Firebase project credentials or deployment permissions were supplied, so nothing has been published.

## Public-launch checklist

- Confirm brand/domain and the business/controller name, privacy contact and privacy notice, plus transparent contact-use and retention/deletion procedures. Forms collect permission specifically for relevant route/aircraft follow-up, not general marketing. Guest withdrawal requires the same session unless an account was created; establish an additional support path.
- Introduce email verification for passenger contact quality, anti-abuse rate limits, Firebase App Check, CAPTCHA where appropriate and monitoring. No claim that email addresses, aircraft registrations, AOC details or availability are verified by the platform yet.
- Verify airport eligibility and commercial operator authority before offering actual flights. Do not create a public booking from a private-owner declaration.
- Confirm data processing configuration, staff access, export/deletion operations and security review.
- Test live Firebase security rules and callables in emulator and isolated staging, mobile and desktop UI, accessibility and Flutter native compilation.
- Begin with a focused launch campaign and **manual** follow-up to interested passengers and aircraft operators. No outbound marketing, messaging or automatic reservations are implemented.
- Monitor top route directions, date/window groups, unique contact requests, candidate supply/capacity, bidirectional demand, confirmed operator interest, quoted per-seat economics and conversion to a genuinely viable offer.

## Phase 2/3

When demand and licensed operator quotes establish viability, introduce controlled flight offers, matching and manual confirmation, then individual ID verification and Stripe Checkout. Payment and identity adapters from the previous prototype are retained but are disabled during this launch phase. All remaining compliance, operator onboarding, individual passenger checks, payment/expiry/refund/dispute and dispatch safeguards must be implemented before switching to real booking. Sandbox payment is not a live charge.

## Verification

12 automated Node/DOM tests and Vite production build executed in the workspace. Tests cover empty launch state, direct registration, owner registration/update, route aggregation, deduplication, privacy threshold, compatible availability and withdrawal; existing capacity, return-protection, identity and payment validation tests also pass. Flutter, deployed Firebase, real-world operator data and physical device/browser visual QA remain unverified.
