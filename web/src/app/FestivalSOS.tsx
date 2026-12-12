
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from './store'
import { zones } from './zones'

export default function FestivalSOS() {
  const [open, setOpen] = useState(false)
  const [sent, setSent] = useState(false)
  const navigate = useNavigate()

  const myZone = useAppStore((s) => s.myZone)
  const setMapTarget = useAppStore((s) => s.setMapTarget)
  const pushNotification = useAppStore((s) => s.pushNotification)

  const location = zones.find((z) => z.id === myZone)?.name

  function sendSOS() {
    const now = new Date()

    pushNotification({
      id: `sos-${Date.now()}`,
      kind: 'info',
      title: '🚨 Festival SOS — simulare',
      text: `Alertă demonstrativă. Zona: ${location ?? 'Necunoscută'}.`,
      at: now.getHours() * 60 + now.getMinutes(),
    })

    setSent(true)
  }

  function goToMedical() {
    setMapTarget({
      zoneId: 'medical-center',
      n: Date.now(),
    })

    navigate('/')
    setOpen(false)
  }

  return (
    <>
      <button
        onClick={() => {
          setSent(false)
          setOpen(true)
        }}
        className="fixed bottom-20 right-4 z-50 rounded-full bg-red-600 px-5 py-4 font-bold text-white shadow-xl shadow-red-600/30 hover:bg-red-500"
      >
        🚨 SOS
      </button>

      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Festival SOS"
            className="w-full max-w-md space-y-4 rounded-2xl border border-red-500/50 bg-slate-900 p-6 text-white"
          >
            <h2 className="text-2xl font-bold text-red-400">
              🚨 Festival SOS
            </h2>

            <p className="text-sm text-slate-300">
              Siguranța ta este prioritatea noastră.
            </p>

            <div className="rounded-xl bg-slate-800 p-4">
              <p className="text-sm text-slate-400">
                📍 Zona ta selectată
              </p>
              <p className="font-bold">
                {location ?? 'Locație necunoscută'}
              </p>
            </div>

            <button
              onClick={sendSOS}
              disabled={sent}
              className="w-full rounded-xl bg-red-600 p-3 font-bold disabled:opacity-50"
            >
              {sent
                ? '✓ Alertă simulată'
                : '🚨 Simulează solicitarea de ajutor'}
            </button>

            {sent && (
              <p className="rounded-lg bg-slate-800 p-3 text-sm text-amber-300">
                Alertă demonstrativă. Nicio echipă medicală
                reală nu a fost contactată.
              </p>
            )}

            <button
              onClick={goToMedical}
              className="w-full rounded-xl bg-emerald-600 p-3 font-bold"
            >
              🏥 Navighează către centrul medical
            </button>

            <a
              href="tel:112"
              className="block rounded-xl border border-red-500 p-3 text-center font-bold text-red-400"
            >
              📞 Apelează 112 în caz de urgență reală
            </a>

            <p className="text-xs text-slate-400">
              Funcție demonstrativă. Poziția și traseul
              sunt simulate. Nu înlocuiește serviciile
              de urgență.
            </p>

            <button
              onClick={() => setOpen(false)}
              className="w-full rounded-xl bg-slate-700 p-3"
            >
              Închide
            </button>
          </div>
        </div>
      )}
    </>
  )
}
