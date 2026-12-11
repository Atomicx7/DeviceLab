import {
  ArrowRight,
  Clock3,
  Contrast,
  Fingerprint,
  Grid2X2,
  Grid3X3,
  Hand,
  Move,
  MoveHorizontal,
  Palette,
  ScanLine,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { DISPLAY_TESTS } from '../display/patterns'
import { TOUCH_TESTS } from '../touch/TouchLab'
import type { ExerciseDefinition } from '../touch/TouchLab'

const displayIcons = {
  colors: Palette,
  gray: Contrast,
  gradient: MoveHorizontal,
  contrast: Grid2X2,
  grid: Grid3X3,
  motion: ScanLine,
}

const touchIcons: Record<ExerciseDefinition['id'], typeof Hand> = {
  drawing: Move,
  grid: Grid3X3,
  edges: ScanLine,
  multitouch: Fingerprint,
}

export function TestChooserPage() {
  return (
    <div className="page-stack test-chooser-page">
      <header className="simple-page-heading">
        <span className="home-kicker">TESTS / PICK ONE</span>
        <h1>Choose a test</h1>
        <p>Choose a screen or touch test. Most take about a minute.</p>
      </header>

      <nav className="test-chooser-jumps" aria-label="Test types">
        <a href="#screen-tests"><Palette size={17} /> Screen</a>
        <a href="#touch-tests"><Hand size={17} /> Touch</a>
      </nav>

      <section className="test-chooser-section" id="screen-tests" aria-labelledby="screen-tests-heading">
        <div className="test-chooser-section-heading">
          <span className="test-chooser-icon"><Palette size={18} /></span>
          <div><h2 id="screen-tests-heading">Screen</h2><p>View color and detail patterns on your display. This is a visual check only.</p></div>
        </div>
        <div className="test-chooser-list">
          {DISPLAY_TESTS.map((test) => {
            const Icon = displayIcons[test.icon]
            return (
              <Link className="test-chooser-row" key={test.id} to={`/tests/display/start?pattern=${test.id}`}>
                <span className="test-chooser-row-icon"><Icon size={19} /></span>
                <span className="test-chooser-row-copy"><strong>{test.title}</strong><small>{test.description}</small></span>
                <span className="test-chooser-duration"><Clock3 size={14} />{test.duration.replace('About ', '')}</span>
                <span className="test-chooser-run">Run <ArrowRight size={16} /></span>
              </Link>
            )
          })}
        </div>
        <Link className="test-chooser-all-link" to="/tests/display">See display test guide <ArrowRight size={15} /></Link>
      </section>

      <section className="test-chooser-section" id="touch-tests" aria-labelledby="touch-tests-heading">
        <div className="test-chooser-section-heading">
          <span className="test-chooser-icon"><Hand size={18} /></span>
          <div><h2 id="touch-tests-heading">Touch</h2><p>Follow a short task to check how your touchscreen responds.</p></div>
        </div>
        <div className="test-chooser-list">
          {TOUCH_TESTS.map((test) => {
            const Icon = touchIcons[test.id]
            return (
              <Link className="test-chooser-row" key={test.id} to={`/tests/touch/${test.id}`}>
                <span className="test-chooser-row-icon"><Icon size={19} /></span>
                <span className="test-chooser-row-copy"><strong>{test.title}</strong><small>{test.description}</small></span>
                <span className="test-chooser-duration"><Clock3 size={14} />{test.duration.replace('About ', '')}</span>
                <span className="test-chooser-run">Run <ArrowRight size={16} /></span>
              </Link>
            )
          })}
        </div>
        <Link className="test-chooser-all-link" to="/tests/touch">See touch test guide <ArrowRight size={15} /></Link>
      </section>

      <p className="test-chooser-note">No microphone or sensor access is needed. You choose whether to save a report.</p>
    </div>
  )
}
