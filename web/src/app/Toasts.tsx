import { ToastList } from '../features/notifications'
import { useAppStore } from './store'

export default function Toasts() {
  const notifications = useAppStore((s) => s.notifications)
  const dismiss = useAppStore((s) => s.dismissNotification)
  return <ToastList notifications={notifications.slice(-3)} onDismiss={dismiss} />
}