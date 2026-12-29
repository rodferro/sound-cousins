import csv
import json
import unittest
from unittest.mock import patch

import build


class DatasetTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        def load(name):
            return json.loads((build.OUT / f"{name}.json").read_bytes())

        cls.words = load("words")
        cls.lookup = {w["characters"]: w for w in cls.words}
        cls.readings = load("readings")
        cls.pairs = load("pairs")

    def test_pinned_variants(self):
        with patch.object(build, "CACHE", None), patch("urllib.request.urlopen") as request:
            self.assertEqual("図".translate(build.variants()), "圖")
            with patch.dict(build.SOURCES["JPVariants.txt"], sha256="0" * 64):
                with self.assertRaisesRegex(ValueError, "SHA-256 mismatch"):
                    build.variants()
            request.assert_not_called()

    def test_reference_words(self):
        for text, hanja, hangul, kana in [
            ("約束", "約束", "약속", "やくそく"),
            ("図書館", "圖書館", "도서관", "としょかん"),
            ("学校", "學校", "학교", "がっこう"),
            ("理由", "理由", "이유", "りゆう"),
            ("無理", "無理", "무리", "むり"),
            ("三角", "三角", "삼각", "さんかく"),
            ("宗教", "宗敎", "종교", "しゅうきょう"),
            ("強制", "强制", "강제", "きょうせい"),
            ("写真", "寫眞", "사진", "しゃしん"),
        ]:
            with self.subTest(text=text):
                w = self.lookup[text]
                self.assertEqual((w["hanja"], w["hangul"], w["kana"]), (hanja, hangul, kana))
        self.assertIn("ず", self.readings["図"])
        self.assertEqual(self.lookup["学校"]["parts"][0], ["학", "がく", "がっ", "doubling"])
        self.assertEqual(self.lookup["理由"]["parts"][0][3], "initial rule 리→이")
        self.assertEqual(self.lookup["三角"]["parts"], [["삼", "さん", "さん", None],
                                                   ["각", "かく", "かく", None]])

    def test_usual(self):
        for text, aligned, usual, gloss in [
            ("北京", "ほっきょう", "ペキン", "Beijing (China)"),
            ("今日", "こんにち", "きょう", "today"),
            ("大人", "たいじん", "おとな", "adult"),
        ]:
            w = self.lookup[text]
            self.assertEqual(w["kana"], aligned)
            self.assertEqual(w["usual"], {"kana": usual, "gloss": gloss})
        self.assertNotIn("usual", self.lookup["図書館"])
        self.assertEqual(self.lookup["北京"]["gloss"], "Kyoto")

    def test_changes(self):
        self.assertEqual(build.align([["せ"], ["かい"]], "せがい")[1][2], ["voicing"])
        self.assertEqual(build.align([["しゅつ"], ["はつ"]], "しゅっぱつ")[1][2], ["p-sound"])
        self.assertIsNone(build.align([["えき"], ["ぜん"]], "えきまえ"))
        self.assertEqual(build.initial("녀"), "여")
        self.assertEqual(build.initial("라"), "나")

    def test_native_drop(self):
        self.assertNotIn("駅前", self.lookup)
        with (build.ROOT / "dropped.tsv").open(encoding="utf8") as f:
            rows = list(csv.DictReader(f, delimiter="\t"))
        self.assertTrue(any((r["characters"], r["kana"], r["reason"]) ==
                            ("駅前", "えきまえ", "Native Japanese reading") for r in rows))

    def test_integrity(self):
        self.assertGreaterEqual(len(self.words), 14000)
        self.assertEqual(len(self.words), len(self.lookup))
        table = build.variants()
        expected = set()
        for i, w in enumerate(self.words):
            self.assertEqual(w["id"], i)
            self.assertTrue(w["gloss"])
            self.assertEqual(build.norm(w["characters"]).translate(table),
                             build.norm(w["hanja"]).translate(table))
            self.assertEqual(len(w["characters"]), len(w["parts"]))
            self.assertEqual(w["kana"], "".join(p[2] for p in w["parts"]))
            self.assertEqual(w["hangul"], "".join(p[0] for p in w["parts"]))
            for c, (k, b, _, _) in zip(w["characters"], w["parts"]):
                self.assertIn(b, self.readings[c])
                expected.add((c, k, b, i))
        actual = set()
        keys = set()
        for p in self.pairs:
            key = p["character"], p["korean"], p["base"]
            self.assertNotIn(key, keys)
            keys.add(key)
            self.assertTrue(p["examples"])
            for i in p["examples"]:
                self.assertNotIn((*key, i), actual)
                actual.add((*key, i))
        self.assertEqual(actual, expected)
