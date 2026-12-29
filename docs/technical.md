# Sound Cousins technical guide

[Project overview](../README.md)

## Build and test the site

The repository includes the generated dictionaries in [public/data](../public/data). **You only need `python build.py` to rebuild the data.** A clean checkout can run all tests and build the site without downloading any dictionaries or creating `.cache/`.

Run these commands from the repository root with Node 22.18 or newer, npm and Python 3.10 or newer. The [GitHub Actions workflow](../.github/workflows/pages.yml) uses Node 24 and Python 3.13. If your system only provides `python3`, create a virtual environment with `python3 -m venv .venv` and activate it with `source .venv/bin/activate`.

```sh
npm ci
python -m unittest -v
npm test
npm run build
npm run preview
```

Browser tests require Google Chrome and a running local server. The suite first estimates each view’s cold download by gzipping each response body in a fresh Chrome context, then runs the interface checks. Use the production build to check the 1,500,000-byte budget. With the production preview running, use `URL=http://127.0.0.1:4173/ npm run test:browser` in another terminal. With the default development server, use `npm run test:browser` (port 5173). Use `npm run dev` for development. Vite builds to `dist/` with relative paths for GitHub Pages.

### Local release check

After `npm run build`, run `npm run preview -- --base=/sound-cousins/ --host 127.0.0.1 --port 4182`. In a second terminal, run `URL=http://127.0.0.1:4182/sound-cousins/ npm run test:browser`. This checks both views, the [1200 × 630 sharing image](../public/preview.png) and all four local font licenses under the repository path.

The Open Graph and Twitter Card tags target `https://rodferro.github.io/sound-cousins/`. Update the absolute URLs in `index.html` if the release host changes. Local preview does not publish the site.

## Rebuild the data

The data pipeline uses only the Python standard library. To regenerate the static JSON, [report](../report.md) and [exclusion log](../dropped.tsv), run the following commands. The two review files stay outside the web directory. Counts and percentages apply only to this dataset.

```sh
python build.py
python -m unittest -v
npm test
```

The build verifies five inputs against the SHA-256 hashes in [sources.json](../sources.json). It downloads the two JSON archives and the Kengdic TSV on first use. Later builds verify those files in `.cache/` and can run offline. It reads the two committed snapshots directly from `sources/` and checks their hashes even if a cache exists. EDRDG replaces the XML daily, so a fresh download may differ from the pinned version. When changing pins, remove stale cache entries and review the source notices and schema. The ZIP reader expects the pinned one-entry-per-line JSON layout.

