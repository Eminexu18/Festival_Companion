import { useMemo, useState } from 'react'
import type { MouseEvent } from 'react'
import type { Point } from '@shared/types'

const W = 1000
const H = 600
const IMAGE = '/map.webp' // imaginea din web/public/map.webp

type Mode = 'zona' | 'drum' | 'poi'
type PoiKind = 'shop' | 'food' | 'toilet' | 'medical' | 'charging' | 'info'
const POI_KINDS: PoiKind[] = ['shop', 'food', 'toilet', 'medical', 'charging', 'info']

interface ZoneDraft { id: string; name: string; polygon: Point[] }
interface RoadDraft { from: string; to: string; points: Point[] }
interface PoiDraft { id: string; name: string; type: PoiKind; zoneId: string; position: Point }

const slug = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

const pts = (list: Point[]) => list.map((p) => `${p.x},${p.y}`).join(' ')

const centerOf = (polygon: Point[]): Point => ({
  x: Math.round(polygon.reduce((s, p) => s + p.x, 0) / polygon.length),
  y: Math.round(polygon.reduce((s, p) => s + p.y, 0) / polygon.length),
})

function inside(p: Point, poly: Point[]): boolean {
  let c = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c
  }
  return c
}

const field = 'w-full rounded bg-slate-800 p-2 text-sm text-slate-100'
const btn = 'rounded bg-slate-700 px-3 py-1.5 text-sm text-slate-100 hover:bg-slate-600'

