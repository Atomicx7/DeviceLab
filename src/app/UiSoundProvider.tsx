import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { playMechanicalClick } from '../core/uiSounds'

interface UiSoundContextValue {
  enabled: boolean
  setEnabled: (enabled: boolean) => void
}

const UiSoundContext = createContext<UiSoundContextValue | null>(null)
const STORAGE_KEY = 'testmydevice.ui-sounds.v1'

function getInitialPreference(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== 'off'
  } catch {
    return true
  }
}

function isSoundSuppressed(): boolean {
  const path = window.location.pathname
  const game = new URLSearchParams(window.location.search).get('game')
  const magneticFieldGame = path === '/play' && (game === 'metal-detector' || game === 'treasure')
  return path === '/pocket-lab'
    || path.startsWith('/pocket-lab/')
    || path === '/tests'
    || path.startsWith('/tests/')
    || magneticFieldGame
    || document.body.classList.contains('player-mode')
}

export function UiSoundProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabledState] = useState(getInitialPreference)

  const setEnabled = useCallback((next: boolean) => {
    setEnabledState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off')
    } catch {
      // Keep the in-memory preference when storage is unavailable.
    }
  }, [])

  useEffect(() => {
    if (!enabled) return

    const onClick = (event: MouseEvent) => {
      if (isSoundSuppressed() || !(event.target instanceof Element)) return
      const control = event.target.closest<HTMLElement>('button, a[href], [role="button"]')
      if (!control || control.matches(':disabled') || control.getAttribute('aria-disabled') === 'true') return
      if (control.closest('[data-ui-sounds="off"]')) return
      playMechanicalClick()
    }

    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [enabled])

  const value = useMemo(() => ({ enabled, setEnabled }), [enabled, setEnabled])
  return <UiSoundContext.Provider value={value}>{children}</UiSoundContext.Provider>
}

export function useUiSounds(): UiSoundContextValue {
  const context = useContext(UiSoundContext)
  if (!context) throw new Error('useUiSounds must be used inside UiSoundProvider')
  return context
}
