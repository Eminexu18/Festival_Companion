import type { Player, Challenge, CrowdState } from '@shared/types'

// Acordă XP și actualizează nivelul jucătorului
export function awardXp(player: Player, event: Challenge): Player {
  // Previne punctarea repetată
  if (player.completedIds.includes(event.id)) {
    return player
  }

  const xp = player.xp + event.xp

  return {
    ...player,
    xp,
    level: Math.floor(xp / 100) + 1,
    completedIds: [...player.completedIds, event.id],
  }
}

// Ordonează jucătorii descrescător după XP
export function rankPlayers(players: Player[]): Player[] {
  return [...players].sort((a, b) => b.xp - a.xp)
}

// Selectează provocările disponibile
export function activeChallenges(
  crowd: CrowdState,
  challenges: Challenge[]
): Challenge[] {
  return challenges.filter((challenge) => {
    const zoneId = challenge.zoneId

    if (zoneId && crowd.blocked.includes(zoneId)) {
      return false
    }

    if (!challenge.dynamic) {
      return true
    }

    if (!zoneId) {
      return false
    }

    const level = crowd.levels[zoneId]

    return level !== undefined && level < 0.3
  })
}