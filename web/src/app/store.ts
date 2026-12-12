import { create } from 'zustand'
import type { AppNotification, CrowdState, Player, ZoneId } from '@shared/types'

export const initialPlayer: Player = {
  id: 'me',
  name: 'Tu',
  xp: 0,
  level: 1,
  completedIds: [],
  genres: [],
}

interface AppState {
  crowd: CrowdState
  player: Player
  notifications: AppNotification[]
  simPaused: boolean
  routeFrom: ZoneId
  routeTo: ZoneId
  connected: boolean
  myZone: ZoneId | null
  setCrowd: (crowd: CrowdState) => void
  setPlayer: (player: Player) => void
  pushNotification: (n: AppNotification) => void
  dismissNotification: (id: string) => void
  setSimPaused: (paused: boolean) => void
  setRoute: (from: ZoneId, to: ZoneId) => void
  setConnected: (connected: boolean) => void
  setMyZone: (zone: ZoneId | null) => void
}

export const useAppStore = create<AppState>()((set) => ({
  crowd: { levels: {}, blocked: [] },
  player: initialPlayer,
  notifications: [],
  simPaused: false,
  routeFrom: 'poarta',
  routeTo: 'dealul-ecoului',
  connected: false,
  myZone: null,
  setCrowd: (crowd) => set({ crowd }),
  setPlayer: (player) => set({ player }),
  pushNotification: (n) => set((s) => ({ notifications: [...s.notifications, n] })),
  dismissNotification: (id) =>
    set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) })),
  setSimPaused: (simPaused) => set({ simPaused }),
  setRoute: (routeFrom, routeTo) => set({ routeFrom, routeTo }),
  setConnected: (connected) => set({ connected }),
  setMyZone: (myZone) => set({ myZone }),
}))