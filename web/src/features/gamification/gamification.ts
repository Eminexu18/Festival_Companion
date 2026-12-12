
import type { Player, Challenge, CrowdState, ShopItem } from '@shared/types'

// Acordă XP și monede și actualizează nivelul
export function awardXp(player: Player, event: Challenge): Player {
  if (player.completedIds.includes(event.id)) {
    return player
  }

  const xp = player.xp + event.xp
  const coins = (player.coins ?? 0) + (event.coins ?? event.xp)

  return {
    ...player,
    xp,
    coins,
    level: Math.floor(xp / 100) + 1,
    completedIds: [...player.completedIds, event.id],
  }
}

// Cumpără un premiu folosind monede
export function purchase(
  player: Player,
  item: ShopItem
): { ok: true; player: Player } | { ok: false; reason: string } {
  const coins = player.coins ?? 0
  const purchasedIds = player.purchasedIds ?? []

  if (purchasedIds.includes(item.id)) {
    return {
      ok: false,
      reason: 'Ai cumpărat deja acest premiu.',
    }
  }

  if (coins < item.cost) {
    return {
      ok: false,
      reason: 'Nu ai suficiente monede.',
    }
  }

  return {
    ok: true,
    player: {
      ...player,
      coins: coins - item.cost,
      purchasedIds: [...purchasedIds, item.id],
    },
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

    if (!zoneId) {
      return !challenge.dynamic
    }

    if (crowd.blocked.includes(zoneId)) {
      return false
    }

    const level = crowd.levels[zoneId]

    if (challenge.dynamic) {
      return level !== undefined && level < 0.3
    }

    return level === undefined || level < 0.8
  })
}
