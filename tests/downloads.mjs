import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright-core'

const url = process.env.URL || 'http://127.0.0.1:5173/'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  for (const [name, hash, selector] of [
    ['Finder', '', '.column'],
    ['Map', '#map/endings', '.story'],
  ]) {
    const context = await browser.newContext({ viewport: { width: 1366, height: 900 } })
    const page = await context.newPage()
    const errors = []
    const responses = []
    page.on('pageerror', (error) => errors.push(error))
    page.on('requestfailed', (request) => errors.push([request.url(), request.failure()]))
    page.on('response', (response) => {
      if (!response.ok()) errors.push([response.status(), response.url()])
      else responses.push(response)
    })
    await page.goto(url + hash)
    await page.waitForSelector(selector)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForLoadState('networkidle')

    let bytes = 0
    while (responses.length) {
      const bodies = await Promise.all(responses.splice(0).map((response) => response.body()))
      for (const body of bodies) bytes += gzipSync(body).length
    }
    console.log(name, 'gzip bytes', bytes)
    await page.close()
    await context.close()
    assert.deepEqual(errors, [])
    assert.ok(bytes > 0 && bytes < 1_500_000, name + ' outside download budget')
  }
} finally {
  await browser.close()
}
