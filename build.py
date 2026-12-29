"""Build the Sound Cousins review dataset with Python 3.10+."""
from collections import Counter, defaultdict
import csv
import gzip
import hashlib
import io
import json
from pathlib import Path
import random
import re
import unicodedata
import urllib.request
import zipfile
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent
CACHE = ROOT / ".cache"
OUT = ROOT / "public/data"
SOURCES = json.loads((ROOT / "sources.json").read_text(encoding="utf8"))


def verify(data, path, source):
    if hashlib.sha256(data).hexdigest() != source["sha256"]:
        raise ValueError(f"SHA-256 mismatch for {path}")


def snapshot(name):
    """Read a committed source directly, even when a cached copy exists."""
    source = SOURCES[name]
    path = ROOT / source["snapshot"]
    data = path.read_bytes()
    verify(data, path, source)
    return data


def download():
    CACHE.mkdir(exist_ok=True)
    for name, source in SOURCES.items():
        if "snapshot" in source:
            continue
        path = CACHE / name
        if path.exists():
            verify(path.read_bytes(), path, source)
        else:
            print("Downloading", name, flush=True)
            with urllib.request.urlopen(source["url"], timeout=120) as response:
                data = response.read()
            verify(data, path, source)
            path.write_bytes(data)


def entries(name, key):
    # The pinned exports have one JSON object per line inside the main array.
    with zipfile.ZipFile(CACHE / name) as archive, archive.open(archive.namelist()[0]) as f:
        for line in f:
            if line.strip() == f'"{key}": ['.encode():
                break
        for line in f:
            if line.rstrip().endswith(b"]"):
                yield json.loads(line.rstrip()[:-1])
                return
            yield json.loads(line.rstrip().removesuffix(b","))
        raise ValueError(f"Missing or truncated array in {name}")


def norm(s):
    return unicodedata.normalize("NFKC", s)


def hira(s):
    return ''.join(chr(ord(c)-96) if 'ァ' <= c <= 'ヶ' else c for c in norm(s))


