import * as T from 'three'
import { hash, sectors, type Sector, type Seat } from '../data/inventory'
import { lengthAt, radius } from './layout'
import { Batch } from './geometry'

function chair() {
  const b = new Batch()
  const white = '#ffffff'
  // Folded shell with bevelled upper corners and a recessed lower edge
  b.quad([-0.23, 0.39, 0.15], [0.23, 0.39, 0.15], [0.23, 0.425, -0.24], [-0.23, 0.425, -0.24], white)
  b.quad(
    [-0.23, 0.425, -0.24],
    [0.23, 0.425, -0.24],
    [0.22, 0.34, -0.22],
    [-0.22, 0.34, -0.22],
    '#bfa799',
  )
  b.quad([-0.22, 0.35, 0.15], [0.22, 0.35, 0.15], [0.23, 0.785, 0.235], [-0.23, 0.785, 0.235], white)
  b.quad([-0.23, 0.785, 0.235], [0.23, 0.785, 0.235], [0.18, 0.85, 0.236], [-0.18, 0.85, 0.236], white)
  b.quad([-0.18, 0.85, 0.236], [0.18, 0.85, 0.236], [0.18, 0.85, 0.193], [-0.18, 0.85, 0.193], '#f0dfce')
  for (const s of [-1, 1]) {
    b.quad(
      [s * 0.22, 0.35, 0.15],
      [s * 0.23, 0.785, 0.235],
      [s * 0.23, 0.785, 0.19],
      [s * 0.22, 0.35, 0.09],
      '#bdab97',
    )
  }
  b.quad([-0.09, 0.03, 0.08], [0.09, 0.03, 0.08], [0.09, 0.42, 0.08], [-0.09, 0.42, 0.08], '#383431')
  return b.geometry()
}
function paint(seat: Seat) {
  const s = sectors[seat.sector]
  const t =
    0.5 +
    (s.side ? seat.position.z : seat.position.x) / lengthAt(seat.sector, radius(seat.sector, seat.row))
  const row = seat.row / s.rows
  const v = hash(seat.row * 1000 + seat.number)
  const mosaic = 0.13 * Math.sin(t * Math.PI * 11 + row * 9) + 0.22 * (v - 0.5)
  if (s.side && row > 0.76 && t > 0.39 && t < 0.61 && seat.sector === 'pacifico')
    return v < 0.8 ? '#514138' : '#b67a50'
  if (row + mosaic > 0.78) return v > 0.27 ? '#e8d9c1' : '#b0a08d'
  if (row + mosaic > 0.54) return v > 0.54 ? '#eac8ad' : '#d8783e'
  if (row + mosaic > 0.28) return v > 0.31 ? '#e2864a' : '#a84f2c'
  return v > 0.2 ? '#c96734' : '#f2cfb1'
}

export function makeChairs(id: Sector, rows: Seat[][]) {
  const seats = rows.flat()
  const mesh = new T.InstancedMesh(
    chair(),
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    seats.length,
  )
  const obj = new T.Object3D()
  const original = seats.map((s, i) => {
    const { x, y, z, angle } = s.position
    obj.position.set(x, y, z)
    obj.rotation.y = angle
    obj.updateMatrix()
    mesh.setMatrixAt(i, obj.matrix)
    return new T.Color(paint(s)).multiplyScalar(0.8 + 0.2 * hash(i))
  })
  mesh.receiveShadow = true
  const selectedColor = new T.Color('#fff0bb'),
    unavailable = new T.Color('#5e5753')
  const hotColor = new T.Color('#ffffff'),
    available = new T.Color('#ff8630')
  const glowing = original.map((c) => c.clone().lerp(new T.Color('#f6a564'), 0.58))
  let previous = ''
  function mark(active?: Sector, chosen?: Seat, hover?: Sector, hot?: Seat) {
    const key = active === id ? 'active' + chosen?.id + hot?.id : hover === id ? 'hover' : 'normal'
    if (previous === key) return
    previous = key
    seats.forEach((s, i) => {
      const c =
        active === id
          ? s.id === chosen?.id
            ? selectedColor
            : s.available
              ? s === hot
                ? hotColor
                : available
              : unavailable
          : hover === id
            ? glowing[i]
            : original[i]
      mesh.setColorAt(i, c)
    })
    mesh.instanceColor!.needsUpdate = true
  }
  mark()
  return { mesh, mark, seats }
}
