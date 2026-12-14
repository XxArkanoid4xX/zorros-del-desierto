import { location, floor, radius, passage, type SeatLocation } from '../model/layout.ts'
import { sectors, sectorIds, type Sector } from './sectors.ts'
export { sectors, sectorIds, type Sector } from './sectors.ts'

export type Seat = {
  id: string
  sector: Sector
  row: number
  number: number
  block: number
  position: SeatLocation
  category: string
  price: number
  available: boolean
}
export type Inventory = Record<Sector, Seat[][]>
export type Capacities = Record<Sector, number>

export const money = (price: number) => '$' + price.toLocaleString('es-CL')
export function hash(value: number) {
  const n = Math.sin(value * 12.9898 + 78.233) * 43758.5453
  return n - Math.floor(n)
}

function sectorInventory(id: Sector, capacity: number): Seat[][] {
  const sector = sectors[id]
  // Apportion the simulated capacity across sections and account for access portals.
  const cells = Array.from({ length: sector.rows * sector.blocks }, (_, i) => {
    const row = Math.floor(i / sector.blocks) + 1
    const block = (i % sector.blocks) + 1
    const portal = passage(id, row, block)
    return { row, block, portal, weight: (portal ? 0.64 : 1) * (1 + row * 0.005) }
  })
  const weight = cells.reduce((sum, cell) => sum + cell.weight, 0)
  const allocations = cells.map((cell) => {
    const ideal = (capacity * cell.weight) / weight
    const count = Math.floor(ideal)
    return { ...cell, count, fraction: ideal - count }
  })
  const remainder = capacity - allocations.reduce((sum, cell) => sum + cell.count, 0)
  const byFraction = [...allocations].sort((a, b) => b.fraction - a.fraction)
  for (const cell of byFraction.slice(0, remainder)) cell.count++

  const rows = Array.from({ length: sector.rows }, () => [] as Seat[])
  for (const cell of allocations) {
    const { row, block, count, portal } = cell
    const rowSeats = rows[row - 1]
    const preferencial = id === 'pacifico' && (block === 4 || block === 5)
    const first = portal ? 0.38 : 0.071
    for (let index = 0; index < count; index++) {
      const number = rowSeats.length + 1
      const t = (block - 1 + first + ((0.929 - first) * (index + 0.5)) / count) / sector.blocks
      rowSeats.push({
        id: sector.code + '-' + row + '-' + number,
        sector: id,
        row,
        number,
        block,
        position: location(id, t, radius(id, row), floor(id, row)),
        category: preferencial ? 'Preferencial' : sector.side ? 'Tribuna' : 'Galería',
        price: preferencial ? 22000 : sector.price,
        available: index === 0 || hash(sector.code.charCodeAt(0) * 100000 + row * 1000 + number) > 0.22,
      })
    }
  }
  return rows
}

export const referenceCapacities: Capacities = {
  pacifico: sectors.pacifico.capacity,
  andes: sectors.andes.capacity,
  norte: sectors.norte.capacity,
  sur: sectors.sur.capacity,
}

export function makeInventory(capacities: Capacities = referenceCapacities): Inventory {
  return {
    pacifico: sectorInventory('pacifico', capacities.pacifico),
    andes: sectorInventory('andes', capacities.andes),
    norte: sectorInventory('norte', capacities.norte),
    sur: sectorInventory('sur', capacities.sur),
  }
}

export interface Ticketing {
  load(): Promise<Inventory>
  confirm(id: string): Promise<void>
}

const inventory = makeInventory()
const seatsById = new Map(sectorIds.flatMap((id) => inventory[id].flat()).map((seat) => [seat.id, seat]))
export const demo: Ticketing = {
  async load() {
    return inventory
  },
  async confirm(id) {
    if (!seatsById.get(id)?.available) throw new Error('La localidad seleccionada no está disponible.')
  },
}
