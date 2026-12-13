import { useEffect } from 'react'
import { FESTIVAL_MIN_PER_REAL_MIN } from '@shared/forecast'
import { useAppStore } from './store'

const TICK_MS = 2000
const STEP = (FESTIVAL_MIN_PER_REAL_MIN * TICK_MS) / 60000

// Ceasul local merge doar fără server; cu server conectat ceasul vine din clock:update.
export function useFestivalClock() {
  const running = useAppStore((s) => s.clockRunning)
  useEffect(() => {
    if (!running) return undefined
    const id = window.setInterval(() => {
      const s = useAppStore.getState()
      if (!s.connected) s.advanceClock(STEP)
    }, TICK_MS)
    return () => window.clearInterval(id)
  }, [running])
}