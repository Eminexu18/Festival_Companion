import type { CrowdState, Presence, Zone, ZoneId } from './types'

export const PRESENCE_TTL_MS = 60_000 // o raportare e valabilă 60 de secunde
export const DEFAULT_CAPACITY = 20    // persoane pe zonă la care o considerăm plină

const clamp = (v: number) => Math.min(1, Math.max(0, v))

// Aglomerația din raportările utilizatorilor: contează ultima raportare a fiecărui utilizator,
// cele mai vechi de TTL expiră. Nivel = persoane / capacitate, netezit. Zonele blocate rămân la 1.
export function aggregateCrowd(
  presences: Presence[],
  zones: Zone[],
  previous: CrowdState,
  now: number,
  capacity: Record<ZoneId, number> = {},
): CrowdState {
  const counts: Record<ZoneId, number> = {}
  zones.forEach((z) => {
    counts[z.id] = 0
  })

  const latest = new Map<string, Presence>()
  for (const p of presences) {
    if (now - p.at > PRESENCE_TTL_MS) continue
    const old = latest.get(p.userId)
    if (!old || p.at > old.at) latest.set(p.userId, p)
  }
  for (const p of latest.values()) {
    if (p.zoneId in counts) counts[p.zoneId] += 1
  }

  const levels: Record<ZoneId, number> = {}
  zones.forEach((z) => {
    if (previous.blocked.includes(z.id)) {
      levels[z.id] = 1
      return
    }
    const target = clamp(counts[z.id] / (capacity[z.id] ?? DEFAULT_CAPACITY))
    const prev = previous.levels[z.id] ?? target
    levels[z.id] = clamp(prev + (target - prev) * 0.4)
  })

  return { levels, blocked: previous.blocked, counts }
}