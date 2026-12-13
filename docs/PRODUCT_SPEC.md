# TestMyDevice — V1 Product Specification

**Status:** Approved product baseline for implementation<br />
**Repository:** DeviceLab<br />
**Product name:** TestMyDevice<br />
**Positioning:** A local-first browser test bench for a guided device check, selected browser APIs, and separate user-reported hands-on observations.<br />
**Version:** V1 — seven-step Smart Device Health Check, pre-purchase phone inspection, local reports, optional arcade games, and Pocket Lab experiments<br />
**Primary platform:** Mobile web<br />
**Stack:** React + TypeScript + Vite

---

## 1. Product definition

TestMyDevice is a browser-based utility that helps people inspect browser-rendered screen patterns and received touch input, try practical browser-assisted checks for audio, vibration, camera preview, and exposed sensors, and save a clear record of what the browser observed and what the user noticed. Selected device checks can be appended to local inspection reports; they describe API activity and subjective impressions, not certified hardware condition. Pocket Lab remains an optional experiment area with its own non-reporting mode.

The V1 experience should feel like a focused inspection instrument, not an administrative dashboard or a collection of unrelated web demos. The seven-step Smart Device Health Check is the guided workflow; individual checks remain discoverable in the picker, and a dedicated pre-purchase phone inspection pairs that same browser check with a separate hands-on checklist. All results stay local by default and preserve the difference between browser evidence and user-reported observations.

### Visual and interaction direction

The selected direction is **B — Arcade Sampler**: acid-lime ground, aubergine ink, warm-ivory work surfaces, pixel/mono display accents with plain-sans instructions, and tomato-red marks reserved for browser-received pointer input. The phone-first home pairs a clear full-check action and a **Select manual tests** link with a powerable CRT containing a small, opt-in Dino Dash game. The game is local-only, reads no device data, and keeps its temporary score out of reports. CRT and game sounds are synthesized locally and follow the shared sound preference. Keep the display player pattern-first, with real browser-rendered patterns as its visual material. Use hard rules and square controls, not a generic dashboard, glass blur, invented metrics, or decorative heat maps. Pocket Lab readouts use source labels and explicit caveats rather than a combined device score. Motion is brief and state-led, implemented with lightweight CSS rather than video or canvas; reduced-motion preferences remove ambient motion and provide a static-obstacle game treatment. Display colors in the player remain isolated from the app theme.

### Product promise

- Start testing in a mobile browser; no installation or account is required.
- Explain what each pattern or touch exercise is for before the user starts it.
- Keep tests and report data on the device by default.
- State clearly what was rendered, what the user observed, and what the browser cannot determine.

### What browser-assisted checks do and do not establish

- **Screen:** the browser displays color, gradient, contrast, detail, and motion patterns for the user to inspect. Browser evidence records which patterns the app rendered; it does not inspect or measure the physical panel, identify dead pixels, or measure refresh/response time.
- **Touch:** the page records pointer events it receives during drawing, grid, edge, and multitouch tasks. Finger-task evidence counts touch input only. These events do not certify the touchscreen controller or measure physical sampling rate or latency.
- **Selected device checks:** the browser can generate speaker-test tones, analyze a live microphone level, report whether a vibration request was accepted, show a local camera preview, and return sensor readings where exposed. These checks record only what the browser API did and the user's own impression; they do not prove output routing, physical movement, camera quality, sensor calibration, or hardware condition.
- **Device information:** values are reported by browser APIs and may be approximate or unavailable; the app does not infer a phone model or internal component condition.
- **Not reliably tested from a web page:** battery health, charging hardware, physical button function, network hardware quality, internal damage, or definitive speaker/camera/microphone condition. Use manufacturer diagnostics and hands-on checks for these.
- **Reports:** browser evidence and the user's own impression are separate fields. Unsupported APIs and incomplete/denied checks remain unsupported or inconclusive; they are never silently converted into hardware failures. No browser result is a diagnosis or hardware certification.

### Product principles

1. **Honest results:** browser-based inspection is not a hardware certification. Never turn observations into a universal health score.
2. **Local first:** no V1 backend, account, upload of test data, or third-party analytics.
3. **Permission minimal:** screen and touch tests request no microphone, camera, or sensor access. Microphone, camera, and sensor capture starts only after the user chooses its specific action; vibration is requested only after a tap. Pocket Lab experiments follow the same per-tool opt-in rule.
4. **User controlled:** fullscreen, tests, report creation, export, and deletion are initiated by the user.
5. **Resilient:** unsupported APIs and interrupted sessions produce understandable states, not broken workflows.
6. **Accessible:** the normal application works with keyboard, screen readers, reduced motion, and small viewports.
7. **Modular:** every diagnostic is registered and reported through shared contracts; modules do not become a single hard-coded page.

## 2. Audience and user jobs

| Audience | Job to be done in V1 | Main entry point |
|---|---|---|
| Everyday phone owner | Check for visible display issues and try the touchscreen | Home → Display Lab or Touch Lab |
| Second-hand buyer or seller | Run browser-assisted checks and record separate hands-on observations before a transaction | Home → Pre-purchase phone inspection |
| Repair technician | Run individual checks and keep a concise, user-observation-based record | Test catalog → individual test → report |

V1 serves these audiences with one test engine. The guided buyer/seller handoff workflow, technician accounts, customer management, and shop features are future work, not V1 commitments.

## 3. V1 scope

### Included

