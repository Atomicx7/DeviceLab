# TestMyDevice — interface design

## Selected direction: B — Arcade Sampler

The user selected B from three rendered, distinct concepts. TestMyDevice is a hands-on input sampler, not a generic device dashboard. The real display patterns and browser-received pointer traces are the visual material. The contact field is meaningful only where actual input reached it; no decorative heat map, invented sensitivity value, or health score is used.

### Visual grammar

- **Ground and ink:** acid lime `#D8F14F` with aubergine `#211637`; warm ivory `#F5F4DC` provides a high-contrast work surface.
- **Input signal:** tomato red `#F04432` marks pointer input received by the browser. Keyboard marks use a distinct treatment and never count as pointer coverage.
- **Type:** Press Start 2P is a self-hosted display accent for short headings and labels. Plain system sans carries instructions and longer reading. Courier/monospace is reserved for measurements and coordinates.
- **Composition:** flat layouts, hard rules, square controls, and strong color blocks. The phone home uses a short hierarchy and large actions; the display player remains pattern-first. No glass blur, card-dashboard template, or decorative graphic that resembles a measurement.
- **First-screen hierarchy:** the Home hero leads with the seven-step Smart Device Health Check, followed by a concise step preview and the separate pre-purchase phone-inspection entry point. The optional Dino Dash CRT lives under Play; its contained screen effects do not overlay the app.
- **Themes:** System, Light, and Dark remain available. The hero uses a dark plum background and warm-ivory text in both themes, with a lime action button; its border and text maintain contrast. Dark mode keeps aubergine surfaces and warm-ivory text. The display pattern player keeps its own exact colors.

### Color tokens

| Role | Light | Dark |
|---|---|---|
| Canvas | `#D8F14F` | `#211637` |
| Surface | `#F5F4DC` | `#302342` |
| Raised surface | `#FFFDE9` | `#3A294C` |
| Primary ink | `#211637` | `#FFFDE9` |
| Secondary ink | `#51466C` | `#C8BFD8` |
| Pointer signal | `#F04432` | `#FF634F` |
| Main action | `#211637` | `#D8F14F` |
| Home hero surface | `#211637` | `#302342` |
| Home hero text | `#F5F4DC` | `#F5F4DC` |
| Home hero action | `#D8F14F` | `#D8F14F` |

Semantic status colors are separate from pointer evidence. Color is never the only way to understand state: text labels, counts, shapes, and source tags accompany it.

## Copy and evidence rules

- Say what the control does: **Start exercise**, **Finish**, **Retry**, **Save result**.
- Distinguish **BROWSER** observations from **YOUR IMPRESSION** on every result, including reportable device checks.
- Touch evidence counts touch pointer events only. Keyboard, mouse, and pen input do not complete a touch task; saved reports list the input types observed separately.
- An incomplete task stays inconclusive when the user reports no issue. A one-finger multi-touch run is inconclusive.
- Report actual received path samples, pointer IDs, zones, and coverage. Do not imply physical pixel alignment, latency, maximum hardware capability, or a diagnosis.
- Repeat the non-diagnostic limitation beside results. Task-specific limitations remain available with each result and in the PDF.
- Website controls use a brief, locally synthesized mechanical thock by default. The appearance menu’s **Website and Home demo sounds** setting controls website click sounds and the Home CRT/Dino Dash effects only; it is not a phone-speaker or physical-button test. Generic clicks are suppressed on diagnostic routes, Pocket Lab, and game routes so they cannot interfere with input or sensor experiments. Audio is not recorded or uploaded.

## Screen composition

### Home

The Home hero presents the Smart Device Health Check action and a concise step preview in a theme-aware plum/ivory treatment with a lime CTA. The pre-purchase phone-inspection flow is a separate entry point below. Dino Dash is an optional Play experience; its CRT effects are confined to the CRT screen and never layer over the app shell or diagnostic pages. The score is temporary and never enters reports; the game reads no device data or sensors. Sounds are synthesized locally and follow the shared **Website and Home demo sounds** preference. The Pocket Lab remains optional and separate from diagnostics. Play contains the games and direct Sound Meter, Sensor Readings, and Field Explorer links. Pocket Lab experiments stay outside diagnostic reports.

