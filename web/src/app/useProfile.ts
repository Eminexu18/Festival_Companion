import { useEffect } from 'react'
import type { ProfileState } from '@shared/types'
import { socket } from './socket'
import { useAppStore } from './store'
import { getMyCode, getMyName, getSavedFriends, getShare, saveFriends } from './identity'

export function register() {
  socket.emit('profile:register', {
    code: getMyCode(),
    name: getMyName(),
    friends: getSavedFriends(),
    share: getShare(),
  })
  const zone = useAppStore.getState().myZone
  if (zone) socket.emit('presence:report', zone)
}

// Apelat o singură dată, în Layout: profilul se înregistrează la fiecare conectare.
export function useProfileSync() {
  const setProfile = useAppStore((s) => s.setProfile)

  useEffect(() => {
    const onState = (st: ProfileState) => {
      setProfile(st)
      saveFriends(st.friends.map((f) => f.code))
    }
    socket.on('profile:state', onState)
    socket.on('connect', register)
    if (socket.connected) register()
    return () => {
      socket.off('profile:state', onState)
      socket.off('connect', register)
    }
  }, [setProfile])
}