- Responsive application shell with adaptive System / Light / Dark theme.
- Phone-first home centered on the Smart Device Health Check and a direct individual-test picker; optional games and sensor experiments stay secondary.
- A resumable seven-step Smart Device Health Check that reuses the existing display, touch, speaker, microphone, vibration, camera-preview, and sensor routes and appends each recorded result to one local report.
- A dedicated pre-purchase phone inspection with six hands-on checklist items, explicitly stored as user observations rather than browser evidence, plus an optional Smart Check that reuses the same local inspection report. Do not request or collect IMEI or serial numbers.
- A test picker for individual display patterns, touch exercises, and browser-assisted speaker, microphone, vibration, camera-preview, and sensor checks, with optional local inspection sessions to group results and context into one resumable report.
- An optional Play page with the Metal Detector magnetic-field game, short tap/memory games, and direct Pocket Lab tool links beneath Star Catch. Games are just for fun; scores are not diagnostic or reported.
- Display Lab with solid colors, grayscale, gradient, contrast/checkerboard, fine-grid, and motion patterns.
- Safe fullscreen player with in-player instructions, navigation, and exit; inline fallback when fullscreen is unavailable.
- Touch Lab with continuous drawing, coverage grid, edge checks, and observed multi-touch tracking.
- Device Information page containing browser-reported environment and capability details.
- Browser-assisted checks for generated speaker tones, live microphone level, vibration requests, local camera preview, and browser-exposed sensors. Each requests access only after a user action and saves aggregate browser observations separately from the user's impression.
- Optional Pocket Lab for permission-gated mic-level and sensor experiments plus a playful relative tilt/field sweep. In Pocket Lab experiment mode, readings remain memory-only and are not report results.
- Normalized results and reports that distinguish browser-recorded task evidence from the user's impression, and preserve unsupported, incomplete, and user-reported outcomes as separate states.
- Local report history, resumable inspection sessions, client-side PDF export, validated JSON backup/restore, and user-initiated plain-text copy/share for support or AI handoff without an account or automatic upload.
- A Help & support route with permission troubleshooting, capability limits, and instructions for reviewing a report before sharing.
- Clear local-storage error and partial-list states that do not imply reports were deleted or hide available backup options.
- Graceful unsupported, denied, interrupted, empty, and error states.
- Offline operation of core tests after the application shell has been cached (M5; see the implementation plan).

### Explicitly out of scope for V1

- Hardware certification or definitive diagnosis of camera, speaker, microphone, vibration motor, battery health, proximity, charging, physical controls, network hardware, or sensor condition. The selected browser-assisted checks only report observable API activity and user impressions.
- Exact phone-model or physical-component identification.
- A universal device-health percentage, certification, or automated dead-pixel diagnosis.
- Accounts, cloud sync, report hosting, shareable report URLs, QR lookup, and server-side storage.
- Repair-shop profiles, customer management, subscriptions, community benchmarks, or advertising.
- Executing imported content or importing arbitrary report data; only versioned, validated TestMyDevice JSON backups are supported.

## 4. Information architecture and navigation

### Routes

| Route | Screen |
|---|---|
| `/` | Home / quick start |
| `/tests` | Choose a display, touch, or device check |
| `/tests/full` | Seven-step Smart Device Health Check and local report progress |
| `/tests/inspection/phone` | Pre-purchase phone inspection with separate hands-on checklist and optional Smart Check |
| `/play` | Optional arcade games |
| `/tests/display` | Display Lab catalog and instructions |
| `/tests/display/:testId` | Display test player/session |
| `/tests/touch` | Touch Lab catalog |
| `/tests/touch/:testId` | Touch exercise/session |
| `/tests/device/:deviceTestId` | Browser-assisted speaker, microphone, vibration, camera, or sensor check |
| `/support` | Permission troubleshooting, scope, and report handoff guidance |
| `/pocket-lab` | Optional, permission-gated Pocket Lab experiments |
| `/device` | Device Information |
| `/more` | Secondary tools, install guidance, and report-backup shortcut |
| `/reports` | Local report history and JSON backup/restore |
| `/reports/:reportId` | Report detail |
| `*` | Helpful not-found page with a route back home |

The player route hides the normal application shell while a test is active. Reloading or navigating away must not leave stale listeners, fullscreen state, wake locks, or an incomplete result that looks like a completed test.

### Navigation behavior

- **Desktop / wide tablet:** a compact horizontal header with the TestMyDevice identity, direct links to Overview, Display Lab, Touch Lab, Pocket Lab, Device Info, and Reports, a local-first indicator, and an appearance control.
- **Mobile:** compact top bar and a five-item bottom navigation for Home, Tests, Play, Reports, and More. Device information and Pocket Lab are reachable from More; Pocket Lab is also linked from Play and stays separate from diagnostics. The full-screen player does not show the app navigation.
- Theme selection is available from the header in System / Light / Dark modes, with keyboard-operable menu behavior.

### Primary workflows

**Smart Device Health Check**

1. Home → Start testing → review the seven steps: display patterns, touch coverage, speaker output, microphone input, vibration request, camera preview, and available sensors.
2. Choose Start guided check to create one local, resumable report. The overview itself requests no device access.
3. Open each existing test module from its guided step. Display fullscreen starts only from its explicit Start gesture and falls back inline; microphone, camera, vibration, and sensor actions begin only after their specific Start/request control.
4. Record browser evidence separately from the user's impression. A user may skip any step; skipped, unsupported, permission-denied, failed, or incomplete states are not treated as success.
5. Continue or resume from the guided flow without replacing the report. Finish with one local report and no combined health score or hardware diagnosis.

**Pre-purchase phone inspection**

1. Home → Start phone inspection; enter an optional label/context without sensitive identifiers.
2. Record six hands-on items: body/glass/frame, physical buttons, ports/charging, calls/connectivity, battery/heat/safety, and ownership/activation. Answers and notes are user-reported manual observations, not browser results.
3. Optionally run the seven-step Smart Check. Its browser results append to the same local phone-inspection report, with optional actions still behind their explicit controls.
4. Review the local report, skip unfinished items honestly, or resume before finishing. Never enter or collect IMEI or serial data; the app cannot verify ownership, battery health, charging hardware, or physical condition.

**Quick display inspection**

