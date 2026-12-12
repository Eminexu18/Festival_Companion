import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Artist, Stage, ZoneId } from '@shared/types'
import artistsData from '../../../../data/artists.json'
import stagesData from '../../../../data/stages.json'
import { BAND_COLOR, crowdBand } from '@shared/crowd'
import { forecastCrowd, formatClock } from '@shared/forecast'
import { blockZone, unblockZone } from '@shared/simulation'
import { displayName } from '../../features/map/mapGeometry'
import { socket } from '../socket'
import { useAppStore } from '../store'
import { zones } from '../zones'

const artists = artistsData as Artist[]
const stages = stagesData as Stage[]

interface Alert {
  zoneId: ZoneId
  level: number
  severity: 'warning' | 'critical'
  soon: boolean // true = prognoză la +30 min
}

const pct = (v: number) => `${Math.round(v * 100)}%`
const nameOf = (id: ZoneId) => displayName(zones.find((z) => z.id === id)?.name ?? id)
const stamp = () => new Date().toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' })

const card = 'rounded-xl bg-slate-900 p-4'
const btn = 'rounded-lg bg-slate-700 px-3 py-2 text-sm text-slate-100 hover:bg-slate-600 disabled:opacity-40'

export default function OrganizerScreen() {
  const navigate = useNavigate()
  const connected = useAppStore((s) => s.connected)
  const crowd = useAppStore((s) => s.crowd)
  const setCrowd = useAppStore((s) => s.setCrowd)
  const clock = useAppStore((s) => s.festivalClock)
  const simPaused = useAppStore((s) => s.simPaused)

  const [unlocked, setUnlocked] = useState(false)
  const [pin, setPin] = useState('')
  const [pinInput, setPinInput] = useState('')
  const [err, setErr] = useState('')
  const [auto, setAuto] = useState(false)
  const [message, setMessage] = useState('')
  const [log, setLog] = useState<{ id: number; text: string }[]>([])
  const sentRef = useRef<Record<string, number>>({})

  // Aceeași aglomerație pe care o vede harta: situația reală împinsă de program și popularitatea artiștilor.
  const slot = Math.floor(clock / 5) * 5
  const now = useMemo(
    () => (simPaused ? crowd : forecastCrowd(crowd, artists, stages, zones, slot, 0)),
    [simPaused, crowd, slot],
  )
  const soon = useMemo(() => forecastCrowd(crowd, artists, stages, zones, slot, 30), [crowd, slot])

  const addLog = useCallback(
    (text: string) => setLog((l) => [{ id: Date.now() + Math.random(), text: `${stamp()} · ${text}` }, ...l].slice(0, 8)),
    [],
  )

  const alerts = useMemo<Alert[]>(() => {
    const out: Alert[] = []
    for (const z of zones) {
      if (crowd.blocked.includes(z.id)) continue
      const l = now.levels[z.id] ?? 0
      const s = soon.levels[z.id] ?? 0
      if (l >= 0.85) out.push({ zoneId: z.id, level: l, severity: 'critical', soon: false })
      else if (l >= 0.7) out.push({ zoneId: z.id, level: l, severity: 'warning', soon: false })
      else if (s >= 0.85) out.push({ zoneId: z.id, level: s, severity: 'warning', soon: true })
    }
    return out.sort((a, b) => b.level - a.level)
  }, [now, soon, crowd.blocked])

  const calmest = useMemo(
    () =>
      zones
        .filter((z) => !crowd.blocked.includes(z.id))
        .sort((a, b) => (now.levels[a.id] ?? 0) - (now.levels[b.id] ?? 0))[0],
    [now, crowd.blocked],
  )

  const summary = useMemo(() => {
    let free = 0
    let busy = 0
    let blocked = 0
    for (const z of zones) {
      const band = crowdBand(now.levels[z.id] ?? 0, crowd.blocked.includes(z.id))
      if (band === 'free') free++
      else if (band === 'blocked') blocked++
      else busy++
    }
    const people = crowd.counts ? Object.values(crowd.counts).reduce((a, b) => a + b, 0) : null
    return { free, busy, blocked, people }
  }, [now, crowd.blocked, crowd.counts])

  const alertText = (a: Alert) => {
    const alt = calmest && calmest.id !== a.zoneId ? ` Zonă liberă acum: ${nameOf(calmest.id)}.` : ''
    return a.soon
      ? `${nameOf(a.zoneId)} se va aglomera în ~30 de minute.${alt}`
      : `${nameOf(a.zoneId)} e aglomerat (${pct(a.level)}).${alt}`
  }

  const announce = useCallback(
    (title: string, text: string) => {
      if (!connected) {
        addLog('Nu am trimis: serverul nu e conectat')
        return
      }
      socket.emit('organizer:announce', { pin, title, text }, (res: { ok?: boolean; reason?: string }) => {
        addLog(res?.ok ? `Trimis către participanți: ${text}` : `Nu am trimis (${res?.reason ?? 'eroare'})`)
      })
    },
    [connected, pin, addLog],
  )

  // Pilot automat: o alertă critică pleacă singură, cel mult o dată la 90 de secunde pe zonă.
  useEffect(() => {
    if (!unlocked || !auto) return
    const t = Date.now()
    alerts
      .filter((a) => a.severity === 'critical')
      .forEach((a) => {
        if (t - (sentRef.current[a.zoneId] ?? 0) < 90_000) return
        sentRef.current[a.zoneId] = t
        announce('Aglomerație mare', alertText(a))
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alerts, auto, unlocked, announce])

  const toggleBlock = (id: ZoneId) => {
    const blocked = crowd.blocked.includes(id)
    if (connected) socket.emit(blocked ? 'crowd:unblock' : 'crowd:block', id)
    else setCrowd(blocked ? unblockZone(crowd, id) : blockZone(crowd, id))
    addLog(`${blocked ? 'Deblocat' : 'Blocat'}: ${nameOf(id)}`)
  }

  const login = () => {
    if (!connected) {
      setErr('Serverul nu e conectat încă (poate dura până la un minut după pornire). Încearcă din nou.')
      return
    }
    socket.emit('organizer:login', pinInput, (res: { ok?: boolean }) => {
      if (res?.ok) {
        setPin(pinInput)
        setUnlocked(true)
        setErr('')
      } else {
        setErr('PIN greșit.')
      }
    })
  }

  if (!unlocked) {
    return (
      <section className="space-y-4 p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">🛠 Panou organizator</h1>
          <button
            type="button"
            aria-label="Înapoi"
            onClick={() => navigate('/profil')}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-xl text-slate-100 hover:bg-slate-700"
          >
            ✕
          </button>
        </div>
        <div className={`${card} space-y-3`}>
          <p className="text-sm text-slate-300">Acces pentru personalul festivalului. Introdu PIN-ul.</p>
          <input
            type="password"
            inputMode="numeric"
            placeholder="PIN"
            className="w-full rounded bg-slate-800 p-3"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && login()}
          />
          {err && <p className="text-sm text-amber-300">{err}</p>}
          <button
            className="w-full rounded-lg bg-emerald-500 p-3 font-semibold text-slate-950 disabled:opacity-40"
            disabled={!pinInput}
            onClick={login}
          >
            Intră
          </button>
          {!connected && <p className="text-xs text-amber-400">Se conectează la server…</p>}
        </div>
      </section>
    )
  }

  const sorted = [...zones].sort((a, b) => (now.levels[b.id] ?? 0) - (now.levels[a.id] ?? 0))

  return (
    <section className="space-y-4 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">🛠 Panou organizator</h1>
        <button
          type="button"
          aria-label="Înapoi la profil"
          onClick={() => navigate('/profil')}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-xl text-slate-100 hover:bg-slate-700"
        >
          ✕
        </button>
      </div>

      {/* Rezumat */}
      <div className="grid grid-cols-2 gap-2 text-center text-sm sm:grid-cols-4">
        <div className="rounded-xl bg-slate-900 p-3">
          <div className="text-2xl font-bold">{summary.people ?? '—'}</div>
          <div className="text-slate-400">persoane raportate</div>
        </div>
        <div className="rounded-xl bg-slate-900 p-3">
          <div className="text-2xl font-bold text-green-400">{summary.free}</div>
          <div className="text-slate-400">zone libere</div>
        </div>
        <div className="rounded-xl bg-slate-900 p-3">
          <div className="text-2xl font-bold text-amber-400">{summary.busy}</div>
          <div className="text-slate-400">aglomerate</div>
        </div>
        <div className="rounded-xl bg-slate-900 p-3">
          <div className="text-2xl font-bold text-slate-300">{summary.blocked}</div>
          <div className="text-slate-400">blocate</div>
        </div>
      </div>
      <p className="text-xs text-slate-500">Ora festivalului: {formatClock(clock)}</p>

      {/* Alerte */}
      <div className={`${card} space-y-3`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold">Alerte ({alerts.length})</h2>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-emerald-500"
              checked={auto}
              onChange={(e) => setAuto(e.target.checked)}
            />
            Pilot automat
          </label>
        </div>
        {auto && (
          <p className="text-xs text-emerald-300">
            Pilotul trimite singur participanților alerta pentru zonele peste 85%, cel mult o dată la 90 de secunde.
          </p>
        )}
        {alerts.length === 0 ? (
          <p className="text-sm text-green-300">✓ Nicio alertă. Aglomerația e sub control.</p>
        ) : (
          <ul className="space-y-2">
            {alerts.map((a) => (
              <li
                key={a.zoneId}
                className={`rounded-lg border p-3 text-sm ${
                  a.severity === 'critical' ? 'border-red-500/60 bg-red-500/10' : 'border-amber-500/50 bg-amber-500/10'
                }`}
              >
                <div className="font-semibold">
                  {a.severity === 'critical' ? '🚨' : '⚠️'} {alertText(a)}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {!a.soon && (
                    <button className={btn} onClick={() => toggleBlock(a.zoneId)}>
                      Blochează zona
                    </button>
                  )}
                  <button
                    className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-500"
                    onClick={() => announce(a.soon ? 'Aglomerație în curând' : 'Aglomerație mare', alertText(a))}
                  >
                    📣 Trimite alertă participanților
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Mesaj liber */}
      <div className={`${card} space-y-2`}>
        <h2 className="font-semibold">Mesaj către participanți</h2>
        <textarea
          className="h-20 w-full rounded bg-slate-800 p-2 text-sm"
          placeholder="Ex.: Scena Main Stage începe în 10 minute. Folosiți intrarea B."
          maxLength={240}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <button
          className="w-full rounded-lg bg-blue-600 p-3 text-sm font-semibold text-white disabled:opacity-40"
          disabled={!message.trim()}
          onClick={() => {
            announce('Mesaj de la organizator', message)
            setMessage('')
          }}
        >
          📣 Trimite
        </button>
      </div>

      {/* Zone */}
      <div className={card}>
        <h2 className="mb-3 font-semibold">Zone după aglomerație</h2>
        <ul className="space-y-3">
          {sorted.map((z) => {
            const blocked = crowd.blocked.includes(z.id)
            const level = now.levels[z.id] ?? 0
            const next = soon.levels[z.id] ?? 0
            const people = crowd.counts?.[z.id]
            return (
              <li key={z.id}>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <div className="min-w-0">
                    <span className="font-semibold">{displayName(z.name)}</span>
                    <span className="text-slate-400">
                      {blocked ? ' · blocată' : ` · ${pct(level)} → ${pct(next)} peste 30 min`}
                      {people !== undefined && ` · ${people} pers.`}
                    </span>
                  </div>
                  <button className={btn} onClick={() => toggleBlock(z.id)}>
                    {blocked ? 'Deblochează' : 'Blochează'}
                  </button>
                </div>
                <div className="mt-1 h-2 w-full rounded bg-slate-800">
                  <div
                    className="h-2 rounded"
                    style={{
                      width: `${blocked ? 100 : Math.round(level * 100)}%`,
                      background: BAND_COLOR[crowdBand(level, blocked)],
                    }}
                  />
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      {/* Istoric */}
      <div className={card}>
        <h2 className="mb-2 font-semibold">Acțiuni recente</h2>
        {log.length === 0 ? (
          <p className="text-sm text-slate-400">Încă nu ai făcut nicio acțiune.</p>
        ) : (
          <ul className="space-y-1 text-sm text-slate-300">
            {log.map((l) => (
              <li key={l.id}>{l.text}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}