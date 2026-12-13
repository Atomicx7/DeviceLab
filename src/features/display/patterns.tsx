import type { CSSProperties } from 'react'
import { registerTests } from '../../core/registry'

export type PatternKind = 'solid' | 'grayscale' | 'gradient' | 'checkerboard' | 'pixel-grid' | 'motion'

export interface DisplaySlide {
  id: string
  label: string
  group: string
  kind: PatternKind
  color?: string
  orientation?: 'horizontal' | 'vertical'
  limitation: string
}

export interface DisplayTestCard {
  id: string
  title: string
  eyebrow: string
  description: string
  duration: string
  icon: 'colors' | 'gray' | 'gradient' | 'contrast' | 'grid' | 'motion'
  limitation: string
}

export const DISPLAY_SLIDES: DisplaySlide[] = [
  { id: 'black', label: 'Black', group: 'Solid colors', kind: 'solid', color: '#000000', limitation: 'A visual check only; this cannot automatically identify individual pixels.' },
  { id: 'white', label: 'White', group: 'Solid colors', kind: 'solid', color: '#FFFFFF', limitation: 'Perceived white depends on brightness, color settings, and viewing conditions.' },
  { id: 'red', label: 'Red', group: 'Solid colors', kind: 'solid', color: '#FF0000', limitation: 'Browser output is not a calibrated measurement of panel color.' },
  { id: 'green', label: 'Green', group: 'Solid colors', kind: 'solid', color: '#00FF00', limitation: 'Browser output is not a calibrated measurement of panel color.' },
  { id: 'blue', label: 'Blue', group: 'Solid colors', kind: 'solid', color: '#0000FF', limitation: 'Browser output is not a calibrated measurement of panel color.' },
  { id: 'grayscale', label: 'Gray steps', group: 'Uniformity', kind: 'grayscale', limitation: 'Subtle differences can be affected by brightness and ambient light.' },
  { id: 'gradient-horizontal', label: 'Horizontal gradient', group: 'Gradient', kind: 'gradient', orientation: 'horizontal', limitation: 'A browser cannot determine whether visible banding comes from the panel or image processing.' },
  { id: 'gradient-vertical', label: 'Vertical gradient', group: 'Gradient', kind: 'gradient', orientation: 'vertical', limitation: 'A browser cannot determine whether visible banding comes from the panel or image processing.' },
  { id: 'checkerboard', label: 'Checkerboard', group: 'Contrast', kind: 'checkerboard', limitation: 'Scaling and display processing affect the apparent pattern size.' },
  { id: 'pixel-grid', label: 'Fine grid', group: 'Pixel inspection', kind: 'pixel-grid', limitation: 'CSS pixels do not map one-to-one to physical display pixels on every device.' },
  { id: 'motion', label: 'Motion', group: 'Motion', kind: 'motion', limitation: 'This is a subjective visual check. Sweep speed is a browser animation setting; it does not measure blur, panel response time, or refresh rate.' },
]

export const DISPLAY_TESTS: DisplayTestCard[] = [
  {
    id: 'solid-colors',
    title: 'Solid colors',
    eyebrow: 'COLOR',
    description: 'Move through black, white, red, green, and blue. Look for spots or uneven areas.',
    duration: 'About 1 min',
    icon: 'colors',
    limitation: 'Visual inspection only. No automated pixel diagnosis.',
  },
  {
    id: 'grayscale',
    title: 'Gray steps',
    eyebrow: 'GRAY LEVELS',
    description: 'Compare shades for patches, tint shifts, or uneven brightness.',
    duration: 'About 30 sec',
    icon: 'gray',
    limitation: 'Perception changes with brightness and room lighting.',
  },
  {
    id: 'gradient',
    title: 'Gradient',
    eyebrow: 'COLOR RAMP',
    description: 'Compare horizontal and vertical color ramps for visible bands or abrupt changes.',
    duration: 'About 30 sec',
    icon: 'gradient',
    limitation: 'Color management and panel processing affect the result; the browser cannot identify where banding originates.',
  },
  {
    id: 'checkerboard',
    title: 'Contrast pattern',
    eyebrow: 'CONTRAST',
    description: 'A high-contrast pattern can make marks or uneven areas easier to notice.',
    duration: 'About 20 sec',
    icon: 'contrast',
    limitation: 'Pattern scale depends on browser zoom and display scaling.',
  },
  {
    id: 'pixel-grid',
    title: 'Fine grid',
    eyebrow: 'FINE DETAIL',
    description: 'Zoom in on a fine grid. CSS pixels may not match physical pixels.',
    duration: 'About 30 sec',
    icon: 'grid',
    limitation: 'CSS pixels are not physical pixels on every device.',
  },
  {
    id: 'motion',
    title: 'Motion',
    eyebrow: 'MOTION',
    description: 'Watch a moving bar at an adjustable sweep speed and note any blur or trailing you see.',
    duration: 'About 20 sec',
    icon: 'motion',
    limitation: 'Changing the browser animation speed does not measure refresh rate or panel response time.',
  },
]

