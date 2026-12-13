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

type CloudProfile = NonNullable<Awaited<ReturnType<typeof loadCloudProfile>>>

const brief = (p: unknown) => JSON.stringify(p ?? null).slice(0, 140)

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
    console.info('[sync v3] start', accountId)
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
    let applyingRemote = false // true cât timp aplicăm date venite din cloud (nu le retrimitem)
    let lastCloudAt = 0 // ultimul moment cunoscut din cloud (al nostru sau al altui dispozitiv)
    let lastSig = ''
    let timer: number | undefined

    const doPush = () => {
  if (!cloudUid || !cloudReady) return
  pending = false
  const player = useAppStore.getState().player
  const settings = getSettings()
  const sig = JSON.stringify([player, settings])
  if (sig === lastSig) return // nimic nou de salvat
  lastSig = sig
  const ts = Math.max(Date.now(), lastCloudAt + 1)
  lastCloudAt = ts
      console.info('[sync v3] PUSH', ts, brief(useAppStore.getState().player))
      void saveCloudProfile(cloudUid, useAppStore.getState().player, getSettings(), ts)
        .then(() => console.info('[sync v3] PUSH ok', ts))
        .catch((e) => {
          console.warn('[sync v3] PUSH EȘUAT (datele rămân pe dispozitiv):', e)
        })
    }
    const schedulePush = () => {
      if (!cloudUid || !cloudReady || applyingRemote) return
      pending = true
      window.clearTimeout(timer)
      timer = window.setTimeout(doPush, 1500)
    }

    const applyCloud = (cloud: CloudProfile, quiet: boolean) => {
      applyingRemote = quiet
      try {
        if (cloud.player) useAppStore.getState().setPlayer(cloud.player)
        if (cloud.settings && JSON.stringify(cloud.settings) !== JSON.stringify(getSettings())) {
          applySettings(cloud.settings)
          useAppStore.setState({ myZone: validZone(cloud.settings.zone), profile: null })
          // Serverul își reia identitatea cu numele și prietenii din cont.
          socket.disconnect()
          socket.connect()
        }
      } finally {
        applyingRemote = false
      }
    }

    const unsubscribePlayer = useAppStore.subscribe((state, prev) => {
      if (state.player === prev.player) return
      if (applyingRemote) return
      // Același conținut într-un obiect nou nu e o modificare reală: nu salvăm și nu retrimitem.
      if (JSON.stringify(state.player) === JSON.stringify(prev.player)) return
      console.info('[sync v3] modificare locală', brief(state.player))
      savePlayer(state.player)
      schedulePush()
    })
    const unsubscribeSettings = onSettingsChange(() => {
      if (!applyingRemote) schedulePush()
    })

    // Verifică periodic dacă alt dispozitiv a salvat ceva mai nou și preia modificarea.
    const refresh = () => {
      if (!cloudUid || !cloudReady || pending || document.hidden) return
      void loadCloudProfile(cloudUid)
        .then((cloud) => {
          if (cancelled || !cloud || pending) return
          if (cloud.updatedAt <= Math.max(getLocalTime(), lastCloudAt)) return
          console.info('[sync v3] PULL din cloud', cloud.updatedAt, 'local', getLocalTime(), 'lastCloud', lastCloudAt, brief(cloud.player))
          lastCloudAt = cloud.updatedAt
          applyCloud(cloud, true)
        })
        .catch(() => undefined)
    }
    const interval = window.setInterval(refresh, 8000)
    document.addEventListener('visibilitychange', refresh)

    if (cloudUid) {
      const localAt = getLocalTime()
      void loadCloudProfile(cloudUid)
        .then((cloud) => {
          if (cancelled) return
          const cloudWins = !!cloud && cloud.updatedAt > localAt
          console.info('[sync v3] LOAD', { cloudAt: cloud?.updatedAt, localAt, cloudWins, cloudPlayer: brief(cloud?.player) })
          if (cloud) lastCloudAt = cloud.updatedAt
          if (cloud && cloudWins) applyCloud(cloud, false)
          cloudReady = true
          // Urcăm varianta locală doar dacă cloud-ul e gol sau local e strict mai nou.
          if (!cloud || localAt > cloud.updatedAt) schedulePush()
        })
        .catch((e) => {
          // Reguli nepublicate, fără internet etc.: rămânem pe datele locale.
          console.warn('[sync v3] LOAD EȘUAT (datele rămân pe dispozitiv):', e)
        })
    }

    return () => {
      cancelled = true
      window.clearTimeout(timer)
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', refresh)
      if (pending) doPush() // nu pierdem ultima modificare la ieșirea din cont
      unsubscribePlayer()
      unsubscribeSettings()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId])
}