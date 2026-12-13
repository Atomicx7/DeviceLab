import { useEffect, useRef, type ReactNode } from 'react'

interface AccessibleDialogProps {
  titleId: string
  className: string
  children: ReactNode
  onClose?: () => void
}

const FOCUSABLE = 'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'

export function AccessibleDialog({ titleId, className, children, onClose }: AccessibleDialogProps) {
  const dialogRef = useRef<HTMLElement>(null)
  const closeHandler = useRef(onClose)
  closeHandler.current = onClose

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE))
    ;(focusable[0] ?? dialog).focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && closeHandler.current) {
        event.preventDefault()
        event.stopPropagation()
        closeHandler.current()
        return
      }
      if (event.key !== 'Tab') return
      const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE))
        .filter((item) => !item.hasAttribute('hidden') && item.getAttribute('aria-hidden') !== 'true')
      if (!items.length) {
        event.preventDefault()
        dialog.focus()
        return
      }
      const first = items[0]!
      const last = items[items.length - 1]!
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault()
        first.focus()
      }
    }

    dialog.addEventListener('keydown', onKeyDown)
    return () => {
      dialog.removeEventListener('keydown', onKeyDown)
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [])

  return <section ref={dialogRef} className={className} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>{children}</section>
}
