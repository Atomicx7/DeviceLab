import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Download,
  FileText,
  Info,
  Monitor,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'
import { formatDate, reportTitle, shortReportId, STATUS_LABELS } from '../../core/report'
import { clearReports, deleteReport, getReport, listReports, saveReport } from '../../core/storage'
import type { InspectionReport, TestResult, TestStatus } from '../../core/types'
import { exportReportPdf } from './pdf'

const STATUS_TONES: Record<TestStatus, string> = {
  passed: 'status-passed',
  attention: 'status-attention',
  failed: 'status-failed',
  inconclusive: 'status-inconclusive',
  unsupported: 'status-unsupported',
  not_run: 'status-not-run',
}

function StatusPill({ status }: { status: TestStatus }) {
  return <span className={`status-pill ${STATUS_TONES[status]}`}><i />{STATUS_LABELS[status]}</span>
}

function ReportRow({ report }: { report: InspectionReport }) {
  return <Link to={`/reports/${report.id}`} className="report-list-row">
    <div className="report-list-date"><span>{new Date(report.createdAt).toLocaleDateString(undefined, { day: '2-digit' })}</span><small>{new Date(report.createdAt).toLocaleDateString(undefined, { month: 'short' })}</small></div>
    <div className="report-list-file"><FileText size={19} /></div>
    <div className="report-list-info"><strong>{reportTitle(report)}</strong><span>{formatDate(report.createdAt, true)} · {report.device.platform}</span></div>
    <ChevronRight size={18} className="report-list-chevron" />
  </Link>
}

function ConfirmDialog({ title, description, confirmLabel, onConfirm, onCancel, busy = false }: { title: string; description: string; confirmLabel: string; onConfirm: () => void; onCancel: () => void; busy?: boolean }) {
  return <div className="modal-scrim" onClick={(event) => { if (event.target === event.currentTarget) onCancel() }}><section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-title"><div className="confirm-dialog-icon"><Trash2 size={18} /></div><div className="eyebrow">LOCAL STORAGE</div><h2 id="confirm-title">{title}</h2><p>{description}</p><div className="button-row"><button className="button button-danger" disabled={busy} onClick={onConfirm}>{busy ? 'Deleting…' : confirmLabel}</button><button className="button button-ghost" onClick={onCancel}>Cancel</button></div></section></div>
}

export function ReportsPage() {
  const navigate = useNavigate()
  const [reports, setReports] = useState<InspectionReport[]>([])
  const [loading, setLoading] = useState(true)
  const [confirm, setConfirm] = useState<'all' | string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const refresh = async () => {
    setLoading(true)
    const result = await listReports()
    setReports(result)
    setLoading(false)
  }

  useEffect(() => { void refresh() }, [])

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
    <div className="page-intro"><div><div className="eyebrow">LOCAL HISTORY</div><h1>Reports</h1><p>Saved results stay in this browser. Export or delete them whenever you like.</p></div><div className="report-intro-actions">{reports.length > 0 && <button className="button button-ghost button-danger-text" onClick={() => setConfirm('all')}><Trash2 size={16} /> Clear all</button>}</div></div>

    {reports.length > 0 && <div className="report-summary-bar"><div><span className="summary-bar-number">{reports.length}</span><span>{reports.length === 1 ? 'saved report' : 'saved reports'}</span></div><div className="summary-bar-divider" /><div><span className="summary-bar-icon"><Monitor size={17} /></span><span>Stored in this browser</span></div><div className="summary-bar-spacer" /><button className="text-button" onClick={() => navigate('/tests/display/start?mode=guided')}>Start a check <ArrowRight size={16} /></button></div>}

    {error && <div className="inline-error" role="alert"><X size={15} />{error}</div>}
    {loading ? <div className="report-loading">Loading local reports…</div> : reports.length > 0 ? <div className="report-list">{reports.map((report) => <div className="report-list-wrap" key={report.id}><ReportRow report={report} /><button className="report-delete-button" onClick={() => setConfirm(report.id)} aria-label={`Delete report ${shortReportId(report.id)}`}><Trash2 size={15} /></button></div>)}</div> : <div className="reports-empty-state"><div className="empty-report-art"><div className="empty-art-paper"><span /><span /><span /><i /></div><div className="empty-art-check"><Check size={17} /></div></div><div className="eyebrow">REPORTS</div><h2>No saved reports</h2><p>Save a display or touch result to keep it in this browser.</p><button className="button button-primary" onClick={() => navigate('/tests/display/start?mode=guided')}>Start a display check <ArrowRight size={17} /></button></div>}

    <div className="report-privacy-foot"><Info size={15} /><span>Clearing browser data may remove saved reports. Exported PDFs are saved outside TestMyDevice.</span></div>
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
  pointerCellsTouched: 'Pointer cells reached',
  pointerCellsUntouched: 'Pointer cells not reached',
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
  pointerZonesObserved: 'Pointer zones reached',
  keyboardZonesMarked: 'Keyboard zones marked',
  maxSimultaneousPointers: 'Max simultaneous pointers',
  maxSimultaneousTouchPointers: 'Max simultaneous touch pointers',
  simultaneousPointerIdsObserved: 'Two pointer IDs together',
  simultaneousTouchPointerIdsObserved: 'Two touch IDs together',
  firstConcurrentPointerIds: 'First concurrent pointer IDs',
  firstConcurrentTouchPointerIds: 'First concurrent touch IDs',
  pointerIdsObserved: 'Pointer IDs seen',
}

