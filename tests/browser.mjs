import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const url = process.env.URL || 'http://127.0.0.1:5173/'
  for (const [width, height] of [
    [1366, 900],
    [390, 844],
    [320, 690],
    [1024, 768],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: width < 600,
      hasTouch: width < 600,
    })
    page.setDefaultTimeout(3500)
    const errors = []
    page.on('pageerror', (e) => errors.push(e))
    page.on('response', (r) => {
      if (!r.ok() && r.status() !== 304) errors.push([r.status(), r.url()])
    })
    async function checkPage() {
      await page.evaluate(() => document.fonts.ready)
      await page.waitForLoadState('networkidle')
      assert.deepEqual(errors, [])
    }
    await page.route('**/*', (route) => route.continue())
    await page.goto(url)
    await page.waitForSelector('.column')
    async function shot(name) {
      await page.evaluate(() => document.fonts.ready)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await page.screenshot({ path: join(tmpdir(), name + width + '.png'), fullPage: true })
    }
    await shot('sc')
    await checkPage()
    if (width === 1366) {
      const metadata = (selector) => page.locator('meta[' + selector + ']').getAttribute('content')
      const image = await metadata('property="og:image"')
      assert.equal(image, 'https://rodferro.github.io/sound-cousins/preview.png')
      assert.equal(await metadata('name="twitter:image"'), image)
      assert.equal(await metadata('name="twitter:card"'), 'summary_large_image')
      const preview = await page.request.get(new URL('preview.png', url).href)
      assert.equal(preview.status(), 200)
      assert.match(preview.headers()['content-type'], /image\/png/)
      const png = await preview.body()
      assert.equal(png.readUInt32BE(16), 1200)
      assert.equal(png.readUInt32BE(20), 630)

      await page.click('#credits')
      const licenses = await page
        .locator('dialog a[href^="./licenses/"]')
        .evaluateAll((links) => links.map((link) => link.href))
      assert.equal(licenses.length, 4)
      for (const href of licenses) {
        assert.ok(href.startsWith(new URL('licenses/', url).href))
        const response = await page.request.get(href)
        assert.equal(response.status(), 200)
        assert.match(await response.text(), /SIL OPEN FONT LICENSE/i)
      }
      await page.keyboard.press('Escape')
    }
    const q = page.locator('#q')
    async function select(query, word) {
      await q.fill(query)
      await q.press('Enter')
      await page.waitForFunction((w) => document.title.startsWith(w + ' ·'), word, {
        timeout: 2000,
      })
    }
    await select('gakkou', '学校')
    assert.match(await page.locator('.notes').innerText(), /gaku becomes gak- before k/)
    await shot('school')

    await select('student', '学生')
    assert.match(await page.locator('.meaning .gloss-note').innerText(), /university/)
    await q.fill('北京')
    assert.equal(await page.locator('#match0 .usual-search').innerText(), 'Usually ペキン, Beijing')
    await select('北京', '北京')
    assert.match(await page.locator('.usual').innerText(), /Usually read ペキン/)
    await page.click('#theme')
    await shot('beijing')
    await page.click('#theme')
    await select('도서관', '図書館')
    await page.click('#readings')
    assert.match(await page.locator('.expanded').innerText(), /ず/)
    await shot('library')
    await select('一問一答', '一問一答')
    await shot('four')
    await page.locator('[data-part]').first().click()
    await page.waitForSelector('.details')
    assert.match(page.url(), /map\/initials/)
    assert.equal(await page.locator('.sample').first().getAttribute('href'), '#一問一答')
    await page.click('#finder-link')
    await page.click('#map-link')
    await page.waitForSelector('.story')
    const story = page.locator('.story')
    assert.deepEqual(await story.locator('p [lang="ko"]').allTextContents(), ['십'])
    assert.deepEqual(await story.locator('p [lang="ja"]').allTextContents(), ['ふ', 'じふ', 'じゅう'])
    assert.match(await story.locator('p').innerText(), /spelled the same ending with ふ, which was originally pronounced closer to pu/)
    const citation = story.getByRole('link', { name: 'Vance (2022), p. 94', exact: true })
    assert.equal(await citation.getAttribute('href'), 'https://doi.org/10.1515/9783110755107')
    const phone = width < 701
    assert.equal(await page.locator('table').isVisible(), phone)
    if (phone) assert.equal(await page.locator('.grid-wrap').evaluate((e) => e.scrollTop), 0)
    await shot('map')
    assert.equal(await page.locator('.sample strong').first().innerText(), '十')
    await page.click('[data-step="1"]')
    assert.match(await page.locator('.pager').innerText(), /2 \/ 13/)
    await page.click('[data-step="-1"]')
    if (phone) await page.click('[data-view="chart"]')
    const toggle = page.getByRole('switch', { name: 'Show rare' })
    assert.equal(await toggle.getAttribute('aria-checked'), 'false')
    assert.equal(await page.locator('.band').count(), 14)
    assert.equal(await page.locator('#hidden-count').innerText(), '64 pairs hidden')
    if (width === 1366) {
      await page.mouse.move(0, 0)
      const opacities = () =>
        page
          .locator('.band path:last-child')
          .evaluateAll((paths) => paths.map((path) => Number(getComputedStyle(path).opacity)))
      const resting = await opacities()
      assert.ok(resting.every((value) => value === resting[0] && value >= 0.5))
      const band = page.locator('.band[href="#map/endings/m/n"]')
      await band.focus()
      assert.equal((await opacities()).filter((value) => value < resting[0]).length, 13)
      await band.blur()
      assert.deepEqual(await opacities(), resting)
    }
    await toggle.click()
    assert.equal(await page.locator('#hidden-count').innerText(), '0 pairs hidden')
    assert.equal(await page.locator('.band').count(), 31)
    await toggle.press('Space')
    assert.equal(await page.locator('.band').count(), 14)
    await page.click('.band[href="#map/endings/k/ku"]', { force: true })
    await page.waitForSelector('.band[href="#map/endings/k/ku"][aria-current="true"]')
    if (width === 1366) {
      const selected = page.locator('.band[aria-current=true] path:last-child')
      const other = page.locator('.band[href="#map/endings/m/n"]')
      const inspect = other.locator('path:last-child')
      const opacity = (node) => node.evaluate((e) => Number(getComputedStyle(e).opacity))
      await page.mouse.move(0, 0)
      assert.ok((await opacity(selected)) > (await opacity(inspect)))
      await inspect.hover()
      assert.ok((await opacity(inspect)) > (await opacity(selected)))
      await page.mouse.move(0, 0)
      await other.focus()
      assert.ok((await opacity(inspect)) > (await opacity(selected)))
      await other.blur()
      assert.ok((await opacity(selected)) > (await opacity(inspect)))
    }
    await shot('chart')
    await page.click('[data-view="table"]')
    assert.equal(await page.locator('tbody tr').count(), 31)
    const koreanColumn = page.locator('tbody tr td:first-child')
    assert.match(await koreanColumn.last().innerText(), /None/)
    assert.doesNotMatch(await koreanColumn.first().innerText(), /None/)
    await page.click('[data-sort="2"]')
    assert.match(await koreanColumn.first().innerText(), /None/)
    assert.equal(await page.locator('tbody tr:first-child td:nth-child(3)').innerText(), '715')
    await page.click('[data-sort="2"]')
    assert.equal(await page.locator('tbody tr:first-child td:nth-child(3)').innerText(), '1')
    await page.locator('tr:has(.rare) a').first().click()
    await page.waitForSelector('.details .rare')
    assert.equal(await page.locator('.details .rare').innerText(), 'Rare')
    assert.match(await page.locator('.chosen a').getAttribute('aria-label'), /, Rare$/)
    await page.click('a[href="#map/initials"]')
    const small = page.locator('a[href="#map/initials/kk/k"]')
    await small.waitFor()
    assert.match(await small.getAttribute('aria-label'), /, Small sample$/)
    await small.click()
    await page.locator('.details').getByText('Small sample', { exact: true }).waitFor()
    await page.click('[data-view="chart"]')
    assert.equal(await toggle.getAttribute('aria-checked'), 'false')
    assert.equal(
      await page.locator('.band[aria-current=true]').getAttribute('href'),
      '#map/initials/kk/k',
    )
    assert.equal(await page.locator('#hidden-count').innerText(), '131 pairs hidden')
    await page.click('[data-view="table"]')
    await page.click('a[href="#map/endings"]')
    await page.waitForSelector('.story')
    await page.click('[data-sort="3"]')
    assert.equal(await page.locator('tbody tr:first-child td:last-child').innerText(), '100%')
    await page.click('a[href="#map/vowels"]')
    await page.waitForFunction(() => document.title.startsWith('Vowels'))
    await page.click('[data-view="chart"]')
    await shot('vowels')
    await page.locator('.sample').first().click()
    await page.waitForSelector('#finder:not([hidden])')
    await q.fill('駅前')
    await page
      .locator('#matches')
      .getByText(/native Japanese/)
      .waitFor({ timeout: 2000 })
    await q.press('Escape')
    await page.click('#random')
    assert.equal(await page.locator('.usual').count(), 0)
    if (width === 1366) {
      await checkPage()
      await page.goto(url + '?direct#map/endings')
      await page.waitForSelector('.story')
      await checkPage()
      await page.click('#theme')
      await shot('darkmap')
      await page.locator('.band[href="#map/endings/m/n"]').focus()
      await page.keyboard.press('Enter')
      await page.waitForSelector('.band[href="#map/endings/m/n"][aria-current="true"]')
      assert.match(await page.locator('.details').innerText(), /100%/)
      await page.goto(url + '?linked#map/endings/p/u')
      await page.waitForSelector('.band[aria-current=true]')
      await page.mouse.move(0, 0)
      const linked = await page
        .locator('.band[aria-current=true] path:last-child')
        .evaluate((path) => Number(getComputedStyle(path).opacity))
      assert.ok(
        await page
          .locator('.band[aria-current=false] path:last-child')
          .evaluateAll(
            (paths, active) =>
              paths.length > 0 &&
              paths.every((path) => Number(getComputedStyle(path).opacity) < active),
            linked,
          ),
      )
    }
    await checkPage()
    await page.close()
  }
} finally {
  await browser.close()
}
