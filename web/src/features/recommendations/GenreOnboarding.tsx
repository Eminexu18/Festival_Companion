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
    <div className="space-y-3 rounded-lg border bg-white p-4 shadow-sm">
      <div>
        <h2 className="text-lg font-semibold">Ce genuri îți plac?</h2>
        <p className="text-sm text-gray-500">Alege unul sau mai multe genuri ca să-ți recomandăm artiști.</p>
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
                on ? 'border-blue-600 bg-blue-600 text-white' : 'border-gray-300 bg-white hover:bg-gray-100'
              }`}
            >
              {on ? '✓ ' : ''}{genreLabel(g)} <span className="opacity-70">({n})</span>
            </button>
          )
        })}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onChange([])}
          disabled={selected.length === 0}
          className="rounded border px-3 py-1 text-sm disabled:opacity-40"
        >
          Resetează
        </button>
        {onComplete && (
          <button type="button" onClick={onComplete} className="rounded bg-blue-600 px-3 py-1 text-sm text-white">
            {selected.length ? `Gata (${selected.length})` : 'Sari peste'}
          </button>
        )}
      </div>
    </div>
  )
}