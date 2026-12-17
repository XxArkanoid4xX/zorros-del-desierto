import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, Mesh, MeshBasicMaterial } from 'three'
import {
  calculateSun,
  clockLabel,
  fixtureLevel,
  inStadiumTime,
  shiftTime,
  stadiumCoordinates,
  stadiumInstant,
} from '../src/solar/position.ts'
import { incidenceFromSeat, seatExposure } from '../src/solar/exposure.ts'
import { makeInventory } from '../src/data/inventory.ts'
import { eye } from '../src/model/layout.ts'

test('la hora solar de Calama respeta el horario de verano y el de invierno', () => {
  const summer = stadiumInstant({ date: '2026-01-22', minute: 720 })
  const winter = stadiumInstant({ date: '2026-06-22', minute: 720 })
  assert.equal(summer.offset, '-03:00')
  assert.equal(winter.offset, '-04:00')
  assert.equal(summer.epochMilliseconds, Date.UTC(2026, 0, 22, 15))
  assert.equal(winter.epochMilliseconds, Date.UTC(2026, 5, 22, 16))
  assert.notEqual(
    stadiumInstant({ date: '2026-01-22', minute: 720 }, 'UTC').epochMilliseconds,
    summer.epochMilliseconds,
  )
  assert.deepEqual(inStadiumTime(winter.epochMilliseconds), {
    date: '2026-06-22',
    minute: 720,
    offset: '-04:00',
  })
  const rollover = shiftTime({ date: '2026-06-22', minute: 1435 }, 15)
  assert.deepEqual(rollover, { date: '2026-06-23', minute: 10, offset: '-04:00' })
  assert.equal(clockLabel(rollover.minute), '00:10')
  const gap = stadiumInstant({ date: '2026-09-06', minute: 15 })
  assert.equal(gap.hour, 1)
  const repeated = shiftTime({ date: '2026-04-04', minute: 23 * 60 + 50, offset: '-03:00' }, 15)
  assert.equal(repeated.minute, 23 * 60 + 5)
  assert.equal(repeated.offset, '-04:00')
  assert.equal(stadiumInstant(repeated).epochMilliseconds, Date.UTC(2026, 3, 5, 3, 5))
})

test('el sol se mueve de este a oeste y cambia en el solsticio', () => {
  assert.equal(stadiumCoordinates.latitude, -22.46028)
  assert.equal(stadiumCoordinates.longitude, -68.92056)
  const position = (minute: number, date = '2026-12-21') => calculateSun({ date, minute })
  const morning = position(510),
    noon = position(820),
    afternoon = position(1050),
    evening = position(1220),
    night = position(60)
  assert.ok(morning.altitude > 0 && morning.direction[0] > 0.6)
  assert.ok(noon.altitude > 80)
  assert.ok(afternoon.altitude > 0 && afternoon.direction[0] < -0.6)
  assert.ok(evening.altitude < 4 && evening.altitude > -10)
  assert.ok(night.altitude < -18 && night.direct === 0)
  assert.ok(position(820, '2026-06-21').altitude < 45)
  assert.ok(Math.abs(Math.hypot(...morning.direction) - 1) < 1e-9)
  assert.match(morning.sunrise, /^\d\d:\d\d$/)
  assert.match(morning.sunset, /^\d\d:\d\d$/)
  assert.notEqual(morning.sunset, position(820, '2026-06-21').sunset)
})

test('los focos en automático aumentan en el crepúsculo y el control manual tiene prioridad', () => {
  assert.equal(fixtureLevel('auto', 35, 2, 0.8), 0)
  assert.ok(fixtureLevel('auto', 0, 2, 0.8) > 0)
  assert.ok(fixtureLevel('auto', 0, 2, 0.8) < fixtureLevel('auto', -12, 2, 0.8))
  assert.equal(fixtureLevel('auto', -30, 2, 0.8), 0.8)
  assert.equal(fixtureLevel('on', 60, 2, 0.25), 0.25)
  assert.equal(fixtureLevel('off', -20, 2, 1), 0)
})

test('los rayos distinguen sol, sombra y exposición parcial en posiciones individuales', () => {
  const [first, ...rest] = makeInventory().pacifico[0]
  const last = rest.at(-1)!
  const [x, y, z] = eye(first)
  const cover = new Mesh(new BoxGeometry(1, 0.3, 1), new MeshBasicMaterial())
  const sun = {
    ...calculateSun({ date: '2026-12-21', minute: 820 }),
    direction: [0, 1, 0] as [number, number, number],
  }
  cover.position.set(x, y + 2, z)
  cover.visible = false // A hidden roof in the cutaway still occludes physical light.
  cover.updateMatrixWorld()
  assert.equal(seatExposure(first, sun, [cover]).state, 'shade')
  assert.equal(seatExposure(last, sun, [cover]).state, 'direct')
  cover.position.z += 0.48
  cover.updateMatrixWorld()
  assert.equal(seatExposure(first, sun, [cover]).state, 'partial')
  assert.equal(seatExposure(first, sun, []).state, 'unknown')
  assert.equal(seatExposure(first, { ...sun, altitude: -12 }, [cover]).lowSun, true)
  cover.geometry.dispose()
  cover.material.dispose()
})

test('la incidencia al mirar hacia el campo se refleja entre las galerías', () => {
  const inventory = makeInventory()
  const north = inventory.norte[0][0]
  const south = inventory.sur[0][0]
  const reading = { ...calculateSun({ date: '2026-06-21', minute: 810 }), direction: [1, 0, 0] as [number, number, number] }
  assert.equal(incidenceFromSeat(north, reading), 'Por la izquierda')
  assert.equal(incidenceFromSeat(south, reading), 'Por la derecha')
  assert.equal(incidenceFromSeat(south, { ...reading, altitude: 84 }), 'Sobre la cabeza')
})
