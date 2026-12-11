# TestMyDevice — V1 Product Specification

**Status:** Approved product baseline for implementation<br />
**Repository:** DeviceLab<br />
**Product name:** TestMyDevice<br />
**Positioning:** A browser-based test bench for the screen and touch input you can observe.<br />
**Version:** V1 — mobile-first screen/touch checks, optional arcade games, and Pocket Lab experiments<br />
**Primary platform:** Mobile web<br />
**Stack:** React + TypeScript + Vite

---

## 1. Product definition

TestMyDevice is a browser-based utility that helps people inspect a phone's display and touchscreen, understand what the browser can report about the device, and save a clear record of what they observed. An optional Pocket Lab offers permission-gated microphone and sensor experiments that are separate from hardware diagnostics and reports.

The V1 experience should feel like a focused inspection instrument, not an administrative dashboard or a collection of unrelated web demos. The signature moment is a safe, responsive, fullscreen display-pattern player. Touch diagnostics and a plain-language report complete the first useful workflow.

### Visual and interaction direction

The selected direction is **B — Arcade Sampler**: acid-lime ground, aubergine ink, warm-ivory work surfaces, pixel/mono display accents with plain-sans instructions, and tomato-red marks reserved for browser-received pointer input. The phone-first home screen is a clear launcher with three large choices: a guided full check, a specific test, or a game. Keep the display player pattern-first, with real browser-rendered patterns as its visual material. Use hard rules and square controls, not a generic dashboard, glass blur, invented metrics, or decorative heat maps. Pocket Lab readouts use source labels and explicit caveats rather than a combined device score. Motion is brief and state-led; reduced-motion preferences remove nonessential movement. Display colors in the player remain isolated from the app theme.

### Product promise

- Start testing in a mobile browser; no installation or account is required.
- Explain what each pattern or touch exercise is for before the user starts it.
- Keep tests and report data on the device by default.
- State clearly what was rendered, what the user observed, and what the browser cannot determine.

### Product principles

1. **Honest results:** browser-based inspection is not a hardware certification. Never turn observations into a universal health score.
2. **Local first:** no V1 backend, account, upload of test data, or third-party analytics.
3. **Permission minimal:** core display and touch tests need no microphone or sensor access. Optional Pocket Lab tools request only the permission their specific experiment needs, after an explicit start action.
4. **User controlled:** fullscreen, tests, report creation, export, and deletion are initiated by the user.
5. **Resilient:** unsupported APIs and interrupted sessions produce understandable states, not broken workflows.
6. **Accessible:** the normal application works with keyboard, screen readers, reduced motion, and small viewports.
7. **Modular:** every diagnostic is registered and reported through shared contracts; modules do not become a single hard-coded page.

## 2. Audience and user jobs

| Audience | Job to be done in V1 | Main entry point |
|---|---|---|
| Everyday phone owner | Check for visible display issues and try the touchscreen | Home → Display Lab or Touch Lab |
| Second-hand buyer or seller | Walk through repeatable screen and touch checks before a transaction | Home → Guided display and touch checks |
| Repair technician | Run individual checks and keep a concise, user-observation-based record | Test catalog → individual test → report |

V1 serves these audiences with one test engine. The guided buyer/seller handoff workflow, technician accounts, customer management, and shop features are future work, not V1 commitments.

## 3. V1 scope

### Included

- Responsive application shell with adaptive System / Light / Dark theme.
- Phone-first home with direct choices for a guided screen + touch check, an individual test, or a game.
- A test picker for specific display patterns and touch exercises.
- An optional Play page with the Metal Detector magnetic-field game, short tap/memory games, and direct Pocket Lab tool links beneath Star Catch. Games are just for fun; scores are not diagnostic or reported.
- Display Lab with solid colors, grayscale, gradient, contrast/checkerboard, fine-grid, and motion patterns.
- Safe fullscreen player with in-player instructions, navigation, and exit; inline fallback when fullscreen is unavailable.
- Touch Lab with continuous drawing, coverage grid, edge checks, and observed multi-touch tracking.
- Device Information page containing browser-reported environment and capability details.
- Optional Pocket Lab for a permission-gated live mic-level meter, browser-exposed pressure/light/magnetometer/motion readings, and a playful relative tilt/field sweep. These are memory-only experiments, not core diagnostics or report results.
- Normalized results and a report that distinguishes automated observations from user-reported observations.
- Local report history and client-side PDF export without an account.
- Graceful unsupported, denied, interrupted, empty, and error states.
- Offline operation of core tests after the application shell has been cached (M5; see the implementation plan).

