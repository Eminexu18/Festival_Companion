import type { Zone } from '@shared/types'

// Date de test pe un plan de 1000 x 600. Vecinii sunt simetrici.
export const mockZones: Zone[] = [
  { id: 'z1', name: 'Intrare', neighbors: ['z2', 'z3'], center: { x: 100, y: 300 }, polygon: [] },
  { id: 'z2', name: 'Scena principală', neighbors: ['z1', 'z3', 'z4'], center: { x: 500, y: 150 }, polygon: [] },
  { id: 'z3', name: 'Zona food', neighbors: ['z1', 'z2', 'z5'], center: { x: 500, y: 450 }, polygon: [] },
  { id: 'z4', name: 'Scena secundară', neighbors: ['z2', 'z5'], center: { x: 850, y: 150 }, polygon: [] },
  { id: 'z5', name: 'Zona chill', neighbors: ['z3', 'z4'], center: { x: 850, y: 450 }, polygon: [] },
]