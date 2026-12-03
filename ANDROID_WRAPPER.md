# Android APK packaging for Raksha Connect (PWA)

## Easiest method: PWABuilder

1. Deploy `frontend/dist` to a stable public HTTPS domain.
2. Check that `/manifest.webmanifest`, `/sw.js`, `/icon-192.png` and `/icon-512.png` load.
3. Open https://www.pwabuilder.com/ and enter the HTTPS URL.
4. Review the PWA report and fix blocking issues.
5. Select Android packaging and follow the Trusted Web Activity (TWA) instructions.
6. Add the generated Digital Asset Links file at `/.well-known/assetlinks.json` on your website. Use the exact package name and signing-certificate SHA-256 fingerprint generated for your app.
7. Build/sign the APK or AAB in Android Studio if PWABuilder gives you an Android project.

## Install without creating an APK

On Android, open the deployed HTTPS site in Chrome → three-dot menu → **Install app**. This installs the PWA directly and is the fastest way to use it as an app.

## Important

A signed APK/AAB is not generated from the source ZIP alone. You need a deployed HTTPS website, Android package identity, Digital Asset Links association and a signing key. Keep the keystore and passwords backed up securely. Do not change the package ID or signing key for app updates.
