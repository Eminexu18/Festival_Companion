import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import './leafletGlobal'
import 'leaflet-rotate'
import './festivalMap.css'
import type { CrowdState, FriendInfo, Point, Poi, PoiType, RoadEdge, Zone, ZoneId } from '@shared/types'
import { findRoute } from '@shared/routing'
import { BAND_COLOR, crowdBand } from '@shared/crowd'
import type { CrowdBand } from '@shared/crowd'
import {
  MAP_H,
  MAP_W,
  TONE_STYLE,
  crowdTone,
  displayName,
  pointAtDistance,
  polylineLength,
  routeToPoints,
  sliceToDistance,
  toLatLng,
  walkingEstimate,
} from './mapGeometry'

const BOUNDS: L.LatLngBoundsExpression = [[0, 0], [MAP_H, MAP_W]]
const NAV_SPEED = 70 // unități de plan / secundă în animația de navigare
const DEFAULT_START: ZoneId = 'entrance'

type Destination = { kind: 'zone'; zoneId: ZoneId } | { kind: 'poi'; poi: Poi }
type PoiFilter = PoiType | 'all'
type Seg = { points: Point[]; band: CrowdBand }

// Metodele adăugate de leaflet-rotate (dacă pluginul nu se încarcă, rotația e pur și simplu ascunsă).
interface RotatableMap {
  setBearing?: (deg: number) => void
  getBearing?: () => number
}
const asRotatable = (m: L.Map) => m as unknown as RotatableMap

// Zoom-ul „pe locul meu”: aproximativ o zonă pe ecran (relativ la zoom-ul care încadrează toată harta).
const focusZoom = (map: L.Map) => Math.min(map.getMaxZoom(), Math.max(map.getMinZoom() + 1.25, 0.5))

// Ultima vedere a hărții (centru, zoom, unghi): se salvează la fiecare mișcare și rămâne cât timp
// aplicația e deschisă. Când schimbi tabul și te întorci, harta revine exact unde era.
let savedView: { center: L.LatLngTuple; zoom: number; bearing: number } | null = null

const POI_STYLE: Record<PoiType, { emoji: string; color: string; label: string }> = {
  food: { emoji: '🍔', color: '#f97316', label: 'Food' },
  shop: { emoji: '🛍️', color: '#8b5cf6', label: 'Shop' },
  toilet: { emoji: '🚻', color: '#0ea5e9', label: 'Toalete' },
  medical: { emoji: '➕', color: '#ef4444', label: 'Medical' },
  info: { emoji: 'ℹ️', color: '#3b82f6', label: 'Info' },
  charging: { emoji: '🔋', color: '#16a34a', label: 'Charging' },
}
const FILTERS: PoiFilter[] = ['all', 'food', 'shop', 'toilet', 'medical', 'info', 'charging']

const USER_ICON = L.divIcon({
  className: '',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  html: '<div class="fc-user"><span class="fc-user-halo"></span><span class="fc-user-dot"></span></div>',
})
const DEST_ICON = L.divIcon({ className: '', iconSize: [26, 26], iconAnchor: [13, 30], html: '<div class="fc-dest"></div>' })

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c)

// Hașura pentru zonele blocate: un <pattern> SVG în renderer-ul Leaflet
function ensureHatchPattern(map: L.Map) {
  const svg = map.getPanes().overlayPane.querySelector('svg')
  if (!svg || svg.querySelector('#fc-hatch')) return
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs')
  defs.innerHTML =
    '<pattern id="fc-hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
    '<rect width="10" height="10" fill="#374151"/><line x1="0" y1="0" x2="0" y2="10" stroke="#9ca3af" stroke-width="4"/></pattern>'
  svg.insertBefore(defs, svg.firstChild)
}

// Segmentele rutei, fiecare cu culoarea aglomerației lui (cea mai aglomerată dintre cele două zone legate).
// Distanța de-a lungul poliliniei până la vârful cel mai apropiat de `target`
function distAlong(points: Point[], target: Point): number {
  let acc = 0
  let best = Infinity
  let at = 0
  points.forEach((p, i) => {
    if (i > 0) acc += Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y)
    const dd = Math.hypot(p.x - target.x, p.y - target.y)
    if (dd < best) {
      best = dd
      at = acc
    }
  })
  return at
}

const REROUTE_LEVEL = 0.7 // de la acest nivel zona e „foarte aglomerată”
const REROUTE_COOLDOWN = 4000 // ms între două recalculări

