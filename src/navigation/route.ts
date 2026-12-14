import { sectorIds, sectors, type Seat, type Sector } from '../data/inventory.ts'
import {
  at,
  backOfStand,
  floor,
  firstFloor,
  lengthAt,
  passage,
  step,
  type Point,
} from '../model/layout.ts'
import {
  bounds,
  entrances,
  exteriorGate,
  gateT,
  landingLevel,
  plazaHeight,
  stairPoints,
} from './entrances.ts'
import { addNode, connect, distance, graph, lengthOf, shortestPath, type Edge } from './graph.ts'

export function routeGraph(seat: Seat) {
  const net = graph()
  const corners: Point[] = [
    [-bounds.west, plazaHeight, -bounds.north],
    [bounds.east, plazaHeight, -bounds.north],
    [bounds.east, plazaHeight, bounds.south],
    [-bounds.west, plazaHeight, bounds.south],
  ]
  corners.forEach((point, index) => addNode(net, 'corner:' + index, point))
  const perimeter: Sector[] = ['norte', 'andes', 'sur', 'pacifico']
  perimeter.forEach((id, index) => {
    const exterior = addNode(net, id + ':outside', exteriorGate(id))
    connect(net, 'corner:' + index, exterior, 'plaza')
    connect(net, exterior, 'corner:' + ((index + 1) % 4), 'plaza')
  })

  const id = seat.sector
  const s = sectors[id]
  const flight = stairPoints(id)
  const base = addNode(net, 'access', flight[0])
  connect(net, id + ':outside', base, 'gate')
  const top = addNode(net, 'landing', flight.at(-1)!)
  connect(net, base, top, 'stairs', flight)

  const rear = backOfStand(id) + 0.88
  const rearY = landingLevel(id)
  const corridor = addNode(net, 'concourse', at(id, gateT(id), rear, rearY))
  connect(net, top, corridor, 'concourse')

  // Approach portal rows from the unobstructed end of the seating row.
  const aisles = passage(id, seat.row, seat.block) ? [seat.block] : [seat.block - 1, seat.block]
  const r = s.front + (seat.row - 1) * step + 0.07
  const y = floor(id, seat.row)
  const position = s.side ? seat.position.z : seat.position.x
  const targetT = 0.5 + position / lengthAt(id, r)
  const destination = addNode(net, 'destination', [seat.position.x, y, seat.position.z])
  for (const aisle of aisles) {
    const t = aisle / s.blocks
    const upper = addNode(net, 'upper:' + aisle, at(id, t, rear, rearY))
    connect(net, corridor, upper, 'concourse')
    const row = addNode(net, 'row:' + aisle, at(id, t, r, y))
    const stairs: Point[] = [net.nodes.get(upper)!.point]
    const rise = (rearY - firstFloor) / s.rows / 2
    for (let i = s.rows * 2; i > (seat.row - 1) * 2; i--)
      stairs.push(at(id, t, s.front + (i * step) / 2 + 0.015, firstFloor + i * rise + 0.03))
    stairs.push(net.nodes.get(row)!.point)
    connect(net, upper, row, 'stairs', stairs)
    const place = addNode(net, 'place:' + aisle, at(id, targetT, r, y))
    connect(net, row, place, 'row')
    connect(net, place, destination, 'seat')
  }
  return net
}

const labels = {
  plaza: 'Explanada exterior',
  gate: 'Punto de ingreso',
  stairs: 'Escaleras',
  ramp: 'Rampa',
  concourse: 'Pasillo de distribución',
  row: 'Fila',
  seat: 'Butaca',
} as const

function instruction(edge: Edge, entry: Sector, seat: Seat) {
  const sector = sectors[seat.sector].name
  switch (edge.kind) {
    case 'plaza':
      return `Desde ${entrances[entry].name}, sigue el paseo exterior hacia ${sector}.`
    case 'gate':
      return `Cruza el punto de ingreso orientativo hacia ${sector}.`
    case 'stairs':
      return edge.from === 'access'
        ? 'Sube la escalera hasta el pasillo superior.'
        : `Baja por la escalera hasta la fila ${seat.row}.`
    case 'ramp':
      return 'Continúa por la rampa indicada.'
    case 'concourse':
      return `Sigue el pasillo superior hacia ${sector}.`
    case 'row':
      return `Avanza por la fila ${seat.row} hasta la localidad ${seat.number}.`
    case 'seat':
      return `Llegaste a la butaca ${seat.number} en ${sector}.`
  }
}

export function findRoute(entry: Sector, seat: Seat, avoidStairs = false, net = routeGraph(seat)) {
  const edges = shortestPath(net, entry + ':outside', 'destination', avoidStairs)
  if (!edges) return
  const merged: Edge[] = []
  for (const edge of edges) {
    const last = merged.at(-1)
    if (last?.kind === edge.kind) {
      last.points.push(...edge.points.slice(1))
      last.length += edge.length
      last.to = edge.to
    } else merged.push({ ...edge, points: [...edge.points] })
  }
  const steps = merged.map((edge) => ({
    ...edge,
    name: labels[edge.kind],
    text: instruction(edge, entry, seat),
    change: edge.points.at(-1)![1] - edge.points[0][1],
  }))
  const points = steps.flatMap((segment, index) => (index ? segment.points.slice(1) : segment.points))
  return { steps, points, length: lengthOf(points) }
}

export type SeatRoute = NonNullable<ReturnType<typeof findRoute>>

export function rankEntrances(seat: Seat, avoidStairs = false) {
  const net = routeGraph(seat)
  return sectorIds
    .flatMap((entry) => {
      const route = findRoute(entry, seat, avoidStairs, net)
      return route ? [{ entry, route }] : []
    })
    .sort((a, b) => a.route.length - b.route.length)
}

export function pointAlong(points: Point[], offset: number): Point {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i]
    const length = distance(a, b)
    if (length > 0 && offset <= length) {
      const t = Math.max(0, offset / length)
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
    }
    offset -= length
  }
  return points.at(-1)!
}
