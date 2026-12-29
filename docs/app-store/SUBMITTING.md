# Submitting VENKY Code for iPhone & iPad to the App Store

A first submission, start to finish. You need an Apple Developer Program membership (paid,
active) and admin access to it, a Mac with Node 22, and this repository.

The app: `mobile/`, Expo SDK 58, bundle ID `ai.venky.mobile`, **iPhone and iPad**
(`supportsTablet: true` in `mobile/app.json`, pending real iPad build and device verification).
It is a viewer and controller for tasks running in the VENKY Code desktop app, over VENKY Code
Connect ([docs/remote-access.md](../remote-access.md)). It never runs or downloads code.

Store text, review notes and privacy answers: [metadata.md](metadata.md). Screenshot sizes and
captions (including disqualified pre-demo-removal captures): [screenshots.md](screenshots.md).

## 0. Deploy the website to venky-code.vercel.app (owner action required)

The store needs a privacy policy URL and a support URL that open and show the Astro marketing/docs
site (`website/`), **not** the desktop Vite shell:

- Privacy policy: `https://venky-code.vercel.app/privacy`
- Support: `https://venky-code.vercel.app/support` (account-deletion section: `/support#delete`)

As of 2026-12-25, `https://venky-code.vercel.app` still served the desktop Vite shell and returned
404 for `/privacy` and `/support`. The `0.3.54` PR adds a root `vercel.json` routing builds to
`website/dist`. After merging, redeploy through your Vercel project (or run
`.github/workflows/deploy-connect.yml` with `VERCEL_TOKEN`/`VERCEL_ORG_ID`/`VERCEL_PROJECT_ID`)
and verify both URLs return HTTP 200 in a browser before submitting. The app's own links in
`mobile/src/app/(tabs)/settings/index.tsx` target `https://venky-code.vercel.app/privacy` and
`https://venky-code.vercel.app/support`.

## 0b. Deploy the relay and web companion (`DELETE /v1/account`)

`DELETE /v1/account` is implemented across `relay/`, mobile (**Settings → Delete account**),
desktop (`remote_delete_account` in the `0.3.54` PR), and the web companion
(`mobile/pwa/gateway.mjs`, `POST /connect/api/account/delete`). Deploy the relay (and optionally
the `venky-connect` companion worker configured in `mobile/pwa/wrangler.jsonc`) before submitting —
either via `.github/workflows/deploy-connect.yml` (manual `workflow_dispatch`) or locally:

```sh
cd relay && npm ci && npm test && npx wrangler deploy
# Optional web companion (after setting bindings in mobile/pwa/wrangler.jsonc):
cd ../mobile/pwa && node build.mjs && npx wrangler deploy
```

Check the live relay answers:
- `curl -i <RELAY_URL>/health` → `200` `{ "ok": true }`
- `curl -i -X DELETE <RELAY_URL>/v1/account` → `401` (no token), **not** `404`.

## 1. Find your Team ID

1. Open <https://developer.apple.com/account> and sign in.
2. Scroll to **Membership details**. Copy **Team ID** (10 characters, like `AB12CD34EF`).

You need it for `eas.json` (`appleTeamId`) and EAS asks for it at the first build.

## 2. Register the bundle ID

EAS can do this for you at the first build. To do it by hand:

1. <https://developer.apple.com/account/resources/identifiers/list> → **+**.
2. Choose **App IDs** → Continue → **App** → Continue.
3. Description: `VENKY Code`. Bundle ID: **Explicit**, `ai.venky.mobile`.
4. Capabilities: tick **App Groups** only (the Live Activity extension reads the shared panda mark
   from `group.ai.venky.mobile`). The app uses no push, iCloud or Sign in with Apple.
5. Continue → Register.
6. The Live Activity extension has its own App ID, `ai.venky.mobile.LiveActivity`, with
   the same App Group, and the group itself is `group.ai.venky.mobile`. EAS creates all
   three at the first build after Live Activities were added (`expo-widgets` in `app.json`, see
   [live-activities.md](live-activities.md)).