| Input | Pinned version | Location |
| --- | --- | --- |
| JMdict English and KANJIDIC2 English JSON | `3.6.2+20261228215504` | [jmdict-simplified release](https://github.com/scriptin/jmdict-simplified/releases/tag/3.6.2%2B20261228215504) |
| EDRDG JMdict English XML | 2026-12-29 | [Committed XML snapshot](../sources/JMdict_e-2026-12-29.gz) |
| Kengdic | `793de2369c9a98b944154eb4695d26854d2de59b` | [Pinned source TSV](https://raw.githubusercontent.com/garfieldnate/kengdic/793de2369c9a98b944154eb4695d26854d2de59b/kengdic.tsv) |
| OpenCC | `ver.1.2.0` | [Committed JPVariants.txt](../sources/JPVariants.txt) |

The build requires at least 14,000 aligned spellings and 95% alignment among shared spellings. It also requires the four JSON files together to fit below 1,500,000 bytes when individually gzip-compressed. The finder loads words and readings on startup, fetching the exclusion index only when needed. Local web fonts use Unicode ranges to load the subsets needed for the displayed text.

## Cousin finder

Open the local preview to check desktop and phone layouts. Try 約束, 学校, 北京, 今日, 大人 and 駅前. Click a sound to inspect its correspondence. Press / to focus search, arrow keys to navigate suggestions, Enter to select and Escape to dismiss. The URL hash links to a selected spelling. Surprise me draws only common words whose aligned reading is the top-ranked reading.

### Search ranking

English searches prioritize exact glosses, then prefixes and substrings. A trailing parenthetical note is optional in an exact match. Within each English tier, rank by the lowest matching `ke_pri` band for that spelling (nf01 through nf48). Unbanded entries follow ranked ones. Common status and stable dataset order break ties. For example, both 図書館 and 文庫 have nf05.

## Correspondence map

Open `#map/endings` for the default view. Phones start in table view. Select any band or row to see its share among all pairs with the same Korean sound. By default, the table lists the largest bands first and groups absent Korean sounds at the end. Sorting by a column applies to every row. Follow a sample to its word, or select a sound in the finder to highlight its base correspondence. For example, the doubled がっ in 学校 links to `#map/endings/k/ku` using がく.

The finder and map share `splitSounds` in [sounds.ts](../src/sounds.ts). A y glide goes with the vowel in both languages. Japanese sh, ch and j stay intact. A base ending in っ is labeled “Double” on the map because its realization depends on the next character. The chart reserves a minimum visible stroke for very small bands. “Rare” means few pairs in this dataset, not necessarily irregular. A band is rare if it has fewer than five pairs or under 5% of its Korean group. If the entire group has fewer than five pairs, the label is “Small sample” instead. The chart hides both labels by default unless the band is selected. Use **Show rare** to reveal all bands. The hidden count measures pairs. Shares use the full Korean group. The table always includes every band.

**十** — In Korean, <span lang="ko">십</span> (<i>sip</i>) keeps the old final <i>-p</i>. Japanese once spelled the same ending with <span lang="ja">ふ</span>, which was originally pronounced closer to <i>pu</i>. Over time the consonant weakened and disappeared, and the vowels merged: <span lang="ja">じふ</span> became <span lang="ja">じゅう</span> (<i>jū</i>). [Vance (2022), p. 94](https://doi.org/10.1515/9783110755107)

The percentages on the map are calculated from the pinned data. The [README test](../tests/readme.test.mjs) checks the two dataset counts and recomputes the six ending percentages. It adds the counts for the listed Japanese endings before dividing by all pairs with that Korean ending, including hidden bands. It rounds once to one decimal place.

## Data contract

- [words.json](../public/data/words.json) contains one record per matched spelling. IDs are zero-based array positions within this build. Each part is `[Hangul syllable, base on'yomi, surface kana, change or null]`. Concatenate surface kana to recover the full reading. When the highest-ranked reading for this exact spelling differs, `usual` gives its original kana and associated gloss.
- [pairs.json](../public/data/pairs.json) contains one record per distinct Japanese character, Korean syllable and base on'yomi. Each record has all distinct example IDs. Count each record once for the map.
- [readings.json](../public/data/readings.json) lists on'yomi in hiragana for the included characters. The word's part identifies the reading in use.
- [missing.json](../public/data/missing.json) covers Korean-only records, unverified readings, failed alignments and spelling variants.

## Selection and limitations

The build normalizes lookup keys with NFKC and reverses OpenCC's old-to-new mapping, grouping forms that share a modern glyph such as 弁. Additional glyph variants in `variants()` cover spellings paired in JMdict, including 寫眞 and 写真. Output preserves the original Korean hanja and prefers modern JMdict spellings.

Korean rows must contain two to four characters and the same number of Hangul syllables. Each syllable must match a KANJIDIC2 reading directly or through the initial sound rule. The build also recognizes 열 and 율 after a vowel or ㄴ. It does not infer internal compound boundaries. Missing readings are logged separately from disagreements. The pipeline never substitutes an unchecked pronunciation. When several Korean readings remain, it prefers the initial-rule form and then source order. The log retains the alternatives.

JMdict spelling and kana restrictions apply. Common and preferred forms take priority, with source order breaking ties. Both the selected spelling and reading must be flagged common. The gloss is the first applicable English gloss. The aligner tries on'yomi in dictionary order and allows voicing, p-sounds and doubling at character boundaries. A failed spelling is flagged as a likely native reading only if adding kun readings allows a full segmentation. Other failures remain unclassified. These labels are heuristic. A successful sound match alone cannot establish etymology or shared meaning.

## Licensing

The [MIT License](../LICENSE) covers the Sound Cousins code only. Copyright © 2026 Rodrigo Ferro. The derived dataset remains under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Source dictionaries, mapping files and fonts retain their own licenses.

## Sources and reuse

- [JMdict](https://www.edrdg.org/wiki/JMdict-EDICT_Dictionary_Project.html) supplies Japanese spellings, readings, common flags and glosses. The original [EDRDG XML](https://www.edrdg.org/pub/Nihongo/JMdict_e.gz) supplies the frequency bands.
- [KANJIDIC2](https://www.edrdg.org/wiki/KANJIDIC_Project.html) supplies character readings. Both dictionaries are copyright James William Breen and the Electronic Dictionary Research and Development Group, used under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) per the [EDRDG notice](../notices/edrdg.html). The JSON exports come from [scriptin/jmdict-simplified](https://github.com/scriptin/jmdict-simplified/releases/tag/3.6.2%2B20261228215504).
- [Kengdic](https://github.com/garfieldnate/kengdic) by Joe Speigle and contributors supplies Korean surfaces and hanja. Its [notice](../notices/kengdic.md) offers MPL 2.0 or LGPL 2.0 or later. This project uses [MPL 2.0](../notices/MPL-2.0.txt). The exact [source TSV](https://raw.githubusercontent.com/garfieldnate/kengdic/793de2369c9a98b944154eb4695d26854d2de59b/kengdic.tsv) and extraction code in [build.py](../build.py) are available for reproducing the Korean subset.
- [OpenCC JPVariants](https://github.com/BYVoid/OpenCC/blob/ver.1.2.0/data/dictionary/JPVariants.txt) by BYVoid and contributors supplies variant mappings under [Apache 2.0](../notices/OpenCC-LICENSE). See the [file notice](../notices/JPVariants.txt).

Sound Cousins licenses its original selection, alignments, annotations and combined dataset under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The underlying contributions retain their licenses, including MPL 2.0 for the Korean source material. The build filters, normalizes, joins, segments and indexes the sources as described above. Preserve attribution, source access and license notices when redistributing. The site includes these credits and links. Font notices are in [public/licenses](../public/licenses).
