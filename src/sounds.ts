export type Word = {
  id: number
  characters: string
  hanja: string
  hangul: string
  kana: string
  gloss: string
  nf?: number
  common: boolean
  parts: [string, string, string, string | null][]
  usual?: { kana: string; gloss: string }
}
export type Sounds = [string, string, string]
const initials = 'g kk n d tt r m b pp s ss _ j jj ch k t p h'.split(' ')
const vowels = 'a ae ya yae eo e yeo ye o wa wae oe yo u wo we wi yu eu ui i'.split(' ')
const finals = '_ k k k n n n t l k m l l l p l m p p t t ng t t k t p t'.split(' ')

export function korean(c: string): Sounds {
  const n = c.charCodeAt(0) - 0xac00
  const initial = initials[Math.floor(n / 588)]
  const final = finals[n % 28]
  return [
    initial === '_' ? '' : initial,
    vowels[Math.floor(n / 28) % 21],
    final === '_' ? '' : final,
  ]
}

export function hira(s: string) {
  return s.normalize('NFKC').replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96))
}

const syllables: Record<string, string> = { ん: 'n', を: 'o', ゔ: 'vu', ー: '', っ: '' }
for (const [row, prefix] of Object.entries({
  あいうえお: '',
  かきくけこ: 'k',
  がぎぐげご: 'g',
  さしすせそ: 's',
  ざじずぜぞ: 'z',
  たちつてと: 't',
  だぢづでど: 'd',
  なにぬねの: 'n',
  はひふへほ: 'h',
  ばびぶべぼ: 'b',
  ぱぴぷぺぽ: 'p',
  まみむめも: 'm',
  や_ゆ_よ: 'y',
  らりるれろ: 'r',
  わ____: 'w',
})) {
  Array.from(row).forEach((c, i) => {
    if (c !== '_' && !(c in syllables)) syllables[c] = prefix + 'aiueo'[i]
  })
}
Object.assign(syllables, {
  し: 'shi',
  ち: 'chi',
  つ: 'tsu',
  ふ: 'fu',
  じ: 'ji',
  ぢ: 'ji',
  づ: 'zu',
})
function morae(s: string) {
  const out: string[] = []
  for (const c of hira(s)) {
    const small = 'ゃゅょ'.indexOf(c)
    if (small >= 0 && out.length) {
      const root = out.pop()!.slice(0, -1)
      out.push(root + (/^(sh|ch|j)$/.test(root) ? '' : 'y') + 'auo'[small])
    } else if ('ぁぃぅぇぉ'.includes(c) && out.length) {
      const prev = out.pop()!
      const onset = prev === 'u' ? 'w' : prev.slice(0, -1)
      out.push(onset + 'aiueo'['ぁぃぅぇぉ'.indexOf(c)])
    } else if (c === 'ー' && out.length) {
      out.push(out.at(-1)!.slice(-1))
    } else out.push(syllables[c] ?? c)
  }
  return out
}
export function doubled(next: string) {
  const start = morae(next)[0] || ''
  return start.startsWith('ch') ? 't' : start[0] || ''
}
export function roman(s: string) {
  const units = morae(s)
  return units
    .map((x, i) =>
      x === '' ? (units[i + 1]?.startsWith('ch') ? 't' : units[i + 1]?.[0] || '') : x,
    )
    .join('')
}
export function japanese(s: string, next = ''): Sounds {
  const [first, ...rest] = morae(s)
  const [, onset, vowel] = first.match(/^(.*?)(y?[aiueo])$/) ?? ['', first, '']
  return [onset, vowel, rest.join('') + (s.endsWith('っ') ? doubled(next) || 'っ' : '')]
}
export function splitSounds(hangul: string, kana: string, next = '') {
  return { ko: korean(hangul), ja: japanese(kana, next) }
}

export function glossParts(text: string) {
  // Walk backwards to keep nested parentheses intact.
  let end = text.length
  while (text[end - 1] === ')') {
    let depth = 1,
      i = end - 1
    while (i && depth) {
      const c = text[--i]
      if (c === ')') depth++
      if (c === '(') depth--
    }
    if (i < 2 || text[i - 1] !== ' ') break
    end = i - 1
  }
  return [text.slice(0, end), text.slice(end).trim()]
}

export function eligible(w: Word) {
  return w.common && !w.usual
}
export function normalize(s: string) {
  return hira(s)
    .toLowerCase()
    .replace(/[\s'’-]/g, '')
    .replace(/ō/g, 'ou')
    .replace(/ū/g, 'uu')
}
function short(s: string) {
  return s.replace(/ou|oo/g, 'o').replace(/uu/g, 'u')
}
export function searchIndex(words: Word[]) {
  const rows = words.map((w) => {
    const ja = roman(w.kana)
    const forms = [
      w.characters,
      w.hanja,
      w.hangul,
      w.kana,
      ja,
      short(ja),
      [...w.hangul].map((c) => korean(c).join('')).join(''),
    ]
    if (w.usual) forms.push(w.usual.kana, roman(w.usual.kana), short(roman(w.usual.kana)))
    return {
      w,
      forms: forms.map(normalize),
      meanings: [w.gloss, w.usual?.gloss || ''].flatMap((text) => [
        normalize(text),
        normalize(glossParts(text)[0]),
      ]),
    }
  })
  return (query: string) => {
    const q = normalize(query)
    if (!q) return []
    const results: { w: Word; score: number }[] = []
    for (const { w, forms, meanings } of rows) {
      const tier = forms.includes(q)
        ? 0
        : meanings.includes(q)
          ? 1
          : forms.some((f) => f.startsWith(q))
            ? 2
            : meanings.some((f) => f.startsWith(q))
              ? 3
              : forms.some((f) => f.includes(q))
                ? 4
                : meanings.some((f) => f.includes(q))
                  ? 5
                  : -1
      if (tier >= 0)
        results.push({
          w,
          score:
            tier * 1000 +
            (tier % 2 ? (w.nf ?? 49) * 10 : 0) +
            (w.common ? 0 : 5) +
            (tier % 2 ? 0 : w.characters.length),
        })
    }
    return results.sort((a, b) => a.score - b.score).map((r) => r.w)
  }
}
export type Missing = {
  variants: Record<string, string>
  koreanOnly: string[][]
  unchecked: string[][]
  rejected: [string, string, string, number, ...string[]][]
}
export function reason(data: Missing, query: string) {
  const q = normalize(query)
  const key = [...q].map((c) => data.variants[c] || c).join('')
  const reject =
    data.rejected.find(([k, text]) => key === k || text === q) ||
    data.rejected.find(([, , , , ...ko]) => ko.includes(q)) ||
    data.rejected.find(([, , kana]) => hira(kana) === q || roman(kana) === q)
  if (reject)
    return reject[3]
      ? 'This word uses a native Japanese reading, so its sounds can’t be matched character by character.'
      : 'The Japanese reading couldn’t be matched to one Chinese-derived reading per character.'
  if (data.koreanOnly.some(([k, ...ko]) => key === k || ko.includes(q)))
    return 'This word is in the Korean list, but no matching spelling was found in the Japanese list.'
  if (data.unchecked.some(([h, k]) => normalize(h) === q || k === q))
    return 'This Korean reading couldn’t be verified for every character.'
  if (/^[㐀-鿿가-힣]+$/.test(q)) return 'This spelling is missing from the Korean list used here.'
  return 'Try the original characters, Hangul, kana, a romanized reading, or a Japanese meaning in English.'
}