1. Home → Select manual tests → Screen, or open Display Lab. Optionally start or resume a local inspection session from the picker to group results.
2. Choose a pattern or start the guided pattern sequence.
3. Read a short explanation and brightness reminder.
4. Explicitly start the player; request fullscreen from that gesture when supported.
5. Inspect patterns, navigate with visible controls or supported gestures, and record an observation.
6. Exit safely and review the result.
7. Save locally or add the result to a report.

**Touch inspection**

1. Home → Select manual tests → Touch, or open Touch Lab. An active inspection session keeps manual results together; standalone saving remains available.
2. Choose Drawing, Coverage Grid, Edge Accuracy, or Multi-touch.
3. Read what the exercise can and cannot establish.
4. Interact with the test surface; the page must not scroll from touch gestures inside it.
5. Finish or exit; record an observation and review the captured interaction summary.

**Browser-assisted device check**

1. Open Tests and choose Speaker output, Microphone input, Vibration / haptics, Camera preview, or Motion & sensor readings. Optionally start/resume a local inspection session first.
2. Read the check-specific scope and privacy note. No permission or capture starts on route entry.
3. Tap the named action to generate tones, request microphone/camera access, request a brief vibration, or start supported sensors. The user can stop live capture.
4. Review the browser observation separately from the physical impression. Denied/unsupported APIs and interrupted checks remain not completed or unsupported; they are not hardware failures.
5. Save the result locally or append it to the active inspection. Reports retain aggregate sensor/mic measurements and browser observations, never raw audio or camera video.

**Optional Pocket Lab tools and Metal Detector game**

1. Open Pocket Lab from Home or Play, or launch the featured Metal Detector game from Home/Play.
2. Choose Sound, Sensors, or Field in the fixed selector; all options stay visible without horizontal scrolling.
3. Opening the page or switching panels starts nothing. Start a tool or game explicitly; unsupported sensors remain unavailable.
4. Metal Detector prefers relative magnetometer pings; when that sensor is unavailable or fails to start, it can use an explicitly requested compass heading fallback labeled in degrees. Neither mode locates metal or objects, and the game never creates a report.
5. Stop or leave. Audio is not recorded; readings and game scores are not saved, reported, or uploaded.

**Report review/export**

1. Open Reports → select a local report; in-progress sessions are labeled and can be resumed.
2. Review date, browser-reported environment, task evidence, user impressions, measurements, and limitations.
3. Copy or share a plain-text support/AI summary, or export a PDF or versioned JSON backup, only after an explicit user action; summaries and PDFs are generated locally.
4. Review any summary or export before forwarding it; nothing is sent automatically. Restore a validated JSON backup by merging reports and skipping duplicate IDs. If local storage is incomplete, show a warning and keep export of available reports enabled.
5. Delete a report or clear all local report data from the reports area.

## 5. Detailed screen specifications

### Screen 01 — Home (`/`)

**Purpose:** make a first useful test obvious and approachable within seconds.

**Content and hierarchy**

1. Compact brand header, local-only indicator, theme control, and phone-sized navigation.
2. A simple retro hero with a short, plain-language intro and a high-contrast **Run a full check** action in both themes. Do not lead with a display-pattern preview.
3. Place **Select manual tests** directly under the full-check action and link it to the individual-test picker.
4. Include a small, interactive CRT with a power toggle and an opt-in Dino Dash mini-game. Power/audio effects are user-triggered and follow the shared sound preference. The game uses no device readings or permissions; its temporary score never enters reports. Keep CRT effects lightweight and honor reduced-motion preferences.
5. A compact Pocket Lab section with the featured Metal Detector game and an All tools link; this creates a useful scroll without starting any sensor. The direct Sound, Sensors, and Field links live in Play directly below Star Catch.
6. A small route to Device information and a recent report only when a saved report exists. Pocket Lab stays optional and separate from core test results.

**Behavior and states**

- Start testing opens the seven-step Smart Device Health Check overview before creating the local report or starting any check. Microphone, camera, vibration, and sensor actions begin only after the user selects the relevant control.
- Start phone inspection opens the dedicated pre-purchase flow; browser checks and hands-on observations are clearly separated and share one local report.
- Select manual tests opens a categorized picker for screen, touch, browser-assisted device checks, and a link to the phone-inspection workflow.
- Play features Metal Detector first, then Star Catch with Sound Meter, Sensor Readings, and Field Explorer links directly beneath it; Color Memory remains a just-for-fun game. Games are not diagnostics and do not create reports.
- Home remains useful at 320 CSS px with no horizontal overflow, readable labels, and touch targets at least 44 CSS px where practical.

### Screen 02 — Display Lab catalog (`/tests/display`)

**Purpose:** let a user choose a visual check with enough context to perform it safely.

**Layout**

- Page title, one-sentence explanation, and estimated total duration for the guided sequence.
- Pattern/test cards grouped as:
  - **Solid colors:** black, white, red, green, blue.
  - **Grayscale and uniformity:** several neutral gray levels and a full white field.
  - **Gradient:** horizontal/vertical smooth ramps for visual banding inspection.
  - **Contrast:** configurable checkerboard patterns.
  - **Fine grid:** high-density visual pattern with optional zoom; label that CSS pixels are not guaranteed to map to physical pixels.
  - **Motion:** moving shapes/bar for subjective blur or ghosting inspection.
- Every card has a plain-language purpose, a short duration, and an optional **What it can’t show** detail.
- A clear guided-check action sits above the individual patterns. Each pattern can be run on its own.

**Behavior**

- Pattern choice is explicit; the user can skip or repeat patterns.
- No test result is inferred merely because a pattern rendered successfully.
- Before a session begins, show instructions and a brightness reminder. Do not attempt to set device brightness from the web app.

### Screen 03 — Test instructions / preflight

**Purpose:** set expectations and obtain a clear, intentional start gesture.

Show:

