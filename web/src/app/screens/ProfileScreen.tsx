import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store'
import { socket } from '../socket'
import { zones } from '../zones'
import { getMyCode, getMyName, getShare, setMyName, setShare } from '../identity'
import { register } from '../useProfile'
import { useAuth } from '../../context/AuthContext'
import RewardsCard from '../RewardsCard'

const zoneName = (id: string) => zones.find((z) => z.id === id)?.name ?? id

const card = 'rounded-xl bg-slate-900 p-4'
const btn = 'rounded-lg bg-slate-700 px-3 py-2 text-sm text-slate-100 hover:bg-slate-600 disabled:opacity-40'

export default function ProfileScreen() {
  const navigate = useNavigate()
  const { user, isGuest, logout } = useAuth()
  const player = useAppStore((s) => s.player)
  const setPlayer = useAppStore((s) => s.setPlayer)
  const profile = useAppStore((s) => s.profile)
  const connected = useAppStore((s) => s.connected)
  const myZone = useAppStore((s) => s.myZone)
  const setMyZone = useAppStore((s) => s.setMyZone)
  const setMapTarget = useAppStore((s) => s.setMapTarget)

  const code = getMyCode()
  const [name, setName] = useState(getMyName())
  const [share, setShareState] = useState(getShare())
  const [toCode, setToCode] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    const onError = (m: string) => setMsg(m)
    socket.on('friends:error', onError)
    return () => {
      socket.off('friends:error', onError)
    }
  }, [])

  const saveName = () => {
    const n = name.trim().slice(0, 20) || 'Tu'
    setName(n)
    setMyName(n)
    setPlayer({ ...player, name: n })
    if (connected) register()
  }

  const toggleShare = (v: boolean) => {
    setShareState(v)
    setShare(v)
    if (connected) socket.emit('friends:share', v)
  }

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setMsg('Cod copiat.')
    } catch {
      setMsg('Nu am putut copia; selectează codul manual.')
    }
  }

  const sendRequest = () => {
    const c = toCode.trim().toUpperCase()
    if (!c) return
    if (c === code) {
      setMsg('Acesta este codul tău.')
      return
    }
    setMsg('')
    socket.emit('friends:request', c)
    setToCode('')
  }

  // Zona mea: se păstrează în store (și pe telefon) și se raportează serverului.
  const chooseZone = (id: string) => {
    setMyZone(id || null)
    if (id && connected) socket.emit('presence:report', id)
  }

  // „Găsește”: harta deschide cardul „Spre …” cu traseul către prieten și butonul de navigare.
  const find = (zoneId: string) => {
    setMapTarget({ zoneId, n: Date.now() })
    navigate('/')
  }

  // Ieșirea din cont: AuthGate din main.tsx arată singur ecranul de logare.
  const signOut = async () => {
    try {
      await logout()
    } finally {
      navigate('/')
    }
  }

  const accountLabel = isGuest ? 'Invitat (demo)' : user?.displayName || user?.email || 'Cont'

  return (
    <section className="space-y-4 p-4">
      <h1 className="text-xl font-bold">Profil</h1>

      <div className={card}>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 text-sm">
            <div className="text-slate-400">Cont</div>
            <div className="truncate font-semibold">{accountLabel}</div>
            {!isGuest && user?.email && user.displayName && (
              <div className="truncate text-xs text-slate-500">{user.email}</div>
            )}
          </div>
          <button className={btn} onClick={() => void signOut()}>
            {isGuest ? 'Ieși din modul demo' : 'Ieși din cont'}
          </button>
        </div>
      </div>

      <div className={card}>
        <label className="text-sm text-slate-400" htmlFor="name">
          Numele tău
        </label>
        <div className="mt-1 flex gap-2">
          <input
            id="name"
            className="w-full rounded bg-slate-800 p-2"
            value={name}
            maxLength={20}
            onChange={(e) => setName(e.target.value)}
            onBlur={saveName}
          />
        </div>

      <div className={card}>
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm">
            <div className="font-semibold">Panou organizator</div>
            <div className="text-xs text-slate-400">Pentru personalul festivalului (cu PIN)</div>
          </div>
          <button className={btn} onClick={() => navigate('/organizator')}>
            🛠 Deschide
          </button>
        </div>
      </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
          <div className="rounded-lg bg-slate-800 p-2">
            <div className="text-lg font-bold">{player.level}</div>
            <div className="text-slate-400">Nivel</div>
          </div>
          <div className="rounded-lg bg-slate-800 p-2">
            <div className="text-lg font-bold">{player.xp}</div>
            <div className="text-slate-400">XP</div>
          </div>
          <div className="rounded-lg bg-slate-800 p-2">
            <div className="text-lg font-bold">{player.coins ?? 0}</div>
            <div className="text-slate-400">Monede</div>
          </div>
        </div>
        <p className="mt-2 text-sm text-slate-400">Premii cumpărate: {player.purchasedIds?.length ?? 0}</p>
      </div>

       <RewardsCard />

      <div className={card}>
        <div className="text-sm text-slate-400">Codul tău de prieten</div>
        <div className="mt-1 flex items-center justify-between gap-2">
          <span className="font-mono text-2xl font-bold tracking-widest">{code}</span>
          <button className={btn} onClick={() => void copyCode()}>
            Copiază
          </button>
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="h-4 w-4 accent-emerald-500"
            checked={share}
            onChange={(e) => toggleShare(e.target.checked)}
          />
          Arată-mi locația prietenilor
        </label>
        <p className="mt-1 text-xs text-slate-500">
          Doar prietenii acceptați îți văd zona, și doar cât timp bifa e activă.
        </p>
      </div>

      {!connected && <p className="text-sm text-amber-400">Offline: prietenii au nevoie de server.</p>}

      <div className={card}>
        <div className="text-sm text-slate-400">Adaugă un prieten după cod</div>
        <div className="mt-1 flex gap-2">
          <input
            className="w-full rounded bg-slate-800 p-2 uppercase"
            placeholder="Ex. ANA001"
            value={toCode}
            maxLength={8}
            onChange={(e) => setToCode(e.target.value)}
          />
          <button className={btn} disabled={!connected || !toCode.trim()} onClick={sendRequest}>
            Trimite
          </button>
        </div>
        {msg && <p className="mt-2 text-sm text-amber-300">{msg}</p>}
      </div>

      {profile && profile.incoming.length > 0 && (
        <div className={card}>
          <div className="mb-2 text-sm text-slate-400">Cereri primite</div>
          <ul className="space-y-2">
            {profile.incoming.map((r) => (
              <li key={r.code} className="flex items-center justify-between rounded-lg bg-slate-800 p-3">
                <div>
                  <div className="font-semibold">{r.name}</div>
                  <div className="font-mono text-xs text-slate-400">{r.code}</div>
                </div>
                <div className="flex gap-2">
                  <button
                    className="rounded-lg bg-emerald-500 px-3 py-2 text-sm font-semibold text-slate-950"
                    onClick={() => socket.emit('friends:respond', { code: r.code, accept: true })}
                  >
                    Acceptă
                  </button>
                  <button
                    className={btn}
                    onClick={() => socket.emit('friends:respond', { code: r.code, accept: false })}
                  >
                    Refuză
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {profile && profile.outgoing.length > 0 && (
        <div className={card}>
          <div className="mb-2 text-sm text-slate-400">Cereri trimise (în așteptare)</div>
          <ul className="space-y-1 text-sm">
            {profile.outgoing.map((r) => (
              <li key={r.code} className="text-slate-300">
                {r.name} <span className="font-mono text-xs text-slate-500">{r.code}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={card}>
        <div className="mb-2 text-sm text-slate-400">Prieteni</div>

        <label className="mb-3 flex items-center gap-2 text-sm">
          <span className="text-slate-300">Sunt aici:</span>
          <select
            className="rounded bg-slate-800 p-2"
            value={myZone ?? ''}
            onChange={(e) => chooseZone(e.target.value)}
          >
            <option value="">— alege zona —</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
        </label>
        {!myZone && (
          <p className="mb-2 text-xs text-amber-300">Fără zonă aleasă, traseul pleacă de la intrare.</p>
        )}

        {!profile || profile.friends.length === 0 ? (
          <p className="text-sm text-slate-400">Încă nu ai prieteni adăugați.</p>
        ) : (
          <ul className="space-y-2">
            {profile.friends.map((f) => (
              <li key={f.code} className="flex items-center justify-between rounded-lg bg-slate-800 p-3">
                <div>
                  <div className="flex items-center gap-2 font-semibold">
                    <span className={`h-2 w-2 rounded-full ${f.online ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                    {f.name}
                  </div>
                  <div className="text-sm text-slate-400">
                    {f.zoneId ? zoneName(f.zoneId) : 'Nu își arată locația'}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button className={btn} disabled={!f.zoneId} onClick={() => f.zoneId && find(f.zoneId)}>
                    Găsește
                  </button>
                  <button className={btn} onClick={() => socket.emit('friends:remove', f.code)}>
                    Șterge
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}