import type { Challenge, Zone } from '@shared/types'
import { blockZone, createInitialCrowd } from '@shared/simulation'
import { awardXp, activeChallenges } from '../features/gamification'
import challengeData from '../../../data/challenges.json'
import { initialPlayer, useAppStore } from './store'

const challenges: Challenge[] = challengeData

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

function notify(text: string) {
  useAppStore.getState().pushNotification({
    id: `${Date.now()}-${Math.random()}`,
    text,
    at: Date.now(),
    kind: 'demo',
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

// Scenariu de ~30 de secunde.
export function runDemo(zones: Zone[]) {
  stopDemo()
  const store = useAppStore.getState()
  store.setSimPaused(true)
    store.setPlayer({ ...initialPlayer, genres: store.player.genres })
  store.setRoute(DEMO.from, DEMO.to)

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
    notify(`Aglomerația crește: ${nameOf(zones, DEMO.hot)}`)
  })

  at(9, () => {
    const { crowd, setCrowd } = useAppStore.getState()
    setCrowd(blockZone(crowd, DEMO.hot))
    notify(`Organizatorul a blocat ${nameOf(zones, DEMO.hot)}. Ruta ta a fost recalculată.`)
  })

  at(15, () => {
    const { crowd, setCrowd } = useAppStore.getState()
    const next = { ...crowd, levels: { ...crowd.levels, [DEMO.free]: 0.1 } }
    setCrowd(next)
    const bonus = activeChallenges(next, challenges).find((c) => c.dynamic && c.zoneId === DEMO.free)
    notify(
      bonus
        ? `Provocare nouă: ${bonus.title} (+${bonus.xp} XP). ${nameOf(zones, DEMO.free)} e liberă!`
        : `${nameOf(zones, DEMO.free)} e liberă acum.`,
    )
  })

  at(21, () => {
    const { crowd, player, setPlayer } = useAppStore.getState()
    const bonus = activeChallenges(crowd, challenges).find((c) => c.dynamic && c.zoneId === DEMO.free)
    if (!bonus) return
    setPlayer(awardXp(player, bonus))
    notify(`Check-in făcut: +${bonus.xp} XP`)
  })

  at(30, () => {
    stopDemo()
    notify('Demo încheiat')
  })
}