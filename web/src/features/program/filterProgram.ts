// web/src/features/program/filterProgram.ts
import type { Artist, StageId } from '@shared/types'

// Filtre program: toate opționale
export interface ProgramFilters {
  stageId?: StageId
  time?: string // "HH:mm": cine cântă la ora asta
  from?: string // "HH:mm": începutul intervalului
  to?: string // "HH:mm": sfârșitul intervalului
}

// "HH:mm" -> minute de la miezul nopții
export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

// Interval în minute. Dacă se termină după miezul nopții, adunăm 24h
function span(a: Artist): [number, number] {
  const start = toMinutes(a.start)
  let end = toMinutes(a.end)
  if (end <= start) end += 24 * 60
  return [start, end]
}

// Cântă la ora t? Verificăm și t + 24h, pentru seturile de după miezul nopții
function playsAt(a: Artist, t: number): boolean {
  const [s, e] = span(a)
  return (t >= s && t < e) || (t + 1440 >= s && t + 1440 < e)
}

// Se suprapune cu intervalul [from, to)?
function overlaps(a: Artist, from: number, to: number): boolean {
  const [s, e] = span(a)
  const end = to <= from ? to + 1440 : to
  return s < end && e > from
}

export function filterProgram(artists: Artist[], filters: ProgramFilters): Artist[] {
  const { stageId, time, from, to } = filters
  return artists
    .filter((a) => !stageId || a.stageId === stageId)
    .filter((a) => !time || playsAt(a, toMinutes(time)))
    .filter((a) => !from || !to || overlaps(a, toMinutes(from), toMinutes(to)))
    .sort((a, b) => toMinutes(a.start) - toMinutes(b.start))
}
