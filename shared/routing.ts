import type { CrowdState, Route, Zone, ZoneId } from './types'

const dist = (a: Zone, b: Zone) =>
  Math.hypot(a.center.x - b.center.x, a.center.y - b.center.y)

// Dijkstra pe graful din Zone.neighbors.
// Cost pe muchie = distanță între centre × (1 + aglomerația zonei în care intri).
// Zonele din crowd.blocked nu se pot traversa; dacă destinația e blocată, nu există rută.
export function findRoute(
  from: ZoneId,
  to: ZoneId,
  zones: Zone[],
  crowd: CrowdState,
): Route | null {
  const byId = new Map(zones.map((z) => [z.id, z] as const))
  if (!byId.has(from) || !byId.has(to)) return null
  if (crowd.blocked.includes(to)) return null

  const cost = new Map<ZoneId, number>([[from, 0]])
  const prev = new Map<ZoneId, ZoneId>()
  const done = new Set<ZoneId>()

  while (done.size < zones.length) {
    // alege nodul nevizitat cu cost minim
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
      const step = dist(zone, next) * (1 + (crowd.levels[nid] ?? 0))
      const total = best + step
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