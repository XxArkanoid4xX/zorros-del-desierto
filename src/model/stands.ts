import * as T from 'three'
import { sectors, type Sector } from '../data/sectors'
import { Batch, label } from './geometry'
import { gateHalfT, gateT } from '../navigation/entrances'
import { at, backOfStand, firstFloor, floor, lengthAt, location, passage, step } from './layout'

export function stand(id: Sector) {
  const s = sectors[id]
  const group = new T.Group(),
    concrete = new Batch(),
    metal = new Batch()
  const back = backOfStand(id)
  const band = (t1: number, t2: number, r1: number, y1: number, r2: number, y2: number, paint: string) =>
    concrete.quad(at(id, t1, r1, y1), at(id, t2, r1, y1), at(id, t2, r2, y2), at(id, t1, r2, y2), paint)
  const box = (t: number, r: number, height: number, w: number, h: number, d: number, paint: string) => {
    concrete.box(at(id, t, r, height), w, h, d, paint, location(id, t, r, height).angle)
  }

  // Keep the first row close to play and raise the platforms above the perimeter walkway.
  band(0, 1, s.front, -0.04, s.front, firstFloor, '#aaa193')
  band(0, 1, s.front - 0.32, firstFloor, s.front, firstFloor, '#f0e1c6')
  for (let row = 1; row <= s.rows; row++) {
    const r = s.front + (row - 1) * step
    const y = floor(id, row),
      upper = floor(id, row + 1)
    band(0, 1, r, y, r + step, y, row % 2 ? '#ab9e90' : '#b5aa9b')
    band(0, 1, r + step, y, r + step, upper, '#786b61')
    for (const t of [0, 1]) {
      concrete.quad(
        at(id, t, r, 0),
        at(id, t, r, y),
        at(id, t, r + step, upper),
        at(id, t, r + step, 0),
        '#938678',
      )
    }
    for (let boundary = 0; boundary <= s.blocks; boundary++) {
      const t = boundary / s.blocks
      const width = 0.62 / lengthAt(id, r)
      for (let i = 0; i < 2; i++) {
        const rr = r + i * step * 0.5,
          hh = y + i * (upper - y) * 0.5 + 0.027
        band(t - width, t + width, rr, hh, rr + step * 0.5, hh, '#d6a540')
        band(
          t - width,
          t + width,
          rr + step * 0.5,
          hh,
          rr + step * 0.5,
          hh + (upper - y) * 0.5,
          '#a77331',
        )
      }
      if (boundary > 0 && boundary < s.blocks && row % 3 === 1) {
        const a = at(id, t - 0.028 / s.blocks, r + 0.15, y)
        metal.beam(a, [a[0], a[1] + 0.86, a[2]], 0.032, '#c2bdad')
      }
    }
  }

  const top = floor(id, s.rows + 1)
  band(0, 1, back, top, back + 2.6, top, '#83756a')
  band(0, 1, back + 2.6, 0, back + 2.6, top - 0.08, '#40382f')
  for (let i = 0; i < 56; i++) {
    const t = i / 56,
      next = (i + 1) / 56
    for (const r of [s.front - 0.21, back + 1.9]) {
      if (r > back && t < gateT(id) + gateHalfT(id) && next > gateT(id) - gateHalfT(id)) continue
      const y = r < s.front ? firstFloor : top
      metal.beam(at(id, t, r, y + 0.98), at(id, next, r, y + 0.98), 0.047, '#b5ad9e')
      metal.beam(at(id, t, r, y + 0.45), at(id, next, r, y + 0.45), 0.026, '#807969')
      metal.beam(at(id, t, r, y - 0.12), at(id, t, r, y + 0.98), 0.038, '#c8beb0')
    }
  }

  for (let block = 1; block <= s.blocks; block++) {
    if (!passage(id, 12, block)) continue
    const t = (block - 1 + 0.222) / s.blocks,
      r = s.front + 11 * step
    const y = floor(id, 12)
    const w = (0.255 * lengthAt(id, r)) / s.blocks
    box(t, r + 1.44, y + 0.59, w, 1.2, 2.88, '#28231e')
    box(t, r + 1.44, y + 1.23, w + 0.13, 0.16, 2.92, '#c4b4a0')
    box(t, r + 0.01, y + 1.21, w, 0.32, 0.08, '#46342a')
    for (const side of [-1, 1]) {
      const f = t + (side * w) / (2 * lengthAt(id, r))
      metal.beam(at(id, f, r, y + 1.28), at(id, f, r + 3, y + 1.28), 0.053, '#dfb151')
    }
  }

  // The viewer uses this first mesh to resolve sector clicks.
  const grading = concrete.mesh()
  grading.castShadow = grading.receiveShadow = true
  const rails = metal.mesh()
  rails.castShadow = rails.receiveShadow = true
  group.add(grading, rails)
  const names = {
    pacifico: 'FERNANDO CORNEJO JIMÉNEZ',
    andes: 'HÉROES DE TOPATER',
    norte: 'RÍO LOA',
    sur: 'CORAZÓN DE MINERO',
  }
  group.add(
    label(
      names[id],
      s.side ? 26 : 18,
      0.75,
      at(id, 0.5, s.front - 0.022, 0.73),
      location(id, 0.5, s.front, 0).angle + Math.PI,
      '#302722',
    ),
  )
  return group
}
