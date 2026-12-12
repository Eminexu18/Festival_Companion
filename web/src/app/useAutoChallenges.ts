import { useEffect } from 'react'
import type { Challenge } from '@shared/types'
import { useAppStore } from './store'
import { awardXp, activeChallenges } from '../features/gamification'
import challengeData from '../../../data/challenges.json'

const challenges: Challenge[] = challengeData
const REQUIRED_TIME = 10000

export function useAutoChallenges() {
  const myZone = useAppStore((s) => s.myZone)
  const playerId = useAppStore((s) => s.player.id)

  useEffect(() => {
    if (!myZone) return

    const enteredAt = Date.now()

    const timer = window.setInterval(() => {
      const state = useAppStore.getState()

      if (state.myZone !== myZone) return
      if (state.player.id !== playerId) return
      if (Date.now() - enteredAt < REQUIRED_TIME) return

      const eligible = activeChallenges(
        state.crowd,
        challenges
      ).filter(
        (challenge) =>
          challenge.type === 'visit_zone' &&
          challenge.zoneId === myZone &&
          !state.player.completedIds.includes(challenge.id)
      )

      for (const challenge of eligible) {
        const current = useAppStore.getState()
        const previous = current.player

        if (previous.completedIds.includes(challenge.id)) continue

        const updated = awardXp(previous, challenge)

        if (!updated.completedIds.includes(challenge.id)) continue

        current.setPlayer(updated)

        const earnedXp = updated.xp - previous.xp
        const earnedCoins =
          (updated.coins ?? 0) - (previous.coins ?? 0)

        const now = new Date()

        current.pushNotification({
          id: `reward-${playerId}-${challenge.id}`,
          kind: 'info',
          title: '🏆 Recompensă colectată!',
          text: `${challenge.title}: ai câștigat automat ${earnedXp} XP și ${earnedCoins} monede!`,
          at: now.getHours() * 60 + now.getMinutes(),
        })
      }
    }, 1000)

    return () => window.clearInterval(timer)
  }, [myZone, playerId])
}