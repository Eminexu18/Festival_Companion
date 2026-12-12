import { useMemo, useState } from 'react'
import type { Zone, ZoneId, CrowdState, Route } from '@shared/types'
import zonesData from '../../../data/zones.json'
import { FestivalMap } from '../features/map'

const zones = zonesData as Zone[]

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

export default function DevB() {
  const [selected, setSelected] = useState<ZoneId | null>(null)
  const [showRoute, setShowRoute] = useState(true)
  const route = useMemo(() => (showRoute ? mockRoute() : null), [showRoute])
  const name = zones.find((z) => z.id === selected)?.name

  return (
    <div className="space-y-3 p-4">
      <h1 className="text-xl font-bold">Dev B · Hartă</h1>
      <button className="rounded bg-blue-600 px-3 py-1 text-white" onClick={() => setShowRoute((v) => !v)}>
        {showRoute ? 'Ascunde ruta' : 'Arată ruta'}
      </button>
      <FestivalMap zones={zones} crowd={mockCrowd} route={route} onZoneClick={setSelected} />
      <p>Zona selectată: {name ?? 'niciuna'}</p>
    </div>
  )
}