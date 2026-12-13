import { Activity, ArrowRight, Database, FileText, Info, Mic, ShieldCheck, Smartphone } from 'lucide-react'
import { Link } from 'react-router-dom'

export function MorePage() {
  return <div className="page-stack more-page">
    <header className="simple-page-heading">
      <span className="home-kicker">MORE / DETAILS, TOOLS & HELP</span>
      <h1>More tools</h1>
      <p>Review browser details, explore optional sensor tools, or get help sharing a local report.</p>
    </header>
    <div className="more-tool-list">
      <Link className="more-tool-card" to="/device"><span className="more-tool-icon"><Activity size={20} /></span><span><strong>Device information</strong><small>Review values reported by this browser; they may be approximate.</small></span><ArrowRight size={18} /></Link>
      <Link className="more-tool-card" to="/pocket-lab"><span className="more-tool-icon"><Mic size={20} /></span><span><strong>Pocket Lab</strong><small>Optional live sound and sensor experiments, separate from saved diagnostic results.</small></span><ArrowRight size={18} /></Link>
      <Link className="more-tool-card" to="/support"><span className="more-tool-icon"><ShieldCheck size={20} /></span><span><strong>Help & support</strong><small>Troubleshoot permissions and prepare a report for an AI or support contact.</small></span><ArrowRight size={18} /></Link>
    </div>
    <section className="more-scope-note"><Info size={17} /><p>Browser tests cannot certify battery health, charging, physical buttons, network performance, or internal hardware. See Help & support for scope and hands-on guidance.</p></section>
    <Link className="more-backup-link" to="/reports"><Database size={17} /> Back up, export, or restore local reports <ArrowRight size={15} /></Link>
    <Link className="more-backup-link" to="/tests"><FileText size={17} /> Browse screen, touch, audio, vibration, camera, and sensor checks <ArrowRight size={15} /></Link>
    <section className="more-scope-note"><Smartphone size={17} /><p>On supported browsers, use the Install app button when it appears. On iPhone or iPad, use Share → Add to Home Screen. The app shell can be available offline after it has loaded once.</p></section>
  </div>
}
