import { zones } from './zones'
import { useAppStore } from './store'
import { socket } from './socket'

export default function ImHere() {
  const myZone = useAppStore((s) => s.myZone)
  const setMyZone = useAppStore((s) => s.setMyZone)
  const connected = useAppStore((s) => s.connected)
  const counts = useAppStore((s) => s.crowd.counts)
  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : 0

  const choose = (id: string) => {
    setMyZone(id || null)
    if (id && connected) socket.emit('presence:report', id)
  }

  return (
    <div className="rounded-lg bg-slate-900 p-3 text-sm">
      <div className={connected ? 'text-emerald-400' : 'text-amber-400'}>
        {connected ? `Server conectat · ${total} persoane raportate` : 'Offline · simulare locală'}
      </div>
      <label className="mt-2 flex items-center gap-2">
        <span>Sunt aici:</span>
        <select
          className="rounded bg-slate-800 p-2"
          value={myZone ?? ''}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">— alege zona —</option>
          {zones.map((z) => (
            <option key={z.id} value={z.id}>{z.name}</option>
          ))}
        </select>
      </label>
    </div>
  )
}