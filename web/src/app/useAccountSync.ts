import { useEffect, useMemo } from 'react'
import { useAuth } from '../context/AuthContext'
import { loadCloudProfile, saveCloudProfile } from '../lib/db'
import { socket } from './socket'
import { initialPlayer, useAppStore } from './store'
import {
  applySettings,
  getLocalTime,
  getMyName,
  getSavedZone,
  getSettings,
  loadPlayer,
  onSettingsChange,
  savePlayer,
  setActiveAccount,
} from './identity'
import { isDemo } from './demo'
import { zones } from './zones'

let lastAccount: string | null = null

const validZone = (z: string | null) => (z && zones.some((x) => x.id === z) ? z : null)

// Fiecare cont are profilul lui: progres, nume, zonă, prieteni și cod de prieten.
// Se salvează pe dispozitiv și, pentru conturile reale, în cloud (Firestore: users/{uid}), deci urmează contul.
// Trebuie apelat primul în Layout, ca restul hook-urilor să citească deja contul corect.
export function useAccountSync() {
  const { user, isGuest } = useAuth()
  const accountId = isDemo() ? 'demo' : (user?.uid ?? (isGuest ? 'guest' : 'anon'))
  const displayName = user?.displayName || user?.email?.split('@')[0] || undefined

  // Se setează în timpul randării, înainte să ruleze vreun efect sau să citească vreun ecran identitatea.
  useMemo(() => setActiveAccount(accountId, displayName), [accountId, displayName])

  useEffect(() => {
    const switched = lastAccount !== null && lastAccount !== accountId
    lastAccount = accountId

    const s = useAppStore.getState()
    const persist = accountId !== 'demo' // linkul ?demo=1 pornește mereu curat și nu salvează nimic
    const local = persist ? loadPlayer() : null
    s.setPlayer(local ?? { ...initialPlayer, name: getMyName() })

    useAppStore.setState({
      myZone: validZone(getSavedZone()),
      profile: null,
      notifications: [],
      mapTarget: null,
    })

    // La schimbarea contului serverul trebuie să vadă noua identitate.
    if (switched) socket.disconnect()
    socket.connect()

    if (!persist) return undefined

    // Cloud: doar pentru conturi reale (Google sau email), nu pentru invitat.
    const cloudUid = user?.uid ?? null
    let cancelled = false
    let cloudReady = !cloudUid
    let pending = false
    let timer: number | undefined

    const doPush = () => {
      if (!cloudUid || !cloudReady) return
      pending = false
      void saveCloudProfile(cloudUid, useAppStore.getState().player, getSettings(), Date.now()).catch((e) => {
        console.warn('Salvarea în cloud a eșuat (datele rămân pe dispozitiv):', e)
      })
    }
    const schedulePush = () => {
      if (!cloudUid || !cloudReady) return
      pending = true
      window.clearTimeout(timer)
      timer = window.setTimeout(doPush, 1500)
    }

    const unsubscribePlayer = useAppStore.subscribe((state, prev) => {
      if (state.player === prev.player) return
      savePlayer(state.player)
      schedulePush()
    })
    const unsubscribeSettings = onSettingsChange(schedulePush)

    if (cloudUid) {
      const localAt = getLocalTime()
      void loadCloudProfile(cloudUid)
        .then((cloud) => {
          if (cancelled) return
          const cloudWins = !!cloud && cloud.updatedAt > localAt
          if (cloud && cloudWins) {
            if (cloud.player) useAppStore.getState().setPlayer(cloud.player)
            if (cloud.settings) {
              applySettings(cloud.settings)
              useAppStore.setState({ myZone: validZone(cloud.settings.zone), profile: null })
              // Serverul își reia identitatea cu numele și prietenii din cont.
              socket.disconnect()
              socket.connect()
            }
          }
          cloudReady = true
          // Dacă varianta locală e mai nouă (sau cloud-ul e gol), o urcăm în cloud.
          if (!cloudWins) schedulePush()
        })
        .catch((e) => {
          // Reguli nepublicate, fără internet etc.: rămânem pe datele locale.
          console.warn('Citirea din cloud a eșuat (datele rămân pe dispozitiv):', e)
        })
    }

    return () => {
      cancelled = true
      window.clearTimeout(timer)
      if (pending) doPush() // nu pierdem ultima modificare la ieșirea din cont
      unsubscribePlayer()
      unsubscribeSettings()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId])
}