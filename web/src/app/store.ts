import { create } from 'zustand'
import type { CrowdState, Player, ProfileState, ZoneId } from '@shared/types'
import { FESTIVAL_END, FESTIVAL_START } from '@shared/forecast'
import type { FestivalNotification } from '../features/notifications'
import { saveZone } from './identity'

export const initialPlayer: Player = {
  id: 'me',
  name: 'Tu',
  xp: 0,
  level: 1,
  completedIds: [],
  genres: [],
}

export type ProgramTab = 'recomandari' | 'program' | 'alarme'

interface AppState {
  crowd: CrowdState
  player: Player
  notifications: FestivalNotification[]
  simPaused: boolean
  routeFrom: ZoneId
  routeTo: ZoneId
  connected: boolean
  myZone: ZoneId | null
  programTab: ProgramTab
  alarmLead: number
  profile: ProfileState | null
  mapTarget: { zoneId: ZoneId; n: number } | null
  festivalClock: number // ora festivalului, în minute din zi
  clockRunning: boolean
  lastServerAt: number | null // ultima actualizare primită de la server (ms)
  setCrowd: (crowd: CrowdState) => void
  setPlayer: (player: Player) => void
  pushNotification: (n: FestivalNotification) => void
  dismissNotification: (id: string) => void
  setSimPaused: (paused: boolean) => void
  setRoute: (from: ZoneId, to: ZoneId) => void
  setConnected: (connected: boolean) => void
  setMyZone: (zone: ZoneId | null) => void
  setProgramTab: (tab: ProgramTab) => void
  setAlarmLead: (minutes: number) => void
  setProfile: (profile: ProfileState | null) => void
  setMapTarget: (t: { zoneId: ZoneId; n: number } | null) => void
  setFestivalClock: (minutes: number) => void
  setClockRunning: (running: boolean) => void
  advanceClock: (delta: number) => void
  setLastServerAt: (t: number | null) => void
}

export const useAppStore = create<AppState>()((set) => ({
  crowd: { levels: {}, blocked: [] },
  player: initialPlayer,
  notifications: [],
  simPaused: false,
  routeFrom: 'entrance',
  routeTo: 'electro-arena',
  connected: false,
  myZone: null,
  programTab: 'recomandari',
  alarmLead: 15,
  profile: null,
  mapTarget: null,
  festivalClock: FESTIVAL_START,
  clockRunning: true,
  lastServerAt: null,
  setCrowd: (crowd) => set({ crowd }),
  setPlayer: (player) => set({ player }),
  // Fără duplicate: aceeași notificare (același id) nu se adaugă de două ori.
  pushNotification: (n) =>
    set((s) => (s.notifications.some((x) => x.id === n.id) ? s : { notifications: [...s.notifications, n] })),
  dismissNotification: (id) =>
    set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) })),
  setSimPaused: (simPaused) => set({ simPaused }),
  setRoute: (routeFrom, routeTo) => set({ routeFrom, routeTo }),
  setConnected: (connected) => set({ connected }),
  setMyZone: (myZone) => {
    saveZone(myZone)
    set({ myZone })
  },
  setProgramTab: (programTab) => set({ programTab }),
  setAlarmLead: (alarmLead) => set({ alarmLead }),
  setProfile: (profile) => set({ profile }),
  setMapTarget: (mapTarget) => set({ mapTarget }),
  setFestivalClock: (festivalClock) => set({ festivalClock }),
  setClockRunning: (clockRunning) => set({ clockRunning }),
  setLastServerAt: (lastServerAt) => set({ lastServerAt }),
  // La 24:00 ceasul reîncepe de la 14:00.
  advanceClock: (delta) =>
    set((s) => {
      const next = s.festivalClock + delta
      return { festivalClock: next >= FESTIVAL_END ? FESTIVAL_START : next }
    }),
}))