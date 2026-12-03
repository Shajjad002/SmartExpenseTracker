#!/usr/bin/env bash
# One-time: generate the android/ and ios/ platform projects around the existing lib/ code,
# then allow plain-HTTP to the local API in DEBUG builds only.
# Run from mobile/smart_expense_tracker. Commit before running so you can review the diff.
set -euo pipefail

flutter create --org com.smartexpensetracker --project-name smart_expense_tracker --platforms=android,ios .

# Android: allow cleartext (http://10.0.2.2) in debug only. Release builds stay HTTPS-only.
mkdir -p android/app/src/debug
cat > android/app/src/debug/AndroidManifest.xml <<'XML'
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.INTERNET"/>
    <application android:usesCleartextTraffic="true"/>
</manifest>
XML

echo "Done. Restore any file flutter create overwrote (git diff lib test) and run: flutter pub get && flutter test"
echo "iOS: for a local http:// API in the simulator, add NSAppTransportSecurity > NSAllowsLocalNetworking = true to ios/Runner/Info.plist (debug only)."
