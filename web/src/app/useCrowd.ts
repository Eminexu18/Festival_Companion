import { useEffect } from 'react'
import type { Zone } from '@shared/types'
import { createInitialCrowd, stepCrowd } from '@shared/simulation'
import { useAppStore } from './store'

// Atenție: "zones" trebuie să fie o referință stabilă (constantă din modul, nu creată la fiecare randare).
export function useCrowdSimulation(zones: Zone[], intervalMs = 3000) {
  const setCrowd = useAppStore((s) => s.setCrowd)

  useEffect(() => {
    if (zones.length === 0) return
    setCrowd(createInitialCrowd(zones))
    let tick = 0
    const id = setInterval(() => {
      tick += 1
      setCrowd(stepCrowd(useAppStore.getState().crowd, zones, tick))
    }, intervalMs)
    return () => clearInterval(id)
  }, [zones, intervalMs, setCrowd])
}