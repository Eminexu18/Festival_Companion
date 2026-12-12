import { useMemo, useState } from 'react'
import type { Artist, Stage, StageId } from '@shared/types'
import { filterProgram } from './filterProgram'

interface Props {
  artists: Artist[]
  stages: Stage[]
  onGo?: (artist: Artist) => void // „Du-mă la scenă”
}

export function ProgramView({ artists, stages, onGo }: Props) {
  const [stageId, setStageId] = useState<StageId | ''>('') // '' = toate
  const [time, setTime] = useState('') // '' = orice oră

  const list = useMemo(
    () => filterProgram(artists, { stageId: stageId || undefined, time: time || undefined }),
    [artists, stageId, time],
  )

  const stageName = (id: StageId) => stages.find((s) => s.id === id)?.name ?? id

  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1 text-sm transition ${
      active
        ? 'border-emerald-500 bg-emerald-500 font-semibold text-slate-950'
        : 'border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700'
    }`

  return (
    <div className="space-y-4 text-slate-100">
      {/* Filtru scenă */}
      <div className="flex flex-wrap gap-2">
        <button className={chip(stageId === '')} onClick={() => setStageId('')}>
          Toate
        </button>
        {stages.map((s) => (
          <button key={s.id} className={chip(stageId === s.id)} onClick={() => setStageId(s.id)}>
            {s.name}
          </button>
        ))}
      </div>

      {/* Filtru oră + reset */}
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm text-slate-300">Cine cântă la ora:</label>
        <input
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className="rounded border border-slate-600 bg-slate-800 px-2 py-1 text-slate-100 [color-scheme:dark]"
        />
        <button
          className="rounded border border-slate-600 bg-slate-800 px-3 py-1 text-sm text-slate-200 hover:bg-slate-700"
          onClick={() => {
            setStageId('')
            setTime('')
          }}
        >
          Resetează filtrele
        </button>
      </div>

      {/* Lista */}
      {list.length === 0 ? (
        <p className="text-slate-400">Niciun artist pentru filtrele alese.</p>
      ) : (
        <ul className="divide-y divide-slate-700 overflow-hidden rounded-xl border border-slate-700 bg-slate-900">
          {list.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
              <div className="min-w-0">
                <p className="font-semibold text-white">{a.name}</p>
                <p className="text-sm text-slate-400">
                  {a.genre} · {stageName(a.stageId)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm text-slate-300">
                  {a.start}–{a.end}
                </span>
                {onGo && (
                  <button
                    type="button"
                    onClick={() => onGo(a)}
                    className="rounded-full bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                  >
                    ➜ Du-mă acolo
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}