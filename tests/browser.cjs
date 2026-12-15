const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')
const { chromium } = require('playwright')
const { createHash } = require('node:crypto')
const url = process.argv[2] ?? 'http://127.0.0.1:4176/'
const results = path.resolve('test-results')
fs.mkdirSync(results, { recursive: true })
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const sectors = [
  ['pacifico', 'Tribuna Pacífico', '$22.000'],
  ['andes', 'Tribuna Andes', '$11.000'],
  ['norte', 'Galería Norte', '$8.500'],
  ['sur', 'Galería Sur', '$8.500'],
]
async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.ESTADIO_CHROMIUM,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  try {
    for (const mobile of [false, true]) {
      const viewport = mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 }
      const ctx = await browser.newContext({
        viewport,
        isMobile: mobile,
        hasTouch: mobile,
        reducedMotion: 'reduce',
      })
      const page = await ctx.newPage()
      const errors = []
      const assets = new Set()
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (
          m.type() === 'error' ||
          (m.type() === 'warning' && !m.text().includes('GPU stall due to ReadPixels'))
        )
          errors.push(m.text())
      })
      page.on('requestfailed', (req) => errors.push(req.url() + ' ' + req.failure()?.errorText))
      page.on('response', (r) => {
        if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
        if (r.ok() && new URL(r.url()).origin === new URL(url).origin)
          assets.add(new URL(r.url()).pathname)
      })
      const start = performance.now()
      const response = await page.goto(url)
      assert.equal(response.status(), 200)
      console.log('Verifying ' + viewport.width + 'x' + viewport.height)
      await page.getByRole('heading', { level: 1, name: 'Zorros del Desierto' }).waitFor()
      await page.locator('.calama-hero-image').evaluate((image) => image.decode())
      await page.getByRole('link', { name: 'Explorar estadio', exact: true }).click()
      const canvas = page.locator('canvas')
      const marker = page.locator('[data-sector="pacifico"]')
      await marker.waitFor({ state: 'visible', timeout: 30000 })
      assert.equal(await canvas.evaluate((c) => !!c.getContext('webgl2')), true)
      const readyMs = Math.round(performance.now() - start)
      assert.equal(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            document.querySelector('#explorar').getBoundingClientRect().bottom <= innerHeight + 1,
        ),
        true,
      )
      const initialPosition = await marker.evaluate((el) => el.style.left + '/' + el.style.top)
      const button = (name) => page.getByRole('button', { name, exact: true })
      const action = (locator) => (mobile ? locator.tap() : locator.click())
      const screenshot = async (locator) => hash(await locator.screenshot({ timeout: 20000 }))
      if (!mobile) await page.screenshot({ path: path.join(results, 'zorros-escritorio.png') })
      const compass = page.locator('.needle')
      const transform = () => compass.evaluate((el) => el.style.transform)
      const initialHeading = await transform()
      const waitForHeading = (previous) =>
        page.waitForFunction((h) => document.querySelector('.needle').style.transform !== h, previous)
      const bounds = await canvas.boundingBox()
      const x = Math.round(bounds.x + bounds.width * 0.52),
        y = Math.round(bounds.y + bounds.height * 0.42)
      const client = mobile ? await ctx.newCDPSession(page) : null
      const touch = (type, points) =>
        client.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: points.map(([x, y, id]) => ({ x, y, id })),
        })
      if (mobile) {
        await touch('touchStart', [[x, y, 1]])
        for (let i = 1; i <= 6; i++) await touch('touchMove', [[x - i * 13, y + i * 3, 1]])
        await touch('touchEnd', [])
        await page.waitForFunction(
          (previous) => document.querySelector('.needle').style.transform !== previous,
          initialHeading,
        )
        await action(button('Restablecer vista'))
        await touch('touchStart', [
          [x - 28, y, 1],
          [x + 28, y, 2],
        ])
        for (let i = 1; i <= 6; i++)
          await touch('touchMove', [
            [x - 28 - i * 6, y, 1],
            [x + 28 + i * 6, y, 2],
          ])
        await touch('touchEnd', [])
        await page.waitForFunction((previous) => {
          const pin = document.querySelector('[data-sector="pacifico"]')
          return pin.style.left + '/' + pin.style.top !== previous
        }, initialPosition)
      } else {
        await page.mouse.move(x, y)
        await page.mouse.down()
        await page.mouse.move(x - 100, y + 50, { steps: 8 })
        await page.mouse.up()
        await waitForHeading(initialHeading)
        await action(button('Restablecer vista'))
        await action(button('Acercar'))
        await page.waitForFunction(
          (previous) => {
            const pin = document.querySelector('[data-sector="pacifico"]')
            return pin.style.left + '/' + pin.style.top !== previous
          },
          initialPosition,
          { timeout: 10000 },
        )
      }
      await action(button('Restablecer vista'))
      const orbital = await screenshot(canvas)
      await action(button('Vista aérea'))
      assert.equal(await button('Vista aérea').getAttribute('aria-pressed'), 'true')
      assert.notEqual(await screenshot(canvas), orbital)
      await action(button('Vista 3D'))
      await action(button('Ver cubierta'))
      assert.equal(await button('Cortar cubierta').getAttribute('aria-pressed'), 'true')
      await action(button('Cortar cubierta'))
      const pictures = new Set()
      for (const [id, name, price] of sectors) {
        console.log('Sector ' + name)
        await action(page.locator('.sectorCard').filter({ hasText: name }))
        const picker = page.locator('.picker')
        await picker.getByText(name, { exact: true }).waitFor()
        const available = picker.getByRole('button', { name: /^Asiento \d+$/ })
        assert.ok((await available.count()) > 0)
        assert.ok((await picker.getByRole('button', { name: /no disponible/ }).count()) > 0)
        const number = (await available.first().innerText()).trim()
        const blocked = picker.getByRole('button', { name: /no disponible/ }).first()
        assert.equal(await blocked.isDisabled(), true)
        await action(available.first())
        const details = page.locator('.details')
        await details.getByText(price, { exact: true }).waitFor()
        assert.match(await details.innerText(), new RegExp('Asiento ' + number + '\\b'))
        const picture = await screenshot(canvas)
        assert.ok(!pictures.has(picture))
        pictures.add(picture)
        if (id === 'pacifico') {
          if (mobile) {
            await touch('touchStart', [[x, y, 1]])
            for (let i = 1; i <= 6; i++) await touch('touchMove', [[x - i * 13, y + i * 3, 1]])
            await touch('touchEnd', [])
            assert.notEqual(await screenshot(canvas), picture)
            assert.match(await details.innerText(), new RegExp('Asiento ' + number + '\\b'))
          } else {
            await page.mouse.move(x, y)
            await page.mouse.down()
            await page.mouse.move(x - 102, y + 22, { steps: 8 })
            await page.mouse.up()
            assert.notEqual(await screenshot(canvas), picture)
            assert.match(await details.innerText(), new RegExp('Asiento ' + number + '\\b'))
          }
          await action(button('Cambiar asiento'))
          assert.equal(await picker.locator('button.selected').innerText(), number)
          await action(available.nth(1))
          assert.notEqual(await screenshot(canvas), picture)
          await action(button('Continuar'))
          const dialog = page.getByRole('dialog')
          await dialog.getByText(price + ' CLP', { exact: true }).waitFor()
          await action(dialog.getByRole('button', { name: 'Confirmar selección' }))
          await dialog.getByRole('heading', { name: 'Selección confirmada' }).waitFor()
          await action(dialog.getByRole('button', { name: 'Volver al estadio' }))
        } else {
          if (mobile && id === 'sur')
            await page.screenshot({ path: path.join(results, 'zorros-movil.png') })
          await action(button('Volver al estadio'))
        }
        await button('Ver mi asiento').waitFor()
        if (id === 'pacifico') {
          await action(button('Ver mi asiento'))
          await details.getByText(price, { exact: true }).waitFor()
          await action(button('Volver al estadio'))
        }
      }
      await action(button('Encuentra tu asiento'))
      const finder = page.getByRole('complementary', { name: 'Encuentra tu asiento' })
      const code = finder.getByLabel('O ingresa el código de la localidad')
      const locate = finder.getByRole('button', { name: 'Localizar asiento' })
      await code.fill('P-99-999')
      await action(locate)
      await finder.getByRole('alert').waitFor()
      await code.fill('P-2-')
      assert.ok(await finder.locator('datalist').last().locator('option').count())
      await code.fill('Pacífico fila 02 asiento 001')
      await action(locate)
      await finder.locator('.finder-summary').getByText(/P-2-1/).waitFor()
      await page.getByText('Ubicación de tu asiento', { exact: true }).waitFor()
      if (!mobile) await page.screenshot({ path: path.join(results, 'zorros-butaca-localizada.png') })
      const located = await screenshot(canvas)
      await action(finder.getByRole('button', { name: 'Ver desde mi asiento' }))
      await page.getByText('Vista desde tu asiento', { exact: true }).waitFor()
      assert.notEqual(await screenshot(canvas), located)

      await action(finder.getByRole('button', { name: 'Consultar exposición solar' }))
      await page.getByLabel('Fecha', { exact: true }).fill('2026-12-21')
      const clock = page.getByLabel('Hora', { exact: true })
      await clock.fill('08:30')
      await page.locator('.exposure-result').waitFor()
      const morning = await screenshot(canvas)
      await clock.fill('14:00')
      assert.notEqual(await screenshot(canvas), morning)
      assert.match(await page.locator('.exposure-card').innerText(), /Asiento 1\b/)
      if (!mobile) await page.screenshot({ path: path.join(results, 'zorros-luz-natural.png') })
      await clock.fill('23:10')
      await action(button('Luz artificial'))
      assert.match(await page.locator('.exposure-card').innerText(), /82%/)
      const night = await screenshot(canvas)
      if (!mobile) await page.screenshot({ path: path.join(results, 'zorros-luz-nocturna.png') })
      const mode = page.getByLabel('Modo de luminarias')
      await mode.selectOption('off')
      assert.match(await page.locator('.exposure-card').innerText(), /0%/)
      assert.notEqual(await screenshot(canvas), night)
      await mode.selectOption('on')
      const intensity = page.getByRole('slider', { name: 'Intensidad artificial' })
      await intensity.press('Home')
      await intensity.press('ArrowRight')
      assert.match(await page.locator('.exposure-card').innerText(), /1%/)
      await mode.selectOption('auto')
      await action(button('Luz natural'))
      await clock.fill('14:00')

      await action(button('Encuentra tu asiento'))
      await finder.locator('.finder-summary').getByText(/P-2-1/).waitFor()
      await action(finder.getByRole('button', { name: 'Cómo llegar a mi asiento' }))
      await page.locator('.navigation-results').waitFor()
      const entrance = page.getByLabel('Punto de partida')
      assert.equal(await entrance.inputValue(), 'pacifico')
      assert.match(await page.locator('.route-steps').innerText(), /Escaleras/)
      if (!mobile) {
        const plotted = await screenshot(canvas)
        await page.screenshot({ path: path.join(results, 'zorros-ruta.png') })
        await action(button('Cancelar'))
        assert.notEqual(await screenshot(canvas), plotted)
        await action(button('Trazar recorrido'))
      }
      await entrance.selectOption('norte')
      assert.match(await page.locator('.route-steps').innerText(), /Desde Ingreso Galería Norte/)
      await action(page.locator('.route-steps button').first())
      await page.locator('.stage[data-following="true"]').waitFor()
      await action(button('Siguiente'))
      await action(button('Ver recorrido completo'))
      await page.getByText('Buscar sin escaleras', { exact: true }).click()
      await page.getByRole('heading', { name: 'Ruta sin escaleras no disponible' }).waitFor()
      await action(button('Volver a explorar'))
      await page
        .locator('.details')
        .getByText(/Fila 2 · Asiento 1/)
        .waitFor()
      await action(button('Encuentra tu asiento'))
      await action(finder.getByRole('button', { name: 'Galería Norte en el plano' }))
      assert.equal(await finder.getByRole('button', { name: 'Galería Norte en el plano' }).getAttribute('aria-pressed'), 'true')
      await finder.getByLabel('Fila', { exact: true }).fill('3')
      const row = finder.getByRole('group', { name: 'Localidades del bloque' })
      await action(row.getByRole('button', { name: 'Ubicar asiento 1', exact: true }))
      await finder.locator('.finder-summary').getByText(/N-3-1/).waitFor()
      await action(finder.getByRole('button', { name: 'Ver desde mi asiento' }))
      const compare = finder.getByRole('region', { name: 'Comparar perspectivas' })
      const north = await screenshot(canvas)
      await action(compare.getByRole('button', { name: 'Ver perspectiva P-2-1', exact: true }))
      await finder.locator('.finder-summary').getByText(/P-2-1/).waitFor()
      assert.notEqual(await screenshot(canvas), north, 'La comparación debe mover la cámara')
      if (!mobile) await page.screenshot({ path: path.join(results, 'zorros-comparacion.png') })
      for (const expected of [/\/marca\.svg$/, /\.js$/, /\.css$/, /\.woff2$/]) {
        assert.ok(
          [...assets].some((asset) => expected.test(asset)),
          String(expected),
        )
      }
      assert.deepEqual(errors, [])
      console.log(
        JSON.stringify({
          viewport,
          touch: mobile,
          readyMs,
          checks:
            'WebGL, resources, camera, four sectors, seat search, interactive plan, comparison, lighting, routes, confirmation and console',
          assets: [...assets],
        }),
      )
      await ctx.close()
    }
    const tablet = await browser.newPage({ viewport: { width: 768, height: 1024 }, hasTouch: true })
    try {
      assert.equal((await tablet.goto(url)).status(), 200)
      await tablet.locator('.loading').waitFor({ state: 'hidden' })
      await tablet.getByRole('link', { name: 'Abrir plano de asientos', exact: true }).tap()
      const panel = tablet.getByRole('complementary', { name: 'Encuentra tu asiento' })
      await panel.getByRole('combobox', { name: 'Sector', exact: true }).selectOption('andes')
      await panel.getByLabel('Fila', { exact: true }).fill('3')
      await panel.getByLabel('Asiento', { exact: true }).fill('15')
      await panel.getByRole('button', { name: 'Localizar asiento' }).tap()
      await panel.getByText(/A-3-15/).waitFor()
      assert.ok((await tablet.locator('canvas').boundingBox()).height >= 400)
      assert.equal(await tablet.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
      await tablet.screenshot({ path: path.join(results, 'zorros-tablet.png') })
      console.log('768 x 1024: buscador y visor comprobados.')
    } finally {
      await tablet.close()
    }
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
