import { useEffect, useState } from 'react'
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  type Timestamp,
} from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { useAuth } from '../../context/AuthContext'
import { dayIndex, pickPrize, voucherCode, type Prize } from './prizes'

export interface Voucher {
  id: string
  prizeId: string
  label: string
  code: string
  createdAt: Date | null
  redeemed: boolean
}

// Date în Firestore:
//   wheel/{uid}               -> { lastSpinAt, lastPrizeId }
//   wheel/{uid}/prizes/{id}   -> { prizeId, label, code, createdAt, redeemed }
export function useDailySpin() {
  const { user } = useAuth()
  const uid = user?.uid
  const [lastSpinAt, setLastSpinAt] = useState<Date | null>(null)
  const [vouchers, setVouchers] = useState<Voucher[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!db || !uid) {
      setLoading(false)
      return
    }
    const unSpin = onSnapshot(
      doc(db, 'wheel', uid),
      (s) => {
        const t = s.data({ serverTimestamps: 'estimate' })?.lastSpinAt as Timestamp | undefined
        setLastSpinAt(t ? t.toDate() : null)
        setLoading(false)
      },
      () => setLoading(false),
    )
    const unPrizes = onSnapshot(
      query(collection(db, 'wheel', uid, 'prizes'), orderBy('createdAt', 'desc')),
      (s) =>
        setVouchers(
          s.docs.map((d) => {
            const v = d.data({ serverTimestamps: 'estimate' })
            return {
              id: d.id,
              prizeId: v.prizeId,
              label: v.label,
              code: v.code,
              createdAt: (v.createdAt as Timestamp | undefined)?.toDate() ?? null,
              redeemed: Boolean(v.redeemed),
            }
          }),
        ),
    )
    return () => {
      unSpin()
      unPrizes()
    }
  }, [uid])

  const isLoggedIn = Boolean(uid && db)
  const canSpin =
    isLoggedIn && !loading && (!lastSpinAt || dayIndex(Date.now()) > dayIndex(lastSpinAt.getTime()))

  // Salvează spinul în Firestore ÎNAINTE de animație: un refresh nu mai dă al doilea spin.
  const spin = async (): Promise<Prize> => {
    const firestore = db
    if (!firestore || !uid) throw new Error('not-logged-in')
    const prize = pickPrize()
    await runTransaction(firestore, async (tx) => {
      const ref = doc(firestore, 'wheel', uid)
      const last = ((await tx.get(ref)).data()?.lastSpinAt as Timestamp | undefined)?.toMillis()
      if (last !== undefined && dayIndex(last) >= dayIndex(Date.now())) throw new Error('already-spun')
      tx.set(ref, { lastSpinAt: serverTimestamp(), lastPrizeId: prize.id })
      if (prize.kind === 'voucher') {
        tx.set(doc(collection(firestore, 'wheel', uid, 'prizes')), {
          prizeId: prize.id,
          label: prize.label,
          code: voucherCode(),
          createdAt: serverTimestamp(),
          redeemed: false,
        })
      }
    })
    return prize
  }

  return { isLoggedIn, canSpin, loading, lastSpinAt, vouchers, spin }
}
