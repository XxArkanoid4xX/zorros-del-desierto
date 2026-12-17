import { Color, DirectionalLight, HemisphereLight, Scene, SpotLight, Vector3 } from 'three'
import { sectors } from '../data/sectors'
import type { SunReading } from '../solar/position'
import { at, backOfStand, floor } from './layout'

export const fixtureGroups = (['pacifico', 'andes'] as const).flatMap((sector) =>
  [0.22, 0.4, 0.6, 0.78].map((t) => {
    const roof = backOfStand(sector) + 3.8
    const top = floor(sector, sectors[sector].rows + 1) + 5.8
    return { sector, t, roof, top, head: at(sector, t, roof - 12.05, top + 3.1) }
  }),
)

export function stadiumLighting(scene: Scene) {
  const lowResolution = globalThis.matchMedia?.('(max-width: 760px)').matches
  const neutral = new Vector3(94, 123, -54)
  const sun = new DirectionalLight(0xffead1, 2.36)
  sun.position.copy(neutral)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -105, right: 105, bottom: -112, top: 112, near: 4, far: 370 })
  sun.shadow.mapSize.setScalar(lowResolution ? 1024 : 2048)
  sun.shadow.normalBias = 0.047
  sun.shadow.bias = -0.00049
  const ambient = new HemisphereLight(0xffefd9, 0x998783, 1.55)
  const wash = new HemisphereLight(0xdbe9ff, 0x4a465e, 0)
  const lamps = fixtureGroups.map(({ sector, head }, i) => {
    const light = new SpotLight(0xf1f4ff, 0, 125, 0.68, 0.85, 1.34)
    light.position.set(...head)
    const end = i % 4 === 0 || i % 4 === 3
    light.target.position.set(sectors[sector].sign * (end ? -9.5 : 4.5), 0, head[2] * (end ? 1.04 : .88))
    light.castShadow = i === 1 || i === 6
    light.shadow.mapSize.setScalar(lowResolution ? 512 : 1024)
    light.shadow.camera.near = 4
    light.shadow.camera.far = 108
    light.shadow.autoUpdate = false
    light.shadow.normalBias = 0.078
    light.shadow.bias = -0.00036
    scene.add(light, light.target)
    return light
  })
  scene.add(sun, ambient, wash)
  const skyDay = new Color('#d7d7dd')
  const skyNight = new Color('#16182e')
  const skyDusk = new Color('#cb8063')
  let lastPower = 0

  function apply(reading: SunReading, enabled: boolean, power: number) {
    const daylight = enabled ? reading.daylight : 1
    sun.visible = !enabled || reading.altitude > 0
    if (enabled) sun.position.set(...reading.direction).multiplyScalar(175)
    else sun.position.copy(neutral)
    sun.color.set(enabled && reading.altitude < 17 ? '#ffcca4' : '#ffead1')
    sun.intensity = enabled ? 2.6 * reading.direct : 2.36
    sun.shadow.needsUpdate = sun.visible
    ambient.intensity = enabled ? 0.15 + daylight * 1.4 : 1.55
    wash.intensity = power * 1.12
    for (const lamp of lamps) {
      lamp.visible = power > 0.005
      lamp.intensity = power * (lamp.castShadow ? 274 : 236)
      if (lamp.visible && lastPower <= 0.005) lamp.shadow.needsUpdate = true
    }
    lastPower = power
    const sky = skyNight.clone().lerp(skyDay, daylight)
    if (enabled) sky.lerp(skyDusk, Math.max(0, 1 - Math.abs(reading.altitude - 2) / 13) * 0.54)
    return { sky, daylight }
  }

  return {
    apply,
    refreshGeometry() {
      for (const lamp of lamps) if (lamp.visible) lamp.shadow.needsUpdate = true
    },
    dispose() {
      sun.shadow.dispose()
      lamps.forEach((lamp) => lamp.shadow.dispose())
    },
  }
}
