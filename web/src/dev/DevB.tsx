// web/src/dev/DevB.tsx
import { useMemo, useState } from 'react'
import type { Zone, ZoneId, CrowdState, Route, Artist, Stage } from '@shared/types'
import zonesData from '../../../data/zones.json'
import artistsData from '../../../data/artists.json'
import stagesData from '../../../data/stages.json'
import { FestivalMap } from '../features/map'
import { ProgramView } from '../features/program'

const zones = zonesData as Zone[]
const artists = artistsData as Artist[]
const stages = stagesData as Stage[]

// Mock aglomerație: niveluri diferite, ultima zonă blocată
const mockCrowd: CrowdState = {
  levels: Object.fromEntries(zones.map((z, i) => [z.id, (i * 0.2) % 1])),
  blocked: zones.length ? [zones[zones.length - 1].id] : [],
}

// Mock rută: prima zonă, apoi vecinul ei, apoi vecinul vecinului
function mockRoute(): Route | null {
  const a = zones[0]
  if (!a || !a.neighbors[0]) return null
  const b = zones.find((z) => z.id === a.neighbors[0])
  const c = b?.neighbors.find((id) => id !== a.id)
  const path = c ? [a.id, a.neighbors[0], c] : [a.id, a.neighbors[0]]
  return { path, cost: path.length - 1 }
}

type Tab = 'map' | 'program'

export default function DevB() {
  const [tab, setTab] = useState<Tab>('map')
  const [selected, setSelected] = useState<ZoneId | null>(null)
  const [showRoute, setShowRoute] = useState(true)
  const route = useMemo(() => (showRoute ? mockRoute() : null), [showRoute])
  const name = zones.find((z) => z.id === selected)?.name

  const tabBtn = (t: Tab) => `px-4 py-2 border-b-2 ${tab === t ? 'border-blue-600 font-semibold' : 'border-transparent'}`

  return (
    <div className="space-y-3 p-4">
      <h1 className="text-xl font-bold">Dev B</h1>
      <div className="flex gap-2 border-b">
        <button className={tabBtn('map')} onClick={() => setTab('map')}>
          Hartă
        </button>
        <button className={tabBtn('program')} onClick={() => setTab('program')}>
          Program
        </button>
      </div>

      {tab === 'map' ? (
        <div className="space-y-3">
          <button className="rounded bg-blue-600 px-3 py-1 text-white" onClick={() => setShowRoute((v) => !v)}>
            {showRoute ? 'Ascunde ruta' : 'Arată ruta'}
          </button>
          <FestivalMap zones={zones} crowd={mockCrowd} route={route} onZoneClick={setSelected} />
          <p>Zona selectată: {name ?? 'niciuna'}</p>
        </div>
      ) : (
        <ProgramView artists={artists} stages={stages} />
      )}
    </div>
  )
}
