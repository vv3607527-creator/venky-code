# VENKY Code Connect on the web

The Astro marketing site and Expo native routes did not provide a companion manifest, installable entry or service worker. The companion now builds from [mobile/pwa](../mobile/pwa) at **/connect/**, independently of the desktop Vite project. A public URL has not been deployed. The owner chose to keep live verification blocked.

## Supported surface

- iPhone and iPad layout with safe-area spacing, portrait and landscape checks, touch controls and standalone display metadata. The build derives 180, 192 and 512 pixel icons from the existing companion icon.
- A versioned worker caches only the build inventory, including the canonical directory URL. It ignores query strings, other origins and API requests. An offline restart displays the shell. It cannot show account data, queue a task or contact a host offline.
- Use the same GitHub account as the desktop. After the device flow, select an online computer that has remote control enabled. On the desktop, select the minimum scope needed under Settings → Remote access → Pairing code. The web companion can read the QR image locally or accept the six digits. Confirm the target and explicitly press Pair. The QR contains only a version, host identifier and one-use code. It is sensitive until used, cancelled or expired. The native companion accepts manual codes on the Computers tab. It has no camera scanner.
- The web client reads task lists and recent messages, sends text, stops a task and previews changed files and staged or unstaged diffs. It uses the existing encrypted Connect request/response format, checks freshness, limits responses to the selected host and waits for fresh presence after a disconnect. A changed host key is excluded for the rest of the page session. Interrupted commands are not replayed. Select the task again to read newer messages. There is no mobile shell, arbitrary filesystem access or file editing RPC.
- A fresh browser key lives in memory. Sign out before closing to revoke this browser device. Reloading loses the key. If a tab closes without signing out or connectivity fails during logout, revoke the stale Web device from the desktop. The app attempts logout at 55 minutes and the secure cookie lasts up to an hour. A backgrounded browser may delay the timer.

## Authorized staging prerequisites

The existing CI dispatcher builds with both root and mobile locks on the runner. The build command is `node mobile/pwa/build.mjs`. The output is `mobile/pwa/dist/`. Serve its contents under `/connect/` on a dedicated HTTPS origin with the directory index enabled. Mount [gateway.mjs](../mobile/pwa/gateway.mjs) ahead of the asset service, including for the service worker script. Use a valid certificate, correct JavaScript and manifest MIME types and no redirects on the canonical directory entry. The gateway redirects the bare /connect path to /connect/ and asks clients to revalidate the entry, manifest and service worker.

| Binding | Purpose |
|---|---|
| `ORIGIN` | Exact dedicated HTTPS origin without trailing slash. |
| `ASSETS` | Static service containing the built directory. |
| `RELAY` | Private service binding to the configured staging Connect worker. |
| `LIMIT` | IP rate limiter for the device flow. Allow the documented polling cadence. |
| `GITHUB_CLIENT_ID` | Device flow enabled for the same OAuth app that the isolated relay verifies. Keep its client secret on the relay. |

The gateway checks origins and methods and uses Secure, HttpOnly, SameSite=Strict cookies. OAuth and relay credentials must never enter page JavaScript, logs, screenshots, URLs or cached responses. The QR photo is decoded in the browser and discarded. Camera or file-picker behavior on physical iOS remains unverified. Prefer typing the code on a shared device.

## Verification boundary

[Eight isolated checks](https://github.com/vv3607527-creator/venky-code/actions/runs/50593117176) exercise an in-memory gateway with fake upstream responses, icon dimensions, mobile Chromium and WebKit layout, actual offline shell reload after origin shutdown, a synthetic encrypted peer, wrong-host rejection, send/stop, staged file review and reconnection. [Xcode Safari](https://github.com/vv3607527-creator/venky-code/actions/runs/50593117304) used the simulator's loopback origin and exercised the built entry in a normal browser tab. The [Phase 3 companion run](https://github.com/vv3607527-creator/venky-code/actions/runs/50600250741) at [47becd0](https://github.com/vv3607527-creator/venky-code/commit/47becd00d6b87779c91d34ee60945ce2cf0f51e0) passed nine checks. It exercised the built assets through a loopback TLS server with a disposable certificate. The Chrome and WebKit layout checks exercise the Safari standalone flag and verify that the installation hint disappears. The OAuth and Connect responses come from fixtures. Live authentication and Home Screen installation remain on hold.

The latest isolated browser suite again passed all nine checks. Branded Safari on iPhone 17 Pro (402 × 714 CSS pixels) and iPad Pro 13-inch M5 (1032 × 1290 CSS pixels) passed the canonical entry, standalone manifest, responsive layout and active worker assertions with Xcode 26.2. [Latest fixture suite](https://github.com/vv3607527-creator/venky-code/actions/runs/50634192560) · [66a6a88](https://github.com/vv3607527-creator/venky-code/commit/66a6a88fd0f3a63d9477fe70032f098ae302d68b) · [Final Safari run](https://github.com/vv3607527-creator/venky-code/actions/runs/50633767948/job/156238256874) · [1710aa5](https://github.com/vv3607527-creator/venky-code/commit/1710aa5d052c21af48690120b4d616776cd1c1e9)

After separate authorization, open the dedicated HTTPS entry on the test devices and follow [Apple’s installation guide](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/27/ios/27). Verify Add to Home Screen, standalone launch and the icon. Check a cold offline reopen, reconnect, OAuth cancellation and expiration, a new QR, scope denial, a disposable task and session revocation. Check hardware keyboard, software keyboard, safe areas and background recovery. Do not attach authenticated screens. No new account, enrollment or deployment is part of the current QA run.

## Phase 4 rerun

The [isolated companion suite](https://github.com/vv3607527-creator/venky-code/actions/runs/50640124350) passed **10 of 10** checks on `f5f0f86`. The existing nine checks cover built assets over a disposable HTTPS origin, correctly scoped standalone manifest and icons, worker registration and offline restart, responsive portrait and landscape layouts, keyboard focus, synthetic upstream device sign-in, and paired-device and reconnect interactions. The added case checks authorization pending, slow-down, expiry, denial, rate limiting, missing flow and logout with a mismatched synthetic device. It observes upstream calls and session cookies to confirm these states cannot register a relay device.

The [branded Safari rerun](https://github.com/vv3607527-creator/venky-code/actions/runs/50639245188) at `45fd1b8` passed the visible entry, responsive layout, manifest and active worker on both iPhone 17 Pro and iPad Pro 13-inch M5 with iOS 26.2. The [Android rerun](https://github.com/vv3607527-creator/venky-code/actions/runs/50639245160) at the same commit passed build, installation, offline fixture use and uninstall on both x86_64 emulator profiles. The [mobile and relay run](https://github.com/vv3607527-creator/venky-code/actions/runs/50639245224) passed 141 mobile and 17 relay tests, both typechecks, and mobile lint.

Physical Apple device checks, actual Home Screen installation, cold offline launch from the installed icon and live authentication require explicit approval. Native Android ARM hardware and production signing/Store checks remain untested. The prerequisites above describe the required installation origin and gateway behavior.

## 0.3.54 candidate PR updates (unreleased, not yet deployed)

The `0.3.54` candidate PR adds:
- **`mobile/pwa/wrangler.jsonc` (`venky-connect`):** Cloudflare Worker deployment config with static `./dist` assets, `RELAY` service binding (`venky-relay`), `LIMIT` rate limiter, and `ORIGIN`/`GITHUB_CLIENT_ID` placeholders (no hardcoded `account_id` or secrets). Manual deploy workflow: `.github/workflows/deploy-connect.yml`.
- **Gateway fixes (`mobile/pwa/gateway.mjs`):** `GET /connect/api/health`, `POST /connect/api/account/delete` (proxies `DELETE /v1/account`, clears `__Host-connect` and `__Host-device` cookies), media-type parsing accepting `application/json; charset=utf-8`, and streaming byte-capped request body reading (`<= 1024` bytes) instead of rejecting missing `Content-Length`.
- **PWA metadata & icons:** `mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `apple-mobile-web-app-title`, and a padded `maskable` icon generated by `build.mjs`.
- **Client parity (`mobile/pwa/client.ts`):** streaming `agent.events` / `run.finished`, `approval.respond`, `input.respond`, `task.start`, and confirmed `Delete account`.

**Live status:** No public URL is deployed yet (`BLOCKED` on owner Cloudflare/OAuth configuration). Physical iPhone/iPad Home Screen installation, cold offline relaunch, camera QR picker, and live pairing remain **NOT TESTED**.
