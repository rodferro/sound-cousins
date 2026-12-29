import { bandLink, tabs, type Pair } from './bands.ts'
import { createMap } from './map.ts'
import {
  eligible,
  glossParts,
  splitSounds,
  japanese,
  korean,
  normalize,
  reason,
  roman,
  searchIndex,
  type Word,
  type Missing,
} from './sounds.ts'

const el = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!
const escape = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const input = el<HTMLInputElement>('#q'),
  result = el('#result'),
  list = el('#matches')
const dialog = el<HTMLDialogElement>('dialog')
const fetchData = async <T>(name: string): Promise<T> => {
  const res = await fetch(import.meta.env.BASE_URL + 'data/' + name + '.json')
  if (!res.ok) throw Error('Data unavailable')
  return res.json()
}
function info(title: string, body: string) {
  el('#dialog-title').textContent = title
  el('#content').innerHTML = body
  dialog.showModal()
}
const narrow = matchMedia('(max-width: 650px)')
function placeholder() {
  input.placeholder = narrow.matches ? 'Search words…' : 'Search Korean, Japanese, or English…'
}
narrow.onchange = placeholder
placeholder()
el('#close').onclick = () => dialog.close()
dialog.onclick = (e) => {
  const r = dialog.getBoundingClientRect()
  if (
    e.target === dialog &&
    (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
  )
    dialog.close()
}
el('#about').onclick = () =>
  info(
    'How it works',
    `
  <p>Korean and Japanese both borrowed readings from Chinese. Neither language comes from the other. The <em>readings</em> are cousins. Many shared words were coined in modern Japan and later adopted in Korean.</p>
  <p>Read down each column to compare one character. Follow the lines between the first sound, the vowel, and the ending. A dash marks an absent sound. Select a sound to find its band in the map. The map uses the base Japanese reading before any changes in the word.</p>
  <p>In the map, select a band or table row to see a Korean sound paired with a Japanese sound. Each character and reading combination counts once. Select an example to open it in the finder.</p>
  <p>Try <span lang="ja">学校</span>, <span lang="ko">학교</span>, <span lang="ja">がっこう</span>, <em>hakgyo</em>, or <em>school</em>. Press / to search and use the arrow keys and Enter to choose a result.</p>
  <p>Japanese characters can have several Chinese-derived readings (on’yomi), borrowed at different times. A shared spelling can have different meanings. English definitions here are Japanese.</p>`,
  )
el('#speech').onclick = () =>
  info(
    'One syllable at a time',
    `<p>We romanize each written Korean syllable separately so it lines up with its character. Connected speech can change the sounds. For example, <span lang="ko">국민</span> is shown as <em>guk-min</em> but pronounced <em>gungmin</em>.</p><p>Japanese long vowels are written out, so <span lang="ja">こう</span> is shown as <em>kou</em>. You can also search for <em>kō</em>.</p>`,
  )
el('#credits').onclick = () =>
  info(
    'Dictionary credits',
    `
  <p><a href="https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project">JMdict</a> and <a href="https://www.edrdg.org/wiki/index.php/KANJIDIC_Project">KANJIDIC2</a> © James William Breen and the Electronic Dictionary Research and Development Group. Used under <a href="https://www.edrdg.org/edrdg/licence.html">CC BY-SA 4.0</a> via <a href="https://github.com/scriptin/jmdict-simplified">jmdict-simplified</a>. Frequency bands come from the original <a href="https://www.edrdg.org/pub/Nihongo/JMdict_e.gz">JMdict XML</a>.</p>
  <p><a href="https://github.com/garfieldnate/kengdic">Kengdic</a> by Joe Speigle and contributors supplies Korean words and hanja under <a href="https://mozilla.org/MPL/2.0/">MPL 2.0</a>. <a href="https://raw.githubusercontent.com/garfieldnate/kengdic/793de2369c9a98b944154eb4695d26854d2de59b/kengdic.tsv">Source data</a>.</p>
  <p><a href="https://github.com/BYVoid/OpenCC/blob/ver.1.2.0/data/dictionary/JPVariants.txt">OpenCC</a> by BYVoid and contributors supplies character variants under <a href="https://www.apache.org/licenses/LICENSE-2.0">Apache 2.0</a>.</p>
  <p>Sound Cousins filtered, joined and aligned these sources. Our additions and collection are licensed under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Original licenses still apply.</p><p>Font licenses · <a href="./licenses/newsreader.txt">Newsreader</a>, <a href="./licenses/dm-sans.txt">DM Sans</a>, <a href="./licenses/noto-serif-jp.txt">Noto Serif JP</a>, <a href="./licenses/noto-sans-kr.txt">Noto Sans KR</a>.</p>`,
  )
const mode = el('#theme')
function setTheme(dark: boolean) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  mode.setAttribute('aria-pressed', String(dark))
  mode.querySelector('svg')!.innerHTML = dark
    ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>'
    : '<path d="M20.6 14A9 9 0 0 1 10 3.4 9 9 0 1 0 20.6 14Z"/>'
}
setTheme(matchMedia('(prefers-color-scheme: dark)').matches)
mode.onclick = () => setTheme(document.documentElement.dataset.theme !== 'dark')
const labels = ['Initial', 'Vowel', 'Ending']
function segments(parts: string[], i: number, language: string) {
  return (
    '<div class="sounds">' +
    parts
      .map(
        (s, j) =>
          `<button data-part="${i}-${j}" class="c${j}" aria-label="${language} ${labels[j]}, ${s || 'none'}">${s || '–'}</button>`,
      )
      .join('') +
    '</div>'
  )
}
function column(w: Word, i: number) {
  const [k, , s] = w.parts[i]
  const { ko, ja: jp } = splitSounds(k, s, w.parts[i + 1]?.[2])
  return `<div class="column">
    <span lang="ko">${k}</span>
    ${segments(ko, i, 'Korean')}
    <div class="character">
      <svg aria-hidden="true" viewBox="0 0 200 150" preserveAspectRatio="none">
      <path class="c0" d="M62 3C62 28 23 22 23 75S62 122 62 147"/>
      <path class="c1" d="M100 3V147"/>
      <path class="c2" d="M138 3C138 28 177 22 177 75S138 122 138 147"/>
      ${[62, 100, 138].map((x, j) => `<g class="c${j}"><circle cx="${x}" cy="3" r="2.7"/><circle cx="${x}" cy="147" r="2.7"/></g>`).join('')}
      </svg>
      <span lang="ja">${w.characters[i]}</span>
    </div>
    ${segments(jp, i, 'Japanese')}
    <span lang="ja">${s}</span>
  </div>`
}
function changes(w: Word) {
  return w.parts
    .map(([k, base, s, change], i) => {
      if (!change) return ''
      const notes: string[] = []
      const initial = change.match(/initial rule (.)→(.)/)
      if (initial)
        notes.push(
          `The Korean initial sound rule changes <span lang="ko">${initial[1]}</span> (${korean(initial[1]).join('')}) to <span lang="ko">${k}</span> (${korean(k).join('')}).`,
        )
      if (base !== s) {
        const next = w.parts[i + 1]?.[2]
        const surface = japanese(s, next).join('')
        const details = change.includes('doubling')
          ? `-</b> before <b>${roman(next)[0]}</b>, doubling the consonant`
          : change.includes('p-sound')
            ? '</b> with a p sound'
            : '</b> as the first consonant becomes voiced'
        notes.push(`<b>${roman(base)}</b> becomes <b>${surface}${details}.`)
      }
      return `<p><span lang="ja">${w.characters[i]}</span> · ${notes.join(' ')}</p>`
    })
    .join('')
}
function meaning(text: string) {
  const [head, note] = glossParts(text)
  return escape(head) + (note ? ' <small class="gloss-note">' + escape(note) + '</small>' : '')
}

