import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { Zone, ZoneId, CrowdState, Route, Point } from '@shared/types'

const W = 1000
const H = 600

// Planul: y crește în jos. Leaflet (CRS.Simple): lat crește în sus
const toLatLng = (p: Point): L.LatLngTuple => [H - p.y, p.x]

// Culoare după aglomerație (0 = gol, 1 = plin)
function zoneColor(level: number, blocked: boolean): string {
  if (blocked) return '#6b7280'
  if (level < 0.4) return '#22c55e'
  if (level < 0.7) return '#f59e0b'
  return '#ef4444'
}

interface Props {
  zones: Zone[]
  crowd: CrowdState
  route?: Route | null
  onZoneClick?: (id: ZoneId) => void
}

export function FestivalMap({ zones, crowd, route, onZoneClick }: Props) {
  const divRef = useRef<HTMLDivElement>(null)
  const layerRef = useRef<L.LayerGroup | null>(null)
  // Callback-ul ținut în ref, ca să nu redesenăm harta la fiecare render
  const clickRef = useRef(onZoneClick)

  useEffect(() => {
    clickRef.current = onZoneClick
  }, [onZoneClick])

  // Creăm harta o singură dată
  useEffect(() => {
    if (!divRef.current) return
    const bounds: L.LatLngBoundsExpression = [[0, 0], [H, W]]
    const map = L.map(divRef.current, {
      crs: L.CRS.Simple,
      minZoom: -2,
      maxZoom: 2,
      maxBounds: bounds,
      attributionControl: false,
    })
    // Fundalul planului (SVG vectorial)
    L.rectangle(bounds, { color: '#94a3b8', weight: 2, fillColor: '#f1f5f9', fillOpacity: 1, interactive: false }).addTo(map)
    map.fitBounds(bounds)
    layerRef.current = L.layerGroup().addTo(map)
    return () => {
      map.remove()
      layerRef.current = null
    }
  }, [])

  // Redesenăm zonele și ruta când se schimbă datele
  useEffect(() => {
    const layer = layerRef.current
    if (!layer) return
    layer.clearLayers()

    const centers = new Map<ZoneId, Point>()
    zones.forEach((z) => {
      centers.set(z.id, z.center)
      const level = crowd.levels[z.id] ?? 0
      const blocked = crowd.blocked.includes(z.id)
      const color = zoneColor(level, blocked)
      L.polygon(z.polygon.map(toLatLng), { color, fillColor: color, fillOpacity: 0.45, weight: 2 })
        .bindTooltip(`${z.name} · ${Math.round(level * 100)}%${blocked ? ' · blocată' : ''}`)
        .on('click', () => clickRef.current?.(z.id))
        .addTo(layer)
    })

    if (route && route.path.length > 1) {
      const pts = route.path
        .map((id) => centers.get(id))
        .filter((p): p is Point => p !== undefined)
        .map(toLatLng)
      if (pts.length > 1) {
        L.polyline(pts, { color: '#2563eb', weight: 5, dashArray: '10 6' }).addTo(layer)
        L.circleMarker(pts[0], { radius: 7, color: '#2563eb', fillOpacity: 1 }).addTo(layer)
        L.circleMarker(pts[pts.length - 1], { radius: 7, color: '#1e3a8a', fillOpacity: 1 }).addTo(layer)
      }
    }
  }, [zones, crowd, route])

  return <div ref={divRef} className="h-120 w-full rounded-lg border" />
}