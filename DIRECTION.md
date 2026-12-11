# TestMyDevice — selected redesign direction

**Status:** Direction B — Arcade Sampler — is implemented. Automated tests, responsive browser rendering, event-derived touch workflows, themes, reports/PDF, and offline-shell flows have been checked. Physical Android/iOS input testing and the user's final visual approval remain outstanding. Directions A and C remain archived explorations for reference.

## Brief

TestMyDevice is a local-first mobile web tool for inspecting a device’s display and touchscreen, with optional permission-gated Pocket Lab experiments. A device owner opens it to run a check, see what the browser actually received, and optionally save a core-test observation. Existing stack: React, TypeScript, Vite, vanilla CSS. No user-supplied photographs or illustrations are present; real display patterns, live pointer traces, and explicitly labeled sensor experiments are the product material. No generated imagery is needed.

**Keep:** display-pattern catalog and player; touch exercises; browser-reported device information; local report history and PDF export; optional memory-only Pocket Lab experiments; System / Light / Dark theme; offline shell; clear limits on what browser tools can certify.

**Refuse:** the previous cool-neutral/blue/card-grid visual direction; generic dashboard cards; a dark developer-tool skin; warm-paper/editorial styling; decorative graphics that imply measurements the browser did not make. The product’s evidence must come from actual rendered patterns and actual input events.

## Pre-redesign screen and touch audit

This describes the baseline before the selected redesign. The application received Pointer Events, but the old touch experience was only a thin demonstration, not a well-defined test:

- Drawing renders a path and stores a pointer-event count, but the report omits path length, stroke count, continuity, pointer type, cancellations, and missed starts.
- The grid marks cells and stores a count, but does not make coverage or untouched zones the clear outcome; keyboard/click activation is not distinguished from touch input.
- Edge testing tracks four edge bands, yet corner movement is not tracked and the saved result omits the four corner results.
- Multi-touch stores the maximum concurrent pointer count, but never tells the user whether two simultaneous pointers were observed or whether the test was inconclusive.
- Every result's status is set by the user's subjective choice, even when little or no input was recorded. Browser evidence and the user's impression need separate, clearly named outcomes.

**Keep:** the four exercise types and user-led observation. **Fix:** each exercise needs a concrete task, visible progress, event-derived evidence, an honest incomplete/inconclusive state, and a report that distinguishes browser observation from the user's note. No test will claim latency, hardware limits, or a diagnosis the browser cannot establish.

## Three concepts to compare

### A — Contact Bench

**Concept:** TestMyDevice is a calibration jig for the surface under your hand.<br />
**Source family:** physical tools and materials. **Ground:** deep graphite, not navy SaaS. **Type:** condensed industrial sans with a humanist reading face. **Accent:** safety orange, reserved for live input and the primary action. **Richness:** the actual 20-zone test surface, marked only by real pointer events. **Shell:** split workbench. **Signature:** each press leaves a durable, numbered contact mark while the coverage count advances from measured input.

### B — Arcade Sampler

**Concept:** TestMyDevice is an arcade-style sampler for browser-rendered display patterns and real input.<br />
**Source family:** play. **Ground:** flat acid-lime field with aubergine ink. **Type:** bitmap/mono display with a plain sans for instructions. **Accent:** tomato red for live pointer input only. **Richness:** actual display patterns and touch traces, not a default grid-map hero. **Shell:** canvas-first, single-screen, with direct routes to the core tests and optional Pocket Lab. **Signature:** pointer events resolve as visible marks and a changing event trace; reduced motion keeps a still field and count.

### C — Touch Atlas

**Concept:** TestMyDevice is a field atlas of where a screen responds to a finger.<br />
**Source family:** nature and terrain. **Ground:** sea-glass green, not paper. **Type:** characterful serif for the title, restrained sans for instructions, tabular figures for evidence. **Accent:** vermilion for observed input. **Richness:** a contour field drawn from the user's actual path, with edge and corner zones marked only when crossed. **Shell:** map-and-detail split. **Signature:** one continuous gesture leaves a measured line and reveals which boundaries received input; it does not invent heat or sensitivity values.

All three show the real work, use real input, and differ from the rejected direction in ground, type, accent, richness, and shell. Their phone and desktop first screens are rendered separately in `explore/` for selection.

## Test behavior acceptance criteria

1. A touch result can never be marked successful merely because the user selected “No issue noticed”; the report shows the task's observed coverage and the user's separate note.
2. Grid reports touched/untouched cells, row/column coverage, pointer-event count, and input types observed. Keyboard activation is labeled as keyboard input, not touch.
3. Edge reports all four edge bands and four corners. Both movement and taps can reach a zone; the UI shows each zone's state and names anything not observed.
4. Drawing reports strokes, sampled points, distance in CSS pixels, start/end, pointer type, and cancellations/lost captures; the visible trace is the trace actually received.
5. Multi-touch reports whether two simultaneous pointer IDs were observed, the maximum concurrent count, and input types; a one-finger run is inconclusive, not a pass.
6. Every result keeps the browser's observations separate from the user's impression and repeats the non-diagnostic limitation beside the result.
7. A user can start, finish, retry, and save each exercise on a real touch surface. The active surface captures the intended gesture without preventing normal page scrolling outside it.
8. Existing display checks, device information, local reports/PDF, themes, and offline shell remain available.

## Visual verification

The three distinct rendered explorations are in `explore/` and their comparison screenshots are under `tmp-qa/explore/`; the responsive selected-B checks are under `tmp-qa/redesign-b/`. These screenshots verify rendering and behavior only and are not final visual approval. The supplied skill bundle did not include its referenced `type.md`, renderer scripts, or history script, so those scans were not claimed as run. The responsive matrix and gesture workflows were exercised with the installed Playwright browser; they are not a substitute for physical touch hardware.

## Phone-first refinement (December 2026)

The latest product pass replaces the display-preview-led home with a simple, thumb-first launcher:

- **Run a full check** → guided screen patterns, then touch coverage, saved together as one local report.
- **Choose a test** → direct display-pattern and touch-exercise choices.
- **Play a game** → Metal Detector, Star Catch, and Color Memory, clearly separate from device checks and reports.

The mobile bottom navigation remains Home, Tests, Play, and Reports. Home links to Device information and adds a scrollable Pocket Lab section with a featured Metal Detector magnetic-field game and an All tools link. Play places Sound Meter, Sensor Readings, and Field Explorer links directly beneath Star Catch. Sound uses a live, permission-gated dBFS meter (not calibrated dB SPL). The former bubble-level visual is gone. Metal Detector is a game of relative field pings—not a real metal detector or object locator—and must never guide utility checks or drilling.

The home and optional tools retain the Arcade Sampler palette, while instructions and controls use readable phone-sized text and targets. Automated tests and production build pass; interactive browser/device visual review and physical Android/iOS validation remain outstanding.
