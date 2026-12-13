# TestMyDevice

**A local-first browser bench for screen, touch, and practical device checks.**

TestMyDevice guides users through a seven-step Smart Device Health Check for display, touch, speaker, microphone, vibration, camera preview, and available sensors. A separate pre-purchase phone inspection adds a six-item hands-on checklist; its user observations stay separate from browser evidence while both workflows can share one resumable local report. Optional device actions start only after an explicit user choice.

This is **not a complete phone-health test**. A web page cannot certify a physical display, speaker, microphone, camera, battery, charging circuit, buttons, network hardware, or internal condition. API support and measurements vary by browser and device; browser-generated output or an accepted request does not prove that hardware worked. Unsupported and incomplete checks are recorded as such—not as hardware failures.

## Product decisions

- **Product:** TestMyDevice; repository: DeviceLab
- **Architecture:** React + TypeScript + Vite
- **Visual direction:** Arcade Sampler — acid-lime ground, aubergine ink, pixel/mono display accents with plain-sans instructions, and tomato-red marks reserved for browser-received input.
- **Smart Device Health Check:** seven guided steps reuse the existing display, touch, speaker, microphone, vibration, camera, and sensor modules in one resumable local report; no combined health score is calculated.
- **Pre-purchase phone inspection:** a dedicated six-item hands-on checklist records user-reported observations separately from browser results. Do not enter IMEI or serial numbers; the app does not collect them.
- **Browser-assisted device checks:** microphone, camera, vibration, and sensor actions start only from their explicit controls. Skipped, unsupported, denied, failed, and incomplete states are never shown as success; raw audio and video are never saved.
- **Pocket Lab:** optional live sound and sensor experiments remain distinct from reportable checks. Experiment readings are memory-only; the separate arcade games never produce diagnostic results.
- **Reports:** locally stored inspection sessions, PDF export, versioned JSON backup/restore, and user-initiated plain-text copy/share for support or AI review.
- **Storage:** IndexedDB with a local-storage fallback; there is no required account or backend, and reports are never shared or uploaded automatically.

## Product documentation

- [Product specification](docs/PRODUCT_SPEC.md) — scope, workflows, report contract, privacy, and acceptance criteria.
- [Implementation plan](docs/IMPLEMENTATION_PLAN.md) — milestones, test strategy, real-device matrix, and release checklist.
- [Pocket Lab spec](docs/POCKET_LAB_SPEC.md) — experiment-mode permissions, lifecycle, accuracy limits, and safety language.
- [Interface design](docs/DESIGN_SYSTEM.md) — Arcade Sampler palette, typography, route compositions, evidence, and responsive behavior.

## Run locally

```bash
npm install
npm run dev
```

Checks:

```bash
npm test
npm run build
npm run test:e2e
```

The Playwright suite requires its Chromium browser binary. Automated tests verify application behavior, not physical-device behavior or assistive-technology support.

Reports are stored in this browser. Microphone audio is analyzed live and not recorded; camera video is displayed locally and not saved. A copied summary, shared summary, PDF, or JSON backup leaves the app only when the user explicitly chooses that action. Exported files may contain personal notes and should be reviewed before forwarding.
