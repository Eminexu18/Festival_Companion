import { useCallback } from 'react'
import type { FriendInfo, Poi, RoadEdge, ZoneId } from '@shared/types'
import roadsData from '../../../../data/roads.json'
import poisData from '../../../../data/pois.json'
import { useAppStore } from '../store'
import { zones } from '../zones'
import { blockZone, unblockZone } from '@shared/simulation'
import ImHere from '../ImHere'
import { socket } from '../socket'
import { FestivalMap } from '../../features/map'

const roads = roadsData as RoadEdge[]
const pois = poisData as Poi[]
const NO_FRIENDS: FriendInfo[] = []

export default function MapScreen() {
  const crowd = useAppStore((s) => s.crowd)
  const setCrowd = useAppStore((s) => s.setCrowd)
  const connected = useAppStore((s) => s.connected)
  const myZone = useAppStore((s) => s.myZone)
  const setMyZone = useAppStore((s) => s.setMyZone)
  const friends = useAppStore((s) => s.profile?.friends) ?? NO_FRIENDS
  const mapTarget = useAppStore((s) => s.mapTarget)
  const setMapTarget = useAppStore((s) => s.setMapTarget)
  const clearTarget = useCallback(() => setMapTarget(null), [setMapTarget])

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

  return (
    <section className="space-y-3 p-4">
      <h1 className="text-xl font-bold">Hartă</h1>
      <ImHere />
      <FestivalMap
        zones={zones}
        roads={roads}
        pois={pois}
        crowd={crowd}
        userZone={myZone}
        friends={friends}
        onArrive={arrive}
        onToggleBlock={toggleBlock}
        requestedDestination={mapTarget}
        onRequestHandled={clearTarget}
        className="h-[65vh] min-h-[420px]"
      />
      <p className="text-xs text-slate-400">
        Apasă pe o zonă sau pe un punct de interes ca să vezi traseul cel mai bun până acolo.
      </p>
    </section>
  )
}