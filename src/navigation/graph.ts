import type { Point } from '../model/layout.ts'

export type Travel = 'plaza' | 'gate' | 'stairs' | 'ramp' | 'concourse' | 'row' | 'seat'
export type Node = { id: string; point: Point }
export type Edge = { from: string; to: string; kind: Travel; points: Point[]; length: number }
export type Graph = { nodes: Map<string, Node>; edges: Map<string, Edge[]> }
export const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
export const lengthOf = (points: Point[]) =>
  points.slice(1).reduce((sum, p, i) => sum + distance(p, points[i]), 0)
export function graph(): Graph {
  return { nodes: new Map(), edges: new Map() }
}
export function addNode(graph: Graph, id: string, point: Point) {
  graph.nodes.set(id, { id, point })
  graph.edges.set(id, [])
  return id
}
export function connect(graph: Graph, from: string, to: string, kind: Travel, points?: Point[]) {
  const path = points ?? [graph.nodes.get(from)!.point, graph.nodes.get(to)!.point]
  const length = lengthOf(path)
  graph.edges.get(from)!.push({ from, to, kind, points: path, length })
  graph.edges.get(to)!.push({ from: to, to: from, kind, points: [...path].reverse(), length })
}

export function shortestPath(net: Graph, start: string, target: string, avoidStairs = false) {
  const cost = new Map([[start, 0]])
  const previous = new Map<string, Edge>()
  const open = new Set([start])
  while (open.size) {
    let current = '',
      best = Infinity
    for (const key of open) {
      const weight = cost.get(key)!
      if (weight < best) {
        current = key
        best = weight
      }
    }
    if (current === target) {
      const result: Edge[] = []
      while (current !== start) {
        const link = previous.get(current)!
        result.push(link)
        current = link.from
      }
      return result.reverse()
    }
    open.delete(current)
    for (const edge of net.edges.get(current) ?? []) {
      if (avoidStairs && edge.kind === 'stairs') continue
      const total = best + edge.length * (edge.kind === 'stairs' ? 1.22 : 1)
      if (total >= (cost.get(edge.to) ?? Infinity)) continue
      cost.set(edge.to, total)
      previous.set(edge.to, edge)
      open.add(edge.to)
    }
  }
}
