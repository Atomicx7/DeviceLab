import { ArrowRight, Check, Clock3, Fingerprint, Monitor, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

export function FullCheckPage() {
  return (
    <div className="page-stack full-check-page">
      <header className="simple-page-heading">
        <span className="home-kicker">GUIDED CHECK / ABOUT 5 MIN</span>
        <h1>Screen + touch</h1>
        <p>Two quick steps. You’ll look at the screen, then reach across a touch grid.</p>
      </header>

      <ol className="full-check-steps" aria-label="Full check steps">
        <li>
          <span className="full-check-step-number">1</span>
          <span className="full-check-step-icon"><Monitor size={21} /></span>
          <span className="full-check-step-copy"><strong>Look at screen patterns</strong><small>Move through color and detail patterns at your own pace.</small></span>
          <span className="full-check-step-time"><Clock3 size={14} /> About 3 min</span>
        </li>
        <li>
          <span className="full-check-step-number">2</span>
          <span className="full-check-step-icon"><Fingerprint size={21} /></span>
          <span className="full-check-step-copy"><strong>Reach every touch cell</strong><small>Touch the grid and see which browser events arrive.</small></span>
          <span className="full-check-step-time"><Clock3 size={14} /> About 1 min</span>
        </li>
      </ol>

      <div className="full-check-privacy"><ShieldCheck size={18} /><p><strong>No extra access.</strong> This check uses screen patterns and touch input only. No microphone or sensor permission is requested.</p></div>
      <div className="full-check-actions">
        <Link className="button button-primary button-large" to="/tests/display/start?mode=guided&flow=full">Start full check <ArrowRight size={18} /></Link>
        <Link className="full-check-back" to="/">Not now</Link>
      </div>
      <p className="full-check-note"><Check size={14} /> Results are observations, not a hardware diagnosis.</p>
    </div>
  )
}