### Explicitly out of scope for V1

- Camera, battery-health, proximity, or any sensor-based hardware diagnosis. Pocket Lab audio and sensor experiments are a separate, optional feature; they do not certify or report device condition.
- Exact phone-model or physical-component identification.
- A universal device-health percentage, certification, or automated dead-pixel diagnosis.
- Accounts, cloud sync, report hosting, shareable report URLs, QR lookup, and server-side storage.
- Repair-shop profiles, customer management, subscriptions, community benchmarks, or advertising.
- Importing executable or externally supplied report content.

## 4. Information architecture and navigation

### Routes

| Route | Screen |
|---|---|
| `/` | Home / quick start |
| `/tests` | Choose an individual display or touch test |
| `/tests/full` | Guided full-check overview |
| `/play` | Optional arcade games |
| `/tests/display` | Display Lab catalog and instructions |
| `/tests/display/:testId` | Display test player/session |
| `/tests/touch` | Touch Lab catalog |
| `/tests/touch/:testId` | Touch exercise/session |
| `/pocket-lab` | Optional, permission-gated Pocket Lab experiments |
| `/device` | Device Information |
| `/reports` | Local report history |
| `/reports/:reportId` | Report detail |
| `*` | Helpful not-found page with a route back home |

The player route hides the normal application shell while a test is active. Reloading or navigating away must not leave stale listeners, fullscreen state, wake locks, or an incomplete result that looks like a completed test.

### Navigation behavior

- **Desktop / wide tablet:** a compact horizontal header with the TestMyDevice identity, direct links to Overview, Display Lab, Touch Lab, Pocket Lab, Device Info, and Reports, a local-first indicator, and an appearance control.
- **Mobile:** compact top bar and a four-item bottom navigation for Home, Tests, Play, and Reports. Device information and Pocket Lab are reachable from Home; Pocket Lab is also linked from Play and is not mixed into diagnostic navigation. The full-screen player does not show the app navigation.
- Theme selection is available from the header in System / Light / Dark modes, with keyboard-operable menu behavior.

### Primary workflows

**Guided full check**

1. Home → Run a full check.
2. Review the two steps: guided screen patterns, then the touch coverage grid.
3. Start the screen step; fullscreen is requested only from the Start gesture and falls back inline.
4. Save a display observation locally, then continue directly to the touch step.
5. Complete the touch grid and save the combined two-result report. No microphone or sensor access is requested.

**Quick display inspection**

1. Home → Choose a test → Screen, or open Display Lab.
2. Choose a pattern or start the guided pattern sequence.
3. Read a short explanation and brightness reminder.
4. Explicitly start the player; request fullscreen from that gesture when supported.
5. Inspect patterns, navigate with visible controls or supported gestures, and record an observation.
6. Exit safely and review the result.
7. Save locally or add the result to a report.

**Touch inspection**

1. Home → Choose a test → Touch, or open Touch Lab.
2. Choose Drawing, Coverage Grid, Edge Accuracy, or Multi-touch.
3. Read what the exercise can and cannot establish.
4. Interact with the test surface; the page must not scroll from touch gestures inside it.
5. Finish or exit; record an observation and review the captured interaction summary.

**Optional Pocket Lab tools and Metal Detector game**

1. Open Pocket Lab from Home or Play, or launch the featured Metal Detector game from Home/Play.
2. Choose Sound, Sensors, or Field in the fixed selector; all options stay visible without horizontal scrolling.
3. Opening the page or switching panels starts nothing. Start a tool or game explicitly; unsupported sensors remain unavailable.
4. Metal Detector is a magnetometer-powered game of relative field pings, not a real metal detector or object locator. It never creates a report.
5. Stop or leave. Audio is not recorded; readings and game scores are not saved, reported, or uploaded.

**Report review/export**

1. Open Reports → select a local report.
2. Review date, environment, individual test statuses, user observations, measurements, and limitations.
3. Export a PDF only after an explicit user action; the export is generated locally.
4. Delete a report or clear all local report data from the reports area.

## 5. Detailed screen specifications