function render(w: Word, readings: Record<string, string[]>) {
  const n = w.parts.length
  const usual = w.usual
  const other = w.parts
    .map(([, base], i) => {
      const c = w.characters[i]
      const rest = readings[c].filter((x) => x !== base)
      const reading = (s: string) => `<span lang="ja">${s}</span> (${roman(s)})`
      return `<p><b lang="ja">${c}</b> uses ${reading(base)}. ${rest.length ? 'Other readings include ' + rest.map(reading).join(', ') + '.' : 'No other on’yomi listed.'}</p>`
    })
    .join('')
  result.innerHTML = `
    <div class="meaning"><span>Japanese meaning</span><h2 class="${glossParts(w.gloss)[0].length > 42 ? 'very-long' : glossParts(w.gloss)[0].length > 22 ? 'long' : ''}">${meaning(w.gloss)}</h2></div>
    ${usual ? `<p class="usual">Usually read <strong lang="ja">${usual.kana}</strong> (${roman(usual.kana)}) · ${meaning(usual.gloss)}</p>` : ''}
    <p class="sr"><span lang="ko">${w.hangul}</span>, <span lang="ja">${w.characters} · ${w.kana}</span></p>
    <div class="comparison size${n}" style="--count:${n}">
      <div class="language ko">Korean <em>${w.parts.map(([k]) => korean(k).join('')).join('')}</em></div>
      <div class="columns">${w.parts.map((_, i) => column(w, i)).join('')}</div>
      <div class="language ja">Japanese <em>${roman(w.kana)}</em></div>
    </div>
    ${w.characters !== w.hanja ? `<p class="hanja">Korean hanja <span lang="ko">${w.hanja}</span></p>` : ''}
    ${changes(w) ? `<div class="notes">${changes(w)}</div>` : ''}
    <div class="key">${labels.map((name, j) => `<button data-key="${j}" class="c${j}"><i></i>${name}</button>`).join('')}
    <button id="readings">On’yomi <svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></button></div>
    <div class="expanded" hidden>${other}</div>`
  const expanded = el('.expanded')
  const toggle = el('#readings')
  toggle.setAttribute('aria-expanded', 'false')
  toggle.onclick = () => {
    expanded.hidden = !expanded.hidden
    toggle.setAttribute('aria-expanded', String(!expanded.hidden))
  }
  result.querySelectorAll<HTMLElement>('[data-part],[data-key]').forEach((button) => {
    const [i, j] = button.dataset.part?.split('-').map(Number) ?? [-1, Number(button.dataset.key)]
    const scope = button.closest('.column') || result
    const highlight = (on: boolean) =>
      scope.querySelectorAll('.c' + j).forEach((node) => node.classList.toggle('highlight', on))
    button.onmouseenter = button.onfocus = () => highlight(true)
    button.onmouseleave = button.onblur = () => highlight(false)
    button.onclick = () => {
      location.hash = i === -1 ? '#map/' + tabs[j] : bandLink(j, w.parts[i][0], w.parts[i][1])
    }
  })
  document.title = w.characters + ' · ' + w.gloss + ' · Sound Cousins'
  el('#status').textContent = `${w.gloss}. Korean ${w.hangul}, Japanese ${w.kana}.`
}

