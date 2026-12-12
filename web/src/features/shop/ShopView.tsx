
import type { Player, ShopItem } from '@shared/types'
import { purchase } from '../gamification'

type ShopViewProps = {
  items: ShopItem[]
  player: Player
  onPlayerChange: (p: Player) => void
}

export function ShopView({
  items,
  player,
  onPlayerChange,
}: ShopViewProps) {
  const coins = player.coins ?? 0
  const purchasedIds = player.purchasedIds ?? []

  return (
    <section className="space-y-5 rounded-2xl bg-slate-900 p-5 text-white">
      <div>
        <h1 className="text-2xl font-bold">
          🎁 Festival Rewards
        </h1>
        <p className="mt-2 text-slate-400">
          Transformă monedele câștigate în premii de festival.
        </p>
      </div>

      <div className="rounded-xl bg-slate-800 p-4">
        <p className="text-sm text-slate-400">
          Sold disponibil
        </p>
        <p className="text-3xl font-bold text-yellow-400">
          🪙 {coins} monede
        </p>
        <p className="mt-2 text-sm text-slate-400">
          XP: {player.xp} | Nivel: {player.level}
        </p>
        <p className="text-xs text-slate-400">
          Cumpărăturile nu consumă XP.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {items.map((item) => {
          const purchased = purchasedIds.includes(item.id)
          const affordable = coins >= item.cost
          const disabled = purchased || !affordable

          return (
            <article
              key={item.id}
              className="flex flex-col gap-3 rounded-xl border border-slate-700 bg-slate-800 p-4"
            >
              <h2 className="text-lg font-semibold">
                {item.name}
              </h2>

              <p className="text-sm text-slate-300">
                {item.description}
              </p>

              <p className="font-bold text-yellow-400">
                🪙 {item.cost} monede
              </p>

              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  const result = purchase(player, item)

                  if (result.ok) {
                    onPlayerChange(result.player)
                  }
                }}
                className="mt-auto rounded-lg bg-violet-600 px-4 py-2 font-semibold text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
              >
                {purchased
                  ? '✓ Cumpărat'
                  : !affordable
                    ? 'Monede insuficiente'
                    : 'Cumpără'}
              </button>

              {purchased && (
                <p className="text-sm text-green-400">
                  Premiul a fost revendicat.
                </p>
              )}
            </article>
          )
        })}
      </div>

      <div className="rounded-xl bg-slate-800 p-4">
        <h2 className="font-semibold">
          🏆 Premiile mele ({purchasedIds.length})
        </h2>

        {purchasedIds.length === 0 ? (
          <p className="mt-2 text-sm text-slate-400">
            Nu ai cumpărat încă niciun premiu.
          </p>
        ) : (
          <ul className="mt-2 space-y-2 text-green-400">
            {items
              .filter((item) => purchasedIds.includes(item.id))
              .map((item) => (
                <li key={item.id}>✓ {item.name}</li>
              ))}
          </ul>
        )}
      </div>

      <p className="text-xs text-slate-500">
        Premii fictive — demonstrație Festival Companion.
      </p>
    </section>
  )
}
