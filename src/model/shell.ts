import * as T from 'three'
import { hash, sectorIds, sectors, type Sector } from '../data/inventory'
import { Batch, label } from './geometry'
import { fixtureGroups } from './floodlights'
import { gateHalfT, gateT } from '../navigation/entrances'
import { at, backOfStand, floor, location, type Point } from './layout'

const cladding = ['#925435', '#a96441', '#ad704d', '#74452f', '#824c34', '#b27148', '#9e5737', '#a86b50']
const steel = '#3d3029'
const concrete = '#aa9b87'

function lerp(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

function claddingBay(
  bronze: Batch,
  left: Point,
  right: Point,
  overLeft: Point,
  overRight: Point,
  i: number,
) {
  for (let col = 0; col < 8; col++) {
    const lower = lerp(left, right, col / 8 + 0.002),
      lowerNext = lerp(left, right, (col + 1) / 8 - 0.002)
    const upper = lerp(overLeft, overRight, col / 8 + 0.002),
      upperNext = lerp(overLeft, overRight, (col + 1) / 8 - 0.002)
    bronze.quad(
      lower,
      lowerNext,
      upperNext,
      upper,
      cladding[Math.floor(hash(i * 11 + col) * cladding.length)],
    )
    bronze.beam(lower, upper, 0.027, '#bd8766')
  }
  const mid = lerp(left, overLeft, 0.47),
    midR = lerp(right, overRight, 0.47)
  bronze.beam(mid, midR, 0.052, '#754d37')
}

function canopy(id: Sector, n: number, span: number, outer: number, top: number) {
  const mesh = new Batch()
  const from = n / span,
    to = (n + 1) / span
  const r = outer - 12.4
  const left = (d: number, y: number) => at(id, from, outer - d, y)
  const right = (d: number, y: number) => at(id, to, outer - d, y)
  const surface = '#986040'
  for (let panel = 0; panel < 9; panel++) {
    const t = panel / 9,
      u = (panel + 1) / 9
    const a = lerp(left(0, top), right(0, top), t),
      b = lerp(left(0, top), right(0, top), u)
    const c = lerp(left(12.4, top - 1.32), right(12.4, top - 1.32), u)
    const d = lerp(left(12.4, top - 1.32), right(12.4, top - 1.32), t)
    mesh.quad(a, b, c, d, panel % 3 === 1 ? '#a26b4b' : surface)
    mesh.beam(a, d, 0.033, '#653e2d')
  }
  mesh.beam(at(id, from, r, top - 1.33), at(id, to, r, top - 1.33), 0.17, '#b47651')
  for (const d of [0, 3.6, 7.9, 12.4]) mesh.beam(left(d, top - 1.65), right(d, top - 1.65), 0.102, steel)
  for (let chord = 0; chord < 5; chord++) {
    const d = chord * 2.48,
      y = top - d * 0.105
    mesh.beam(left(d, y - 0.1), left(d + 2.48, y - 0.36), 0.117, '#483628')
    mesh.beam(left(d, y - 1.32), left(d + 2.48, y - 1.16), 0.092, steel)
    mesh.beam(left(d, y - 0.16), left(d + 2.48, y - 1.16), 0.078, steel)
  }
  mesh.beam(left(0, top - 3.1), left(7.9, top - 1.65), 0.17, '#6c4d39')
  mesh.beam(left(0, top - 0.16), right(12.4, top - 1.66), 0.052, '#50362c')
  mesh.beam(right(0, top - 0.16), left(12.4, top - 1.66), 0.052, '#50362c')
  const part = mesh.mesh()
  part.castShadow = true
  return part
}

export function shell() {
  const group = new T.Group(),
    masonry = new Batch(),
    skins = new Batch(),
    fixtureSteel = new Batch(),
    lenses = new Batch()
  const bays: { part: ReturnType<Batch['mesh']>; dir: T.Vector3 }[] = []
  for (const [sectorIndex, id] of sectorIds.entries()) {
    const s = sectors[id],
      r = backOfStand(id) + 3.8
    const upper = floor(id, s.rows + 1),
      top = upper + (s.side ? 5.8 : 1.6)
    const nBays = s.side ? 12 : 8
    for (let n = 0; n < nBays; n++) {
      const t = n / nBays,
        u = (n + 1) / nBays
      const a = (inset: number, y: number) => at(id, t, r - inset, y)
      const b = (inset: number, y: number) => at(id, u, r - inset, y)
      masonry.beam(a(0.6, 0), a(0.6, top + 0.04), 0.56, concrete)
      masonry.beam(a(0.95, 0.75), a(4, upper - 0.35), 0.47, '#8f8478')
      masonry.quad(
        a(0.65, upper - 2.6),
        b(0.65, upper - 2.6),
        b(0.5, upper - 1.7),
        a(0.5, upper - 1.7),
        '#685c51',
      )
      masonry.quad(a(3.65, 0), b(3.65, 0), b(3.65, upper - 1.1), a(3.65, upper - 1.1), '#55483d')
      masonry.quad(
        a(0, upper - 3.3),
        b(0, upper - 3.3),
        b(-0.33, upper - 3.0),
        a(-0.33, upper - 3.0),
        '#b4a391',
      )
      const dark = n % 3 === 1 ? '#302a24' : '#574b3f'
      masonry.quad(a(2.1, 0.1), b(2.1, 0.1), b(2.1, 2.55), a(2.1, 2.55), dark)
      for (let k = 1; k < 6; k++) {
        const left = lerp(a(1.9, 0.1), b(1.9, 0.1), k / 6)
        masonry.beam(left, [left[0], 2.6, left[2]], 0.065, '#7a6f63')
      }
      const base = s.side ? upper - 1.5 : upper - 2.3
      const gate = gateT(id),
        half = gateHalfT(id)
      const spans = [
        [t, Math.min(u, gate - half)],
        [Math.max(t, gate + half), u],
      ]
      for (const [lo, hi] of spans) {
        if (hi <= lo) continue
        const left = (inset: number, y: number) => at(id, lo, r - inset, y)
        const right = (inset: number, y: number) => at(id, hi, r - inset, y)
        claddingBay(
          skins,
          left(0.11, base),
          right(0.11, base),
          left(-0.7, top),
          right(-0.7, top),
          sectorIndex * 18 + n,
        )
        skins.beam(left(-0.72, top), right(-0.72, top), 0.123, '#c88c62')
        skins.beam(left(0.1, base), right(0.1, base), 0.11, '#5c3829')
      }
      if (s.side) {
        const part = canopy(id, n, nBays, r, top)
        group.add(part)
        bays.push({ part, dir: new T.Vector3(...a(4, 0)).normalize() })
      }
    }
    const angle = location(id, 0.5, r, 0).angle
    group.add(
      label(
        s.short.toLocaleUpperCase('es-CL'),
        s.side ? 16 : 12,
        1.35,
        at(id, 0.5, r + 0.78, top - 1.7),
        angle,
        '#583c2d',
      ),
    )
    // Access bridge passes through a narrow opening in the skin.
    for (const edge of [-1, 1]) {
      const t = gateT(id) + edge * gateHalfT(id)
      masonry.beam(at(id, t, r + 0.45, upper - 0.3), at(id, t, r + 0.65, top), 0.085, steel)
    }
  }

  for (const { sector, t, roof, head, top } of fixtureGroups) {
    const { angle } = location(sector, t, roof, 0)
    const { sign } = sectors[sector]
    for (const offset of [-0.83, 0.83]) {
      const x = head[0],
        z = head[2] + offset
      fixtureSteel.beam([x + sign * 0.95, top - 0.55, z], [x, head[1] + 0.26, z], 0.105, '#655142', 6)
      fixtureSteel.beam(
        [x + sign * 1.8, top - 0.9, z],
        [x + sign * 0.41, top + 0.92, z],
        0.06,
        '#725a49',
      )
      for (let row = 0; row < 3; row++) {
        fixtureSteel.box([x, head[1] - row * 0.49, z], 0.78, 0.37, 0.22, '#382f29', angle)
        lenses.box([x - sign * 0.14, head[1] - row * 0.49, z], 0.68, 0.26, 0.055, '#fff1ce', angle)
      }
    }
  }

  // The uninterrupted southwest/northeast returns enclose access courts, with the corners free of seating.
  for (const sign of [-1, 1]) {
    const x = 53 * sign,
      z = -72 * sign
    const left: Point = [x, 9, z + sign * 9],
      right: Point = [x - sign * 13, 9, z - sign * 5]
    const bottomL: Point = [left[0], 4.3, left[2]],
      bottomR: Point = [right[0], 4.3, right[2]]
    claddingBay(skins, bottomL, bottomR, left, right, 70 + sign)
    const insideL: Point = [x - sign * 4, 8.4, z + sign * 9],
      insideR: Point = [x - sign * 16, 8.45, z - sign * 1]
    skins.quad(left, right, insideR, insideL, '#956647')
    for (const pos of [left, right]) masonry.beam([pos[0], 0, pos[2]], pos, 0.49, concrete)
  }

  // Press cabins on Pacífico and low perimeter walls around the plazas.
  masonry.box([-51.25, 12.05, 0], 5.9, 2.35, 38.5, '#332b26')
  masonry.box([-48.23, 12.32, 0], 0.12, 1.32, 37.5, '#56746e')
  masonry.box([-51.25, 13.31, 0], 6.18, 0.22, 39.2, '#49322a')
  for (let i = -9; i <= 9; i++) {
    masonry.box([-48.14, 12.34, i * 1.98], 0.1, 1.35, 0.16, '#ad9a84')
    masonry.box([-48.11, 11.56, i * 1.98], 0.1, 0.15, 1.92, '#ccbfa6')
  }
  masonry.beam([-47.9, 11.17, -18], [-47.9, 11.17, 18], 0.11, '#d89155')
  group.add(label('CASETAS DE TRANSMISIÓN', 29, 0.56, [-48.12, 11.2, 0], Math.PI / 2, '#372821'))

  const structure = [masonry.mesh(), skins.mesh(), fixtureSteel.mesh()]
  for (const mesh of structure) mesh.castShadow = mesh.receiveShadow = true
  const lampLenses = lenses.mesh(false)
  group.add(...structure, lampLenses)
  return { group, bays, structure, lenses: lampLenses }
}
