# App Store screenshots

> **DISQUALIFIED EXISTING ASSETS (must be recaptured before submission):** Every PNG currently committed under
> `docs/app-store/` was captured **before** demo mode was removed (`ee645d7`) and/or still displays the legacy
> `PandaCode` name or wrong store copy:
> - `docs/app-store/screenshots/iphone-6.3/*.png` (6 files) — PandaCode header & demo data/UI
> - `docs/app-store/screenshots/iphone-6.9/*.png` (6 files) — rendered from the same disqualified captures
> - `docs/app-store/screenshots/iphone-duo-inner/*.png` (5 files) — PandaCode header & demo badge
> - `docs/app-store/screenshots/iphone-duo-outer/*.png` (4 files) — PandaCode header & demo projects
> - `docs/app-store/mockups/captures/*.png` (6 files) — pre-demo-removal source captures
> - `docs/app-store/banners/play-feature-1024x500.png` — shows `"PandaCode, now on iPhone."` and `"Download on the App Store"`
> - `docs/app-store/live-activity-lock-screen.png` — shows `"PandaCode"` and carries an alpha channel (`RGBA`)
> - Other PNGs in `docs/app-store/banners/` must also be audited and re-rendered from `banners.html` after fresh captures land.
>
> Recapture every slot from a **real VENKY Code build** signed in to an isolated test GitHub account paired to a
> sanitized test desktop.

## Sizes and App Store Connect slots

Apple's spec: https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications.
PNG or JPEG, RGB, no alpha, up to 10 per size. A wrong size fails the upload ("resolution not
supported").

| App Store Connect slot | Folder (`docs/app-store/screenshots/`) | Pixels | Needed |
|---|---|---|---|
| iPhone 6.3" (Dynamic Island, medium display) | `iphone-6.3/` | **1206 × 2622** portrait | **Required** |
| iPhone 6.9" (Dynamic Island, large display) | `iphone-6.9/` | **1320 × 2868** portrait | Optional; shown on the larger iPhones instead of a scaled 6.3" set |
| iPad 13" (iPad Pro 13-inch) | `ipad-13/` (create on recapture) | **2064 × 2752** portrait or **2752 × 2064** landscape | **Required** (`mobile/app.json` sets `ios.supportsTablet: true`) |
| iPhone Duo, outer display | `iphone-duo-outer/` | **1398 × 2034** portrait | Optional now; required for apps built with the iOS 27.1 SDK from April 2027; adds the "Optimized for iPhone Duo" badge |
| iPhone Duo, inner display | `iphone-duo-inner/` | **2853 × 2007** landscape | Same as outer |

Upload each folder's files in file order; the first three show in search results.

Why iPad 13" is required: `mobile/app.json` sets `ios.supportsTablet: true` (enabling native iPadOS, pending real
build and device verification). Capture the responsive split view (`src/ui/split.tsx`) on an iPad Pro 13-inch
simulator or device once Apple credentials and a live paired test desktop are available.

Rules:

- Check sizes before uploading:
  `sips -g pixelWidth -g pixelHeight -g hasAlpha docs/app-store/screenshots/*/*.png`
  (`hasAlpha: no` everywhere). `render.mjs` also fails if a file comes out at the wrong size.
- iPhone shots are portrait. Duo inner shots are landscape (the split view); outer shots portrait. iPad 13" shots may be portrait (`2064 × 2752`) or landscape (`2752 × 2064`, split view).
- Real app UI captured from a test account paired to a sanitized test desktop (demo mode has
  been removed from mobile builds). Use fictional computers, projects and logins so no personal
  data shows. A caption and a device frame around the UI are fine; don't show features the app
  doesn't have (2.3.3). The app icon (`mobile/assets/images/icon.png`) is flattened 1024 × 1024
  RGB with no alpha channel as required by App Store Connect.
- Status bar in captures: full battery, full signal, 9:41. In the simulator:
  `xcrun simctl status_bar <udid> override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3`.

## iPhone sets (6.3" and 6.9") — DISQUALIFIED, recapture required

The same six pages at two sizes. Each is a two-line caption above a phone frame holding one
capture from `docs/app-store/mockups/captures/`. Light and dark alternate.

| # | File | Capture | Caption (line 1 / line 2) |
|---|---|---|---|
| 1 | `01-inbox.png` | `inbox-light.png`: the Inbox across computers | Every agent, / one inbox. |
| 2 | `02-task.png` | `task-dark.png`: a task's conversation | Talk to the agent, / not the laptop. |
| 3 | `03-approval.png` | `approval-light.png`: a task waiting on an approval | Approve tool calls / from anywhere. |
| 4 | `04-working.png` | `working-dark.png`: a run in progress | Watch it work, / live. |
| 5 | `05-new-task.png` | `new-task-light.png`: New task, choosing a computer | Pick a computer, / start a task. |
| 6 | `06-settings.png` | `settings-dark.png`: Settings, appearance and wallpaper | Light, dark, wallpaper. / Make it yours. |

## iPad 13" set (`ipad-13/`) — Required, not yet captured

