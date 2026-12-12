import { useEffect } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import AlarmsHost from './AlarmsHost'
import DemoButton from './DemoButton'
import Toasts from './Toasts'
import WelcomeModal from './WelcomeModal'
import { zones } from './zones'
import { useCrowdSimulation } from './useCrowd'
import { useProfileSync } from './useProfile'
import { useAutoChallenges } from './useAutoChallenges'
import { getSavedZone } from './identity'
import { useAppStore } from './store'

const tabs = [
  { to: '/', label: 'Hartă', end: true },
  { to: '/program', label: 'Program', end: false },
  { to: '/provocari', label: 'Provocări', end: false },
  { to: '/profil', label: 'Profil', end: false },
]

export default function Layout() {
  useCrowdSimulation(zones)
  useProfileSync()
  useAutoChallenges()

  // Zona aleasă anterior se reia după reîncărcare (dacă mai există în zones.json).
  useEffect(() => {
    const z = getSavedZone()
    if (z && zones.some((x) => x.id === z) && !useAppStore.getState().myZone) {
      useAppStore.setState({ myZone: z })
    }
  }, [])

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <Toasts />
      <DemoButton />
      <WelcomeModal />
      <main className="relative z-0 flex-1 pb-16">
        <Outlet />
        <AlarmsHost />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-slate-800 bg-slate-900">
        {tabs.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) =>
              `flex-1 py-3 text-center text-sm ${
                isActive ? 'font-semibold text-emerald-400' : 'text-slate-400'
              }`
            }
          >
            {t.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}