import { useEffect } from 'react'
import { useAppStore } from './store'

export default function Toasts() {
  const notifications = useAppStore((s) => s.notifications)
  const dismiss = useAppStore((s) => s.dismissNotification)

  useEffect(() => {
    if (notifications.length === 0) return
    const first = notifications[0]
    const t = window.setTimeout(() => dismiss(first.id), 5000)
    return () => window.clearTimeout(t)
  }, [notifications, dismiss])

  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex flex-col items-center gap-2 px-3">
      {notifications.slice(-3).map((n) => (
        <div key={n.id} className="pointer-events-auto rounded-lg bg-slate-800 px-4 py-2 text-sm shadow-lg">
          {n.text}
        </div>
      ))}
    </div>
  )
}