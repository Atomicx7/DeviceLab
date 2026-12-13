import {
  Activity,
  ArrowRight,
  AudioLines,
  Camera,
  Hand,
  Monitor,
  Smartphone,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'

const TEST_CATEGORIES: Array<{ title: string; description: string; to: string; icon: LucideIcon }> = [
  { title: 'Display', description: 'Colors, gradients and fine detail.', to: '/tests/display', icon: Monitor },
  { title: 'Touchscreen', description: 'Drawing, grid and multi-touch.', to: '/tests/touch', icon: Hand },
  { title: 'Audio', description: 'Speaker and microphone.', to: '/tests/device/speaker', icon: AudioLines },
  { title: 'Camera', description: 'Front and rear camera.', to: '/tests/device/camera', icon: Camera },
  { title: 'Sensors', description: 'Motion and orientation.', to: '/tests/device/sensors', icon: Activity },
  { title: 'Device information', description: 'Screen and browser details.', to: '/device', icon: Smartphone },
]

export function HomePage() {
  return (
    <div className="page-stack home-landing">
      <section className="home-product-hero" aria-labelledby="home-product-title">
        <div className="home-product-copy">
          <span className="home-product-eyebrow">DEVICE TESTING TOOLKIT</span>
          <h1 id="home-product-title">Test your device.</h1>
          <p className="home-product-description">Check your display, touchscreen, speakers, camera and sensors directly from your browser.</p>
          <div className="home-product-actions">
            <Link className="home-start-button" to="/tests/full" aria-label="Start diagnostics">
              <span>Start diagnostics</span>
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link className="home-all-tests-link" to="/tests">Browse all tests <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <p className="home-product-trust">No app required <i>·</i> Free to use</p>
        </div>
      </section>

      <section className="home-labs-section" aria-labelledby="home-labs-title">
        <div className="home-labs-heading">
          <h2 id="home-labs-title">Tests</h2>
        </div>
        <div className="home-lab-grid">
          {TEST_CATEGORIES.map(({ title, description, to, icon: Icon }) => (
            <Link className="home-lab-card" key={title} to={to} aria-label={`Open ${title}: ${description}`}>
              <span className="home-lab-icon" aria-hidden="true"><Icon size={19} strokeWidth={1.8} /></span>
              <span className="home-lab-copy"><strong>{title}</strong><small>{description}</small></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-inspection-section" aria-labelledby="home-inspection-title">
        <div className="home-inspection-copy">
          <h2 id="home-inspection-title">Buying a used phone?</h2>
          <p>Check its screen, touch, camera and other accessible functions before buying.</p>
          <Link className="button button-primary" to="/tests/inspection/phone">Phone inspection <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      </section>

      <section className="home-utility-links" aria-label="Reports and more tools">
        <Link className="home-utility-link" to="/reports">
          <span className="home-utility-copy"><strong>Reports</strong><small>Results are saved locally.</small></span>
          <span className="home-utility-action">View saved reports <ArrowRight size={16} aria-hidden="true" /></span>
        </Link>
        <Link className="home-utility-link" to="/play">
          <span className="home-utility-copy"><strong>More tools</strong></span>
          <span className="home-utility-action">Games and experiments <ArrowRight size={16} aria-hidden="true" /></span>
        </Link>
      </section>

      <p className="home-limitation-note">Some tests require manual inspection. Results depend on browser support.</p>
    </div>
  )
}
