import type { CrowdState, Point, RoadEdge, Zone, ZoneId } from '@shared/types'

// Planul hărții: 1000 x 600, origine stânga-sus, y crește în jos
export const MAP_W = 1000
export const MAP_H = 600

// Leaflet CRS.Simple: lat crește în sus -> [H - y, x]
export function toLatLng(p: Point): [number, number] {
  return [MAP_H - p.y, p.x]
}

const dist = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)

export function polylineLength(points: Point[]): number {
  let sum = 0
  for (let i = 1; i < points.length; i++) sum += dist(points[i - 1], points[i])
  return sum
}

// Muchia dintre A și B din roads.json (ambele sensuri; inversată dacă e B -> A).
// Dacă există mai multe alei între aceleași zone, o alege pe cea mai scurtă.
export function findRoadPoints(roads: RoadEdge[], a: ZoneId, b: ZoneId): Point[] | null {
  let best: Point[] | null = null
  for (const r of roads) {
    let pts: Point[] | null = null
    if (r.from === a && r.to === b) pts = r.points
    else if (r.from === b && r.to === a) pts = [...r.points].reverse()
    if (pts && pts.length >= 2 && (best === null || polylineLength(pts) < polylineLength(best))) best = pts
  }
  return best
}

// Ruta (listă de zone) -> polilinie continuă pe alei
export function routeToPoints(path: ZoneId[], roads: RoadEdge[], zones: Zone[]): Point[] {
  const centers = new Map(zones.map((z) => [z.id, z.center] as const))
  const out: Point[] = []
  const push = (p: Point) => {
    const last = out[out.length - 1]
    if (!last || last.x !== p.x || last.y !== p.y) out.push(p)
  }

  if (path.length === 1) {
    const c = centers.get(path[0])
    if (c) push(c)
  }
  for (let i = 1; i < path.length; i++) {
    const road = findRoadPoints(roads, path[i - 1], path[i])
    if (road) {
      road.forEach(push)
    } else {
      // Fallback: linie dreaptă între centre
      const a = centers.get(path[i - 1])
      const b = centers.get(path[i])
      if (a) push(a)
      if (b) push(b)
    }
  }
  return out
}

// Punctul aflat la distanța `d` de-a lungul poliliniei
export function pointAtDistance(points: Point[], d: number): Point {
  if (points.length === 0) return { x: 0, y: 0 }
  let left = Math.max(0, d)
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    const seg = dist(a, b)
    if (left <= seg) {
      const t = seg === 0 ? 0 : left / seg
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
    }
    left -= seg
  }
  return points[points.length - 1]
}

// Porțiunea deja parcursă (de la start până la distanța `d`)
export function sliceToDistance(points: Point[], d: number): Point[] {
  if (points.length === 0) return []
  const out: Point[] = [points[0]]
  let left = Math.max(0, d)
  for (let i = 1; i < points.length; i++) {
    const seg = dist(points[i - 1], points[i])
    if (left <= seg) {
      out.push(pointAtDistance([points[i - 1], points[i]], left))
      return out
    }
    out.push(points[i])
    left -= seg
  }
  return out
}

// Estimare mers pe jos: 1 unitate de plan ≈ 0,5 m, ~75 m/min
export const METERS_PER_UNIT = 0.5
export const WALK_M_PER_MIN = 75

export function walkingEstimate(lengthUnits: number): { meters: number; minutes: number } {
  const meters = Math.round(lengthUnits * METERS_PER_UNIT)
  return { meters, minutes: Math.max(1, Math.ceil(meters / WALK_M_PER_MIN)) }
}

export type CrowdTone = 'free' | 'mid' | 'high' | 'blocked'

// Praguri: verde < 0.4, galben 0.4–0.7, roșu > 0.7, gri dacă e blocată
export function crowdTone(zoneId: ZoneId, crowd: CrowdState): CrowdTone {
  if (crowd.blocked.includes(zoneId)) return 'blocked'
  const level = crowd.levels[zoneId] ?? 0
  if (level < 0.4) return 'free'
  if (level <= 0.7) return 'mid'
  return 'high'
}

export const TONE_STYLE: Record<CrowdTone, { color: string; label: string }> = {
  free: { color: '#22c55e', label: 'Liber' },
  mid: { color: '#eab308', label: 'Moderat' },
  high: { color: '#ef4444', label: 'Aglomerat' },
  blocked: { color: '#6b7280', label: 'Blocat' },
}

// "entrance" -> "Entrance" (unele nume din date sunt cu literă mică)
export function displayName(name: string): string {
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : name
}
