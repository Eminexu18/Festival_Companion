import type { Artist, CrowdState, Stage, Zone, ZoneId } from './types'

// ---------- Ceasul festivalului ----------
export const FESTIVAL_START = 14 * 60 // 14:00
export const FESTIVAL_END = 24 * 60
export const FESTIVAL_MIN_PER_REAL_MIN = 30 // 1 minut real = 30 de minute de festival

const RAMP_UP = 30 // publicul începe să vină cu 30 de minute înainte de concert
const RAMP_DOWN = 20 // și pleacă în ~20 de minute după final

const clamp = (v: number) => Math.min(1, Math.max(0, v))

// "HH:mm" -> minute din zi (-1 dacă formatul e invalid)
export const parseClock = (t: string): number => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t.trim())
  return m ? Number(m[1]) * 60 + Number(m[2]) : -1
}

// minute din zi -> "HH:mm"
export const formatClock = (minutes: number): string => {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

// ---------- Popularitatea artiștilor ----------
// Dacă artistul nu are câmpul popularity, o calculăm din id: stabilă, dar „aleatorie".
// Dacă distribuția nu-ți place (prea mulți sau prea puțini headlineri), schimbă numărul de mai jos.
export const POPULARITY_SEED = 11
export const POPULARITY_LABEL = ['', 'Local', 'Mediu', 'Popular', 'Foarte popular', 'Headliner']

export function popularityOf(a: Artist): number {
  if (typeof a.popularity === 'number') return Math.min(5, Math.max(1, Math.round(a.popularity)))
  let h = POPULARITY_SEED
  for (let i = 0; i < a.id.length; i++) h = (h * 31 + a.id.charCodeAt(i)) >>> 0
  const r = h % 10
  if (r === 0) return 5
  if (r <= 2) return 4
  if (r <= 5) return 3
  if (r <= 7) return 2
  return 1
}

const weightOf = (pop: number) => 0.15 + (0.85 * (pop - 1)) / 4 // 1 -> 0.15, 5 -> 1
// Aglomerația maximă pe care o aduce un artist de popularitatea dată.
export const peakLevel = (pop: number) => 0.15 + 0.8 * weightOf(pop)

// Cât de mult atrage un concert la momentul t (0 = deloc, 1 = public maxim).
function pull(start: number, end: number, t: number): number {
  if (t < start - RAMP_UP) return 0
  if (t < start) return (t - (start - RAMP_UP)) / RAMP_UP
  if (t <= end) return 1
  if (t < end + RAMP_DOWN) return 1 - (t - end) / RAMP_DOWN
  return 0
}

// Atracția fiecărei zone cu scenă la momentul t. Zonele fără scenă nu apar în rezultat.
function attractionAt(artists: Artist[], stages: Stage[], t: number): Record<ZoneId, number> {
  const stageZone = new Map(stages.map((s) => [s.id, s.zoneId] as const))
  const out: Record<ZoneId, number> = {}
  for (const a of artists) {
    const zoneId = stageZone.get(a.stageId)
    const s = parseClock(a.start)
    const e = parseClock(a.end)
    if (!zoneId || s < 0 || e < 0) continue
    const v = pull(s, e, t) * weightOf(popularityOf(a))
    out[zoneId] = Math.max(out[zoneId] ?? 0, v)
  }
  return out
}

export const stageZoneIds = (stages: Stage[]): Set<ZoneId> => new Set(stages.map((s) => s.zoneId))

// Aglomerația la ora `clockMinutes + aheadMinutes`: programul și popularitatea artiștilor
// împing zonele cu scenă în sus sau în jos, iar restul rămâne la nivelul de bază (raportări și simulare).
// Zonele blocate rămân blocate.
export function forecastCrowd(
  base: CrowdState,
  artists: Artist[],
  stages: Stage[],
  zones: Zone[],
  clockMinutes: number,
  aheadMinutes = 0,
): CrowdState {
  const att = attractionAt(artists, stages, clockMinutes + aheadMinutes)
    // Cu date reale de pe server (counts), aglomerația de acum e deja rezultatul programului.
  const w0 = base.counts ? 0 : 0.65
  const w = Math.min(1, w0 + (1 - w0) * (aheadMinutes / 90))
  const levels: Record<ZoneId, number> = {}
  zones.forEach((z) => {
    if (base.blocked.includes(z.id)) {
      levels[z.id] = 1
      return
    }
    const now = base.levels[z.id] ?? 0.3
    const a = att[z.id]
    if (a === undefined) {
      levels[z.id] = now
      return
    }
    const target = 0.15 + 0.8 * a
    levels[z.id] = clamp(now * (1 - w) + target * w)
  })
  return { levels, blocked: base.blocked, counts: base.counts }
}

// ---------- Rubrica de prognoze ----------
export interface ForecastSlot {
  ahead: number // minute față de acum
  minutes: number // ora absolută, în minute din zi
  time: string // "HH:mm"
  levels: Record<ZoneId, number>
}

export function forecastTimeline(
  base: CrowdState,
  artists: Artist[],
  stages: Stage[],
  zones: Zone[],
  clockMinutes: number,
  horizon = 180,
  step = 30,
): ForecastSlot[] {
  const out: ForecastSlot[] = []
  for (let ahead = 0; ahead <= horizon; ahead += step) {
    const f = forecastCrowd(base, artists, stages, zones, clockMinutes, ahead)
    out.push({ ahead, minutes: clockMinutes + ahead, time: formatClock(clockMinutes + ahead), levels: f.levels })
  }
  return out
}

// Prima perioadă continuă în care zona depășește pragul (ex. „evită 16:00–17:30"), sau null.
export function crowdWindow(
  slots: ForecastSlot[],
  zoneId: ZoneId,
  threshold = 0.7,
  step = 30,
): { from: number; to: number } | null {
  let from = -1
  let last = -1
  for (const s of slots) {
    const hot = (s.levels[zoneId] ?? 0) >= threshold
    if (hot && from < 0) from = s.minutes
    if (hot) last = s.minutes
    if (!hot && from >= 0) break
  }
  return from < 0 ? null : { from, to: last + step }
}

export interface UpcomingConcert {
  artist: Artist
  zoneId: ZoneId
  popularity: number
  start: number
  end: number
  playing: boolean
}

// Concertele care se desfășoară acum sau încep în următoarele `horizon` minute.
export function upcomingConcerts(
  artists: Artist[],
  stages: Stage[],
  clockMinutes: number,
  horizon = 180,
): UpcomingConcert[] {
  const stageZone = new Map(stages.map((s) => [s.id, s.zoneId] as const))
  const out: UpcomingConcert[] = []
  for (const a of artists) {
    const zoneId = stageZone.get(a.stageId)
    const start = parseClock(a.start)
    const end = parseClock(a.end)
    if (!zoneId || start < 0 || end < 0) continue
    if (end <= clockMinutes || start >= clockMinutes + horizon) continue
    out.push({ artist: a, zoneId, popularity: popularityOf(a), start, end, playing: start <= clockMinutes })
  }
  return out.sort((x, y) => x.start - y.start)
}