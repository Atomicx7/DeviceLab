import { useEffect, useState } from 'react'
import { Download, WifiOff } from 'lucide-react'

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

export function OfflineNotice() {
  const [online, setOnline] = useState(() => navigator.onLine)
  const [offlineShellReady, setOfflineShellReady] = useState(false)

  useEffect(() => {
    const updateNetwork = () => setOnline(navigator.onLine)
    window.addEventListener('online', updateNetwork)
    window.addEventListener('offline', updateNetwork)

    if (!('serviceWorker' in navigator)) {
      return () => {
        window.removeEventListener('online', updateNetwork)
        window.removeEventListener('offline', updateNetwork)
      }
    }

    let disposed = false
    let timeout = 0
    const requestStatus = async () => {
      try {
        const registration = await navigator.serviceWorker.ready
        if (disposed || !registration.active) return
        const channel = new MessageChannel()
        channel.port1.onmessage = (event: MessageEvent<{ type?: string; shellCached?: boolean }>) => {
          if (event.data?.type === 'OFFLINE_STATUS' && !disposed) setOfflineShellReady(Boolean(event.data.shellCached))
          channel.port1.close()
        }
        registration.active.postMessage({ type: 'GET_OFFLINE_STATUS' }, [channel.port2])
        timeout = window.setTimeout(() => channel.port1.close(), 1500)
      } catch {
        // Offline readiness is unknown until a production service worker is installed.
      }
    }
    const onControllerChange = () => { void requestStatus() }
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange)
    void requestStatus()

    return () => {
      disposed = true
      window.clearTimeout(timeout)
      window.removeEventListener('online', updateNetwork)
      window.removeEventListener('offline', updateNetwork)
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange)
    }
  }, [])

  if (online) return null
  return <div className="offline-banner" role="status" aria-live="polite"><WifiOff size={17} /><span>You’re offline. {offlineShellReady ? 'The cached app shell is ready; saved reports remain in this browser.' : 'This page may not be cached yet. Reconnect before starting a new check.'}</span></div>
}

export function InstallAppButton() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null)
  const [installing, setInstalling] = useState(false)

  useEffect(() => {
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as InstallPromptEvent)
    }
    const onInstalled = () => setInstallPrompt(null)
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const install = async () => {
    if (!installPrompt) return
    setInstalling(true)
    try {
      await installPrompt.prompt()
      await installPrompt.userChoice
      setInstallPrompt(null)
    } catch {
      // Install is optional; the app remains usable in the browser.
    } finally {
      setInstalling(false)
    }
  }

  if (!installPrompt) return null
  return <button className="install-app-button" type="button" onClick={() => void install()} disabled={installing}><Download size={15} />{installing ? 'Opening…' : 'Install app'}</button>
}