export default function DevCoords() {
  const [mode, setMode] = useState<Mode>('zona')
  const [current, setCurrent] = useState<Point[]>([])
  const [zones, setZones] = useState<ZoneDraft[]>([])
  const [roads, setRoads] = useState<RoadDraft[]>([])
  const [pois, setPois] = useState<PoiDraft[]>([])
  const [name, setName] = useState('')
  const [idText, setIdText] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [kind, setKind] = useState<PoiKind>('shop')
  const [poiZone, setPoiZone] = useState('')
  const [poiPos, setPoiPos] = useState<Point | null>(null)
  const [msg, setMsg] = useState('')

  const onClick = (e: MouseEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const p = {
      x: Math.round(((e.clientX - r.left) / r.width) * W),
      y: Math.round(((e.clientY - r.top) / r.height) * H),
    }
    if (mode === 'poi') setPoiPos(p)
    else setCurrent((c) => [...c, p])
  }

  const addZone = () => {
    const id = slug(idText) || slug(name)
    if (!id || current.length < 3) {
      setMsg('Pune un nume și cel puțin 3 puncte (colțurile zonei).')
      return
    }
    if (zones.some((z) => z.id === id)) {
      setMsg(`Zona ${id} există deja.`)
      return
    }
    setZones((z) => [...z, { id, name: name.trim() || id, polygon: current }])
    setCurrent([])
    setName('')
    setIdText('')
    setMsg(`Zonă adăugată: ${id}`)
  }

  const addRoad = () => {
    const a = zones.find((z) => z.id === from)
    const b = zones.find((z) => z.id === to)
    if (!a || !b || a.id === b.id) {
      setMsg('Alege două zone diferite (adaugă mai întâi zonele).')
      return
    }
    // Drumul pleacă din centrul primei zone și ajunge în centrul celei de-a doua; tu clichezi doar curbele dintre ele.
    const points = [centerOf(a.polygon), ...current, centerOf(b.polygon)]
    setRoads((r) => [...r, { from: a.id, to: b.id, points }])
    setCurrent([])
    setMsg(`Drum adăugat: ${a.id} ↔ ${b.id}`)
  }

  const addPoi = () => {
    if (!name.trim() || !poiPos || !poiZone) {
      setMsg('Pune un nume, alege zona și dă un clic pe hartă.')
      return
    }
    const id = `${slug(name)}-${pois.length + 1}`
    setPois((p) => [...p, { id, name: name.trim(), type: kind, zoneId: poiZone, position: poiPos }])
    setPoiPos(null)
    setName('')
    setMsg(`Punct adăugat: ${id}`)
  }

  const removeLast = () => {
    if (mode === 'zona') setZones((z) => z.slice(0, -1))
    else if (mode === 'drum') setRoads((r) => r.slice(0, -1))
    else setPois((p) => p.slice(0, -1))
  }

  const out = useMemo(() => {
    const neighborsOf = (id: string) => [
      ...new Set(roads.flatMap((r) => (r.from === id ? [r.to] : r.to === id ? [r.from] : []))),
    ]
    const zonesJson = zones.map((z) => ({
      id: z.id,
      name: z.name,
      neighbors: neighborsOf(z.id),
      center: centerOf(z.polygon),
      polygon: z.polygon,
    }))
    const outside = zones.filter((z) => !inside(centerOf(z.polygon), z.polygon)).map((z) => z.id)
    return { zonesJson, outside }
  }, [zones, roads])

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setMsg('Copiat în clipboard.')
    } catch {
      setMsg('Nu am putut copia; selectează textul manual.')
    }
  }

  const block = (title: string, file: string, data: unknown) => {
    const text = JSON.stringify(data, null, 2)
    return (
      <div className="space-y-1">
        <div className="flex items-center justify-between text-sm">
          <b>{title}</b>
          <button className={btn} onClick={() => void copy(text)}>
            Copiază ({file})
          </button>
        </div>
        <textarea readOnly value={text} className="h-32 w-full rounded bg-slate-900 p-2 font-mono text-xs text-slate-300" />
      </div>
    )
  }

  const zoneOptions = (
    <>
      <option value="">— alege zona —</option>
      {zones.map((z) => (
        <option key={z.id} value={z.id}>
          {z.id}
        </option>
      ))}
    </>
  )

  const modeBtn = (m: Mode, label: string) => (
    <button
      className={`${btn} ${mode === m ? 'bg-emerald-600 text-white' : ''}`}
      onClick={() => {
        setMode(m)
        setCurrent([])
        setPoiPos(null)
      }}
    >
      {label}
    </button>
  )

  return (
    <div className="grid gap-4 p-4 text-slate-100 lg:grid-cols-[1fr_24rem]">
      <div>
        <div className="relative w-full select-none" style={{ aspectRatio: `${W} / ${H}` }}>
          <img src={IMAGE} alt="" draggable={false} className="absolute inset-0 h-full w-full" />
          <svg
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full cursor-crosshair"
            onClick={onClick}
          >
            {zones.map((z) => (
              <g key={z.id}>
                <polygon points={pts(z.polygon)} fill="rgba(56,189,248,0.2)" stroke="#38bdf8" strokeWidth={3} />
                <text
                  x={centerOf(z.polygon).x}
                  y={centerOf(z.polygon).y}
                  textAnchor="middle"
                  fontSize={18}
                  fill="#fff"
                  stroke="#000"
                  strokeWidth={3}
                  paintOrder="stroke"
                >
                  {z.id}
                </text>
              </g>
            ))}
            {roads.map((r, i) => (
              <polyline key={i} points={pts(r.points)} fill="none" stroke="#facc15" strokeWidth={5} strokeLinejoin="round" />
            ))}
            {pois.map((p) => (
              <circle key={p.id} cx={p.position.x} cy={p.position.y} r={8} fill="#f472b6" stroke="#fff" strokeWidth={2} />
            ))}
            {mode !== 'poi' && current.length > 0 && (
              <>
                <polyline points={pts(current)} fill="none" stroke="#fff" strokeWidth={3} strokeDasharray="8 6" />
                {current.map((p, i) => (
                  <circle key={i} cx={p.x} cy={p.y} r={5} fill="#fff" stroke="#000" strokeWidth={1.5} />
                ))}
              </>
            )}
            {poiPos && <circle cx={poiPos.x} cy={poiPos.y} r={8} fill="#fff" stroke="#f472b6" strokeWidth={3} />}
          </svg>
        </div>
        <p className="mt-2 text-sm text-slate-400">
          Clic pe imagine = punct nou, în coordonate 1000 × 600. Imaginea trebuie să fie în <code>web/public/map.webp</code>.
        </p>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {modeBtn('zona', '1. Zone')}
          {modeBtn('drum', '2. Drumuri')}
          {modeBtn('poi', '3. Magazine și alte puncte')}
        </div>

        {mode === 'zona' && (
          <div className="space-y-2">
            <p className="text-sm text-slate-300">Dă clic pe colțurile zonei, în ordine. Apoi completează și apasă Adaugă.</p>
            <input className={field} placeholder="Nume (ex. Poarta Festivalului)" value={name} onChange={(e) => setName(e.target.value)} />
            <input className={field} placeholder="Id (ex. poarta; gol = automat din nume)" value={idText} onChange={(e) => setIdText(e.target.value)} />
            <button className={btn} onClick={addZone}>Adaugă zona</button>
          </div>
        )}

        {mode === 'drum' && (
          <div className="space-y-2">
            <p className="text-sm text-slate-300">
              Alege cele două zone legate. Clichează doar curbele de pe drum, de la prima zonă spre a doua (capetele se pun singure).
            </p>
            <select className={field} value={from} onChange={(e) => setFrom(e.target.value)}>{zoneOptions}</select>
            <select className={field} value={to} onChange={(e) => setTo(e.target.value)}>{zoneOptions}</select>
            <button className={btn} onClick={addRoad}>Adaugă drumul</button>
          </div>
        )}

        {mode === 'poi' && (
          <div className="space-y-2">
            <p className="text-sm text-slate-300">Dă clic pe locul magazinului (apare un cerc alb), apoi completează.</p>
            <input className={field} placeholder="Nume (ex. Stand merch)" value={name} onChange={(e) => setName(e.target.value)} />
            <select className={field} value={kind} onChange={(e) => setKind(e.target.value as PoiKind)}>
              {POI_KINDS.map((k) => (
                <option key={k} value={k}>{k}</option>
              ))}
            </select>
            <select className={field} value={poiZone} onChange={(e) => setPoiZone(e.target.value)}>{zoneOptions}</select>
            <button className={btn} onClick={addPoi}>Adaugă punctul</button>
          </div>
        )}

        <div className="flex gap-2">
          <button className={btn} onClick={() => setCurrent((c) => c.slice(0, -1))}>Anulează ultimul punct</button>
          <button className={btn} onClick={removeLast}>Șterge ultimul element</button>
        </div>

        {msg && <p className="text-sm text-amber-300">{msg}</p>}
        {out.outside.length > 0 && (
          <p className="text-sm text-red-300">
            Atenție: centrul zonei {out.outside.join(', ')} cade în afara poligonului. Redesenează-l mai compact.
          </p>
        )}

        {block('zones.json', 'data/zones.json', out.zonesJson)}
        {block('roads.json', 'data/roads.json', roads)}
        {block('pois.json', 'data/pois.json', pois)}
      </div>
    </div>
  )
}