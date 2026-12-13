import { useState, type ReactNode } from 'react'
import { Check, CircleHelp, Copy, Fingerprint, Info, Monitor, ShieldCheck, Smartphone } from 'lucide-react'
import { getCapabilities, detectDevice } from '../../core/capabilities'
import type { DeviceSnapshot } from '../../core/types'

function DeviceGroup({ title, icon: Icon, children }: { title: string; icon: typeof Monitor; children: ReactNode }) {
  return <section className="device-info-group"><div className="device-group-heading"><div className="device-group-icon"><Icon size={17} /></div><h2>{title}</h2></div><div className="device-group-content">{children}</div></section>
}

function DeviceValue({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return <div className="device-value-row"><span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</div>
}

export function DeviceInfoPage() {
  const [device] = useState<DeviceSnapshot>(() => detectDevice())
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState('')
  const capabilities = getCapabilities(device)

  const copySnapshot = async () => {
    const details = [
      `Browser: ${device.browser}`,
      `Platform: ${device.platform}`,
      `Screen: ${device.screenWidth} × ${device.screenHeight}`,
      `Viewport: ${device.viewportWidth} × ${device.viewportHeight}`,
      `Pixel ratio: ${device.pixelRatio}`,
      `Orientation: ${device.orientation}`,
    ].join('\n')
    setCopyError('')
    try {
      await navigator.clipboard.writeText(details)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
      setCopyError('Clipboard access was blocked. You can select and copy the values shown below instead.')
    }
  }

  return (
    <div className="page-stack">
      <div className="page-intro">
        <div><div className="eyebrow">DEVICE DETAILS</div><h1>What this browser reports</h1><p>These values come from browser APIs. Some may be approximate or unavailable.</p></div>
        <button className="button button-outline" onClick={() => void copySnapshot()}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? 'Copied' : 'Copy summary'}</button>
      </div>
      {copyError && <div className="inline-error" role="alert">{copyError}</div>}

      <div className="device-info-overview">
        <div className="device-overview-icon"><Smartphone size={25} strokeWidth={1.5} /></div>
        <div><span className="eyebrow">BROWSER-REPORTED PLATFORM</span><h2>{device.platform}</h2><p>{device.browser} · {device.language} · {device.isSecureContext ? 'Secure connection' : 'Not a secure connection'}</p></div>
      </div>

      <div className="device-info-grid">
        <DeviceGroup title="Screen & viewport" icon={Monitor}>
          <DeviceValue label="Screen dimensions" value={`${device.screenWidth} × ${device.screenHeight}`} note="screen CSS pixels" />
          <DeviceValue label="Browser viewport" value={`${device.viewportWidth} × ${device.viewportHeight}`} note="CSS pixels" />
          <DeviceValue label="Device pixel ratio" value={`${device.pixelRatio.toFixed(2)}×`} note="browser-reported" />
          <DeviceValue label="Color depth" value={device.colorDepth ? `${device.colorDepth}-bit` : 'Not reported'} />
          <DeviceValue label="Current orientation" value={device.orientation} />
          <DeviceValue label="Color gamut" value={device.colorGamut} />
        </DeviceGroup>

        <DeviceGroup title="Browser environment" icon={Info}>
          <DeviceValue label="Browser" value={device.browser} />
          <DeviceValue label="Platform" value={device.platform} />
          <DeviceValue label="Language" value={device.language} />
          <DeviceValue label="Secure context" value={device.isSecureContext ? 'Yes' : 'No'} />
          <div className="device-ua-row"><span>User agent</span><code>{device.userAgent}</code></div>
        </DeviceGroup>

        <DeviceGroup title="Available browser APIs" icon={Fingerprint}>
          <div className="capability-list">{capabilities.map((capability) => <div className="capability-row" key={capability.label}><span className={`capability-check ${capability.available ? 'is-available' : ''}`}>{capability.available ? <Check size={13} /> : <span>—</span>}</span><span>{capability.label}</span><strong>{capability.value}</strong></div>)}</div>
        </DeviceGroup>

        <div className="device-limitations-card"><div className="device-limitation-icon"><ShieldCheck size={18} /></div><div><div className="eyebrow">LIMITS</div><h3>What the browser can’t tell us</h3><p>It can’t reliably identify your exact phone model, physical display resolution, refresh rate, battery health, or internal parts. We don’t guess these values. This snapshot stays in your browser unless you add it to a report and export it.</p></div></div>
      </div>

      <div className="device-footer-note"><CircleHelp size={16} /><span>Browser settings and privacy controls can affect which values are available.</span></div>
    </div>
  )
}
