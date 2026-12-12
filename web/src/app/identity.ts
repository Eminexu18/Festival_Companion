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

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const generateCode = () =>
  Array.from({ length: 6 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('')

export function getMyCode(): string {
  let c = read('fc_code')
  if (!c) {
    c = generateCode()
    write('fc_code', c)
  }
  return c
}
export const getMyName = () => read('fc_name') ?? 'Tu'
export const setMyName = (n: string) => write('fc_name', n)
export const getShare = () => read('fc_share') === '1'
export const setShare = (v: boolean) => write('fc_share', v ? '1' : '0')

export function getSavedFriends(): string[] {
  try {
    const v: unknown = JSON.parse(read('fc_friends') ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}
export const saveFriends = (list: string[]) => write('fc_friends', JSON.stringify(list))

// Zona aleasă rămâne după reîncărcare.
export const getSavedZone = () => read('fc_zone') || null
export const saveZone = (z: string | null) => write('fc_zone', z ?? '')