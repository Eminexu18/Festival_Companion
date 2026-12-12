import type { Point, Poi, PoiType, Zone } from '@shared/types'
import { getMyCode } from './identity'

export interface RewardRule {
  claimAt: PoiType // unde se revendică
  instruction: string
  needsEmail?: boolean // tombola cere un email
}

export const POI_LABEL: Record<PoiType, string> = {
  food: '🍔 Stand de mâncare',
  shop: '🛍️ Magazin',
  toilet: '🚻 Toalete',
  medical: '➕ Punct medical',
  info: 'ℹ️ Punct de informații',
  charging: '🔋 Stație de încărcare',
}

// Regulile pentru fiecare premiu din data/shop.json (cheia = id-ul premiului).
// Ca să schimbi unde se revendică un premiu, modifici doar claimAt.
const RULES: Record<string, RewardRule> = {
  drink: { claimAt: 'food', instruction: 'Arată codul la orice stand de mâncare și primești băutura.' },
  food: { claimAt: 'food', instruction: 'Arată codul la casă înainte să plătești: reducerea se aplică pe loc.' },
  charging: { claimAt: 'charging', instruction: 'Arată codul la stația de încărcare și primești 30 de minute.' },
  photobooth: { claimAt: 'info', instruction: 'Arată codul la punctul de informații și primești fotografia.' },
  bracelet: { claimAt: 'shop', instruction: 'Arată codul la magazin și primești brățara.' },
  raffle: {
    claimAt: 'info',
    instruction: 'Introdu un email ca să fii înscris. Câștigătorii sunt anunțați la punctul de informații.',
    needsEmail: true,
  },
  tshirt: { claimAt: 'shop', instruction: 'Arată codul la magazin și alegi mărimea.' },
  fastpass: { claimAt: 'info', instruction: 'Arată codul la punctul de informații și primești accesul prioritar.' },
}

const FALLBACK: RewardRule = {
  claimAt: 'info',
  instruction: 'Arată codul la punctul de informații.',
}

export const ruleFor = (itemId: string): RewardRule => RULES[itemId] ?? FALLBACK

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

// Cel mai apropiat punct de interes de tipul cerut, pornind de la zona ta (sau de la intrare).
export function nearestPoi(
  type: PoiType,
  pois: Poi[],
  zones: Zone[],
  myZone: string | null,
): { poi: Poi; zoneName: string } | null {
  const start = zones.find((z) => z.id === myZone) ?? zones.find((z) => z.id === 'entrance') ?? zones[0]
  const list = pois.filter((p) => p.type === type)
  if (!start || list.length === 0) return null
  const best = [...list].sort((a, b) => dist(start.center, a.position) - dist(start.center, b.position))[0]
  return { poi: best, zoneName: zones.find((z) => z.id === best.zoneId)?.name ?? best.zoneId }
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

// Codul voucherului: stabil pentru contul tău și premiul respectiv.
export function voucherCode(itemId: string): string {
  const s = `${getMyCode()}:${itemId}`
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  let out = ''
  for (let i = 0; i < 6; i++) {
    out += ALPHABET[h & 31]
    h = (h >>> 5) | ((h & 31) << 27)
  }
  return out
}

export const isValidEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim())

export function maskEmail(e: string): string {
  const [user, domain] = e.split('@')
  if (!user || !domain) return e
  return `${user.slice(0, 1)}***@${domain}`
}