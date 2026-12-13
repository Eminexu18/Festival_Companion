import { readFileSync } from 'node:fs'
import { findRoute } from '../shared/routing.ts'
import { parseClock, popularityOf } from '../shared/forecast.ts'
import type { Artist, CrowdState, RoadEdge, Stage, Zone, ZoneId } from '../shared/types.ts'

const load = <T>(f: string) =>
  JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf-8')) as T

const artists = load<Artist[]>('artists.json')
const stages = load<Stage[]>('stages.json')
const roads = load<RoadEdge[]>('roads.json')
const stageZone = new Map(stages.map((s) => [s.id, s.zoneId]))
const genres = [...new Set(artists.map((a) => a.genre))]

const HOP_MIN = 4 // minute de festival pentru o deplasare între două zone vecine
const rnd = (a: number, b: number) => a + Math.random() * (b - a)

export interface Person {
  id: string
  genres: string[]
  zoneId: ZoneId
  route: ZoneId[] // zonele rămase de parcurs
  hopLeft: number // minute până ajunge în următoarea zonă
  stayUntil: number // ora (minute din zi) până când rămâne unde e
}

export function createPeople(zones: Zone[], count: number): Person[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `sim-${i}`,
    genres: [...genres].sort(() => Math.random() - 0.5).slice(0, 1 + Math.floor(Math.random() * 2)),
    zoneId: zones[Math.floor(Math.random() * zones.length)].id,
    route: [],
    hopLeft: 0,
    stayUntil: 0,
  }))
}

// Alege un concert care îi place (sau unul foarte popular), altfel hoinărește prin zonele libere.
function chooseGoal(p: Person, clock: number, crowd: CrowdState, zones: Zone[]) {
  let best: { zoneId: ZoneId; until: number } | null = null
  let bestScore = 3.5
  for (const a of artists) {
    const zone = stageZone.get(a.stageId)
    const s = parseClock(a.start)
    const e = parseClock(a.end)
    if (!zone || s < 0 || e < 0 || e <= clock + 5 || s - clock > 40) continue
    if (crowd.blocked.includes(zone)) continue
    const liked = p.genres.includes(a.genre)
    const pop = popularityOf(a)
    const score = (liked ? 3 : 0) + pop * 0.8 + rnd(0, 2) - (!liked && pop < 4 ? 3 : 0)
    if (score > bestScore) {
      bestScore = score
      best = { zoneId: zone, until: e }
    }
  }
  if (best) return best

  const open = zones.filter((z) => !crowd.blocked.includes(z.id))
  if (open.length === 0) return { zoneId: p.zoneId, until: clock + 10 }
  const weights = open.map((z) => 1.2 - (crowd.levels[z.id] ?? 0)) // evită zonele pline
  let r = Math.random() * weights.reduce((a, b) => a + b, 0)
  let pick = open[0]
  for (let i = 0; i < open.length; i++) {
    r -= weights[i]
    if (r <= 0) {
      pick = open[i]
      break
    }
  }
  return { zoneId: pick.id, until: clock + rnd(8, 20) }
}

export function stepPeople(people: Person[], clock: number, dtMin: number, crowd: CrowdState, zones: Zone[]) {
  for (const p of people) {
    const blockedHere = crowd.blocked.includes(p.zoneId)
    if (p.route.length > 0 && !blockedHere && !crowd.blocked.includes(p.route[0])) {
      p.hopLeft -= dtMin
      if (p.hopLeft <= 0) {
        p.zoneId = p.route.shift() as ZoneId
        p.hopLeft = HOP_MIN + rnd(-1, 1)
      }
      continue
    }
    if (!blockedHere && p.route.length === 0 && clock < p.stayUntil) continue

    const goal = chooseGoal(p, clock, crowd, zones)
    p.stayUntil = goal.until
    if (goal.zoneId === p.zoneId) {
      p.route = []
      continue
    }
    const r = findRoute(p.zoneId, goal.zoneId, zones, crowd, roads)
    p.route = r ? r.path.slice(1) : []
    p.hopLeft = HOP_MIN
    if (!r) p.stayUntil = clock + 3
  }
}