import { splitSounds } from './sounds.ts'

export type Pair = { character: string; korean: string; base: string; examples: number[] }
export type Band = {
  ko: string
  ja: string
  pairs: Pair[]
  total: number
  share: number
  badge: '' | 'Rare' | 'Small sample'
}
export const tabs = ['initials', 'vowels', 'endings']
const hangul: Record<string, string>[] = [
  {
    g: 'ㄱ',
    kk: 'ㄲ',
    n: 'ㄴ',
    d: 'ㄷ',
    r: 'ㄹ',
    m: 'ㅁ',
    b: 'ㅂ',
    s: 'ㅅ',
    ss: 'ㅆ',
    ch: 'ㅊ',
    j: 'ㅈ',
    k: 'ㅋ',
    t: 'ㅌ',
    p: 'ㅍ',
    h: 'ㅎ',
  },
  Object.fromEntries(
    'a ae ya yae eo e yeo ye o wa wae oe yo u wo we wi yu eu ui i'
      .split(' ')
      .map((v, i) => [v, String.fromCharCode(0x314f + i)]),
  ),
  { k: 'ㄱ', n: 'ㄴ', l: 'ㄹ', m: 'ㅁ', p: 'ㅂ', ng: 'ㅇ' },
]
export function jamo(tab: number, s: string) {
  return hangul[tab][s] || ''
}
export function sound(tab: number, s: string) {
  if (!s) return 'None'
  if (s === 'っ') return 'Double'
  return tab === 2 ? '-' + s : tab === 0 ? s + '-' : s
}
export function key(tab: number, ko: string, ja: string) {
  return 'map/' + tabs[tab] + '/' + (ko || '_') + '/' + (ja || '_')
}
export function bandLink(tab: number, korean: string, base: string) {
  const { ko, ja } = splitSounds(korean, base)
  return '#' + key(tab, ko[tab], ja[tab])
}
export function bands(pairs: Pair[], tab: number) {
  const totals = new Map<string, number>()
  const groups = new Map<string, Band>()
  for (const p of pairs) {
    const { ko, ja } = splitSounds(p.korean, p.base)
    const k = ko[tab],
      j = ja[tab],
      id = key(tab, k, j)
    totals.set(k, (totals.get(k) || 0) + 1)
    if (!groups.has(id))
      groups.set(id, { ko: k, ja: j, pairs: [], total: 0, share: 0, badge: '' })
    groups.get(id)!.pairs.push(p)
  }
  for (const group of groups.values()) {
    group.total = totals.get(group.ko)!
    group.share = group.pairs.length / group.total
    if (group.total < 5) group.badge = 'Small sample'
    else if (group.share < 0.05 || group.pairs.length < 5) group.badge = 'Rare'
  }
  return [...groups.values()]
}

export function chartBands(rows: Band[], selected: Band, showRare: boolean) {
  const visible = rows.filter((b) => showRare || !b.badge || b === selected)
  const hidden = rows.reduce(
    (count, b) => count + (!showRare && b.badge && b !== selected ? b.pairs.length : 0),
    0,
  )
  return { visible, hidden }
}

export function tableBands(rows: Band[], column = -1, direction = -1) {
  const fields = [(b: Band) => b.ko, (b: Band) => b.ja, (b: Band) => b.pairs.length, (b: Band) => b.share]
  const field = fields[column]
  return [...rows].sort((a, b) => {
    if (column === -1) {
      return Number(!a.ko) - Number(!b.ko) || b.pairs.length - a.pairs.length
    }
    return direction * (field(a) > field(b) ? 1 : field(a) < field(b) ? -1 : 0)
  })
}
