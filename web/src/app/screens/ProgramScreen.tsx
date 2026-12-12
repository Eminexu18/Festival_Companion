import { useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Artist, Stage } from '@shared/types'
import { useAppStore } from '../store'
import type { ProgramTab } from '../store'
import { zones } from '../zones'
import { ProgramView } from '../../features/program'
import { RecommendationsView } from '../../features/recommendations'
import artistsData from '../../../../data/artists.json'
import stagesData from '../../../../data/stages.json'

const artists = artistsData as Artist[]
const stages = stagesData as Stage[]

const LEADS = [5, 10, 15, 30]

export default function ProgramScreen() {
  const navigate = useNavigate()
  const tab = useAppStore((s) => s.programTab)
  const setTab = useAppStore((s) => s.setProgramTab)
  const lead = useAppStore((s) => s.alarmLead)
  const setLead = useAppStore((s) => s.setAlarmLead)
  const crowd = useAppStore((s) => s.crowd)
  const player = useAppStore((s) => s.player)
  const setPlayer = useAppStore((s) => s.setPlayer)
  const setMapTarget = useAppStore((s) => s.setMapTarget)
  const pushNotification = useAppStore((s) => s.pushNotification)

  // Genurile alese se țin în jucător (player.genres), ca să rămână între ecrane.
  const prefs = useMemo(() => ({ genres: player.genres }), [player.genres])

  // „Du-mă la scenă”: artist -> scenă -> zonă -> navigare pe hartă.
  const goToArtist = useCallback(
    (artist: Artist) => {
      const stage = stages.find((s) => s.id === artist.stageId)
      const zone = stage ? zones.find((z) => z.id === stage.zoneId) : undefined
      if (!stage || !zone) {
        const d = new Date()
        pushNotification({
          id: `no-stage-${artist.id}-${Date.now()}`,
          kind: 'warning',
          title: 'Scenă necunoscută',
          text: `Nu găsesc scena lui ${artist.name} pe hartă.`,
          at: d.getHours() * 60 + d.getMinutes(),
        })
        return
      }
      setMapTarget({ zoneId: zone.id, n: Date.now() })
      navigate('/')
    },
    [navigate, pushNotification, setMapTarget],
  )

  const tabBtn = (t: ProgramTab) =>
    `flex-1 rounded-full py-2 text-sm ${
      tab === t ? 'bg-emerald-500 font-semibold text-slate-950' : 'bg-slate-800 text-slate-300'
    }`

  return (
    <section className="p-4">
      <h1 className="text-xl font-bold">Program</h1>

      <div className="mt-3 flex gap-2">
        <button className={tabBtn('recomandari')} onClick={() => setTab('recomandari')}>
          Pentru tine
        </button>
        <button className={tabBtn('program')} onClick={() => setTab('program')}>
          Tot programul
        </button>
        <button className={tabBtn('alarme')} onClick={() => setTab('alarme')}>
          Alarme
        </button>
      </div>

      {tab === 'recomandari' && (
        <div className="mt-3">
          <RecommendationsView
            artists={artists}
            stages={stages}
            crowd={crowd}
            prefs={prefs}
            onPrefsChange={(p) => setPlayer({ ...player, genres: p.genres })}
            onGo={goToArtist}
          />
        </div>
      )}

      {tab === 'program' && (
        <div className="mt-3">
          <ProgramView artists={artists} stages={stages} onGo={goToArtist} />
        </div>
      )}

      {/* Panoul de alarme apare sub acest rând, adus din Layout (AlarmsHost). */}
      {tab === 'alarme' && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 p-3 text-sm">
          <span className="text-slate-300">Anunță-mă cu</span>
          {LEADS.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={lead === m}
              onClick={() => setLead(m)}
              className={`rounded-lg border px-3 py-1.5 ${
                lead === m
                  ? 'border-blue-500 bg-blue-600 text-white'
                  : 'border-slate-600 bg-slate-800 text-slate-100'
              }`}
            >
              {m} min
            </button>
          ))}
          <span className="text-slate-300">înainte</span>
        </div>
      )}
    </section>
  )
}