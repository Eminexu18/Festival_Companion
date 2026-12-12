import type { Artist, CrowdState, Player, Recommendation, Stage } from '@shared/types'

// Preferințe = doar genurile din Player (merge și cu un Player întreg)
export type GenrePrefs = Pick<Player, 'genres'>

export type CrowdTone = 'free' | 'low' | 'mid' | 'high' | 'blocked' | 'unknown'
export interface CrowdInfo { level: number | null; blocked: boolean }

const BASE_MATCH = 10    // gen preferat
const BASE_NO_PREFS = 5  // fără genuri alese -> recomandare neutră

const GENRE_LABELS: Record<string, string> = {
  rock: 'Rock', pop: 'Pop', electronic: 'Electronic', hiphop: 'Hip-hop', folk: 'Folk', jazz: 'Jazz',
}
export function genreLabel(genre: string): string {
  return GENRE_LABELS[genre] ?? genre
}

// Artist -> scenă -> zonă -> nivel din crowd (fallback: stageId folosit ca zoneId)
export function getArtistCrowd(artist: Artist, crowd: CrowdState, stages: Stage[] = []): CrowdInfo {
  const zoneId = stages.find((s) => s.id === artist.stageId)?.zoneId ?? artist.stageId
  const level = crowd.levels[zoneId]
  return {
    level: typeof level === 'number' ? level : null,
    blocked: crowd.blocked.includes(zoneId),
  }
}

// Praguri comune pentru scor și pentru indicatorul vizual
export function crowdTone(c: CrowdInfo): CrowdTone {
  if (c.blocked) return 'blocked'
  if (c.level === null) return 'unknown'
  if (c.level >= 0.7) return 'high'
  if (c.level >= 0.4) return 'mid'
  if (c.level < 0.2) return 'free'
  return 'low'
}

// Ajustare de scor + text pentru motiv
function crowdAdjust(c: CrowdInfo): { delta: number; note: string } {
  const pct = c.level === null ? 0 : Math.round(c.level * 100)
  switch (crowdTone(c)) {
    case 'blocked': return { delta: -6, note: 'zona e blocată de organizator (−6)' }
    case 'high': return { delta: -4, note: `scena e aglomerată, ${pct}% (−4)` }
    case 'mid': return { delta: -2, note: `aglomerație moderată, ${pct}% (−2)` }
    case 'free': return { delta: 1, note: `zona e liberă, ${pct}% (+1)` }
    case 'low': return { delta: 0, note: `aglomerație redusă, ${pct}%` }
    default: return { delta: 0, note: 'fără date de aglomerație' }
  }
}

export function recommendArtists(
  prefs: GenrePrefs,
  artists: Artist[],
  crowd: CrowdState,
  stages: Stage[] = [],
): Recommendation[] {
  const wanted = new Set(prefs.genres)
  const noPrefs = wanted.size === 0
  // Fără genuri alese: toți artiștii, scor neutru. Altfel: doar genurile potrivite.
  const pool = noPrefs ? artists : artists.filter((a) => wanted.has(a.genre))

  const scored = pool.map((artist) => {
    const adj = crowdAdjust(getArtistCrowd(artist, crowd, stages))
    const base = noPrefs ? BASE_NO_PREFS : BASE_MATCH
    const why = noPrefs
      ? 'Nu ai ales încă genuri, deci e o recomandare generală'
      : `Se potrivește cu genul preferat: ${genreLabel(artist.genre)}`
    const rec: Recommendation = {
      artistId: artist.id,
      score: Math.max(0, base + adj.delta),
      reason: `${why}; ${adj.note}.`,
    }
    return { rec, artist }
  })

  // Sortare deterministă: scor desc, apoi ora de start, apoi nume
  scored.sort(
    (x, y) =>
      y.rec.score - x.rec.score ||
      x.artist.start.localeCompare(y.artist.start) ||
      x.artist.name.localeCompare(y.artist.name),
  )
  return scored.map((s) => s.rec)
}