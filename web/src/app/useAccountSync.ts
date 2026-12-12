import { useEffect, useMemo } from 'react'
import { useAuth } from '../context/AuthContext'
import { socket } from './socket'
import { initialPlayer, useAppStore } from './store'
import { getMyName, getSavedZone, loadPlayer, savePlayer, setActiveAccount } from './identity'
import { isDemo } from './demo'
import { zones } from './zones'

let lastAccount: string | null = null

// Fiecare cont are profilul lui: progres, nume, zonă, prieteni și cod de prieten.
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
    s.setPlayer((persist ? loadPlayer() : null) ?? { ...initialPlayer, name: getMyName() })

    const z = getSavedZone()
    useAppStore.setState({
      myZone: z && zones.some((x) => x.id === z) ? z : null,
      profile: null,
      notifications: [],
      mapTarget: null,
    })

    // La schimbarea contului serverul trebuie să vadă noua identitate.
    if (switched) socket.disconnect()
    socket.connect()

    if (!persist) return undefined
    return useAppStore.subscribe((state, prev) => {
      if (state.player !== prev.player) savePlayer(state.player)
    })
  }, [accountId])
}