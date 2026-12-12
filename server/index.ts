import express from 'express'
import cors from 'cors'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { Server } from 'socket.io'
import { aggregateCrowd } from '../shared/crowd.ts'
import { blockZone, createInitialCrowd, unblockZone } from '../shared/simulation.ts'
import type { CrowdState, FriendInfo, PersonRef, Presence, ProfileState, Zone } from '../shared/types.ts'

const zones = JSON.parse(
  readFileSync(new URL('../data/zones.json', import.meta.url), 'utf-8'),
) as Zone[]

const app = express()
app.use(cors())
const httpServer = createServer(app)
const io = new Server(httpServer, { cors: { origin: '*' } })

const CAPACITY = 8 // persoane pe zonă la care o considerăm plină
const BOTS = 24
const TICK_MS = 3000
const capacity = Object.fromEntries(zones.map((z) => [z.id, CAPACITY]))

const isZone = (v: unknown): v is string => typeof v === 'string' && zones.some((z) => z.id === v)

// ---------- Panou organizator ----------
// PIN-ul se schimbă pe Render: Environment → ORGANIZER_PIN. Valoarea implicită e doar pentru demo.
const ORGANIZER_PIN = process.env.ORGANIZER_PIN ?? '2026'
const ackOf = (ack: unknown) => (typeof ack === 'function' ? (ack as (r: unknown) => void) : () => {})

const presences = new Map<string, Presence>()
let crowd: CrowdState = createInitialCrowd(zones)

// ---------- Vizitatori virtuali (aglomerație) ----------
const botZone = new Map<string, string>()
for (let i = 0; i < BOTS; i++) botZone.set(`bot-${i}`, zones[i % zones.length].id)
let hotZone = zones[1]?.id ?? zones[0].id

setInterval(() => {
  hotZone = zones[Math.floor(Math.random() * zones.length)].id
}, 45_000)

function moveBots(now: number) {
  for (const [id, zoneId] of botZone) {
    const zone = zones.find((z) => z.id === zoneId)
    if (!zone) continue
    const mustLeave = crowd.blocked.includes(zoneId)
    if (mustLeave || Math.random() < 0.35) {
      const pick =
        Math.random() < 0.4 ? hotZone : zone.neighbors[Math.floor(Math.random() * zone.neighbors.length)]
      if (pick && !crowd.blocked.includes(pick)) botZone.set(id, pick)
    }
    presences.set(id, { userId: id, zoneId: botZone.get(id) ?? zoneId, at: now })
  }
}

setInterval(() => {
  const now = Date.now()
  moveBots(now)
  crowd = aggregateCrowd([...presences.values()], zones, crowd, now, capacity)
  io.emit('crowd:update', crowd)
}, TICK_MS)

// ---------- Profile și prieteni ----------
interface Profile {
  code: string
  name: string
  share: boolean
  zoneId: string | null
  known: boolean // true = s-a înregistrat sau e virtual; false = doar un cod pomenit de altcineva
  virtual: boolean
  friends: Set<string>
  incoming: Set<string>
  outgoing: Set<string>
}

const ANA = 'ANA001'
const MIHAI = 'MIH002'

const profiles = new Map<string, Profile>()
const socketOf = new Map<string, string>() // cod -> socket.id
const codeOf = new Map<string, string>() // socket.id -> cod

const newProfile = (code: string, name: string, known: boolean, virtual = false): Profile => ({
  code,
  name,
  share: false,
  zoneId: null,
  known,
  virtual,
  friends: new Set(),
  incoming: new Set(),
  outgoing: new Set(),
})

const ana = newProfile(ANA, 'Ana (virtual)', true, true)
ana.share = true
ana.zoneId = zones[0].id
const mihai = newProfile(MIHAI, 'Mihai (virtual)', true, true)
mihai.share = true
mihai.zoneId = zones[3 % zones.length].id
profiles.set(ANA, ana)
profiles.set(MIHAI, mihai)

const cleanCode = (v: unknown) => {
  if (typeof v !== 'string') return ''
  const c = v.trim().toUpperCase()
  return /^[A-Z0-9]{4,8}$/.test(c) ? c : ''
}
const cleanName = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 20) || 'Prieten' : 'Prieten')

