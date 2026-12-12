export type PrizeKind = 'none' | 'xp' | 'coins' | 'voucher'

export interface Prize {
  id: string
  label: string // textul complet, afișat la rezultat
  short: string // textul scurt de pe felie
  kind: PrizeKind
  amount?: number
  chance: number // procente; suma = 100
  color: string
}

// Ordinea de aici = ordinea feliilor pe roată (în sensul acelor de ceasornic, de sus).
export const PRIZES: Prize[] = [
  { id: 'none', label: 'Mai încearcă mâine', short: 'Mâine', kind: 'none', chance: 30, color: '#1e293b' },
  { id: 'xp50', label: '+50 XP', short: '+50 XP', kind: 'xp', amount: 50, chance: 25, color: '#065f46' },
  { id: 'coins100', label: '+100 Festival Coins', short: '+100 Coins', kind: 'coins', amount: 100, chance: 20, color: '#334155' },
  { id: 'drink', label: 'Apă / Răcoritoare gratis', short: 'Băutură', kind: 'voucher', chance: 10, color: '#047857' },
  { id: 'food15', label: '−15% la Food Court', short: '−15% Food', kind: 'voucher', chance: 10, color: '#475569' },
  { id: 'charge', label: 'Încărcare telefon gratis (30 min)', short: 'Încărcare', kind: 'voucher', chance: 5, color: '#10b981' },
]

export function pickPrize(): Prize {
  const total = PRIZES.reduce((s, p) => s + p.chance, 0)
  let r = Math.random() * total
  for (const p of PRIZES) {
    r -= p.chance
    if (r < 0) return p
  }
  return PRIZES[0]
}

// Ziua se schimbă la miezul nopții, ora României (UTC+2).
// Trebuie să fie IDENTIC cu dayOf() din firestore.rules.
const DAY = 86_400_000
const OFFSET = 2 * 3_600_000
export const dayIndex = (ms: number) => Math.floor((ms + OFFSET) / DAY)
export const nextResetMs = (now: number) => (dayIndex(now) + 1) * DAY - OFFSET

export function voucherCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(6))
  return 'FC-' + Array.from(bytes, (b) => chars[b % chars.length]).join('')
}
