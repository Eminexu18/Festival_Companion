
import { useState } from 'react'
import type { Player, Challenge, CrowdState, ShopItem } from '@shared/types'
import {
  awardXp,
  rankPlayers,
  activeChallenges,
} from '../features/gamification'
import { ShopView } from '../features/shop'
import shopData from '../../../data/shop.json'

const items: ShopItem[] = shopData

export default function DevC() {
  const [player, setPlayer] = useState<Player>({
    id: 'p1',
    name: 'Festival Fan',
    xp: 80,
    level: 1,
    completedIds: [],
    genres: [],
    coins: 100,
    purchasedIds: [],
  })

  const challenge: Challenge = {
    id: 'c1',
    title: 'Explorează festivalul',
    description: 'Vizitează o zonă liberă',
    type: 'visit_zone',
    zoneId: 'z1',
    xp: 50,
    coins: 50,
    dynamic: true,
  }

  const crowd: CrowdState = {
    levels: { z1: 0.2 },
    blocked: [],
  }

  const updatedPlayer = awardXp(player, challenge)
  const repeatedPlayer = awardXp(updatedPlayer, challenge)

  const ranking = rankPlayers([
    player,
    { ...player, id: 'p2', name: 'Explorer', xp: 200 },
  ])

  const active = activeChallenges(crowd, [challenge])

  return (
    <div className="min-h-screen space-y-5 bg-slate-950 p-4 text-white">
      <h1 className="text-2xl font-bold">
        Test Gamification & Shop
      </h1>

      <div className="space-y-2 rounded-xl bg-slate-800 p-4">
        <h2 className="text-xl font-bold">
          Test provocări
        </h2>

        <p>XP actual: {player.xp}</p>
        <p>Nivel actual: {player.level}</p>
        <p>Monede actuale: {player.coins ?? 0}</p>

        <button
          type="button"
          onClick={() =>
            setPlayer((previous) => awardXp(previous, challenge))
          }
          disabled={player.completedIds.includes(challenge.id)}
          className="rounded-lg bg-violet-600 px-4 py-2 text-white disabled:bg-slate-600"
        >
          {player.completedIds.includes(challenge.id)
            ? 'Provocare finalizată'
            : 'Finalizează provocarea (+50 XP și +50 monede)'}
        </button>

        <p>XP după provocare: {updatedPlayer.xp}</p>
        <p>XP după repetare: {repeatedPlayer.xp}</p>
        <p>Monede după provocare: {updatedPlayer.coins}</p>
        <p>Monede după repetare: {repeatedPlayer.coins}</p>

        <p>Primul în clasament: {ranking[0]?.name}</p>
        <p>Provocări active: {active.length}</p>

        <p>
          Provocări în zonă aglomerată: {
            activeChallenges(
              { levels: { z1: 0.9 }, blocked: [] },
              [challenge]
            ).length
          }
        </p>

        <p>
          Provocări în zonă blocată: {
            activeChallenges(
              { levels: { z1: 0.2 }, blocked: ['z1'] },
              [challenge]
            ).length
          }
        </p>
      </div>

      <ShopView
        items={items}
        player={player}
        onPlayerChange={setPlayer}
      />
    </div>
  )
}
