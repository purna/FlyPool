#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../flutter"
command -v flutter >/dev/null || { echo "Install Flutter 3.32+ and run flutter doctor first"; exit 1; }
# Generate platform-native scaffolding without replacing authored sources.
if [ ! -d android ] || [ ! -d ios ]; then
  backup=$(mktemp -d)
  cp -R lib assets test pubspec.yaml "$backup/"
  flutter create --platforms=android,ios --org uk.co.skypool --project-name skypool .
  cp -R "$backup/lib/." lib/
  cp -R "$backup/assets/." assets/
  rm -f test/widget_test.dart
  cp -R "$backup/test/." test/
  cp "$backup/pubspec.yaml" pubspec.yaml
  rm -rf "$backup"
fi
# Firebase needs network access in Android release builds.
python3 - <<'PY2'
from pathlib import Path
p=Path('android/app/src/main/AndroidManifest.xml')
if p.exists():
    s=p.read_text()
    if 'android.permission.INTERNET' not in s:
        s=s.replace('>', '>
    <uses-permission android:name="android.permission.INTERNET" />', 1)
        p.write_text(s)
PY2
node ../scripts/sync-flutter-catalog.mjs
flutter pub get