function formatMeasurementValue(value: number | string | boolean): string {
  return typeof value === 'boolean' ? (value ? 'Observed' : 'Not observed') : String(value)
}

function ResultCard({ result }: { result: TestResult }) {
  return <article className="result-card">
    <div className="result-card-header"><div className={`result-type-icon result-type-${result.category}`}><FileText size={16} /></div><div className="result-card-title"><span className="eyebrow">{result.category.toUpperCase()} CHECK · {formatDate(result.completedAt, true)}</span><h3>{result.title}</h3></div><StatusPill status={result.status} /></div>
    {result.measurements && Object.keys(result.measurements).length > 0 && <div className="result-measurements">{Object.entries(result.measurements).map(([key, value]) => <div key={key}><span>{MEASUREMENT_LABELS[key] ?? key.replaceAll(/([A-Z])/g, ' $1')}</span><strong>{formatMeasurementValue(value)}</strong></div>)}</div>}
    <div className="result-observations">{result.observations.map((observation, index) => <div className="result-observation" key={`${observation.source}-${index}`}><span className={`observation-source source-${observation.source}`}>{observation.source === 'user' ? 'YOUR NOTE' : 'BROWSER'}</span><p>{observation.text}</p></div>)}</div>
    <div className="result-scope-note"><Info size={14} /><p>These browser observations are separate from your note. They are not a hardware certification or a diagnosis.</p></div>
    {result.limitations.length > 0 && <details className="result-limitations"><summary><Info size={14} /> Task-specific limitations</summary><ul>{result.limitations.map((limitation) => <li key={limitation}>{limitation}</li>)}</ul></details>}
  </article>
}

export function ReportDetailPage() {
  const { reportId = '' } = useParams()
  const navigate = useNavigate()
  const [report, setReport] = useState<InspectionReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  const [labelDraft, setLabelDraft] = useState('')
  const [savingLabel, setSavingLabel] = useState(false)
  const [labelSaved, setLabelSaved] = useState(false)
  const [labelError, setLabelError] = useState('')

  useEffect(() => {
    let active = true
    void getReport(reportId).then((result) => {
      if (!active) return
      setReport(result ?? null)
      setLabelDraft(result?.label ?? '')
      setLoading(false)
    })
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

  if (loading)  return <div className="report-loading">Opening local report…</div>
  if (!report) return <div className="report-missing"><div className="empty-file-icon"><FileText size={18} /></div><div className="eyebrow">REPORT NOT FOUND</div><h1>This report isn’t in this browser.</h1><p>It may have been deleted or removed with browser data.</p><button className="button button-primary" onClick={() => navigate('/reports')}>Back to reports <ArrowRight size={15} /></button></div>

  return <div className="page-stack report-detail-page">
    <button className="back-link" onClick={() => navigate('/reports')}><ArrowLeft size={15} /> All reports</button>
    <div className="report-detail-header"><div><div className="eyebrow">LOCAL REPORT / {shortReportId(report.id)}</div><h1>{reportTitle(report)}</h1><p>Saved {formatDate(report.createdAt, true)} · {report.device.platform} · {report.device.browser}</p></div><button className="button button-primary" onClick={() => void exportPdf()} disabled={exporting}><Download size={16} />{exporting ? 'Preparing PDF…' : 'Export PDF'}</button></div>
    {exportError && <div className="inline-error" role="alert"><Info size={15} />{exportError}</div>}
    <form className="report-label-editor" onSubmit={(event) => { event.preventDefault(); void saveReportLabel() }}>
      <label className="field-label">Optional device label<input value={labelDraft} maxLength={60} onChange={(event) => { setLabelDraft(event.target.value); setLabelSaved(false) }} placeholder="For example, phone being inspected" aria-label="Optional device label" /></label>
      <button className="button button-outline" type="submit" disabled={savingLabel || labelDraft.trim() === (report.label ?? '')}>{savingLabel ? 'Saving label…' : 'Save label'}</button>
      {labelSaved && <span className="report-label-status" role="status">Label saved locally.</span>}
      {labelError && <span className="report-label-status is-error" role="alert">{labelError}</span>}
    </form>

    <div className="report-detail-summary"><div className="report-detail-summary-title"><div className="report-summary-icon"><Monitor size={18} /></div><div><span className="eyebrow">BROWSER-REPORTED DEVICE</span><strong>{report.device.platform}</strong><span>{report.device.browser} · {report.device.screenWidth} × {report.device.screenHeight} CSS px · {report.device.pixelRatio.toFixed(2)}× pixel ratio</span></div></div></div>

    <div className="section-heading-row report-tests-heading"><div><div className="eyebrow">RESULTS</div><h2>{report.results.length === 1 ? 'Result' : 'Results'}</h2></div></div>
    <div className="report-result-list">{report.results.map((result, index) => <ResultCard key={`${result.testId}-${index}`} result={result} />)}</div>

    <div className="report-disclaimer-card"><ShieldCheck size={16} /><p>This report records browser observations and your own notes. It is not a hardware certification or a guarantee of device condition.</p><span>TESTMYDEVICE · V1</span></div>
    <div className="report-detail-actions"><Link to="/tests/display" className="text-button">Run another display check <ArrowUpRight size={14} /></Link><Link to="/tests/touch" className="text-button">Open Touch Lab <ChevronRight size={14} /></Link></div>
  </div>
}
