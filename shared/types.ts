// Contractul de date comun. Îl modifică doar A.
export type ZoneId = string
export type StageId = string

export interface Point { x: number; y: number } // coordonate pe planul SVG

export interface Zone {
  id: ZoneId
  name: string
  neighbors: ZoneId[] // zone legate direct (graful pentru rutare)
  center: Point
  polygon: Point[]    // conturul zonei pe plan
}

export interface Stage { id: StageId; name: string; zoneId: ZoneId }

export interface Artist {
  id: string
  popularity?: number // 1 (local) ... 5 (headliner); dacă lipsește, se calculează din id
  name: string
  genre: string   // rock | pop | electronic | hiphop | folk | jazz
  stageId: StageId
  start: string   // "HH:mm"
  end: string     // "HH:mm"
}

export interface Challenge {
  coins?: number // monede acordate la finalizare; dacă lipsește, = xp
  sponsor?: string // nume FICTIV al sponsorului (fără mărci reale)
  id: string
  title: string
  description: string
  type: string    // visit_stage | visit_zone | discover_genre | avoid_crowd | bring_friend
  zoneId?: ZoneId
  stageId?: StageId
  xp: number
  dynamic?: boolean // true = bonus apărut din aplicație
}

export interface Player {
  coins?: number
  purchasedIds?: string[]
  id: string
  name: string
  xp: number
  level: number
  completedIds: string[]
  genres: string[]
}

export interface CrowdState {
  levels: Record<ZoneId, number> // 0 = gol, 1 = plin
  blocked: ZoneId[]              // zone blocate de organizator
  counts?: Record<ZoneId, number> // persoane raportate pe zonă
}

export interface Route { path: ZoneId[]; cost: number }

export interface Recommendation { artistId: string; score: number; reason: string }

export interface AppNotification { id: string; text: string; at: number; kind: string }

export interface Friend { id: string; name: string; zoneId: ZoneId }

// Semnături (A le implementează, B și C le folosesc)
export type FindRoute = (from: ZoneId, to: ZoneId, zones: Zone[], crowd: CrowdState) => Route | null

export interface Presence { userId: string; zoneId: ZoneId; at: number }

export interface ShopItem {
  id: string
  name: string
  description: string
  cost: number // în monede
}

export interface RoadEdge {
  from: ZoneId
  to: ZoneId
  points: Point[] // de la centrul zonei "from" la centrul zonei "to", pe planul de 1000 x 600
}

export type PoiType = 'shop' | 'food' | 'toilet' | 'medical' | 'charging' | 'info'

export interface Poi {
  id: string
  name: string
  type: PoiType
  zoneId: ZoneId
  position: Point // pe planul de 1000 x 600
}

export interface PersonRef { code: string; name: string }

export interface FriendInfo {
  code: string
  name: string
  online: boolean
  zoneId: ZoneId | null // doar dacă prietenul a bifat „Arată-mi locația"
}

export interface ProfileState {
  code: string
  name: string
  share: boolean
  friends: FriendInfo[]
  incoming: PersonRef[] // cereri primite
  outgoing: PersonRef[] // cereri trimise
}