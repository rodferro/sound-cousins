import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  splitSounds,
  glossParts,
  korean,
  japanese,
  eligible,
  searchIndex,
  reason,
  roman,
} from '../src/sounds.ts'
const read = (name) => JSON.parse(readFileSync('public/data/' + name + '.json'))
const words = read('words')
const search = searchIndex(words)
test('search', () => {
  for (const q of ['約束', '약속', 'ヤクソク', 'やくそく', 'yak-sok', 'yakusoku', 'promise'])
    assert.equal(search(q)[0].characters, '約束')
  for (const q of ['圖書館', 'toshokan']) assert.equal(search(q)[0].characters, '図書館')
  assert.equal(search('ペキン')[0].characters, '北京')
  assert.equal(search('gakkō')[0].characters, '学校')
})
test('surprises', () => {
  assert.ok(words.some(eligible))
  assert.ok(!words.filter(eligible).some((w) => w.usual || !w.common))
  assert.equal(eligible(search('今日')[0]), false)
})
test('romanization', () => {
  assert.deepEqual(korean('약'), ['', 'ya', 'k'])
  assert.deepEqual(korean('속'), ['s', 'o', 'k'])
  assert.deepEqual(japanese('やく'), ['', 'ya', 'ku'])
  assert.deepEqual(japanese('がっ', 'こう'), ['g', 'a', 'k'])
  assert.equal(roman('としょかん'), 'toshokan')
  for (const w of words) {
    assert.match(roman(w.kana), /^[a-z]+$/)
    if (w.usual) assert.match(roman(w.usual.kana), /^[a-z]+$/)
    const joined = w.parts.map((p, i) => japanese(p[2], w.parts[i + 1]?.[2]).join('')).join('')
    assert.equal(joined, roman(w.kana))
  }
})
test('exclusion reasons', () => {
  const m = read('missing')
  for (const q of ['駅前', 'えきまえ', 'ekimae']) assert.match(reason(m, q), /native Japanese/)
  assert.match(reason(m, m.koreanOnly[0][0]), /Japanese list/)
  assert.match(reason(m, '猫猫猫猫'), /Korean list/)
})
test('glides in both languages', () => {
  for (const [c, ko, ja, left, right] of [
    ['約', '약', 'やく', ['', 'ya', 'k'], ['', 'ya', 'ku']],
    ['京', '경', 'きょう', ['g', 'yeo', 'ng'], ['k', 'yo', 'u']],
    ['由', '유', 'ゆう', ['', 'yu', ''], ['', 'yu', 'u']],
    ['社', '사', 'しゃ', ['s', 'a', ''], ['sh', 'a', '']],
  ])
    assert.deepEqual(splitSounds(ko, ja), { ko: left, ja: right }, c)
})
test('English frequency bands and gloss notes', () => {
  for (const [q, word, nf] of [
    ['library', '図書館', 5],
    ['family', '家族', 1],
    ['student', '学生', 1],
  ]) {
    assert.equal(search(q)[0].characters, word)
    assert.equal(search(q)[0].nf, nf)
  }
  assert.deepEqual(glossParts('student (esp. a university student)'), [
    'student',
    '(esp. a university student)',
  ])
  assert.deepEqual(glossParts('a (b) c (d (e))'), ['a (b) c', '(d (e))'])
})
