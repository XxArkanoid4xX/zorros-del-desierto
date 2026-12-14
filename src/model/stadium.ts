import * as T from 'three'
import { field } from './field'
import { site } from './site'
import { shell } from './shell'
import { stand } from './stands'
import { makeChairs } from './seats'
import { sectorIds, type Inventory, type Sector, type Seat } from '../data/inventory'

export function buildStadium(scene: T.Scene, inventory: Inventory) {
  const { group, bays } = shell()
  scene.add(site(), group, field())
  const stands = sectorIds.map((id) => {
    const structure = stand(id),
      chairs = makeChairs(id, inventory[id])
    scene.add(structure, chairs.mesh)
    return { id, structure, chairs }
  })
  const hemi = new T.HemisphereLight(0xffefd9, 0x998783, 1.55)
  const sun = new T.DirectionalLight(0xffead1, 2.36)
  sun.position.set(94, 123, -54)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -93, right: 93, bottom: -107, top: 107, far: 400 })
  const resolution = matchMedia('(max-width: 760px)').matches ? 1024 : 2048
  sun.shadow.mapSize.set(resolution, resolution)
  sun.shadow.normalBias = 0.12
  sun.shadow.bias = -0.00018
  sun.shadow.radius = 3
  scene.add(sun, hemi)
  const ray = new T.Raycaster()
  function pick(camera: T.Camera, ndc: T.Vector2, active?: Sector) {
    ray.setFromCamera(ndc, camera)
    const hits = stands
      .map(({ id, structure }) => ({ id, hit: ray.intersectObject(structure.children[0], false)[0] }))
      .filter((x) => x.hit)
      .sort((a, b) => a.hit.distance - b.hit.distance)
    const first = hits[0]
    if (!first) return
    if (first.id !== active) return { sector: first.id }
    const { mesh, seats } = stands.find((s) => s.id === active)!.chairs
    const seatHit = ray.intersectObject(mesh, false)[0]
    return { sector: active, seat: seatHit ? seats[seatHit.instanceId!] : undefined }
  }
  function color(active?: Sector, chosen?: Seat, hover?: Sector, hot?: Seat) {
    stands.forEach(({ chairs }) => chairs.mark(active, chosen, hover, hot))
  }
  function dispose() {
    sun.shadow.dispose()
    scene.traverse((obj) => {
      if (obj instanceof T.InstancedMesh) obj.dispose()
      if (obj instanceof T.Mesh) {
        obj.geometry.dispose()
        obj.material.map?.dispose()
        obj.material.dispose()
      }
    })
  }
  return { pick, color, bays, dispose }
}
