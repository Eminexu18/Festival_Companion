import { isDemo, runDemo, stopDemo } from './demo'
import { mockZones } from './mockZones'

// Apare doar cu ?demo=1 în adresă.
export default function DemoButton() {
  if (!isDemo()) return null
  return (
    <div className="fixed bottom-20 right-3 z-50 flex gap-2">
      <button
        className="rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 shadow-lg"
        onClick={() => runDemo(mockZones)}
      >
        ▶ Demo
      </button>
      <button className="rounded-full bg-slate-700 px-3 py-2 text-sm shadow-lg" onClick={stopDemo}>
        ■
      </button>
    </div>
  )
}