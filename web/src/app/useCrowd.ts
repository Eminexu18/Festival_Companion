import { useEffect } from 'react'
import type { Zone } from '@shared/types'
import { createInitialCrowd, stepCrowd } from '@shared/simulation'
import { useAppStore } from './store'

// "zones" trebuie să fie o referință stabilă (constantă din modul).
export function useCrowdSimulation(zones: Zone[], intervalMs = 3000) {
  const setCrowd = useAppStore((s) => s.setCrowd)

  useEffect(() => {
    if (zones.length === 0) return
    setCrowd(createInitialCrowd(zones))
    let tick = 0
    const id = setInterval(() => {
      if (useAppStore.getState().simPaused) return // demo-ul controlează aglomerația
      tick += 1
      setCrowd(stepCrowd(useAppStore.getState().crowd, zones, tick))
    }, intervalMs)
    return () => clearInterval(id)
  }, [zones, intervalMs, setCrowd])
}