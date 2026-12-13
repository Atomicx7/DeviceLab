# TestMyDevice — V1 Implementation Plan

This plan turns the [product specification](PRODUCT_SPEC.md) into sequenced, verifiable work. It assumes one primary developer and a public beta target. The 28-working-day outline is an aggressive baseline; allow **4–6 weeks** for device compatibility, accessibility, and release fixes.

## Guide reconciliation and implementation plan (2026-12-11)

### Repository audit

At the audit baseline, the app already had the right foundation and should be extended, not replaced: `App.tsx` owned the current React Router routes; `FullCheckPage.tsx` provided the `/tests/full` screen-and-touch overview; `TestChooserPage.tsx` owned the manual-test picker and optional inspection session; `DisplayLab.tsx` and `TouchLab.tsx` owned their existing players; `DeviceTestPage.tsx` composed the speaker, microphone, vibration, camera, and sensor checks; `core/types.ts`, `report.ts`, `storage.ts`, and `inspectionSessions.ts` owned result contracts and local reports. `/reports` already supported history, PDF, JSON backup/restore, and user-initiated copy/share. `/device`, `/support`, `/play`, and `/pocket-lab` were present. The implementation extends those routes and keeps the arcade/experiments secondary.

The audit identified workflow and truth-in-results gaps at that point: `/tests/full` covered only display + touch; `/tests/inspection/phone` was not yet a dedicated buyer checklist; reports lacked explicit permission-denied and skipped states; incomplete device captures could synthesize a user observation; the guided workflow omitted available device checks; and display gradients/motion and pointer traces could be more complete without claiming physical measurements. These gaps are addressed in the implementation status below. Battery, charging, buttons, exact model, refresh rate, physical pixel health, and other inaccessible hardware conditions must stay explicitly outside browser verdicts.

### Implementation sequence

1. **Result and report contracts:** extend the existing schema compatibly with explicit skipped/permission-denied/failed capture states, user-action versus user-impression observation labels, and user-only checklist results. Preserve existing v1 status values and old backups. Update report detail, summary, PDF, styles, and backup validation together.
2. **Guided Smart Device Health Check:** evolve `/tests/full` into a local, resumable sequence over the existing display, touch, speaker, microphone, vibration, camera, and sensor routes. Reuse each current component; make skip explicit, pass one report ID through every step, and keep each API behind its current Start action. Finish with one local report and no combined health score.
3. **Display and touch accuracy:** add horizontal and vertical gradient patterns, adjustable/pauseable browser motion with reduced-motion handling, and use coalesced pointer samples where the browser supplies them. Keep grid/edge/multi-touch evidence based on received touch events only; do not infer pressure, latency, refresh rate, or physical pixel condition.
4. **Dedicated used-phone inspection:** add a buyer-specific route and local inspection profile. Reuse the Smart Check for browser-accessible tests, add a separate user-reported hands-on checklist for physical items the browser cannot inspect, and return both to the same local report. Never collect IMEI/serial data or present manual answers as browser evidence.
5. **Verification and product docs:** add focused contract, workflow, permission, skip, lifecycle, and route tests; update product/acceptance docs and current validation counts; run unit tests, production build, and diff checks. Keep physical-phone and Playwright browser validation limitations explicit.

**Implementation status:** The five phases in this plan are implemented in the current worktree. `/tests/full` is a resumable seven-step Smart Device Health Check over the existing display, touch, speaker, microphone, vibration, camera, and sensor modules; each step appends to one local report. `/tests/inspection/phone` provides a separate six-item, user-reported hands-on checklist and can reuse that same report for Smart Check results. Browser evidence, user impressions/actions, and manual observations remain distinguishable. Optional microphone, camera, vibration, and sensor actions start only from their explicit controls; skipped, unsupported, denied, failed, and incomplete states are not presented as success. Reports retain schema-v1 compatibility and no combined health score or unsupported hardware diagnosis is produced. Display gradients/motion and touch sample handling have been improved. The phone-first home, opt-in CRT/Dino Dash, optional Pocket Lab experiments, Metal Detector arcade game, adaptive themes, local sound preference, and offline shell remain in place. Pocket Lab experiment readings and arcade scores stay outside reports. Unit/component tests and the production build pass. The configured Playwright suite cannot launch here because its Chromium headless-shell binary is missing. Browser, physical-device, and assistive-technology behavior is not claimed as verified. Hands-on Android/iOS sign-off, visual review, and deployment remain outstanding.

### Current implementation checkpoint

