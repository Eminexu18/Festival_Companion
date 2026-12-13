import { useCallback, useMemo, useState } from 'react'
import type { Artist, FriendInfo, Poi, RoadEdge, Stage, ZoneId } from '@shared/types'
import roadsData from '../../../../data/roads.json'
import poisData from '../../../../data/pois.json'
import artistsData from '../../../../data/artists.json'
import stagesData from '../../../../data/stages.json'
import { useAppStore } from '../store'
import { zones } from '../zones'
import { blockZone, unblockZone } from '@shared/simulation'
import { forecastCrowd, formatClock } from '@shared/forecast'
import ImHere from '../ImHere'
import ForecastView from '../ForecastView'
import { socket } from '../socket'
import { FestivalMap } from '../../features/map'

const roads = roadsData as RoadEdge[]
const pois = poisData as Poi[]
const artists = artistsData as Artist[]
const stages = stagesData as Stage[]
const NO_FRIENDS: FriendInfo[] = []

export default function MapScreen() {
  const [view, setView] = useState<'harta' | 'prognoze'>('harta')

  const crowd = useAppStore((s) => s.crowd)
  const setCrowd = useAppStore((s) => s.setCrowd)
  const simPaused = useAppStore((s) => s.simPaused)
  const clock = useAppStore((s) => s.festivalClock)
  const connected = useAppStore((s) => s.connected)
  const lastServerAt = useAppStore((s) => s.lastServerAt)
  const myZone = useAppStore((s) => s.myZone)
  const setMyZone = useAppStore((s) => s.setMyZone)
  const friends = useAppStore((s) => s.profile?.friends) ?? NO_FRIENDS
  const mapTarget = useAppStore((s) => s.mapTarget)
  const setMapTarget = useAppStore((s) => s.setMapTarget)
  const clearTarget = useCallback(() => setMapTarget(null), [setMapTarget])

  // Harta arată aglomerația care urmează programul și popularitatea artiștilor.
  // În timpul demo-ului (▶) arată scenariul scriptat, nu programul.
  const slot = Math.floor(clock / 5) * 5
  const shownCrowd = useMemo(
    () => (simPaused ? crowd : forecastCrowd(crowd, artists, stages, zones, slot, 0)),
    [simPaused, crowd, slot],
  )

  // Test organizator: blochează / deblochează zona din cardul ei.
  // Cu serverul conectat, comanda merge la server și se vede pe toate dispozitivele.
  const toggleBlock = useCallback(
    (id: ZoneId) => {
      const blocked = crowd.blocked.includes(id)
      if (connected) socket.emit(blocked ? 'crowd:unblock' : 'crowd:block', id)
      else setCrowd(blocked ? unblockZone(crowd, id) : blockZone(crowd, id))
    },
    [crowd, connected, setCrowd],
  )

  // La finalul navigării, locația mea devine zona destinație
  const arrive = useCallback(
    (id: ZoneId) => {
      setMyZone(id)
      if (connected) socket.emit('presence:report', id)
    },
    [setMyZone, connected],
  )

  const goToZone = useCallback(
    (id: ZoneId) => {
      setMapTarget({ zoneId: id, n: Date.now() })
      setView('harta')
    },
    [setMapTarget],
  )

  if (view === 'prognoze') {
    return <ForecastView artists={artists} stages={stages} onClose={() => setView('harta')} onGoTo={goToZone} />
  }

  return (
    <section className="space-y-3 p-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold">Hartă</h1>
        <button
          type="button"
          onClick={() => setView('prognoze')}
          className="shrink-0 rounded-full bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"
        >
          🔮 Prognoze · {formatClock(clock)}
        </button>
      </div>

      <FestivalMap
        zones={zones}
        roads={roads}
        pois={pois}
        crowd={shownCrowd}
        userZone={myZone}
        friends={friends}
        onArrive={arrive}
        onToggleBlock={toggleBlock}
        requestedDestination={mapTarget}
        onRequestHandled={clearTarget}
        className="h-[65vh] min-h-[420px]"
        offline={!connected && lastServerAt !== null}
      />

      <ImHere />

      <p className="text-xs text-slate-400">
        Apasă pe o zonă sau pe un punct de interes ca să vezi traseul cel mai bun până acolo.
      </p>
    </section>
  )
}