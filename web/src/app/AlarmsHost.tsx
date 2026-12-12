import { useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import type { Artist, Stage } from '@shared/types'
import { NotificationsDemoPanel } from '../features/notifications'
import type { FestivalNotification } from '../features/notifications'
import artistsData from '../../../data/artists.json'
import stagesData from '../../../data/stages.json'
import { useAppStore } from './store'

const artists = artistsData as Artist[]
const stages = stagesData as Stage[]

// Panoul de alarme (ceasul accelerat) rămâne montat tot timpul, deci ceasul nu se oprește când schimbi ecranul.
// E vizibil doar pe Program → Alarme.
export default function AlarmsHost() {
  const location = useLocation()
  const tab = useAppStore((s) => s.programTab)
  const lead = useAppStore((s) => s.alarmLead)

  const onNotify = useCallback((list: FestivalNotification[]) => {
    list.forEach((n) => useAppStore.getState().pushNotification(n))
  }, [])

  const visible = location.pathname === '/program' && tab === 'alarme'

  return (
    <div className={visible ? 'px-4 pb-4' : 'hidden'}>
      <NotificationsDemoPanel
        artists={artists}
        stages={stages}
        onNotify={onNotify}
        startTime="13:40"
        leadMinutes={lead}
      />
    </div>
  )
}