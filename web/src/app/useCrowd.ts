import { useEffect } from 'react'
import type { CrowdState, Zone } from '@shared/types'
import { createInitialCrowd, stepCrowd } from '@shared/simulation'
import { useAppStore } from './store'
import { socket } from './socket'

// "zones" trebuie să fie o referință stabilă (constantă din modul).
export function useCrowdSimulation(zones: Zone[], intervalMs = 3000) {
  const setCrowd = useAppStore((s) => s.setCrowd)
  const setConnected = useAppStore((s) => s.setConnected)

  // Date de la server
  useEffect(() => {
    const onConnect = () => setConnected(true)
    const onDown = () => setConnected(false)
    const onUpdate = (c: CrowdState) => {
      if (useAppStore.getState().simPaused) return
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

  // Simulare locală, doar cât serverul nu e conectat
  useEffect(() => {
    if (zones.length === 0) return
    setCrowd(createInitialCrowd(zones))
    let tick = 0
    const id = setInterval(() => {
      const s = useAppStore.getState()
      if (s.simPaused || s.connected) return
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