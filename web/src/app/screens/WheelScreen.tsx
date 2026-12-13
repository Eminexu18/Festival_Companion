import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { useAuth } from '../../context/AuthContext'
import { useAppStore } from '../store'
import { PRIZES, nextResetMs, useDailySpin, type Prize } from '../../features/wheel'

const SLICE = 360 / PRIZES.length
const R = 95
// Punct pe cerc: unghi măsurat de sus, în sensul acelor de ceasornic.
const pt = (deg: number) => {
  const a = (deg * Math.PI) / 180
  return `${100 + R * Math.sin(a)} ${100 - R * Math.cos(a)}`
}

function useCountdown(active: boolean) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!active) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [active])
  const ms = Math.max(0, nextResetMs(now) - now)
  const h = Math.floor(ms / 3_600_000)
  const m = Math.floor((ms % 3_600_000) / 60_000)
  const s = Math.floor((ms % 60_000) / 1000)
  return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`
}

const SEG = [
  { bg: '#ff93d9', fg: '#1a0b14' },
  { bg: '#1a1a1a', fg: '#ffffff' },
  { bg: '#b78cff', fg: '#1a0b14' },
  { bg: '#262626', fg: '#ffffff' },
  { bg: '#f4c85d', fg: '#201500' },
  { bg: '#e06ab8', fg: '#1a0b14' },
]

export default function WheelScreen() {
  const { logout } = useAuth()
  const { isLoggedIn, canSpin, loading, vouchers, spin } = useDailySpin()
  const [rotation, setRotation] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [pending, setPending] = useState<Prize | null>(null)
  const [result, setResult] = useState<Prize | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const countdown = useCountdown(isLoggedIn && !canSpin)

  const onSpin = async () => {
    setError(null)
    setResult(null)
    setSpinning(true)
    try {
      const prize = await spin()
      const i = PRIZES.findIndex((p) => p.id === prize.id)
      const jitter = (Math.random() - 0.5) * SLICE * 0.6
      const target = (360 - (i * SLICE + SLICE / 2) + jitter + 360) % 360
      setPending(prize)
      setRotation((r) => r + 360 * 5 + ((target - (r % 360) + 360) % 360))
    } catch (e) {
      setSpinning(false)
      const err = e as { code?: string; message?: string }
      setError(
        err.message === 'already-spun' || err.code === 'permission-denied'
          ? 'Ai învârtit deja azi. Revino mâine!'
          : 'Nu s-a putut învârti. Verifică conexiunea și încearcă din nou.',
      )
    }
  }

  const onSpinEnd = () => {
    if (!pending) return
    const { player, setPlayer } = useAppStore.getState()
    if (pending.kind === 'xp' && pending.amount) {
      const xp = player.xp + pending.amount
      setPlayer({ ...player, xp, level: Math.floor(xp / 100) + 1 })
    }
    if (pending.kind === 'coins' && pending.amount) {
      setPlayer({ ...player, coins: (player.coins ?? 0) + pending.amount })
    }
    setResult(pending)
    setPending(null)
    setSpinning(false)
  }

  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <header className="mb-6 text-center">
        <h1 className="text-2xl font-bold">Roata norocului</h1>
        <p className="mt-1 text-sm text-slate-400">Un spin gratuit în fiecare zi</p>
      </header>

      <div className="relative mx-auto aspect-square w-full max-w-[300px]">
        {/* Indicatorul de sus */}
        <div className="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1 border-x-[12px] border-t-[20px] border-x-transparent border-t-[#ff93d9] drop-shadow" />
        <svg
          viewBox="0 0 200 200"
          className="h-full w-full"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: spinning ? 'transform 4.5s cubic-bezier(0.15, 0.7, 0.1, 1)' : 'none',
          }}
          onTransitionEnd={onSpinEnd}
        >
          {PRIZES.map((p, i) => {
            const a0 = i * SLICE
            return (
              <g key={p.id}>
                <path
                  d={`M100 100 L${pt(a0)} A${R} ${R} 0 0 1 ${pt(a0 + SLICE)} Z`}
                  fill={SEG[i % SEG.length].bg}
                  stroke="#050505"
                  strokeWidth="1.5"
                />
                <text
                  x="100"
                  y="34"
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill={SEG[i % SEG.length].fg}
                  transform={`rotate(${a0 + SLICE / 2} 100 100)`}
                >
                  {p.short}
                </text>
              </g>
            )
          })}
          <circle cx="100" cy="100" r="14" fill="#050505" stroke="#ff93d9" strokeWidth="2" />
        </svg>
      </div>

      <div className="mt-6 space-y-3">
        {!isLoggedIn ? (
          <>
            <p className="text-center text-sm text-slate-400">Roata e disponibilă doar cu cont.</p>
            <button
              type="button"
              onClick={() => logout()}
              className="w-full rounded-xl bg-emerald-500 py-3 font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              Creează cont ca să învârți
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onSpin}
            disabled={!canSpin || spinning || loading}
            className="w-full rounded-xl bg-emerald-500 py-3 font-semibold text-slate-950 transition hover:bg-emerald-400 active:scale-[0.99] disabled:bg-slate-800 disabled:text-slate-400"
          >
            {loading
              ? 'Se încarcă…'
              : spinning
                ? 'Se învârte…'
                : canSpin
                  ? 'Învârte roata'
                  : `Următorul spin în ${countdown}`}
          </button>
        )}

        {error && (
          <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-3 text-center text-sm text-red-300">
            {error}
          </p>
        )}

        {result && (
          <div className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-4 text-center">
            {result.kind === 'none' ? (
              <p className="font-semibold">Nu de data asta. Mai încearcă mâine! 🍀</p>
            ) : (
              <>
                <p className="text-sm text-emerald-200">Ai câștigat</p>
                <p className="mt-1 text-lg font-bold">{result.label} 🎉</p>
                {(result.kind === 'xp' || result.kind === 'coins') && (
                  <p className="mt-1 text-sm text-slate-300">
                    Acum ai {useAppStore.getState().player.xp} XP · 🪙 {useAppStore.getState().player.coins ?? 0}
                  </p>
                )}
                {result.kind === 'voucher' && (
                  <p className="mt-1 text-sm text-slate-300">Codul îl găsești mai jos, la „Premiile mele”.</p>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {isLoggedIn && vouchers.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">Premiile mele</h2>
          <ul className="space-y-2">
            {vouchers.map((v) => (
              <li key={v.id} className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                <button
                  type="button"
                  onClick={() => setOpenId(openId === v.id ? null : v.id)}
                  className="flex w-full items-center justify-between text-left"
                >
                  <span>
                    <span className="block font-medium">{v.label}</span>
                    <span className="font-mono text-sm text-emerald-300">{v.code}</span>
                  </span>
                  <span className="text-sm text-slate-400">{openId === v.id ? 'Ascunde' : 'Arată QR'}</span>
                </button>
                {openId === v.id && (
                  <div className="mt-4 flex flex-col items-center gap-2">
                    <div className="rounded-lg bg-white p-3">
                      <QRCodeSVG value={v.code} size={160} />
                    </div>
                    <p className="text-xs text-slate-400">Arată codul la stand ca să revendici premiul.</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
