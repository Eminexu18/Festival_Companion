import { create } from 'zustand'
import type { AppNotification, CrowdState, Player } from '@shared/types'

interface AppState {
  crowd: CrowdState
  player: Player
  notifications: AppNotification[]
  setCrowd: (crowd: CrowdState) => void
  setPlayer: (player: Player) => void
  pushNotification: (n: AppNotification) => void
  dismissNotification: (id: string) => void
}

export const useAppStore = create<AppState>()((set) => ({
  crowd: { levels: {}, blocked: [] },
  player: { id: 'me', name: 'Tu', xp: 0, level: 1, completedIds: [], genres: [] },
  notifications: [],
  setCrowd: (crowd) => set({ crowd }),
  setPlayer: (player) => set({ player }),
  pushNotification: (n) => set((s) => ({ notifications: [...s.notifications, n] })),
  dismissNotification: (id) =>
    set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) })),
}))