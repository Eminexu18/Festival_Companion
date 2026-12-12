import type { CrowdState, Zone, ZoneId } from './types'

const clamp = (v: number) => Math.min(1, Math.max(0, v))

// Aglomerația inițială: valori mici, ușor diferite de la o zonă la alta.
export function createInitialCrowd(zones: Zone[]): CrowdState {
  const levels: Record<ZoneId, number> = {}
  zones.forEach((z, i) => {
    levels[z.id] = 0.2 + ((i * 37) % 30) / 100
  })
  return { levels, blocked: [] }
}

// Un pas al simulării: fiecare zonă urmărește lent o undă proprie, plus un pic de zgomot.
// Zonele blocate rămân la 1 (pline).
export function stepCrowd(crowd: CrowdState, zones: Zone[], tick: number): CrowdState {
  const levels: Record<ZoneId, number> = {}
  zones.forEach((z, i) => {
    if (crowd.blocked.includes(z.id)) {
      levels[z.id] = 1
      return
    }
    const current = crowd.levels[z.id] ?? 0.3
    const target = 0.5 + 0.4 * Math.sin(tick / 12 + i * 1.7)
    const noise = (Math.random() - 0.5) * 0.04
    levels[z.id] = clamp(current + (target - current) * 0.15 + noise)
  })
  return { levels, blocked: crowd.blocked }
}

export function blockZone(crowd: CrowdState, zoneId: ZoneId): CrowdState {
  if (crowd.blocked.includes(zoneId)) return crowd
  return {
    levels: { ...crowd.levels, [zoneId]: 1 },
    blocked: [...crowd.blocked, zoneId],
  }
}

export function unblockZone(crowd: CrowdState, zoneId: ZoneId): CrowdState {
  return { ...crowd, blocked: crowd.blocked.filter((id) => id !== zoneId) }
}