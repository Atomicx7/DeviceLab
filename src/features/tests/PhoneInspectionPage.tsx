import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Activity, ArrowRight, Check, Clock3, FileText, Info, ShieldCheck, Smartphone } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { createInspectionSession, completeInspectionSession } from '../../core/inspectionSessions'
import { createResult } from '../../core/report'
import { getReport, saveReport } from '../../core/storage'
import type { InspectionReport, TestObservation, TestResult, TestStatus } from '../../core/types'
import { SMART_CHECK_STEPS } from './FullCheckPage'

export type PhoneHandsOnChoice = 'clear' | 'issue' | 'unsure' | 'skipped'

interface PhoneHandsOnItem {
  id: string
  title: string
  prompt: string
  limitation: string
}

const PHONE_HANDS_ON_ITEMS: PhoneHandsOnItem[] = [
  {
    id: 'body-and-glass',
    title: 'Body, glass & frame',
    prompt: 'Look for cracks, dents, loose seams, missing screws, water marks, or signs the case has been opened.',
    limitation: 'A visual check cannot reveal internal damage or confirm water resistance.',
  },
  {
    id: 'buttons-and-controls',
    title: 'Physical buttons & controls',
    prompt: 'With the owner’s permission, try the power, volume, mute, and other physical controls that are present.',
    limitation: 'A browser page cannot operate or diagnose physical buttons or switches.',
  },
  {
    id: 'ports-and-charging',
    title: 'Ports & charging',
    prompt: 'Inspect the charging port and accessories. If appropriate, confirm charging with the owner’s cable; do not force a plug.',
    limitation: 'The browser cannot test the charging circuit, port contacts, cable, or adapter.',
  },
  {
    id: 'connectivity',
    title: 'Calls & connectivity',
    prompt: 'If appropriate, check a call, SIM/mobile connection, Wi-Fi, and Bluetooth with the owner’s permission.',
    limitation: 'This is a hands-on check only. TestMyDevice does not measure network hardware quality or coverage.',
  },
  {
    id: 'battery-and-heat',
    title: 'Battery, heat & safety',
    prompt: 'Ask about battery life and observe normal use. Stop charging if the case or screen appears swollen, separated, or unusually hot.',
    limitation: 'Battery health and charging condition are not available to this browser. A visual or short-use check is not a battery diagnosis.',
  },
  {
    id: 'ownership-and-setup',
    title: 'Ownership & activation',
    prompt: 'Confirm the seller can sign out and that the phone can be set up by its next owner. Ask for appropriate proof of ownership.',
    limitation: 'This page does not verify ownership, activation locks, serial numbers, or IMEI. Do not enter serial or IMEI details here.',
  },
]

interface AnswerState {
  choice: PhoneHandsOnChoice | null
  note: string
}

type Answers = Record<string, AnswerState>

function emptyAnswers(): Answers {
  return Object.fromEntries(PHONE_HANDS_ON_ITEMS.map((item) => [item.id, { choice: null, note: '' }]))
}

function latestResult(report: InspectionReport, testId: string): TestResult | undefined {
  return [...report.results].reverse().find((result) => result.testId === testId)
}

function resultChoice(result: TestResult | undefined): PhoneHandsOnChoice | null {
  if (!result) return null
  if (result.status === 'passed') return 'clear'
  if (result.status === 'attention') return 'issue'
  if (result.status === 'skipped') return 'skipped'
  if (result.status === 'inconclusive') return 'unsure'
  return null
}

function resultNote(result: TestResult | undefined): string {
  return result?.observations.find((observation) => observation.source === 'user' && observation.kind === 'note')?.text.replace(/^User note:\s*/, '') ?? ''
}

function latestManualResult(report: InspectionReport, id: string): TestResult | undefined {
  return latestResult(report, `manual.phone.${id}`)
}

function phoneAnswersFromReport(report: InspectionReport): Answers {
  return Object.fromEntries(PHONE_HANDS_ON_ITEMS.map((item) => {
    const result = latestManualResult(report, item.id)
    return [item.id, { choice: resultChoice(result), note: resultNote(result) }]
  }))
}

function userStatus(choice: PhoneHandsOnChoice): TestStatus {
  if (choice === 'clear') return 'passed'
  if (choice === 'issue') return 'attention'
  if (choice === 'skipped') return 'skipped'
  return 'inconclusive'
}

function userObservation(choice: PhoneHandsOnChoice, recordedAt: string): TestObservation {
  if (choice === 'skipped') return { source: 'user', kind: 'action', text: 'User chose not to assess this item.', recordedAt }
  const text = choice === 'clear'
    ? 'User-reported hands-on impression: no issue noticed.'
    : choice === 'issue'
      ? 'User-reported hands-on impression: a concern was noted.'
      : 'User-reported hands-on impression: unsure.'
  return { source: 'user', kind: 'impression', text, recordedAt }
}

