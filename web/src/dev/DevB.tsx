// web/src/dev/DevB.tsx
import { useCallback, useState } from 'react'
import type { Zone, ZoneId, CrowdState, Artist, Stage, Player, Poi, RoadEdge } from '@shared/types'
import zonesData from '../../../data/zones.json'
import artistsData from '../../../data/artists.json'
import stagesData from '../../../data/stages.json'
import roadsData from '../../../data/roads.json'
import poisData from '../../../data/pois.json'
import { FestivalMap } from '../features/map'
import { ProgramView } from '../features/program'
import { RecommendationsView } from '../features/recommendations'
import { NotificationsDemoPanel, ToastList } from '../features/notifications'
import type { FestivalNotification } from '../features/notifications'

const zones = zonesData as Zone[]
const artists = artistsData as Artist[]
const stages = stagesData as Stage[]
const roads = roadsData as RoadEdge[]
const pois = poisData as Poi[]

// Mock aglomerație: niveluri diferite, ultima zonă blocată
const mockCrowd: CrowdState = {
  levels: Object.fromEntries(zones.map((z, i) => [z.id, (i * 0.2) % 1])),
  blocked: zones.length ? [zones[zones.length - 1].id] : [],
}

// Panou dev: schimbi rapid aglomerația zonei fiecărei scene
const LEVELS: { label: string; value: number }[] = [
  { label: 'Liber', value: 0.1 },
  { label: 'Mediu', value: 0.5 },
  { label: 'Plin', value: 0.9 },
]

function CrowdControls({ crowd, onChange }: { crowd: CrowdState; onChange: (c: CrowdState) => void }) {
  // Click pe nivelul activ = deselectare (revine la valoarea inițială din mock)
  const toggleLevel = (zoneId: ZoneId, value: number) => {
    const isActive = crowd.levels[zoneId] === value
    const next = isActive ? (mockCrowd.levels[zoneId] ?? 0) : value
    onChange({ ...crowd, levels: { ...crowd.levels, [zoneId]: next } })
  }
  const toggleBlocked = (zoneId: ZoneId) =>
    onChange({
      ...crowd,
      blocked: crowd.blocked.includes(zoneId) ? crowd.blocked.filter((z) => z !== zoneId) : [...crowd.blocked, zoneId],
    })

  return (
    <div className="space-y-2 rounded-lg border bg-gray-50 p-3 text-sm">
      <div className="flex items-center justify-between">
        <span className="font-semibold">Mock aglomerație (dev)</span>
        <button type="button" className="rounded border px-2 py-0.5" onClick={() => onChange(mockCrowd)}>
          Reset
        </button>
      </div>
      {stages.map((s) => {
        const level = crowd.levels[s.zoneId] ?? 0
        const blocked = crowd.blocked.includes(s.zoneId)
        return (
          <div key={s.id} className="flex flex-wrap items-center gap-2">
            <span className="w-40 truncate">
              {s.name} <span className="text-gray-500">({zones.find((z) => z.id === s.zoneId)?.name ?? s.zoneId})</span>
            </span>
            <span className="w-10 text-right tabular-nums">{Math.round(level * 100)}%</span>
            {LEVELS.map((l) => {
              const active = level === l.value
              return (
                <button
                  key={l.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleLevel(s.zoneId, l.value)}
                  className={`rounded border px-2 py-0.5 ${active ? 'bg-blue-600 text-white' : 'bg-white'}`}
                >
                  {l.label}
                </button>
              )
            })}
            <button
              type="button"
              onClick={() => toggleBlocked(s.zoneId)}
              className={`rounded border px-2 py-0.5 ${blocked ? 'bg-gray-800 text-white' : 'bg-white'}`}
            >
              {blocked ? 'Blocată' : 'Blochează'}
            </button>
          </div>
        )
      })}
    </div>
  )
}

type Tab = 'map' | 'program' | 'recs' | 'notif'

export default function DevB() {
  const [tab, setTab] = useState<Tab>('map')
  // Etapa hartă: locația mea (se actualizează la finalul navigării)
  const [myZone, setMyZone] = useState<ZoneId | null>(null)

  // Etapa 4: crowd editabil + preferințe
  const [crowd, setCrowd] = useState<CrowdState>(mockCrowd)
  const [prefs, setPrefs] = useState<Pick<Player, 'genres'>>({ genres: [] })

  // Etapa 5: toast-uri la nivelul de sus (vizibile pe orice tab)
  const [toasts, setToasts] = useState<FestivalNotification[]>([])
  const pushToasts = useCallback((list: FestivalNotification[]) => {
    setToasts((prev) => {
      const ids = new Set(list.map((n) => n.id))
      return [...prev.filter((p) => !ids.has(p.id)), ...list].slice(-5) // max 5 pe ecran
    })
  }, [])
  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((n) => n.id !== id))
  }, [])

  const tabBtn = (t: Tab) => `px-4 py-2 border-b-2 ${tab === t ? 'border-blue-600 font-semibold' : 'border-transparent'}`

  return (
    <div className="space-y-3 p-4">
      <ToastList notifications={toasts} onDismiss={dismissToast} />

      <h1 className="text-xl font-bold">Dev B</h1>
      <div className="flex gap-2 border-b">
        <button className={tabBtn('map')} onClick={() => setTab('map')}>
          Hartă
        </button>
        <button className={tabBtn('program')} onClick={() => setTab('program')}>
          Program
        </button>
        <button className={tabBtn('recs')} onClick={() => setTab('recs')}>
          Recomandări
        </button>
        <button className={tabBtn('notif')} onClick={() => setTab('notif')}>
          Notificări
        </button>
      </div>

      {tab === 'map' && (
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm">
            <span>Sunt aici:</span>
            <select
              className="rounded border bg-slate-800 p-1.5 text-slate-100"
              value={myZone ?? ''}
              onChange={(e) => setMyZone(e.target.value || null)}
            >
              <option value="">— intrare (implicit) —</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
            <span className="text-gray-500">Aglomerația se schimbă din tab-ul Recomandări.</span>
          </label>
          <FestivalMap
            zones={zones}
            roads={roads}
            pois={pois}
            crowd={crowd}
            userZone={myZone}
            onArrive={setMyZone}
            className="h-[560px]"
          />
        </div>
      )}

      {tab === 'program' && <ProgramView artists={artists} stages={stages} />}

      {tab === 'recs' && (
        <div className="space-y-4">
          <CrowdControls crowd={crowd} onChange={setCrowd} />
          <RecommendationsView
            artists={artists}
            stages={stages}
            crowd={crowd}
            prefs={prefs}
            onPrefsChange={setPrefs}
          />
        </div>
      )}

      {/* Mereu montat (doar ascuns) ca ceasul să meargă și pe alte tab-uri */}
      <div className={tab === 'notif' ? '' : 'hidden'}>
        <NotificationsDemoPanel artists={artists} stages={stages} onNotify={pushToasts} />
      </div>
    </div>
  )
}