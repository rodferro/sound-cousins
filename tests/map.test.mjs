import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { bands, bandLink, key } from '../src/bands.ts'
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
test('endings and exceptions', () => {
  const r = bands(pairs, 2)
  const find = (k, j) => r.find((b) => b.ko === k && b.ja === j)
  assert.equal(find('m', 'n').share, 1)
  assert.equal(find('p', 'u').pairs.length, 62)
  assert.equal(find('p', 'u').total, 79)
  assert.ok(find('p', 'n').exception)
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