function buildSegments(path: ZoneId[], roads: RoadEdge[], zoneById: Map<ZoneId, Zone>, crowd: CrowdState): Seg[] {
  const out: Seg[] = []
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i]
    const b = path[i + 1]
    const za = zoneById.get(a)
    const zb = zoneById.get(b)
    if (!za || !zb) continue
    let points: Point[] = [za.center, zb.center]
    for (const r of roads) {
      if (r.points.length < 2) continue
      if (r.from === a && r.to === b) {
        points = r.points
        break
      }
      if (r.from === b && r.to === a) {
        points = [...r.points].reverse()
        break
      }
    }
    const level = Math.max(crowd.levels[a] ?? 0, crowd.levels[b] ?? 0)
    out.push({ points, band: crowdBand(level, false) })
  }
  return out
}

export interface FestivalMapProps {
  zones: Zone[]
  roads: RoadEdge[]
  pois: Poi[]
  crowd: CrowdState
  userZone: ZoneId | null // locația curentă („Sunt aici”); null -> intrarea
  friends?: FriendInfo[]
  onArrive?: (zoneId: ZoneId) => void // la finalul navigării
  onToggleBlock?: (zoneId: ZoneId) => void // opțional: buton de test în card
  requestedDestination?: { zoneId: ZoneId; n: number } | null // cerută din afară (ex. „Modul demo”)
  onRequestHandled?: () => void
  className?: string // înălțimea hărții (ex: "h-[70vh]")
  offline?: boolean // fără semnal: poziția și aglomerația sunt estimate din ultimele date
}

