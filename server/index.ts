import express from 'express'
import cors from 'cors'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { Server } from 'socket.io'
import { aggregateCrowd } from '../shared/crowd.ts'
import { blockZone, createInitialCrowd, unblockZone } from '../shared/simulation.ts'
import type { CrowdState, Presence, Zone } from '../shared/types.ts'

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

const presences = new Map<string, Presence>()
let crowd: CrowdState = createInitialCrowd(zones)

// Vizitatori virtuali: se mută între zone vecine, cu atracție către o zonă "fierbinte" care se schimbă.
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

io.on('connection', (socket) => {
  socket.emit('crowd:update', crowd)

  // Un utilizator raportează în ce zonă se află (doar zona, anonim; valabil 60 de secunde).
  socket.on('presence:report', (zoneId: unknown) => {
    if (!isZone(zoneId)) return
    presences.set(socket.id, { userId: socket.id, zoneId, at: Date.now() })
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

  socket.on('disconnect', () => {
    presences.delete(socket.id)
  })
})

app.get('/', (_req, res) => {
  res.json({ ok: true, hotZone, crowd })
})

const PORT = Number(process.env.PORT) || 3001
httpServer.listen(PORT, () => console.log(`Server pornit pe portul ${PORT}`))