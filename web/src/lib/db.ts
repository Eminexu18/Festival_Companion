import { getApp, getApps } from 'firebase/app'
import { doc, getDoc, getFirestore, setDoc } from 'firebase/firestore'
import type { Firestore } from 'firebase/firestore'
import type { Player } from '@shared/types'
import './firebase' // asigură că aplicația Firebase a fost inițializată (de codul lui B)

// Firestore se ia de la aplicația deja inițializată; fără configurare Firebase întoarce null.
function getDb(): Firestore | null {
  return getApps().length > 0 ? getFirestore(getApp()) : null
}

export interface CloudProfile {
  player: Player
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

export async function loadCloudProfile(uid: string): Promise<CloudProfile | null> {
  const db = getDb()
  if (!db) return null
  const snap = await getDoc(doc(db, 'users', uid))
  if (!snap.exists()) return null
  const d = snap.data() as { player?: unknown; updatedAt?: unknown }
  if (!isPlayer(d.player)) return null
  return { player: d.player, updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : 0 }
}

export async function saveCloudProfile(uid: string, player: Player, updatedAt: number): Promise<void> {
  const db = getDb()
  if (!db) return
  // Firestore nu acceptă valori undefined, deci le scoatem înainte de scriere.
  const clean = JSON.parse(JSON.stringify(player)) as Player
  await setDoc(doc(db, 'users', uid), { player: clean, updatedAt }, { merge: true })
}