Because `ios.supportsTablet: true`, capture at least 3–5 iPad Pro 13-inch screenshots (`2752 × 2064` landscape split view or `2064 × 2752` portrait) from a real paired VENKY Code build:

1. `01-side-by-side.png` — Inbox sidebar + active task conversation
2. `02-approval.png` — Pending approval in split view
3. `03-working.png` — Live streaming run with tool trace
4. `04-new-task.png` — New task sheet / pane
5. `05-settings.png` — Settings (centered wide layout, appearance/wallpaper)

## iPhone Duo sets — DISQUALIFIED, recapture required

Originally captured on an iPhone Duo simulator (Xcode 27.1, iOS 27.1) **before demo mode was removed**, showing legacy `PandaCode` branding. All files in `iphone-duo-inner/` and `iphone-duo-outer/` must be recaptured from `docs/app-store/mockups/captures/duo/` on a real paired VENKY Code build.

Inner display, `iphone-duo-inner/` (2853 × 2007, landscape split view: sidebar, pane, glass rail):

| # | File | Capture | Headline |
|---|---|---|---|
| 1 | `01-side-by-side.png` | `inner-task-dark.png` | Your inbox and the agent, side by side. |
| 2 | `02-approval.png` | `inner-approval-light.png` | Approve tool calls without losing your place. |
| 3 | `03-working.png` | `inner-working-dark.png` | Every task in view, watch one work. |
| 4 | `04-new-thread.png` | `inner-new-light.png` | Pick a project, start a task. |
| 5 | `05-settings.png` | `inner-settings-dark.png` | Light, dark, wallpaper. Make it yours. |

Outer display, `iphone-duo-outer/` (1398 × 2034, portrait single column):

| # | File | Capture | Headline |
|---|---|---|---|
| 1 | `01-inbox.png` | `outer-inbox-light.png` | Every agent, / one inbox. |
| 2 | `02-task.png` | `outer-task-dark.png` | Talk to the agent, / not the laptop. |
| 3 | `03-approval.png` | `outer-approval-light.png` | Approve tool calls / from anywhere. |
| 4 | `04-working.png` | `outer-working-dark.png` | Watch it work, / live. |

Capturing Duo screens:

1. `xcrun simctl create 'Duo Shots' com.apple.CoreSimulator.SimDeviceType.iPhone-Duo`, boot it,
   install a simulator build (`npx expo run:ios -d <udid>`, or an existing
   `Debug-iphonesimulator/VENKY Code.app` with `xcrun simctl install`), set the status bar as above.
2. Open the app and sign in with a test GitHub account paired to a sanitized test desktop. Light/dark: `xcrun simctl ui <udid> appearance light|dark`.
3. Fold or unfold: `simctl` has no fold command. Use VENKY Code's simulator tools
   (`venky_simulator_manage` action `pose`: `closed` shows the outer display, `open` or
   `book` the inner one in landscape) or the fold control in Simulator/Xcode's Device Hub.
4. The two displays are separate screens: `xcrun simctl io <udid> screenshot --display=primary out.png`
   is the outer display (1398 × 2034) and `--display=primary-1` the inner one (2853 × 2007,
   already landscape). Both come out at the App Store size.
5. A fresh launch avoids a dev-build warning toast and a stray black circle that can appear in
   the inbox header rail after navigating back to it; check each capture before using it.

## Banners & Google Play graphic — DISQUALIFIED, re-render required

`docs/app-store/banners/play-feature-1024x500.png` currently shows legacy `"PandaCode, now on iPhone."` and `"Download on the App Store"` copy, and `mockups/banners.html` consumes captures from `mockups/captures/`. Re-render all banners with `node docs/app-store/mockups/render-banners.mjs` only after replacing `mockups/captures/` with real VENKY Code captures and updating Google Play copy.

## Re-rendering

Sources are in `docs/app-store/mockups/`:

- `index.html`: the iPhone page (`index.html?<n>` shows shot n; the `shots` table holds each
  caption and capture), styled by `mockup.css`, laid out at 1320 CSS px wide.
- `duo.html`: the Duo page (`duo.html?inner&<n>` or `duo.html?outer&<n>`; its `shots` table
  holds headlines and captures from `captures/duo/`). It reuses `mockup.css` for the paper,
  bamboo and type.
- `render.mjs`: the list of sets (folder, page, pixel size, design width, file names). Add an `ipad-13` entry when recapturing.

To change a caption, edit `shots`; to change a screen, replace its capture with a new screenshot
of the same name. Then, from the repo root:

```sh
node docs/app-store/mockups/render.mjs                 # every set
node docs/app-store/mockups/render.mjs iphone-6.3      # one or more sets by folder name
```

It uses the repo's Playwright with Google Chrome (`channel: 'chrome'`). Each page is laid out
at its design width and scaled to the set's size with `deviceScaleFactor`, so 6.9" and 6.3"
come from the same layout. It overwrites the files in each set's folder and stops with an error
if any PNG is not the exact size. To add a size, add a line to `sets`.

## App preview video (optional)

Not planned for 1.0. If you add one: 886 × 1920 portrait, 15–30 s, H.264, recorded from a test account paired to a sanitized test desktop.