### Screen 01 — Home (`/`)

**Purpose:** make a first useful test obvious and approachable within seconds.

**Content and hierarchy**

1. Compact brand header, local-only indicator, theme control, and phone-sized navigation.
2. Plain heading: **“What would you like to do?”** with one short line of supporting copy.
3. Three large thumb-friendly choices, in order: **Run a full check**, **Choose a test**, and **Play a game**. Do not lead with a display-pattern preview.
4. A compact Pocket Lab section with the featured Metal Detector game and an All tools link; this creates a useful scroll without starting any sensor. The direct Sound, Sensors, and Field links live in Play directly below Star Catch.
5. A small route to Device information and a recent report only when a saved report exists. Pocket Lab stays optional and separate from core test results.

**Behavior and states**

- Run a full check opens a short two-step overview (display patterns, then touch coverage) before any test or fullscreen request.
- Choose a test opens a simple screen/touch picker with direct links to individual exercises.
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

- Use Pointer Events and relative coordinates derived from the current test container bounds.
- Track pointer IDs independently; handle pointer down/move/up/cancel and lost capture.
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

### Screen 08 — Reports (`/reports` and `/reports/:reportId`)

**Report list**

- Newest first; show local date, report ID, number of tests completed, and attention/inconclusive count.
- Empty state explains that reports are saved on this device and offers a first display check.
- Provide delete-one and clear-all actions with confirmation and keyboard access.

**Report detail**

1. Report ID, local creation date/time, and optional user-entered device label (for example, “Phone being inspected”).
2. Browser-reported environment snapshot.
3. Individual tests and their results, including not-run and unsupported distinctions.
4. Measurements and user notes, each clearly sourced.
5. Limitations and report disclaimer.
6. **Export PDF** action.

Generate PDF client-side. The export must be explicit, reviewable, and include the limitation/disclaimer. Reports remain useful without an account or network. V1 does not create a hosted link or QR lookup. Do not automatically include user-entered notes in telemetry (there is no telemetry).

### Screen 09 — Pocket Lab (`/pocket-lab`, optional)

**Purpose:** offer approachable, clearly optional microphone and sensor experiments without presenting them as proof of device health.

- Present Sound meter, Sensor readings, and Field explorer through a fixed three-option selector; no horizontal scrolling is needed.
- Keep each input off until its own explicit Start action. No prompt occurs on route entry or panel selection.
- Use one concise privacy note: audio is analyzed live and never recorded; readings are not saved, reported, or uploaded.
- Sound displays a live mic-relative dBFS level only; it is not calibrated dB SPL.
- Sensor readings show available pressure, magnetic field, ambient light, and short-session step-cadence estimates in source units; unsupported/blocked metrics remain clearly labeled.
- The separate featured Metal Detector game in Arcade/Home uses relative magnetic-field pings only; it is not a real metal detector or object locator and must never guide utility checks or drilling.
- Stop all readings on Stop, hidden page, page exit, route change, or unmount; no reading becomes a report/PDF.
- See [Pocket Lab specification](POCKET_LAB_SPEC.md) for privacy, lifecycle, safety, and acceptance requirements.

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
  | "not_run";

export type TestCategory = "display" | "touch" | "device";
export type ObservationSource = "browser" | "user";

export interface TestObservation {
  source: ObservationSource;
  text: string;
  recordedAt: string;
}

