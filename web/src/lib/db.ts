import { getApp, getApps } from 'firebase/app'
import { doc, getDoc, getFirestore, setDoc } from 'firebase/firestore'
import type { Firestore } from 'firebase/firestore'
import type { Player } from '@shared/types'
import './firebase' // asigură că aplicația Firebase a fost inițializată (de codul lui B)

function getDb(): Firestore | null {
  return getApps().length > 0 ? getFirestore(getApp()) : null
}

// Tot ce aparține contului și urmează utilizatorul pe orice dispozitiv.
export interface Settings {
  name: string
  zone: string | null
  share: boolean
  friends: string[]
  redeemed: string[]
  raffleEmail: string | null
}

export interface CloudProfile {
  player: Player | null
  settings: Settings | null
  updatedAt: number
}

const isPlayer = (v: unknown): v is Player => {
  const p = v as Partial<Player> | null
  return (
    !!p &&
    typeof p.xp === 'number' &&
    typeof p.level === 'number' &&
    Array.isArray(p.completedIds) &&
    Array.isArray(p.genres)
  )
}

const strArr = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []

function toSettings(v: unknown): Settings | null {
  const s = v as Partial<Settings> | null
  if (!s || typeof s !== 'object') return null
  return {
    name: typeof s.name === 'string' ? s.name : '',
    zone: typeof s.zone === 'string' && s.zone ? s.zone : null,
    share: s.share === true,
    friends: strArr(s.friends),
    redeemed: strArr(s.redeemed),
    raffleEmail: typeof s.raffleEmail === 'string' && s.raffleEmail ? s.raffleEmail : null,
  }
}

export async function loadCloudProfile(uid: string): Promise<CloudProfile | null> {
  const db = getDb()
  if (!db) return null
  const snap = await getDoc(doc(db, 'users', uid))
  if (!snap.exists()) return null
  const d = snap.data() as { player?: unknown; settings?: unknown; updatedAt?: unknown }
  return {
    player: isPlayer(d.player) ? d.player : null,
    settings: toSettings(d.settings),
    updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : 0,
  }
}

export async function saveCloudProfile(
  uid: string,
  player: Player,
  settings: Settings,
  updatedAt: number,
): Promise<void> {
  const db = getDb()
  if (!db) return
  // Firestore nu acceptă valori undefined, deci le scoatem înainte de scriere.
  const clean = JSON.parse(JSON.stringify({ player, settings, updatedAt })) as {
    player: Player
    settings: Settings
    updatedAt: number
  }
  await setDoc(doc(db, 'users', uid), clean, { merge: true })
}