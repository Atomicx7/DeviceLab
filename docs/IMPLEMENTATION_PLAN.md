# TestMyDevice — V1 Implementation Plan

This plan turns the [product specification](PRODUCT_SPEC.md) into sequenced, verifiable work. It assumes one primary developer and a public beta target. The 28-working-day outline is an aggressive baseline; allow **4–6 weeks** for device compatibility, accessibility, and release fixes.

**Implementation status:** V1 core includes the display catalog/player, four event-derived touch exercises, browser-reported device details, local reports and PDF export, adaptive themes, and an offline app shell. The phone-first home offers a guided full screen + touch check, an individual-test picker, and a scrollable Pocket Lab section featuring the Metal Detector game and linking to all tools. The Play page puts the Metal Detector game first and places Sound Meter, Sensor Readings, and Field Explorer links directly beneath Star Catch. Pocket Lab uses a live dBFS sound meter and permission-gated sensor/tilt experiments outside reports. The product retains **B — Arcade Sampler** colors and actual browser evidence, but the home is a task launcher rather than a display-preview hero. Website controls have a locally generated, toggleable mechanical click, suppressed during diagnostic tests, Pocket Lab capture, and the Metal Detector game. The latest automated suite has 52 passing tests and the production build succeeds. Visual review of the latest Home/Pocket Lab/Arcade changes, physical Android/iOS sign-off, and deployment remain outstanding.

### Current implementation checkpoint

- **Implemented:** React/Vite app routes; six display checks; drawing, grid, edge/corner, and multi-touch exercises; browser-reported device information; local report history and PDF export; adaptive themes; offline caching of the shell, self-hosted type, and local JS dependencies.
- **Verified before the Pocket Lab extension:** browser QA covered routes at 320px, 390px, and 1440px; synthetic input exercised drawing, pointer/keyboard separation, retry, edge taps and movement, simultaneous touch IDs, report creation, PDF download, theme switching, and offline report/PDF flows. This is workflow verification—not physical device validation.
- **Pocket Lab verification:** automated tests cover permission-free entry/tool switching, explicit microphone requests, late-stream/audio-context cleanup, sensor Stop/hidden/unmount cleanup, memory-only retained samples, and unsupported motion/orientation states. Actual browser microphone behavior and physical sensor availability still need browser/device testing; no physical reading is claimed as verified.
- **Still pending:** hands-on Android Chrome and iOS Safari testing; user approval of the final visual direction/screenshots; manual visual review of exported PDFs with varied note lengths; and public Cloudflare deployment.

The milestone descriptions below preserve the original scope and acceptance criteria; their sequential “Build” lists are not a claim that release sign-off is complete.

## 1. Delivery strategy

Build a vertical slice of the defining experience before investing in a large dashboard:

> Home → guided full check (display patterns → touch coverage grid → combined local report), or choose a specific test; Play → optional arcade games.

Then add touch exercises, device information, durable reports/PDF export, and cross-device hardening. Establish the diagnostic registry and result contracts in the foundation milestone so tests do not become page-specific implementations.

### Release boundary

**V1 core ships:** Display Lab, Touch Lab, Device Information, locally stored reports, client-side PDF export, adaptive theme, and offline-after-first-load support.<br />
**Optional Pocket Lab:** a live mic-relative sound meter, browser-exposed sensor readings, and a relative tilt/field explorer. These stay memory-only, are permission-gated, and are not diagnostic results. The Metal Detector game is a relative magnetic-field game, not a real metal detector.<br />
**Still out of scope:** camera, battery/proximity diagnosis, cloud accounts, report links/QR, shop workflows, health scores, and any hardware certification.

### Proposed implementation stack

- Vite + React + TypeScript (`strict: true`).
- React Router for page routes.
- Semantic CSS custom properties and a small app stylesheet for light/dark tokens and responsive layouts; no runtime styling dependency.
- Native Pointer Events, Fullscreen API, and optional Screen Wake Lock behind small capability-checked adapters. Pocket Lab uses Web Audio and Generic Sensor / DeviceMotion / DeviceOrientation APIs only after a per-tool user gesture, with explicit lifecycle cleanup.
- IndexedDB for report history (a small wrapper such as `idb` is acceptable); local storage only for theme preference.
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

Four repeatable touch exercises that work with mouse/pen input for development and touch input on real phones.

**Exit criteria**

