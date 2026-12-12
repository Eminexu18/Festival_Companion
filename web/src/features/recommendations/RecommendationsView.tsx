import { useMemo, useState } from 'react'
import type { Artist, CrowdState, Stage } from '@shared/types'
import type { CrowdTone, GenrePrefs } from './recommendArtists'
import { crowdTone, genreLabel, getArtistCrowd, recommendArtists } from './recommendArtists'
import { GenreOnboarding } from './GenreOnboarding'

interface RecommendationsViewProps {
  artists: Artist[]
  stages: Stage[]
  crowd: CrowdState
  prefs: GenrePrefs
  onPrefsChange: (prefs: GenrePrefs) => void
}

const TONE: Record<CrowdTone, { label: string; cls: string; bar: string }> = {
  free: { label: 'Liber', cls: 'bg-green-100 text-green-800', bar: 'bg-green-500' },
  low: { label: 'Redus', cls: 'bg-lime-100 text-lime-800', bar: 'bg-lime-500' },
  mid: { label: 'Moderat', cls: 'bg-yellow-100 text-yellow-800', bar: 'bg-yellow-500' },
  high: { label: 'Aglomerat', cls: 'bg-red-100 text-red-800', bar: 'bg-red-500' },
  blocked: { label: 'Blocat', cls: 'bg-gray-800 text-white', bar: 'bg-gray-800' },
  unknown: { label: 'Necunoscut', cls: 'bg-gray-100 text-gray-600', bar: 'bg-gray-300' },
}

function scoreCls(score: number): string {
  if (score >= 10) return 'bg-green-600'
  if (score >= 6) return 'bg-blue-600'
  return 'bg-gray-500'
}

export function RecommendationsView({ artists, stages, crowd, prefs, onPrefsChange }: RecommendationsViewProps) {
  const [editing, setEditing] = useState(prefs.genres.length === 0)

  const recs = useMemo(() => recommendArtists(prefs, artists, crowd, stages), [prefs, artists, crowd, stages])
  const artistById = useMemo(() => new Map(artists.map((a) => [a.id, a])), [artists])
  const stageById = useMemo(() => new Map(stages.map((s) => [s.id, s])), [stages])

  return (
    <div className="space-y-4">
      {editing ? (
        <GenreOnboarding
          artists={artists}
          selected={prefs.genres}
          onChange={(genres) => onPrefsChange({ genres })}
          onComplete={() => setEditing(false)}
        />
      ) : (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-gray-600">Genuri:</span>
          {prefs.genres.length ? (
            prefs.genres.map((g) => (
              <span key={g} className="rounded-full bg-blue-100 px-2 py-0.5 text-blue-800">{genreLabel(g)}</span>
            ))
          ) : (
            <span className="italic text-gray-500">niciunul</span>
          )}
          <button type="button" onClick={() => setEditing(true)} className="ml-auto rounded border px-3 py-1">
            Schimbă genurile
          </button>
        </div>
      )}

      {recs.length === 0 ? (
        <p className="text-gray-500">Niciun artist pentru genurile alese.</p>
      ) : (
        <ul className="space-y-2">
          {recs.map((r) => {
            const artist = artistById.get(r.artistId)
            if (!artist) return null
            const info = getArtistCrowd(artist, crowd, stages)
            const tone = TONE[crowdTone(info)]
            return (
              <li key={r.artistId} className="flex gap-3 rounded-lg border bg-white p-3 shadow-sm">
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg font-bold text-white ${scoreCls(r.score)}`}>
                  {r.score}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{artist.name}</span>
                    <span className="rounded bg-gray-100 px-2 py-0.5 text-xs">{genreLabel(artist.genre)}</span>
                    <span className={`rounded px-2 py-0.5 text-xs ${tone.cls}`}>{tone.label}</span>
                  </div>
                  <p className="text-sm text-gray-600">
                    {stageById.get(artist.stageId)?.name ?? artist.stageId} · {artist.start}–{artist.end}
                  </p>
                  <div className="h-1.5 w-full rounded bg-gray-200">
                    <div
                      className={`h-1.5 rounded ${tone.bar}`}
                      style={{ width: `${info.blocked ? 100 : Math.round((info.level ?? 0) * 100)}%` }}
                    />
                  </div>
                  <p className="text-sm">💡 {r.reason}</p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}