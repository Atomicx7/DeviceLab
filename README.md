# TestMyDevice

**A browser test bench for your screen and touch input.**

TestMyDevice is a phone-first browser utility for checking screen patterns and touch input, with a guided full check, a picker for individual tests, and a scrollable Home section featuring the Metal Detector game and a Pocket Lab link. The Play page puts Sound Meter, Sensor Readings, and Field Explorer links directly under Star Catch. Metal Detector is a just-for-fun magnetic-field game, not a real metal detector or object locator. Pocket Lab readings stay in the page and never become diagnostic reports. No account or backend is required, and browser checks do not certify hardware.

## Product decisions

- **Product:** TestMyDevice; repository: DeviceLab
- **Architecture:** React + TypeScript + Vite
- **Visual direction:** Arcade Sampler — acid-lime ground, aubergine ink, pixel/mono display accents with plain-sans instructions, and tomato-red marks reserved for browser-received input. The phone-first home is a clear three-choice launcher; real display patterns and pointer traces stay inside their tests.
- **V1 core:** Display Lab, Touch Lab, browser-reported device information, local reports, client-side PDF export, and an offline app shell
- **Optional Pocket Lab:** a permission-gated live sound meter, sensor readings, relative tilt, and field explorer; no readings are saved or added to reports
- **Storage:** IndexedDB for reports; local preferences on-device
- **No V1 backend or account requirement**

## Product documentation

- [Product specification](docs/PRODUCT_SPEC.md) — audience, scope, screens, design system, diagnostic architecture, privacy, and acceptance criteria.
- [Implementation plan](docs/IMPLEMENTATION_PLAN.md) — milestones, definition of done, test strategy, real-device matrix, release checklist, and launch experiment.
- [Pocket Lab spec](docs/POCKET_LAB_SPEC.md) — optional microphone/sensor experiments, permission model, accuracy limits, safety language, and acceptance criteria.
- [Interface design](docs/DESIGN_SYSTEM.md) — selected Arcade Sampler palette, typography, route compositions, touch evidence, and responsive behavior.

## Run locally

```bash
npm install
npm run dev
```

Production checks:

```bash
npm test
npm run build
```

V1 runs without an account or backend. Reports are stored in IndexedDB (with a local-storage fallback); PDF export is generated in the browser. No analytics or third-party font requests are included.
