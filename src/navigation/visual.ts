import {
  GreaterDepth,
  Group,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import { Batch } from '../model/geometry'
import { distance, lengthOf } from './graph'
import { pointAlong, type SeatRoute } from './route'
import type { Point } from '../model/layout'

export function routeVisual() {
  const group = new Group()
  const stepMarker = new Mesh(
    new SphereGeometry(0.42, 12, 8),
    new MeshBasicMaterial({ color: '#ffefb3' }),
  )
  stepMarker.visible = false
  let layers = new Group()
  let occluded: Mesh<BufferGeometry, MeshBasicMaterial> | undefined
  group.add(layers, stepMarker)
  function clear() {
    if (occluded) {
      occluded.removeFromParent()
      occluded.material.dispose()
      occluded = undefined
    }
    layers.traverse((o) => {
      if (o instanceof Mesh) {
        o.geometry.dispose()
        o.material.dispose()
      }
    })
    group.remove(layers)
    layers = new Group()
    group.add(layers)
    stepMarker.visible = false
  }
  function set(route?: SeatRoute) {
    clear()
    if (!route) return
    const back = new Batch(),
      line = new Batch(),
      arrows = new Batch()
    const offset = (p: Point, h: number): Point => [p[0], p[1] + h, p[2]]
    const raised = route.points.map((p) => offset(p, 0.17))
    for (let i = 1; i < raised.length; i++) {
      const a = raised[i - 1],
        b = raised[i]
      if (distance(a, b) < 0.02) continue
      back.beam(a, b, 0.43, '#17342d', 6)
      line.beam(offset(a, 0.071), offset(b, 0.071), 0.29, '#54ffcb', 6)
    }
    for (const step of route.steps) {
      const points = step.points
      const length = lengthOf(points)
      const gap = step.kind === 'stairs' ? 2.7 : 5.5
      for (let offset = gap * 0.5; offset < length - 0.5; offset += gap) {
        const anchor = new Vector3(...pointAlong(points, offset)).add(new Vector3(0, 0.26, 0))
        const direction = new Vector3(...pointAlong(points, offset + 0.5))
          .sub(anchor)
          .setY(0)
          .normalize()
        if (!direction.lengthSq()) continue
        const right = new Vector3(-direction.z, 0, direction.x)
        const vertex = (forward: number, across: number) =>
          anchor.clone().addScaledVector(direction, forward).addScaledVector(right, across).toArray()
        for (const s of [-1, 1])
          arrows.quad(
            vertex(0.54, 0),
            vertex(-0.4, s * 0.63),
            vertex(-0.62, s * 0.53),
            vertex(0.17, 0),
            '#baffed',
          )
      }
    }
    const visibleLine = line.mesh(false)
    visibleLine.material.toneMapped = false
    // An overview also shows the trace where walls hide it from the current angle.
    const hiddenStyle = new MeshBasicMaterial({
      color: '#63e5c5',
      depthFunc: GreaterDepth,
      depthWrite: false,
      transparent: true,
      opacity: 0.66,
      toneMapped: false,
    })
    occluded = new Mesh(visibleLine.geometry, hiddenStyle)
    occluded.renderOrder = 9
    layers.add(back.mesh(false), visibleLine, arrows.mesh(false), occluded)
    for (const [point, color, size] of [
      [route.points[0], '#67e8ff', 0.94],
      [route.points.at(-1)!, '#ffce74', 0.49],
    ] as const) {
      const disc = new Mesh(
        new RingGeometry(size * 0.68, size, 32),
        new MeshBasicMaterial({ color, side: 2 }),
      )
      disc.rotation.x = -Math.PI / 2
      disc.position.set(...point)
      disc.position.y += 0.25
      const top = new Mesh(new SphereGeometry(size * 0.32, 12, 8), new MeshBasicMaterial({ color }))
      top.position.copy(disc.position)
      top.position.y += size * 0.52
      layers.add(disc, top)
    }
  }
  return {
    group,
    set,
    indicate(point?: Point) {
      stepMarker.visible = !!point
      if (occluded) occluded.visible = !point
      if (point) stepMarker.position.set(point[0], point[1] + 0.58, point[2])
    },
    dispose() {
      clear()
      stepMarker.geometry.dispose()
      stepMarker.material.dispose()
    },
  }
}