- Test name and plain-language purpose.
- Numbered steps, expected duration, and controls.
- Limitations: browser rendering can be affected by display scaling, browser chrome, overlays, color management, brightness, and panel characteristics. Fullscreen does not guarantee exclusive control of every physical pixel.
- Brightness reminder: set brightness manually to a comfortable level; avoid maximum brightness for prolonged use.
- Fullscreen availability if known, with inline-mode fallback explained.
- **Begin test** and **Cancel** controls with at least 44×44 CSS px hit targets where practical.

No permissions are requested for V1 display or touch tests.

### Screen 04 — Fullscreen Display Test Player (`/tests/display/:testId`)

**Purpose:** the signature, distraction-free inspection surface.

**Player surface**

- Pattern fills the largest available viewport. Use a dedicated test surface with reset/isolated styles; app theme, transitions, filters, overlays, and app background must not alter pattern colors.
- Initial pattern families: solid-color sequence (black/white/RGB), grayscale steps, gradient, checkerboard, fine grid, and motion.
- Pattern renderer takes explicit, deterministic parameters; it must not depend on a themed UI token for the test color.
- Show a compact control overlay only when requested or at session start. It includes test name, pattern counter, previous/next, instructions, record observation, and a persistent safe exit.
- After inactivity, controls may fade visually but remain keyboard reachable and can be revealed with a tap. Never make the only exit control disappear permanently.

**Interaction**

- Fullscreen is requested only from the user’s **Begin test** gesture. If denied or unsupported, continue in an inline test surface and explain the difference.
- Previous/next buttons are the reliable primary navigation. Horizontal swipe may be supported where it does not conflict with browser back gestures; it must not be the only control.
- Escape exits or opens a short confirmation when the current pattern has an unsubmitted observation. The explicit Exit control is always available.
- Escape from native fullscreen, browser backgrounding, route changes, and component unmount all enter the same cleanup path.
- Orientation changes resize/re-render the pattern; do not force orientation lock.
- Use Screen Wake Lock only when supported and only for an active session. Release it on exit, page hide, loss of visibility, or failure.
- Reduce or disable motion for `prefers-reduced-motion`; the motion test itself must offer a pause/stop control.

**Observation UI**

After the pattern sequence, ask: **“Did you notice anything you want to record?”** Options: “No issue noticed,” “I noticed something,” and “Not sure.” Optional note field. These are user-reported observations, not machine diagnoses.

### Screen 05 — Touch Lab (`/tests/touch`)

**Purpose:** offer independent, repeatable touchscreen exercises.

The catalog has four exercises:

1. **Continuous drawing:** draw across the surface; visualize the path and gaps in received pointer events.
2. **Coverage grid:** touch every available cell; mark cells as touched and show remaining cells. Cells adapt to the surface while aiming for at least 44 CSS px touch targets.
3. **Edge accuracy:** guide the user along edge and corner bands; show the approximate path relative to the test surface.
4. **Multi-touch:** show each active pointer independently and report only the highest concurrent pointer count observed during this session.

**Touch interaction requirements**

- Use Pointer Events and coordinates derived from the active test surface; map grid coverage against the visible grid bounds.
- Track pointer IDs independently; handle pointer down/move/up/cancel and lost capture.
- Only touch pointer input counts toward finger-task evidence. Keep keyboard, mouse, and pen input separate in prompts and saved observations.
- Use pointer capture where appropriate, and `touch-action: none` only on the active test surface.
- Do not disable browser scrolling or gestures outside the active test surface.
- Recalculate dimensions and coordinate mapping after resize or orientation change without discarding already completed cells.
- Clearly label the pointer maximum as **observed in this session**, not the phone’s maximum touch capability.
- Describe interruptions as observed event gaps, not proof of a defective digitizer or a precise latency/sample-rate measurement.

### Screen 06 — Results / session summary

**Purpose:** explain what happened without overstating certainty.

Show each test as its own card with:

- Test name and individual status: Passed, Attention, Failed, Inconclusive, Unsupported, or Not run.
- The source of each observation: **Browser-observed** or **User-reported**.
- Timestamp and duration where available.
- Measurements only when they were actually observed (for example, maximum simultaneous pointers seen).
- Limitations, including why a test is unsupported or inconclusive.
- Actions: **Save to report**, **Run again**, and **Back to tests**.

Do not show a combined 0–100 score, “device health” percentage, or a green “all hardware is healthy” badge. An individual display result of “Passed” must say whether it represents a user reporting no visible issue or a deterministic software check.

### Screen 07 — Device Information (`/device`)

**Purpose:** provide useful browser-reported facts without pretending to identify hidden hardware.

Display groups:

- **Screen:** `screen.width`/`screen.height` and viewport CSS pixel dimensions, device pixel ratio, orientation, and color depth when exposed.
- **Browser environment:** user-agent string or a browser-family summary where available, platform information when exposed, current language, and page protocol (HTTPS status).
- **Capabilities:** Pointer Events, touch-event observations, fullscreen, Screen Wake Lock, and orientation API support where detectable.
- **Limitations:** refresh rate, exact panel model, physical resolution, battery health, and components are not reliably available from the browser. Do not present a guessed refresh rate or model.

Label every value as browser-reported or observed. Do not use this screen for device fingerprinting or send values to a server.

### Screen 08 — Browser-assisted device check (`/tests/device/:deviceTestId`)

**Purpose:** make selected browser APIs useful for an inspection while keeping privacy, limitations, and user agency explicit.

- Offer Speaker output, Microphone input, Vibration / haptics, Camera preview, and Motion & sensor readings from the test picker.
- Route entry starts no audio, camera, vibration, or sensor request. Each API or capture starts only after its named user action; camera and microphone receive only their needed media constraint.
- Speaker output generates a short, gentle tone sequence only on tap. State that the browser cannot confirm the output route.
- Microphone input displays relative dBFS only. Analyze locally in memory; never record or persist samples.
- Vibration requests use brief patterns after a tap. Save browser acceptance separately from what the user felt.
- Camera shows a local live preview; do not capture stills or video. Stop tracks on Stop, page hide/page exit, route change, and unmount.
- Sensor capture starts only after a tap and stops on Stop, page hide/page exit, route change, and unmount. Save only browser-reported aggregate values and API observations in report mode.
- After a check, show the browser evidence and user impression as distinct sources. Denial/interruption is inconclusive; missing API is unsupported, not failed. A completed browser action alone is not a hardware pass.
- Results can stand alone in local history or append to an in-progress inspection session. Store no raw audio, image, or video.

