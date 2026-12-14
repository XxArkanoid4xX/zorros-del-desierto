import { sectorIds, sectors, type Sector } from '../data/sectors.ts'
import { at, backOfStand, floor, lengthAt, type Point } from '../model/layout.ts'

export const plazaHeight = -0.075
export const entrances = {
  pacifico: {
    id: 'P',
    name: 'Ingreso Pacífico',
    detail: 'Poniente · ubicación estimada en la maqueta',
    t: 0.78,
    stairStart: 0.49,
  },
  andes: {
    id: 'A',
    name: 'Ingreso Andes',
    detail: 'Oriente · ubicación estimada en la maqueta',
    t: 0.22,
    stairStart: 0.5,
  },
  norte: {
    id: 'N',
    name: 'Ingreso Galería Norte',
    detail: 'Norte · el sector habilitado depende del evento',
    t: 0.35,
    stairStart: 0.69,
  },
  sur: {
    id: 'S',
    name: 'Ingreso Galería Sur',
    detail: 'Sur · el sector habilitado depende del evento',
    t: 0.67,
    stairStart: 0.31,
  },
} as const
export const gateT = (id: Sector) => entrances[id].t
export const landingLevel = (id: Sector) => floor(id, sectors[id].rows + 1)
export const stairRadius = (id: Sector) => backOfStand(id) + 5.4
export const gateHalfT = (id: Sector) => 1.38 / lengthAt(id, stairRadius(id))

export const bounds = { west: 65, east: 67, north: 86, south: 87 }
export function exteriorRadius(id: Sector) {
  return bounds[({ pacifico: 'west', andes: 'east', norte: 'north', sur: 'south' } as const)[id]]
}
export function stairPoints(id: Sector): Point[] {
  const { t, stairStart } = entrances[id]
  const height = landingLevel(id)
  const steps = Math.ceil((height - plazaHeight) / 0.202)
  return Array.from({ length: steps + 1 }, (_, i) => {
    const f = i / steps
    return at(
      id,
      stairStart + f * (t - stairStart),
      stairRadius(id),
      plazaHeight + f * (height - plazaHeight),
    )
  })
}
export function exteriorGate(id: Sector) {
  return at(id, entrances[id].stairStart, exteriorRadius(id), plazaHeight)
}
export function entranceMarkers() {
  return sectorIds.map((key) => ({ key, ...entrances[key], point: exteriorGate(key) }))
}
