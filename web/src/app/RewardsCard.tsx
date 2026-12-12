import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Poi, ShopItem } from '@shared/types'
import shopData from '../../../data/shop.json'
import poisData from '../../../data/pois.json'
import { useAppStore } from './store'
import { zones } from './zones'
import { getRaffleEmail, getRedeemed, saveRaffleEmail, saveRedeemed } from './identity'
import { POI_LABEL, isValidEmail, maskEmail, nearestPoi, ruleFor, voucherCode } from './rewards'

const shopItems = shopData as ShopItem[]
const pois = poisData as Poi[]

const card = 'rounded-xl bg-slate-900 p-4'
const btn = 'rounded-lg bg-slate-700 px-3 py-2 text-sm text-slate-100 hover:bg-slate-600 disabled:opacity-40'

export default function RewardsCard() {
  const navigate = useNavigate()
  const player = useAppStore((s) => s.player)
  const myZone = useAppStore((s) => s.myZone)
  const setMapTarget = useAppStore((s) => s.setMapTarget)

  const [open, setOpen] = useState<string | null>(null)
  const [redeemed, setRedeemed] = useState<string[]>(getRedeemed)
  const [raffleEmail, setRaffleEmail] = useState<string | null>(getRaffleEmail)
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')

  const mine = (player.purchasedIds ?? [])
    .map((id) => shopItems.find((i) => i.id === id))
    .filter((i): i is ShopItem => !!i)

  const markRedeemed = (id: string) => {
    const next = redeemed.includes(id) ? redeemed : [...redeemed, id]
    setRedeemed(next)
    saveRedeemed(next)
  }

  const enterRaffle = (id: string) => {
    const e = email.trim()
    if (!isValidEmail(e)) {
      setError('Introdu o adresă de email validă.')
      return
    }
    setError('')
    saveRaffleEmail(e)
    setRaffleEmail(e)
    markRedeemed(id)
    setEmail('')
  }

  const goTo = (zoneId: string) => {
    setMapTarget({ zoneId, n: Date.now() })
    navigate('/')
  }

  return (
    <div className={card}>
      <h2 className="font-semibold">🏆 Premiile mele ({mine.length})</h2>

      {mine.length === 0 ? (
        <p className="mt-2 text-sm text-slate-400">
          Nu ai cumpărat încă niciun premiu. Câștigă monede din provocări și cumpără din Shop.
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {mine.map((item) => {
            const rule = ruleFor(item.id)
            const done = redeemed.includes(item.id)
            const found = nearestPoi(rule.claimAt, pois, zones, myZone)
            const isOpen = open === item.id

            return (
              <li key={item.id} className="rounded-lg bg-slate-800 p-3 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-white">{item.name}</div>
                    <div className="text-slate-400">{item.description}</div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${
                      done ? 'bg-slate-600 text-slate-200' : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {done ? (rule.needsEmail ? 'Înscris ✓' : 'Revendicat ✓') : 'Disponibil'}
                  </span>
                </div>

                <p className="mt-2 text-slate-300">
                  Se revendică la: <b>{POI_LABEL[rule.claimAt]}</b>
                  {found && (
                    <span className="text-slate-400">
                      {' '}
                      · cel mai apropiat: {found.poi.name} ({found.zoneName})
                    </span>
                  )}
                </p>

                <div className="mt-2 flex flex-wrap gap-2">
                  {found && (
                    <button className={btn} onClick={() => goTo(found.poi.zoneId)}>
                      ➜ Du-mă acolo
                    </button>
                  )}
                  {!done && (
                    <button
                      className="rounded-lg bg-emerald-500 px-3 py-2 text-sm font-semibold text-slate-950"
                      onClick={() => {
                        setError('')
                        setOpen(isOpen ? null : item.id)
                      }}
                    >
                      {isOpen ? 'Ascunde' : rule.needsEmail ? 'Înscrie-te' : 'Folosește premiul'}
                    </button>
                  )}
                </div>

                {isOpen && !done && (
                  <div className="mt-3 rounded-lg border border-slate-600 bg-slate-900 p-3">
                    <div className="text-xs text-slate-400">Codul tău de voucher</div>
                    <div className="mt-1 font-mono text-3xl font-bold tracking-widest text-white">
                      {voucherCode(item.id)}
                    </div>
                    <p className="mt-2 text-slate-300">{rule.instruction}</p>

                    {rule.needsEmail ? (
                      <div className="mt-3 space-y-2">
                        <input
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          placeholder="Emailul tău pentru tombolă"
                          className="w-full rounded bg-slate-800 p-2 text-slate-100"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                        />
                        {error && <p className="text-xs text-amber-300">{error}</p>}
                        <button
                          className="w-full rounded-lg bg-emerald-500 px-3 py-2 text-sm font-semibold text-slate-950"
                          onClick={() => enterRaffle(item.id)}
                        >
                          Înscrie-mă la tombolă
                        </button>
                        <p className="text-[11px] text-slate-500">
                          Emailul rămâne pe acest dispozitiv: aplicația demo nu îl trimite nicăieri.
                        </p>
                      </div>
                    ) : (
                      <button
                        className="mt-3 w-full rounded-lg bg-emerald-500 px-3 py-2 text-sm font-semibold text-slate-950"
                        onClick={() => markRedeemed(item.id)}
                      >
                        Am primit premiul
                      </button>
                    )}
                  </div>
                )}

                {done && rule.needsEmail && raffleEmail && (
                  <p className="mt-2 text-xs text-slate-400">
                    Înscris cu {maskEmail(raffleEmail)} · bilet {voucherCode(item.id)}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <p className="mt-3 text-[11px] text-slate-500">
        La un festival real, personalul validează codul de pe telefonul tău. Aici „Am primit premiul" e un pas de demo.
      </p>
    </div>
  )
}