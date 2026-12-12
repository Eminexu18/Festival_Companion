import type { Player } from '@shared/types'

const read = (k: string): string | null => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v)
  } catch {
    /* ignorat: modul privat */
  }
}

// Contul activ: uid-ul Firebase, "guest" (invitat), "demo" (linkul ?demo=1) sau "anon".
let account = 'anon'
let defaultName = 'Tu'

export function setActiveAccount(id: string, name?: string) {
  account = id
  defaultName = name?.trim().slice(0, 20) || 'Tu'
}
export const getActiveAccount = () => account

const key = (k: string) => `fc:${account}:${k}`

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // fără 0, 1, I, O

const randomCode = () =>
  Array.from({ length: 6 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('')

// Același cont dă același cod pe orice dispozitiv (hash determinist din uid).
function codeFromId(id: string): string {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  h ^= h >>> 15
  h = Math.imul(h, 2246822519) >>> 0
  h ^= h >>> 13
  let out = ''
  for (let i = 0; i < 6; i++) {
    out += ALPHABET[h & 31]
    h >>>= 5
  }
  return out
}

const isRealAccount = () => account !== 'anon' && account !== 'guest' && account !== 'demo'

export function getMyCode(): string {
  if (isRealAccount()) return codeFromId(account)
  let c = read(key('code'))
  if (!c) {
    c = randomCode()
    write(key('code'), c)
  }
  return c
}

export const getMyName = () => read(key('name')) ?? defaultName
export const setMyName = (n: string) => write(key('name'), n)
export const getShare = () => read(key('share')) === '1'
export const setShare = (v: boolean) => write(key('share'), v ? '1' : '0')

export function getSavedFriends(): string[] {
  try {
    const v: unknown = JSON.parse(read(key('friends')) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}
export const saveFriends = (list: string[]) => write(key('friends'), JSON.stringify(list))

// Zona aleasă rămâne după reîncărcare.
export const getSavedZone = () => read(key('zone')) || null
export const saveZone = (z: string | null) => write(key('zone'), z ?? '')

// Progresul jucătorului (XP, monede, provocări, premii) se păstrează pe cont, cu ora ultimei modificări.
export function loadPlayer(): Player | null {
  try {
    const v = JSON.parse(read(key('player')) ?? 'null') as Partial<Player> | null
    if (
      v &&
      typeof v.xp === 'number' &&
      typeof v.level === 'number' &&
      Array.isArray(v.completedIds) &&
      Array.isArray(v.genres)
    ) {
      return v as Player
    }
  } catch {
    /* date corupte: pornim curat */
  }
  return null
}
export function savePlayer(p: Player) {
  write(key('player'), JSON.stringify(p))
  write(key('player_at'), String(Date.now()))
}
export const getPlayerTime = (): number => Number(read(key('player_at')) ?? 0) || 0

// Premii: ce a fost revendicat și emailul pentru tombolă (rămân pe dispozitiv, separat pe cont).
export function getRedeemed(): string[] {
  try {
    const v: unknown = JSON.parse(read(key('redeemed')) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}
export const saveRedeemed = (list: string[]) => write(key('redeemed'), JSON.stringify(list))
export const getRaffleEmail = () => read(key('raffle_email'))
export const saveRaffleEmail = (e: string) => write(key('raffle_email'), e)