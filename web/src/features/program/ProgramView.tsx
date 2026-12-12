// web/src/features/program/ProgramView.tsx
import { useMemo, useState } from 'react'
import type { Artist, Stage, StageId } from '@shared/types'
import { filterProgram } from './filterProgram'

interface Props {
  artists: Artist[]
  stages: Stage[]
}

export function ProgramView({ artists, stages }: Props) {
  const [stageId, setStageId] = useState<StageId | ''>('') // '' = toate
  const [time, setTime] = useState('') // '' = orice oră

  const list = useMemo(
    () => filterProgram(artists, { stageId: stageId || undefined, time: time || undefined }),
    [artists, stageId, time],
  )

  const stageName = (id: StageId) => stages.find((s) => s.id === id)?.name ?? id

  const btn = (active: boolean) =>
    `rounded-full px-3 py-1 text-sm border ${active ? 'bg-blue-600 text-white border-blue-600' : 'bg-white hover:bg-gray-100'}`

  return (
    <div className="space-y-4">
      {/* Filtru scenă */}
      <div className="flex flex-wrap gap-2">
        <button className={btn(stageId === '')} onClick={() => setStageId('')}>
          Toate
        </button>
        {stages.map((s) => (
          <button key={s.id} className={btn(stageId === s.id)} onClick={() => setStageId(s.id)}>
            {s.name}
          </button>
        ))}
      </div>

      {/* Filtru oră + reset */}
      <div className="flex items-center gap-2">
        <label className="text-sm">Cine cântă la ora:</label>
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="rounded border px-2 py-1" />
        <button
          className="rounded border px-3 py-1 text-sm hover:bg-gray-100"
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
        <p className="text-gray-500">Niciun artist pentru filtrele alese.</p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {list.map((a) => (
            <li key={a.id} className="flex items-center justify-between p-3">
              <div>
                <p className="font-semibold">{a.name}</p>
                <p className="text-sm text-gray-500">
                  {a.genre} · {stageName(a.stageId)}
                </p>
              </div>
              <span className="font-mono text-sm">
                {a.start}–{a.end}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
