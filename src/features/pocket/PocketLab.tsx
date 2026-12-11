import { Activity, ArrowUpRight, AudioLines, Magnet, ShieldCheck, type LucideIcon } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { LevelPanel } from './LevelPanel'
import { SensorDashboardPanel } from './SensorDashboardPanel'
import { SoundMeterPanel } from './SoundMeterPanel'

type PocketTool = 'sound' | 'sensors' | 'level'

const POCKET_TOOLS: Array<{ id: PocketTool; label: string; shortLabel: string; icon: LucideIcon }> = [
  { id: 'sound', label: 'Sound meter', shortLabel: 'Sound', icon: AudioLines },
  { id: 'sensors', label: 'Sensor readings', shortLabel: 'Sensors', icon: Activity },
  { id: 'level', label: 'Field explorer', shortLabel: 'Field', icon: Magnet },
]

function currentTool(value: string | null): PocketTool {
  return value === 'sensors' || value === 'level' ? value : 'sound'
}

export function PocketLabPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTool = currentTool(searchParams.get('tool'))

  function chooseTool(tool: PocketTool) {
    const next = new URLSearchParams(searchParams)
    next.set('tool', tool)
    setSearchParams(next)
  }

  return (
    <div className="page-stack pocket-lab-page">
      <div className="page-intro pocket-page-intro">
        <div>
          <div className="eyebrow">OPTIONAL TOOLS</div>
          <h1>Pocket Lab</h1>
          <p>Live sound and sensor tools. Start only what you need.</p>
        </div>
      </div>

      <div className="pocket-privacy-banner" role="note">
        <ShieldCheck size={17} />
        <p>Audio is analyzed live in this tab, never recorded. No readings are saved, reported, or uploaded.</p>
      </div>

      <div className="pocket-tool-switcher" role="group" aria-label="Choose a Pocket Lab tool">
        {POCKET_TOOLS.map(({ id, label, shortLabel, icon: Icon }) => (
          <button key={id} type="button" aria-label={label} aria-pressed={activeTool === id} onClick={() => chooseTool(id)}>
            <Icon size={17} /><span>{shortLabel}</span>
          </button>
        ))}
      </div>

      {activeTool === 'sound' && <SoundMeterPanel key={activeTool} />}
      {activeTool === 'sensors' && <SensorDashboardPanel key={activeTool} />}
      {activeTool === 'level' && <LevelPanel key={activeTool} />}

      <div className="pocket-lab-footer">
        <span>Support varies by phone and browser.</span>
        <Link to="/device">Browser details <ArrowUpRight size={14} /></Link>
      </div>
    </div>
  )
}
