import type { Player, Challenge, CrowdState } from '@shared/types'
import {
  awardXp,
  rankPlayers,
  activeChallenges,
} from '../features/gamification'

export default function DevC() {
  const player: Player = {
    id: 'p1',
    name: 'Festival Fan',
    xp: 80,
    level: 1,
    completedIds: [],
    genres: [],
  }

  const challenge: Challenge = {
    id: 'c1',
    title: 'Explorează festivalul',
    description: 'Vizitează o zonă liberă',
    type: 'visit_zone',
    zoneId: 'z1',
    xp: 50,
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
    <div className="p-4 space-y-3">
      <h1 className="text-2xl font-bold">
        Test Gamification
      </h1>

      <p>XP inițial: {player.xp}</p>
      <p>XP după provocare: {updatedPlayer.xp}</p>
      <p>Nivel nou: {updatedPlayer.level}</p>
      <p>XP după repetare: {repeatedPlayer.xp}</p>
      <p>Primul în clasament: {ranking[0]?.name}</p>
      <p>Provocări active: {active.length}</p>
      <p>Provocări în zonă aglomerată: {
  activeChallenges(
    { levels: { z1: 0.9 }, blocked: [] },
    [challenge]
  ).length
}</p>

<p>Provocări în zonă blocată: {
  activeChallenges(
    { levels: { z1: 0.2 }, blocked: ['z1'] },
    [challenge]
  ).length
}</p>
    </div>
  )
}