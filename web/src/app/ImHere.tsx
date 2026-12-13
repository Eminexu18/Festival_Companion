import { useEffect, useState } from 'react'
import { zones } from './zones'
import { useAppStore } from './store'
import { socket } from './socket'

export default function ImHere() {
  const myZone = useAppStore((s) => s.myZone)
  const setMyZone = useAppStore((s) => s.setMyZone)
  const connected = useAppStore((s) => s.connected)
  const counts = useAppStore((s) => s.crowd.counts)
  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : 0
  const lastServerAt = useAppStore((s) => s.lastServerAt)
  const [manualOff, setManualOff] = useState(false)

  // Pentru demo: taie și reface conexiunea, ca la pierderea semnalului în mulțime.
  const toggleSignal = () => {
    if (manualOff) {
      setManualOff(false)
      socket.connect()
    } else {
      setManualOff(true)
      socket.disconnect()
    }
  }

  // Cât timp nu suntem conectați numărăm secundele, ca să putem explica de ce.
  const [waited, setWaited] = useState(0)
  useEffect(() => {
    if (connected) return
    const id = window.setInterval(() => setWaited((w) => w + 1), 1000)
    return () => {
      window.clearInterval(id)
      setWaited(0)
    }
  }, [connected])

  const choose = (id: string) => {
    setMyZone(id || null)
    if (id && connected) socket.emit('presence:report', id)
  }

  let status = `Server conectat · ${total} persoane raportate`
  let tone = 'text-emerald-400'
  if (!connected && lastServerAt !== null) {
    tone = 'text-amber-400'
    const ago = Math.max(0, Math.round((Date.now() - lastServerAt) / 1000))
    const agoText = ago < 60 ? `${ago} s` : `${Math.floor(ago / 60)} min`
    status = `📡 Fără semnal · estimăm din ultimele date (acum ${agoText})`
  } else if (!connected) {
    tone = 'text-amber-400'
    status =
      waited < 75
        ? 'Se conectează la server… (prima conectare poate dura până la un minut)'
        : 'Offline · simulare locală'
  }

  return (
    <div className="rounded-lg bg-slate-900 p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className={tone}>{status}</div>
        {(connected || manualOff) && (
          <button
            type="button"
            onClick={toggleSignal}
            className="rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            {manualOff ? '📶 Reconectează' : '📡 Simulează pierderea semnalului'}
          </button>
        )}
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
            <option key={z.id} value={z.id}>
              {z.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}