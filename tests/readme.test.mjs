import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { bands, jamo } from '../src/bands.ts'

const readme = readFileSync('README.md', 'utf8')
const pairs = JSON.parse(readFileSync('public/data/pairs.json', 'utf8'))

test('README word and reading pair counts match the published data', () => {
  const words = JSON.parse(readFileSync('public/data/words.json', 'utf8'))
  assert.ok(readme.includes(`${words.length.toLocaleString('en-US')} shared words`))
  assert.ok(readme.includes(`${pairs.length.toLocaleString('en-US')} distinct reading pairs`))
})

test('README ending percentages include every pair in the Korean group', () => {
  const endings = bands(pairs, 2)
  const rows = readme.matchAll(/^\| (\S) \*-(\w+)\* \| (.+?) \| ([\d.]+)% \|$/gm)
  const seen = new Set()
  for (const [, letter, ko, targets, percentage] of rows) {
    assert.equal(letter, jamo(2, ko))
    assert.ok(!seen.has(ko), `Duplicate ending: ${ko}`)
    seen.add(ko)
    const group = endings.filter((band) => band.ko === ko)
    const japanese = targets.split(' or ').map((part) => {
      assert.match(part, /^\*-\w+\*$/)
      return part.slice(2, -1)
    })
    const matches = group.filter((band) => japanese.includes(band.ja))
    assert.equal(matches.length, japanese.length, targets)
    const count = matches.reduce((n, band) => n + band.pairs.length, 0)
    const expected = (100 * count / group[0].total).toFixed(1)
    assert.equal(Number(percentage), Number(expected), `${letter} → ${targets}`)
  }
  assert.deepEqual(seen, new Set(['m', 'n', 'k', 'ng', 'l', 'p']))
})
