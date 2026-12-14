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
      const canvas = page.locator('canvas')
      const marker = page.locator('[data-sector="pacifico"]')
      await marker.waitFor({ state: 'visible', timeout: 30000 })
      assert.equal(await canvas.evaluate((c) => !!c.getContext('webgl2')), true)
      const readyMs = Math.round(performance.now() - start)
      assert.equal(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            document.documentElement.scrollHeight <= innerHeight,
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
            'WebGL, assets, orbit, zoom, aerial, roof, 4 sectors, seat perspectives and prices, confirmation, return, console',
          assets: [...assets],
        }),
      )
      await ctx.close()
    }
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