- **Implemented:** schema-v1-compatible report/result contracts; local report history and resumable sessions; seven-step Smart Check using existing routes; a separate pre-purchase phone checklist sharing the Smart Check report; browser/user observation source and kind distinctions; skip, permission-denied, unsupported, failed, and incomplete result handling; explicit-action optional capture; PDF and JSON backup/restore; display and touch improvements; product/acceptance documentation.
- **Automated verification:** the unit/component suite covers report/backup compatibility, guided and phone-inspection flows, device-check permissions and lifecycle cleanup, display/touch behavior, and separate observations. These tests do not validate physical output or sensor hardware.
- **Browser/physical review:** Playwright E2E remains blocked until Chromium is available. Hands-on Android Chrome and iOS Safari testing, keyboard/screen-reader review, visual review of narrow/wide layouts and exported PDFs, and public deployment remain pending.

### Current validation summary

- `npm test -- --run --reporter=dot`: **90 tests pass across 14 files**.
- `npm run build`: passes.
- `git diff --check`: clean.
- Playwright E2E: not completed; Chromium headless shell is missing at `/home/user/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell`.
- Automated browser API mocks verify UI/report behavior only. They do not verify physical speaker output, microphone quality, camera optics, haptic motor behavior, sensor calibration, or mobile OS permissions.

The milestone descriptions below preserve the original scope and acceptance criteria; their sequential “Build” lists are not a claim that release sign-off is complete.

## 1. Delivery strategy

The implemented vertical slice keeps the browser tests, local report, and optional experiences distinct:

> Home → seven-step Smart Device Health Check → one resumable local report; Home → pre-purchase phone inspection → separate hands-on observations plus optional Smart Check in that same report; Tests → individual modules; Play → optional arcade games.

The remaining release work is cross-device compatibility, accessibility, visual review, and deployment sign-off. The numbered milestones below preserve the original staged delivery plan for historical context; they are not a current list of unimplemented features.

### Release boundary

**V1 core ships:** Display Lab, Touch Lab, Device Information, browser-assisted speaker/microphone/vibration/camera/sensor checks, resumable local inspection sessions, local reports with PDF/JSON backup/restore and user-initiated summary handoff, adaptive theme, and offline-after-first-load support.<br />
**Optional Pocket Lab:** live mic-relative sound and sensor/tilt experiments outside report mode. These stay memory-only and permission-gated. The Metal Detector game prefers relative magnetic-field readings and may use a clearly labeled compass-heading fallback; neither mode is a real metal detector.<br />
**Still out of scope:** hardware diagnosis/certification, battery/proximity/charging diagnosis, cloud accounts, hosted report links/QR, and shop workflows.

### Proposed implementation stack

- Vite + React + TypeScript (`strict: true`).
- React Router for page routes.
- Semantic CSS custom properties and a small app stylesheet for light/dark tokens and responsive layouts; no runtime styling dependency.
- Native Pointer Events, Fullscreen API, and optional Screen Wake Lock behind small capability-checked adapters. Pocket Lab uses Web Audio and Generic Sensor / DeviceMotion / DeviceOrientation APIs only after a per-tool user gesture, with explicit lifecycle cleanup.
- IndexedDB for report history with a local-storage fallback; local preferences remain on-device. Offer versioned, validated JSON backups for user-controlled report backup and restore.
- Vitest + React Testing Library for unit/component tests; Playwright for browser workflow and responsive checks.
- Client-side PDF generation, loaded only on export. Keep the exporter behind an interface so bundle size can be measured and changed if needed.
- CSS transitions for ordinary UI; avoid a heavy animation dependency unless a concrete interaction requires it.

Choose the smallest dependency set that meets these needs. Do not add a backend for V1.

