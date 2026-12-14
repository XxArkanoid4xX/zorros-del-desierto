import { sectors, type Sector } from '../data/sectors.ts'

export type Point = [number, number, number]
export type SeatLocation = { x: number; y: number; z: number; angle: number }
export const step = 0.78
export const firstFloor = 1.33

export function floor(id: Sector, row: number) {
  return firstFloor + (row - 1) * (sectors[id].side ? 0.405 : 0.455)
}

export function radius(id: Sector, row: number) {
  return sectors[id].front + (row - 0.53) * step
}

// +X toward Andes and +Z toward the south goal. Lateral axes follow the pitch.
export function lengthAt(id: Sector, r: number) {
  const s = sectors[id]
  return s.length + Math.max(0, r - s.front) * (s.side ? 0.53 : 0.6)
}

export function location(id: Sector, t: number, r: number, y: number): SeatLocation {
  const s = sectors[id]
  const u = (t - 0.5) * lengthAt(id, r)
  return s.side
    ? { x: s.sign * r, y, z: u, angle: (s.sign * Math.PI) / 2 }
    : { x: u, y, z: s.sign * r, angle: s.sign === 1 ? 0 : Math.PI }
}

export function at(id: Sector, t: number, r: number, y: number): Point {
  const { x, z } = location(id, t, r, y)
  return [x, y, z]
}

export function eye(seat: { position: SeatLocation }): Point {
  const { x, y, z } = seat.position
  return [x, y + 1.21, z]
}

export function passage(id: Sector, row: number, block: number) {
  return row >= 12 && row <= 15 && block % 2 === (sectors[id].side ? 0 : 1)
}

export function backOfStand(id: Sector) {
  return sectors[id].front + step * sectors[id].rows
}
