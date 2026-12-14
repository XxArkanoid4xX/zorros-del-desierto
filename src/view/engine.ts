import * as T from 'three'
import { Rig, type View } from './camera'
import { gestures } from './gestures'
import { buildStadium } from '../model/stadium'
import { horizon } from '../model/horizon'
import { sectorIds, type Inventory, type Sector, type Seat } from '../data/inventory'
export type Engine = ReturnType<typeof createEngine>
export type Actions = { choose: (id: Sector) => void; select: (seat: Seat) => void }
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
  const fog = new T.FogExp2(0xd7d7dd, 0.00108)
  let raf = 0
  const eyeDir = new T.Vector3()
  function draw(time: number) {
    raf = 0
    const moving = rig.frame(time)
    const { sector, inside, fullRoof } = rig.view
    land.visible = inside
    scene.fog = inside ? fog : null
    eyeDir.copy(rig.camera.position).setY(0).normalize()
    for (const { part, dir } of model.bays) {
      const visible = inside || (!sector && (fullRoof || (!rig.view.aerial && dir.dot(eyeDir) < -0.12)))
      if (part.visible !== visible) {
        part.visible = visible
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
        moving || sector || x < 28 || x > rig.width - 28 || y < 30 || y > rig.height - 28
          ? 'hidden'
          : 'visible'
    })
    compass.style.transform = 'rotate(' + rig.heading() + 'rad)'
    compass.querySelector('b')!.style.transform = 'rotate(' + -rig.heading() + 'rad)'
    renderer.render(scene, rig.camera)
    if (moving) invalidate()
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
    if (inside) return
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
    update(view: View) {
      hover = hot = undefined
      tip.hidden = true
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
      model.dispose()
      renderer.dispose()
    },
  }
}
