import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  Download,
  FileText,
  Info,
  Monitor,
  ShieldCheck,
  Share2,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { AccessibleDialog } from '../../components/AccessibleDialog'
import { createReportsBackup, parseReportsBackup } from '../../core/reportBackup'
import { formatDate, observationLabel, reportTitle, shortReportId, STATUS_LABELS } from '../../core/report'
import { buildReportSummary } from '../../core/reportSummary'
import { clearReports, deleteReport, getReport, loadReports, saveReport } from '../../core/storage'
import type { InspectionReport, TestResult, TestStatus } from '../../core/types'
import { exportReportPdf } from './pdf'

const STATUS_TONES: Record<TestStatus, string> = {
  passed: 'status-passed',
  attention: 'status-attention',
  failed: 'status-failed',
  inconclusive: 'status-inconclusive',
  unsupported: 'status-unsupported',
  permission_denied: 'status-permission-denied',
  skipped: 'status-skipped',
  not_run: 'status-not-run',
}

function StatusPill({ status }: { status: TestStatus }) {
  return <span className={`status-pill ${STATUS_TONES[status]}`}><i />{STATUS_LABELS[status]}</span>
}

function ReportRow({ report }: { report: InspectionReport }) {
  return <Link to={`/reports/${report.id}`} className="report-list-row">
    <div className="report-list-date"><span>{new Date(report.createdAt).toLocaleDateString(undefined, { day: '2-digit' })}</span><small>{new Date(report.createdAt).toLocaleDateString(undefined, { month: 'short' })}</small></div>
    <div className="report-list-file"><FileText size={19} /></div>
    <div className="report-list-info"><strong>{reportTitle(report)}</strong><span>{formatDate(report.createdAt, true)} · {report.device.platform}{report.sessionStatus === 'in_progress' ? ' · In progress' : ''}</span></div>
    <ChevronRight size={18} className="report-list-chevron" />
  </Link>
}

function ConfirmDialog({ title, description, confirmLabel, onConfirm, onCancel, busy = false }: { title: string; description: string; confirmLabel: string; onConfirm: () => void; onCancel: () => void; busy?: boolean }) {
  return <div className="modal-scrim" onClick={(event) => { if (event.target === event.currentTarget) onCancel() }}><AccessibleDialog className="confirm-dialog" titleId="confirm-title" onClose={onCancel}><div className="confirm-dialog-icon"><Trash2 size={18} /></div><div className="eyebrow">LOCAL STORAGE</div><h2 id="confirm-title">{title}</h2><p>{description}</p><div className="button-row"><button className="button button-danger" disabled={busy} onClick={onConfirm}>{busy ? 'Deleting…' : confirmLabel}</button><button className="button button-ghost" onClick={onCancel}>Cancel</button></div></AccessibleDialog></div>
}

