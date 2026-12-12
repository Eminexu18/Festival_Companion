import { useEffect, useMemo, useRef, useState } from 'react'
import type { Artist, Stage } from '@shared/types'
import type { FestivalNotification, NotificationKind } from './notificationLogic'
import {
  DAY_MINUTES,
  getUpcomingConcertNotifications,
  minutesToTime,
  requestBrowserNotificationPermission,
  sendBrowserNotification,
  timeToMinutes,
} from './notificationLogic'

interface NotificationsDemoPanelProps {
  artists: Artist[]
  stages: Stage[]
  onNotify: (list: FestivalNotification[]) => void
  startTime?: string   // ora de start a ceasului demo
  leadMinutes?: number // cu cât timp înainte anunțăm
}

const SPEEDS = [1, 5, 15] as const
type Speed = (typeof SPEEDS)[number]
const END = DAY_MINUTES - 1 // 23:59

const KIND_DOT: Record<NotificationKind, string> = {
  concert: 'bg-purple-400',
  warning: 'bg-amber-400',
  info: 'bg-sky-400',
}

// Stiluri comune (culori explicite -> lizibil pe tema închisă)
const card = 'rounded-xl border border-slate-700 bg-slate-900/80 p-4 text-slate-100'
const sectionTitle = 'mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400'
const btn =
  'rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-100 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40'
const btnActive = 'rounded-lg border border-blue-500 bg-blue-600 px-3 py-1.5 text-sm font-medium text-white'