def variants():
    table = {}
    for line in snapshot("JPVariants.txt").decode("utf8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        old, *modern = line.split()
        for c in modern:
            # Several old forms share 弁. Keep all in the same lookup group.
            canonical = table.setdefault(ord(c), old)
            if old != canonical:
                table[ord(old)] = canonical
    # Extra old glyphs attested alongside the modern spelling in JMdict
    # (写真, 戦闘, 映画, 研究, 鶏卵, 煎餅, 厨房, 賛美).
    for old, modern in zip("眞鬪畵硏鷄餠廚讚", "真闘画研鶏餅厨賛"):
        table[ord(old)] = modern.translate(table)
    extra = """敎教 强強 靑青 淸清 鄕郷 戱戯 槪概 旣既 卽即 尙尚 甁瓶 顚顛 囊嚢 娛娯 剝剥 銳鋭
               頹頽 倂併 毁毀 渗滲 俱倶 麵麺 瀆涜 幷并 揷挿 樑梁 軀躯 昻昂 郞郎 俠侠 蟬蝉"""
    for old, modern in extra.split():
        table[ord(old)] = modern.translate(table)
    return table


def reading_index(table):
    index = defaultdict(lambda: defaultdict(list))
    for entry in entries("kanjidic2-en.zip", "characters"):
        c = norm(entry["literal"])
        for group in (entry["readingMeaning"] or {}).get("groups", []):
            for r in group["readings"]:
                typ = r["type"]
                if typ not in ("korean_h", "ja_on", "ja_kun"):
                    continue
                value = hira(r["value"]).strip('-').split('.')[0]
                for key in (c, c.translate(table)):
                    if value and value not in index[key][typ]:
                        index[key][typ].append(value)
    return index


def initial(s):
    lead, tail = divmod(ord(s)-0xac00, 588)
    vowel = tail // 28
    if lead == 5:  # ㄹ → ㅇ or ㄴ
        lead = 11 if vowel in (2, 6, 7, 12, 17, 20) else 2
    elif lead == 2 and vowel in (6, 12, 17, 20):
        lead = 11
    return chr(0xac00 + lead*588 + tail)


def korean(index, table, stats, drops):
    valid = defaultdict(dict)
    with (CACHE / "kengdic.tsv").open(encoding="utf8") as f:
        for row in csv.DictReader(f, delimiter="\t", quoting=csv.QUOTE_NONE):
            h, k = row["hanja"], norm(row["surface"])
            if not (re.fullmatch('[㐀-䶿一-鿿]{2,4}', norm(h)) and len(k) == len(h)
                    and re.fullmatch('[가-힣]+', k)):
                continue
            stats["Eligible Korean rows"] += 1
            key = norm(h).translate(table)
            changes = {}
            for i, (c, s) in enumerate(zip(key, k)):
                bases = index[c]["korean_h"]
                # After a vowel or ㄴ, medial 렬 and 률 also lose ㄹ.
                allowed = bases if not i else [
                    b for b in bases if b in ("렬", "률") and (ord(k[i-1])-0xac00) % 28 in (0, 4)]
                base = next((b for b in allowed if b != s and initial(b) == s), None)
                if base:
                    changes[i] = "initial rule " + base + "→" + s
                elif s not in bases:
                    reason = "Korean reading mismatch" if bases else "Missing korean_h"
                    drops.append((reason, h, k, "", c+s))
                    break
            else:
                valid[key].setdefault(k, (h, changes))
    return valid


VOICE = dict(zip("かきくけこさしすせそたちつてとはひふへほ", "がぎぐげござじずぜぞだぢづでどばびぶべぼ"))
POP = dict(zip("はひふへほ", "ぱぴぷぺぽ"))


def forms(base, i, last):
    starts = [(base, [])]
    if i:
        for mapping, label in [(VOICE, "voicing"), (POP, "p-sound")]:
            if base[0] in mapping:
                starts.append((mapping[base[0]] + base[1:], [label]))
    for form, labels in starts:
        yield form, labels
        if not last and len(form) > 1 and form[-1] in "くきつち":
            yield form[:-1] + "っ", labels + ["doubling"]


def align(options, kana):
    def visit(i, rest):
        if i == len(options):
            return [] if not rest else None
        for base in options[i]:
            for surface, changes in forms(base, i, i == len(options)-1):
                if rest.startswith(surface):
                    tail = visit(i+1, rest[len(surface):])
                    if tail is not None:
                        return [(base, surface, changes)] + tail
    return visit(0, kana)


def applies(item, field, text):
    return "*" in item[field] or text in item[field]


def japanese(valid, table):
    matches = defaultdict(list)
    for entry in entries("jmdict-eng.zip", "words"):
        for spelling in entry["kanji"]:
            text = spelling["text"]
            key = norm(text).translate(table)
            if key not in valid:
                continue
            for r in entry["kana"]:
                if not applies(r, "appliesToKanji", text):
                    continue
                gloss = next((s["gloss"][0]["text"] for s in entry["sense"]
                              if s["gloss"] and applies(s, "appliesToKanji", text)
                              and applies(s, "appliesToKana", r["text"])), "")
                priority = (not spelling["common"], bool({"oK", "sK"} & set(spelling["tags"])),
                            not r["common"], "ok" in r["tags"])
                matches[key].append((priority, text, r["text"], gloss))
    return matches


def join(valid, matches, index, stats, drops):
    words = []
    for key, candidates in sorted(matches.items()):
        # Stable sorting preserves JMdict order within each priority tier.
        candidates.sort(key=lambda item: item[0])
        native = False
        for priority, text, kana, gloss in candidates:
            kana = hira(kana)
            on = [index[c]["ja_on"] or index[old]["ja_on"] for c, old in zip(text, key)]
            parts = align(on, kana)
            if parts:
                break
            native |= bool(align([bases + index[c]["ja_kun"] for c, bases in zip(text, on)], kana))
        else:
            _, text, kana, _ = candidates[0]
            drops.append(("Native Japanese reading" if native else "No on'yomi alignment",
                          text, "", kana, key))
            continue
        # Prefer the South Korean initial form, then preserve kengdic order.
        choices = sorted(valid[key], key=lambda k: 0 not in valid[key][k][1])
        for k in choices[1:]:
            drops.append(("Alternate Korean reading", valid[key][k][0], k, kana, choices[0]))
        k = choices[0]
        h, rules = valid[key][k]
        pieces = []
        for i, (base, surface, labels) in enumerate(parts):
            changes = ([rules[i]] if i in rules else []) + labels
            pieces.append([k[i], base, surface, ", ".join(changes) or None])
        words.append(dict(id=len(words), characters=text, hanja=h, hangul=k, kana=kana,
                          gloss=gloss, common=not priority[0] and not priority[2], parts=pieces))
        _, _, usual, meaning = next(item for item in candidates if item[1] == text)
        if hira(usual) != kana:
            words[-1]["usual"] = dict(kana=usual, gloss=meaning)
    stats["Other usual reading"] = sum("usual" in w for w in words)
    stats["Shared spellings"] = len(matches)
    stats["Aligned spellings"] = len(words)
    stats["Common words"] = sum(w["common"] for w in words)
    return words


def frequencies():
    """Best newspaper frequency band for each exact written form."""
    bands = {}
    with gzip.open(io.BytesIO(snapshot("JMdict_e.gz"))) as xml:
        for _, elem in ET.iterparse(xml):
            if elem.tag == "k_ele":
                text = elem.findtext("keb")
                for tag in elem.findall("ke_pri"):
                    if re.fullmatch(r"nf(0[1-9]|[1-3][0-9]|4[0-8])", tag.text):
                        bands[text] = min(bands.get(text, 49), int(tag.text[2:]))
            elif elem.tag == "entry":
                elem.clear()
    return bands


def datasets(words, index):
    pairs = defaultdict(list)
    readings = {}
    for w in words:
        for c, h, (k, base, _, _) in zip(w["characters"], w["hanja"], w["parts"]):
            readings[c] = index[c]["ja_on"] or index[h]["ja_on"]
            ids = pairs[c, k, base]
            if w["id"] not in ids:
                ids.append(w["id"])
    return {"words": words, "readings": readings,
            "pairs": [dict(character=c, korean=k, base=b, examples=ids)
                      for (c, k, b), ids in sorted(pairs.items())]}


def report(stats, drops, words, rate, size):
    lines = ["# Sound Cousins · data review", "", "Metric | Count", "---|---:"]
    lines.extend(f"{label} | {n:,}" for label, n in stats.items())
    lines += [f"Alignment rate | {rate:.2%}", f"JSON bytes (gzip) | {size:,}",
              "", "## Exclusions", "", "Reason | Count", "---|---:"]
    lines.extend(f"{label} | {n:,}" for label, n in Counter(d[0] for d in drops).items())
    lines += ["", "See [all exclusions](dropped.tsv). Counts use distinct normalized spellings for the alignment rate. Alternate Korean readings are logged with the selected Hangul in the detail column. Korean row checks stop at the first failing syllable.",
              "", "## Human review", "", "Random sample without replacement (seed 42). Check each reading, segmentation and Japanese meaning. A base → surface arrow shows a changed reading.",
              "", "ID | Japanese | Hanja | Hangul | Kana | Parts | Japanese meaning",
              "---:|---|---|---|---|---|---"]
    for w in random.Random(42).sample(words, 50):
        parts = " · ".join(k + "/" + b + ("→"+s if b != s else "") + (f" ({l})" if l else "")
                           for k, b, s, l in w["parts"])
        lines.append(" | ".join(str(x).replace("|", r"\|") for x in
                     (w["id"], w["characters"], w["hanja"], w["hangul"], w["kana"], parts, w["gloss"])))
    (ROOT / "report.md").write_text("\n".join(lines)+"\n", encoding="utf8")
    with (ROOT / "dropped.tsv").open("w", encoding="utf8", newline="") as f:
        writer = csv.writer(f, delimiter="\t", lineterminator="\n")
        writer.writerow(["reason", "characters", "hangul", "kana", "detail"])
        writer.writerows(drops)
    print("\n".join(lines[:21]))


def main():
    download()
    stats, drops = Counter(), []
    table = variants()
    index = reading_index(table)
    valid = korean(index, table, stats, drops)
    matches = japanese(valid, table)
    words = join(valid, matches, index, stats, drops)
    bands = frequencies()
    for word in words:
        if word["characters"] in bands:
            word["nf"] = bands[word["characters"]]
    stats["Words with frequency bands"] = sum("nf" in w for w in words)
    data = datasets(words, index)
    # A small, lazy-loaded lookup for searches with no aligned result.
    data["missing"] = {
        "variants": {chr(c): v for c, v in table.items() if chr(c) != v},
        "koreanOnly": [[key, *choices] for key, choices in valid.items() if key not in matches],
        "rejected": [[key, text, kana, int(reason == "Native Japanese reading"), *valid[key]]
                     for reason, text, _, kana, key in drops
                     if reason in ("Native Japanese reading", "No on'yomi alignment")],
        "unchecked": [[h, k] for reason, h, k, _, _ in drops
                      if reason in ("Missing korean_h", "Korean reading mismatch")],
    }
    stats["Distinct pairs"] = len(data["pairs"])
    rate = stats["Aligned spellings"] / max(1, len(matches))
    files = {key: json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode()
             for key, value in data.items()}
    size = sum(len(gzip.compress(blob, compresslevel=9)) for blob in files.values())
    if len(words) < 50:
        raise SystemExit("Too few aligned words for review")
    report(stats, drops, words, rate, size)
    if stats["Aligned spellings"] < 14000 or rate < .95 or size >= 1500000:
        raise SystemExit("Dataset outside alignment or transfer budget")
    OUT.mkdir(parents=True, exist_ok=True)
    for name, blob in files.items():
        (OUT / f"{name}.json").write_bytes(blob)


if __name__ == "__main__":
    main()
