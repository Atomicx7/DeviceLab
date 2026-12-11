import type { InspectionReport, TestResult } from '../../core/types'
import { formatDate, reportTitle, shortReportId, STATUS_LABELS } from '../../core/report'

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

function resultLabel(result: TestResult): string {
  return STATUS_LABELS[result.status] ?? result.status
}

function measurementValue(value: number | string | boolean): string {
  return typeof value === 'boolean' ? (value ? 'Observed' : 'Not observed') : String(value)
}

export async function exportReportPdf(report: InspectionReport): Promise<void> {
  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const margin = 18
  let y = 20

  const drawFooter = () => {
    pdf.setDrawColor(33, 22, 55)
    pdf.setLineWidth(0.35)
    pdf.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13)
    pdf.setFont('courier', 'normal')
    pdf.setFontSize(7)
    pdf.setTextColor(81, 70, 108)
    pdf.text('TESTMYDEVICE / BROWSER INPUT REPORT', margin, pageHeight - 8)
    pdf.text(shortReportId(report.id), pageWidth - margin, pageHeight - 8, { align: 'right' })
  }

  const newPageIfNeeded = (height = 10) => {
    if (y + height > pageHeight - 19) {
      pdf.addPage()
      y = 20
      drawFooter()
      y = 20
    }
  }

  const wrapped = (text: string, width = pageWidth - margin * 2, fontSize = 10) => {
    pdf.setFontSize(fontSize)
    return pdf.splitTextToSize(text, width) as string[]
  }

  const addParagraph = (text: string, options: { size?: number; color?: [number, number, number]; bold?: boolean; indent?: number; font?: 'helvetica' | 'courier' } = {}) => {
    const size = options.size ?? 10
    pdf.setFont(options.font ?? 'helvetica', options.bold ? 'bold' : 'normal')
    pdf.setTextColor(...(options.color ?? [33, 22, 55]))
    const indent = options.indent ?? 0
    const lines = wrapped(text, pageWidth - margin * 2 - indent, size)
    const lineHeight = size * 0.48
    newPageIfNeeded(lines.length * lineHeight + 3)
    pdf.text(lines, margin + indent, y)
    y += lines.length * lineHeight + 3
  }

  pdf.setFillColor(216, 241, 79)
  pdf.rect(margin, y, pageWidth - margin * 2, 39, 'F')
  pdf.setDrawColor(33, 22, 55)
  pdf.setLineWidth(0.6)
  pdf.rect(margin, y, pageWidth - margin * 2, 39, 'S')
  pdf.setTextColor(33, 22, 55)
  pdf.setFont('courier', 'bold')
  pdf.setFontSize(8)
  pdf.text('TESTMYDEVICE / LOCAL REPORT', margin + 6, y + 8)
  pdf.setFont('courier', 'bold')
  pdf.setFontSize(18)
  const titleLines = wrapped(reportTitle(report), pageWidth - margin * 2 - 12, 18)
  pdf.text(titleLines.slice(0, 2), margin + 6, y + 19)
  pdf.setFont('courier', 'normal')
  pdf.setFontSize(8)
  pdf.text(`${formatDate(report.createdAt, true)}  /  ${shortReportId(report.id)}`, margin + 6, y + 34)
  y += 48

  pdf.setFont('courier', 'bold')
  pdf.setFontSize(10)
  pdf.setTextColor(33, 22, 55)
  pdf.text('BROWSER-REPORTED ENVIRONMENT', margin, y)
  y += 7
  addParagraph(`${report.device.platform} · ${report.device.browser} · ${report.device.language}`, { size: 10, bold: true })
  addParagraph(`Screen ${report.device.screenWidth} × ${report.device.screenHeight} CSS px · viewport ${report.device.viewportWidth} × ${report.device.viewportHeight} CSS px · pixel ratio ${report.device.pixelRatio.toFixed(2)}× · ${report.device.orientation}`, { size: 9, color: [81, 70, 108] })
  y += 3

  pdf.setFont('courier', 'bold')
  pdf.setFontSize(10)
  pdf.setTextColor(33, 22, 55)
  pdf.text(`OBSERVATIONS / ${report.results.length}`, margin, y)
  y += 8

  for (const result of report.results) {
    const statusText = resultLabel(result)
    const titleWidth = pageWidth - margin * 2 - 50
    const resultTitleLines = wrapped(result.title, titleWidth, 11)
    const statusLines = wrapped(statusText, 48, 7)
    const headingHeight = Math.max(resultTitleLines.length * 5 + 5, statusLines.length * 3.5 + 5) + 7
    newPageIfNeeded(headingHeight)

    pdf.setFillColor(245, 244, 220)
    pdf.rect(margin, y - 4, pageWidth - margin * 2, headingHeight, 'F')
    pdf.setDrawColor(33, 22, 55)
    pdf.setLineWidth(0.25)
    pdf.rect(margin, y - 4, pageWidth - margin * 2, headingHeight, 'S')
    pdf.setFont('courier', 'bold')
    pdf.setFontSize(11)
    pdf.setTextColor(33, 22, 55)
    pdf.text(resultTitleLines, margin + 5, y + 2)
    pdf.setFont('courier', 'bold')
    pdf.setFontSize(7)
    pdf.setTextColor(81, 70, 108)
    pdf.text(statusLines, pageWidth - margin - 5, y + 1, { align: 'right' })
    y += headingHeight + 2

    for (const observation of result.observations) {
      const sourceLabel = observation.source === 'user' ? 'YOUR IMPRESSION' : 'BROWSER OBSERVATION'
      addParagraph(`${sourceLabel}: ${observation.text}`, { size: 9, indent: 4, color: observation.source === 'user' ? [57, 47, 76] : [33, 22, 55] })
    }
    if (result.measurements && Object.keys(result.measurements).length > 0) {
      const measurements = Object.entries(result.measurements)
        .map(([key, value]) => `${MEASUREMENT_LABELS[key] ?? key}: ${measurementValue(value)}`)
        .join(' · ')
      addParagraph(`Recorded fields: ${measurements}`, { size: 8, color: [81, 70, 108], indent: 4 })
    }
    for (const limitation of result.limitations) addParagraph(`LIMITATION: ${limitation}`, { size: 8, color: [81, 70, 108], indent: 4 })
    y += 5
  }

  newPageIfNeeded(28)
  pdf.setDrawColor(33, 22, 55)
  pdf.setLineWidth(0.5)
  pdf.line(margin, y, pageWidth - margin, y)
  y += 7
  addParagraph('This report keeps browser observations separate from your own note. It is not a hardware certification or a guarantee of device condition.', { size: 8, color: [81, 70, 108] })
  drawFooter()

  const fileDate = new Date(report.createdAt).toISOString().slice(0, 10)
  pdf.save(`testmydevice-report-${fileDate}-${shortReportId(report.id).toLowerCase()}.pdf`)
}
