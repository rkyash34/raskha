# Raksha Connect — Android-ready Progressive Web App

Raksha Connect is an installable, mobile-first Progressive Web App (PWA). It can be installed on Android from Chrome and can also be packaged as an Android APK/AAB using a Trusted Web Activity (TWA).

## Features included

- English, Hindi and Marathi interface
- Emergency SOS action that opens the phone dialer for **112**
- Emergency helplines: 112, 108, 1098 and 1930
- Nearby police station and hospital searches through OpenStreetMap
- Trusted contacts saved locally on the device
- Share current location using browser/device location permission and the Android share sheet
- Safe Journey countdown/check-in while the app remains open
- Incident report draft that can be shared manually
- Basic first-aid guidance
- Emergency QR card generator
- PWA manifest, Android-sized icons and service worker app-shell caching

## Run on your Windows laptop

1. Install Node.js LTS from https://nodejs.org/.
2. Extract this ZIP file.
3. Open the `raksha-connect` folder in VS Code.
4. Open Terminal → New Terminal.
5. In one terminal, start the API:

```powershell
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

6. In a second terminal, start the frontend:

```powershell
cd frontend
npm install
npm run dev
```

7. Open the local URL printed by Vite (usually `http://localhost:5173`). Nearby hospital and police searches use the API and OpenStreetMap services.

To create the production website files:

```powershell
npm run build
```

The finished website files are created in `frontend/dist`.

## Install on an Android phone (no APK required)

A PWA can be installed directly and behaves like an app:

1. Deploy the frontend to a public **HTTPS** address.
2. Open that HTTPS address in Google Chrome on Android.
3. Open Chrome's three-dot menu.
4. Tap **Install app** (or **Add to Home screen**, depending on Chrome version).
5. Launch Raksha Connect from the new home-screen icon.

The app shell can open offline after it has been loaded once, but maps, external QR generation and other online services need an internet connection. User contacts and language preference are stored locally in that browser/device profile.

## Build an APK using PWABuilder (recommended beginner route)

You must first deploy the PWA to a stable HTTPS domain. A local `localhost` address cannot be used to create a distributable APK.

1. Build the frontend using `npm run build`.
2. Publish the contents of `frontend/dist` to your HTTPS host (for example, a Render Static Site).
3. Confirm these URLs load publicly:
   - `https://YOUR-DOMAIN/`
   - `https://YOUR-DOMAIN/manifest.webmanifest`
   - `https://YOUR-DOMAIN/sw.js`
   - `https://YOUR-DOMAIN/icon-192.png`
   - `https://YOUR-DOMAIN/icon-512.png`
4. Open https://www.pwabuilder.com/ and enter your deployed HTTPS URL.
5. Run the PWA checks. Fix any errors it reports before packaging.
6. Choose **Package for stores** → **Android** and follow the Android/TWA packaging prompts.
7. Download the generated Android project/package. If PWABuilder provides an Android Studio project, open it in Android Studio and build a signed APK or AAB using **Build → Generate Signed Bundle / APK**.
8. Keep your signing keystore and passwords safe. You need the same signing key for future updates to the same app.

For a TWA to show the website without browser UI, the Android package must be associated with the website using Digital Asset Links. PWABuilder's generated project and setup instructions guide you through adding the correct `/.well-known/assetlinks.json` file. Do not copy a sample fingerprint: use the SHA-256 fingerprint of the actual signing certificate for your package.

## Deploy on Render

This repository includes a Render Blueprint and Dockerfile. In Render, choose **New → Blueprint**, connect `rkyash34/raskha`, and apply `render.yaml`. It builds the frontend and serves it with the FastAPI API from one web service. After the first deploy, use the HTTPS service URL in Chrome or PWABuilder. The free instance may spin down after inactivity.

## Important safety and privacy limitations

- SOS opens the native dialer; it does **not** silently call, send an SMS, or dispatch police.
- Location sharing requires HTTPS, device location services and explicit browser permission. The user chooses whether to share the generated link.
- Trusted contacts are stored only in local browser storage. They are not uploaded or automatically notified.
- Safe Journey reminders run while the app is open. A PWA cannot guarantee alarms or monitoring after the browser is closed or the operating system suspends it.
- Nearby hospital and police results are sourced from OpenStreetMap and shown in the app. Verify place details and phone numbers before relying on them; public map data may be incomplete or out of date.
- The app is a safety-information tool, not an emergency dispatch service. In an emergency in India, call 112 directly.
