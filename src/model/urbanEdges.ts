import { Group } from 'three'
import { Batch } from './geometry'

type PlanPoint = readonly [x: number, z: number]

// Simplified centerlines projected from OSM into the pitch coordinate system.
const matta: PlanPoint[] = [
  [13, -141], [-14, -114], [-39, -93], [-55, -79], [-68, -56], [-103, 79], [-115, 130],
]
const bilbao: PlanPoint[] = [
  [-115, 130], [-72, 121], [26, 107], [48, 101], [55, 75], [122, 47], [152, 34],
]

function ribbon(batch: Batch, path: PlanPoint[], width: number, height: number, color: string) {
  const edge = (point: PlanPoint, index: number, side: number) => {
    const before = path[Math.max(0, index - 1)]
    const after = path[Math.min(path.length - 1, index + 1)]
    const dx = after[0] - before[0]
    const dz = after[1] - before[1]
    const offset = side * width / (2 * Math.hypot(dx, dz))
    return [point[0] + dz * offset, height, point[1] - dx * offset] as [number, number, number]
  }
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i]
    batch.quad(edge(a, i - 1, -1), edge(a, i - 1, 1), edge(b, i, 1), edge(b, i, -1), color)
  }
}

export function urbanEdges() {
  const group = new Group()
  const streets = new Batch()
  const blocks = new Batch()
  const ways = [[matta, 12.5], [bilbao, 9]] as const
  ways.forEach(([path, width], index) => {
    const offset = index * .002
    ribbon(streets, path, width + 5, -.108 + offset, '#b99e81')
    ribbon(streets, path, width, -.09 + offset, '#514b4b')
    ribbon(streets, path, .16, -.076 + offset, '#cbb993')
  })
  const streetFacing = [
    [-99, -53, 13, 6, 18, -.24], [-106, -28, 14, 4.2, 17, -.24],
    [-115, 0, 16, 5.8, 19, -.24], [-120, 25, 13, 6.6, 19, -.24],
    [-126, 50, 16, 4.6, 18, -.24], [-132, 77, 15, 7.8, 20, -.24],
    [-62, 140, 26, 5.8, 18, .13], [-29, 135, 21, 4.4, 16, .13],
    [2, 130, 25, 6.2, 18, .13], [33, 125, 21, 5.2, 16, .13],
    [95, 81, 17, 7.1, 15, .39], [119, 68, 22, 5.7, 16, .39],
  ]
  streetFacing.forEach(([x, z, w, h, d, yaw], index) => {
    const color = ['#bca286', '#af9079', '#c9b198', '#ad8c74'][index % 4]
    streets.box([x, -.29, z], w + 5, .35, d + 7, '#a8896e', yaw)
    blocks.box([x, h / 2 - .12, z], w, h, d, color, yaw)
    blocks.box([x, h - .12, z], w + .35, .23, d + .35, '#836e61', yaw)
    const alongMatta = x < -80
    const cos = Math.cos(yaw), sin = Math.sin(yaw)
    for (const offset of [-.24, 0, .24]) {
      const localX = alongMatta ? w / 2 + .04 : offset * w
      const localZ = alongMatta ? offset * d : -d / 2 - .04
      blocks.box(
        [x + localX * cos + localZ * sin, 1.95, z - localX * sin + localZ * cos],
        alongMatta ? .14 : 1.7, 1.04, alongMatta ? 1.7 : .14, '#625550', yaw,
      )
    }
  })
  const surface = streets.mesh()
  const buildings = blocks.mesh()
  surface.receiveShadow = true
  buildings.receiveShadow = true
  group.name = 'Avenida Matta y calle Bilbao'
  group.add(surface, buildings)
  return { group, buildings }
}
