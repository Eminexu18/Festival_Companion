import { useState } from 'react'
import type { Challenge, Player, ShopItem } from '@shared/types'
import { useAppStore } from '../store'
import {
  rankPlayers,
  activeChallenges,
} from '../../features/gamification'
import { ShopView } from '../../features/shop'
import SponsorBadge from '../SponsorBadge'
import WheelScreen from './WheelScreen'
import challengeData from '../../../../data/challenges.json'
import shopData from '../../../../data/shop.json'

const challenges: Challenge[] = challengeData
const shopItems: ShopItem[] = shopData

const demoPlayers: Player[] = [
  { id: 'p1', name: 'Festival King', xp: 250, level: 3, completedIds: [], genres: [] },
  { id: 'p2', name: 'Explorer', xp: 180, level: 2, completedIds: [], genres: [] },
  { id: 'p3', name: 'Music Lover', xp: 90, level: 1, completedIds: [], genres: [] },
]

type View = 'provocari' | 'shop' | 'roata'

const closeBtn =
  'flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-xl text-slate-100 hover:bg-slate-700'

export default function ChallengesScreen() {
  const [view, setView] = useState<View>('provocari')

  const player = useAppStore((s) => s.player)
  const crowd = useAppStore((s) => s.crowd)
  const setPlayer = useAppStore((s) => s.setPlayer)
  const pushNotification = useAppStore((s) => s.pushNotification)

  // La o cumpărare nouă, anunță unde se revendică premiul.
  const handlePlayerChange = (p: Player) => {
    const before = player.purchasedIds ?? []
    const bought = (p.purchasedIds ?? []).find((id) => !before.includes(id))
    setPlayer(p)
    if (!bought) return
    const item = shopItems.find((i) => i.id === bought)
    const d = new Date()
    pushNotification({
      id: `bought-${bought}`,
      kind: 'info',
      title: '🎁 Premiu cumpărat',
      text: `${item?.name ?? 'Premiul'}: îl revendici din Profil → Premiile mele.`,
      at: d.getHours() * 60 + d.getMinutes(),
    })
  }

  if (view === 'shop') {
    return (
      <section className="space-y-3 p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Shop</h1>
          <button
            type="button"
            aria-label="Înapoi la provocări"
            onClick={() => setView('provocari')}
            className={closeBtn}
          >
            ✕
          </button>
        </div>

        <ShopView items={shopItems} player={player} onPlayerChange={handlePlayerChange} />
      </section>
    )
  }

  if (view === 'roata') {
    return (
      <section className="space-y-3 p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">🎡 Roata norocului</h1>
          <button
            type="button"
            aria-label="Înapoi la provocări"
            onClick={() => setView('provocari')}
            className={closeBtn}
          >
            ✕
          </button>
        </div>

        <WheelScreen />
      </section>
    )
  }

  const active = activeChallenges(crowd, challenges)
  const ranking = rankPlayers([...demoPlayers, player])
  const progress = player.xp % 100

  return (
    <section className="space-y-6 p-4">
      <div className="space-y-3">
        <h1 className="text-2xl font-bold">Festival Challenges</h1>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setView('shop')}
            className="rounded-full bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"
          >
            🎁 Shop · 🪙 {player.coins ?? 0}
          </button>
          <button
            type="button"
            onClick={() => setView('roata')}
            className="rounded-full bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400"
          >
            🎡 Roata norocului
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-slate-800 p-5 text-white">
        <p className="text-sm text-slate-300">Progresul tău</p>

        <div className="mt-2 flex justify-between">
          <h2 className="text-xl font-bold">Nivel {player.level}</h2>
          <div className="flex items-center gap-3 font-bold">
            <span className="text-yellow-400">{player.xp} XP</span>
            <span className="rounded-full bg-black/40 px-3 py-0.5 text-[#ff93d9]">🪙 {player.coins ?? 0}</span>
          </div>
        </div>

        <div className="mt-4 h-3 rounded-full bg-slate-600">
          <div className="h-3 rounded-full bg-violet-500" style={{ width: `${progress}%` }} />
        </div>

        <p className="mt-2 text-sm">{100 - progress} XP până la următorul nivel</p>
      </div>

      <div className="rounded-xl border border-emerald-700 bg-emerald-950/40 p-4">
        <h2 className="font-bold text-emerald-400">📍 Colectare automată</h2>

        <p className="mt-2 text-sm text-slate-300">
          Explorează festivalul și rămâi în zona provocării timp de 10 secunde. Recompensele se colectează automat, iar
          tu vei primi o notificare.
        </p>
      </div>

      <h2 className="text-xl font-bold">Provocări</h2>

      <div className="grid gap-3">
        {challenges.map((challenge) => {
          const completed = player.completedIds.includes(challenge.id)
          const available = active.some((c) => c.id === challenge.id)

          return (
            <article
              key={challenge.id}
              className={`rounded-xl border p-4 text-white ${
                completed ? 'border-emerald-600 bg-emerald-950/40' : 'border-slate-600 bg-slate-800'
              }`}
            >
              <div className="flex justify-between gap-3">
                <h3 className="font-bold">
                  {challenge.dynamic ? '⚡ ' : ''}
                  {challenge.title}
                </h3>

                <span className="shrink-0 text-right font-bold">
                  <span className="block text-yellow-400">+{challenge.xp} XP</span>
                  <span className="block text-[#ff93d9]">+{challenge.coins ?? challenge.xp} 🪙</span>
                </span>
              </div>

              {challenge.sponsor && (
                <div className="mt-2">
                  <SponsorBadge name={challenge.sponsor} />
                </div>
              )}

              <p className="mt-2 text-sm text-slate-300">{challenge.description}</p>

              <div
                className={`mt-4 rounded-lg px-4 py-3 text-sm font-semibold ${
                  completed
                    ? 'bg-emerald-900 text-emerald-300'
                    : available
                      ? 'bg-slate-700 text-slate-200'
                      : 'bg-red-900/40 text-red-300'
                }`}
              >
                {completed
                  ? '✅ Provocare finalizată automat'
                  : available
                    ? '📍 Ajungi în zonă și rămâi 10 secunde pentru a colecta recompensa'
                    : '🚫 Indisponibilă momentan'}
              </div>
            </article>
          )
        })}
      </div>

      <h2 className="text-xl font-bold">Clasament</h2>

      <p className="text-sm text-slate-400">Clasament demonstrativ</p>

      <div className="space-y-2">
        {ranking.map((p, index) => (
          <div
            key={p.id}
            className={`flex justify-between rounded-xl p-4 text-white ${
              p.id === player.id ? 'bg-violet-700' : 'bg-slate-800'
            }`}
          >
            <span>
              #{index + 1} {p.name}
            </span>

            <span className="font-bold">{p.xp} XP</span>
          </div>
        ))}
      </div>
    </section>
  )
}