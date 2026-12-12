import { useMemo, useState } from 'react'
import type { Artist, Stage } from '@shared/types'
import { useAppStore } from '../store'
import { ProgramView } from '../../features/program'
import { RecommendationsView } from '../../features/recommendations'
import artistsData from '../../../../data/artists.json'
import stagesData from '../../../../data/stages.json'

const artists = artistsData as Artist[]
const stages = stagesData as Stage[]

type Tab = 'program' | 'recomandari'

export default function ProgramScreen() {
  const [tab, setTab] = useState<Tab>('recomandari')
  const crowd = useAppStore((s) => s.crowd)
  const player = useAppStore((s) => s.player)
  const setPlayer = useAppStore((s) => s.setPlayer)

  // Genurile alese se țin în jucător (player.genres), ca să rămână între ecrane.
  const prefs = useMemo(() => ({ genres: player.genres }), [player.genres])

  const tabBtn = (t: Tab) =>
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
      </div>

      {/* Componentele lui B au stil deschis (fundal alb), deci le punem într-un container alb. */}
      <div className="mt-3 rounded-lg bg-white p-3 text-gray-900">
        {tab === 'program' ? (
          <ProgramView artists={artists} stages={stages} />
        ) : (
          <RecommendationsView
            artists={artists}
            stages={stages}
            crowd={crowd}
            prefs={prefs}
            onPrefsChange={(p) => setPlayer({ ...player, genres: p.genres })}
          />
        )}
      </div>
    </section>
  )
}