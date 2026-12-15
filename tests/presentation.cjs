const assert = require('node:assert/strict')
const { mkdir } = require('node:fs/promises')
const { chromium } = require('playwright')

const url = process.argv[2] ?? 'http://127.0.0.1:4176/'
const filmPath = '/presentacion/zorros-del-desierto.mp4'
const screens = [
  { name: 'escritorio', viewport: { width: 1440, height: 900 } },
  { name: 'tablet', viewport: { width: 768, height: 1024 }, hasTouch: true },
  { name: 'movil', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
]

async function check(browser, { name, ...options }) {
  const page = await browser.newPage({ ...options, reducedMotion: 'reduce' })
  const errors = []
  const videoRequests = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === filmPath) videoRequests.push(request)
  })
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url())
  })
  try {
    const response = await page.goto(url)
    assert.equal(response.status(), 200)
    await page.locator('.loading').waitFor({ state: 'hidden', timeout: 35000 })
    const canvas = page.locator('canvas')
    assert.equal(await canvas.evaluate((element) => !!element.getContext('webgl2')), true)

    const action = (locator) => options.hasTouch ? locator.tap() : locator.click()
    const top = page.getByRole('navigation', { name: 'Contenido del estadio' })
    await page.screenshot({ path: 'test-results/presentacion-inicio-' + name + '.png' })
    await action(top.getByRole('link', { name: 'Guía de uso' }))
    assert.equal(new URL(page.url()).hash, '#guia')
    const guide = page.getByRole('region', { name: 'Tu experiencia, paso a paso' })
    await guide.getByRole('heading', { name: 'Tu experiencia, paso a paso' }).waitFor()
    assert.equal(await guide.getByRole('listitem').count(), 4)
    for (const image of await guide.getByRole('img').all()) {
      await image.scrollIntoViewIfNeeded()
      assert.equal(await image.evaluate((element) => element.decode().then(() => element.naturalWidth)), 960)
    }
    await page.evaluate(() => document.getElementById('guia').scrollIntoView())
    await page.screenshot({ path: 'test-results/presentacion-guia-' + name + '.png' })

    await action(top.getByRole('link', { name: 'Ver video' }))
    const film = page.getByRole('region', { name: 'Conoce el estadio desde una nueva perspectiva' })
    assert.equal(new URL(page.url()).hash, '#presentacion')
    const player = film.locator('video')
    assert.equal(await page.locator('video').count(), 1)
    assert.equal(await player.getAttribute('src'), filmPath)
    assert.equal(await player.getAttribute('aria-label'),
      'El estadio, desde una nueva perspectiva. Video del Estadio Zorros del Desierto')
    const cover = await player.evaluate(async (element) => {
      const poster = new Image()
      poster.src = element.poster
      await poster.decode()
      return {
        width: poster.naturalWidth,
        height: poster.naturalHeight,
        paused: element.paused,
        autoplay: element.autoplay,
        preload: element.preload,
      }
    })
    assert.deepEqual(cover, { width: 720, height: 1280, paused: true, autoplay: false, preload: 'none' })
    assert.equal(videoRequests.length, 0, 'El MP4 se solicita antes de que el visitante lo reproduzca')
    const box = await player.boundingBox()
    assert.ok(Math.abs(box.width / box.height - 9 / 16) < 0.01)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await page.screenshot({ path: 'test-results/presentacion-video-' + name + '.png' })

    const play = film.getByRole('button', { name: 'Reproducir video' })
    if (options.hasTouch) await play.tap()
    else await play.press('Enter')
    await page.waitForFunction(() => document.querySelector('video').currentTime > 0.4, null, { timeout: 20000 })
    const playback = await player.evaluate((element) => ({
      width: element.videoWidth,
      height: element.videoHeight,
      duration: element.duration,
      ready: element.readyState,
      controls: element.controls,
      muted: element.muted,
      inline: element.playsInline,
      error: element.error?.code ?? null,
    }))
    assert.equal(playback.width, 1080)
    assert.equal(playback.height, 1920)
    assert.equal(playback.duration, 78)
    assert.ok(playback.ready >= 2 && playback.controls && playback.inline && !playback.muted)
    assert.equal(playback.error, null)
    assert.ok(videoRequests.length > 0)

    await player.evaluate((element) => {
      element.pause()
      element.volume = 0.4
      element.currentTime = 75
    })
    await page.waitForFunction(() => !document.querySelector('video').seeking)
    assert.deepEqual(await player.evaluate((element) => [element.paused, element.volume, element.currentTime]), [true, 0.4, 75])

    await action(page.getByRole('link', { name: 'Volver al visor 3D' }))
    assert.equal(new URL(page.url()).hash, '#explorar')
    assert.ok(await canvas.evaluate((element) => element.getBoundingClientRect().top >= 0))
    await action(page.getByRole('button', { name: 'Vista aérea', exact: true }))
    assert.equal(await page.getByRole('button', { name: 'Vista aérea', exact: true }).getAttribute('aria-pressed'), 'true')
    assert.deepEqual(errors, [])
    console.log(name + ': guía, portada, reproducción, volumen, avance y regreso al visor verificados.')
  } finally {
    await page.close()
  }
}

async function run() {
  await mkdir('test-results', { recursive: true })
  const browser = await chromium.launch({
    executablePath: process.env.ESTADIO_CHROMIUM,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  try {
    for (const id of ['guia', 'presentacion']) {
      const page = await browser.newPage({ viewport: screens[0].viewport, reducedMotion: 'reduce' })
      try {
        await page.goto(new URL('#' + id, url).href)
        await page.waitForFunction((id) => {
          const top = document.getElementById(id)?.getBoundingClientRect().top
          return top !== undefined && top >= -3 && top < innerHeight * 0.6
        }, id)
      } finally {
        await page.close()
      }
    }
    console.log('Enlaces directos a la guía y al video verificados.')
    for (const screen of screens) await check(browser, screen)
  } finally {
    await browser.close()
  }
}

run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
