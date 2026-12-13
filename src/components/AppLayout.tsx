import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  Activity,
  ChevronDown,
  Ellipsis,
  FileText,
  Gamepad2,
  Hand,
  House,
  Mic,
  Monitor,
  Moon,
  ScanLine,
  ShieldCheck,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useTheme } from '../app/ThemeProvider'
import { useUiSounds } from '../app/UiSoundProvider'
import { InstallAppButton, OfflineNotice } from './AppAvailability'
import type { ThemeMode } from '../core/types'

const navigation = [
  { to: '/', label: 'Overview', mobileLabel: 'Home', icon: House, end: true },
  { to: '/tests/display', label: 'Display', mobileLabel: 'Display', icon: Monitor },
  { to: '/tests/touch', label: 'Touchscreen', mobileLabel: 'Touchscreen', icon: Hand },
  { to: '/pocket-lab', label: 'Pocket lab', mobileLabel: 'Pocket', icon: Mic },
  { to: '/device', label: 'Device info', mobileLabel: 'Device', icon: Activity },
  { to: '/reports', label: 'Reports', mobileLabel: 'Reports', icon: FileText },
]

const mobileNavigation = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/tests', label: 'Tests', icon: ScanLine },
  { to: '/play', label: 'Play', icon: Gamepad2 },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/more', label: 'More', icon: Ellipsis },
]

const themeOptions: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
]

function Brand() {
  return (
    <div className="brand-lockup">
      <span className="brand-mark" aria-hidden="true"><i /><i /><i /><i /><b /></span>
      <span className="brand-wordmark"><span>TestMyDevice</span></span>
    </div>
  )
}

function ThemeMenu() {
  const [open, setOpen] = useState(false)
  const { mode, setMode } = useTheme()
  const { enabled: soundsEnabled, setEnabled: setSoundsEnabled } = useUiSounds()
  const wrapRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const activeOption = themeOptions.find((option) => option.value === mode) ?? themeOptions[0]!
  const ActiveIcon = activeOption.icon

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !wrapRef.current?.contains(event.target)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
        return
      }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
      const items = wrapRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"], [role="menuitemcheckbox"]')
      if (!items?.length) return
      const current = Array.from(items).indexOf(document.activeElement as HTMLButtonElement)
      const nextIndex = event.key === 'Home' ? 0
        : event.key === 'End' ? items.length - 1
          : event.key === 'ArrowDown' ? (current < 0 ? 0 : (current + 1) % items.length)
            : current < 0 ? items.length - 1 : (current - 1 + items.length) % items.length
      event.preventDefault()
      items[nextIndex]?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div className="theme-menu-wrap" ref={wrapRef}>
      <button
        ref={triggerRef}
        className="theme-trigger"
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Appearance: ${activeOption.label}`}
        onClick={() => setOpen((value) => !value)}
      >
        <ActiveIcon size={16} strokeWidth={1.8} />
        <span className="theme-trigger-label">{activeOption.label}</span>
        <ChevronDown size={14} className={open ? 'rotate-icon' : ''} />
      </button>
      {open && (
        <div className="theme-popover" role="menu" aria-label="Appearance and sound settings">
          {themeOptions.map((option) => {
            const Icon = option.icon
            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={mode === option.value}
                className={`theme-option ${mode === option.value ? 'is-selected' : ''}`}
                onClick={() => {
                  setMode(option.value)
                  setOpen(false)
                  triggerRef.current?.focus()
                }}
              >
                <Icon size={15} strokeWidth={1.8} />
                <span>{option.label}</span>
                <span className="theme-option-check">{mode === option.value ? '✓' : ''}</span>
              </button>
            )
          })}
          <div className="theme-menu-divider" role="separator" />
          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={soundsEnabled}
            className="theme-option sound-option"
            onClick={() => setSoundsEnabled(!soundsEnabled)}
          >
            {soundsEnabled ? <Volume2 size={15} strokeWidth={1.8} /> : <VolumeX size={15} strokeWidth={1.8} />}
            <span className="sound-option-copy"><span>Website and Home demo sounds</span><small>Not a phone speaker or button test.</small></span>
            <span className="theme-option-check">{soundsEnabled ? 'On' : 'Off'}</span>
          </button>
        </div>
      )}
    </div>
  )
}

function Navigation({ mobile = false }: { mobile?: boolean }) {
  const links = mobile ? mobileNavigation : navigation
  const { pathname } = useLocation()
  const moreRouteActive = mobile && (pathname === '/device' || pathname.startsWith('/device/') || pathname === '/pocket-lab' || pathname.startsWith('/pocket-lab/') || pathname === '/support' || pathname.startsWith('/support/'))
  return (
    <nav className={mobile ? 'mobile-nav' : 'desktop-nav'} aria-label={mobile ? 'Mobile navigation' : 'Main navigation'}>
      {links.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          aria-current={to === '/more' && moreRouteActive ? 'page' : undefined}
          className={({ isActive }) => {
            const active = isActive || (to === '/more' && moreRouteActive)
            return mobile ? `mobile-nav-link ${active ? 'is-active' : ''}` : `desktop-nav-link ${active ? 'is-active' : ''}`
          }}
        >
          <Icon size={mobile ? 20 : 16} strokeWidth={1.75} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export function AppLayout() {
  return (
    <div className="app-frame">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <OfflineNotice />
      <header className="topbar">
        <NavLink to="/" className="brand-link" aria-label="TestMyDevice overview"><Brand /></NavLink>
        <Navigation />
        <div className="topbar-actions">
          <span className="privacy-chip"><ShieldCheck size={15} /><span>Local only</span></span>
          <InstallAppButton />
          <ThemeMenu />
        </div>
      </header>

      <main className="main-content" id="main-content" tabIndex={-1} aria-label="Page content">
        <Outlet />
      </main>


      <Navigation mobile />
    </div>
  )
}