function stateOf(p: Profile): ProfileState {
  const ref = (c: string): PersonRef => ({ code: c, name: profiles.get(c)?.name ?? c })
  const friends: FriendInfo[] = [...p.friends].map((c) => {
    const f = profiles.get(c)
    return {
      code: c,
      name: f?.name ?? c,
      online: !!f && (f.virtual || socketOf.has(c)),
      zoneId: f && f.share ? f.zoneId : null,
    }
  })
  return {
    code: p.code,
    name: p.name,
    share: p.share,
    friends,
    incoming: [...p.incoming].map(ref),
    outgoing: [...p.outgoing].map(ref),
  }
}

function pushState(code: string) {
  const p = profiles.get(code)
  const sid = socketOf.get(code)
  if (p && sid) io.to(sid).emit('profile:state', stateOf(p))
}

function pushWithFriends(code: string) {
  pushState(code)
  profiles.get(code)?.friends.forEach((c) => pushState(c))
}

function link(a: string, b: string) {
  const pa = profiles.get(a)
  const pb = profiles.get(b)
  if (!pa || !pb) return
  pa.friends.add(b)
  pb.friends.add(a)
  pa.incoming.delete(b)
  pa.outgoing.delete(b)
  pb.incoming.delete(a)
  pb.outgoing.delete(a)
}

function unlink(a: string, b: string) {
  profiles.get(a)?.friends.delete(b)
  profiles.get(b)?.friends.delete(a)
}

// Prietenii virtuali se mută între zone vecine, o dată la 6 secunde.
setInterval(() => {
  for (const code of [ANA, MIHAI]) {
    const p = profiles.get(code)
    if (!p) continue
    const zone = zones.find((z) => z.id === p.zoneId)
    const options = zone?.neighbors.filter((n) => !crowd.blocked.includes(n)) ?? []
    if (options.length > 0 && Math.random() < 0.5) {
      p.zoneId = options[Math.floor(Math.random() * options.length)]
    }
    p.friends.forEach((c) => pushState(c))
  }
}, 6000)

