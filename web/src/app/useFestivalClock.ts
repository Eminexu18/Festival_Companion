import { useEffect } from 'react'
import { FESTIVAL_MIN_PER_REAL_MIN } from '@shared/forecast'
import { useAppStore } from './store'

const TICK_MS = 2000
// 30 de minute de festival pe minut real = 1 minut de festival la fiecare 2 secunde.
const STEP = (FESTIVAL_MIN_PER_REAL_MIN * TICK_MS) / 60000

export function useFestivalClock() {
  const running = useAppStore((s) => s.clockRunning)
  useEffect(() => {
    if (!running) return undefined
    const id = window.setInterval(() => useAppStore.getState().advanceClock(STEP), TICK_MS)
    return () => window.clearInterval(id)
  }, [running])
}