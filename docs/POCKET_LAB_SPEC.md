# Pocket Lab — optional experiment specification

**Status:** Optional, permission-gated experiment mode at `/pocket-lab`; separate from the reportable browser-assisted device checks.

This specification covers the Pocket Lab experiments and Metal Detector game. The shared microphone and sensor panels also have report mode on `/tests/device/microphone` and `/tests/device/sensors`; those checks may save aggregate browser observations and a separate user impression to a local report. Neither mode records raw audio or video. See the [Product specification](PRODUCT_SPEC.md) for reportable-check behavior.

## Why these tools

The microphone and motion sensors can make short, approachable experiments useful for everyday questions: “How does the mic level react to sound?”, “Did the phone move when I walked?”, or “How does the magnetic-field reading change as I move the phone?” They also make browser capabilities tangible. They must be presented as experiments, not as hardware-health tests.

Browser sensor APIs are uneven across devices and browsers. Pressure, magnetometer, and ambient-light readings may not be exposed at all; motion and orientation access may require a secure context and an explicit browser permission. A missing reading is an unsupported state, never a device failure.

## Entry and page structure

- Route: `/pocket-lab`; Home and Play link to it, and `?tool=sound`, `?tool=sensors`, or `?tool=level` opens the matching panel.
- The page contains three selectable panels: **Sound meter**, **Sensor readings**, and **Field explorer**. Keep all three controls visible at once; do not make users horizontally scroll to switch tools.
- The section is marked **Optional tools**. It is separate from Display Lab, Touch Lab, Device Information, and report statuses.
- Use one compact privacy note: audio is analyzed live, never recorded; readings are not saved, reported, or uploaded. Each tool stays off until its own Start action.

## Tool definitions and honest labels

### Live sound meter

- Request microphone access only after the user presses **Start sound meter**. Use `getUserMedia` and Web Audio to compute a live RMS level locally. Audio samples are read only into a short-lived in-memory analysis buffer; do not record or persist raw audio or connect the input to speakers.
- Display **dBFS** (digital signal level) and a relative input cue. Never label it dB SPL or imply a calibrated comparison with a library, street, workplace, or other sound-pressure reference; mic gain, placement, device, and processing differ.
- The live meter replaces the three-second clap-tail experiment. It is a visual relative-signal tool, not a calibrated loudness meter or acoustic certification.
- Stop microphone tracks and close the audio context on Stop, page hide/page exit, and component unmount. If permission is denied, explain how to retry in browser settings.

### Sensor explorer

- After **Start live sensors**, independently attempt the browser-exposed PressureSensor, Magnetometer, AmbientLightSensor, and device-motion event APIs. Show per-reading states (live, waiting, blocked, or not exposed); never synthesize a value for an unsupported sensor.
- Show pressure in hPa and, when available, a rough relative-height estimate from the first reading or a user-set baseline. It is not absolute altitude; pressure can change with airflow, weather, and temperature.
- Show magnetometer strength in µT as a device-axis reading, not a compass bearing. Let the user reset the baseline.
- Show ambient light in browser-reported lux with broad illustrative ranges only.
- Infer a short-session step cadence estimate from motion while the page is visible. It is not a reliable pedometer, medical reading, or background step tracker.
- Stop every native sensor and remove motion listeners when stopped, hidden, exited, or unmounted. Stop ends capture; the last displayed readings may remain in panel memory until the user leaves the panel or starts a new sweep. In Pocket Lab experiment mode, no report, PDF, storage, or network request receives these readings. The separate device-check report mode may save aggregate values with the user's impression, never raw sensor streams.

### Tilt + field explorer

- Use DeviceOrientationEvent and Magnetometer only after an explicit **Start field explorer** action. Show pitch/roll relative to a user-set reference; this is not a precision level.
- Show relative sensor-axis changes from a baseline, not object location. Phone angle, case, magnets, and speakers affect readings.
- Keep the limitation concise but visible: this is not a reliable metal/object detector and must never guide utility checks or drilling.
- Stop orientation listeners and the magnetometer on Stop, hidden page, page exit, or unmount. Values remain in memory only.

### Arcade Metal Detector game

- Feature **Metal Detector** as the first/featured game in `/play` and link directly to it from Home. Keep a clear on-screen note that it is a game, not a real metal detector.
- Prefer the Generic Sensor Magnetometer after the player taps **Start game**. Calibrate from initial samples and show relative field changes in µT, not absolute strength or object location.
- If Magnetometer is not exposed, use DeviceOrientationEvent only when available and after its permission request. Label this fallback as compass heading changes in degrees; warn that turning the phone also changes the reading. If Magnetometer exists but fails to start, offer a separate, user-activated compass fallback.
- Report unsupported APIs, blocked permissions, insecure contexts, and missing startup readings without implying that the phone lacks hardware. Never claim metal detection, direction, distance, metal type, or object location; do not use it to find utilities or guide drilling.
- It is a game, not a diagnostic. Do not create or update reports, persist scores/readings, or request microphone/camera access. Stop sensors and listeners on Stop, hidden page, page exit, route change, and unmount.

## Permission and privacy rules

1. Rendering Home, opening `/pocket-lab`, and switching panels request no microphone or motion permission and start no sensor.
2. A distinct user gesture starts each tool. Explain why its permission is needed before requesting it; a denial leaves the rest of the application usable.
3. Require HTTPS or localhost where the browser requires a secure context. Do not proxy sensor data or add a backend.
4. In Pocket Lab experiment mode, keep readings in memory only. Do not add them to local reports/PDFs, local storage, service-worker caches, analytics, or logs. Report-mode device checks are separate and persist only aggregate readings plus sourced observations locally.
5. Stop access on explicit Stop, `visibilitychange` to hidden, `pagehide`, route change, and unmount. Re-entry requires another explicit tap.
6. Support keyboard operation, visible focus, screen-reader labels for live status, and reduced-motion behavior.

## Acceptance criteria

| ID | Criterion |
|---|---|
| P-01 | Home and Play link to Pocket Lab; its three always-visible tool controls reach the matching panel without horizontal scrolling. No permission or reading begins on page entry or tool selection. |
| P-02 | The microphone is opened only by its explicit button; meter values are identified as dBFS, audio is never played back or persisted, and tracks/context close on all exit paths. |
| P-03 | The live meter is labeled dBFS, not dB SPL, and explicitly says mic-relative readings are not calibrated loudness. |
| P-04 | Each sensor displays an unsupported/blocked/waiting state honestly; available metrics use their source units and do not turn absence into a negative test result. |
| P-05 | Pressure-derived height is relative and qualified; cadence is a short, motion-inferred estimate; lux and magnetic field are browser-reported. |
| P-06 | Tilt values are relative; the field explorer and arcade game distinguish relative magnetic-field changes from compass heading changes, make no metal/object claim, and must not guide utility checks or drilling. |
| P-07 | Sensors and event listeners stop on Stop, hidden page, page exit, route change, and unmount. In Pocket Lab experiment mode, no reading enters reports, persistent storage, caches, or network requests. Separate `/tests/device/sensors` report mode may save aggregate readings and a sourced user impression locally. |
| P-08 | All panels remain usable at 320 CSS px, with keyboard-visible focus, clear permission/error copy, and reduced-motion handling. |
| P-09 | Metal Detector is the featured sensor game; direct magnetometer sampling starts only after a tap, and an optional compass fallback requests orientation permission explicitly and labels heading changes in degrees. Sensor startup failures and unsupported states are clear; all listeners stop on every exit path; no scores/readings reach reports or persistent storage. The Play page places Sound Meter, Sensor Readings, and Field Explorer links directly below Star Catch. |
