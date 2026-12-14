import * as T from 'three'
import { Rig, type View } from './camera'
import { gestures } from './gestures'
import { buildStadium } from '../model/stadium'
import { horizon } from '../model/horizon'
import { sectorIds, type Inventory, type Sector, type Seat } from '../data/inventory'
import { seatExposure } from '../solar/exposure'
import { pitchBearing, type SunReading } from '../solar/position'
import { entranceMarkers } from '../navigation/entrances'
import { routeVisual } from '../navigation/visual'
import { pointAlong, type SeatRoute } from '../navigation/route'
import type { Point } from '../model/layout'
export type Engine = ReturnType<typeof createEngine>
export type Actions = { choose: (id: Sector) => void; select: (seat: Seat) => void; ready: () => void }
export function createEngine(host: HTMLElement, inventory: Inventory, actions: Actions) {
  const canvas = host.querySelector('canvas')!
  const labels = sectorIds.map((id) => host.querySelector<HTMLElement>('[data-sector="' + id + '"]')!)
  const compass = host.querySelector<HTMLElement>('.needle')!
  const tip = host.querySelector<HTMLElement>('.tooltip')!
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.13
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const scene = new T.Scene(),
    rig = new Rig(),
    model = buildStadium(scene, inventory),
    land = horizon()
  scene.add(land)
  const routeDrawing = routeVisual()
  scene.add(routeDrawing.group)
  const locator = new T.Mesh(
    new T.RingGeometry(0.41, 0.5, 28),
    new T.MeshBasicMaterial({ color: '#ffc655', side: T.DoubleSide }),
  )
  locator.rotation.x = -Math.PI / 2
  locator.visible = false
  scene.add(locator)
  const markers = entranceMarkers().map(({ key, point }) => ({
    point,
    element: host.querySelector<HTMLElement>('[data-entrance="' + key + '"]')!,
  }))
  let navOpen = false,
    hasSolar = false
  let travel: { points: Point[]; length: number; start: number; duration: number } | undefined
  let lightingUpdate: { sun: SunReading; enabled: boolean; power: number } | undefined
  const fog = new T.FogExp2(0xd7d7dd, 0.00108)
  let raf = 0,
    rendered = false
  const eyeDir = new T.Vector3()
  function draw(time: number) {
    raf = 0
    const moving = rig.frame(time)
    const { sector, inside, fullRoof } = rig.view
    if (lightingUpdate) {
      const { sun, enabled, power } = lightingUpdate
      const { sky, daylight } = model.lighting.apply(sun, enabled, power)
      hasSolar = enabled || power > 0.005
      lightingUpdate = undefined
      fog.color.copy(sky)
      host.style.setProperty('--solar-sky', '#' + sky.getHexString())
      host.style.setProperty(
        '--solar-horizon',
        '#' +
          sky
            .clone()
            .lerp(new T.Color('#d2b9a8'), daylight * 0.54)
            .getHexString(),
      )
      host.dataset.solar = String(enabled || power > 0.005)
      model.lenses.material.color.setScalar(0.23 + power * 0.77)
      renderer.shadowMap.needsUpdate = true
    }
    let travelling = false
    if (travel) {
      const progress = travel.duration
        ? T.MathUtils.clamp((time - travel.start) / travel.duration, 0, 1)
        : 1
      travelling = progress < 1
      const offset = progress * travel.length
      const p = pointAlong(travel.points, offset)
      const a = pointAlong(travel.points, Math.max(0, Math.min(offset, travel.length - 0.65)))
      const b = pointAlong(travel.points, Math.min(travel.length, offset + 4))
      const heading = new T.Vector3(b[0] - a[0], 0, b[2] - a[2]).normalize()
      rig.camera.position.set(p[0], p[1] + 1.52, p[2])
      rig.camera.lookAt(p[0] + heading.x * 5, p[1] + 0.7, p[2] + heading.z * 5)
      rig.camera.fov = 62
      rig.camera.updateProjectionMatrix()
      rig.camera.updateMatrixWorld()
      routeDrawing.indicate(p)
    }
    const eyeLevel = inside || !!travel
    host.dataset.following = String(!!travel)
    land.visible = eyeLevel
    scene.fog = eyeLevel ? fog : null
    host.classList.toggle('eye-level', eyeLevel)
    eyeDir.copy(rig.camera.position).setY(0).normalize()
    for (const { part, dir } of model.bays) {
      const visible =
        !navOpen && (inside || (!sector && (fullRoof || (!rig.view.aerial && dir.dot(eyeDir) < -0.12))))
      const casting = visible || hasSolar || navOpen
      if (part.visible !== casting || part.material.colorWrite !== visible) {
        part.visible = casting
        part.material.colorWrite = visible
        part.material.depthWrite = visible
        model.lighting.refreshGeometry()
        renderer.shadowMap.needsUpdate = true
      }
    }
    labels.forEach((el, i) => {
      const p = rig.anchor(sectorIds[i])
      const x = (p.x + 1) * 0.5 * rig.width,
        y = (1 - p.y) * 0.5 * rig.height
      el.style.left = x + 'px'
      el.style.top = y + 'px'
      el.classList.toggle('below', y > rig.height * 0.56)
      el.style.visibility =
        moving || navOpen || sector || x < 28 || x > rig.width - 28 || y < 30 || y > rig.height - 28
          ? 'hidden'
          : 'visible'
    })
    for (const { point, element } of markers) {
      const p = new T.Vector3(...point).project(rig.camera)
      element.style.left = (p.x + 1) * 0.5 * rig.width + 'px'
      element.style.top = (1 - p.y) * 0.5 * rig.height + 'px'
      element.style.visibility =
        navOpen && !travel && !moving && Math.abs(p.x) < 0.956 && Math.abs(p.y) < 0.93
          ? 'visible'
          : 'hidden'
    }
    const heading = rig.heading() - T.MathUtils.degToRad(pitchBearing)
    compass.style.transform = 'rotate(' + heading + 'rad)'
    compass.querySelector('b')!.style.transform = 'rotate(' + -heading + 'rad)'
    renderer.render(scene, rig.camera)
    if (!rendered) {
      rendered = true
      actions.ready()
    }
    if (moving || travelling) invalidate()
  }
  function invalidate() {
    if (!raf) raf = requestAnimationFrame(draw)
  }
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8, Math.sqrt(3200000 / (w * h))))
    renderer.setSize(w, h, false)
    rig.resize(w, h)
    invalidate()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()
  let hover: Sector | undefined, hot: Seat | undefined
  function highlight(id?: Sector, seat?: Seat) {
    if (hover === id && hot === seat) return
    hover = id
    hot = seat
    model.color(rig.view.inside ? undefined : rig.view.sector, rig.view.seat, id, seat)
    invalidate()
  }
  let last = 0
  const detach = gestures(canvas, rig, invalidate, (p, click) => {
    const { sector, inside } = rig.view
    if (inside || navOpen) return
    if (p && !click && performance.now() - last < 42) return
    last = performance.now()
    const hit = p ? model.pick(rig.camera, p, sector) : null
    if (click) {
      if (hit?.seat?.available) actions.select(hit.seat)
      else if (hit && !sector) actions.choose(hit.sector)
      return
    }
    canvas.style.cursor = hit?.seat?.available || (!sector && hit) ? 'pointer' : 'grab'
    highlight(sector ? undefined : hit?.sector, hit?.seat)
    tip.hidden = !hit?.seat
    if (p && hit?.seat) {
      const s = hit.seat
      tip.textContent =
        'Fila ' + s.row + ' · Asiento ' + s.number + (s.available ? '' : ' · No disponible')
      tip.style.left = Math.max(100, Math.min(rig.width - 100, ((p.x + 1) * rig.width) / 2)) + 'px'
      tip.style.top = Math.max(50, ((1 - p.y) * rig.height) / 2) + 'px'
    }
  })
  return {
    highlight,
    illuminate(sun: SunReading, enabled: boolean, power: number) {
      lightingUpdate = { sun, enabled, power }
      invalidate()
    },
    exposure(seat: Seat, sun: SunReading) {
      return seatExposure(seat, sun, model.occluders)
    },
    route(open: boolean) {
      if (navOpen !== open) {
        model.lighting.refreshGeometry()
        renderer.shadowMap.needsUpdate = true
      }
      navOpen = open
      travel = undefined
      model.circulation.visible = open
      routeDrawing.group.visible = open
      if (!open) routeDrawing.set()
      invalidate()
    },
    showRoute(plan?: SeatRoute) {
      travel = undefined
      routeDrawing.set(plan)
      invalidate()
    },
    follow(step?: SeatRoute['steps'][number]) {
      if (step) {
        const reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        travel = {
          points: step.points,
          length: step.length,
          start: performance.now(),
          duration: reduce ? 0 : Math.min(7800, Math.max(1150, step.length * 180)),
        }
      } else {
        travel = undefined
        routeDrawing.indicate()
      }
      invalidate()
    },
    update(view: View) {
      hover = hot = undefined
      tip.hidden = true
      locator.visible = !!(view.focused && view.sector && !view.inside && view.seat)
      if (locator.visible && view.seat) {
        const point = view.seat.position
        locator.position.set(point.x, point.y + 0.04, point.z)
      }
      rig.set(view)
      model.color(view.inside ? undefined : view.sector, view.seat)
      invalidate()
    },
    reset() {
      rig.set(rig.view, true)
      invalidate()
    },
    zoom(f: number) {
      rig.dolly(f)
      invalidate()
    },
    destroy() {
      observer.disconnect()
      detach()
      cancelAnimationFrame(raf)
      routeDrawing.dispose()
      scene.remove(routeDrawing.group)
      model.dispose()
      renderer.dispose()
    },
  }
}
