import { bands, chartBands, jamo, key, sound, tabs, type Band, type Pair } from './bands.ts'
import { korean, roman, type Word } from './sounds.ts'

const colors = [
  '#298981',
  '#609b80',
  '#6976b2',
  '#c55d43',
  '#b4955b',
  '#3984a1',
  '#96649e',
  '#ba657c',
]
const order = [
  ['g h k kk d t s ss j ch b p m n r _', 'k g h f t d s sh z j ch ts b m n r w _'],
  ['a ae wa wae i wi ui e ye eo yeo eu ya yo o oe u wo we yu', 'a ya i e yo o u yu'],
  ['m n ng p _ k l', 'n u i _ ku ki tsu chi っ'],
]
const share = (b: Band) =>
  b.share === 1 ? '100%' : (b.share * 100).toFixed(1).replace(/\.0$/, '') + '%'
const size = (b: Band) => b.pairs.length
const label = (tab: number, b: Band) => sound(tab, b.ko) + ' → ' + sound(tab, b.ja)
const description = (tab: number, b: Band) =>
  label(tab, b) +
  ', ' +
  size(b) +
  ' of ' +
  b.total +
  ' pairs, ' +
  share(b) +
  (b.badge ? ', ' + b.badge : '')
const origin = (tab: number, k: string) => `<span lang="ko">${jamo(tab, k)}</span> ${sound(tab, k)}`
const rare = (b: Band) => (b.badge ? `<span class="rare">${b.badge}</span>` : '')
const title = (s: string) => s[0].toUpperCase() + s.slice(1)
const pageSize = 5

function chart(all: Band[], tab: number, selected: Band, showRare: boolean) {
  const { visible: rows, hidden } = chartBands(all, selected, showRare)
  // Include new sounds on a dictionary refresh even if absent from the preferred layout.
  const names = order[tab].map((list, i) => [
    ...new Set([
      ...list.split(' ').map((n) => (n === '_' ? '' : n)),
      ...rows.map((b) => (i ? b.ja : b.ko)),
    ]),
  ])
  const sides = names.map((list, i) =>
    list
      .map((name) => {
        const count = rows
          .filter((b) => (i ? b.ja : b.ko) === name)
          .reduce((n, b) => n + size(b), 0)
        return { name, count, top: 0, height: 0, offset: 0 }
      })
      .filter((n) => n.count),
  )
  const [left, right] = sides
  const height = Math.max(
    tab === 2 ? 430 : tab === 0 ? 625 : 700,
    32 * left.length,
    32 * right.length,
  )
  const width = 560,
    x = 89,
    end = width - x
  // Use one linear scale on both sides. Reserve space around tiny nodes for labels.
  let scale = height / rows.reduce((n, b) => n + size(b), 0)
  const slot = (n: number) => Math.max(24, n * scale)
  while (sides.some((nodes) => nodes.reduce((sum, n) => sum + slot(n.count) + 6, 0) > height))
    scale *= 0.99
  let marks = ''
  for (const nodes of sides) {
    const isLeft = nodes === left
    const gap = (height - nodes.reduce((n, s) => n + slot(s.count), 0)) / nodes.length
    let y = 0
    nodes.forEach((n, i) => {
      n.height = n.count * scale
      const mid = y + (slot(n.count) + gap) / 2
      n.top = mid - n.height / 2
      y += slot(n.count) + gap
      const color = isLeft ? colors[i % colors.length] : 'var(--dim)'
      const text = isLeft && n.name ? `<tspan lang="ko">${jamo(tab, n.name)}</tspan>  ` : ''
      marks += `<rect x="${isLeft ? x - 7 : end}" y="${n.top}" width="7" height="${Math.max(0.9, n.height)}" rx="2" fill="${color}"/>
      <text x="${isLeft ? x - 17 : end + 17}" y="${mid + 5}" text-anchor="${isLeft ? 'end' : 'start'}">${text}${sound(tab, n.name)}</text>`
    })
  }
  let paths = '',
    overlay = ''
  for (const [i, l] of left.entries())
    for (const r of right) {
      const b = rows.find((b) => b.ko === l.name && b.ja === r.name)
      if (!b) continue
      const thickness = size(b) * scale
      const start = l.top + l.offset + thickness / 2,
        finish = r.top + r.offset + thickness / 2
      l.offset += thickness
      r.offset += thickness
      const d = `M${x},${start} C270,${start} 290,${finish} ${end},${finish}`
      if (selected === b)
        overlay = `<path fill="none" pointer-events="none" d="${d}" stroke="var(--ink)" stroke-width="1.4" stroke-dasharray="4 6"/>`
      paths += `<a href="#${key(tab, b.ko, b.ja)}" data-id="${all.indexOf(b)}" class="band" aria-label="${description(tab, b)}" aria-current="${selected === b}">
      <title>${description(tab, b)}</title>
      <path d="${d}" stroke="transparent" stroke-width="${Math.max(5, thickness)}"/>
      <path d="${d}" stroke="${colors[i % colors.length]}" stroke-width="${Math.max(0.85, thickness)}"/>
      </a>`
    }
  return `<div class="flow">
   <div class="rare-filter">
     <button type="button" role="switch" aria-checked="${showRare}" aria-describedby="hidden-count"><i aria-hidden="true"></i>Show rare</button>
     <span id="hidden-count">${hidden} ${hidden === 1 ? 'pair' : 'pairs'} hidden</span>
   </div>
   <div class="axis"><span>Korean</span><span>Japanese</span></div>
   <svg aria-label="${title(tabs[tab])} by distinct reading pair" viewBox="0 0 ${width} ${height}">${paths}${marks}${overlay}</svg>
   <p class="hover-note">Select a band to see its characters and examples.</p></div>`
}

