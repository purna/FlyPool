# FlyPool for Android and iPhone

The shared Flutter app is an interest-only prototype. Private and candidate strips are directory-only, not available for passenger requests.

From the FlyPool repository root:

```sh
bash scripts/bootstrap-flutter.sh
cd flutter
flutter analyze
flutter test
flutter devices
flutter run -d DEVICE_ID
```

Regenerate airport assets after web/database research changes:
```sh
node scripts/sync-flutter-catalog.mjs
```
Commit both generated JSON assets. The directory includes the same published reference data and source links as the website. Navigation is an offline schematic with pinch zoom, not an aeronautical chart.

For **live Firebase**, register two separate native applications in Firebase project flypool-5e52f (Android application ID and Apple bundle ID are both `uk.co.skypool.skypool`). The existing web App ID is not suitable for either platform. Enable anonymous and email/password authentication. Use platform-specific values, for example:

```sh
flutter run -d DEVICE_ID \
  --dart-define=FIREBASE_PROJECT_ID=flypool-5e52f \
  --dart-define=FIREBASE_API_KEY=YOUR_PLATFORM_API_KEY \
  --dart-define=FIREBASE_APP_ID=YOUR_NATIVE_APP_ID \
  --dart-define=FIREBASE_MESSAGING_SENDER_ID=46203093298
```

Without these defines the app explicitly runs in local preview (in-memory, not submitted). A configured but failed connection offers retry or explicit preview. Android emulator defaults to 10.0.2.2; the iOS simulator uses 127.0.0.1. Physical devices require a reachable emulator host and platform networking configuration.

For installed test builds, `flutter build apk --debug` and `flutter build ios --simulator` require the relevant SDKs. For App Store or Play Store distribution configure real signing, bundle IDs if migrating before registration, store metadata and privacy policy; do not distribute debug-signed builds. The project uses iOS 15 and retains existing platform identifiers.