### Initial scripts

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "lint": "eslint .",
    "typecheck": "tsc --noEmit"
  }
}
```

Add formatter and CI configuration during M1. Every pull request should run lint, typecheck, unit tests, and production build; run browser tests in CI once the core routes exist.

## 2. Milestones

### M1 — Foundation and test contracts (Days 1–3)

**Build**

- Scaffold Vite + React + TypeScript with strict type checking, linting, formatting, Vitest, and CI.
- Define app routes and responsive layout shell: horizontal desktop navigation, compact mobile header, mobile bottom navigation.
- Implement System / Light / Dark theme tokens and persist only the selected theme mode.
- Create UI primitives: Button, Card, Badge, Dialog, TestCard, CapabilityBadge, EmptyState, and status presentation.
- Define test/result/report TypeScript contracts and a small registry API independent of React.
- Implement capability detection for viewport, screen dimensions, pixel ratio, orientation, touch/pointer, fullscreen, and Wake Lock; return unknown/unsupported values honestly.
- Add an application error boundary and route-level not-found state.

**Deliverable**

A buildable app with working routes, adaptive shell, accessible theme control, baseline capability summary, and test contracts.

**Exit criteria**

- `lint`, `typecheck`, `test`, and `build` pass in CI.
- Navigation works at 320 px, tablet, and desktop layouts.
- Theme preference survives reload; System mode follows OS preference.
- No diagnostics engine module imports React.
- Capability detector can be unit tested with missing browser APIs.

**Focus guard:** Keep the Home page deliberately small. Do not spend M1 polishing a marketing dashboard before the player vertical slice exists.

### M2 — Display Lab vertical slice (Days 4–8)

**Build**

- Display catalog and preflight instructions with duration and limitations.
- Isolated pattern renderer for solid black/white/RGB, grayscale steps, gradients, checkerboard, fine grid/zoom, and motion.
- Fullscreen/inline player state machine: request on explicit user gesture, handle denial/unsupported, control overlay, pattern count, previous/next, keyboard support, observation prompt, and safe exit.
- Resize/orientation handling; optional Wake Lock with explicit capability checks and reliable release.
- Test session runner with cancellation and `dispose()` in `finally` for every exit/error path.
- Save the first completed display result through a temporary/in-memory report path; durable history comes in M4.

**Deliverable**

A complete, end-to-end display inspection session. This is the first demoable product slice.

**Exit criteria**

- Acceptance criteria D-01 through D-09 pass.
- Every pattern renders at the correct configured CSS color/value independent of app theme.
- Fullscreen works where available; inline fallback is tested.
- User observation is explicitly sourced and separate from pattern-render success.
- Exit by button, Escape/native fullscreen exit, route change, and simulated interruption releases all resources.
- At least one physical Android Chrome and one physical iOS Safari test have been attempted and compatibility limitations recorded.

### M3 — Touch Lab (Days 9–12)

**Build**

- Touch catalog and instructions.
- Shared pointer surface with container-relative coordinate normalization, pointer ID tracking, capture/cancel handling, and listener cleanup.
- Continuous drawing with visual trace and observed interruptions.
- Responsive coverage grid with touched/untouched state and resize/orientation recalculation.
- Edge/corner test and multi-touch visualizer with observed simultaneous pointer count.
- Result mapping that separates browser-observed events from user notes.

**Deliverable**

Four repeatable touch exercises use Pointer Events. Mouse and pen help with development, but only touch input counts toward touch-task completion; physical phone testing is still required.

**Exit criteria**

- Acceptance criteria T-01 through T-07 pass.
- No page scroll is triggered by input on the active test surface; page scroll still works outside it.
- Pointer cancel/lost capture and resize do not leave stuck pointers or stale geometry.
- Multi-touch count is derived only from pointer IDs actually observed during the session.
- A physical Android phone and iPhone have been used to test the touch surfaces.

### M4 — Device Information, browser-assisted checks, and local reports (Days 13–16)

**Build**

- Device Information screen with explicit browser-reported labels and “not available” states.
- Browser-assisted speaker, microphone, vibration, camera-preview, and exposed-sensor checks with explicit action/permission boundaries and reliable resource cleanup.
- Normalized result summary and report builder using the versioned schema, including separate browser evidence and user impressions, unsupported/incomplete states, and sourced measurements.
- IndexedDB repository: create, list, read, delete one, clear all, and handle storage errors.
- Reports list/detail, resumable local inspection sessions, JSON backup/restore, and confirmation dialogs.
- Client-side PDF and plain-text support/AI handoff with date, environment, test status, sourced observations, measurements, limitations, and disclaimer. Copy/share/export remain user initiated.
- Safe user-note rendering and an export preview/check for long content.

**Deliverable**

Users can complete browser-assisted checks, reload the app, revisit local reports, append results to an inspection, and export or hand off a reviewed summary without automatic upload or an account.

**Exit criteria**

- Acceptance criteria R-01 through R-08 and B-01 through B-08 pass.
- Reports persist after reload, device checks append to active sessions, and local results remain readable offline.
- PDF and handoff summaries are generated locally; manual review confirms sourced observations, limitations, and no clipped/missing results across short and long notes.
- Unsupported APIs, permission denial, and incomplete capture are not represented as hardware failures.
- No report data is transmitted automatically; sharing/export only occurs after an explicit user action.

### M5 — Compatibility, accessibility, offline, and reliability (Days 17–21)

**Build**

- Physical-device regression matrix and bug fixes.
- Keyboard, screen reader, focus order, contrast, reduced-motion, and touch-target audit.
- Offline caching of the static app shell and required test assets after initial load; do not cache/sync report data remotely.
- Test interruptions: background tab, rotation, browser fullscreen exit, low-memory/refresh recovery, denied API, unavailable API, storage quota errors.
- Dependency audit, Content Security Policy, production HTTPS configuration, and privacy copy.
- Profile touch rendering and pattern transitions on real devices; optimize only where measurable.

**Deliverable**

A stable release candidate with documented browser limitations and no known critical privacy, lifecycle, or usability issue.

**Exit criteria**

- Acceptance criteria Q-01 through Q-06 pass.
- No critical/high issue remains in supported workflows.
- No unhandled promise rejection or leaked pointer/wake-lock/fullscreen resource during the regression suite.
- Offline tests work after first full app load with the network disabled.
- Bundle report is reviewed; aim for initial application JavaScript below 250 KB gzipped, excluding the lazily loaded PDF exporter. If exceeded, document the cause and remove avoidable weight.

### M6 — Public beta and feedback loop (Days 22–28)

**Build**

- Landing/home copy, metadata, favicon/brand assets, product documentation, privacy statement, and support/feedback link.
- Cloudflare Pages deployment with HTTPS, SPA fallback, security headers/CSP, and service-worker/cache versioning if used.
- Final cross-browser smoke tests against the deployed origin.
- Beta feedback form that requests only voluntary, non-sensitive feedback; do not attach device identifiers or report data automatically.
- Publish a known-limitations page and a clear “not a hardware certification” statement.

**Deliverable**

A public beta that loads on phones, completes display/touch flows, keeps reports local, and communicates limitations clearly.

**Exit criteria**

- Deployed site passes smoke tests on Android Chrome and iOS Safari.
- No account, server-side diagnostic endpoint, report upload, or analytics dependency is required.
- Feedback path works and does not collect device data by default.
- Rollback path and release notes are ready.

### Optional Pocket Lab extension (separate from the core diagnostic engine)

- **Implemented:** A phone-first home centered on the seven-step Smart Device Health Check and individual-test picker, with the dedicated pre-purchase phone-inspection route; optional games and secondary tools; and `/play` arcade. `/pocket-lab` provides a live dBFS meter, browser-exposed pressure/magnetometer/ambient-light readings, motion-inferred cadence, relative numeric tilt, and a playful magnetic-field sweep. The clap-tail and bubble-style level visuals were removed.
- **Guardrails:** No permission on entry; per-tool explicit start; no persistence, reports, PDF, logs, or network transfer; cleanup on stop/hidden/page exit/unmount. UI copy disclaims calibrated acoustics, absolute altitude, pedometer accuracy, and stud/utility detection.
- **Remaining verification:** automated route/permission/lifecycle coverage passes; manually test the mic meter and sensor-capable Android/iOS browsers. Browser API support is not inferred from desktop emulation.

## 3. Test strategy

### Unit tests (Vitest)

- Pattern parameter generation and stable color values.
- Grayscale/gradient/checkerboard dimensions and renderer configuration.
- Touch coordinate normalization against changing container bounds.
- Pointer ID tracking, cancellation, maximum concurrent count, and grid cell calculation.
- Capability detection when APIs are present, absent, or throw.
- Test status normalization and source labeling.
- Report schema validation, serialization, migration, and safe note handling.
- Runner cleanup on success, cancellation, exception, and explicit exit.

### Component/integration tests (Testing Library)

- Theme selector and system theme behavior.
- Display instructions → start → next/previous → observation → result.
- Fullscreen rejection and inline fallback.
- Escape/exit controls and keyboard focus.
- Touch grid completion and resize behavior.
- Unsupported, denied, incomplete, not-run, inconclusive, storage failure, and empty-report states.
- Device-check start/stop controls, browser API permissions, local-only microphone/camera capture, sensor summaries, and distinct browser/user observations.
- Device results appended to an active inspection, plain-text handoff, PDF labels, and JSON backup/restore.
- Delete-one and clear-all report confirmation.

Mock browser APIs only for deterministic behavior. Do not treat mocks as hardware validation.

### End-to-end tests (Playwright)

- Navigation and route refresh fallback.
- No horizontal overflow at 320 px and common tablet/desktop widths.
- Display and touch happy paths with mocked Fullscreen API where needed.
- Report persistence across reload using browser storage.
- PDF export button flow (verify generated/downloaded output metadata where feasible).
- Offline app-shell load after an initial visit.

Playwright device emulation validates layout and flows only; it cannot validate a physical panel, browser chrome, real multi-touch behavior, or mobile OS policy.

### Physical-device matrix

| Environment | Priority | Must verify |
|---|---:|---|
| Android Chrome, current stable | Critical | Fullscreen/fallback, colors, rotation, touch/multi-touch, speaker route, microphone, vibration, camera, exposed sensors, background cleanup |
| iOS Safari, current supported iOS | Critical | Inline/fullscreen behavior, safe exit, touch gestures, microphone/camera permission, available sensors, route/background cleanup |
| Samsung Internet on Android | High | Fullscreen controls, pointer/touch behavior, audio route, camera/microphone permission, browser chrome, theme |
| iOS Chrome | High | WebKit-specific behavior, safe exit, touch, report flow |
| Desktop Chrome | Medium | Keyboard controls, pointer/mouse, fullscreen, PDF |
| Desktop Firefox | Medium | Pattern layout, pointer input, fullscreen fallback, report export |
| Desktop Safari | Medium | Fullscreen support/fallback, theme, PDF, navigation |

For each physical test, record browser/version, OS/version, viewport/orientation, test ID, expected result, actual result, and a limitation/bug. Do not collect the device owner's personal data.

### Manual interruption checklist

- Fullscreen denied, unsupported, or exited with Escape/system gesture.
- Rotate during a pattern and during each touch test.
- Switch apps/background the tab and return.
- Reload or navigate away during an active test.
- Storage disabled/full or IndexedDB unavailable.
- API absent or capability check throws; microphone/camera permission denied or capture interrupted.
- Screen Wake Lock unavailable or release fails.
- Reduce-motion enabled.
- Offline after app shell has been cached.

## 4. Definition of done for a feature

A feature is done only when all applicable items are true:

1. It meets its acceptance IDs in the product specification.
2. Its supported, limited, unsupported, error, canceled, and empty states are designed.
3. Any browser resource/listener is cleaned up on every lifecycle exit.
4. Automated tests cover deterministic logic and the primary user flow.
5. Keyboard, labels, focus, touch targets, and reduced-motion behavior are checked.
6. It has been tested on at least one relevant real phone before calling it device-ready.
7. User-facing language distinguishes browser-observed data from user-reported observations.
8. No personal report data is sent automatically; any copy/share/export requires explicit user action and review.

## 5. Beta release checklist

- [ ] Vite + React + TypeScript strict scaffold and CI
- [ ] Responsive app shell and System / Light / Dark theme
- [ ] Registry, capability detection, result normalization, and cleanup lifecycle
- [ ] Display instructions and fullscreen/inline test player
- [ ] Black, white, RGB, grayscale, gradient, checkerboard, fine-grid, and motion patterns
- [ ] Touch drawing, coverage grid, edge test, and multi-touch visualization
- [ ] Device Information page with browser-reported labels
- [ ] Speaker, microphone, vibration, camera-preview, and exposed-sensor checks with explicit permissions, cleanup, and limitations
- [ ] Optional Pocket Lab experiment permission, accuracy, lifecycle, and physical-device review (or clearly defer it from beta)
- [ ] Results with separate browser/user observations and no aggregate health score
- [ ] IndexedDB local report history, resumable inspection sessions, and deletion
- [ ] Client-side PDF, JSON backup/restore, and user-initiated support/AI summary handoff
- [ ] Offline app shell after initial load
- [ ] Android Chrome and iOS Safari physical-device sign-off
- [ ] Responsive, accessibility, performance, security, and privacy review
- [ ] Production HTTPS, CSP, deployment smoke tests, known limitations, and feedback path

## 6. Launch and distribution experiment

**Will it blow up on X?** There is no reliable way to promise virality. The product has good ingredients for a shareable utility—a clear problem, instant use, and visually satisfying patterns—but the quality of the demo and compatibility matter more than a launch post alone.

Treat X as an experiment, not a forecast:

1. Recruit 20–50 beta testers with different Android phones and iPhones; ask them to report browser compatibility, not upload device reports.
2. Record a 10–15 second screen demo showing pure color transitions, grayscale, then a touch heatmap. Include a caption that says “visual inspection,” not “certified hardware diagnosis.”
3. Launch with the second-hand phone use case: “Inspect a used phone with browser-assisted checks and a separate hands-on checklist. Results stay local, and the browser does not diagnose hardware.”
4. Publish known limitations alongside the link; make the product free and usable without signup.
5. Gather voluntary feedback and prioritize device-specific failures before chasing impressions.

Suggested launch copy:

> I built a free browser tool for checking a phone’s display and touchscreen. Try color, grayscale, gradient, and touch coverage tests—no app or account needed. It records what you observe locally; it is not a hardware certification. [link]

Primary launch success is a reliable completed test on real phones and useful feedback, not a guaranteed viral post.
