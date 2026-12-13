// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { App } from '../../app/App'
import { getReport } from '../../core/storage'
import { SMART_CHECK_STEPS } from './FullCheckPage'

describe('pre-purchase phone inspection workflow', () => {
  beforeEach(() => {
    window.scrollTo = () => undefined
    window.history.pushState({}, '', '/tests/inspection/phone')
    window.localStorage.clear()
  })

  afterEach(() => cleanup())

  it('keeps hands-on skips and seven browser-check skips in one resumable local report', async () => {
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Second-hand phone inspection' })).toBeTruthy()
    expect(SMART_CHECK_STEPS).toHaveLength(7)
    expect(screen.getByText(/do not enter IMEI, serial numbers/i)).toBeTruthy()
    expect(screen.getByText('Buyer’s hands-on checklist')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Start phone inspection' }))
    expect(await screen.findByRole('heading', { name: 'Pre-purchase phone inspection' })).toBeTruthy()
    const reportId = new URL(window.location.href).searchParams.get('session')
    expect(reportId).toBeTruthy()
    const handsOn = screen.getAllByRole('button', { name: 'Not checked' })
    expect(handsOn).toHaveLength(6)
    handsOn.forEach((button) => fireEvent.click(button))
    fireEvent.click(screen.getByRole('button', { name: 'Save hands-on checklist' }))
    expect(await screen.findByRole('status')).toBeTruthy()
    expect(screen.getByText(/6 \/ 6 items recorded/i)).toBeTruthy()

    let report = await getReport(reportId!)
    expect(report?.inspectionProfile).toBe('pre_purchase_phone')
    expect(report?.results).toHaveLength(6)
    expect(report?.results.every((result) => result.category === 'manual' && result.status === 'skipped' && result.evidenceStatus === 'skipped')).toBe(true)
    expect(report?.results.every((result) => result.observations.length === 1 && result.observations[0]?.source === 'user' && result.observations[0]?.kind === 'action')).toBe(true)
    expect(report?.results.some((result) => result.observations.some((observation) => observation.source === 'browser'))).toBe(false)

    fireEvent.click(screen.getByRole('link', { name: 'Start smart check' }))
    expect(await screen.findByRole('heading', { name: 'Smart checks for this phone' })).toBeTruthy()
    expect(await screen.findByRole('heading', { name: SMART_CHECK_STEPS[0]!.title })).toBeTruthy()
    for (const [index, step] of SMART_CHECK_STEPS.entries()) {
      if (index > 0) expect(await screen.findByRole('heading', { name: step.title })).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: 'Skip this step' }))
    }

    expect(await screen.findByRole('heading', { name: 'Review the local report' })).toBeTruthy()
    expect(screen.getByRole('progressbar', { name: 'Smart check steps recorded' }).getAttribute('aria-valuenow')).toBe('7')
    const stepList = screen.getByRole('list', { name: 'Smart device check steps' })
    expect([...stepList.querySelectorAll('.smart-check-step-status')].map((node) => node.textContent)).toEqual(Array(7).fill('Skipped by user'))
    fireEvent.click(screen.getByRole('button', { name: 'Return to phone inspection' }))
    expect(await screen.findByRole('heading', { name: 'Pre-purchase phone inspection' })).toBeTruthy()
    expect(screen.getByText(/7 \/ 7 steps recorded/i)).toBeTruthy()
    expect(screen.getByText(/6 \/ 6 items recorded/i)).toBeTruthy()

    report = await getReport(reportId!)
    expect(report?.results).toHaveLength(13)
    expect(report?.results.slice(6).every((result) => result.category !== 'manual' && result.status === 'skipped' && result.evidenceStatus === 'skipped')).toBe(true)
    expect(new Set(report?.results.map((result) => result.testId)).size).toBe(13)

    fireEvent.click(screen.getByRole('button', { name: 'Finish inspection' }))
    expect(await screen.findByRole('heading', { name: 'Pre-purchase phone inspection' })).toBeTruthy()
    report = await getReport(reportId!)
    expect(report?.sessionStatus).toBe('complete')
    expect(report?.results.some((result) => result.status === 'passed')).toBe(false)
  })
})
