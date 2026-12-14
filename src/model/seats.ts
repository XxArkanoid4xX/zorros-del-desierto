import * as T from 'three'
import { hash, sectors, type Sector, type Seat } from '../data/inventory'
import { lengthAt, radius } from './layout'
import { Batch } from './geometry'

export const chairWidth = 0.425

export function chairGeometry() {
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
  b.box([0, 0.188, 0.08], 0.18, 0.376, 0.08, '#383431')
  return b.geometry().scale(chairWidth / 0.46, 1, 1)
}
const letterMasks: Record<string, string[]> = {
  B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  L: ['100', '100', '100', '100', '111'],
  Z: ['111', '001', '010', '100', '111'],
}
function endMosaic(sector: 'norte' | 'sur', t: number, row: number) {
  const letters = sector === 'sur' ? 'ZDELD' : 'CBL'
  const width = letters.length * 4 - 1
  const across = sector === 'sur' ? 1 - t : t
  const x = Math.floor(((across - 0.07) / 0.86) * width)
  const y = Math.floor(((0.91 - row) / 0.71) * 5)
  const letter = letters[Math.floor(x / 4)]
  return letterMasks[letter]?.[y]?.[x % 4] === '1'
}
function paint(seat: Seat) {
  const s = sectors[seat.sector]
  const t =
    0.5 +
    (s.side ? seat.position.z : seat.position.x) / lengthAt(seat.sector, radius(seat.sector, seat.row))
  const row = seat.row / s.rows
  const v = hash(seat.row * 1000 + seat.number)
  if (seat.sector === 'norte' || seat.sector === 'sur') {
    return endMosaic(seat.sector, t, row)
      ? v < 0.12
        ? '#bc5e38'
        : '#e97742'
      : v < 0.15
        ? '#cfc1aa'
        : '#eddec8'
  }
  const mosaic = 0.13 * Math.sin(t * Math.PI * 11 + row * 9) + 0.22 * (v - 0.5)
  if (s.side && row > 0.76 && t > 0.39 && t < 0.61 && seat.sector === 'pacifico')
    return v < 0.8 ? '#514138' : '#b67a50'
  if (row + mosaic > 0.78) return v > 0.27 ? '#e8d9c1' : '#b0a08d'
  if (row + mosaic > 0.54) return v > 0.54 ? '#eac8ad' : '#d8783e'
  if (row + mosaic > 0.28) return v > 0.31 ? '#e2864a' : '#a84f2c'
  return v > 0.2 ? '#c96734' : '#f2cfb1'
}

export function makeChairs(id: Sector, rows: Seat[][], geometry: T.BufferGeometry) {
  const seats = rows.flat()
  const mesh = new T.InstancedMesh(
    geometry,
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
  const indices = new Map(seats.map((seat, i) => [seat.id, i]))
  let previous: { mode: string; selected?: number; pointed?: number } | undefined
  function mark(active?: Sector, chosen?: Seat, hover?: Sector, hot?: Seat) {
    const mode = active === id ? 'active' : hover === id ? 'hover' : 'normal'
    const selected = chosen?.sector === id ? indices.get(chosen.id) : undefined
    const pointed = mode === 'active' && hot ? indices.get(hot.id) : undefined
    function paintIndex(i: number) {
      if (i === selected) mesh.setColorAt(i, selectedColor)
      else if (mode === 'active')
        mesh.setColorAt(i, seats[i].available ? (i === pointed ? hotColor : available) : unavailable)
      else mesh.setColorAt(i, mode === 'hover' ? glowing[i] : original[i])
    }
    if (previous?.mode !== mode) {
      mesh.instanceColor?.clearUpdateRanges()
      seats.forEach((_, i) => paintIndex(i))
      mesh.instanceColor!.addUpdateRange(0, seats.length * 3)
    } else {
      if (previous.selected === selected && previous.pointed === pointed) return
      const changed = new Set([previous.selected, previous.pointed, selected, pointed])
      for (const index of changed) {
        if (index === undefined) continue
        paintIndex(index)
        mesh.instanceColor!.addUpdateRange(index * 3, 3)
      }
    }
    previous = { mode, selected, pointed }
    mesh.instanceColor!.needsUpdate = true
  }
  mark()
  return { mesh, mark, seats }
}
