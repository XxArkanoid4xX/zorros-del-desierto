import * as T from 'three'
import { Batch, texture, label } from './geometry'

function paintPitch(c: CanvasRenderingContext2D) {
  c.translate(768, 1152)
  c.scale(18, 18)
  c.fillStyle = '#7b8b98'
  c.fillRect(-43, -64, 86, 128)
  c.fillStyle = '#526575'
  c.fillRect(-39.5, -59, 79, 118)
  c.fillStyle = '#52783e'
  c.fillRect(-36, -54.8, 72, 109.6)
  // Alternating mowing direction and irregular grain at turf scale.
  c.fillStyle = '#397340'
  c.fillRect(-36, -57, 72, 114)
  for (let i = 0; i < 18; i++) {
    c.fillStyle = i % 2 ? '#559556' : '#407c45'
    c.fillRect(-34.75, -52.5 + (i * 105) / 18, 69.5, 105 / 18 + 0.01)
  }
  for (let i = 0; i < 12; i++) {
    c.fillStyle = i % 2 ? '#163d1010' : '#daff9409'
    c.fillRect(-34 + (i * 68) / 12, -52.5, 68 / 12, 105)
  }
  const pix = c.getImageData(0, 0, 1536, 2304)
  let seed = 10
  for (let i = 0; i < pix.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const n = (seed >>> 27) - 16
    for (let k = 0; k < 3; k++) pix.data[i + k] += n
  }
  c.putImageData(pix, 0, 0)
  c.strokeStyle = c.fillStyle = '#faffec'
  c.lineWidth = 0.217
  const circle = (x: number, z: number, r: number, a = 0, b = 2 * Math.PI) => {
    c.beginPath()
    c.arc(x, z, r, a, b)
    c.stroke()
  }
  c.strokeRect(-34, -52.5, 68, 105)
  c.fillRect(-34, -0.08, 68, 0.16)
  circle(0, 0, 9.15)
  circle(0, 0, 0.16)
  c.fill()
  for (let i = 0; i < 2; i++) {
    c.rotate(Math.PI)
    c.strokeRect(-20.16, -52.5, 40.32, 16.5)
    c.strokeRect(-9.16, -52.5, 18.32, 5.5)
    circle(0, -41.5, 0.14)
    c.fill()
    const a = Math.asin(5.5 / 9.15)
    circle(0, -41.5, 9.15, a, Math.PI - a)
    circle(-34, -52.5, 1, 0, Math.PI / 2)
    circle(34, -52.5, 1, Math.PI / 2, Math.PI)
  }
}

export function field() {
  const group = new T.Group(),
    g = new Batch()
  const map = texture(1536, 2304, paintPitch)
  const plane = new T.Mesh(
    new T.PlaneGeometry(1536 / 18, 128),
    new T.MeshLambertMaterial({ map, alphaTest: 0.5 }),
  )
  plane.rotation.x = -Math.PI / 2
  plane.receiveShadow = true
  group.add(plane)
  const white = '#ffffff'
  for (const s of [-1, 1]) {
    const z = 52.5 * s
    for (const x of [-3.66, 3.66]) {
      g.beam([x, 0, z], [x, 2.5, z], 0.077, white, 8)
      g.beam([x, 0, z + s * 2.2], [x, 2.44, z + s * 1.6], 0.043, white)
      for (let i = 0; i < 15; i++) {
        const y = i * 0.17
        g.beam([x, y, z], [x, y, z + s * (2.2 - y * 0.245)], 0.014, white)
      }
      for (let i = 1; i <= 10; i++)
        g.beam([x, 0, z + s * i * 0.2], [x, 2.44, z + s * i * 0.145], 0.014, white)
    }
    g.beam([-3.66, 2.44, z], [3.66, 2.44, z], 0.08, white, 8)
    for (let i = 0; i <= 44; i++) {
      const x = (i * 7.32) / 44 - 3.66
      g.beam([x, 0, z + s * 2.2], [x, 2.44, z + 1.6 * s], 0.014, white)
      g.beam([x, 2.44, z], [x, 2.44, z + 1.6 * s], 0.014, white)
    }
    for (let i = 0; i <= 15; i++) {
      const y = (2.44 * i) / 15,
        back = z + s * (2.2 - y * 0.245)
      g.beam([-3.66, y, back], [3.66, y, back], 0.013, white)
    }
    for (let i = 1; i <= 10; i++)
      g.beam([-3.66, 2.44, z + i * 0.16 * s], [3.66, 2.44, z + i * 0.16 * s], 0.013, white)
    for (const x of [-34, 34]) {
      g.beam([x, 0, z], [x, 1.6, z], 0.033, white)
      g.tri([x, 1.6, z], [x + 0.49, 1.42, z], [x, 1.23, z], '#ffe100')
    }
    for (const x of [35.4, -35.4]) {
      for (let i = -2; i <= 2; i++)
        if (s === 1)
          group.add(
            label(
              i % 2 ? 'CALAMA' : 'ZORROS DEL DESIERTO',
              13.3,
              0.82,
              [x, 0.48, i * 14],
              (-Math.sign(x) * Math.PI) / 2,
              i % 2 ? '#9b4a22' : '#302923',
            ),
          )
    }
    // Benches alongside the technical area
    g.box([-37.45, 0.46, 13 * s], 0.18, 0.9, 10, '#653928')
    group.add(label('C A L A M A', 9.8, 0.77, [-37.57, 0.48, 13 * s], -Math.PI / 2))
    for (let j = -5; j <= 5; j += 2) {
      g.box([-37.45, 1.04, 13 * s + j], 0.08, 2.08, 0.075, '#b0a28e')
      g.beam([-37.45, 1.32, 13 * s + j], [-35.8, 2.03, 13 * s + j], 0.055, '#c6d4dc')
    }
    g.box([-36.65, 2.08, 13 * s], 1.8, 0.12, 10, '#a47148')
    for (let j = -7; j <= 7; j++) g.box([-36.88, 0.53, 13 * s + j * 0.62], 0.5, 0.6, 0.5, '#e5853c')
  }
  const goals = g.mesh()
  goals.castShadow = true
  group.add(goals)
  return group
}
