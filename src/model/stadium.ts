import * as T from 'three'
import { field } from './field'
import { site } from './site'
import { urbanEdges } from './urbanEdges'
import { shell } from './shell'
import { stand } from './stands'
import { scoreboard } from './scoreboard'
import { stadiumLighting } from './floodlights'
import { buildCirculation } from './circulation'
import { chairGeometry, makeChairs } from './seats'
import { sectorIds, type Inventory, type Sector, type Seat } from '../data/inventory'

export function buildStadium(scene: T.Scene, inventory: Inventory) {
  const { group, bays, structure, lenses } = shell()
  const display = scoreboard()
  const circulation = buildCirculation()
  const lights = stadiumLighting(scene)
  const chair = chairGeometry()
  const neighborhood = urbanEdges()
  scene.add(site(), group, field(), display.group, circulation, neighborhood.group)

  const stands = sectorIds.map((id) => {
    const standGroup = stand(id)
    const chairs = makeChairs(id, inventory[id], chair)
    scene.add(standGroup, chairs.mesh)
    return { id, standGroup, chairs }
  })
  const occluders = [
    ...structure,
    display.support,
    neighborhood.buildings,
    ...bays.map(({ part }) => part),
    ...stands.flatMap(({ standGroup }) =>
      standGroup.children.filter((obj) => obj instanceof T.Mesh && obj.castShadow),
    ),
  ]
  scene.updateMatrixWorld(true)

  const ray = new T.Raycaster()
  function pick(camera: T.Camera, ndc: T.Vector2, active?: Sector) {
    ray.setFromCamera(ndc, camera)
    const hits = stands
      .map(({ id, standGroup }) => ({ id, hit: ray.intersectObject(standGroup.children[0], false)[0] }))
      .filter((item) => item.hit)
      .sort((a, b) => a.hit.distance - b.hit.distance)
    const first = hits[0]
    if (active) {
      const { mesh, seats } = stands.find((stand) => stand.id === active)!.chairs
      const seatHit = ray.intersectObject(mesh, false)[0]
      if (seatHit && (!first || seatHit.distance < first.hit.distance))
        return { sector: active, seat: seats[seatHit.instanceId!] }
    }
    if (first) return { sector: first.id }
  }

  function color(active?: Sector, chosen?: Seat, hover?: Sector, hot?: Seat) {
    stands.forEach(({ chairs }) => chairs.mark(active, chosen, hover, hot))
  }

  function dispose() {
    lights.dispose()
    const geometries = new Set<T.BufferGeometry>()
    const materials = new Set<T.Material>()
    const textures = new Set<T.Texture>()
    scene.traverse((obj) => {
      if (obj instanceof T.InstancedMesh) obj.dispose()
      if (obj instanceof T.Mesh) {
        geometries.add(obj.geometry)
        for (const material of [obj.material].flat()) {
          materials.add(material)
          if (material.map) textures.add(material.map)
        }
      }
    })
    geometries.forEach((geometry) => geometry.dispose())
    materials.forEach((material) => material.dispose())
    textures.forEach((texture) => texture.dispose())
  }
  return { pick, color, bays, dispose, lighting: lights, lenses, occluders, circulation }
}