export function createMap(root: HTMLElement, pairs: Pair[], words: Word[]) {
  const sets = tabs.map((_, i) => bands(pairs, i))
  // Keep each pair's weight at one. Order examples by availability of a familiar word.
  const example = new Map<Pair, Word>()
  const rank = (w: Word) => (w.usual ? 200 : 0) + (w.common ? 0 : 100) + (w.nf ?? 49)
  for (const p of pairs)
    example.set(
      p,
      p.examples.map((i) => words[i]).reduce((a, b) => (rank(a) <= rank(b) ? a : b)),
    )
  const mobile = matchMedia('(max-width: 700px)')
  let view = mobile.matches ? 'table' : 'chart'
  mobile.onchange = () => {
    view = mobile.matches ? 'table' : 'chart'
    if (selected) draw()
  }
  let showRare = false
  let source: Word | undefined
  let sort = 2,
    direction = -1,
    tab = 2,
    rows = sets[2],
    selected: Band,
    page = 0
  const find = <T extends HTMLElement = HTMLElement>(q: string) => root.querySelector<T>(q)!
  function details() {
    const b = selected
    const score = (p: Pair) =>
      source && p.examples.includes(source.id)
        ? -2
        : tab === 2 && b.ko === 'p' && p.character === '十'
          ? -1
          : rank(example.get(p)!)
    const examples = [...b.pairs]
      .sort((a, b) => score(a) - score(b))
      .slice(page * pageSize, (page + 1) * pageSize)
      .map((p) => {
        const w = source && p.examples.includes(source.id) ? source : example.get(p)!
        const ja = p.base.endsWith('っ') ? roman(p.base.slice(0, -1)) + '-' : roman(p.base)
        return `<a class="sample" href="#${w.characters}"><strong lang="ja">${p.character}</strong>
      <div><span lang="ko">${p.korean}</span> ${korean(p.korean).join('')} · <span lang="ja">${p.base}</span> ${ja}
      <small><span lang="ja">${w.characters}</span> · ${w.gloss.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</small></div><span aria-hidden="true">›</span></a>`
      })
      .join('')
    const pages = Math.ceil(size(b) / pageSize)
    return `<aside class="details" aria-label="Selected correspondence">
      <div class="relation"><strong>${origin(tab, b.ko)} → ${sound(tab, b.ja)}</strong>${rare(b)}</div>
      <p><b>${share(b)}</b> · ${size(b)} of ${b.total} pairs</p>
      <div class="samples" aria-label="Characters and example words with Japanese meanings">${examples}</div>
      ${
        pages > 1
          ? `<div class="pager"><button aria-label="Previous examples" data-step="-1" ${page === 0 ? 'disabled' : ''}>←</button>
      <span aria-live="polite">${page + 1} / ${pages}</span><button aria-label="Next examples" data-step="1" ${page === pages - 1 ? 'disabled' : ''}>→</button></div>`
          : ''
      }
    </aside>`
  }
  function table() {
    const keys = [(b: Band) => b.ko, (b: Band) => b.ja, size, (b: Band) => b.share]
    const field = keys[sort]
    const sorted = [...rows].sort(
      (a, b) => direction * (field(a) > field(b) ? 1 : field(a) < field(b) ? -1 : 0),
    )
    return `<div class="grid-wrap"><table><caption class="sr">Sound correspondences by Korean ${tabs[tab]}</caption><thead><tr>${['Korean', 'Japanese', 'Pairs', 'Share'].map((name, i) => `<th ${sort === i ? 'aria-sort="' + (direction > 0 ? 'ascending' : 'descending') + '"' : ''}><button data-sort="${i}">${name} ${sort === i ? (direction === 1 ? '↑' : '↓') : '↕'}</button></th>`).join('')}</tr></thead>
      <tbody>${sorted
        .map(
          (b) => `<tr data-id="${rows.indexOf(b)}" class="${selected === b ? 'chosen' : ''}">
        <td><a href="#${key(tab, b.ko, b.ja)}" aria-label="${description(tab, b)}">${origin(tab, b.ko)}</a></td>
        <td>${sound(tab, b.ja)} ${rare(b)}</td><td>${size(b)}</td><td>${share(b)}</td></tr>`,
        )
        .join('')}</tbody>
      </table></div>`
  }
  function draw() {
    root.innerHTML = `
      <section class="map-card">
        <h1 tabindex="-1">Correspondence map</h1>
        <p>See how Korean and Japanese sounds match across ${pairs.length.toLocaleString('en-US')} distinct reading pairs.</p>
        <div class="toolbar"><div class="categories" role="group" aria-label="Sound part">${[2, 0, 1].map((i) => `<a href="#map/${tabs[i]}" aria-current="${i === tab}">${title(tabs[i])}</a>`).join('')}</div>
        <div class="switch" role="group" aria-label="Map view">${['chart', 'table'].map((v) => `<button data-view="${v}" aria-pressed="${view === v}">${title(v)}</button>`).join('')}</div></div>
        <div class="workspace">${view === 'chart' ? chart(rows, tab, selected, showRare) : table()}${details()}</div>
        <p class="map-note">Each character, Korean reading and base on’yomi counts once, however many words use it. Band widths represent pair counts. Very thin bands have a minimum visible width. Shares refer to the Korean sound in this dataset. “Rare” means few pairs in this dataset, not necessarily irregular. It marks fewer than five pairs or under 5% of the Korean sound’s pairs. “Small sample” means the Korean sound has fewer than five pairs in total. Show rare includes both labels. Selected bands always stay visible. “None” means no sound in that position. “Double” marks a doubled consonant.</p>
        ${
          tab === 2
            ? `<div class="story"><span lang="ja">十</span><div><h2>Where did the final <i>p</i> go?</h2>
        <p>In Korean, <span lang="ko">십</span> (<i>sip</i>) keeps the old final <i>-p</i>. In Japanese it became <i>-fu</i>, written <span lang="ja">ふ</span>. The consonant faded and the vowels merged. The older <span lang="ja">じふ</span> became <span lang="ja">じゅう</span> (<i>jū</i>).</p>
        <a href="#map/endings/p/u">Explore <span lang="ko">ㅂ</span> → -u</a> · <a href="https://uplopen.com/books/5546/files/1ee53d8f-92ac-4385-ba86-13f74e259350.pdf#page=112">Historical note</a></div></div>`
            : ''
        }
      </section>`
    root.querySelectorAll<HTMLElement>('[data-id]').forEach((node) => {
      const b = rows[Number(node.dataset.id)]
      if (node.tagName === 'TR')
        node.onclick = (e) => {
          if (!(e.target as Element).closest('a')) node.querySelector('a')!.click()
        }
      else {
        node.onmouseenter = node.onfocus = () => {
          find('.hover-note').textContent = description(tab, b)
        }
        node.onmouseleave = node.onblur = () => {
          find('.hover-note').textContent = 'Select a band to see its characters and examples.'
        }
      }
    })
    find('.details').setAttribute('tabindex', '-1')
    if (location.hash.split('/').length > 2) scrollToBand()
  }
  function scrollToBand() {
    const row = find('.chosen')
    if (row) {
      const pane = find('.grid-wrap')
      pane.scrollTop = row.offsetTop - pane.clientHeight / 2
    }
  }
  root.onclick = (e) => {
    const target = (e.target as Element).closest('button,a')
    if (!target) return
    if (target.getAttribute('role') === 'switch') {
      showRare = !showRare
      draw()
      find('[role=switch]').focus({ preventScroll: true })
    } else if (target.hasAttribute('data-step')) {
      const step = Number(target.getAttribute('data-step'))
      page += step
      find('.details').outerHTML = details()
      const next =
        find(`[data-step="${step}"]:not(:disabled)`) ?? find('[data-step]:not(:disabled)')
      next.focus({ preventScroll: true })
    } else if (target.hasAttribute('data-view')) {
      view = target.getAttribute('data-view')!
      draw()
      find('[aria-pressed=true]').focus({ preventScroll: true })
    } else if (target.hasAttribute('data-sort')) {
      const col = Number(target.getAttribute('data-sort'))
      direction = sort === col ? -direction : col < 2 ? 1 : -1
      sort = col
      draw()
      find('.grid-wrap').scrollTop = 0
      find(`[data-sort="${sort}"]`).focus({ preventScroll: true })
    } else if (
      target.getAttribute('href')?.startsWith('#map/') &&
      decodeURIComponent(location.hash) === target.getAttribute('href') &&
      target.closest('.workspace,.story')
    ) {
      e.preventDefault()
      focusDetails()
    }
  }
  function focusDetails() {
    const box = find('.details')
    box.tabIndex = -1
    box.focus({ preventScroll: true })
    box.scrollIntoView({ block: 'nearest' })
  }
  return (hash: string, fromMap: boolean, word?: Word) => {
    const [, part] = hash.split('/')
    tab = tabs.indexOf(part)
    if (tab === -1) tab = 2
    rows = sets[tab]
    const match = rows.find((b) => key(tab, b.ko, b.ja) === hash)
    source = match ? word : undefined
    selected =
      match ??
      rows.find((b) => b.ko === 'p' && b.ja === 'u' && tab === 2) ??
      rows.reduce((a, b) => (size(a) > size(b) ? a : b))
    page = 0
    const oldScroll = find('.grid-wrap')?.scrollTop
    draw()
    if (match && fromMap && oldScroll !== undefined) {
      const row = find('.chosen'),
        pane = find('.grid-wrap')
      if (
        row.offsetTop >= oldScroll + 40 &&
        row.offsetTop + row.offsetHeight < oldScroll + pane.clientHeight
      )
        pane.scrollTop = oldScroll
    }
    if (match && fromMap) focusDetails()
    else if (fromMap) find('[aria-current=true]').focus()
    else {
      find('h1').focus({ preventScroll: true })
      window.scrollTo(0, 0)
    }
    document.title = title(tabs[tab]) + ' · Sound Cousins'
  }
}