## 3. Create the app record in App Store Connect

1. <https://appstoreconnect.apple.com> → **Apps** → **+** → **New App**.
2. Fill in:

   | Field | Value |
   |---|---|
   | Platforms | **iOS** (covers iPhone & iPad with `supportsTablet: true`) |
   | Name | `VENKY Code` (if taken: `VENKY Code Connect`) |
   | Primary Language | **English (U.S.)** |
   | Bundle ID | `ai.venky.mobile` (pick it from the list; it appears after step 2 or the first EAS build) |
   | SKU | `venky-ios` (any unique string you won't reuse; never shown to users) |
   | User Access | **Full Access** |

3. Create.
4. Open the app → **General → App Information**. Under **General Information**, copy
   **Apple ID** (a number like `6741234567`). That is the **ascAppId** for `eas submit`.

## 4. Install EAS and link the project (`eas init`)

All commands run in `mobile/`.

```sh
cd mobile
npm ci
npm i -g eas-cli
eas login            # your Expo account; create one at https://expo.dev/signup
eas init             # creates the EAS project and writes extra.eas.projectId into app config
```

`eas init` writes the project ID (`owner` and `extra.eas.projectId`). `app.config.ts` spreads the
config from `app.json`, so commit whatever file it changes.

`mobile/app.json` intentionally leaves `owner` and `extra.eas.projectId` unset until you run
`eas init`, and `mobile/eas.json` ships with empty `submit.production.ios` /
`submit.production.android` objects (plus `build.preview.android.buildType: "apk"` for internal
APK testing). Fill in your own iOS `ascAppId` and `appleTeamId` (and Android service account
config when ready):

```json
{
  "build": {
    "preview": { "distribution": "internal", "environment": "preview", "android": { "buildType": "apk" } },
    "production": { "environment": "production", "autoIncrement": true }
  },
  "submit": {
    "production": {
      "ios": { "ascAppId": "6741234567", "appleTeamId": "AB12CD34EF" },
      "android": {}
    }
  }
}
```

Use your own numbers from steps 1 and 3. Neither is secret; both may be committed.

## 5. Set the Connect build values

The app reads the relay URL and the GitHub OAuth client ID at build time (`app.config.ts`,
`src/connect/config.ts`). Without them the sign-in screen says Connect is not configured, and
App Review will reject a build that can't sign in.

Use the same values as the desktop release build (`VENKYCODE_RELAY_URL`,
`VENKYCODE_GITHUB_CLIENT_ID`). Deploy your own relay (`<RELAY_URL>`) following
`relay/README.md` (or `.github/workflows/deploy-connect.yml`). The client ID is the GitHub
OAuth App's, with **Enable Device Flow** on.

```sh
eas env:create --environment production --visibility plaintext \
  --name EXPO_PUBLIC_VENKYCODE_RELAY_URL --value <RELAY_URL>
eas env:create --environment production --visibility plaintext \
  --name EXPO_PUBLIC_VENKYCODE_GITHUB_CLIENT_ID --value <your OAuth App client ID>
eas env:list --environment production
```

Both values end up inside the app bundle, so they are not secrets: `plaintext` is correct.
The relay URL must be `https://host[:port]` with no path, query, or fragment (and no trailing
slash for consistency with mobile validation).

Demo mode was removed from mobile builds in commit `ee645d7`: reviewers require an isolated
live test GitHub account and a continuously running paired desktop before submission (see
[2.1 App completeness](#21-app-completeness-the-reviewer-cant-use-it)).

## 6. Build

```sh
eas build -p ios --profile production
```

The first time, EAS asks to sign in to your Apple account and offers to create the
distribution certificate and provisioning profile. Answer **Yes**.

The first build with Live Activities also lists a second target, `ExpoWidgetsTarget`
(`ai.venky.mobile.LiveActivity`), and asks to register its App ID, the App Group
`group.ai.venky.mobile` and a provisioning profile for it. Accept each prompt; a build
from an older binary's credentials fails to sign the extension otherwise. When it's done it prints a
link to the build on expo.dev; the `.ipa` stays there.

EAS keeps the build number (`appVersionSource: remote`) and raises it each build
(`autoIncrement`). The version shown in the store is `version` in `app.json` (`1.0.0`).
`mobile/assets/images/icon.png` is flattened to 1024 × 1024 RGB (no alpha channel) to satisfy
App Store Connect icon validation.

## 7. Upload to App Store Connect

```sh
eas submit -p ios --profile production --latest
```

It uploads the latest build to the app with `ascAppId`. EAS asks for an App Store Connect API
key the first time and can make one for you (or create one in App Store Connect → Users and
Access → Integrations → App Store Connect API, role **App Manager**).

After 5–30 minutes the build shows under **TestFlight → iOS Builds**, first as Processing.

## 8. Export compliance

`mobile/app.json` sets `"ios": { "config": { "usesNonExemptEncryption": false } }`
(`ITSAppUsesNonExemptEncryption = NO`). The app uses only standard, published algorithms
(X25519, XChaCha20-Poly1305) to protect its own users' data, and is free and publicly available,
which is the usual case for the mass-market exemption in Category 5, Part 2 of the US EAR
(ECCN `5D992.c`, License Exception ENC `§740.17(b)(1)`). With `NO`, App Store Connect asks no
encryption questions per build and needs no encryption documents or compliance code. Leave
**App Information → App Encryption Documentation** empty.

Why not `YES`: `YES` tells Apple the app needs approved encryption documentation, and every
build must then carry the code Apple issues (`ITSEncryptionExportComplianceCode`). Without it
the upload is rejected with ITMS-90592.

Under BIS's March 2021 rule, mass-market encryption software like this **typically requires no
annual self-classification report** (reports remain required only for certain specified items
such as chips, components, or kits). See [Export compliance](#export-compliance) below. This is
not legal advice; confirm current `15 CFR §740.17(b)(1)`, Supplement 8 to Part 740, and App Store
Connect requirements with counsel before submitting.

## 9. TestFlight internal testing

Test on a real iPhone **and** iPad before you submit.

1. **TestFlight → Internal Testing → +** → group name `Team` → Create.
2. Add yourself and anyone on your team (they must be users in App Store Connect).
3. Add the build to the group. Paste the What to Test text from [metadata.md](metadata.md).
4. Install **TestFlight** on your iPhone and iPad, accept the invite, install VENKY Code.
5. Check, on each device:
   - [ ] Sign-in screen opens cleanly with no demo controls (demo mode has been removed).
   - [ ] Sign in with GitHub. The computer you signed in to on the desktop (same GitHub account,
     Settings → Remote access → **Allow remote control** on) shows under Computers.
   - [ ] Its tasks show in the Inbox (and split view works in landscape on iPad). A running task streams. An approval can be answered.
   - [ ] Start a new task; it runs on the computer.
   - [ ] Settings → **Delete account** removes the account and signs the device out; the desktop
     shows itself signed out once its socket closes.
   - [ ] Light, dark and Reduce Transparency look right in portrait and landscape.

Internal builds need no review. External testing (people outside your team) needs a short
TestFlight review; skip it for 1.0 unless you want outside testers.

## 10. Fill in the store listing

Every field, where it lives, and what to put. Values are in [metadata.md](metadata.md).
**Note:** all currently committed screenshots in `docs/app-store/screenshots/` and banners in
`docs/app-store/banners/` are **DISQUALIFIED** (PandaCode branding / pre-demo-removal captures)
and must be recaptured from a real paired VENKY Code build before upload.

**General → App Information**

| Field | Value |
|---|---|
| Name, Subtitle | metadata.md (`VENKY Code`, 10 chars) |
| Category | Primary Developer Tools, Secondary Productivity |
| Content Rights | Doesn't contain third-party content |
| Age Rating | Edit → answers in metadata.md → 4+ |
| License Agreement | Apple's standard EULA (leave as is) |
| App Encryption Documentation | step 8 |

**General → App Privacy**

| Field | Value |
|---|---|
| Privacy Policy URL | `https://venky-code.vercel.app/privacy` |
| Data collection | metadata.md → App Privacy. Click **Publish** when done; it is separate from the version. |

**Monetization → Pricing and Availability**

| Field | Value |
|---|---|
| Price | Free |
| Availability | All countries (minus France if you do not file ANSSI; see Export compliance) |
| Pre-orders | Off |

**iOS App → 1.0 Prepare for Submission**

| Field | Value |
|---|---|
| iPhone 6.3" Display screenshots (required) | **Recapture** `docs/app-store/screenshots/iphone-6.3/01-inbox.png` … `06-settings.png` (screenshots.md) |
| iPhone 6.9" Display screenshots | **Recapture** `docs/app-store/screenshots/iphone-6.9/`, same six, same order |
| iPad 13" Display screenshots (**required**, `supportsTablet: true`) | **Capture** `docs/app-store/screenshots/ipad-13/` (2064 × 2752 portrait or 2752 × 2064 landscape split view) |
| iPhone Duo screenshots (optional now; required Apr 2027) | **Recapture** outer `iphone-duo-outer/01` … `04`; inner `iphone-duo-inner/01` … `05` |
| Promotional Text, Description, Keywords | metadata.md (includes required PandaCode fork attribution) |
| Support URL | `https://venky-code.vercel.app/support` |
| Marketing URL | `https://venky-code.vercel.app/` |
| Version | `1.0.0` |
| Copyright | `2026 PandaCode contributors` (matches `LICENSE`) |
| Routing App Coverage File | none |
| Build | **+** → pick the TestFlight build |
| Game Center | off |
| App Review Information → Sign-in required | **ticked** (demo mode removed; provide live isolated test account and paired desktop — see [2.1 App completeness](#21-app-completeness-the-reviewer-cant-use-it)) |
| App Review Information → Contact, Notes | metadata.md (replace `[OWNER REQUIRED]` markers before submitting) |
| Attachment | optional: a 30 s screen recording of a real sign-in and an approval helps 4.8/2.1 questions |
| App Store Version Release | **Manually release this version** (you choose the day) |

**Phased release** (same page, below): choose **Release update over 7-day phased release**.
For a 1.0 it only applies to automatic updates, so it does nothing for new installs; leave it on
for 1.0.1 and later.

## 11. Submit for review

1. Top right: **Add for Review** → **Submit to App Review**.
2. Status goes Waiting for Review → In Review (usually within 24–48 h) → Pending Developer
   Release (or Rejected).
3. Keep the review contact phone and email answered. Reply to questions in **App Review →
   Messages**, not with a new build, unless they ask for one.

## 12. Release and go public

1. When the status is **Pending Developer Release**, open the version and click
   **Release This Version**. It appears on the App Store within a few hours (search takes up
   to a day).
2. Check the listing link (App Information → **View on App Store**) and put it on the website and
   in the README.
3. For every later version: bump `version` in `app.json`, run steps 6, 7, 9, 10 (new
   screenshots only if the UI changed: new captures, then `node docs/app-store/mockups/render.mjs`
   to re-render every set; fill **What's New**), 11 and 12. Use phased release.

## Rejection checklist

What reviewers flag for an app like this, and what we did.

### 2.1 App completeness: the reviewer can't use it

Risk: the app is useless without a VENKY Code desktop computer signed in to the same account, and
the reviewer has none. That reads as "can't access content" and is the most common rejection
for companion apps.

Requirement: Demo mode was removed from mobile builds in `ee645d7`. Before submitting to App
Review or Google Play, provision a dedicated **isolated test GitHub account** and a continuously
running **live paired desktop** running VENKY Code with harmless sample tasks and "Allow remote
control" enabled. Supply pairing instructions in App Review Notes.

### 4.8 Login services: GitHub sign-in without Sign in with Apple

Rule: an app that uses a third-party login for the user's primary account must also offer an
equal login option (Sign in with Apple or another privacy-preserving login that limits data to
name and email, lets the user hide email, and doesn't track).

**Developer-companion exemption justification:** Guideline 4.8 lists exceptions including apps
that use only their own account system and client apps for a specific third-party service whose
users must sign in to that service directly
(<https://developer.apple.com/app-store/review/guidelines/#login-services>). VENKY Code has no
accounts of its own. GitHub sign-in here is not a social or convenience login — it is the
identity that pairs the mobile companion directly to the user's own GitHub-authenticated
developer desktop app running coding agents, and the relay uses the numeric GitHub user ID solely
to discover that user's devices. A Sign in with Apple account could never reach a paired desktop
unless the desktop also implemented Apple sign-in. The OAuth device flow requests **zero scopes**
(no email, no repositories) and nothing is used for tracking. Include this explanation in the
App Review Notes (already in [metadata.md](metadata.md)).

Risk: **medium**. Reviewers sometimes apply 4.8 to any third-party login.

**Fallback if Apple requests it:** Reply in App Review → Messages with the justification above
and a screen recording showing the desktop and phone signing in with the same GitHub account. If
App Review holds the rejection, add **Sign in with Apple** as an equal login option across
`relay/` (verify Apple identity tokens alongside GitHub), `src-tauri/src/remote/` (desktop sign-in
flow so both ends share the identity), and `mobile/src/connect/` (native `expo-apple-authentication`
button). Plan that cross-stack change before appealing a second round.

### 5.1.1(v) Account deletion

Rule: an app that lets you create an account must let you delete it in the app.

Done: **Settings → Delete account** on mobile (and `remote_delete_account` on desktop plus
`POST /connect/api/account/delete` on the web companion in the `0.3.54` PR). It calls the relay's
`DELETE /v1/account`, which deletes the account and every device on it, clears in-memory rate
buckets, and closes their sockets; the client signs out and forgets its keys. It does not touch
the user's GitHub account; the support page (`/support#delete`) explains how to also revoke the
OAuth app in GitHub settings.

### 2.5.2 Downloading or executing code

Rule: apps may not download, install or execute code that changes the app's features.

Done: the app runs no code it downloads. Prompts and replies are text and Markdown, drawn as
text. Coding agents run on the user's own computer, and the phone/iPad only sends requests and
shows results. No OTA JavaScript updates are enabled in the store build (no `expo-updates`). Say
it in the notes; the "never runs code" line is in the description too.

### 4.2 Minimum functionality

Risk: "just a web view" or "a thin remote". Done: native screens throughout (native tab bar,
headers, sheets, Liquid Glass, iPadOS/tablet split view), an inbox across computers, live
streaming, approvals, questions, steering, new tasks, an offline outbox, and per-task model and
permission settings.

### 2.3 Accurate metadata

Screenshots must show the **real VENKY Code app UI** from a live isolated test account/paired
desktop (demo mode was removed; all currently committed PNGs are disqualified). The description
says what it needs (the desktop app and a GitHub account) and includes the required PandaCode
fork notice. Keywords hold no other companies' trademarks.

### 5.1.1 Privacy policy and data

The privacy policy URL (`https://venky-code.vercel.app/privacy`) must be live and cover the
desktop app, mobile app, web companion, and relay. The App Privacy answers and Play Data safety
form must match it and the code ([metadata.md](metadata.md)).

### Export compliance

The app encrypts messages end to end itself with standard, published algorithms (X25519,
HKDF-SHA256, XChaCha20-Poly1305, from the open-source `@noble/*` libraries), in addition to
HTTPS. That is not exempt "uses only Apple's encryption" use, so the answer is **standard
encryption algorithms** (step 8).

> **Not legal advice.** The following is our understanding. Confirm it with legal counsel before
> you rely on it.

- US export rules (EAR): a free consumer app that uses standard encryption for its own data is
  usually **mass market**, ECCN **5D992.c**, under License Exception **ENC §740.17(b)(1)**.
  That needs no license for most countries.
- Under BIS's **March 2021 rule**, mass-market encryption software like this **typically needs no
  annual self-classification report**; the report remains required only for certain specified
  items (such as chips, components, or kits). Confirm current `15 CFR §740.17(b)(1)` and
  Supplement 8 to Part 740 with counsel / App Store Connect at submission time; if a report is
  required for your case, it is due to BIS and the NSA by **February 1** for the prior year.
- The source is public on GitHub. Publicly available encryption source code is generally not
  subject to the EAR (`§734.3(b)(3)`, `§742.15(b)`), but the compiled App Store binary is still
  an export, which is why Apple asks.
- **France** requires a declaration (ANSSI) to supply products with encryption there. Either file
  it and answer Yes in step 8, or leave France out of availability for 1.0.
- Apple only needs a CCATS or other documents for proprietary or non-standard encryption. We
  use none.

## Android and Google Play

Same app, package `ai.venky.mobile`.

1. **Generate a permanent Android release keystore locally** using
   `scripts/release/init-android-keystore.sh` (interactive, `umask 077`, never commits a keystore)
   and upload the four secrets it prints (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`,
   `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) via `gh secret set`. Without them, production
   `release.yml` fails closed (use `preview.yml` for debug-signed `-development.apk` QA builds).
2. Play Console → **Create app**: name `VENKY Code`, App, Free, accept the declarations.
3. The two variables from step 5 already apply: EAS environments are shared across
   platforms.
4. `npm run build:android` (`eas build -p android --profile production`) makes an `.aab`;
   `eas build -p android --profile preview` makes an installable internal APK (`buildType: "apk"`).
   Upload the first `.aab` by hand (Testing → Internal testing → Create release), because Play
   needs one manual upload before the API works. Later: `npm run submit:android`
   (`eas submit -p android --latest`) with a Google service account key (Play Console → Setup → API access).
5. **App content**:
   - Privacy policy: `https://venky-code.vercel.app/privacy`
   - Ads: No
   - App access: choose **All or some functionality is restricted** and provide the isolated live
     test GitHub account paired to a running VENKY Code desktop (demo mode has been removed)
   - Data safety: align with Apple App Privacy ([metadata.md](metadata.md#google-play-data-safety-alignment)):
     **User IDs**, **Device or other IDs**, and **Other info** (device names, platforms, public
     keys, GitHub avatar URL) — all collected, not shared, encrypted in transit, deletable in-app
   - Account deletion: in-app path (**Settings → Delete account**) plus web instructions URL
     `https://venky-code.vercel.app/support#delete`
   - Target audience: 18+, not for children
6. **12-tester / 14-day closed test requirement:** New personal Google Play developer accounts
   must run a closed test with **at least 12 opted-in testers for 14 continuous days** before
   production access is granted. Start recruiting and testing early.
7. **Store listing**: reuse the name, short description (80 max;
   `See and answer the coding agents on your computers.`, 51 chars), full description (including
   the required PandaCode fork attribution), real phone/tablet screenshots (1080 × 1920 or larger,
   16:9 or 9:16), and a regenerated **feature graphic (1024 × 500)** — the committed
   `docs/app-store/banners/play-feature-1024x500.png` is **disqualified** (shows `"PandaCode"` and
   `"Download on the App Store"`).
