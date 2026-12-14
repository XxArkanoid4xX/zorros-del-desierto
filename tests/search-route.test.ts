import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { makeInventory, sectorIds, sectors } from '../src/data/inventory.ts'
import { searchInventory } from '../src/data/seatSearch.ts'
import { exteriorGate, plazaHeight, stairPoints } from '../src/navigation/entrances.ts'
import { findRoute, rankEntrances } from '../src/navigation/route.ts'
import { floor, lengthAt, passage, radius } from '../src/model/layout.ts'
import { Rig, initial } from '../src/view/camera.ts'

const inventory = makeInventory()

test('el buscador usa el catálogo de las cuatro tribunas y admite códigos y nombres', () => {
  const index = searchInventory(inventory)
  for (const section of sectorIds) {
    const seat = inventory[section][1][14]
    assert.equal(index.find(section, ' 02 ', String(seat.number)), seat)
    assert.equal(index.findCode(seat.id.toLowerCase()), seat)
    assert.equal(index.findCode(`${sectors[section].history} fila 2 asiento ${seat.number}`), seat)
    assert.equal(
      index.findCode(`${sectors[section].name.toUpperCase()} fila 02 asiento ${seat.number}`),
      seat,
    )
    assert.ok(index.suggestCode(seat.id.slice(0, -2)).length > 0)
    assert.ok(index.suggestCode(seat.id.slice(0, -2)).length <= 7)
  }
  assert.equal(index.findCode('N-99-991'), undefined)
  assert.equal(index.findCode('N-2-15 sobra'), undefined)
  assert.equal(index.find('sur', '2.0', '15'), undefined)
  const blocked = inventory.pacifico[0].find((item) => !item.available)!
  assert.equal(index.findCode(blocked.id), blocked)
})

test('la cámara enfoca las coordenadas exactas modeladas de la butaca', () => {
  for (const sector of sectorIds) {
    const seat = inventory[sector].at(-1)!.at(-5)!
    const rig = new Rig()
    rig.resize(390, 480)
    rig.set({ ...initial, seat, sector, row: seat.row, block: seat.block, focused: true })
    rig.frame(rig.start + 1000)
    const chair = new Vector3(seat.position.x, seat.position.y + 0.45, seat.position.z)
    assert.ok(rig.camera.position.distanceTo(chair) < 8)
    const centered = chair.project(rig.camera)
    assert.ok(Math.hypot(centered.x, centered.y) < 1e-6)
  }
})

test('las butacas quedan en el peldaño, separadas y fuera del ancho de circulación', () => {
  for (const id of sectorIds) {
    const { side, blocks } = sectors[id]
    for (const row of inventory[id]) {
      for (const [i, seat] of row.entries()) {
        const width = lengthAt(id, radius(id, seat.row))
        const u = side ? seat.position.z : seat.position.x
        const offset = (0.5 + u / width) * blocks - (seat.block - 1)
        assert.ok((Math.min(offset, 1 - offset) * width) / blocks > 0.62 + 0.425 / 2, seat.id)
        if (passage(id, seat.row, seat.block))
          assert.ok(((offset - 0.35) * width) / blocks > 0.425 / 2, seat.id)
        assert.equal(seat.position.y, floor(id, seat.row))
        if (i) {
          const previous = row[i - 1].position
          assert.ok(Math.hypot(seat.position.x - previous.x, seat.position.z - previous.z) > 0.425)
        }
      }
    }
  }
})

test('las rutas conectan los cuatro puntos de partida con la butaca y evitan el campo', () => {
  for (const id of sectorIds) {
    const stairs = stairPoints(id)
    assert.equal(stairs[0][1], plazaHeight)
    for (const [i, point] of stairs.entries()) if (i) assert.ok(point[1] - stairs[i - 1][1] <= 0.203)
    for (const row of [1, 12, sectors[id].rows]) {
      const seat = inventory[id][row - 1].find((item) => item.block === 2)!
      const ranked = rankEntrances(seat)
      assert.equal(ranked.length, 4)
      assert.equal(ranked[0].entry, id)
      assert.deepEqual(rankEntrances(seat, true), [])
      for (const entry of sectorIds) {
        const route = findRoute(entry, seat)!
        assert.deepEqual(route.points[0], exteriorGate(entry))
        assert.deepEqual(route.points.at(-1), [seat.position.x, seat.position.y, seat.position.z])
        assert.ok(route.points.every(([x, , z]) => Math.abs(x) > 34 || Math.abs(z) > 52.5))
        const climbs = route.steps.filter(({ kind }) => kind === 'stairs')
        assert.equal(climbs.length, 2)
        assert.ok(climbs[0].change > 0 && climbs[1].change < 0)
      }
    }
  }
})
