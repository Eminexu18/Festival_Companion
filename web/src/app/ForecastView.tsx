import { useMemo } from 'react'
import type { Artist, Stage, ZoneId } from '@shared/types'
import { BAND_COLOR, crowdBand } from '@shared/crowd'
import {
  FESTIVAL_START,
  POPULARITY_LABEL,
  crowdWindow,
  forecastTimeline,
  formatClock,
  peakLevel,
  stageZoneIds,
  upcomingConcerts,
} from '@shared/forecast'
import { displayName } from '../features/map/mapGeometry'
import { useAppStore } from './store'
import { zones } from './zones'

interface Props {
  artists: Artist[]
  stages: Stage[]
  onClose: () => void
  onGoTo: (zoneId: ZoneId) => void
}

const card = 'rounded-xl bg-slate-900 p-4'
const btn = 'rounded-lg bg-slate-700 px-3 py-2 text-sm text-slate-100 hover:bg-slate-600'

const zoneLabel = (id: ZoneId) => displayName(zones.find((z) => z.id === id)?.name ?? id)
const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n)

export default function ForecastView({ artists, stages, onClose, onGoTo }: Props) {
  const crowd = useAppStore((s) => s.crowd)
  const clock = useAppStore((s) => s.festivalClock)
  const running = useAppStore((s) => s.clockRunning)
  const setRunning = useAppStore((s) => s.setClockRunning)
  const setClock = useAppStore((s) => s.setFestivalClock)

  const now = Math.floor(clock / 5) * 5 // recalculăm la 5 minute de festival
  const slots = useMemo(() => forecastTimeline(crowd, artists, stages, zones, now), [crowd, artists, stages, now])
  const concerts = useMemo(() => upcomingConcerts(artists, stages, now), [artists, stages, now])

  const avoid = zones
    .map((z) => ({ zone: z, win: crowdWindow(slots, z.id) }))
    .filter((x) => x.win !== null)

  // Cea mai liberă zonă cu scenă acum.
  const withStage = stageZoneIds(stages)
  const calmest = zones
    .filter((z) => withStage.has(z.id) && !crowd.blocked.includes(z.id))
    .sort((a, b) => (slots[0].levels[a.id] ?? 0) - (slots[0].levels[b.id] ?? 0))[0]

  return (
    <section className="space-y-4 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">🔮 Prognoze de aglomerație</h1>
        <button
          type="button"
          aria-label="Înapoi la hartă"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-xl text-slate-100 hover:bg-slate-700"
        >
          ✕
        </button>
      </div>

      {/* Ceasul festivalului */}
      <div className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs text-slate-400">Ora festivalului</div>
            <div className="font-mono text-4xl font-bold tabular-nums">{formatClock(clock)}</div>
            <div className="text-xs text-slate-500">1 minut real = 30 de minute de festival</div>
          </div>
          <div className="flex gap-2">
            <button className={btn} onClick={() => setRunning(!running)}>
              {running ? '⏸ Pauză' : '▶ Pornește'}
            </button>
            <button className={btn} onClick={() => setClock(FESTIVAL_START)}>
              ↺ Reset
            </button>
          </div>
        </div>
      </div>

      {/* Ce să eviți și unde să mergi */}
      <div className={`${card} space-y-2`}>
        <h2 className="font-semibold">Ce urmează în 3 ore</h2>
        {avoid.length === 0 ? (
          <p className="text-sm text-green-300">✓ Nicio zonă nu depășește 70% în următoarele 3 ore.</p>
        ) : (
          avoid.map(({ zone, win }) => (
            <p key={zone.id} className="text-sm text-red-300">
              ⚠ Evită {displayName(zone.name)}: {formatClock(win!.from)}–{formatClock(win!.to)}
            </p>
          ))
        )}
        {calmest && (
          <div className="pt-1">
            <p className="text-sm text-green-300">
              ✓ Cea mai liberă scenă acum: {displayName(calmest.name)} (
              {Math.round((slots[0].levels[calmest.id] ?? 0) * 100)}%)
            </p>
            <button
              className="mt-2 rounded-full bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
              onClick={() => onGoTo(calmest.id)}
            >
              ➜ Du-mă acolo
            </button>
          </div>
        )}
      </div>

      {/* Tabelul pe ore */}
      <div className={card}>
        <h2 className="mb-2 font-semibold">Aglomerație pe zone</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-separate border-spacing-1 text-center text-xs">
            <thead>
              <tr>
                <th className="text-left font-normal text-slate-400">Zonă</th>
                {slots.map((s) => (
                  <th key={s.ahead} className="font-normal text-slate-400">
                    {s.ahead === 0 ? 'Acum' : s.time}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {zones.map((z) => (
                <tr key={z.id}>
                  <td className="whitespace-nowrap pr-2 text-left text-slate-200">{displayName(z.name)}</td>
                  {slots.map((s) => {
                    const blocked = crowd.blocked.includes(z.id)
                    const level = s.levels[z.id] ?? 0
                    return (
                      <td
                        key={s.ahead}
                        className="rounded px-1 py-1.5 font-semibold text-slate-950"
                        style={{ background: BAND_COLOR[crowdBand(level, blocked)] }}
                      >
                        {blocked ? '—' : `${Math.round(level * 100)}%`}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 flex flex-wrap gap-x-3 text-[11px] text-slate-400">
          {(
            [
              ['free', 'Liber'],
              ['busy', 'Aglomerat'],
              ['full', 'Foarte aglomerat'],
              ['blocked', 'Blocat'],
            ] as const
          ).map(([band, label]) => (
            <span key={band} className="flex items-center gap-1">
              <i className="inline-block h-2 w-4 rounded" style={{ background: BAND_COLOR[band] }} />
              {label}
            </span>
          ))}
        </p>
      </div>

      {/* Concertele care mișcă lumea */}
      <div className={card}>
        <h2 className="mb-2 font-semibold">Concerte care schimbă aglomerația</h2>
        {concerts.length === 0 ? (
          <p className="text-sm text-slate-400">Niciun concert în următoarele 3 ore.</p>
        ) : (
          <ul className="space-y-2">
            {concerts.map((c) => (
              <li key={c.artist.id} className="rounded-lg bg-slate-800 p-3 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-white">
                      {c.playing ? '🔴 ' : ''}
                      {c.artist.name}
                    </div>
                    <div className="text-slate-400">
                      {c.artist.start}–{c.artist.end} · {zoneLabel(c.zoneId)}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-yellow-400">{stars(c.popularity)}</div>
                    <div className="text-xs text-slate-400">{POPULARITY_LABEL[c.popularity]}</div>
                  </div>
                </div>
                <div className="mt-1 text-xs text-slate-400">
                  Aglomerație estimată la scenă: ~{Math.round(peakLevel(c.popularity) * 100)}%
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-[11px] text-slate-500">
          Popularitatea artiștilor este simulată. Publicul vine cu ~30 de minute înainte și pleacă după final.
        </p>
      </div>
    </section>
  )
}