export function ReportsPage() {
  const navigate = useNavigate()
  const [reports, setReports] = useState<InspectionReport[]>([])
  const [loading, setLoading] = useState(true)
  const [confirm, setConfirm] = useState<'all' | string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [storageWarning, setStorageWarning] = useState('')
  const [backupMessage, setBackupMessage] = useState('')
  const [backupError, setBackupError] = useState('')
  const [importing, setImporting] = useState(false)
  const importInputRef = useRef<HTMLInputElement>(null)

  const refresh = async (): Promise<boolean> => {
    setLoading(true)
    setLoadError('')
    setStorageWarning('')
    try {
      const result = await loadReports()
      setReports(result.reports)
      setStorageWarning(result.warning ?? '')
      return true
    } catch {
      setReports([])
      setLoadError('Saved reports could not be read from this browser. They have not been deleted; check browser storage settings and try again.')
      return false
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void refresh() }, [])

  const exportBackup = () => {
    setBackupError('')
    setBackupMessage('')
    try {
      const blob = new Blob([createReportsBackup(reports)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `testmydevice-backup-${new Date().toISOString().slice(0, 10)}.json`
      anchor.click()
      URL.revokeObjectURL(url)
      setBackupMessage(`Backup created with ${reports.length} available ${reports.length === 1 ? 'report' : 'reports'}.${storageWarning ? ' Storage was incomplete, so this backup may not include every saved report.' : ''} Keep the file private; it may contain personal notes.`)
    } catch {
      setBackupError('The backup could not be created in this browser.')
    }
  }

  const importBackup = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setImporting(true)
    setBackupError('')
    setBackupMessage('')
    try {
      const imported = parseReportsBackup(await file.text())
      const current = await loadReports()
      if (current.warning) throw new Error('Local report storage is incomplete. Export available reports and resolve the storage warning before importing.')
      const knownIds = new Set(current.reports.map((report) => report.id))
      const additions = imported.filter((report) => !knownIds.has(report.id))
      for (const report of additions) await saveReport(report)
      if (!await refresh()) throw new Error('The imported reports could not be confirmed in local storage.')
      const skipped = imported.length - additions.length
      setBackupMessage(`Imported ${additions.length} ${additions.length === 1 ? 'report' : 'reports'}${skipped ? `; skipped ${skipped} duplicate ${skipped === 1 ? 'ID' : 'IDs'}` : ''}.`)
    } catch (reason) {
      setBackupError(reason instanceof Error ? reason.message : 'The backup could not be imported.')
    } finally {
      event.target.value = ''
      setImporting(false)
    }
  }

  const performDelete = async () => {
    if (!confirm) return
    setBusy(true)
    try {
      if (confirm === 'all') await clearReports()
      else await deleteReport(confirm)
      setConfirm(null)
      await refresh()
    } catch {
      setError('The report could not be deleted. Check this browser’s local storage settings and try again.')
    } finally { setBusy(false) }
  }

  return <div className="page-stack">
    <div className="page-intro"><div><div className="eyebrow">LOCAL HISTORY</div><h1>Reports</h1><p>Saved results stay in this browser. Export, back up, or delete them whenever you like.</p></div><div className="report-intro-actions">{reports.length > 0 && <button className="button button-ghost button-danger-text" onClick={() => setConfirm('all')}><Trash2 size={16} /> Clear all</button>}</div></div>

    <section className="report-backup-tools" aria-label="Report backup and restore">
      <input ref={importInputRef} className="visually-hidden" type="file" accept="application/json,.json" aria-label="Choose a TestMyDevice JSON backup" onChange={(event) => void importBackup(event)} />
      <button className="button button-outline" type="button" disabled={reports.length === 0 || Boolean(loadError)} onClick={exportBackup}><Download size={16} /> {storageWarning ? 'Export available reports as JSON' : 'Export all as JSON'}</button>
      <button className="button button-outline" type="button" disabled={importing || Boolean(loadError) || Boolean(storageWarning)} onClick={() => importInputRef.current?.click()}><Upload size={16} />{importing ? 'Importing…' : 'Import backup'}</button>
      <p>{storageWarning ? 'Only reports currently available below can be exported; this backup may be incomplete. ' : 'Backups include device details and any notes. '}Keep the file private; import merges reports and skips duplicate IDs.</p>
      {backupMessage && <div className="report-backup-status" role="status">{backupMessage}</div>}
      {backupError && <div className="inline-error" role="alert"><X size={15} />{backupError}</div>}
    </section>
    {storageWarning && <div className="report-storage-warning" role="alert"><Info size={16} /><span>{storageWarning}</span></div>}

    {reports.length > 0 && !loadError && <div className="report-summary-bar"><div><span className="summary-bar-number">{reports.length}</span><span>{reports.length === 1 ? 'saved report' : 'saved reports'}</span></div><div className="summary-bar-divider" /><div><span className="summary-bar-icon"><Monitor size={17} /></span><span>Stored in this browser</span></div><div className="summary-bar-spacer" /><button className="text-button" onClick={() => navigate('/tests')}>Start a check <ArrowRight size={16} /></button></div>}

    {error && <div className="inline-error" role="alert"><X size={15} />{error}</div>}
    {loadError ? <section className="reports-storage-error" role="alert"><div className="eyebrow">LOCAL STORAGE UNAVAILABLE</div><h2>Your saved reports could not be read.</h2><p>{loadError}</p><button className="button button-outline" type="button" onClick={() => void refresh()}>Try again</button></section>
      : loading ? <div className="report-loading">Loading local reports…</div>
        : storageWarning && reports.length === 0 ? <section className="reports-storage-error" role="alert"><div className="eyebrow">REPORT LIST INCOMPLETE</div><h2>No complete report list is available.</h2><p>{storageWarning}</p></section>
          : reports.length > 0 ? <div className="report-list">{reports.map((report) => <div className="report-list-wrap" key={report.id}><ReportRow report={report} /><button className="report-delete-button" onClick={() => setConfirm(report.id)} aria-label={`Delete report ${shortReportId(report.id)}`}><Trash2 size={15} /></button></div>)}</div>
          : <div className="reports-empty-state"><div className="empty-report-art"><div className="empty-art-paper"><span /><span /><span /><i /></div><div className="empty-art-check"><Check size={17} /></div></div><div className="eyebrow">REPORTS</div><h2>No saved reports</h2><p>Save a browser-assisted check to keep its evidence and your impression in this browser.</p><button className="button button-primary" onClick={() => navigate('/tests')}>Choose a check <ArrowRight size={17} /></button></div>}

    <div className="report-privacy-foot"><Info size={15} /><span>Clearing browser data may remove local reports. JSON backups include your notes; exported PDFs and backups are saved outside TestMyDevice.</span></div>
    {confirm && <ConfirmDialog title={confirm === 'all' ? 'Delete all reports?' : 'Delete this report?'} description="This removes the selected report from this browser. The action can’t be undone." confirmLabel={confirm === 'all' ? 'Delete all reports' : 'Delete report'} onConfirm={() => void performDelete()} onCancel={() => setConfirm(null)} busy={busy} />}
  </div>
}

const MEASUREMENT_LABELS: Record<string, string> = {
  pointerEvents: 'Pointer events',
  pointerDowns: 'Pointer downs',
  pointerMoves: 'Pointer moves',
  pointerUps: 'Pointer ups',
  pointerCancellations: 'Pointer cancellations',
  unexpectedLostCaptures: 'Unexpected lost captures',
  pointerTypesObserved: 'Pointer types',
  inputTypesIncludingKeyboard: 'Input types',
  captureRequestFailures: 'Capture request failures',
  strokesStarted: 'Strokes started',
  completedStrokes: 'Completed strokes',
  sampledPoints: 'Sampled points',
  sampledDistanceCssPx: 'Sampled path distance (CSS px)',
  movesWithoutActiveStroke: 'Moves without active stroke',
  pointerCellsTouched: 'Touch squares reached',
  pointerCellsUntouched: 'Touch squares not reached',
  rowsFullyCovered: 'Rows fully covered',
  columnsFullyCovered: 'Columns fully covered',
  keyboardCellsMarked: 'Keyboard cells marked',
  topEdgeObserved: 'Top edge',
  rightEdgeObserved: 'Right edge',
  bottomEdgeObserved: 'Bottom edge',
  leftEdgeObserved: 'Left edge',
  topLeftCornerObserved: 'Top-left corner',
  topRightCornerObserved: 'Top-right corner',
  bottomLeftCornerObserved: 'Bottom-left corner',
  bottomRightCornerObserved: 'Bottom-right corner',
  pointerZonesObserved: 'Touch areas reached',
  keyboardZonesMarked: 'Keyboard zones marked',
  maxSimultaneousPointers: 'Max simultaneous pointers',
  maxSimultaneousTouchPointers: 'Max simultaneous touch points',
  simultaneousPointerIdsObserved: 'Two pointer IDs together',
  simultaneousTouchPointerIdsObserved: 'Two touch IDs together',
  firstConcurrentPointerIds: 'First concurrent pointer IDs',
  firstConcurrentTouchPointerIds: 'First concurrent touch IDs',
  pointerIdsObserved: 'Pointer IDs seen',
  speakerApiAvailable: 'Speaker audio API available',
  microphoneApiAvailable: 'Microphone APIs available',
  cameraApiAvailable: 'Camera API available',
  sensorsApiAvailable: 'Sensor APIs available',
  toneFrequenciesHz: 'Tone frequencies (Hz)',
  toneCount: 'Generated tone count',
  toneDurationMs: 'Tone duration (ms)',
  captureDurationMs: 'Capture duration (ms)',
  peakInputDbfs: 'Peak microphone input (dBFS)',
  analysisFrames: 'Microphone analysis frames',
  vibrationApiAvailable: 'Vibration API available',
  patternAccepted: 'Vibration request accepted',
  patternMs: 'Vibration pattern timing (ms)',
  requestedFacingMode: 'Requested camera direction',
  reportedFacingMode: 'Browser-reported camera direction',
  videoTrackState: 'Video track state',
  videoWidth: 'Reported video width (px)',
  videoHeight: 'Reported video height (px)',
  reportedFrameRate: 'Reported frame rate (fps)',
  barometerAvailable: 'Barometer API available',
  magnetometerAvailable: 'Magnetometer API available',
  ambientLightAvailable: 'Ambient-light API available',
  motionEventsAvailable: 'Motion events available',
  motionSamples: 'Motion samples',
  stepLikeMovements: 'Step-like movement events',
  pressureHpa: 'Reported pressure (hPa)',
  relativeHeightEstimateM: 'Relative height estimate (m)',
  magneticMagnitudeMicrotesla: 'Magnetic field magnitude (µT)',
  illuminanceLux: 'Reported illuminance (lux)',
}

function formatMeasurementValue(value: number | string | boolean): string {
  return typeof value === 'boolean' ? (value ? 'Observed' : 'Not observed') : String(value)
}

function ResultCard({ result }: { result: TestResult }) {
  return <article className="result-card">
    <div className="result-card-header"><div className={`result-type-icon result-type-${result.category}`}><FileText size={16} /></div><div className="result-card-title"><span className="eyebrow">{result.category.toUpperCase()} CHECK · {formatDate(result.completedAt, true)}</span><h3>{result.title}</h3></div><StatusPill status={result.status} /></div>
    {result.category === 'manual'
      ? <div className="result-evidence-summary is-user-reported-only"><span className="eyebrow">USER-REPORTED ONLY · NO BROWSER MEASUREMENT</span><p>{result.evidenceSummary || 'This is a hands-on observation. The browser did not inspect this item.'}</p></div>
      : result.evidenceStatus && <div className="result-evidence-summary"><span className="eyebrow">BROWSER TASK EVIDENCE · {result.evidenceStatus.replaceAll('_', ' ').toUpperCase()}</span><p>{result.evidenceSummary || 'Browser task evidence was recorded separately from your impression.'}</p></div>}
    {result.measurements && Object.keys(result.measurements).length > 0 && <div className="result-measurements">{Object.entries(result.measurements).map(([key, value]) => <div key={key}><span>{MEASUREMENT_LABELS[key] ?? key.replaceAll(/([A-Z])/g, ' $1')}</span><strong>{formatMeasurementValue(value)}</strong></div>)}</div>}
    <div className="result-observations">{result.observations.map((observation, index) => <div className="result-observation" key={`${observation.source}-${index}`}><span className={`observation-source source-${observation.source}`}>{observationLabel(observation)}</span><p>{observation.text}</p></div>)}</div>
    {result.status === 'attention' && <div className="result-next-step"><strong>Next step</strong><p>{result.category === 'manual' ? 'Consider a closer in-person inspection of the item you noted. This checklist is your report, not a diagnosis.' : 'Repeat the check if useful. If the concern remains, ask a repair professional to inspect the device; this browser report is not a diagnosis.'}</p></div>}
    <div className="result-scope-note"><Info size={14} /><p>Browser task evidence and your impression are separate. Neither is a hardware certification or a diagnosis.</p></div>
    {result.limitations.length > 0 && <details className="result-limitations"><summary><Info size={14} /> Task-specific limitations</summary><ul>{result.limitations.map((limitation) => <li key={limitation}>{limitation}</li>)}</ul></details>}
  </article>
}

export function ReportDetailPage() {
  const { reportId = '' } = useParams()
  const navigate = useNavigate()
  const [report, setReport] = useState<InspectionReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  const [handoffMessage, setHandoffMessage] = useState('')
  const [handoffError, setHandoffError] = useState('')
  const [labelDraft, setLabelDraft] = useState('')
  const [savingLabel, setSavingLabel] = useState(false)
  const [labelSaved, setLabelSaved] = useState(false)
  const [labelError, setLabelError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setLoadError('')
    void getReport(reportId).then((result) => {
      if (!active) return
      setReport(result ?? null)
      setLabelDraft(result?.label ?? '')
    }).catch(() => {
      if (active) {
        setReport(null)
        setLoadError('This browser could not read the report from local storage. The report may still be present; check browser storage settings and retry.')
      }
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [reportId])

  const exportPdf = async () => {
    if (!report) return
    setExporting(true)
    setExportError('')
    try { await exportReportPdf(report) }
    catch { setExportError('PDF export did not finish. Try again or use your browser’s Print command.') }
    finally { setExporting(false) }
  }

  const copyReportSummary = async () => {
    if (!report) return
    setHandoffError('')
    setHandoffMessage('')
    try {
      await navigator.clipboard.writeText(buildReportSummary(report))
      setHandoffMessage('Summary copied. Review its device details and notes before forwarding; nothing was sent automatically.')
    } catch {
      setHandoffError('Clipboard access was blocked. Try PDF export or select the report details and copy them manually.')
    }
  }

  const shareReportSummary = async () => {
    if (!report) return
    setHandoffError('')
    setHandoffMessage('')
    if (typeof navigator.share !== 'function') {
      await copyReportSummary()
      return
    }
    try {
      await navigator.share({ title: `${reportTitle(report)} · TestMyDevice`, text: buildReportSummary(report) })
      setHandoffMessage('Share sheet opened. The report leaves this browser only if you choose a recipient and confirm sharing.')
    } catch (reason) {
      if (reason instanceof Error && reason.name === 'AbortError') {
        setHandoffMessage('Sharing cancelled. The report remains in this browser.')
      } else {
        setHandoffError('The share sheet could not open. You can copy the summary or export a PDF instead.')
      }
    }
  }

  const saveReportLabel = async () => {
    if (!report) return
    const label = labelDraft.trim().slice(0, 60)
    const updated: InspectionReport = { ...report, label: label || undefined }
    setSavingLabel(true)
    setLabelError('')
    setLabelSaved(false)
    try {
      await saveReport(updated)
      setReport(updated)
      setLabelDraft(label)
      setLabelSaved(true)
    } catch {
      setLabelError('The label could not be saved in this browser. Try again or check local storage settings.')
    } finally {
      setSavingLabel(false)
    }
  }

  const resumePath = report?.sessionType === 'inspection'
    ? report.inspectionProfile === 'pre_purchase_phone'
      ? `/tests/inspection/phone?session=${encodeURIComponent(report.id)}`
      : `/tests?session=${encodeURIComponent(report.id)}`
    : report?.sessionType === 'full_check'
      ? `/tests/full?report=${encodeURIComponent(report.id)}`
      : '/tests'

  if (loading) return <div className="report-loading" role="status">Opening local report…</div>
  if (loadError) return <div className="report-missing" role="alert"><div className="empty-file-icon"><FileText size={18} /></div><div className="eyebrow">LOCAL STORAGE UNAVAILABLE</div><h1>This report could not be read.</h1><p>{loadError}</p><button className="button button-primary" onClick={() => navigate('/reports')}>Back to reports <ArrowRight size={15} /></button></div>
  if (!report) return <div className="report-missing"><div className="empty-file-icon"><FileText size={18} /></div><div className="eyebrow">REPORT NOT FOUND</div><h1>This report isn’t in this browser.</h1><p>It may have been deleted, removed with browser data, or restored from another backup.</p><button className="button button-primary" onClick={() => navigate('/reports')}>Back to reports <ArrowRight size={15} /></button></div>

  return <div className="page-stack report-detail-page">
    <button className="back-link" onClick={() => navigate('/reports')}><ArrowLeft size={15} /> All reports</button>
    <div className="report-detail-header"><div><div className="eyebrow">LOCAL REPORT / {shortReportId(report.id)}</div><h1>{reportTitle(report)}</h1><p>Saved {formatDate(report.createdAt, true)} · {report.device.platform} · {report.device.browser}</p></div><div className="report-handoff-actions"><button className="button button-outline" type="button" onClick={() => void copyReportSummary()}><Copy size={15} />Copy summary</button>{typeof navigator.share === 'function' && <button className="button button-outline" type="button" onClick={() => void shareReportSummary()}><Share2 size={15} />Share summary</button>}<button className="button button-primary" onClick={() => void exportPdf()} disabled={exporting}><Download size={16} />{exporting ? 'Preparing PDF…' : 'Export PDF'}</button></div></div>
    <p className="report-handoff-note">The summary includes browser-reported device details and any notes you added. Review it before forwarding; nothing is sent automatically.</p>
    {handoffMessage && <div className="report-handoff-message" role="status">{handoffMessage}</div>}
    {handoffError && <div className="inline-error" role="alert"><Info size={15} />{handoffError}</div>}
    {exportError && <div className="inline-error" role="alert"><Info size={15} />{exportError}</div>}
    {report.sessionStatus === 'in_progress' && <section className="report-session-progress" aria-label="Inspection session status"><div><span className="eyebrow">INSPECTION IN PROGRESS</span><p>This report is saved so far. Continue testing or finish later; you can return here from Reports.</p></div><button className="button button-primary" type="button" onClick={() => navigate(resumePath)}>Continue inspection <ArrowRight size={16} /></button></section>}
    {report.context && <div className="report-context-note"><span className="eyebrow">INSPECTION CONTEXT</span><p>{report.context}</p></div>}
    <form className="report-label-editor" onSubmit={(event) => { event.preventDefault(); void saveReportLabel() }}>
      <label className="field-label">Optional device label<input value={labelDraft} maxLength={60} onChange={(event) => { setLabelDraft(event.target.value); setLabelSaved(false) }} placeholder="For example, phone being inspected" aria-label="Optional device label" /></label>
      <button className="button button-outline" type="submit" disabled={savingLabel || labelDraft.trim() === (report.label ?? '')}>{savingLabel ? 'Saving label…' : 'Save label'}</button>
      {labelSaved && <span className="report-label-status" role="status">Label saved locally.</span>}
      {labelError && <span className="report-label-status is-error" role="alert">{labelError}</span>}
    </form>

    <div className="report-detail-summary"><div className="report-detail-summary-title"><div className="report-summary-icon"><Monitor size={18} /></div><div><span className="eyebrow">BROWSER-REPORTED DEVICE</span><strong>{report.device.platform}</strong><span>{report.device.browser} · {report.device.screenWidth} × {report.device.screenHeight} CSS px · {report.device.pixelRatio.toFixed(2)}× pixel ratio</span></div></div></div>

    <div className="section-heading-row report-tests-heading"><div><div className="eyebrow">RESULTS</div><h2>{report.results.length === 1 ? 'Result' : 'Results'}</h2></div></div>
    {report.results.length ? <div className="report-result-list">{report.results.map((result, index) => <ResultCard key={`${result.testId}-${index}`} result={result} />)}</div> : <div className="report-empty-results">No test results have been saved to this inspection yet.</div>}

    <div className="report-disclaimer-card"><ShieldCheck size={16} /><p>This report records browser observations and your own notes. It is not a hardware certification or a guarantee of device condition.</p><span>TESTMYDEVICE · V1</span></div>
    <div className="report-detail-actions"><Link to="/tests" className="text-button">Run another device check <ArrowUpRight size={14} /></Link><Link to="/support" className="text-button">Help & report sharing <ChevronRight size={14} /></Link></div>
  </div>
}
