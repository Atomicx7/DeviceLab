// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { TouchTestPage } from './TouchLab'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function pointerEvent(type: string, pointerType: string, pointerId: number, clientX: number, clientY: number, coalesced?: Array<[number, number]>) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperties(event, {
    pointerId: { configurable: true, value: pointerId },
    pointerType: { configurable: true, value: pointerType },
    clientX: { configurable: true, value: clientX },
    clientY: { configurable: true, value: clientY },
    ...(coalesced ? { getCoalescedEvents: { configurable: true, value: () => coalesced.map(([x, y]) => ({ clientX: x, clientY: y })) } } : {}),
  })
  return event
}

function mountGrid() {
  return render(
    <MemoryRouter initialEntries={['/tests/touch/grid']}>
      <Routes>
        <Route path="/tests/touch/:testId" element={<TouchTestPage />} />
        <Route path="/tests/touch" element={<p>Touch tests</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

function mountDrawing() {
  return render(
    <MemoryRouter initialEntries={['/tests/touch/drawing']}>
      <Routes>
        <Route path="/tests/touch/:testId" element={<TouchTestPage />} />
        <Route path="/tests/touch" element={<p>Touch tests</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('touch test evidence', () => {
  it('does not count mouse input as touchscreen coverage', async () => {
    const pointerDescriptor = Object.getOwnPropertyDescriptor(window, 'PointerEvent')
    Object.defineProperty(window, 'PointerEvent', { configurable: true, value: class PointerEventMock {} })

    try {
      mountGrid()
      const startButton = await screen.findByRole('button', { name: 'Start touch test' })
      expect(startButton.compareDocumentPosition(screen.getByText('Results stay on this device')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      fireEvent.click(startButton)
      const surface = screen.getByRole('group', { name: /touch input test surface/i })
      const coverageGrid = screen.getByRole('group', { name: /20-square touch coverage grid/i })
      vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue({
        x: 0, y: 0, left: 0, top: 0, right: 400, bottom: 500, width: 400, height: 500, toJSON: () => ({}),
      } as DOMRect)
      vi.spyOn(coverageGrid, 'getBoundingClientRect').mockReturnValue({
        x: 14, y: 42, left: 14, top: 42, right: 386, bottom: 486, width: 372, height: 444, toJSON: () => ({}),
      } as DOMRect)

      for (let cell = 0; cell < 20; cell += 1) {
        const x = 14 + ((cell % 4) + 0.5) * 93
        const y = 42 + (Math.floor(cell / 4) + 0.5) * 88.8
        fireEvent(surface, pointerEvent('pointerdown', 'mouse', cell + 1, x, y))
        fireEvent(surface, pointerEvent('pointerup', 'mouse', cell + 1, x, y))
      }

      expect(screen.getByText('Use touch input, not mouse')).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: 'Finish' }))
      expect(screen.getByText(/0 of 20 squares received touch input/i)).toBeTruthy()
      expect(screen.getByText('Evidence incomplete')).toBeTruthy()
    } finally {
      if (pointerDescriptor) Object.defineProperty(window, 'PointerEvent', pointerDescriptor)
      else Reflect.deleteProperty(window, 'PointerEvent')
    }
  })

  it('observes viewport touches that land on floating controls without disabling their actions', async () => {
    const pointerDescriptor = Object.getOwnPropertyDescriptor(window, 'PointerEvent')
    Object.defineProperty(window, 'PointerEvent', { configurable: true, value: class PointerEventMock {} })

    try {
      mountGrid()
      fireEvent.click(await screen.findByRole('button', { name: 'Start touch test' }))
      const surface = screen.getByRole('group', { name: /touch input test surface/i })
      const coverageGrid = screen.getByRole('group', { name: /20-square touch coverage grid/i })
      vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue({
        x: 0, y: 0, left: 0, top: 0, right: 400, bottom: 500, width: 400, height: 500, toJSON: () => ({}),
      } as DOMRect)
      vi.spyOn(coverageGrid, 'getBoundingClientRect').mockReturnValue({
        x: 14, y: 42, left: 14, top: 42, right: 386, bottom: 486, width: 372, height: 444, toJSON: () => ({}),
      } as DOMRect)

      const finishButton = screen.getByRole('button', { name: 'Finish' })
      fireEvent(finishButton, pointerEvent('pointerdown', 'touch', 21, 20, 50))
      fireEvent(finishButton, pointerEvent('pointerup', 'touch', 21, 20, 50))

      expect(screen.getByRole('button', { name: 'Square 01, touch input received' })).toBeTruthy()
      fireEvent.click(finishButton)
      expect(await screen.findByText('Evidence incomplete')).toBeTruthy()
    } finally {
      if (pointerDescriptor) Object.defineProperty(window, 'PointerEvent', pointerDescriptor)
      else Reflect.deleteProperty(window, 'PointerEvent')
    }
  })

  it('uses coalesced pointer samples for the drawing trace when available', async () => {
    const pointerDescriptor = Object.getOwnPropertyDescriptor(window, 'PointerEvent')
    Object.defineProperty(window, 'PointerEvent', { configurable: true, value: class PointerEventMock {} })

    try {
      mountDrawing()
      fireEvent.click(await screen.findByRole('button', { name: 'Start touch test' }))
      const surface = screen.getByRole('group', { name: /touch input test surface/i })
      vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue({
        x: 0, y: 0, left: 0, top: 0, right: 400, bottom: 400, width: 400, height: 400, toJSON: () => ({}),
      } as DOMRect)

      fireEvent(surface, pointerEvent('pointerdown', 'touch', 7, 10, 10))
      fireEvent(surface, pointerEvent('pointermove', 'touch', 7, 90, 90, [[30, 30], [60, 60]]))
      fireEvent(surface, pointerEvent('pointerup', 'touch', 7, 100, 100))

      expect(document.querySelector('.stroke-log')?.textContent).toContain('5 points')
      expect(document.querySelector('.stroke-trace path')?.getAttribute('d')).toContain('M 25 25 L 75 75 L 150 150 L 225 225 L 250 250')
    } finally {
      if (pointerDescriptor) Object.defineProperty(window, 'PointerEvent', pointerDescriptor)
      else Reflect.deleteProperty(window, 'PointerEvent')
    }
  })

  it('counts touch pointer input across the grid', async () => {
    const pointerDescriptor = Object.getOwnPropertyDescriptor(window, 'PointerEvent')
    Object.defineProperty(window, 'PointerEvent', { configurable: true, value: class PointerEventMock {} })

    try {
      mountGrid()
      fireEvent.click(await screen.findByRole('button', { name: 'Start touch test' }))
      const surface = screen.getByRole('group', { name: /touch input test surface/i })
      const coverageGrid = screen.getByRole('group', { name: /20-square touch coverage grid/i })
      vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue({
        x: 0, y: 0, left: 0, top: 0, right: 400, bottom: 500, width: 400, height: 500, toJSON: () => ({}),
      } as DOMRect)
      vi.spyOn(coverageGrid, 'getBoundingClientRect').mockReturnValue({
        x: 14, y: 42, left: 14, top: 42, right: 386, bottom: 486, width: 372, height: 444, toJSON: () => ({}),
      } as DOMRect)

      for (let cell = 0; cell < 20; cell += 1) {
        const x = 14 + ((cell % 4) + 0.5) * 93
        const y = 42 + (Math.floor(cell / 4) + 0.5) * 88.8
        fireEvent(surface, pointerEvent('pointerdown', 'touch', cell + 1, x, y))
        fireEvent(surface, pointerEvent('pointerup', 'touch', cell + 1, x, y))
      }

      expect(screen.getByText('Touch input received')).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: 'Finish' }))
      expect(screen.getByText(/20 of 20 squares received touch input/i)).toBeTruthy()
      expect(screen.getByText('Task criteria met')).toBeTruthy()
    } finally {
      if (pointerDescriptor) Object.defineProperty(window, 'PointerEvent', pointerDescriptor)
      else Reflect.deleteProperty(window, 'PointerEvent')
    }
  })
})
