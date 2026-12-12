import { useEffect, useRef } from 'react'
import type { FestivalNotification, NotificationKind } from './notificationLogic'
import { minutesToTime } from './notificationLogic'

const KIND_STYLE: Record<NotificationKind, { label: string; badge: string; border: string }> = {
  concert: { label: 'Concert', badge: 'bg-purple-500/20 text-purple-200', border: 'border-l-purple-400' },
  warning: { label: 'Atenție', badge: 'bg-amber-500/20 text-amber-200', border: 'border-l-amber-400' },
  info: { label: 'Info', badge: 'bg-sky-500/20 text-sky-200', border: 'border-l-sky-400' },
}

interface ToastListProps {
  notifications: FestivalNotification[]
  onDismiss: (id: string) => void
  autoCloseMs?: number
}

interface ToastProps {
  notification: FestivalNotification
  onDismiss: (id: string) => void
  autoCloseMs: number
}

function Toast({ notification: n, onDismiss, autoCloseMs }: ToastProps) {
  // Ref ca timer-ul să nu repornească dacă se schimbă callback-ul
  const dismissRef = useRef(onDismiss)
  useEffect(() => {
    dismissRef.current = onDismiss
  }, [onDismiss])

  // Auto-închidere cu curățare corectă
  useEffect(() => {
    const timer = window.setTimeout(() => dismissRef.current(n.id), autoCloseMs)
    return () => window.clearTimeout(timer)
  }, [n.id, autoCloseMs])

  const style = KIND_STYLE[n.kind]
  return (
    <div
      role="status"
      className={`pointer-events-auto rounded-xl border border-l-4 border-slate-700 bg-slate-900 p-3 text-slate-100 shadow-2xl shadow-black/50 ${style.border}`}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2">
            <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${style.badge}`}>{style.label}</span>
            <span className="font-mono text-xs tabular-nums text-slate-400">🕒 {minutesToTime(n.at)}</span>
          </div>
          <p className="font-semibold text-white">{n.title}</p>
          <p className="text-sm text-slate-300">{n.text}</p>
        </div>
        <button
          type="button"
          aria-label="Închide notificarea"
          onClick={() => onDismiss(n.id)}
          className="rounded px-1.5 text-lg leading-none text-slate-400 hover:bg-slate-700 hover:text-white"
        >
          ×
        </button>
      </div>
    </div>
  )
}

export function ToastList({ notifications, onDismiss, autoCloseMs = 6000 }: ToastListProps) {
  return (
    <div className="pointer-events-none fixed right-4 top-4 z-1000 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
      {notifications.map((n) => (
        <Toast key={n.id} notification={n} onDismiss={onDismiss} autoCloseMs={autoCloseMs} />
      ))}
    </div>
  )
}