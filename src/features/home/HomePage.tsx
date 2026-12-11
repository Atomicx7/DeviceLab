import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, FileText, Hand, Magnet, Monitor, Play, ScanLine, Smartphone } from 'lucide-react'
import { formatDate, reportTitle } from '../../core/report'
import { listReports } from '../../core/storage'
import type { InspectionReport } from '../../core/types'

const FULL_CHECK_URL = '/tests/full'

function RecentReport({ report }: { report: InspectionReport }) {
  return (
    <section className="home-recent" aria-labelledby="home-recent-title">
      <div className="home-recent-heading">
        <span id="home-recent-title">Last result</span>
        <Link to="/reports">All results <ArrowRight size={15} /></Link>
      </div>
      <Link className="home-recent-card" to={`/reports/${report.id}`}>
        <span className="home-recent-icon"><FileText size={18} /></span>
        <span className="home-recent-copy"><strong>{reportTitle(report)}</strong><small>{formatDate(report.createdAt, true)}</small></span>
        <ArrowRight size={17} />
      </Link>
    </section>
  )
}

export function HomePage() {
  const [recentReport, setRecentReport] = useState<InspectionReport | null>(null)

  useEffect(() => {
    let active = true
    void listReports()
      .then((reports) => { if (active) setRecentReport(reports[0] ?? null) })
      .catch(() => undefined)
    return () => { active = false }
  }, [])

  return (
    <div className="page-stack home-page home-mobile-first">
      <header className="home-welcome">
        <span className="home-kicker">TESTMYDEVICE / QUICK START</span>
        <h1>What would you like to do?</h1>
        <p>Quick, guided checks. No account needed.</p>
      </header>

      <section className="home-start-options" aria-label="Choose what to do">
        <Link className="home-start-card home-start-full" to={FULL_CHECK_URL}>
          <span className="home-start-icon"><ScanLine size={24} /></span>
          <span className="home-start-copy"><strong>Run a full check</strong><small>Screen + touch · about 5 min</small></span>
          <ArrowRight className="home-start-arrow" size={21} />
        </Link>

        <div className="home-secondary-actions">
          <Link className="home-start-card" to="/tests">
            <span className="home-start-icon"><Monitor size={21} /></span>
            <span className="home-start-copy"><strong>Choose a test</strong><small>Screen or touch</small></span>
            <ArrowRight className="home-start-arrow" size={19} />
          </Link>
          <Link className="home-start-card" to="/play">
            <span className="home-start-icon"><Play size={21} /></span>
            <span className="home-start-copy"><strong>Try a game</strong><small>Quick, just-for-fun rounds</small></span>
            <ArrowRight className="home-start-arrow" size={19} />
          </Link>
        </div>
      </section>

      <Link className="home-device-link" to="/device"><Smartphone size={17} /> Device information <ArrowRight size={15} /></Link>

      <section className="home-pocket-section" aria-labelledby="home-pocket-title">
        <div className="home-pocket-heading">
          <div>
            <span className="home-kicker">OPTIONAL / POCKET LAB</span>
            <h2 id="home-pocket-title">Explore your phone</h2>
            <p>Live readings and a magnetic-field game.</p>
          </div>
          <Link to="/pocket-lab">All tools <ArrowRight size={15} /></Link>
        </div>
        <Link className="home-metal-detector-card" to="/play?game=metal-detector">
          <span className="home-metal-detector-icon"><Magnet size={22} /></span>
          <span className="home-metal-detector-copy"><small>FEATURED GAME</small><strong>Metal Detector</strong><span>Move near a magnet to see the field reading change. It isn't a reliable way to find metal or objects.</span></span>
          <ArrowRight size={19} />
        </Link>
      </section>

      {recentReport && <RecentReport report={recentReport} />}

      <p className="home-scope-note"><Hand size={14} /> Browser checks show what this page receives; they do not certify hardware.</p>
    </div>
  )
}
