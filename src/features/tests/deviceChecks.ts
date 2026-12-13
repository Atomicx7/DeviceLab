import { registerTests } from '../../core/registry'

export const DEVICE_CHECKS = [
  {
    id: 'speaker',
    resultId: 'device.speaker',
    title: 'Speaker output',
    description: 'Play a brief set of tones and record what you hear.',
    duration: 'About 1 minute',
    limitations: [
      'The browser can generate tones but cannot confirm whether they came from the built-in speaker, headphones, Bluetooth, or another output route.',
      'The user impression is not a calibrated loudness, frequency-response, or speaker-health measurement.',
    ],
  },
  {
    id: 'microphone',
    resultId: 'device.microphone',
    title: 'Microphone input',
    description: 'Speak normally and watch the relative input level; audio is not recorded.',
    duration: 'About 1 minute',
    limitations: [
      'Input level is relative dBFS, not calibrated sound pressure or speech-quality measurement.',
      'The browser cannot identify which physical microphone supplied the stream or certify microphone condition.',
      'No audio samples are recorded or included in the report.',
    ],
  },
  {
    id: 'vibration',
    resultId: 'device.vibration',
    title: 'Vibration / haptics',
    description: 'Request short vibration patterns where supported and report what you feel.',
    duration: 'Under 1 minute',
    limitations: [
      'The browser can report whether a vibration request was accepted, but it cannot verify that the device physically vibrated or measure vibration strength.',
      'Operating-system settings, browser policy, device model, and quiet modes can suppress haptics.',
    ],
  },
  {
    id: 'camera',
    resultId: 'device.camera',
    title: 'Camera preview',
    description: 'Open a local front- or rear-facing preview and inspect it yourself.',
    duration: 'About 1 minute',
    limitations: [
      'A browser preview cannot certify image quality, autofocus, flash, every camera lens, or camera condition; a requested facing direction may fall back to another camera.',
      'The browser does not save an image or video in this test.',
    ],
  },
  {
    id: 'sensors',
    resultId: 'device.sensors',
    title: 'Motion & sensor readings',
    description: 'Review browser-exposed motion, pressure, magnetic-field, and light readings.',
    duration: 'About 1 minute',
    limitations: [
      'Sensor availability, permission, and calibration vary by browser and device; reported values are not certified measurements.',
      'Motion-derived counts are rough and are not a health metric or reliable step count. Magnetic-field values cannot locate metal or objects.',
      'A sensor reading does not prove that every related physical component is functioning correctly.',
    ],
  },
] as const

registerTests(DEVICE_CHECKS.map((test) => ({
  id: test.resultId,
  title: test.title,
  category: 'device' as const,
  description: test.description,
  duration: test.duration,
  checkSupport: () => ({
    level: 'limited' as const,
    reason: 'This browser test can request an API or record a user observation; support and hardware condition vary.',
  }),
})))

export type DeviceCheckId = typeof DEVICE_CHECKS[number]['id']
export type DeviceCheck = typeof DEVICE_CHECKS[number]
