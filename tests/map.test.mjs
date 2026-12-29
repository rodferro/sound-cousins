import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { bands, chartBands, tableBands, bandLink, key } from '../src/bands.ts'
const pairs = JSON.parse(readFileSync('public/data/pairs.json'))
for (const tab of [2, 0, 1])
  test('one occurrence per pair, part ' + tab, () => {
    const rows = bands(pairs, tab)
    assert.equal(
      rows.reduce((a, b) => a + b.pairs.length, 0),
      pairs.length,
    )
    const ids = new Set(rows.map((b) => '#' + key(tab, b.ko, b.ja)))
    for (const p of pairs) assert.ok(ids.has(bandLink(tab, p.korean, p.base)))
    for (const ko of new Set(rows.map((b) => b.ko))) {
      assert.ok(
        Math.abs(rows.filter((b) => b.ko === ko).reduce((n, b) => n + b.share, 0) - 1) < 1e-9,
      )
    }
  })
test('endings and rare bands', () => {
  const r = bands(pairs, 2)
  const find = (k, j) => r.find((b) => b.ko === k && b.ja === j)
  assert.equal(find('m', 'n').share, 1)
  assert.equal(find('p', 'u').pairs.length, 62)
  assert.equal(find('p', 'u').total, 79)
  assert.equal(find('p', 'n').badge, 'Rare')
  assert.equal(find('ng', '').badge, 'Rare')
  assert.equal(find('p', 'u').badge, '')
  assert.equal(bandLink(2, '학', 'がく'), '#map/endings/k/ku')
})
test('every word links to its own pair, including changed surfaces', () => {
  const words = JSON.parse(readFileSync('public/data/words.json'))
  for (const tab of [0, 1, 2]) {
    const links = new Set(
      bands(pairs, tab).flatMap((b) =>
        b.pairs.flatMap((p) =>
          p.examples.map((id) => key(tab, b.ko, b.ja) + '/' + id + '/' + p.character),
        ),
      ),
    )
    for (const w of words)
      w.parts.forEach(([k, base], i) =>
        assert.ok(links.has(bandLink(tab, k, base).slice(1) + '/' + w.id + '/' + w.characters[i])),
      )
  }
})

test('Small sample takes precedence below five pairs in the Korean group', () => {
  const pair = { korean: '각', base: 'かく' }
  const group = (count) => bands(Array(count).fill(pair), 2)[0]
  assert.equal(group(4).badge, 'Small sample')
  assert.equal(group(5).badge, '')
  const rows = bands(pairs, 0)
  assert.equal(rows.find((b) => b.ko === 'kk').badge, 'Small sample')
})

test('chart filters keep the selected band and count hidden pairs without changing shares', () => {
  for (const [tab, count] of [[0, 132], [1, 202], [2, 64]]) {
    const rows = bands(pairs, tab)
    const ordinary = rows.find((b) => !b.badge)
    const filtered = chartBands(rows, ordinary, false)
    assert.equal(filtered.hidden, count)
    assert.ok(filtered.visible.every((b) => !b.badge))
    for (const selected of rows.filter((b) => b.badge)) {
      const { visible, hidden } = chartBands(rows, selected, false)
      assert.ok(visible.includes(selected))
      assert.equal(hidden, count - selected.pairs.length)
      assert.equal(visible.reduce((n, b) => n + b.pairs.length, hidden), pairs.length)
    }
    assert.deepEqual(chartBands(rows, ordinary, true), { visible: rows, hidden: 0 })
  }
})

test('absent Korean sounds come last only in the default order', () => {
  for (const tab of [0, 1, 2]) {
    const rows = bands(pairs, tab)
    const sorted = tableBands(rows)
    const present = rows.filter((row) => row.ko).length
    assert.ok(sorted.slice(0, present).every((row) => row.ko))
    assert.ok(sorted.slice(present).every((row) => !row.ko))
    assert.equal(sorted.length, rows.length)
    for (const direction of [1, -1]) {
      const counts = tableBands(rows, 2, direction).map((row) => row.pairs.length)
      assert.deepEqual(counts, rows.map((row) => row.pairs.length).sort((a,b) => direction*(a-b)))
    }
  }
  assert.equal(tableBands(bands(pairs, 2), 0, 1)[0].ko, '')
})
