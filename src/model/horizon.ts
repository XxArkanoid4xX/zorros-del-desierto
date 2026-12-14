import { Batch } from './geometry'
import { hash } from '../data/inventory'
import type { Point } from './layout'

// Layered desert skyline visible only at spectator level.
export function horizon() {
  const land = new Batch()
  for (let l = 0; l < 3; l++) {
    const pt = (i: number, base = false): Point => {
      const a = (i / 180) * Math.PI,
        r = 510 + l * 130
      const h =
        (0.73 + 0.17 * Math.sin(7 * a + l) + 0.1 * Math.cos(16 * a) + 0.075 * hash(i)) * (38 + 23 * l)
      return [Math.sin(a) * r, base ? -12 : h * Math.max(0, Math.sin(a) + 0.38), Math.cos(a) * r]
    }
    for (let i = 0; i < 360; i++) {
      const tones = [
        ['#bb9171', '#c7a689', '#a98068'],
        ['#ba9a87', '#c9a98a', '#b1907c'],
        ['#aa9caa', '#bab0ba', '#b2a197'],
      ][l]
      const n = Math.floor(hash(i + l) * 3)
      land.tri(pt(i, true), pt(i + 1), pt(i), tones[n])
      land.tri(pt(i, true), pt(i + 1, true), pt(i + 1), tones[(n + 1) % 3])
    }
  }
  for (let i = 0; i < 310; i++) {
    const a = (i / 155) * Math.PI,
      h = 4 + Math.pow(hash(i), 3) * 19,
      r = 244 + hash(i + 7) * 116
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r
    land.box([x, h / 2, z], 10, h, 11, i % 2 ? '#c8b4a1' : '#b7aa9e', a)
  }
  return land.mesh(false)
}
