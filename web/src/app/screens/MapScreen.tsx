import { useMemo } from 'react'
import { useAppStore } from '../store'
import { zones } from '../zones'
import { findRoute } from '@shared/routing'
import { blockZone, unblockZone } from '@shared/simulation'
import ImHere from '../ImHere'
import { socket } from '../socket'
import { FestivalMap } from '../../features/map'

const name = (id: string) => zones.find((z) => z.id === id)?.name ?? id

export default function MapScreen() {
  const crowd = useAppStore((s) => s.crowd)
  const setCrowd = useAppStore((s) => s.setCrowd)
  const routeFrom = useAppStore((s) => s.routeFrom)
  const routeTo = useAppStore((s) => s.routeTo)
  const setRoute = useAppStore((s) => s.setRoute)
  const connected = useAppStore((s) => s.connected)

  const route = useMemo(
    () => findRoute(routeFrom, routeTo, zones, crowd),
    [routeFrom, routeTo, crowd],
  )

  // Temporar, pentru test: clic pe o zonă o blochează sau o deblochează.
  // Cu serverul conectat, comanda merge la server și se vede pe toate dispozitivele.
  const toggleBlock = (id: string) => {
    const blocked = crowd.blocked.includes(id)
    if (connected) socket.emit(blocked ? 'crowd:unblock' : 'crowd:block', id)
    else setCrowd(blocked ? unblockZone(crowd, id) : blockZone(crowd, id))
  }

  return (
    <section className="p-4">
      <h1 className="text-xl font-bold">Hartă</h1>
      <div className="mt-3">
        <ImHere />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <select className="rounded bg-slate-800 p-2" value={routeFrom} onChange={(e) => setRoute(e.target.value, routeTo)}>
          {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
        </select>
        <span>→</span>
        <select className="rounded bg-slate-800 p-2" value={routeTo} onChange={(e) => setRoute(routeFrom, e.target.value)}>
          {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
        </select>
      </div>

      <div className="mt-3">
        <FestivalMap zones={zones} crowd={crowd} route={route} onZoneClick={toggleBlock} />
      </div>

      <p className="mt-3 text-sm text-slate-300">
        {route
          ? `Rută: ${route.path.map(name).join(' → ')} (cost ${Math.round(route.cost)})`
          : 'Nu există rută (destinația e blocată sau neconectată).'}
      </p>
    </section>
  )
}