export interface TestResult {
  testId: string;
  status: TestStatus;
  startedAt: string;
  completedAt: string;
  observations: TestObservation[];
  measurements?: Record<string, number | string | boolean>;
  limitations: string[];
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
- `not_run`: the user did not perform the test.

### Report data and persistence

A report contains a generated local ID, schema version, creation timestamp, environment snapshot, test results, optional user-provided label/notes, and limitations. Store reports in IndexedDB. Store theme preference in local storage. Implement migrations or versioned reads before changing the report schema. V1 has no sync, analytics, or report upload. A user may delete one report or all local reports.

## 8. Privacy and security requirements

- No network calls are needed to run tests or generate reports. Static assets may be fetched during the initial app load and cached for offline use.
- Core display and touch routes never request microphone or sensor access. Pocket Lab is the sole optional exception: each tool requests only what it needs after an explicit Start action.
- Pocket Lab audio/sensor readings remain in memory only; they are not stored, cached as readings, added to reports/PDFs, logged, or transmitted. Stop active tracks/listeners on Stop, page hide/page exit, route change, and unmount.
- No camera, location, or clipboard permission is requested by any V1 route.
- Keep report data, test notes, and measurements in IndexedDB. Never transmit them.
- Do not fingerprint the device. Do not infer a model, refresh rate, panel type, or hardware capability from a user-agent string.
- Do not execute imported/report-supplied code. V1 has no report import feature.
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
| R-03 | Results record start/end timestamps, status, observation sources, limitations, and only real measurements. Not-run tests remain visibly distinct. |
| R-04 | Reports are saved and readable offline after creation; page reload does not lose them. Deleting one/all reports removes the IndexedDB records. |
| R-05 | PDF includes the environment, date, tests/statuses, sourced observations, limitations, and disclaimer; long content is not clipped or silently omitted. PDF generation makes no network request. |
| R-06 | Device information is labeled browser-reported/observed, omits unavailable values, and never guesses exact model, panel, battery health, or refresh rate. |
| R-07 | User notes are escaped in report detail and PDF; no report or note is sent to a server. |

### Optional Pocket Lab

| ID | Acceptance criterion |
|---|---|
| P-01 | Home and Play reach Pocket Lab; its three visible tool controls open the matching panel without horizontal scrolling. Entry or selection starts no permission or sensor. |
| P-02 | Microphone opens only after an explicit action. The meter says dBFS (not dB SPL), never plays or stores audio, and releases tracks/audio context on stop, hidden page, page exit, route change, and unmount. |
| P-03 | The live mic meter is labeled dBFS, never dB SPL; the relative digital signal is not presented as calibrated loudness. |
| P-04 | Pressure, magnetometer, ambient light, and motion values appear only when exposed; blocked and unsupported states are explicit and are not reported as device failures. |
| P-05 | Pressure-derived height is relative; cadence is a short motion estimate; ambient light is browser-reported lux; magnetic field values are device-axis sensor readings. |
| P-06 | Tilt is relative. The field explorer and featured Metal Detector game identify relative field changes only, not real metal/object detection, and warn against utility checks or drilling. |
| P-07 | Sensor values are memory-only and never enter reports, PDFs, persistent storage, logs, analytics, or network requests. Access stops on Stop, page hide/page exit, route change, and unmount. |
| P-08 | Metal Detector is the featured Home/Arcade game, starts the magnetometer only after a tap, stops on every exit path, and never saves scores/readings or creates a report. |

### Product quality and compatibility

| ID | Acceptance criterion |
|---|---|
| Q-01 | No horizontal overflow at a 320 CSS px viewport; the four-item mobile navigation prioritizes Home, Tests, Play, and Reports, with Device information and Pocket Lab reachable from their relevant pages. |
| Q-02 | Normal application controls are keyboard-operable with visible focus, semantic labels, status text not conveyed by color alone, and reduced-motion support. |
| Q-03 | Touch visualization targets smooth interaction on supported phones; profile and optimize if the test is visibly janky on target devices. “60 FPS” is a target, not a universal guarantee. |
| Q-04 | Core display and touch workflows work offline after the application shell has been cached; no backend is required. |
| Q-05 | No permission prompts occur on route entry. Pocket Lab requests only after an explicit Start action; audio is never recorded to a file, and sensor/audio values are not persisted, analyzed remotely, or uploaded. No analytics scripts or report upload exist in V1. |
| Q-06 | Release sign-off includes Android Chrome and iOS Safari on physical phones, not just desktop emulation. |
| Q-07 | Website controls have a subtle, locally generated click sound by default with a persistent off switch; suppress it during diagnostic tests, Pocket Lab capture, and the Metal Detector game so it cannot affect measurements. No sound is recorded or uploaded. |

## 10. Product language and result safeguards

Use: “visual inspection,” “browser-reported,” “observed in this session,” “user-reported,” “may indicate,” and “not available in this browser.”

Avoid: “certified,” “guaranteed healthy,” “100% working,” “precise touch latency,” “dead pixels detected” (unless a future, separately validated method actually detects them), and inferred exact device identity.

---

**V1 product decision:** keep the display and touch inspection flow as the core. The optional Pocket Lab is a separate, permission-gated experiment area that does not extend the diagnostic/report contract; camera, cloud sync, and technician workflows remain future work.