### Screen 09 — Reports (`/reports` and `/reports/:reportId`)

**Report list**

- Newest first; show local date, report ID, number of tests completed, and attention/inconclusive count.
- Empty state explains that reports are saved on this device and offers a first browser-assisted check.
- Provide delete-one and clear-all actions with confirmation and keyboard access.

**Report detail**

1. Report ID, local creation date/time, and optional user-entered device label (for example, “Phone being inspected”).
2. Browser-reported environment snapshot.
3. Individual tests and their results, with browser evidence, user impression, and unsupported/incomplete distinctions kept separate.
4. Measurements and user notes, each clearly sourced.
5. Limitations and report disclaimer.
6. **Copy summary**, **Share summary** when Web Share is available, and **Export PDF** actions.

Generate summaries and PDF client-side. Every handoff action is user initiated; review the copied/shared/downloaded content before forwarding it. The plain-text summary omits the raw user-agent string and includes relevant evidence, impressions, measurements, limitations, and browser-reported context. Reports remain useful without an account or network. V1 does not create a hosted link or QR lookup; there is no telemetry.

### Screen 10 — Pocket Lab (`/pocket-lab`, optional)

**Purpose:** offer approachable, clearly optional microphone and sensor experiments without presenting them as proof of device health.

- Present Sound meter, Sensor readings, and Field explorer through a fixed three-option selector; no horizontal scrolling is needed.
- Keep each input off until its own explicit Start action. No prompt occurs on route entry or panel selection.
- Use one concise privacy note: audio is analyzed live and never recorded; Pocket Lab experiment readings are not saved, reported, or uploaded.
- Sound displays a live mic-relative dBFS level only; it is not calibrated dB SPL.
- Sensor readings show available pressure, magnetic field, ambient light, and short-session step-cadence estimates in source units; unsupported/blocked metrics remain clearly labeled.
- The separate featured Metal Detector game in Arcade/Home prefers relative magnetic-field pings and may offer a clearly labeled, permission-gated compass heading fallback. Neither mode locates metal or objects; it must never guide utility checks or drilling.
- Stop all readings on Stop, hidden page, page exit, route change, or unmount. In this experiment route, no reading becomes a report/PDF; report-mode sensor capture is limited to the separate `/tests/device/sensors` check.
- See [Pocket Lab specification](POCKET_LAB_SPEC.md) for experiment-mode privacy, lifecycle, safety, and acceptance requirements.

## 6. Visual system and accessibility

### Direction and tokens

System / Light / Dark themes adapt the Arcade Sampler palette. The light canvas is acid lime, with aubergine ink, warm-ivory input surfaces, and tomato-red pointer marks. Dark mode uses aubergine as its ground with warm-ivory text and lime actions. Pointer marks represent observed browser input; they are never decorative.

| Token | Light | Dark |
|---|---|---|
| App background | `#D8F14F` | `#211637` |
| Surface | `#F5F4DC` | `#302342` |
| Raised surface | `#FFFDE9` | `#3A294C` |
| Primary text | `#211637` | `#FFFDE9` |
| Secondary text | `#51466C` | `#C8BFD8` |
| Pointer signal | `#F04432` | `#FF634F` |
| Main action | `#211637` | `#D8F14F` |

Use semantic CSS custom properties; keep the display player isolated from theme colors. System mode follows `prefers-color-scheme`; persist only the selected theme locally.

### UI rules

- Press Start 2P is a self-hosted display accent for short headings and labels. Plain system sans is used for instructions and longer copy; Courier/monospace carries measurements and coordinates.
- Use hard rules, square controls, real pattern geometry, and event-derived contact marks. Avoid glass blur, a generic dashboard grid, decorative gradients, and invented metrics.
- Provide visible focus indicators, semantic heading order, accessible names for icon-only controls, and status text that does not rely on color alone.
- Support 320 CSS px, keyboard navigation, screen-reader labels, and `prefers-reduced-motion`.
- Avoid horizontal scrolling in normal screens. The fullscreen pattern surface is intentionally exempt from ordinary app layout.
- Keep diagnostic surfaces visually isolated from theme styles; use exact pattern values and no color animation or filter that changes them.

## 7. Component and code architecture

### Current source layout

```text
src/
  app/
    App.tsx                 # routes, player shell decision, error boundary
    ThemeProvider.tsx       # System / Light / Dark resolution and persistence
  components/
    AppLayout.tsx           # responsive top rail, mobile navigation, and theme menu
  core/
    capabilities.ts         # browser-reported environment and support checks
    registry.ts             # display and touch test metadata
    report.ts               # result/report normalization and labels
    storage.ts              # local report history
    types.ts
  features/
    home/HomePage.tsx        # preview instrument, labs, browser summary, reports
    display/DisplayLab.tsx  # catalog, preflight, fullscreen/inline player
    display/patterns.tsx    # deterministic display pattern renderers
    touch/TouchLab.tsx      # four pointer-event exercises
    device/DeviceInfoPage.tsx
    reports/Reports.tsx     # local history, detail, deletion
    reports/pdf.ts          # client-side PDF export
  main.tsx
  styles.css                # responsive tokens, components, and player styles
```

`core/` contains TypeScript domain logic and browser capability adapters; it does not depend on React UI. `features/` owns the route-level experience and interaction surface. `components/` contains the shared responsive app shell. Browser APIs remain capability-checked inside the feature/core boundaries; report persistence and PDF generation stay client-side.

### Component responsibilities