- Acceptance criteria T-01 through T-07 pass.
- No page scroll is triggered by input on the active test surface; page scroll still works outside it.
- Pointer cancel/lost capture and resize do not leave stuck pointers or stale geometry.
- Multi-touch count is derived only from pointer IDs actually observed during the session.
- A physical Android phone and iPhone have been used to test the touch surfaces.

### M4 — Device Information, results, and local reports (Days 13–16)

**Build**

- Device Information screen with explicit browser-reported labels and “not available” states.
- Normalized result summary and report builder using the versioned report schema.
- IndexedDB repository: create, list, read, delete one, clear all, and handle storage errors.
- Reports list, report detail, empty state, and confirmation dialogs.
- Client-side PDF export with date, environment, test status, sourced observations, measurements, limitations, and disclaimer.
- Safe user-note rendering and an export preview/check for long content.

**Deliverable**

Users can complete tests, reload the app, revisit a local report, delete it, and export a useful PDF without an account or network.

**Exit criteria**

- Acceptance criteria R-01 through R-07 pass.
- Reports persist after reload and are still readable offline.
- PDF is generated locally; manual review confirms no clipped/missing results across short and long note cases.
- Unsupported and not-run tests are not represented as failures.
- No report information is sent over the network.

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

- **Implemented:** A three-choice phone-first home, individual-test picker, guided full-check flow, and `/play` arcade. `/pocket-lab` provides a live dBFS meter, browser-exposed pressure/magnetometer/ambient-light readings, motion-inferred cadence, relative numeric tilt, and a playful magnetic-field sweep. The clap-tail and bubble-style level visuals were removed.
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
- Unsupported, not-run, inconclusive, storage failure, and empty-report states.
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
| Android Chrome, current stable | Critical | Fullscreen/fallback, colors, rotation, touch, multi-touch, background/return |
| iOS Safari, current supported iOS | Critical | Inline fallback/available fullscreen behavior, safe exit, touch gestures, rotation, viewport changes |
| Samsung Internet on Android | High | Fullscreen controls, pointer/touch behavior, browser chrome, theme |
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
- API absent or capability check throws.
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
8. No personal report data leaves the device.

## 5. Beta release checklist

- [ ] Vite + React + TypeScript strict scaffold and CI
- [ ] Responsive app shell and System / Light / Dark theme
- [ ] Registry, capability detection, result normalization, and cleanup lifecycle
- [ ] Display instructions and fullscreen/inline test player
- [ ] Black, white, RGB, grayscale, gradient, checkerboard, fine-grid, and motion patterns
- [ ] Touch drawing, coverage grid, edge test, and multi-touch visualization
- [ ] Device Information page with browser-reported labels
- [ ] Optional Pocket Lab permission, accuracy, lifecycle, and physical-device review (or clearly defer it from beta)
- [ ] Results with separate browser/user observations and no aggregate health score
- [ ] IndexedDB local report history and deletion
- [ ] Client-side PDF export and limitation disclaimer
- [ ] Offline app shell after initial load
- [ ] Android Chrome and iOS Safari physical-device sign-off
- [ ] Responsive, accessibility, performance, security, and privacy review
- [ ] Production HTTPS, CSP, deployment smoke tests, known limitations, and feedback path

## 6. Launch and distribution experiment

**Will it blow up on X?** There is no reliable way to promise virality. The product has good ingredients for a shareable utility—a clear problem, instant use, and visually satisfying patterns—but the quality of the demo and compatibility matter more than a launch post alone.

Treat X as an experiment, not a forecast:

1. Recruit 20–50 beta testers with different Android phones and iPhones; ask them to report browser compatibility, not upload device reports.
2. Record a 10–15 second screen demo showing pure color transitions, grayscale, then a touch heatmap. Include a caption that says “visual inspection,” not “certified hardware diagnosis.”
3. Launch with the second-hand phone use case: “Before buying a used phone, check its screen and touch in your browser.”
4. Publish known limitations alongside the link; make the product free and usable without signup.
5. Gather voluntary feedback and prioritize device-specific failures before chasing impressions.

Suggested launch copy:

> I built a free browser tool for checking a phone’s display and touchscreen. Try color, grayscale, gradient, and touch coverage tests—no app or account needed. It records what you observe locally; it is not a hardware certification. [link]

Primary launch success is a reliable completed test on real phones and useful feedback, not a guaranteed viral post.
