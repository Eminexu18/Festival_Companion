import { useEffect } from 'react'
import type { Artist, CrowdState, Stage, Zone } from '@shared/types'
import { createInitialCrowd, stepCrowd } from '@shared/simulation'
import { forecastCrowd } from '@shared/forecast'
import artistsData from '../../../data/artists.json'
import stagesData from '../../../data/stages.json'
import { useAppStore } from './store'
import { socket } from './socket'

const artists = artistsData as Artist[]
const stages = stagesData as Stage[]

// Ultimele date reale primite de la server: la pierderea semnalului pornim de la ele.
let lastServerCrowd: CrowdState | null = null
let lastServerClock = 0

// "zones" trebuie să fie o referință stabilă (constantă din modul).
export function useCrowdSimulation(zones: Zone[], intervalMs = 3000) {
  const setCrowd = useAppStore((s) => s.setCrowd)
  const setConnected = useAppStore((s) => s.setConnected)

  // Date de la server
  useEffect(() => {
    const onConnect = () => setConnected(true)
    const onDown = () => setConnected(false)
    const onUpdate = (c: CrowdState) => {
      const s = useAppStore.getState()
      if (s.simPaused) return
      lastServerCrowd = c
      lastServerClock = s.festivalClock
      s.setLastServerAt(Date.now())
      setCrowd(c)
    }
    if (socket.connected) setConnected(true)
    socket.on('connect', onConnect)
    socket.on('disconnect', onDown)
    socket.on('connect_error', onDown)
    socket.on('crowd:update', onUpdate)
        const onClock = (m: number) => useAppStore.getState().setFestivalClock(m)
    socket.on('clock:update', onClock)
    return () => {
      socket.off('connect', onConnect)
      socket.off('disconnect', onDown)
      socket.off('connect_error', onDown)
      socket.off('crowd:update', onUpdate)
      socket.off('clock:update', onClock)
    }
  }, [setCrowd, setConnected])

  // Fără server: dacă am primit deja date reale, le ducem mai departe cu prognoza
  // (program + ceasul festivalului). Simularea locală rămâne doar pentru cazul
  // în care serverul n-a răspuns niciodată.
  useEffect(() => {
    if (zones.length === 0) return
    setCrowd(createInitialCrowd(zones))
    let tick = 0
    const id = setInterval(() => {
      const s = useAppStore.getState()
      if (s.simPaused || s.connected) return
      if (lastServerCrowd) {
        const ahead = Math.max(0, s.festivalClock - lastServerClock)
        setCrowd(forecastCrowd(lastServerCrowd, artists, stages, zones, lastServerClock, ahead))
        return
      }
      tick += 1
      setCrowd(stepCrowd(s.crowd, zones, tick))
    }, intervalMs)
    return () => clearInterval(id)
  }, [zones, intervalMs, setCrowd])

  // Raportarea zonei mele, la 20 de secunde (valabilă 60)
  useEffect(() => {
    const id = setInterval(() => {
      const s = useAppStore.getState()
      if (s.connected && s.myZone) socket.emit('presence:report', s.myZone)
    }, 20000)
    return () => clearInterval(id)
  }, [])
}