| Component/service | Responsibility |
|---|---|
| `AppLayout` | Horizontal desktop navigation, safe-area-aware mobile navigation, theme control, and route frame |
| `TestCard` | Explain a test, show duration/support, and enter instructions |
| `TestInstructions` | Purpose, steps, limitations, and intentional start action |
| `FullscreenTestPlayer` | Fullscreen lifecycle, controls, safe exit, and player state |
| `PatternRenderer` | Deterministic patterns independent of theme and app chrome |
| `TouchSurface` | Pointer capture, normalized coordinates, and event lifecycle |
| `TestResultCard` | Status, observation source, measurements, and limitations |
| `CapabilityBadge` | Supported / limited / unavailable with plain-language reason |
| `ReportBuilder` | Assemble schema-versioned report from normalized results |
| `ReportRepository` | IndexedDB create/read/delete/clear operations |
| `PdfExporter` | Client-side, user-triggered PDF generation |
| `ThemeProvider` | System/light/dark resolution and local preference persistence |
| `DiagnosticRunner` | Support check, lifecycle, cancellation, normalization, and guaranteed cleanup |

### Diagnostic contract

The registry is metadata and domain logic, not a list of hard-coded cards. A feature maps a registered test ID to its React experience; the core contract itself must not import JSX.

```ts
export type TestStatus =
  | "passed"
  | "attention"
  | "failed"
  | "inconclusive"
  | "unsupported"
  | "permission_denied"
  | "skipped"
  | "not_run"; // retained for older schema-v1 reports

export type TestCategory = "display" | "touch" | "device" | "manual";
export type ObservationSource = "browser" | "user";
export type ObservationKind = "impression" | "action" | "note";

export interface TestObservation {
  source: ObservationSource;
  kind?: ObservationKind; // optional for compatibility with older schema-v1 observations
  text: string;
  recordedAt: string;
}

export interface TestResult {
  testId: string;
  title: string;
  category: TestCategory;
  status: TestStatus; // user impression or task outcome, never a hardware verdict
  evidenceStatus?: "complete" | "incomplete" | "not_applicable" | "permission_denied" | "skipped" | "failed";
  evidenceSummary?: string; // browser-recorded task evidence, separate from user observations
  startedAt: string;
  completedAt: string;
  observations: TestObservation[];
  measurements?: Record<string, number | string | boolean>;
  limitations: string[];
}

export interface InspectionReport {
  id: string;
  schemaVersion: 1;
  createdAt: string;
  device: DeviceSnapshot;
  results: TestResult[];
  label?: string;
  context?: string;
  sessionType?: "inspection" | "full_check";
  sessionStatus?: "in_progress" | "complete";
  inspectionProfile?: "pre_purchase_phone";
}

export interface SupportResult {
  level: "supported" | "limited" | "unsupported";
  reason?: string;
}

export interface DiagnosticTestDefinition<TEvent = unknown> {
  id: string;
  title: string;
  category: TestCategory;
  description: string;
  estimatedDurationSeconds?: number;
  checkSupport(capabilities: DeviceCapabilities): SupportResult;
  createSession(context: TestContext): DiagnosticTestSession<TEvent>;
}

export interface DiagnosticTestSession<TEvent = unknown> {
  start(): Promise<void>;
  handle(event: TEvent): void;
  finish(): Promise<TestResult>;
  dispose(): void | Promise<void>;
}
```

The runner owns cancellation and always calls `dispose()` in a `finally` path. Session creation must not request permissions automatically. If a test needs a resource in a future module, it must request it after an explicit user action and release it on completion, cancellation, route exit, page hide, and failure.

**Status semantics**

- `passed`: the documented test criterion was met. For a visual screen check, the UI must specify when this is a user saying “no issue noticed,” not an automatic panel diagnosis.
- `attention`: user reports something worth inspecting, or an observed anomaly requires follow-up; not a definitive hardware fault.
- `failed`: a defined, reproducible test criterion was not met. Do not use this as a synonym for “the pattern displayed.”
- `inconclusive`: interruption, ambiguous result, or insufficient evidence.
- `unsupported`: required API/behavior is unavailable; this is not a failure.
- `permission_denied`: the browser denied a requested permission. It does not say whether hardware works.
- `skipped`: the user chose not to run or assess the step. It is recorded as not performed, never passed.
- `not_run`: retained when reading older schema-v1 reports; new user-initiated omissions use `skipped`.

### Report data and persistence

A report contains a generated local ID, schema version, creation timestamp, browser-reported environment snapshot, task results, optional user-provided label/context, session type/status, and limitations. Store reports in IndexedDB with a local-storage fallback; surface warnings when only a partial list can be read. Store preferences locally. Implement versioned reads before changing the report schema. Users can export a validated JSON backup, restore by merging reports and skipping duplicate IDs, delete one report, or clear all local reports. V1 has no sync, analytics, or report upload.

## 8. Privacy and security requirements

- No network calls are needed to run tests or generate reports. Static assets may be fetched during the initial app load and cached for offline use.
- Screen and touch routes never request microphone, camera, or sensor access. The separate device-check routes request microphone/camera/sensor access only after the user chooses that specific test; speaker tones and vibration requests also require a tap. Pocket Lab tools follow their own explicit Start actions.
- Microphone audio is analyzed in a short-lived in-memory buffer, never recorded or persisted. Camera video is only a live local preview and is never stored. Stop active media tracks, audio contexts, vibration requests, sensors, and listeners on Stop, page hide/page exit, route change, and unmount.
- Pocket Lab experiment-mode audio/sensor readings remain in memory only and do not enter reports/PDFs. Report-mode device checks may save aggregate browser observations and the user-selected impression, never raw audio or video.
- Clipboard and Web Share are attempted only after an explicit user action. A copied/shared summary, PDF, or JSON backup is reviewable and leaves the app only when the user chooses to share it; there is no automatic upload.
- Keep report data, test notes, and measurements in local browser storage. Never transmit them automatically.
- Do not fingerprint the device. Do not infer a model, refresh rate, panel type, or hardware capability from a user-agent string.
- Do not execute imported/report-supplied code. Accept only the versioned JSON backup schema, validate report fields and size, and skip duplicate IDs.
- Escape and validate user-entered labels/notes when rendering and exporting.
- Export PDFs only after the user chooses Export; explain that a downloaded/exported report can be shared outside the app.
- Use HTTPS in deployment. Add a restrictive Content Security Policy compatible with the app’s bundled assets, and audit dependencies before beta.
- All browser API failures are caught and displayed as understandable states. Cleanup is required on every test termination path.

