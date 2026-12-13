import { ArrowRight, CircleHelp, FileText, Info, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

const HELP_TOPICS = [
  {
    question: 'The speaker tones are quiet or I cannot hear them. What should I check?',
    answer: 'Set media volume to a comfortable level, check mute and Do Not Disturb settings, and disconnect headphones or Bluetooth if you want to hear the built-in speaker. The browser cannot confirm which output route played the tones.',
  },
  {
    question: 'The microphone, camera, or sensor check did not start.',
    answer: 'These checks need a secure HTTPS page and browser permission. Check the site permission in your browser settings, make sure another app is not using the device, then retry. A denied permission means the test was not completed; it is not evidence that the hardware is faulty.',
  },
  {
    question: 'Why is vibration or a sensor marked unsupported?',
    answer: 'Browser and operating-system support varies. Some browsers do not expose the Vibration API or motion sensors, and privacy settings can suppress them. Unsupported means this page could not run that check—not that the device lacks the hardware.',
  },
  {
    question: 'Can this site test battery health, charging, physical buttons, or network hardware?',
    answer: 'Not reliably from a standard web page. Use the device manufacturer’s diagnostics and settings, check charging and buttons hands-on, and use a trusted network speed test for connection performance. A web page cannot certify battery condition or internal hardware.',
  },
]

export function SupportPage() {
  return (
    <div className="page-stack support-page">
      <header className="simple-page-heading">
        <span className="home-kicker">HELP / RESULTS & TROUBLESHOOTING</span>
        <h1>Help & support</h1>
        <p>Understand browser checks, resolve common permission issues, and prepare a clear report for an AI or support contact.</p>
      </header>

      <section className="support-handoff-card" aria-labelledby="support-handoff-title">
        <span className="support-card-icon"><FileText size={20} /></span>
        <div><span className="eyebrow">REPORT HANDOFF</span><h2 id="support-handoff-title">Share only what you choose</h2><p>Open a saved report to copy or share a plain-text summary, or export a PDF. The summary includes browser details, test results, and any notes you added. Review it first; this site never sends reports automatically.</p></div>
        <Link className="button button-primary" to="/reports">Open reports <ArrowRight size={16} /></Link>
      </section>

      <section className="support-topics" aria-labelledby="support-topics-title">
        <div className="support-section-heading"><CircleHelp size={19} /><div><span className="eyebrow">QUICK TROUBLESHOOTING</span><h2 id="support-topics-title">Common questions</h2></div></div>
        {HELP_TOPICS.map((topic) => <details className="support-topic" key={topic.question}><summary>{topic.question}</summary><p>{topic.answer}</p></details>)}
      </section>

      <section className="support-limits" aria-labelledby="support-limits-title">
        <ShieldCheck size={18} /><div><span className="eyebrow">IMPORTANT LIMITS</span><h2 id="support-limits-title">Browser checks are only one part of an inspection</h2><p>The site can show screen patterns, browser-received touch input, request audio/camera/vibration APIs, and display some sensor readings. It cannot confirm physical output routing, calibrate sensors, assess battery health, certify charging, test every physical button, or diagnose internal damage.</p><p>If a concern persists, use the manufacturer’s diagnostics or ask a qualified repair professional. A PDF or copied summary is supporting information—not a diagnosis.</p></div>
      </section>

      <div className="support-links">
        <Link className="button button-outline" to="/tests">Choose a test <ArrowRight size={15} /></Link>
        <Link className="button button-ghost" to="/device"><Info size={15} /> Browser-reported device details</Link>
      </div>
    </div>
  )
}
