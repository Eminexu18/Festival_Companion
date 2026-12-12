import type { CrowdState, Point, RoadEdge, Route, Zone, ZoneId } from './types'

const centerDist = (a: Zone, b: Zone) =>
  Math.hypot(a.center.x - b.center.x, a.center.y - b.center.y)

const polylineLength = (pts: Point[]) =>
  pts.reduce((sum, p, i) => (i === 0 ? sum : sum + Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y)), 0)

// Dijkstra pe graful din Zone.neighbors.
// Cost pe muchie = lungimea drumului (din roads, dacă există; altfel distanța dintre centre)
//   × (1 + aglomerația zonei în care intri).
// Zonele din crowd.blocked nu se pot traversa; dacă destinația e blocată, nu există rută.
export function findRoute(
  from: ZoneId,
  to: ZoneId,
  zones: Zone[],
  crowd: CrowdState,
  roads: RoadEdge[] = [],
): Route | null {
  const byId = new Map(zones.map((z) => [z.id, z] as const))
  if (!byId.has(from) || !byId.has(to)) return null
  if (crowd.blocked.includes(to)) return null

  const roadLen = new Map<string, number>()
  for (const r of roads) {
    if (r.points.length < 2) continue
    const len = polylineLength(r.points)
    roadLen.set(`${r.from}|${r.to}`, len)
    roadLen.set(`${r.to}|${r.from}`, len)
  }

  const cost = new Map<ZoneId, number>([[from, 0]])
  const prev = new Map<ZoneId, ZoneId>()
  const done = new Set<ZoneId>()

  while (done.size < zones.length) {
    let current: ZoneId | null = null
    let best = Infinity
    for (const [id, c] of cost) {
      if (!done.has(id) && c < best) {
        best = c
        current = id
      }
    }
    if (current === null || current === to) break
    done.add(current)

    const zone = byId.get(current)
    if (!zone) break
    for (const nid of zone.neighbors) {
      const next = byId.get(nid)
      if (!next || done.has(nid) || crowd.blocked.includes(nid)) continue
      const base = roadLen.get(`${current}|${nid}`) ?? centerDist(zone, next)
      const total = best + base * (1 + (crowd.levels[nid] ?? 0))
      if (total < (cost.get(nid) ?? Infinity)) {
        cost.set(nid, total)
        prev.set(nid, current)
      }
    }
  }

  const total = cost.get(to)
  if (total === undefined) return null

  const path: ZoneId[] = [to]
  let node = to
  while (node !== from) {
    const p = prev.get(node)
    if (p === undefined) return null
    path.unshift(p)
    node = p
  }
  return { path, cost: total }
}