import { Component, useEffect, type ErrorInfo, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'
import { ThemeProvider } from './ThemeProvider'
import { UiSoundProvider } from './UiSoundProvider'
import { AppLayout } from '../components/AppLayout'
import { HomePage } from '../features/home/HomePage'
import { DisplayLabPage, DisplayPreflight, DisplayPlayer } from '../features/display/DisplayLab'
import { TouchLabPage, TouchTestPage } from '../features/touch/TouchLab'
import { DeviceInfoPage } from '../features/device/DeviceInfoPage'
import { ReportDetailPage, ReportsPage } from '../features/reports/Reports'
import { PocketLabPage } from '../features/pocket/PocketLab'
import { TestChooserPage } from '../features/tests/TestChooserPage'
import { FullCheckPage } from '../features/tests/FullCheckPage'
import { ArcadePage } from '../features/games/ArcadePage'

interface BoundaryProps { children: ReactNode }
interface BoundaryState { failed: boolean }

class AppErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { failed: false }

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application boundary caught an error', error, info.componentStack)
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="fatal-screen">
          <div className="fatal-card">
            <div className="fatal-icon"><AlertTriangle size={20} /></div>
            <span className="eyebrow">APPLICATION ERROR</span>
            <h1>This screen could not be opened.</h1>
            <p>Your saved reports are stored separately in this browser. Reload the page or return to the overview.</p>
            <div className="button-row">
              <button className="button button-primary" onClick={() => window.location.reload()}>Reload</button>
              <a className="button button-secondary" href="/">Overview</a>
            </div>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

function ScrollReset() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname])
  return null
}

function NotFound() {
  return (
    <div className="not-found-page">
      <span className="eyebrow">404 · NOT FOUND</span>
      <h1>That page isn’t here.</h1>
      <p>Use the navigation to return to your tests.</p>
      <a href="/" className="button button-primary">Go to overview</a>
    </div>
  )
}

function AppRoutes() {
  const location = useLocation()
  const isPlayer = location.pathname === '/tests/display/player'

  useEffect(() => {
    document.body.classList.toggle('player-mode', isPlayer)
    return () => document.body.classList.remove('player-mode')
  }, [isPlayer])

  return (
    <>
      <ScrollReset />
      <Routes>
        <Route path="/tests/display/player" element={<DisplayPlayer />} />
        <Route element={<AppLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/tests" element={<TestChooserPage />} />
          <Route path="/tests/full" element={<FullCheckPage />} />
          <Route path="/play" element={<ArcadePage />} />
          <Route path="/tests/display" element={<DisplayLabPage />} />
          <Route path="/tests/display/start" element={<DisplayPreflight />} />
          <Route path="/tests/touch" element={<TouchLabPage />} />
          <Route path="/tests/touch/:testId" element={<TouchTestPage />} />
          <Route path="/pocket-lab" element={<PocketLabPage />} />
          <Route path="/device" element={<DeviceInfoPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/reports/:reportId" element={<ReportDetailPage />} />
          <Route path="/404" element={<NotFound />} />
          <Route path="*" element={<Navigate to="/404" replace />} />
        </Route>
      </Routes>
    </>
  )
}

export function App() {
  return (
    <AppErrorBoundary>
      <ThemeProvider>
        <UiSoundProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </UiSoundProvider>
      </ThemeProvider>
    </AppErrorBoundary>
  )
}