## 9. V1 acceptance criteria

Acceptance IDs are release gates, not aspirations. Automated checks can verify application behavior, but physical display condition must remain a user observation.

### Display Lab

| ID | Acceptance criterion |
|---|---|
| D-01 | Black, white, red, green, and blue patterns render using explicitly defined sRGB/CSS values and fill the available test surface. They are not altered by theme tokens, filters, transitions, or overlays. |
| D-02 | Grayscale steps and gradient patterns are deterministic, resize correctly, and include a user-facing note that browser/display processing can change perceived output. |
| D-03 | Checkerboard scale and fine-grid zoom can be changed without relying on a fixed screen resolution. Fine-grid copy does not claim one CSS pixel equals one physical pixel. |
| D-04 | The moving pattern can be paused/stopped; reduced-motion preference is honored outside the deliberate motion exercise. |
| D-05 | Fullscreen is initiated only from an explicit user gesture. Unsupported/denied fullscreen falls back to a usable inline surface. |
| D-06 | Previous/next, pattern counter, instructions, observation entry, and a safe exit work with touch, keyboard, and screen reader labels. Controls can always be revealed. |
| D-07 | On rotation or viewport resize, patterns redraw to the new size without stale geometry or accidental session completion. |
| D-08 | Escape, native fullscreen exit, app route exit, page hide, and errors all perform the same cleanup; no wake lock or test listener remains active. |
| D-09 | A successful render is reported separately from the user’s visual assessment. No “dead pixel detected” claim is made. |

### Touch Lab

| ID | Acceptance criterion |
|---|---|
| T-01 | Drawing paths use container-relative pointer coordinates and show no app-created gaps for an uninterrupted stream of pointer events. |
| T-02 | The coverage grid marks touched and untouched cells accurately, uses practical touch targets, and preserves completed cells when resized or rotated. |
| T-03 | Edge/corner visualization accepts touches near the available test-surface boundary and does not falsely report absolute physical panel coordinates. |
| T-04 | Multi-touch tracks simultaneous pointer IDs independently and reports the highest concurrent count actually observed in the session. |
| T-05 | Pointer cancellation, lost capture, page backgrounding, and exit stop active drawing and remove listeners without throwing. |
| T-06 | Scrolling is suppressed only inside the active test surface; normal page scrolling remains available elsewhere. |
| T-07 | The results explain that event gaps and response observations do not measure physical sampling rate or precise controller latency. |

### Engine, reports, and device info

| ID | Acceptance criterion |
|---|---|
| R-01 | Each registered test has an ID, category, description, support check, and result contract. An unsupported test is shown as Unsupported, never as Failed. |
| R-02 | Runner cleanup runs after success, cancellation, thrown error, component unmount, and browser interruption. No unhandled promise rejection occurs in normal flows. |
| R-03 | Results record timestamps, user-facing status, browser evidence state/summary, source- and kind-labeled observations, limitations, and only real measurements. Browser evidence, user impressions, user actions, and manual notes remain distinguishable. Skipped, unsupported, permission-denied, failed, and incomplete states are never presented as success; legacy `not_run` values remain readable. |
| R-04 | Reports persist in IndexedDB with a local-storage fallback and remain readable after reload/offline creation. Errors and partial lists are explained; deletion/clear operate on available local stores without implying hidden data was deleted. |
| R-05 | PDF includes browser-reported environment, date, task evidence, user impressions, session context/status, limitations, and a scope disclaimer; long content is not clipped or silently omitted. PDF generation makes no network request. |
| R-06 | Device information is labeled browser-reported/observed, omits unavailable values, and never guesses exact model, panel, battery health, or refresh rate. Clipboard failure gives a visible alternative. |
| R-07 | User notes are escaped in report detail, PDF, and JSON backup; no report or note is sent to a server. |
| R-08 | Individual tests and manual checklist observations can be appended to one local report. In-progress sessions can be resumed and completed; versioned JSON backup/restore validates content, merges reports, and skips duplicate IDs while preserving schema-v1 compatibility. |

### Smart Device Health Check

| ID | Acceptance criterion |
|---|---|
| G-01 | The guided flow contains seven ordered steps: display patterns, touch coverage, speaker output, microphone input, vibration request, camera preview, and available sensors. It reuses the existing test modules rather than duplicating test implementations. |
| G-02 | Starting the guided flow creates one local report; the same report ID is carried through every step and results append without replacing earlier results. An in-progress flow can be resumed from its saved state. |
| G-03 | The overview starts no device API. Microphone, camera, vibration, and sensor actions begin only after the user chooses that specific action. |
| G-04 | Every step can be skipped. Skipped, unsupported, permission-denied, failed, and incomplete outcomes are explicit and never map to success or imply a hardware defect. |
| G-05 | Each report result keeps browser evidence separate from user impressions/actions. Finishing creates no combined health score and makes no browser verdict on inaccessible physical properties. |

### Pre-purchase phone inspection

