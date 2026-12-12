import { useMemo } from 'react'
import type { Artist } from '@shared/types'
import { genreLabel } from './recommendArtists'

interface GenreOnboardingProps {
  artists: Artist[]
  selected: string[]
  onChange: (genres: string[]) => void
  onComplete?: () => void
}

export function GenreOnboarding({ artists, selected, onChange, onComplete }: GenreOnboardingProps) {
  // Genurile disponibile + câți artiști are fiecare
  const counts = useMemo(() => {
    const m = new Map<string, number>()
    for (const a of artists) m.set(a.genre, (m.get(a.genre) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [artists])

  const toggle = (g: string) =>
    onChange(selected.includes(g) ? selected.filter((x) => x !== g) : [...selected, g])

  return (
    <div className="space-y-3 rounded-xl border border-slate-700 bg-slate-900 p-4 text-slate-100">
      <div>
        <h2 className="text-lg font-semibold text-white">Ce genuri îți plac?</h2>
        <p className="text-sm text-slate-400">Alege unul sau mai multe genuri ca să-ți recomandăm artiști.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {counts.map(([g, n]) => {
          const on = selected.includes(g)
          return (
            <button
              key={g}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(g)}
              className={`rounded-full border px-3 py-1 text-sm transition ${
                on
                  ? 'border-emerald-500 bg-emerald-500 font-semibold text-slate-950'
                  : 'border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              {on ? '✓ ' : ''}
              {genreLabel(g)} <span className="opacity-70">({n})</span>
            </button>
          )
        })}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onChange([])}
          disabled={selected.length === 0}
          className="rounded border border-slate-600 bg-slate-800 px-3 py-1 text-sm text-slate-200 disabled:opacity-40"
        >
          Resetează
        </button>
        {onComplete && (
          <button
            type="button"
            onClick={onComplete}
            className="rounded bg-emerald-500 px-3 py-1 text-sm font-semibold text-slate-950"
          >
            {selected.length ? `Gata (${selected.length})` : 'Sari peste'}
          </button>
        )}
      </div>
    </div>
  )
}