async function start() {
  const [words, readings] = await Promise.all([
    fetchData<Word[]>('words'),
    fetchData<Record<string, string[]>>('readings'),
  ])
  const search = searchIndex(words)
  const common = words.filter(eligible)
  let current: Word,
    matches: Word[] = [],
    active = 0,
    revision = 0
  let missing: Promise<Missing> | undefined
  const random = el<HTMLButtonElement>('#random')
  function hide() {
    list.hidden = true
    input.setAttribute('aria-expanded', 'false')
    input.removeAttribute('aria-activedescendant')
  }
  function clear() {
    revision++
    hide()
    input.value = ''
    el('#clear').hidden = true
    el('kbd').hidden = false
    matches = []
  }
  const finder = el('#finder'),
    map = el('#map')
  let mapPromise: Promise<ReturnType<typeof createMap>> | undefined
  function view(showMap: boolean) {
    finder.hidden = showMap
    map.hidden = !showMap
    el('#map-link').setAttribute('aria-current', showMap ? 'page' : 'false')
    el('#finder-link').setAttribute('aria-current', showMap ? 'false' : 'page')
  }
  function choose(w: Word, push = true) {
    const returning = !map.hidden
    view(false)
    el('#finder-link').setAttribute('href', '#' + w.characters)
    if (returning) {
      window.scrollTo(0, 0)
      result.tabIndex = -1
      result.focus({ preventScroll: true })
    }
    revision++
    current = w
    clear()
    if (document.activeElement === input) {
      result.tabIndex = -1
      result.focus({ preventScroll: true })
    }
    if (push) history.pushState(null, '', '#' + encodeURIComponent(w.characters))
    render(w, readings)
  }
  async function fromHash() {
    let text = ''
    try {
      text = decodeURIComponent(location.hash.slice(1))
    } catch {}
    if (text === 'map' || text.startsWith('map/')) {
      const fromMap = !map.hidden
      clear()
      view(true)
      if (!mapPromise) {
        map.textContent = 'Loading correspondences…'
        mapPromise = fetchData<Pair[]>('pairs').then((pairs) => createMap(map, pairs, words))
      }
      try {
        const show = await mapPromise
        if (!map.hidden) show(text, fromMap, fromMap ? undefined : current)
      } catch {
        mapPromise = undefined
        map.innerHTML = '<p>Couldn’t load the map. <button>Try again</button></p>'
        el('#map button').onclick = fromHash
      }
      return
    }
    choose(
      words.find((w) => w.characters === text) ?? words.find((w) => w.characters === '約束')!,
      false,
    )
  }
  window.addEventListener('hashchange', fromHash)
  fromHash()
  random.disabled = false
  random.onclick = () => {
    let word
    do {
      word = common[Math.floor(Math.random() * common.length)]
    } while (word === current)
    choose(word)
  }
  document.querySelectorAll<HTMLElement>('.examples button').forEach((b) => {
    const w = words.find((w) => w.characters === b.textContent)!
    b.innerHTML = `<span lang="ja">${w.characters}</span> ${escape(w.gloss)}`
    b.onclick = () => choose(w)
  })
  function focusMatch(i: number) {
    active = i
    Array.from(list.children).forEach((child, j) =>
      child.setAttribute('aria-selected', String(j === i)),
    )
    input.setAttribute('aria-activedescendant', 'match' + i)
    list.children[i]?.scrollIntoView({ block: 'nearest' })
  }
  async function showMatches() {
    const version = ++revision
    const q = normalize(input.value)
    el('#clear').hidden = !input.value
    el('kbd').hidden = !!input.value
    if (!q) {
      hide()
      matches = []
      return
    }
    input.removeAttribute('aria-activedescendant')
    matches = search(q).slice(0, 8)
    active = 0
    list.hidden = false
    input.setAttribute('aria-expanded', 'true')
    if (!matches.length) {
      list.innerHTML = '<div role="option" aria-disabled="true">Checking dictionaries…</div>'
      missing ??= fetchData<Missing>('missing')
      let message
      try {
        message = reason(await missing, q)
      } catch {
        missing = undefined
        message = 'The dictionary index is unavailable. Try again.'
      }
      if (version !== revision) return
      list.innerHTML =
        '<div role="option" aria-disabled="true"><strong>No aligned word</strong><p>' +
        message +
        '</p></div>'
      el('#status').textContent = message
      return
    }
    list.innerHTML = matches
      .map(
        (w, i) =>
          `<div id="match${i}" role="option"><b lang="ja">${w.characters}</b> <span lang="ko">${w.hangul}</span> <span lang="ja">${w.kana}</span><small>${meaning(w.gloss)}</small>${w.usual ? `<em class="usual-search">Usually <span lang="ja">${w.usual.kana}</span>, ${escape(glossParts(w.usual.gloss)[0])}</em>` : ''}</div>`,
      )
      .join('')
    matches.forEach((w, i) => {
      el('#match' + i).onclick = () => choose(w)
    })
    focusMatch(0)
  }
  el('#clear').onclick = () => {
    clear()
    input.focus()
  }
  input.oninput = showMatches
  input.onfocus = showMatches
  input.onkeydown = (e) => {
    if (e.isComposing) return
    if (e.key === 'Escape') {
      clear()
    }
    if (matches.length && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault()
      focusMatch((active + (e.key === 'ArrowUp' ? -1 : 1) + matches.length) % matches.length)
    }
  }
  document.addEventListener('keydown', (e) => {
    if (
      e.key === '/' &&
      !dialog.open &&
      !finder.hidden &&
      document.activeElement !== input &&
      !e.ctrlKey &&
      !e.metaKey
    ) {
      e.preventDefault()
      input.focus()
    }
  })
  document.addEventListener('pointerdown', (e) => {
    if (!el('.search').contains(e.target as Node)) hide()
  })
  document.addEventListener('focusin', (e) => {
    if (!el('.search').contains(e.target as Node)) hide()
  })
  el('form').onsubmit = (e) => {
    e.preventDefault()
    if (matches[active]) choose(matches[active])
    else input.focus()
  }
}
start().catch(() => {
  result.innerHTML =
    '<p class="loading">Couldn’t load the dictionaries. <a href="./">Try again</a></p>'
})
