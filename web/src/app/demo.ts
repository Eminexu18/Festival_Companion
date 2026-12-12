import type { Artist, Challenge, Stage, Zone } from '@shared/types'
import { blockZone, createInitialCrowd } from '@shared/simulation'
import { awardXp, activeChallenges } from '../features/gamification'
import { getUpcomingConcertNotifications, timeToMinutes } from '../features/notifications'
import type { NotificationKind } from '../features/notifications'
import challengeData from '../../../data/challenges.json'
import artistsData from '../../../data/artists.json'
import stagesData from '../../../data/stages.json'
import { initialPlayer, useAppStore } from './store'

const challenges: Challenge[] = challengeData
const artists = artistsData as Artist[]
const stages = stagesData as Stage[]

// Zona provocării dinamice vine din challenges.json (prima cu dynamic: true și zoneId).
const dynamicChallenge = challenges.find((c) => c.dynamic && c.zoneId)

// hot = zona care se aglomerează și e blocată; free = zona liberă cu bonus.
export const DEMO = {
  from: 'poarta',
  to: 'dealul-ecoului',
  hot: 'aleea-gusturilor',
  free: dynamicChallenge?.zoneId ?? 'padurea-felinarelor',
}

export const isDemo = () => new URLSearchParams(window.location.search).has('demo')

let timers: number[] = []

const nameOf = (zones: Zone[], id: string) => zones.find((z) => z.id === id)?.name ?? id

const nowMinutes = () => {
  const d = new Date()
  return d.getHours() * 60 + d.getMinutes()
}

function notify(title: string, text: string, kind: NotificationKind = 'info') {
  useAppStore.getState().pushNotification({
    id: `${Date.now()}-${Math.random()}`,
    kind,
    title,
    text,
    at: nowMinutes(),
  })
}

export function stopDemo() {
  timers.forEach((t) => window.clearTimeout(t))
  timers = []
  const s = useAppStore.getState()
  s.setSimPaused(false)
  s.setCrowd({ ...s.crowd, blocked: [] })
  useAppStore.setState({ notifications: [] })
}

// Scenariu de ~32 de secunde.
export function runDemo(zones: Zone[]) {
  stopDemo()
  const store = useAppStore.getState()
  store.setSimPaused(true)
  store.setPlayer({ ...initialPlayer, genres: store.player.genres })
  store.setRoute(DEMO.from, DEMO.to)
  store.setMyZone(DEMO.from)
  store.setMapTarget({ zoneId: DEMO.to, n: Date.now() })

  const calm = createInitialCrowd(zones)
  Object.keys(calm.levels).forEach((id) => {
    calm.levels[id] = 0.3
  })
  calm.levels[DEMO.free] = 0.9 // zona liberă începe aglomerată, ca provocarea dinamică să nu fie activă
  store.setCrowd(calm)

  const at = (sec: number, fn: () => void) => {
    timers.push(window.setTimeout(fn, sec * 1000))
  }

  at(4, () => {
    const { crowd, setCrowd } = useAppStore.getState()
    setCrowd({ ...crowd, levels: { ...crowd.levels, [DEMO.hot]: 0.68 } })
    notify('Aglomerația crește', `${nameOf(zones, DEMO.hot)} se umple.`, 'warning')
  })

  at(9, () => {
    const { crowd, setCrowd } = useAppStore.getState()
    setCrowd(blockZone(crowd, DEMO.hot))
    notify(
      'Zonă blocată',
      `Organizatorul a blocat ${nameOf(zones, DEMO.hot)}. Ruta ta a fost recalculată.`,
      'warning',
    )
  })

  at(15, () => {
    const { crowd, setCrowd } = useAppStore.getState()
    const next = { ...crowd, levels: { ...crowd.levels, [DEMO.free]: 0.1 } }
    setCrowd(next)
    const bonus = activeChallenges(next, challenges).find((c) => c.dynamic && c.zoneId === DEMO.free)
    notify(
      bonus ? `Provocare nouă: ${bonus.title}` : 'Zonă liberă',
      bonus
       ? `${nameOf(zones, DEMO.free)} e liberă acum. Bonus: +${bonus.xp} XP la check-in${bonus.sponsor ? `, oferit de ${bonus.sponsor}` : ''}!`
        : `${nameOf(zones, DEMO.free)} e liberă acum.`,
    )
  })

  at(21, () => {
    const { crowd, player, setPlayer } = useAppStore.getState()
    const bonus = activeChallenges(crowd, challenges).find((c) => c.dynamic && c.zoneId === DEMO.free)
    if (!bonus) return
    setPlayer(awardXp(player, bonus))
    notify('Check-in făcut', `+${bonus.xp} XP`)
  })

  // Notificarea de concert, cu ceasul „accelerat": primul concert al unui artist din genurile tale.
  at(26, () => {
    const { player } = useAppStore.getState()
    const lead = 10
    const liked = player.genres.length ? artists.filter((a) => player.genres.includes(a.genre)) : artists
    const next = [...(liked.length ? liked : artists)]
      .filter((a) => timeToMinutes(a.start) >= 0)
      .sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start))[0]
    if (!next) return
    const notifyAt = timeToMinutes(next.start) - lead
    getUpcomingConcertNotifications(artists, stages, notifyAt - 1, notifyAt, lead, [next.id]).forEach((n) =>
      useAppStore.getState().pushNotification(n),
    )
  })

  at(32, () => {
    stopDemo()
    notify('Demo încheiat', 'Poți porni scenariul din nou.')
  })
}