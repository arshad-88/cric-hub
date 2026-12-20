# CricPulse — Play Store readiness (Phase 4)

## Done in repo
- Capacitor wrap: `capacitor.config.ts` (appId `app.cricpulse.cricket`, name CricPulse),
  `android/` project generated, targetSdk 37 / minSdk 26, POST_NOTIFICATIONS permission,
  launcher icons in all densities, splash/status-bar/push plugins wired (`src/lib/native.ts`).
- Privacy Policy + Terms pages live at `/privacy` and `/terms` (linked in footer).
- Account + data deletion in-app: Dashboard → profile → "Delete my account"
  (`users.deleteAccount`), satisfying Play's account-deletion requirement.
- Listing assets in `../play-assets/`: play-icon-512.png, feature-graphic-1024x500.png,
  phone screenshots (412x915) of home/matches/leaderboard/tournaments/teams.
  NOTE: screenshots were taken against the local build without live Convex data
  (VM proxy blocks the websocket in headless Chrome) — retake from the deployed
  site/phone before submitting so real scores show.
- PWA: manifest with 192/512/maskable icons, OG/Twitter meta, theme-color.

## Blocked on Arshad (₹0 rule — nothing paid)
1. **App name decision**: "CricPulse" and "CricHub" already exist on Play Store.
   Pick a unique name (e.g. with a suffix) before creating the listing; then update
   `capacitor.config.ts` appName + `android/app/src/main/res/values/strings.xml`.
2. **Play Console developer account**: $25 one-time — not created.
3. **Firebase project** for FCM push: create free project, download
   `google-services.json` into `android/app/`, then push registration in
   `src/lib/native.ts` starts delivering tokens. Web push already works.
4. **Signed AAB**: no JDK/Android SDK in the VM. On a machine with Android Studio:
   `bun install && bun run cap:sync && bun run cap:open`, then
   Build → Generate Signed App Bundle with a new upload keystore
   (keep the keystore + passwords backed up — losing it blocks updates).
   CLI alternative: install JDK 21 + Android SDK, set ANDROID_HOME, then
   `cd android && ./gradlew bundleRelease` with signing config in
   `android/app/build.gradle` reading from `keystore.properties` (gitignored).
5. **Closed testing**: new personal Play accounts must run closed testing with
   12+ testers opted in for 14 days before production access.
6. **Data safety form**: declare email + phone (account), app activity (scores),
   no data sold, deletion available in-app + privacy URL
   `https://crikhub.vercel.app/privacy`.
7. **Store listing copy**: short description ≤80 chars, full description,
   category Sports, contact email, content rating questionnaire (no gambling —
   auction is play-money only; state that in the listing).

## Release checklist once unblocked
- [ ] Unique name chosen + config/strings updated
- [ ] google-services.json added, push tested on a real phone
- [ ] Signed AAB built, versionCode/versionName bumped in android/app/build.gradle
- [ ] Closed test track with 12 testers, 14 days
- [ ] Data safety + content rating + target API declarations
- [ ] Screenshots retaken with live data