registerTests(DISPLAY_TESTS.map((test) => ({
  id: `display.${test.id}`,
  title: test.title,
  category: 'display' as const,
  description: test.description,
  duration: test.duration,
  checkSupport: () => ({ level: 'supported' as const }),
})))

export const GUIDED_SLIDES = DISPLAY_SLIDES

export function slidesForTest(testId: string): DisplaySlide[] {
  if (testId === 'solid-colors') return DISPLAY_SLIDES.filter((slide) => slide.group === 'Solid colors')
  if (testId === 'gradient') return DISPLAY_SLIDES.filter((slide) => slide.group === 'Gradient')
  if (testId === 'pixel-grid') return DISPLAY_SLIDES.filter((slide) => slide.id === 'pixel-grid')
  return DISPLAY_SLIDES.filter((slide) => slide.id === testId)
}

export function patternName(testId: string): string {
  return DISPLAY_TESTS.find((test) => test.id === testId)?.title ?? DISPLAY_SLIDES.find((slide) => slide.id === testId)?.label ?? 'Display check'
}

export function PatternView({ slide, zoom = 1, paused = false, motionDurationMs = 2600 }: { slide: DisplaySlide; zoom?: number; paused?: boolean; motionDurationMs?: number }) {
  if (slide.kind === 'solid') {
    return <div className="pattern-solid" style={{ backgroundColor: slide.color }} role="img" aria-label={`${slide.label} test pattern`} />
  }

  if (slide.kind === 'grayscale') {
    const steps = ['#101010', '#292929', '#424242', '#5B5B5B', '#747474', '#8D8D8D', '#A6A6A6', '#BFBFBF', '#D8D8D8', '#F1F1F1']
    return (
      <div className="pattern-grayscale" role="img" aria-label="Ten grayscale bands">
        {steps.map((color) => <span key={color} style={{ backgroundColor: color }} />)}
      </div>
    )
  }

  if (slide.kind === 'gradient') {
    const orientation = slide.orientation ?? 'horizontal'
    return <div className={`pattern-gradient pattern-gradient-${orientation}`} role="img" aria-label={`${orientation === 'horizontal' ? 'Horizontal' : 'Vertical'} smooth color gradient`} />
  }

  if (slide.kind === 'checkerboard') {
    return (
      <div
        className="pattern-checkerboard"
        role="img"
        aria-label="Black and white checkerboard pattern"
        style={{ '--checker-size': `${Math.round(28 * zoom)}px` } as CSSProperties}
      />
    )
  }

  if (slide.kind === 'pixel-grid') {
    return (
      <div
        className="pattern-pixel-grid"
        role="img"
        aria-label="Fine black and white grid"
        style={{ '--grid-size': `${Math.round(18 * zoom)}px` } as CSSProperties}
      />
    )
  }

  return (
    <div className={`pattern-motion ${paused ? 'is-paused' : ''}`} role="img" aria-label="Moving white bar on black background" style={{ '--motion-duration': `${motionDurationMs}ms` } as CSSProperties}>
      <span className="motion-bar" />
      <span className="motion-marker motion-marker-left" />
      <span className="motion-marker motion-marker-right" />
    </div>
  )
}