### Touch exercises

Each exercise has a task briefing, one active input surface, a live evidence readout, and a finish/retry/save path:

- Drawing shows received traces; only completed touch lines count toward the task.
- Grid shows 20 squares, row/column coverage, and squares left to reach. Only touch input counts.
- Edges reports four sides and four corners separately. Only touch input counts.
- Multi-touch reports the highest number of touch points seen together. It requires two touch pointers and does not claim the phone’s hardware maximum.

`touch-action: none` is limited to the active surface. The surrounding page remains scrollable. Keyboard interaction remains possible but is not presented as touch evidence.

### Browser-assisted device checks and reports

Speaker tones, microphone level, vibration requests, camera preview, and sensor readings appear in the categorized test picker, not on the Home hero. Each check starts only after its named action. The microphone uses a relative dBFS level, the camera is a local preview, vibration copy distinguishes browser acceptance from physical sensation, and sensor cards identify browser-exposed readings. Results show browser evidence and the user's impression as separate sources; unsupported and incomplete states are never framed as hardware failures.

The display catalog previews real patterns and enters a focused player. Pattern values are isolated from app themes. Reports are local, show browser and user sources separately, use readable measurement labels, and offer user-triggered PDF export and plain-text copy/share for support or AI handoff. No browser check or report certifies hardware condition; handoff actions do not send anything automatically.

### Pocket Lab

Pocket Lab uses three compact, always-visible controls—not a horizontally scrolling tab strip—for the sound meter, sensor readings, and field explorer. A single short privacy note covers live-only analysis, no audio recording, and no saved/uploaded readings. The sound meter uses dBFS, not calibrated dB SPL. Sensor cards keep hPa, µT, lux, and motion estimates separate with short caveats. The Arcade’s featured Metal Detector game prefers relative magnetometer changes and can offer a clearly labeled compass-heading fallback; neither mode locates metal or objects, and the game does not create reports. Play places the three other Pocket Lab tools directly below Star Catch. Use aubergine/cream/lime styling rather than the red pointer-evidence color.

### Navigation

Desktop uses a compact top rail with direct links, a local-only indicator, and the appearance menu. Mobile uses a compact header and five-item bottom navigation for Home, Tests, Play, Reports, and More, with larger labels and touch targets. Device information and Pocket Lab are reachable from More; Pocket Lab also remains linked from Play. Active touch mode hides the bottom dock to keep the test surface reachable; it does not lock page scrolling.

## Motion, accessibility, and responsive behavior

- Motion is brief and state-led. There is no CRT texture or scan sweep over the app shell; any CRT scan effect is contained within the optional Play screen. Reduced-motion preferences disable nonessential motion.
- Keyboard focus is visible. Theme menu supports arrow keys and Escape. Controls and status have accessible names and text.
- Core routes were previously rendered at 320, 390, and 1440 CSS px. The latest phone-first display/touch and Home/Pocket Lab changes still need visual review at narrow and wide widths.
- Headless browser gestures validate event handling and route workflows, not physical touch hardware, panel condition, or mobile OS behavior.

## Verification status

- `npm test -- --run`: 90 tests pass across 14 files; `npm run build` succeeds; `git diff --check` is clean.
- Automated component tests cover the current device-check routes, permission boundaries, completed/denied/unsupported states, sourced report data, and local media cleanup.
- Playwright E2E remains blocked because the Chromium headless-shell binary is missing; no current browser run completed.
- Physical Android Chrome/iOS Safari testing, keyboard/screen-reader review, and visual review of the latest routes and exported PDFs remain outstanding. Automated tests are not hardware or accessibility certification.