export function PhoneInspectionPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const sessionId = searchParams.get('session')
  const [session, setSession] = useState<InspectionReport | null>(null)
  const [loading, setLoading] = useState(Boolean(sessionId))
  const [starting, setStarting] = useState(false)
  const [savingChecklist, setSavingChecklist] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const [label, setLabel] = useState('Pre-purchase phone inspection')
  const [context, setContext] = useState('Checking a second-hand phone before purchase')
  const [answers, setAnswers] = useState<Answers>(() => emptyAnswers())
  const [error, setError] = useState('')
  const [savedNotice, setSavedNotice] = useState('')

  useEffect(() => {
    if (!sessionId) {
      setSession(null)
      setLoading(false)
      setError('')
      setAnswers(emptyAnswers())
      return
    }
    let active = true
    setLoading(true)
    setError('')
    void getReport(sessionId)
      .then(async (saved) => {
        if (!active) return
        if (!saved || saved.sessionType !== 'inspection' || (saved.inspectionProfile && saved.inspectionProfile !== 'pre_purchase_phone')) {
          setSession(null)
          setError('This phone inspection is not available in this browser.')
          return
        }
        const phoneSession: InspectionReport = saved.inspectionProfile === 'pre_purchase_phone'
          ? saved
          : { ...saved, inspectionProfile: 'pre_purchase_phone' }
        if (phoneSession !== saved) await saveReport(phoneSession)
        if (!active) return
        setSession(phoneSession)
        setLabel(phoneSession.label ?? 'Pre-purchase phone inspection')
        setContext(phoneSession.context ?? '')
        setAnswers(phoneAnswersFromReport(phoneSession))
      })
      .catch(() => {
        if (active) {
          setSession(null)
          setError('Saved inspection data could not be read. Check this browser’s local storage settings and try again.')
        }
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [sessionId])

  const browserStepCount = session
    ? SMART_CHECK_STEPS.filter((step) => Boolean(latestResult(session, step.testId))).length
    : 0
  const manualStepCount = session
    ? PHONE_HANDS_ON_ITEMS.filter((item) => Boolean(latestManualResult(session, item.id))).length
    : 0
  const allAnswered = useMemo(() => PHONE_HANDS_ON_ITEMS.every((item) => Boolean(answers[item.id]?.choice)), [answers])
  const canEdit = session?.sessionStatus !== 'complete'

  const startSession = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setStarting(true)
    setError('')
    try {
      const created = await createInspectionSession(label, context, 'pre_purchase_phone')
      navigate(`/tests/inspection/phone?session=${encodeURIComponent(created.id)}`)
    } catch {
      setError('The phone inspection could not be started in this browser. Check local storage settings and try again.')
    } finally {
      setStarting(false)
    }
  }

  const chooseAnswer = (itemId: string, choice: PhoneHandsOnChoice) => {
    setSavedNotice('')
    setAnswers((previous) => ({ ...previous, [itemId]: { ...(previous[itemId] ?? { choice: null, note: '' }), choice } }))
  }

  const changeNote = (itemId: string, note: string) => {
    setSavedNotice('')
    setAnswers((previous) => ({ ...previous, [itemId]: { ...(previous[itemId] ?? { choice: null, note: '' }), note } }))
  }

  const saveHandsOnChecklist = async () => {
    if (!session || !allAnswered || savingChecklist || !canEdit) return
    setSavingChecklist(true)
    setError('')
    setSavedNotice('')
    try {
      const latest = await getReport(session.id)
      if (!latest || latest.sessionStatus === 'complete') throw new Error('This inspection has already been finished or is unavailable.')
      const results = PHONE_HANDS_ON_ITEMS.map((item) => {
        const answer = answers[item.id]!
        const choice = answer.choice!
        const recordedAt = new Date().toISOString()
        const skipped = choice === 'skipped'
        const observations: TestObservation[] = [userObservation(choice, recordedAt)]
        if (answer.note.trim()) observations.push({ source: 'user', kind: 'note', text: `User note: ${answer.note.trim()}`, recordedAt })
        return createResult({
          testId: `manual.phone.${item.id}`,
          title: item.title,
          category: 'manual',
          status: userStatus(choice),
          evidenceStatus: skipped ? 'skipped' : 'not_applicable',
          evidenceSummary: skipped
            ? 'No hands-on assessment was reported for this item; you chose to skip it.'
            : 'This is your hands-on observation. The browser did not inspect or measure this item.',
          startedAt: recordedAt,
          observations,
          limitations: [item.limitation, 'User-reported only; not a browser measurement, diagnosis, or hardware certification.'],
        })
      })
      const updated: InspectionReport = { ...latest, results: [...latest.results, ...results] }
      await saveReport(updated)
      setSession(updated)
      setAnswers(phoneAnswersFromReport(updated))
      setSavedNotice('Hands-on checklist saved in this browser. These are your observations, not browser test results.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The hands-on checklist could not be saved locally. Try again.')
    } finally {
      setSavingChecklist(false)
    }
  }

  const finishSession = async () => {
    if (!session || finishing || session.results.length === 0) return
    setFinishing(true)
    setError('')
    try {
      await completeInspectionSession(session.id)
      navigate(`/reports/${encodeURIComponent(session.id)}`)
    } catch {
      setError('This inspection could not be marked complete. Its saved results are still available in Reports.')
    } finally {
      setFinishing(false)
    }
  }

  if (loading) return <div className="report-loading" role="status">Opening local phone inspection…</div>

  if (!sessionId) {
    return <div className="page-stack phone-inspection-page">
      <Link className="back-link" to="/">Back to overview</Link>
      <header className="simple-page-heading">
        <span className="home-kicker">BUYER’S GUIDE / PRE-PURCHASE</span>
        <h1>Second-hand phone inspection</h1>
        <p>A guided browser check plus a separate hands-on checklist for the parts a web page cannot inspect.</p>
      </header>
      <section className="phone-inspection-overview" aria-label="What this inspection covers">
        <div><Smartphone size={19} /><strong>Browser-assisted tests</strong><span>Screen, touch, speaker, microphone, vibration, camera preview, and sensors when available.</span></div>
        <div><Check size={19} /><strong>Buyer’s hands-on checklist</strong><span>Physical condition, controls, charging, connectivity, battery observations, and ownership setup.</span></div>
        <div><ShieldCheck size={19} /><strong>Local report</strong><span>Browser evidence and your own observations stay separate and remain in this browser.</span></div>
      </section>
      <form className="phone-inspection-start-form" onSubmit={(event) => void startSession(event)}>
        <label className="field-label">Inspection label<input value={label} maxLength={60} onChange={(event) => setLabel(event.target.value)} placeholder="For example, phone being inspected" /></label>
        <label className="field-label">Optional context<textarea rows={2} maxLength={300} value={context} onChange={(event) => setContext(event.target.value)} placeholder="For example, checking before purchase" /></label>
        <p className="inspection-session-privacy">The checklist and report stay on this device. Do not enter IMEI, serial numbers, account credentials, or other sensitive details.</p>
        {error && <div className="inline-error" role="alert"><Info size={15} />{error}</div>}
        <button className="button button-primary button-large" type="submit" disabled={starting}>{starting ? 'Starting locally…' : 'Start phone inspection'} <ArrowRight size={18} /></button>
      </form>
      <div className="smart-check-not-testable"><strong>Safety & limits:</strong> TestMyDevice cannot verify battery health, charging circuitry, activation locks, physical buttons, water resistance, or ownership. Use the owner’s permission for hands-on checks. If a phone appears swollen or unusually hot, stop charging it and seek professional advice.</div>
    </div>
  }

  if (!session) return <div className="page-stack phone-inspection-page">
    <Link className="back-link" to="/tests/inspection/phone">Start a new phone inspection</Link>
    <section className="reports-storage-error" role="alert"><div className="eyebrow">LOCAL INSPECTION UNAVAILABLE</div><h1>This phone inspection could not be opened.</h1><p>{error}</p></section>
  </div>

  const smartCheckUrl = `/tests/full?report=${encodeURIComponent(session.id)}&return=phone`
  const testPickerUrl = `/tests?session=${encodeURIComponent(session.id)}`

  return <div className="page-stack phone-inspection-page">
    <Link className="back-link" to="/">Back to overview</Link>
    <header className="simple-page-heading">
      <span className="home-kicker">PRE-PURCHASE PHONE INSPECTION / LOCAL REPORT</span>
      <h1>{session.label || 'Second-hand phone inspection'}</h1>
      <p>Check browser-accessible features, then record a separate hands-on checklist. Nothing is uploaded automatically.</p>
    </header>

    {error && <div className="inline-error" role="alert"><Info size={15} />{error}</div>}
    {savedNotice && <div className="report-handoff-message" role="status">{savedNotice}</div>}

    <section className="phone-inspection-progress" aria-label="Inspection progress">
      <div><span className="eyebrow">SMART CHECK</span><strong>{browserStepCount} / {SMART_CHECK_STEPS.length} steps recorded</strong><small>Display, touch, speaker, microphone, vibration, camera, and available sensors.</small></div>
      <div><span className="eyebrow">HANDS-ON CHECKLIST</span><strong>{manualStepCount} / {PHONE_HANDS_ON_ITEMS.length} items recorded</strong><small>These are your observations; the browser does not inspect these items.</small></div>
    </section>

    {session.context && <div className="report-context-note"><span className="eyebrow">INSPECTION CONTEXT</span><p>{session.context}</p></div>}

    {canEdit ? <section className="phone-inspection-browser-actions" aria-labelledby="phone-browser-check-title">
      <div><span className="eyebrow">BROWSER-ASSISTED / OPTIONAL ACCESS</span><h2 id="phone-browser-check-title">Run the Smart Device Health Check</h2><p>All seven existing test modules are guided in one resumable report. Skip any step; no missing check is marked as passed.</p></div>
      <div className="button-row">
        <Link className="button button-primary" to={smartCheckUrl}>{browserStepCount ? 'Continue smart check' : 'Start smart check'} <ArrowRight size={16} /></Link>
        <Link className="button button-outline" to={testPickerUrl}>Add one specific test</Link>
      </div>
    </section> : <section className="phone-inspection-browser-actions is-finished"><Check size={20} /><div><strong>Inspection finished</strong><p>This report is read-only. Review or export it from Reports.</p></div><Link className="button button-outline" to={`/reports/${encodeURIComponent(session.id)}`}>Open report</Link></section>}

    <section className="phone-hands-on-section" aria-labelledby="phone-hands-on-title">
      <div className="phone-hands-on-heading"><div><span className="eyebrow">YOUR OBSERVATIONS / NOT BROWSER EVIDENCE</span><h2 id="phone-hands-on-title">Hands-on buyer checklist</h2><p>Use the owner’s permission. Choose one answer for each item; “Not checked” records a skip rather than a pass.</p></div><span className="phone-checklist-duration"><Clock3 size={15} /> About 5 min</span></div>
      <div className="phone-hands-on-list">
        {PHONE_HANDS_ON_ITEMS.map((item, index) => {
          const current = answers[item.id] ?? { choice: null, note: '' }
          return <fieldset className="phone-hands-on-item" key={item.id} disabled={!canEdit}>
            <legend><span className="phone-hands-on-number">{String(index + 1).padStart(2, '0')}</span><span><strong>{item.title}</strong><small>{item.prompt}</small></span></legend>
            <div className="phone-answer-options" role="group" aria-label={`Your hands-on impression of ${item.title}`}>
              {([
                ['clear', 'No issue noticed'],
                ['issue', 'Concern noted'],
                ['unsure', 'Not sure'],
                ['skipped', 'Not checked'],
              ] as const).map(([choice, text]) => <button key={choice} className={`button ${current.choice === choice ? 'button-primary' : 'button-outline'}`} type="button" aria-pressed={current.choice === choice} onClick={() => chooseAnswer(item.id, choice)}>{text}</button>)}
            </div>
            {(current.choice === 'issue' || current.choice === 'unsure') && <label className="field-label phone-answer-note">Optional note<input maxLength={240} value={current.note} onChange={(event) => changeNote(item.id, event.target.value)} placeholder="Keep details general; don’t add serial or IMEI numbers" /></label>}
            <p className="phone-item-limitation"><Info size={14} />{item.limitation}</p>
          </fieldset>
        })}
      </div>
      {canEdit && <div className="phone-checklist-save-row"><button className="button button-primary" type="button" onClick={() => void saveHandsOnChecklist()} disabled={!allAnswered || savingChecklist}>{savingChecklist ? 'Saving locally…' : 'Save hands-on checklist'} <ArrowRight size={16} /></button><span>{allAnswered ? 'All six items have an explicit answer.' : 'Choose an answer for each item, including “Not checked”.'}</span></div>}
    </section>

    <section className="phone-inspection-summary" aria-label="Saved local inspection results">
      <div><FileText size={18} /><span><strong>{session.results.length} saved {session.results.length === 1 ? 'result' : 'results'}</strong><small>{session.sessionStatus === 'in_progress' ? 'In progress · saved on this device' : 'Complete · saved on this device'}</small></span></div>
      {canEdit && <button className="button button-primary" type="button" disabled={finishing || session.results.length === 0} onClick={() => void finishSession()}>{finishing ? 'Finishing…' : 'Finish inspection'} <ArrowRight size={16} /></button>}
      {!canEdit && <Link className="button button-outline" to={`/reports/${encodeURIComponent(session.id)}`}>Review report</Link>}
    </section>

    <p className="phone-inspection-disclaimer"><Activity size={15} /> This checklist does not produce a phone-health score. Browser evidence, your impression, and untested items remain distinct in the report.</p>
  </div>
}
