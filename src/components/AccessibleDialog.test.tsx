// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { AccessibleDialog } from './AccessibleDialog'

afterEach(() => cleanup())

function DialogFixture() {
  const [open, setOpen] = useState(false)
  return <>
    <button type="button" onClick={() => setOpen(true)}>Open example dialog</button>
    {open && <AccessibleDialog titleId="example-title" className="example-dialog" onClose={() => setOpen(false)}>
      <h2 id="example-title">Example dialog</h2>
      <button type="button">First action</button>
      <button type="button">Last action</button>
    </AccessibleDialog>}
  </>
}

describe('AccessibleDialog', () => {
  it('moves focus into the dialog, traps tab navigation, and restores focus on close', () => {
    render(<DialogFixture />)
    const trigger = screen.getByRole('button', { name: 'Open example dialog' })
    trigger.focus()
    fireEvent.click(trigger)

    const dialog = screen.getByRole('dialog', { name: 'Example dialog' })
    const first = screen.getByRole('button', { name: 'First action' })
    const last = screen.getByRole('button', { name: 'Last action' })
    expect(document.activeElement).toBe(first)

    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(last)
    fireEvent.keyDown(last, { key: 'Tab' })
    expect(document.activeElement).toBe(first)

    fireEvent.keyDown(first, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(trigger)
    expect(dialog.isConnected).toBe(false)
  })
})
