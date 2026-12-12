
import type { Challenge, Player } from '@shared/types'
import { useAppStore } from '../store'
import {
  awardXp,
  rankPlayers,
  activeChallenges,
} from '../../features/gamification'
import challengeData from '../../../../data/challenges.json'

const challenges: Challenge[] = challengeData

const demoPlayers: Player[] = [
  {
    id: 'p1',
    name: 'Festival King',
    xp: 250,
    level: 3,
    completedIds: [],
    genres: [],
  },
  {
    id: 'p2',
    name: 'Explorer',
    xp: 180,
    level: 2,
    completedIds: [],
    genres: [],
  },
  {
    id: 'p3',
    name: 'Music Lover',
    xp: 90,
    level: 1,
    completedIds: [],
    genres: [],
  },
]

export default function ChallengesScreen() {
  const player = useAppStore((s) => s.player)
  const crowd = useAppStore((s) => s.crowd)
  const setPlayer = useAppStore((s) => s.setPlayer)

  const active = activeChallenges(crowd, challenges)
  const ranking = rankPlayers([...demoPlayers, player])
  const progress = player.xp % 100

  function completeChallenge(challenge: Challenge) {
    if (!active.some((c) => c.id === challenge.id)) return
    setPlayer(awardXp(player, challenge))
  }

  return (
    <section className="p-4 space-y-6">
      <h1 className="text-2xl font-bold">
        Festival Challenges
      </h1>

      <div className="rounded-2xl bg-slate-800 p-5 text-white">
        <p className="text-sm text-slate-300">
          Progresul tău
        </p>

        <div className="flex justify-between mt-2">
          <h2 className="text-xl font-bold">
            Nivel {player.level}
          </h2>
          <span className="text-yellow-400 font-bold">
            {player.xp} XP
          </span>
        </div>

        <div className="h-3 bg-slate-600 rounded-full mt-4">
          <div
            className="h-3 bg-violet-500 rounded-full"
            style={{ width: `${progress}%` }}
          />
        </div>

        <p className="text-sm mt-2">
          {100 - progress} XP până la următorul nivel
        </p>
      </div>

      <h2 className="text-xl font-bold">
        Provocări
      </h2>

      <div className="grid gap-3">
        {challenges.map((challenge) => {
          const completed = player.completedIds.includes(
            challenge.id
          )

          const available = active.some(
            (c) => c.id === challenge.id
          )

          return (
            <article
              key={challenge.id}
              className="rounded-xl border border-slate-600 bg-slate-800 p-4 text-white"
            >
              <div className="flex justify-between gap-3">
                <h3 className="font-bold">
                  {challenge.title}
                </h3>
                <span className="text-yellow-400 font-bold">
                  +{challenge.xp} XP
                </span>
              </div>

              <p className="text-sm text-slate-300 mt-2">
                {challenge.description}
              </p>

              <button
                disabled={completed || !available}
                onClick={() => completeChallenge(challenge)}
                className="mt-4 rounded-lg bg-violet-600 px-4 py-2 text-white disabled:opacity-40"
              >
                {completed
                  ? 'Finalizată ✓'
                  : available
                    ? 'Finalizează (demo)'
                    : 'Indisponibilă momentan'}
              </button>
            </article>
          )
        })}
      </div>

      <h2 className="text-xl font-bold">
        Clasament
      </h2>

      <p className="text-sm text-slate-400">
        Clasament demonstrativ
      </p>

      <div className="space-y-2">
        {ranking.map((p, index) => (
          <div
            key={p.id}
            className={`flex justify-between rounded-xl p-4 text-white ${
              p.id === player.id
                ? 'bg-violet-700'
                : 'bg-slate-800'
            }`}
          >
            <span>
              #{index + 1} {p.name}
            </span>
            <span className="font-bold">
              {p.xp} XP
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}
