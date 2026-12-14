import * as T from 'three'
import { Batch } from './geometry'
import { hash } from '../data/inventory'
import type { Point } from './layout'

const perimeter: [number, number][] = [
  [-56, -56],
  [-44, -73],
  [32, -82],
  [61, -68],
  [65, 51],
  [61, 65],
  [35, 77],
  [-42, 81],
  [-59, 63],
  [-64, -32],
]
const concrete = ['#b89879', '#b18e6f', '#bd9d7a', '#a58972', '#b89b83']
const point = ([x, z]: [number, number], y: number): Point => [x, y, z]

export function site() {
  const ground = new Batch(),
    details = new Batch()
  for (let i = 0; i < perimeter.length; i++) {
    const a = perimeter[i],
      b = perimeter[(i + 1) % perimeter.length]
    ground.tri([0, -0.12, 0], point(a, -0.12), point(b, -0.12), '#ae9277')
    ground.quad(
      point(a, -0.12),
      point(b, -0.12),
      point(b, -1.46),
      point(a, -1.46),
      i % 2 ? '#7c604b' : '#937659',
    )
    const base = (p: [number, number]): Point => [p[0] * 1.035, -1.46, p[1] * 1.035]
    ground.quad(point(a, -1.46), point(b, -1.46), base(b), base(a), '#4a382e')
    ground.quad(
      base(a),
      base(b),
      [b[0] * 1.035, -2.08, b[1] * 1.035],
      [a[0] * 1.035, -2.08, a[1] * 1.035],
      '#291b16',
    )
    if (i % 2 === 0) {
      details.beam(point(a, -0.05), point(b, -0.05), 0.09, '#e4bd91')
    }
  }
  for (const z of [-1, 1]) {
    const x = -z * 31
    for (let slab = 0; slab < 6; slab++) {
      details.box(
        [x + slab * 0.35, -0.045, z * (70 + slab * 1.35)],
        24 - slab * 1.4,
        0.12,
        1.13,
        concrete[slab % 5],
        -z * 0.14,
      )
    }
    for (let j = 0; j < 8; j++) {
      const xx = x + (j - 3.5) * 2.1,
        zz = z * (73.8 + 0.18 * j)
      details.box([xx, 0.45, zz], 0.12, 1.06, 0.12, '#69513c')
      details.box([xx, 0.94, zz], 0.22, 0.15, 0.22, '#a47a53')
    }
    details.box([x + z * 7, 1.12, z * 77], 15, 2.4, 2.65, '#a17855', -z * 0.14)
    details.box([x + z * 7, 2.37, z * 77], 15.25, 0.18, 2.9, '#986445', -z * 0.14)
    for (let j = 0; j < 5; j++)
      details.box([x + z * 7 + (j - 2) * 2.05, 1.2, z * 75.64], 1.55, 0.72, 0.1, '#433b33', -z * 0.14)
  }
  for (const x of [-57.3, 61.1])
    for (let j = 0; j < 11; j++) {
      const z = (j - 5) * 10.5
      details.box([x, 0.067, z], 2.32, 0.24, 4.25, '#b18a65')
      details.box([x, 0.195, z], 2.04, 0.067, 4.0, '#706048')
      if (j % 3 !== 1) {
        const branches = ['#77744d', '#8c8152', '#68734d']
        const height = 2.4 + hash(j) * 1.6
        details.beam([x, 0.2, z], [x, height - 0.4, z], 0.13, '#6b4f3e', 5)
        for (let i = 0; i < 7; i++) {
          const a = (i * Math.PI * 2) / 7
          const xx = x + Math.cos(a) * 0.9,
            zz = z + Math.sin(a) * 0.9
          const top: Point = [xx, height + 0.11 * hash(i + j), zz]
          details.tri([x, height - 0.27, z], top, [xx + 0.4, height - 0.21, zz + 0.35], branches[i % 3])
          details.tri(
            [x, height - 0.6, z],
            [xx - 0.39, height - 0.17, zz + 0.4],
            top,
            branches[(i + 1) % 3],
          )
        }
      }
    }
  const group = new T.Group()
  const platform = ground.mesh()
  platform.receiveShadow = true
  group.add(platform, details.mesh())
  // Shadow fades into the interface instead of extending a large terrain mesh.
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createRadialGradient(64, 64, 24, 64, 64, 64)
  grad.addColorStop(0, 'rgba(8,5,4,.82)')
  grad.addColorStop(1, 'rgba(8,5,4,0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  const shadow = new T.Mesh(
    new T.PlaneGeometry(181, 215),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(4, -2.15, 4)
  group.add(shadow)
  return group
}
