import type { Zone } from '@shared/types'
import { blockZone, createInitialCrowd } from '@shared/simulation'
import { initialPlayer, useAppStore } from './store'

// AJUSTEAZĂ id-urile după zones.json: intrarea, destinația, zona care se aglomerează (scena principală), zona liberă.
export const DEMO = {
  from: 'poarta',
  to: 'dealul-ecoului',
  hot: 'aleea-gusturilor',
  free: 'padurea-felinarelor',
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
  useAppStore.getState().setSimPaused(false)
}

// Scenariu de ~35 de secunde. Înlocuiește bonusul de la 15s cu activeChallenges (C) când e gata.
export function runDemo(zones: Zone[]) {
  stopDemo()
  const store = useAppStore.getState()
  store.setSimPaused(true)
  store.setPlayer({ ...initialPlayer })
  store.setRoute(DEMO.from, DEMO.to)
  useAppStore.setState({ notifications: [] })

  const calm = createInitialCrowd(zones)
  Object.keys(calm.levels).forEach((id) => {
    calm.levels[id] = 0.3
    calm.levels[DEMO.free] = 0.9
  })
  store.setCrowd(calm)

  const at = (sec: number, fn: () => void) => {
    timers.push(window.setTimeout(fn, sec * 1000))
  }

  at(4, () => {
    const { crowd, setCrowd } = useAppStore.getState()
    setCrowd({ ...crowd, levels: { ...crowd.levels, [DEMO.hot]: 0.92 } })
    notify(`Aglomerație mare: ${nameOf(zones, DEMO.hot)}`)
  })

  at(9, () => {
    const { crowd, setCrowd } = useAppStore.getState()
    setCrowd(blockZone(crowd, DEMO.hot))
    notify(`Organizatorul a blocat ${nameOf(zones, DEMO.hot)}. Ruta ta a fost recalculată.`)
  })

  at(15, () => {
    const { crowd, setCrowd } = useAppStore.getState()
    setCrowd({ ...crowd, levels: { ...crowd.levels, [DEMO.free]: 0.1 } })
    notify(`Bonus XP: ${nameOf(zones, DEMO.free)} e liberă acum. +50 XP la check-in!`)
  })

  at(21, () => {
    const { player, setPlayer } = useAppStore.getState()
    const xp = player.xp + 50
    setPlayer({
      ...player,
      xp,
      level: 1 + Math.floor(xp / 100),
      completedIds: [...player.completedIds, 'demo-bonus'],
    })
    notify('Check-in făcut: +50 XP')
  })

  at(30, () => {
    notify('Demo încheiat')
    stopDemo()
  })
}