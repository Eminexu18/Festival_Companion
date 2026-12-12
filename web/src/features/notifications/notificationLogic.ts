import type { AppNotification, Artist, Stage } from '@shared/types'

export type NotificationKind = 'info' | 'warning' | 'concert'

// Extinde contractul: text = mesajul, at = minutul simulat din zi (0..1439)
export interface FestivalNotification extends AppNotification {
  kind: NotificationKind
  title: string
}

export const DAY_MINUTES = 24 * 60

// "HH:mm" -> minute din zi (-1 dacă formatul e invalid)
export function timeToMinutes(time: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim())
  if (!match) return -1
  return Number(match[1]) * 60 + Number(match[2])
}

// minute din zi -> "HH:mm" (cu wrap la 24h)
export function minutesToTime(minutes: number): string {
  const m = ((Math.floor(minutes) % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

// Artiștii care încep în exact `leadMinutes`, pentru momente din intervalul (prev, current]
export function getUpcomingConcertNotifications(
  artists: Artist[],
  stages: Stage[],
  prevMinutes: number,
  currentMinutes: number,
  leadMinutes: number,
  trackedArtistIds?: string[],
): FestivalNotification[] {
  if (currentMinutes <= prevMinutes) return []
  const tracked = trackedArtistIds ? new Set(trackedArtistIds) : null
  const seen = new Set<string>()
  const result: FestivalNotification[] = []

  for (const artist of artists) {
    if (tracked && !tracked.has(artist.id)) continue
    const start = timeToMinutes(artist.start)
    if (start < 0) continue
    const notifyAt = start - leadMinutes
    if (notifyAt <= prevMinutes || notifyAt > currentMinutes) continue

    const id = `concert-${artist.id}-${artist.start}` // stabil -> fără duplicate
    if (seen.has(id)) continue
    seen.add(id)

    const stageName = stages.find((s) => s.id === artist.stageId)?.name ?? artist.stageId
    result.push({
      id,
      kind: 'concert',
      title: `🎵 ${artist.name} în ${leadMinutes} min`,
      text: `${artist.name} urcă pe ${stageName} la ${artist.start}. Mai ai ${leadMinutes} minute să ajungi!`,
      at: notifyAt,
    })
  }
  return result.sort((a, b) => a.at - b.at || a.title.localeCompare(b.title))
}

// ---- Browser Notification API (opțional, fără erori) ----
function browserSupportsNotifications(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!browserSupportsNotifications()) return 'unsupported'
  try {
    if (Notification.permission !== 'default') return Notification.permission
    return await Notification.requestPermission()
  } catch {
    return 'denied'
  }
}

// Returnează true dacă notificarea a fost trimisă
export function sendBrowserNotification(title: string, body: string): boolean {
  if (!browserSupportsNotifications() || Notification.permission !== 'granted') return false
  try {
    new Notification(title, { body })
    return true
  } catch {
    return false // ex: unele browsere mobile nu permit constructorul
  }
}