import { Component, lazy, Suspense, useEffect, type ErrorInfo, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'
import { ThemeProvider } from './ThemeProvider'
import { UiSoundProvider } from './UiSoundProvider'
import { AppLayout } from '../components/AppLayout'

const HomePage = lazy(() => import('../features/home/HomePage').then((module) => ({ default: module.HomePage })))
const DisplayLabPage = lazy(() => import('../features/display/DisplayLab').then((module) => ({ default: module.DisplayLabPage })))
const DisplayPreflight = lazy(() => import('../features/display/DisplayLab').then((module) => ({ default: module.DisplayPreflight })))
const DisplayPlayer = lazy(() => import('../features/display/DisplayLab').then((module) => ({ default: module.DisplayPlayer })))
const TouchLabPage = lazy(() => import('../features/touch/TouchLab').then((module) => ({ default: module.TouchLabPage })))
const TouchTestPage = lazy(() => import('../features/touch/TouchLab').then((module) => ({ default: module.TouchTestPage })))
const DeviceInfoPage = lazy(() => import('../features/device/DeviceInfoPage').then((module) => ({ default: module.DeviceInfoPage })))
const ReportDetailPage = lazy(() => import('../features/reports/Reports').then((module) => ({ default: module.ReportDetailPage })))
const ReportsPage = lazy(() => import('../features/reports/Reports').then((module) => ({ default: module.ReportsPage })))
const PocketLabPage = lazy(() => import('../features/pocket/PocketLab').then((module) => ({ default: module.PocketLabPage })))
const TestChooserPage = lazy(() => import('../features/tests/TestChooserPage').then((module) => ({ default: module.TestChooserPage })))
const DeviceTestPage = lazy(() => import('../features/tests/DeviceTestPage').then((module) => ({ default: module.DeviceTestPage })))
const SupportPage = lazy(() => import('../features/support/SupportPage').then((module) => ({ default: module.SupportPage })))
const FullCheckPage = lazy(() => import('../features/tests/FullCheckPage').then((module) => ({ default: module.FullCheckPage })))
const PhoneInspectionPage = lazy(() => import('../features/tests/PhoneInspectionPage').then((module) => ({ default: module.PhoneInspectionPage })))
const ArcadePage = lazy(() => import('../features/games/ArcadePage').then((module) => ({ default: module.ArcadePage })))
const MorePage = lazy(() => import('../features/more/MorePage').then((module) => ({ default: module.MorePage })))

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
    const main = document.getElementById('main-content')
    if (main && typeof main.scrollTo === 'function') main.scrollTo({ top: 0, behavior: 'auto' })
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
      <Suspense fallback={<div className="route-loading" role="status">Opening this tool…</div>}>
      <Routes>
        <Route path="/tests/display/player" element={<DisplayPlayer />} />
        <Route element={<AppLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/tests" element={<TestChooserPage />} />
          <Route path="/tests/device/:deviceTestId" element={<DeviceTestPage />} />
          <Route path="/tests/full" element={<FullCheckPage />} />
          <Route path="/tests/inspection/phone" element={<PhoneInspectionPage />} />
          <Route path="/support" element={<SupportPage />} />
          <Route path="/play" element={<ArcadePage />} />
          <Route path="/tests/display" element={<DisplayLabPage />} />
          <Route path="/tests/display/start" element={<DisplayPreflight />} />
          <Route path="/tests/touch" element={<TouchLabPage />} />
          <Route path="/tests/touch/:testId" element={<TouchTestPage />} />
          <Route path="/pocket-lab" element={<PocketLabPage />} />
          <Route path="/device" element={<DeviceInfoPage />} />
          <Route path="/more" element={<MorePage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/reports/:reportId" element={<ReportDetailPage />} />
          <Route path="/404" element={<NotFound />} />
          <Route path="*" element={<Navigate to="/404" replace />} />
        </Route>
      </Routes>
      </Suspense>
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
