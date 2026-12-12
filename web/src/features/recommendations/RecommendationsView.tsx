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
  onGo?: (artist: Artist) => void // „Du-mă la scenă”
}

const TONE: Record<CrowdTone, { label: string; cls: string; bar: string }> = {
  free: { label: 'Liber', cls: 'bg-green-500/20 text-green-300', bar: 'bg-green-500' },
  low: { label: 'Redus', cls: 'bg-lime-500/20 text-lime-300', bar: 'bg-lime-500' },
  mid: { label: 'Moderat', cls: 'bg-yellow-500/20 text-yellow-300', bar: 'bg-yellow-500' },
  high: { label: 'Aglomerat', cls: 'bg-red-500/20 text-red-300', bar: 'bg-red-500' },
  blocked: { label: 'Blocat', cls: 'bg-slate-600 text-white', bar: 'bg-slate-500' },
  unknown: { label: 'Necunoscut', cls: 'bg-slate-700 text-slate-300', bar: 'bg-slate-600' },
}

function scoreCls(score: number): string {
  if (score >= 10) return 'bg-green-600'
  if (score >= 6) return 'bg-blue-600'
  return 'bg-slate-600'
}

export function RecommendationsView({ artists, stages, crowd, prefs, onPrefsChange, onGo }: RecommendationsViewProps) {
  const [editing, setEditing] = useState(prefs.genres.length === 0)

  const recs = useMemo(() => recommendArtists(prefs, artists, crowd, stages), [prefs, artists, crowd, stages])
  const artistById = useMemo(() => new Map(artists.map((a) => [a.id, a])), [artists])
  const stageById = useMemo(() => new Map(stages.map((s) => [s.id, s])), [stages])

  return (
    <div className="space-y-4 text-slate-100">
      {editing ? (
        <GenreOnboarding
          artists={artists}
          selected={prefs.genres}
          onChange={(genres) => onPrefsChange({ genres })}
          onComplete={() => setEditing(false)}
        />
      ) : (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-slate-400">Genuri:</span>
          {prefs.genres.length ? (
            prefs.genres.map((g) => (
              <span key={g} className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-emerald-300">
                {genreLabel(g)}
              </span>
            ))
          ) : (
            <span className="italic text-slate-500">niciunul</span>
          )}
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="ml-auto rounded border border-slate-600 bg-slate-800 px-3 py-1 text-slate-200 hover:bg-slate-700"
          >
            Schimbă genurile
          </button>
        </div>
      )}

      {recs.length === 0 ? (
        <p className="text-slate-400">Niciun artist pentru genurile alese.</p>
      ) : (
        <ul className="space-y-2">
          {recs.map((r) => {
            const artist = artistById.get(r.artistId)
            if (!artist) return null
            const info = getArtistCrowd(artist, crowd, stages)
            const tone = TONE[crowdTone(info)]
            return (
              <li key={r.artistId} className="flex gap-3 rounded-xl border border-slate-700 bg-slate-900 p-3">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg font-bold text-white ${scoreCls(r.score)}`}
                >
                  {r.score}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-white">{artist.name}</span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                      {genreLabel(artist.genre)}
                    </span>
                    <span className={`rounded px-2 py-0.5 text-xs ${tone.cls}`}>{tone.label}</span>
                  </div>
                  <p className="text-sm text-slate-400">
                    {stageById.get(artist.stageId)?.name ?? artist.stageId} · {artist.start}–{artist.end}
                  </p>
                  <div className="h-1.5 w-full rounded bg-slate-700">
                    <div
                      className={`h-1.5 rounded ${tone.bar}`}
                      style={{ width: `${info.blocked ? 100 : Math.round((info.level ?? 0) * 100)}%` }}
                    />
                  </div>
                  <p className="text-sm text-slate-200">💡 {r.reason}</p>
                  {onGo && (
                    <button
                      type="button"
                      disabled={info.blocked}
                      onClick={() => onGo(artist)}
                      className="mt-1 rounded-full bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {info.blocked ? 'Scena e blocată' : '➜ Du-mă la scenă'}
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}