export function NotificationsDemoPanel({
  artists,
  stages,
  onNotify,
  startTime = '13:40',
  leadMinutes = 15,
}: NotificationsDemoPanelProps) {
  const start = Math.max(0, timeToMinutes(startTime))
  const [minutes, setMinutes] = useState(start)
  const [running, setRunning] = useState(false)
  const [speed, setSpeed] = useState<Speed>(1)
  const [browserOn, setBrowserOn] = useState(false)
  const [permMsg, setPermMsg] = useState('')
  const [trackAll, setTrackAll] = useState(true)
  const [tracked, setTracked] = useState<string[]>([])
  const [history, setHistory] = useState<FestivalNotification[]>([])

  const prevRef = useRef(start)
  const firedRef = useRef(new Set<string>())

  const sortedArtists = useMemo(
    () => [...artists].sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name)),
    [artists],
  )
  const stageName = useMemo(() => new Map(stages.map((s) => [s.id, s.name])), [stages])

  // Ceasul accelerat: avansează `speed` minute pe secundă
  useEffect(() => {
    if (!running) return undefined
    const id = window.setInterval(() => setMinutes((m) => Math.min(m + speed, END)), 1000)
    return () => window.clearInterval(id)
  }, [running, speed])

  // Oprire automată la final de zi
  useEffect(() => {
    if (minutes >= END) setRunning(false)
  }, [minutes])

  // La fiecare avans al ceasului: verifică intervalul (prev, minutes]
  useEffect(() => {
    const prev = prevRef.current
    prevRef.current = minutes
    if (minutes <= prev) return // reset sau fără schimbare

    const found = getUpcomingConcertNotifications(
      artists, stages, prev, minutes, leadMinutes, trackAll ? undefined : tracked,
    )
    const fresh = found.filter((n) => !firedRef.current.has(n.id))
    if (fresh.length === 0) return

    fresh.forEach((n) => firedRef.current.add(n.id))
    setHistory((h) => [...fresh, ...h].slice(0, 20))
    onNotify(fresh)
    if (browserOn) fresh.forEach((n) => sendBrowserNotification(n.title, n.text))
  }, [minutes, artists, stages, leadMinutes, trackAll, tracked, browserOn, onNotify])

  const reset = () => {
    setRunning(false)
    setMinutes(start)
    firedRef.current.clear()
    setHistory([])
  }

  const toggleBrowser = async () => {
    if (browserOn) {
      setBrowserOn(false)
      setPermMsg('')
      return
    }
    const p = await requestBrowserNotificationPermission() // cerut doar la click
    setBrowserOn(p === 'granted')
    setPermMsg(
      p === 'granted' ? 'Permisiune acordată'
        : p === 'unsupported' ? 'Browserul nu suportă notificări; rămân doar toast-urile'
          : 'Permisiune refuzată; rămân doar toast-urile',
    )
  }

  const sendTest = () => {
    const n: FestivalNotification = {
      id: `test-${Date.now()}`,
      kind: 'info',
      title: '🔔 Notificare de test',
      text: `Totul funcționează! Ora festivalului: ${minutesToTime(minutes)}.`,
      at: minutes,
    }
    setHistory((h) => [n, ...h].slice(0, 20))
    onNotify([n])
    if (browserOn) sendBrowserNotification(n.title, n.text)
  }

  const toggleArtist = (id: string) =>
    setTracked((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]))

  // Următorul concert urmărit (informativ)
  const next = sortedArtists.find(
    (a) => timeToMinutes(a.start) > minutes && (trackAll || tracked.includes(a.id)),
  )

  // Progres zi: 14:00 -> 24:00
  const dayStart = 14 * 60
  const progress = Math.min(100, Math.max(0, ((minutes - dayStart) / (DAY_MINUTES - dayStart)) * 100))

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* ===== Ceas + controale ===== */}
      <section className={card}>
        <p className={sectionTitle}>Ora festivalului (demo)</p>
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-mono text-5xl font-bold tabular-nums text-white">{minutesToTime(minutes)}</span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              running ? 'bg-green-500/20 text-green-300' : 'bg-slate-700 text-slate-300'
            }`}
          >
            {running ? `● rulează · ${speed} min/sec` : '⏸ oprit'}
          </span>
        </div>

        <div className="mt-3 h-1.5 w-full rounded-full bg-slate-700">
          <div className="h-1.5 rounded-full bg-blue-500 transition-all" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-2 text-sm text-slate-300">
          {next ? (
            <>Următorul: <span className="font-semibold text-white">{next.name}</span> la {next.start}</>
          ) : (
            'Niciun concert urmărit rămas'
          )}
          <span className="text-slate-500"> · anunț cu {leadMinutes} min înainte</span>
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            disabled={minutes >= END}
            className={`rounded-lg px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-40 ${
              running ? 'bg-amber-500 hover:bg-amber-400' : 'bg-green-600 hover:bg-green-500'
            }`}
          >
            {running ? '⏸ Pauză' : '▶ Start'}
          </button>
          <button type="button" onClick={() => setMinutes((m) => Math.min(m + 15, END))} className={btn}>
            +15 min
          </button>
          <button type="button" onClick={reset} className={btn}>
            ↺ Reset
          </button>
        </div>

        <p className={`${sectionTitle} mt-5`}>Viteză</p>
        <div className="flex flex-wrap gap-2">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={speed === s}
              onClick={() => setSpeed(s)}
              className={speed === s ? btnActive : btn}
            >
              {s} min/sec
            </button>
          ))}
        </div>

        <p className={`${sectionTitle} mt-5`}>Notificări browser</p>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-100">
            <input
              type="checkbox"
              className="h-4 w-4 accent-blue-500"
              checked={browserOn}
              onChange={() => void toggleBrowser()}
            />
            Activează
          </label>
          <button type="button" onClick={sendTest} className={btn}>
            🔔 Testează notificare
          </button>
        </div>
        {permMsg && (
          <p className={`mt-2 text-xs ${browserOn ? 'text-green-300' : 'text-amber-300'}`}>{permMsg}</p>
        )}
      </section>

      {/* ===== Artiști urmăriți ===== */}
      <section className={card}>
        <div className="mb-2 flex items-center justify-between">
          <p className={sectionTitle.replace('mb-2 ', '')}>Artiști urmăriți</p>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-100">
            <input
              type="checkbox"
              className="h-4 w-4 accent-blue-500"
              checked={trackAll}
              onChange={() => setTrackAll((v) => !v)}
            />
            Toți artiștii
          </label>
        </div>
        {!trackAll && tracked.length === 0 && (
          <p className="mb-2 text-xs text-amber-300">Bifează cel puțin un artist.</p>
        )}
        <ul className={`max-h-80 space-y-1 overflow-y-auto pr-1 ${trackAll ? 'opacity-50' : ''}`}>
          {sortedArtists.map((a) => {
            const on = trackAll || tracked.includes(a.id)
            return (
              <li key={a.id}>
                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm ${
                    on ? 'bg-slate-800' : 'hover:bg-slate-800/60'
                  } ${trackAll ? 'pointer-events-none' : ''}`}
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-blue-500"
                    checked={on}
                    disabled={trackAll}
                    onChange={() => toggleArtist(a.id)}
                  />
                  <span className="w-12 font-mono tabular-nums text-slate-400">{a.start}</span>
                  <span className="flex-1 truncate font-medium text-slate-100">{a.name}</span>
                  <span className="truncate text-xs text-slate-400">{stageName.get(a.stageId) ?? a.stageId}</span>
                </label>
              </li>
            )
          })}
        </ul>
      </section>

      {/* ===== Istoric ===== */}
      <section className={`${card} lg:col-span-2`}>
        <p className={sectionTitle}>Istoric notificări ({history.length})</p>
        {history.length === 0 ? (
          <p className="text-sm text-slate-400">Încă nimic. Apasă Start.</p>
        ) : (
          <ul className="max-h-56 space-y-1 overflow-y-auto pr-1">
            {history.map((n) => (
              <li key={n.id} className="flex items-start gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-800/60">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${KIND_DOT[n.kind]}`} />
                <span className="w-12 shrink-0 font-mono tabular-nums text-slate-400">{minutesToTime(n.at)}</span>
                <span className="text-slate-200">{n.text}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}