// ---------- Conexiuni ----------
io.on('connection', (socket) => {
  socket.emit('crowd:update', crowd)

  // Raportarea zonei în care mă aflu (doar zona, anonim; valabil 60 de secunde).
  socket.on('presence:report', (zoneId: unknown) => {
    if (!isZone(zoneId)) return
    presences.set(socket.id, { userId: socket.id, zoneId, at: Date.now() })
    const code = codeOf.get(socket.id)
    const me = code ? profiles.get(code) : undefined
    if (me) {
      me.zoneId = zoneId
      me.friends.forEach((c) => pushState(c))
    }
  })

  // Organizatorul blochează sau deblochează o zonă.
  socket.on('crowd:block', (zoneId: unknown) => {
    if (!isZone(zoneId)) return
    crowd = blockZone(crowd, zoneId)
    io.emit('crowd:update', crowd)
  })
  socket.on('crowd:unblock', (zoneId: unknown) => {
    if (!isZone(zoneId)) return
    crowd = unblockZone(crowd, zoneId)
    io.emit('crowd:update', crowd)
  })

  // Organizatorul se autentifică cu PIN.
  socket.on('organizer:login', (pin: unknown, ack: unknown) => {
    ackOf(ack)({ ok: pin === ORGANIZER_PIN })
  })

  // Alertă către toți participanții conectați (necesită PIN).
  socket.on('organizer:announce', (payload: unknown, ack: unknown) => {
    const reply = ackOf(ack)
    const p = (payload ?? {}) as { pin?: unknown; title?: unknown; text?: unknown }
    if (p.pin !== ORGANIZER_PIN) return reply({ ok: false, reason: 'PIN greșit' })
    const title = typeof p.title === 'string' ? p.title.trim().slice(0, 80) : ''
    const text = typeof p.text === 'string' ? p.text.trim().slice(0, 240) : ''
    if (!title || !text) return reply({ ok: false, reason: 'mesaj gol' })
    io.emit('announcement', { id: `ann-${Date.now()}`, title, text })
    reply({ ok: true })
  })

  // Înregistrarea profilului. Prietenii salvați pe telefon se restaurează (serverul uită totul la repornire).
  socket.on('profile:register', (payload: unknown) => {
    const p = (payload ?? {}) as { code?: unknown; name?: unknown; friends?: unknown; share?: unknown }
    const code = cleanCode(p.code)
    if (!code || profiles.get(code)?.virtual) return

    const prevSocket = socketOf.get(code)
    if (prevSocket && prevSocket !== socket.id) codeOf.delete(prevSocket)
    codeOf.set(socket.id, code)
    socketOf.set(code, socket.id)

    let prof = profiles.get(code)
    const firstTime = !prof?.known
    if (!prof) {
      prof = newProfile(code, cleanName(p.name), true)
      profiles.set(code, prof)
    }
    prof.known = true
    prof.name = cleanName(p.name)
    prof.share = !!p.share
    prof.zoneId = presences.get(socket.id)?.zoneId ?? prof.zoneId

    if (Array.isArray(p.friends)) {
      for (const raw of p.friends.slice(0, 50)) {
        const fc = cleanCode(raw)
        if (!fc || fc === code) continue
        if (!profiles.has(fc)) profiles.set(fc, newProfile(fc, 'Prieten', false))
        link(code, fc)
      }
    }

    pushWithFriends(code)

    // Pentru demo: Mihai îți trimite o cerere de prietenie după câteva secunde.
    if (firstTime) {
      setTimeout(() => {
        const me = profiles.get(code)
        const mi = profiles.get(MIHAI)
        if (!me || !mi || me.friends.has(MIHAI) || me.outgoing.has(MIHAI)) return
        me.incoming.add(MIHAI)
        mi.outgoing.add(code)
        pushState(code)
      }, 8000)
    }
  })

  socket.on('friends:request', (to: unknown) => {
    const me = codeOf.get(socket.id)
    const pm = me ? profiles.get(me) : undefined
    if (!me || !pm) return
    const code = cleanCode(to)
    const pt = profiles.get(code)
    if (!code || code === me || !pt || !pt.known) {
      socket.emit('friends:error', 'Nu există niciun utilizator cu acest cod.')
      return
    }
    if (pm.friends.has(code)) {
      socket.emit('friends:error', 'Sunteți deja prieteni.')
      return
    }
    if (pm.incoming.has(code)) {
      // cererile s-au întâlnit: devenim prieteni direct
      link(me, code)
      pushWithFriends(me)
      pushWithFriends(code)
      return
    }
    pm.outgoing.add(code)
    pt.incoming.add(me)
    if (code === ANA) {
      setTimeout(() => {
        link(me, ANA)
        pushWithFriends(me)
      }, 2000)
    }
    pushState(me)
    pushState(code)
  })

  socket.on('friends:respond', (payload: unknown) => {
    const p = (payload ?? {}) as { code?: unknown; accept?: unknown }
    const me = codeOf.get(socket.id)
    const pm = me ? profiles.get(me) : undefined
    const from = cleanCode(p.code)
    if (!me || !pm || !from || !pm.incoming.has(from)) return
    if (p.accept) {
      link(me, from)
    } else {
      pm.incoming.delete(from)
      profiles.get(from)?.outgoing.delete(me)
    }
    pushWithFriends(me)
    pushWithFriends(from)
  })

  socket.on('friends:remove', (code: unknown) => {
    const me = codeOf.get(socket.id)
    const other = cleanCode(code)
    if (!me || !other) return
    unlink(me, other)
    pushWithFriends(me)
    pushWithFriends(other)
  })

  socket.on('friends:share', (share: unknown) => {
    const me = codeOf.get(socket.id)
    const pm = me ? profiles.get(me) : undefined
    if (!me || !pm) return
    pm.share = !!share
    pushWithFriends(me)
  })

  socket.on('disconnect', () => {
    presences.delete(socket.id)
    const code = codeOf.get(socket.id)
    if (!code) return
    codeOf.delete(socket.id)
    if (socketOf.get(code) === socket.id) socketOf.delete(code)
    profiles.get(code)?.friends.forEach((c) => pushState(c))
  })
})

app.get('/', (_req, res) => {
  res.json({ ok: true, hotZone, crowd })
})

const PORT = Number(process.env.PORT) || 3001
httpServer.listen(PORT, () => console.log(`Server pornit pe portul ${PORT}`))