export function FestivalMap({
  zones,
  roads,
  pois,
  crowd,
  userZone,
  friends = [],
  onArrive,
  onToggleBlock,
  requestedDestination,
  onRequestHandled,
  className = 'h-[70vh] min-h-[420px]',
  offline = false,
}: FestivalMapProps) {
  const divRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const zonesLayerRef = useRef<L.LayerGroup | null>(null)
  const poisLayerRef = useRef<L.LayerGroup | null>(null)
  const routeLayerRef = useRef<L.LayerGroup | null>(null)
  const friendsLayerRef = useRef<L.LayerGroup | null>(null)
  const userMarkerRef = useRef<L.Marker | null>(null)
  const doneLineRef = useRef<L.Polyline | null>(null)
  const userPointRef = useRef<Point | null>(null)
  const lastPointKeyRef = useRef('')

  const [selectedZone, setSelectedZone] = useState<ZoneId | null>(null)
  const [destination, setDestination] = useState<Destination | null>(null)
  const [filter, setFilter] = useState<PoiFilter>('all')
  const [navPoints, setNavPoints] = useState<Point[] | null>(null)
  const [navSegs, setNavSegs] = useState<Seg[] | null>(null)
  const [progress, setProgress] = useState(0)
  const [arrived, setArrived] = useState<{ zoneId: ZoneId; point: Point } | null>(null)
  const [notice, setNotice] = useState('')
  const [rerouteNote, setRerouteNote] = useState('')
  const navPathRef = useRef<ZoneId[] | null>(null) // zonele traseului urmat acum
  const [navPath, setNavPath] = useState<ZoneId[] | null>(null) // același traseu, pentru afișare
  const navDistRef = useRef(0) // cât am parcurs din traseul curent
  const lastRerouteRef = useRef(0)
  const [bearing, setBearingState] = useState(0)
  const [canRotate, setCanRotate] = useState(false)

  const zoneById = useMemo(() => new Map(zones.map((z) => [z.id, z] as const)), [zones])

  // De unde pornește utilizatorul
  const startZone: ZoneId | null =
    userZone && zoneById.has(userZone) ? userZone : zoneById.has(DEFAULT_START) ? DEFAULT_START : (zones[0]?.id ?? null)

  const userPoint = useMemo<Point | null>(() => {
    if (!startZone) return null
    if (arrived && arrived.zoneId === startZone) return arrived.point
    return zoneById.get(startZone)?.center ?? null
  }, [startZone, arrived, zoneById])

  const destZoneId = destination ? (destination.kind === 'zone' ? destination.zoneId : destination.poi.zoneId) : null
  const destLabel = destination
    ? destination.kind === 'poi'
      ? destination.poi.name
      : displayName(zoneById.get(destination.zoneId)?.name ?? destination.zoneId)
    : ''
  const destKey = destination ? (destination.kind === 'zone' ? `z:${destination.zoneId}` : `p:${destination.poi.id}`) : ''

  // Dijkstra (A): penalizează aglomerația, evită zonele blocate, folosește lungimea aleilor
  const route = useMemo(
    () => (startZone && destZoneId ? findRoute(startZone, destZoneId, zones, crowd, roads) : null),
    [startZone, destZoneId, zones, crowd, roads],
  )

  // Polilinia continuă pe alei (+ segment final până la POI)
  const routePoints = useMemo<Point[]>(() => {
    if (!route || !destination) return []
    const pts = routeToPoints(route.path, roads, zones)
    const first = pts[0]
    if (userPoint && first && (first.x !== userPoint.x || first.y !== userPoint.y)) pts.unshift(userPoint)
    if (destination.kind === 'poi') pts.push(destination.poi.position)
    return pts
  }, [route, destination, roads, zones, userPoint])

  // Aceleași puncte, dar pe segmente colorate după aglomerație
  const routeSegments = useMemo<Seg[]>(() => {
    if (!route || !destination) return []
    const segs = buildSegments(route.path, roads, zoneById, crowd)
    if (segs.length === 0) return segs
    const out = [...segs]
    const firstPt = out[0].points[0]
    if (userPoint && (firstPt.x !== userPoint.x || firstPt.y !== userPoint.y)) {
      out.unshift({ points: [userPoint, firstPt], band: out[0].band })
    }
    if (destination.kind === 'poi') {
      const last = out[out.length - 1]
      out.push({ points: [last.points[last.points.length - 1], destination.poi.position], band: last.band })
    }
    return out
  }, [route, destination, roads, zoneById, crowd, userPoint])

  const displayPoints = navPoints ?? routePoints
  const drawSegs = navSegs ?? routeSegments
  const estimate = walkingEstimate(polylineLength(displayPoints))

  const goTo = useCallback((d: Destination) => {
    setNavPoints(null)
    setNavSegs(null)
    setProgress(0)
    setDestination(d)
    setSelectedZone(null)
  }, [])

  // Destinație cerută din afară (de exemplu de „Modul demo”)
  useEffect(() => {
    if (!requestedDestination) return
    goTo({ kind: 'zone', zoneId: requestedDestination.zoneId })
    onRequestHandled?.()
  }, [requestedDestination, goTo, onRequestHandled])

  // Poziția mea curentă, ținută într-un ref ca să o poată citi crearea hărții.
  useEffect(() => {
    userPointRef.current = userPoint
  }, [userPoint])

  // ---- Harta: o singură dată ----
  useEffect(() => {
    const el = divRef.current
    if (!el) return undefined
    // leaflet-rotate nu curăță mereu containerul, iar React montează efectul de două ori în dev.
    const stale = el as unknown as { _leaflet_id?: number }
    if (stale._leaflet_id) {
      delete stale._leaflet_id
      el.replaceChildren()
    }

    const map = L.map(el, {
      crs: L.CRS.Simple,
      center: [MAP_H / 2, MAP_W / 2], // pluginul de rotație cere o vedere inițială
      zoom: -1,
      zoomControl: false,
      attributionControl: false,
      maxBounds: BOUNDS,
      maxBoundsViscosity: 1,
      zoomSnap: 0.25,
      minZoom: -3,
      maxZoom: 2,
      // opțiuni leaflet-rotate: rotație cu două degete pe telefon și Shift + tragere pe desktop
      rotate: true,
      touchRotate: true,
      shiftKeyRotate: true,
      rotateControl: false,
      bearing: 0,
    } as L.MapOptions)
    L.control.zoom({ position: 'bottomright' }).addTo(map)
    L.imageOverlay('/map.webp', BOUNDS, { interactive: false }).addTo(map)

    // Rotația: dacă pluginul s-a încărcat, urmărim unghiul ca să-l arătăm în buton.
    const rot = asRotatable(map)
    setCanRotate(typeof rot.setBearing === 'function')
    const syncBearing = () => {
      if (typeof rot.getBearing !== 'function') return
      setBearingState(((Math.round(rot.getBearing()) % 360) + 360) % 360)
    }
    map.on('rotate', syncBearing)

    // Pane-uri proprii: ruta peste zone, utilizatorul peste tot
    const routePane = map.createPane('fc-route')
    routePane.style.zIndex = '450'
    const userPane = map.createPane('fc-user')
    userPane.style.zIndex = '650'

    zonesLayerRef.current = L.layerGroup().addTo(map)
    routeLayerRef.current = L.layerGroup().addTo(map)
    poisLayerRef.current = L.layerGroup().addTo(map)
    friendsLayerRef.current = L.layerGroup().addTo(map)
    userMarkerRef.current = L.marker([MAP_H / 2, MAP_W / 2], {
      icon: USER_ICON,
      pane: 'fc-user',
      interactive: false,
      keyboard: false,
    }).addTo(map)

    map.on('click', () => setSelectedZone(null))

    // Vederea inițială se stabilește abia când containerul are o dimensiune reală:
    // vederea salvată (dacă există), altfel apropiat pe locația mea.
    let initialized = false
    const initView = () => {
      if (initialized) return
      const size = map.getSize()
      if (size.x < 50 || size.y < 50) return
      initialized = true
      map.setMinZoom(map.getBoundsZoom(BOUNDS))
      if (savedView) {
        map.setView(savedView.center, Math.min(map.getMaxZoom(), Math.max(savedView.zoom, map.getMinZoom())), {
          animate: false,
        })
        rot.setBearing?.(savedView.bearing)
      } else if (userPointRef.current) {
        map.setView(toLatLng(userPointRef.current), focusZoom(map), { animate: false })
      } else {
        map.fitBounds(BOUNDS)
      }
    }

    // Vederea se salvează la fiecare mișcare, nu doar la plecare.
    const saveView = () => {
      if (!initialized) return
      try {
        const c = map.getCenter()
        savedView = { center: [c.lat, c.lng], zoom: map.getZoom(), bearing: rot.getBearing?.() ?? 0 }
      } catch {
        /* harta nu avea încă o vedere; nu salvăm nimic */
      }
    }
    map.on('moveend', saveView)
    map.on('zoomend', saveView)
    map.on('rotate', saveView)

    // Harta nu poate fi micșorată sub „toată imaginea”
    const ro = new ResizeObserver(() => {
      map.invalidateSize()
      if (!initialized) {
        initView()
        return
      }
      const fit = map.getBoundsZoom(BOUNDS)
      map.setMinZoom(fit)
      if (map.getZoom() < fit) map.setZoom(fit)
    })
    ro.observe(el)
    initView()
    mapRef.current = map

    return () => {
      saveView()
      ro.disconnect()
      map.off('moveend', saveView)
      map.off('zoomend', saveView)
      map.off('rotate', saveView)
      try {
        map.remove()
      } catch {
        /* pluginul de rotație poate arunca la demontare; ignorăm */
      }
      delete (el as unknown as { _leaflet_id?: number })._leaflet_id
      mapRef.current = null
      zonesLayerRef.current = null
      routeLayerRef.current = null
      poisLayerRef.current = null
      friendsLayerRef.current = null
      userMarkerRef.current = null
      doneLineRef.current = null
    }
  }, [])

  // Când locația mea se schimbă (alegi zona, termini o navigare), harta se mută pe ea.
  // Prima rulare e ignorată: vederea inițială o stabilește crearea hărții.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !userPoint) return
    const key = `${userPoint.x},${userPoint.y}`
    if (lastPointKeyRef.current === '') {
      lastPointKeyRef.current = key
      return
    }
    if (lastPointKeyRef.current === key) return
    lastPointKeyRef.current = key
    if (navPoints || destKey) return
    map.setView(toLatLng(userPoint), Math.max(map.getZoom(), focusZoom(map)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPoint])

  // ---- Zone + heatmap ----
  useEffect(() => {
    const map = mapRef.current
    const layer = zonesLayerRef.current
    if (!map || !layer) return
    layer.clearLayers()

    zones.forEach((z) => {
      const tone = crowdTone(z.id, crowd)
      const { color } = TONE_STYLE[tone]
      const blocked = tone === 'blocked'
      const level = crowd.levels[z.id] ?? 0
      const baseOpacity = blocked ? 0.6 : 0.3
      const selected = z.id === selectedZone

      const poly = L.polygon(z.polygon.map(toLatLng), {
        color: selected ? '#ffffff' : color,
        weight: selected ? 4 : 2,
        opacity: 0.95,
        fillColor: blocked ? 'url(#fc-hatch)' : color,
        fillOpacity: baseOpacity,
        dashArray: blocked ? '6 6' : undefined,
        bubblingMouseEvents: false,
      })
      poly
        .on('click', () => setSelectedZone(z.id))
        .on('mouseover', () => poly.setStyle({ fillOpacity: baseOpacity + 0.15 }))
        .on('mouseout', () => poly.setStyle({ fillOpacity: baseOpacity }))
        .addTo(layer)

      const value = blocked ? 'blocat' : `${Math.round(level * 100)}%`
      L.marker(toLatLng(z.center), {
        icon: L.divIcon({
          className: 'fc-zone-label',
          iconSize: [0, 0],
          html: `<div><span class="fc-dot" style="background:${color}"></span>${escapeHtml(displayName(z.name))} · ${value}</div>`,
        }),
        interactive: false,
        keyboard: false,
      }).addTo(layer)
    })
    ensureHatchPattern(map)
  }, [zones, crowd, selectedZone])

  // ---- POI-uri (filtrate) ----
  useEffect(() => {
    const layer = poisLayerRef.current
    if (!layer) return
    layer.clearLayers()
    pois
      .filter((p) => filter === 'all' || p.type === filter)
      .forEach((p) => {
        const s = POI_STYLE[p.type] ?? POI_STYLE.info
        L.marker(toLatLng(p.position), {
          icon: L.divIcon({
            className: '',
            iconSize: [30, 30],
            iconAnchor: [15, 15],
            html: `<div class="fc-poi" style="background:${s.color}">${s.emoji}</div>`,
          }),
          bubblingMouseEvents: false,
        })
          .bindTooltip(`${escapeHtml(p.name)} · ${s.label}`, { direction: 'top', offset: [0, -14] })
          .on('click', () => goTo({ kind: 'poi', poi: p }))
          .addTo(layer)
      })
  }, [pois, filter, goTo])

  // ---- Prieteni (doar cei care își arată locația) ----
  useEffect(() => {
    const layer = friendsLayerRef.current
    if (!layer) return
    layer.clearLayers()
    friends.forEach((f, i) => {
      const zone = f.online && f.zoneId ? zoneById.get(f.zoneId) : undefined
      if (!zone) return
      const p: Point = { x: zone.center.x + ((i % 3) - 1) * 18, y: zone.center.y + 22 }
      L.marker(toLatLng(p), {
        icon: L.divIcon({
          className: '',
          iconSize: [26, 26],
          iconAnchor: [13, 13],
          html: `<div class="fc-friend">${escapeHtml(f.name.charAt(0).toUpperCase())}</div>`,
        }),
        keyboard: false,
      })
        .bindTooltip(`${escapeHtml(f.name)} · ${escapeHtml(displayName(zone.name))}`, { direction: 'top' })
        .addTo(layer)
    })
  }, [friends, zoneById])

  // ---- Ruta: segmente colorate după aglomerație (contur închis + culoare + flux animat) ----
  useEffect(() => {
    const layer = routeLayerRef.current
    if (!layer) return
    layer.clearLayers()
    doneLineRef.current = null
    if (drawSegs.length === 0) return

    const base = { pane: 'fc-route', interactive: false, lineCap: 'round', lineJoin: 'round' } as const
    // Mai întâi toate contururile, apoi culorile, ca un contur să nu acopere segmentul vecin.
    drawSegs.forEach((s) =>
      L.polyline(s.points.map(toLatLng), { ...base, color: '#0f172a', weight: 12, opacity: 0.75 }).addTo(layer),
    )
    drawSegs.forEach((s) =>
      L.polyline(s.points.map(toLatLng), { ...base, color: BAND_COLOR[s.band], weight: 8, opacity: 1 }).addTo(layer),
    )
    const all = drawSegs.flatMap((s) => s.points).map(toLatLng)
    L.polyline(all, { ...base, color: '#ffffff', weight: 2, opacity: 0.75, className: 'fc-route-flow' }).addTo(layer)
    doneLineRef.current = L.polyline([], { ...base, color: '#94a3b8', weight: 8, opacity: 1 }).addTo(layer)
    L.marker(all[all.length - 1], { icon: DEST_ICON, interactive: false, keyboard: false }).addTo(layer)
  }, [drawSegs])

  // Încadrează ruta când se alege o destinație nouă
  const routePointsRef = useRef(routePoints)
  useEffect(() => {
    routePointsRef.current = routePoints
  }, [routePoints])
  useEffect(() => {
    const map = mapRef.current
    const pts = routePointsRef.current
    if (!map || !destKey || pts.length < 2) return
    map.fitBounds(L.latLngBounds(pts.map(toLatLng)), { padding: [70, 70], maxZoom: 1 })
  }, [destKey])

  // Poziția utilizatorului (când nu navighează)
  useEffect(() => {
    const m = userMarkerRef.current
    if (!m || navPoints || !userPoint) return
    m.setLatLng(toLatLng(userPoint))
  }, [userPoint, navPoints])

  // Ce se întâmplă la sosire (ref actualizat la fiecare render)
  const finishRef = useRef<() => void>(() => {})
  useEffect(() => {
    finishRef.current = () => {
      const end = navPoints ? navPoints[navPoints.length - 1] : undefined
      if (destZoneId && end) setArrived({ zoneId: destZoneId, point: end })
      setNotice(`Ai ajuns: ${destLabel} 🎉`)
      navPathRef.current = null
      setNavPath(null)
      setRerouteNote('')
      setNavPoints(null)
      setNavSegs(null)
      setProgress(0)
      setDestination(null)
      if (destZoneId) onArrive?.(destZoneId)
    }
  })

  // Fără semnal: punctul devine „estimat” (auriu, contur punctat), dar navigarea continuă.
  useEffect(() => {
    userMarkerRef.current?.getElement()?.classList.toggle('fc-user-estimated', offline)
  }, [offline, navPoints])

  // ---- Recalcularea traseului în timpul deplasării ----
  // Când o zonă de pe drumul rămas se blochează sau devine foarte aglomerată, căutăm o
  // variantă din zona următoare (sau din cea anterioară, dacă următoarea e blocată) și
  // continuăm navigarea din poziția curentă pe noul traseu.
  useEffect(() => {
    const path = navPathRef.current
    if (!navPoints || !path || !destZoneId || !destination) return
    if (Date.now() - lastRerouteRef.current < REROUTE_COOLDOWN) return
    const d = navDistRef.current
    const nextIdx = path.findIndex((id, i) => {
      const c = zoneById.get(id)?.center
      return i > 0 && !!c && distAlong(navPoints, c) > d + 1
    })
    if (nextIdx < 0) return
    // Zona-problemă: pe drumul rămas, fără destinație (acolo mergi oricum).
    const isBad = (id: ZoneId) => crowd.blocked.includes(id) || (crowd.levels[id] ?? 0) >= REROUTE_LEVEL
    const bad = path.slice(nextIdx, -1).find(isBad)
    if (!bad) return
    const fromIdx = crowd.blocked.includes(path[nextIdx]) ? nextIdx - 1 : nextIdx
    const alt = findRoute(path[fromIdx], destZoneId, zones, crowd, roads)
    const badName = displayName(zoneById.get(bad)?.name ?? bad)
    const why = crowd.blocked.includes(bad) ? 'blocată' : 'foarte aglomerată'
    if (!alt || alt.path.slice(0, -1).some(isBad)) {
      // Nicio ocolire mai bună: anunțăm o singură dată și continuăm pe traseul actual.
      const note = `⚠ ${badName} e ${why} și nu există ocolire; continuăm pe traseul actual`
      if (crowd.blocked.includes(bad)) {
        lastRerouteRef.current = Date.now()
        setRerouteNote((n) => (n === note ? n : note))
      }
      return
    }
    if (alt.path.join('|') === path.slice(fromIdx).join('|')) return

    const cur = pointAtDistance(navPoints, d)
    const pts = routeToPoints(alt.path, roads, zones)
    if (destination.kind === 'poi') pts.push(destination.poi.position)
    const segs = buildSegments(alt.path, roads, zoneById, crowd)
    const newSegs: Seg[] = segs.length > 0 ? [{ points: [cur, segs[0].points[0]], band: segs[0].band }, ...segs] : []
    if (destination.kind === 'poi' && newSegs.length > 0) {
      const last = newSegs[newSegs.length - 1]
      newSegs.push({ points: [last.points[last.points.length - 1], destination.poi.position], band: last.band })
    }

    lastRerouteRef.current = Date.now()
    navPathRef.current = alt.path
    setNavPath(alt.path)
    navDistRef.current = 0
    doneLineRef.current?.setLatLngs([])
    setRerouteNote(`🔄 Traseu recalculat: ocolim ${badName} (${why})`)
    setProgress(0)
    setNavSegs(newSegs)
    setNavPoints([cur, ...pts])
  }, [crowd, navPoints, destZoneId, destination, zones, roads, zoneById])

  // ---- Navigație animată (requestAnimationFrame) ----
  useEffect(() => {
    if (!navPoints || navPoints.length < 2) return undefined
    const total = polylineLength(navPoints)
    const duration = Math.max(4000, (total / NAV_SPEED) * 1000)
    const t0 = performance.now()
    let raf = 0

    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration)
      const d = total * p
      navDistRef.current = d
      const pos = toLatLng(pointAtDistance(navPoints, d))
      userMarkerRef.current?.setLatLng(pos)
      doneLineRef.current?.setLatLngs(sliceToDistance(navPoints, d).map(toLatLng))
      mapRef.current?.panInside(pos, { padding: [80, 80], animate: false })
      setProgress(p)
      if (p < 1) raf = requestAnimationFrame(tick)
      else finishRef.current()
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [navPoints])

  // Mesajul „Ai ajuns” dispare singur
  useEffect(() => {
    if (!notice) return undefined
    const t = window.setTimeout(() => setNotice(''), 4000)
    return () => window.clearTimeout(t)
  }, [notice])

  const startNav = () => {
    if (routePoints.length < 2) return
    setSelectedZone(null)
    setProgress(0)
    navPathRef.current = route ? route.path : null
    setNavPath(route ? route.path : null)
    navDistRef.current = 0
    setRerouteNote('')
    setNavSegs(routeSegments)
    setNavPoints(routePoints)
  }
  const stopNav = () => {
    navPathRef.current = null
    setNavPath(null)
    setRerouteNote('')
    setNavPoints(null)
    setNavSegs(null)
    setProgress(0)
    doneLineRef.current?.setLatLngs([])
  }
  const cancelRoute = () => {
    stopNav()
    setDestination(null)
  }

  // Revine la locația mea, cu zoom apropiat (păstrează rotația).
  const recenter = () => {
    const map = mapRef.current
    if (!map || !userPoint) return
    map.setView(toLatLng(userPoint), Math.max(map.getZoom(), focusZoom(map)))
  }
  const showAll = () => {
    const map = mapRef.current
    if (!map) return
    asRotatable(map).setBearing?.(0)
    map.fitBounds(BOUNDS)
  }
  const rotateBy = (delta: number) => {
    const map = mapRef.current
    if (!map) return
    const r = asRotatable(map)
    if (typeof r.setBearing === 'function' && typeof r.getBearing === 'function') r.setBearing(r.getBearing() + delta)
  }
  const resetNorth = () => {
    const map = mapRef.current
    if (map) asRotatable(map).setBearing?.(0)
  }

  // ---- Date pentru carduri ----
  const sel = selectedZone ? (zoneById.get(selectedZone) ?? null) : null
  const selTone = sel ? crowdTone(sel.id, crowd) : 'free'
  const selPois = sel ? pois.filter((p) => p.zoneId === sel.id) : []
  const selCount = sel ? crowd.counts?.[sel.id] : undefined
  const crowdedOnRoute = route ? route.path.slice(1).some((id) => crowdTone(id, crowd) === 'high') : false
  const remainingMin = Math.max(1, Math.ceil(estimate.minutes * (1 - progress)))
  const counts = (f: PoiFilter) => (f === 'all' ? pois.length : pois.filter((p) => p.type === f).length)

  const btn = 'rounded-full px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40'
  const round =
    'flex h-10 w-10 items-center justify-center rounded-full border border-slate-600 bg-slate-900/90 text-lg text-white shadow-md hover:bg-slate-800'

  return (
    <div className={`relative overflow-hidden rounded-xl border border-slate-700 bg-slate-900 ${className}`}>
      <div ref={divRef} className="fc-map absolute inset-0 z-0" />

      {/* Filtre POI */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[1000] flex flex-col items-start gap-2 p-2">
        <div className="pointer-events-auto flex max-w-full gap-2 overflow-x-auto pb-1">
          {FILTERS.map((f) => {
            const active = filter === f
            const label = f === 'all' ? 'Toate' : `${POI_STYLE[f].emoji} ${POI_STYLE[f].label}`
            return (
              <button
                key={f}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(f)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium shadow-md transition ${
                  active
                    ? 'border-blue-500 bg-blue-600 text-white'
                    : 'border-slate-600 bg-slate-900/90 text-slate-100 hover:bg-slate-800'
                }`}
              >
                {label} <span className="opacity-70">{counts(f)}</span>
              </button>
            )
          })}
        </div>
        {startZone && (
          <button
            type="button"
            onClick={recenter}
            className="pointer-events-auto rounded-full border border-slate-600 bg-slate-900/90 px-3 py-1 text-xs text-slate-200 shadow-md hover:bg-slate-800"
          >
            📍 Tu: {displayName(zoneById.get(startZone)?.name ?? startZone)}
            {!userZone && <span className="text-slate-400"> (alege „Sunt aici”)</span>}
          </button>
        )}
        {drawSegs.length > 0 && (
          <div className="pointer-events-none flex flex-wrap gap-x-3 gap-y-1 rounded-lg bg-slate-900/85 px-2.5 py-1.5 text-[11px] text-slate-200 shadow-md">
            {(
              [
                ['free', 'Liber'],
                ['busy', 'Aglomerat'],
                ['full', 'Foarte aglomerat'],
              ] as [CrowdBand, string][]
            ).map(([band, label]) => (
              <span key={band} className="flex items-center gap-1">
                <i className="inline-block h-1.5 w-4 rounded" style={{ background: BAND_COLOR[band] }} />
                {label}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Controale de vedere: recentrare, toată harta, rotație */}
      <div className="absolute right-2 top-24 z-[1000] flex flex-col gap-2">
        <button type="button" aria-label="Locația mea" title="Locația mea" onClick={recenter} className={round}>
          🎯
        </button>
        <button type="button" aria-label="Toată harta" title="Toată harta" onClick={showAll} className={round}>
          ⤢
        </button>
        {canRotate && (
          <>
            <button
              type="button"
              aria-label="Rotește la stânga"
              title="Rotește la stânga"
              onClick={() => rotateBy(-30)}
              className={round}
            >
              ↺
            </button>
            <button
              type="button"
              aria-label="Rotește la dreapta"
              title="Rotește la dreapta"
              onClick={() => rotateBy(30)}
              className={round}
            >
              ↻
            </button>
            <button
              type="button"
              aria-label="Nordul în sus"
              title="Nordul în sus"
              onClick={resetNorth}
              className={`${round} flex-col text-[10px] leading-none`}
            >
              <span className="text-base">🧭</span>
              <span>{bearing}°</span>
            </button>
          </>
        )}
      </div>

      {/* Bottom-sheet */}
      <div className="absolute bottom-3 left-3 right-14 z-[1000] sm:right-auto sm:w-96">
        {sel ? (
          <div className="rounded-2xl border border-slate-700 bg-slate-900/95 p-4 text-slate-100 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold">{displayName(sel.name)}</h3>
                <div className="mt-1 flex items-center gap-2 text-sm">
                  <span
                    className="rounded-full px-2 py-0.5 text-xs font-semibold text-white"
                    style={{ background: TONE_STYLE[selTone].color }}
                  >
                    {TONE_STYLE[selTone].label}
                  </span>
                  {selTone !== 'blocked' && (
                    <span className="text-slate-300">{Math.round((crowd.levels[sel.id] ?? 0) * 100)}% aglomerație</span>
                  )}
                  {selCount !== undefined && <span className="text-slate-400">· {selCount} pers.</span>}
                </div>
              </div>
              <button
                type="button"
                aria-label="Închide"
                onClick={() => setSelectedZone(null)}
                className="rounded-full px-2 text-xl leading-none text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                ×
              </button>
            </div>

            {selPois.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {selPois.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => goTo({ kind: 'poi', poi: p })}
                    className="rounded-full bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700"
                  >
                    {POI_STYLE[p.type]?.emoji} {p.name}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={selTone === 'blocked' || sel.id === startZone}
                onClick={() => goTo({ kind: 'zone', zoneId: sel.id })}
                className={`${btn} bg-blue-600 text-white hover:bg-blue-500`}
              >
                {sel.id === startZone ? 'Ești aici' : selTone === 'blocked' ? 'Zonă blocată' : '➜ Navighează aici'}
              </button>
              {onToggleBlock && (
                <button
                  type="button"
                  onClick={() => onToggleBlock(sel.id)}
                  className={`${btn} border border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700`}
                >
                  {selTone === 'blocked' ? 'Deblochează (test)' : 'Blochează (test)'}
                </button>
              )}
            </div>
          </div>
        ) : destination ? (
          <div className="rounded-2xl border border-slate-700 bg-slate-900/95 p-4 text-slate-100 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wide text-slate-400">Spre</p>
                <h3 className="truncate text-lg font-bold">
                  {destination.kind === 'poi' ? `${POI_STYLE[destination.poi.type]?.emoji ?? ''} ` : ''}
                  {destLabel}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Anulează ruta"
                onClick={cancelRoute}
                className="rounded-full px-2 text-xl leading-none text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                ×
              </button>
            </div>

            {!route && !navPoints ? (
              <p className="mt-2 text-sm text-red-300">Nu există rută: destinația e blocată sau inaccesibilă.</p>
            ) : displayPoints.length < 2 ? (
              <p className="mt-2 text-sm text-green-300">Ești deja aici. 🎉</p>
            ) : (
              <>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-green-400">
                    ~{navPoints ? remainingMin : estimate.minutes} min
                  </span>
                  <span className="text-sm text-slate-300">
                    de mers · {navPoints ? Math.round(estimate.meters * (1 - progress)) : estimate.meters} m
                  </span>
                </div>
                <p className="mt-1 truncate text-xs text-slate-400">
                  {(navPoints && navPath ? navPath : (route?.path ?? []))
                    .map((id) => displayName(zoneById.get(id)?.name ?? id))
                    .join(' → ')}
                </p>
                {navPoints && rerouteNote && (
                  <p className="mt-1 text-xs font-semibold text-pink-300">{rerouteNote}</p>
                )}
                {offline && (
                  <p className="mt-1 text-xs text-amber-300">
                    📡 Fără semnal ·{' '}
                    {navPoints
                      ? 'poziție estimată din viteza de mers și traseu'
                      : 'ruta e calculată din ultimele date primite'}
                  </p>
                )}
                {crowdedOnRoute && (
                  <p className="mt-1 text-xs text-amber-300">⚠ Traseul trece printr-o zonă aglomerată.</p>
                )}

                {navPoints && (
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-700">
                    <div className="h-2 rounded-full bg-blue-500" style={{ width: `${Math.round(progress * 100)}%` }} />
                  </div>
                )}

                <div className="mt-3 flex gap-2">
                  {navPoints ? (
                    <button type="button" onClick={stopNav} className={`${btn} bg-red-600 text-white hover:bg-red-500`}>
                      ■ Oprește
                    </button>
                  ) : (
                    <button type="button" onClick={startNav} className={`${btn} bg-blue-600 text-white hover:bg-blue-500`}>
                      ▶ Pornește navigarea
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        ) : notice ? (
          <div className="inline-block rounded-full bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-2xl">
            {notice}
          </div>
        ) : null}
      </div>
    </div>
  )
}