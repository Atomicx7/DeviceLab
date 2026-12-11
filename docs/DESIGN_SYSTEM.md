# TestMyDevice — interface design

## Selected direction: B — Arcade Sampler

The user selected B from three rendered, distinct concepts. TestMyDevice is a hands-on input sampler, not a generic device dashboard. The real display patterns and browser-received pointer traces are the visual material. The contact field is meaningful only where actual input reached it; no decorative heat map, invented sensitivity value, or health score is used.

### Visual grammar

- **Ground and ink:** acid lime `#D8F14F` with aubergine `#211637`; warm ivory `#F5F4DC` provides a high-contrast work surface.
- **Input signal:** tomato red `#F04432` marks pointer input received by the browser. Keyboard marks use a distinct treatment and never count as pointer coverage.
- **Type:** Press Start 2P is a self-hosted display accent for short headings and labels. Plain system sans carries instructions and longer reading. Courier/monospace is reserved for measurements and coordinates.
- **Composition:** flat layouts, hard rules, square controls, and strong color blocks. The phone home uses a short hierarchy and large actions; the display player remains pattern-first. No glass blur, card-dashboard template, or decorative graphic that resembles a measurement.
- **First-screen hierarchy:** the home is a quick-start launcher: run a full screen + touch check, choose a specific test, or play a game. The display-pattern preview stays in Display Lab/player. Games are explicitly just for fun, separate from diagnostics and reports.
- **Themes:** System, Light, and Dark remain available. Dark mode uses aubergine as the ground with warm-ivory text and lime action accents; the display pattern player keeps its own exact colors.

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

Semantic status colors are separate from pointer evidence. Color is never the only way to understand state: text labels, counts, shapes, and source tags accompany it.

## Copy and evidence rules

- Say what the control does: **Start exercise**, **Finish**, **Retry**, **Save result**.
- Distinguish **BROWSER** observations from **YOUR NOTE** on every result.
- Grid coverage counts pointer input only; keyboard activations are identified separately. Always show observed pointer/input types.
- An incomplete task stays inconclusive when the user reports no issue. A one-finger multi-touch run is inconclusive.
- Report actual received path samples, pointer IDs, zones, and coverage. Do not imply physical pixel alignment, latency, maximum hardware capability, or a diagnosis.
- Repeat the non-diagnostic limitation beside results. Task-specific limitations remain available with each result and in the PDF.
- Website controls use a brief, locally synthesized mechanical thock by default, with a persistent **Button sounds** toggle in the appearance menu. Suppress it on diagnostic test routes, Pocket Lab, and during the Metal Detector game so it cannot interfere with measured input, microphone readings, or field samples; do not record or upload audio.

## Screen composition

### Home

A short “What would you like to do?” heading sits above three large thumb-friendly choices: **Run a full check**, **Choose a test**, and **Play a game**. Below them, a scrollable Pocket Lab strip features the magnetic-field **Metal Detector** game and an All tools link. The Play page puts direct Sound Meter, Sensor Readings, and Field Explorer links beneath Star Catch. Nothing reads sensors until a user starts a tool; Pocket Lab experiments stay outside diagnostic reports.

### Touch exercises

Each exercise has a task briefing, one active input surface, a live evidence readout, and a finish/retry/save path:

- Drawing renders only received pointer samples and records completed, cancelled, and lost-capture strokes.
- Grid shows 20 cells, row/column coverage, and all cells not reached by pointer input.
- Edges reports four edge bands and four corners separately; taps and pointer movement can mark zones.
- Multi-touch records simultaneous pointer IDs and requires two touch pointers together for complete evidence.

`touch-action: none` is limited to the active surface. The surrounding page remains scrollable. Keyboard interaction remains possible but is not presented as touch evidence.

### Display and reports

The display catalog previews real patterns and enters a focused player. Pattern values are isolated from app themes. Reports are local, show browser and user sources separately, use readable measurement labels, and offer user-triggered PDF export. No display pattern or report infers hardware condition.

### Pocket Lab

Pocket Lab uses three compact, always-visible controls—not a horizontally scrolling tab strip—for the sound meter, sensor readings, and field explorer. A single short privacy note covers live-only analysis, no audio recording, and no saved/uploaded readings. The sound meter uses dBFS, not calibrated dB SPL. Sensor cards keep hPa, µT, lux, and motion estimates separate with short caveats. The Arcade’s featured Metal Detector game uses relative magnetometer changes for field pings; it is not a real metal detector or object locator and does not create reports. Play places the three other Pocket Lab tools directly below Star Catch. Use aubergine/cream/lime styling rather than the red pointer-evidence color.

### Navigation

Desktop uses a compact top rail with direct links, a local-only indicator, and the appearance menu. Mobile uses a compact header and four-item bottom navigation for Home, Tests, Play, and Reports, with larger labels and touch targets. Device information and Pocket Lab are reachable from Home; Pocket Lab also remains linked from Play. Active touch mode hides the bottom dock to keep the test surface reachable; it does not lock page scrolling.

## Motion, accessibility, and responsive behavior

- Motion is brief and state-led; reduced-motion preferences suppress nonessential transitions.
- Keyboard focus is visible. Theme menu supports arrow keys and Escape. Controls and status have accessible names and text.
- Core routes were previously rendered at 320, 390, and 1440 CSS px. The latest Home/Pocket Lab/Arcade presentation changes still need visual review at narrow and wide widths.
- Headless browser gestures validate event handling and route workflows, not physical touch hardware, panel condition, or mobile OS behavior.

## Verification status

- `npm test`: 52 tests pass; `npm run build` succeeds.
- Browser QA exercised all four touch tasks with synthetic pointer/keyboard input, including edge movement, multitouch IDs, incomplete outcomes, retry, local save, and PDF export.
- Theme switching and first-use offline shell, local report, and PDF export were checked in a production preview.
- Screenshots are rendering evidence, not user approval. Review of the latest Home/Pocket Lab/Arcade changes and physical Android Chrome/iOS Safari testing remain outstanding.
