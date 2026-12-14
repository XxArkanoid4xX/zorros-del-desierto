import { Group } from 'three'
import { sectorIds } from '../data/sectors'
import { at, backOfStand, type Point } from './layout'
import { gateT, landingLevel, stairPoints } from '../navigation/entrances'
import { Batch } from './geometry'

export function buildCirculation() {
  const concrete = new Batch(),
    rails = new Batch()
  const group = new Group()
  for (const id of sectorIds) {
    const side = id === 'pacifico' || id === 'andes'
    const across = ([x, y, z]: Point, shift: number, rise = 0): Point =>
      side ? [x + shift, y + rise, z] : [x, y + rise, z + shift]
    const flight = stairPoints(id)
    const width = 1.05
    for (let i = 1; i < flight.length; i++) {
      const from = flight[i - 1],
        to = flight[i]
      const rise = to[1] - from[1]
      const bottom = (shift: number) => across(to, shift, -rise)
      concrete.quad(across(from, -width), across(from, width), bottom(width), bottom(-width), '#ad9a85')
      concrete.quad(bottom(-width), bottom(width), across(to, width), across(to, -width), '#766250')
      for (const x of [-width, width]) {
        rails.beam(across(from, x, 0.91), across(to, x, 0.91), 0.035, '#c4ab91')
        if (i % 6 === 0) rails.beam(across(from, x), across(from, x, 0.91), 0.039, '#c4ab91')
        if (i % 13 === 0) {
          const post = across(to, x)
          rails.beam([post[0], -0.1, post[2]], post, 0.098, '#716456')
        }
      }
    }
    const top = flight.at(-1)!
    const end = at(id, gateT(id), backOfStand(id) + 0.88, landingLevel(id))
    const edge = (point: Point, shift: number, rise = 0): Point =>
      side
        ? [point[0], point[1] + rise, point[2] + shift]
        : [point[0] + shift, point[1] + rise, point[2]]
    concrete.quad(edge(top, -width), edge(top, width), edge(end, width), edge(end, -width), '#b5a18c')
    for (const x of [-width, width]) {
      rails.beam(edge(top, x, 0.91), edge(end, x, 0.91), 0.045, '#c4ab91')
      rails.beam(edge(end, x), edge(end, x, 0.91), 0.048, '#c4ab91')
    }
  }
  const path = concrete.mesh()
  path.castShadow = path.receiveShadow = true
  group.add(path, rails.mesh())
  group.visible = false
  return group
}
