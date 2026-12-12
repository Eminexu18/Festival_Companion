import { useAppStore } from '../store'
import { mockZones } from '../mockZones'
import { useCrowdSimulation } from '../useCrowd'
import { findRoute } from '@shared/routing'
import { blockZone, unblockZone } from '@shared/simulation'

const name = (id: string) => mockZones.find((z) => z.id === id)?.name ?? id

export default function MapScreen() {
  useCrowdSimulation(mockZones)
  const crowd = useAppStore((s) => s.crowd)
  const setCrowd = useAppStore((s) => s.setCrowd)
  const routeFrom = useAppStore((s) => s.routeFrom)
  const routeTo = useAppStore((s) => s.routeTo)
  const setRoute = useAppStore((s) => s.setRoute)

  const route = findRoute(routeFrom, routeTo, mockZones, crowd)

  return (
    <section className="p-4">
      <h1 className="text-xl font-bold">Hartă (test simulare și rutare)</h1>

      <ul className="mt-4 space-y-3">
        {mockZones.map((z) => {
          const level = crowd.levels[z.id] ?? 0
          const blocked = crowd.blocked.includes(z.id)
          return (
            <li key={z.id}>
              <div className="flex items-center justify-between text-sm">
                <span>
                  {z.name} {blocked && '(blocată)'}
                </span>
                <span className="flex items-center gap-2">
                  {Math.round(level * 100)}%
                  <button
                    className="rounded bg-slate-700 px-2 py-1 text-xs"
                    onClick={() => setCrowd(blocked ? unblockZone(crowd, z.id) : blockZone(crowd, z.id))}
                  >
                    {blocked ? 'Deblochează' : 'Blochează'}
                  </button>
                </span>
              </div>
              <div className="h-2 rounded bg-slate-800">
                <div
                  className={`h-2 rounded ${blocked ? 'bg-red-500' : 'bg-emerald-500'}`}
                  style={{ width: `${level * 100}%` }}
                />
              </div>
            </li>
          )
        })}
      </ul>

      <div className="mt-6 flex gap-2 text-sm">
        <select className="rounded bg-slate-800 p-2" value={routeFrom} onChange={(e) => setRoute(e.target.value, routeTo)}>
          {mockZones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
        </select>
        <span className="self-center">→</span>
        <select className="rounded bg-slate-800 p-2" value={routeTo} onChange={(e) => setRoute(routeFrom, e.target.value)}>
          {mockZones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
        </select>
      </div>

      <p className="mt-3 text-sm text-slate-300">
        {route
          ? `Rută: ${route.path.map(name).join(' → ')} (cost ${Math.round(route.cost)})`
          : 'Nu există rută (destinația e blocată sau neconectată).'}
      </p>
    </section>
  )
}