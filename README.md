# Sound Cousins

**Same characters, different voices.** Why is 約束 *yaksok* in Korean and *yakusoku* in Japanese?

Korean and Japanese both borrowed readings for Chinese characters from Chinese, and those readings still resemble each other in regular ways. Sound Cousins lines them up, one sound at a time. You don't need to read either language.

**[Open Sound Cousins](https://rodferro.github.io/sound-cousins/)**

![The finder compares the Korean reading yaksok and the Japanese reading yakusoku for 約束, meaning promise.](docs/cousin-finder.png)

## What you can do

- **Find a word.** Search in English, Hangul, kana, Chinese characters or romanized text, and see how each character sounds in both languages.
- **Explore the patterns.** The correspondence map shows what each Korean sound became in Japanese, with examples.
- **Get surprised.** Jump to a random common word.

Good places to start: 学校 (school), 図書館 (library) and 理由 (reason).

## What the data shows

The dataset has 17,324 shared words and 3,097 distinct reading pairs. Endings are the most regular part:

| Korean ending | Japanese ending | Share of pairs |
|---|---|---:|
| ㅁ *-m* | *-n* | 100% |
| ㄴ *-n* | *-n* | 99.8% |
| ㄱ *-k* | *-ku* or *-ki* | 96.8% |
| ㅇ *-ng* | *-u* or *-i* | 96.2% |
| ㄹ *-l* | *-tsu* or *-chi* | 95.4% |
| ㅂ *-p* | *-u* | 78.5% |

Each pair counts once, however many words use it. These figures describe this dataset, not either language as a whole.

## Keep in mind

- **The readings are cousins, not always the words.** Some shared words were coined in modern Japan and later adopted in Korean. Neither language comes from the other.
- **Meanings can differ.** The English definitions describe Japanese usage.
- **Korean is romanized one syllable at a time**, so it lines up with the characters. Natural speech can sound different.
- **The matching is automatic.** It has been spot-checked, not reviewed word by word. If something looks wrong, please open an issue.

## Run it locally

You need Node 22.18 or newer. The data is already in the repository.

```sh
npm ci
npm run dev
```

To rebuild the data, run the tests or check a release, see the [technical notes](docs/technical.md).

## Sources and licenses

| Source | Used for | License |
|---|---|---|
| [JMdict](https://www.edrdg.org/wiki/JMdict-EDICT_Dictionary_Project.html) | Japanese words, meanings and frequency | [CC BY-SA 4.0](notices/edrdg.html) |
| [KANJIDIC2](https://www.edrdg.org/wiki/KANJIDIC_Project.html) | Character readings | [CC BY-SA 4.0](notices/edrdg.html) |
| [Kengdic](https://github.com/garfieldnate/kengdic) | Korean words | [MPL 2.0](notices/MPL-2.0.txt) |
| [OpenCC](https://github.com/BYVoid/OpenCC) | Old and new character forms | [Apache 2.0](notices/OpenCC-LICENSE) |

JMdict and KANJIDIC2 are copyright James William Breen and the Electronic Dictionary Research and Development Group. Their JSON exports come from [jmdict-simplified](https://github.com/scriptin/jmdict-simplified). Kengdic is by Joe Speigle and contributors, and OpenCC is by BYVoid and contributors.

- **Code:** [MIT](LICENSE), copyright 2026 Rodrigo Ferro.
- **Combined dataset:** [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The original sources keep their own licenses.
- **Fonts:** see the [font licenses](public/licenses).

If you reuse the data, keep these credits and notices. The [technical notes](docs/technical.md) list the exact versions and how the sources were changed.
