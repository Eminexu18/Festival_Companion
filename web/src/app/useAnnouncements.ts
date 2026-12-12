import { useEffect } from 'react'
import { socket } from './socket'
import { useAppStore } from './store'

// Alertele trimise de organizator apar ca notificări pe orice ecran.
export function useAnnouncements() {
  useEffect(() => {
    const onAnnouncement = (a: { id: string; title: string; text: string }) => {
      const d = new Date()
      useAppStore.getState().pushNotification({
        id: a.id,
        kind: 'warning',
        title: `📣 ${a.title}`,
        text: a.text,
        at: d.getHours() * 60 + d.getMinutes(),
      })
    }
    socket.on('announcement', onAnnouncement)
    return () => {
      socket.off('announcement', onAnnouncement)
    }
  }, [])
}