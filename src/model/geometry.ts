import * as T from 'three'
import type { Point } from './layout'
type Paint = string | T.Color
const paint = new T.Color()
// Pack static parts into a single vertex-colored buffer per material.
export class Batch {
  vertices: number[] = []
  colors: number[] = []
  tri(a: Point, b: Point, c: Point, color: Paint) {
    this.vertices.push(...a, ...b, ...c)
    const { r, g, b: blue } = paint.set(color)
    for (let i = 0; i < 3; i++) this.colors.push(r, g, blue)
  }
  quad(a: Point, b: Point, c: Point, d: Point, color: Paint) {
    this.tri(a, b, c, color)
    this.tri(a, c, d, color)
  }
  box([x, y, z]: Point, w: number, h: number, d: number, color: Paint, yaw = 0) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const p = (a: number, b: number, e: number): Point => [
      x + (a * w * c + e * d * s) * 0.5,
      y + h * b * 0.5,
      z + (e * d * c - a * w * s) * 0.5,
    ]
    const sides = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]
    const lo = sides.map(([a, e]) => p(a, -1, e)),
      hi = sides.map(([a, e]) => p(a, 1, e))
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      this.quad(lo[i], hi[i], hi[j], lo[j], color)
    }
    this.quad(hi[0], hi[3], hi[2], hi[1], color)
    this.quad(lo[0], lo[1], lo[2], lo[3], color)
  }
  beam(a: Point, b: Point, r: number, color: Paint, sides = 4) {
    const axis = new T.Vector3()
      .fromArray(b)
      .sub(new T.Vector3(...a))
      .normalize()
    const u = new T.Vector3(0, 1, 0)
    if (Math.abs(axis.y) > 0.99) u.set(1, 0, 0)
    u.cross(axis).normalize()
    const v = axis.clone().cross(u)
    const end = (p: Point, i: number): Point => {
      const t = ((i + 0.5) * Math.PI * 2) / sides
      return new T.Vector3(...p)
        .addScaledVector(u, r * Math.cos(t))
        .addScaledVector(v, r * Math.sin(t))
        .toArray()
    }
    for (let i = 0; i < sides; i++) this.quad(end(a, i), end(a, i + 1), end(b, i + 1), end(b, i), color)
  }
  geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.vertices, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.computeVertexNormals()
    return g
  }
  mesh(lit = true) {
    const C = lit ? T.MeshLambertMaterial : T.MeshBasicMaterial
    return new T.Mesh(this.geometry(), new C({ side: T.DoubleSide, vertexColors: true }))
  }
}
export function texture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d')!)
  const map = new T.CanvasTexture(el)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export function label(
  caption: string,
  w: number,
  h: number,
  position: Point,
  yaw: number,
  bg = '#0a3268',
) {
  const map = texture(1024, 128, (ctx) => {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 1024, 128)
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 82px Arial'
    ctx.textAlign = 'center'
    ctx.fillText(caption, 512, 94, 970)
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
  mesh.rotation.y = yaw
  mesh.position.set(...position)
  return mesh
}