| ID | Acceptance criterion |
|---|---|
| I-01 | The dedicated phone-inspection flow records six hands-on items: body/glass/frame, physical buttons/controls, ports/charging, calls/connectivity, battery/heat/safety, and ownership/activation. The answer choices distinguish no issue noticed, a concern, unsure, and not checked. |
| I-02 | Hands-on answers and notes are stored as user-reported manual observations, separate from browser evidence. Browser test results may be added only by explicitly running the relevant Smart Check step. |
| I-03 | The hands-on checklist and Smart Check can be resumed in the same local report; finishing is explicit and does not change skipped or incomplete items into passes. |
| I-04 | The inspection asks users not to enter IMEI or serial numbers and collects neither. It does not claim to verify ownership, activation locks, battery health, charging circuitry, physical buttons, water resistance, or other inaccessible hardware properties. |

### Browser-assisted device checks

| ID | Acceptance criterion |
|---|---|
| B-01 | Entering a device-check route starts no microphone, camera, vibration, or sensor request. Each action begins only after its own explicit user gesture. |
| B-02 | Speaker check generates a short, non-clipping tone sequence only on tap; the report says software generation does not confirm the physical output route. |
| B-03 | Microphone check analyzes a relative dBFS level locally, releases tracks and audio context on Stop/hidden/page exit/route change/unmount, and never records or persists audio samples. |
| B-04 | Vibration check uses brief user-requested patterns and records browser acceptance separately from what the user felt; request acceptance is not a physical vibration measurement. |
| B-05 | Camera check requests video-only access after Start, displays a local preview, never stores a still/video, and stops tracks on Stop/hidden/page exit/route change/unmount. |
| B-06 | Sensor check starts only on tap, displays only readings actually exposed by the browser, stops all sensors/listeners on Stop/hidden/page exit/route change/unmount, and saves aggregate readings only in device-check report mode. |
| B-07 | Browser evidence and user impression remain source-labeled and separate. Denied or interrupted capture is inconclusive; an unavailable API is unsupported, never a hardware failure. |
| B-08 | Report handoff and PDF include device-check evidence, impression, limitations, and a scope disclaimer. Copy/share/export require user action and do not upload automatically. |

### Optional Pocket Lab

| ID | Acceptance criterion |
|---|---|
| P-01 | Home and Play reach Pocket Lab; its three visible tool controls open the matching panel without horizontal scrolling. Entry or selection starts no permission or sensor. |
| P-02 | Microphone opens only after an explicit action. The meter says dBFS (not dB SPL), never plays or stores audio, and releases tracks/audio context on stop, hidden page, page exit, route change, and unmount. |
| P-03 | The live mic meter is labeled dBFS, never dB SPL; the relative digital signal is not presented as calibrated loudness. |
| P-04 | Pressure, magnetometer, ambient light, and motion values appear only when exposed; blocked and unsupported states are explicit and are not reported as device failures. |
| P-05 | Pressure-derived height is relative; cadence is a short motion estimate; ambient light is browser-reported lux; magnetic field values are device-axis sensor readings. |
| P-06 | Tilt is relative. The field explorer and featured Metal Detector distinguish relative magnetic-field changes from compass-heading fallback readings, make no metal/object claim, and warn against utility checks or drilling. |
| P-07 | Pocket Lab experiment-mode sensor values are memory-only and never enter reports, PDFs, persistent storage, logs, analytics, or network requests. Access stops on Stop, page hide/page exit, route change, and unmount. The separate `/tests/device/sensors` report-mode check may save aggregate browser readings with a distinct user impression. |
| P-08 | Metal Detector is the featured Home/Arcade game, starts direct magnetometer sampling only after a tap and requests orientation permission only for an explicit compass fallback, stops on every exit path, and never saves scores/readings or creates a report. |

### Product quality and compatibility

| ID | Acceptance criterion |
|---|---|
| Q-01 | No horizontal overflow at a 320 CSS px viewport; the five-item mobile navigation contains Home, Tests, Play, Reports, and More, with Device Information and Pocket Lab reachable from More. |
| Q-02 | Normal application controls are keyboard-operable with visible focus, semantic labels, status text not conveyed by color alone, and reduced-motion support. |
| Q-03 | Touch visualization targets smooth interaction on supported phones; profile and optimize if the test is visibly janky on target devices. “60 FPS” is a target, not a universal guarantee. |
| Q-04 | Core display and touch workflows work offline after the application shell has been cached; status copy distinguishes confirmed cached-shell readiness from unknown/not-ready state. No backend is required. |
| Q-05 | No permission prompts occur on route entry. Microphone, camera, vibration, and sensor actions begin only after their explicit user gesture. Audio/video are never recorded or persisted; Pocket Lab readings remain memory-only, while device-check reports may retain aggregate readings and user impressions. No report upload or analytics exists in V1. |
| Q-06 | Release sign-off includes Android Chrome and iOS Safari on physical phones, not just desktop emulation. |
| Q-07 | The shared sound preference is explicitly scoped to website click and Home demo sounds, not physical phone buttons or speaker testing; generic clicks are suppressed during tests and sensor/game routes. No sound is recorded or uploaded. |
| Q-08 | Web app manifest, app icons, install guidance, and service-worker metadata describe the optional installable app. The UI does not promise offline availability until the shell is confirmed cached. |

## 10. Product language and result safeguards

Use: “visual inspection,” “browser-reported,” “observed in this session,” “user-reported,” “may indicate,” and “not available in this browser.”

Avoid: “certified,” “guaranteed healthy,” “100% working,” “precise touch latency,” “dead pixels detected” (unless a future, separately validated method actually detects them), and inferred exact device identity.

---

**V1 product decision:** use the seven-step Smart Device Health Check as the guided browser-assisted workflow and provide a dedicated pre-purchase phone inspection that keeps hands-on observations separate while reusing the same local report. Optional device access stays behind explicit user actions; skipped, unsupported, denied, failed, and incomplete results remain honest non-success states. Preserve schema-v1 compatibility, do not calculate a combined health score, and make no browser verdicts for inaccessible physical properties. Never collect IMEI or serial data. Pocket Lab experiment mode and arcade games remain outside reports; hardware diagnosis, cloud sync, hosted reports, and technician workflows remain out of scope.
