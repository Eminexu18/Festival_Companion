import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { isDemo, runDemo } from './demo'
import { zones } from './zones'

const KEY = 'fc_welcome'

const seen = () => {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}
const markSeen = () => {
  try {
    localStorage.setItem(KEY, '1')
  } catch {
    /* ignorat: mod privat */
  }
}

export default function WelcomeModal() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(() => !isDemo() && !seen())
  if (!open) return null

  const close = () => {
    markSeen()
    setOpen(false)
  }
  const startDemo = () => {
    close()
    navigate('/')
    runDemo(zones)
  }

  return (
    <div className="fixed inset-0 z-100 flex items-end justify-center bg-black/70 p-4 sm:items-center">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 p-5 text-slate-100 shadow-2xl">
        <h2 className="text-2xl font-bold">Festival Companion</h2>
        <p className="mt-2 text-slate-300">
          Aglomerația festivalului, în timp real. Ocolești mulțimea, câștigi recompense și îți găsești prietenii.
        </p>
        <ul className="mt-3 space-y-1 text-sm text-slate-300">
          <li>🗺️ Harta cu zonele aglomerate și rute alternative</li>
          <li>🎵 Program și artiști recomandați, cu alarme</li>
          <li>🏆 Provocări, XP și premii; prieteni pe hartă</li>
        </ul>
        <div className="mt-5 flex flex-col gap-2">
          <button className="rounded-lg bg-emerald-500 py-3 font-semibold text-slate-950" onClick={startDemo}>
            ▶ Vezi demo-ul (30 de secunde)
          </button>
          <button className="rounded-lg bg-slate-700 py-3" onClick={close}>
            Intră în aplicație
          </button>
        </div>
        <p className="mt-3 text-center text-xs text-slate-500">Toate datele din aplicație sunt fictive.</p>
      </div>
    </div>
  )
}