# Sound Cousins · data review

Metric | Count
---|---:
Eligible Korean rows | 33,307
Other usual reading | 294
Shared spellings | 17,877
Aligned spellings | 17,324
Common words | 7,165
Words with frequency bands | 8,900
Distinct pairs | 3,097
Alignment rate | 96.91%
JSON bytes (gzip) | 1,019,458

## Exclusions

Reason | Count
---|---:
Missing korean_h | 74
Korean reading mismatch | 421
Native Japanese reading | 355
Alternate Korean reading | 12
No on'yomi alignment | 198

See [all exclusions](dropped.tsv). Counts use distinct normalized spellings for the alignment rate. Alternate Korean readings are logged with the selected Hangul in the detail column. Korean row checks stop at the first failing syllable.

## Human review

Random sample without replacement (seed 42). Check each reading, segmentation and Japanese meaning. A base → surface arrow shows a changed reading.

ID | Japanese | Hanja | Hangul | Kana | Parts | Japanese meaning
---:|---|---|---|---|---|---
3648 | 哀愁 | 哀愁 | 애수 | あいしゅう | 애/あい · 수/しゅう | pathos
819 | 二塁 | 二壘 | 이루 | にるい | 이/に · 루/るい | second base
9012 | 機動隊員 | 機動隊員 | 기동대원 | きどうたいいん | 기/き · 동/どう · 대/たい · 원/いん | riot policeman
8024 | 断食 | 斷食 | 단식 | だんじき | 단/だん · 식/じき | fasting
7314 | 排中律 | 排中律 | 배중률 | はいちゅうりつ | 배/はい · 중/ちゅう · 률/りつ | law of excluded middle
4572 | 大砲 | 大砲 | 대포 | たいほう | 대/たい · 포/ほう | (large) gun
3358 | 可燃性 | 可燃性 | 가연성 | かねんせい | 가/か · 연/ねん · 성/せい | combustibility
2848 | 包有 | 包有 | 포유 | ほうゆう | 포/ほう · 유/ゆう | inclusion
13825 | 行商 | 行商 | 행상 | ぎょうしょう | 행/ぎょう · 상/しょう | monger
1041 | 仙人 | 仙人 | 선인 | せんにん | 선/せん · 인/にん | immortal mountain wizard (in Taoism)
976 | 人生 | 人生 | 인생 | じんせい | 인/じん · 생/せい | (one's) life
3070 | 危急 | 危急 | 위급 | ききゅう | 위/き · 급/きゅう | emergency
7164 | 抱卵 | 抱卵 | 포란 | ほうらん | 포/ほう · 란/らん | incubation
7623 | 放下 | 放下 | 방하 | ほうか | 방/ほう · 하/か | discarding
16559 | 電動車 | 電動車 | 전동차 | でんどうしゃ | 전/でん · 동/どう · 차/しゃ | electrified vehicle (incl. hybrid electric vehicles, fuel cell electric vehicles, etc.)
869 | 五色 | 五色 | 오색 | ごしき | 오/ご · 색/しき | five colors (esp. red, blue, yellow, white and black)
6515 | 急募 | 急募 | 급모 | きゅうぼ | 급/きゅう · 모/ぼ | hurried recruitment
13746 | 虚実 | 虛實 | 허실 | きょじつ | 허/きょ · 실/じつ | falsehood and truth
7223 | 括弧 | 括弧 | 괄호 | かっこ | 괄/かつ→かっ (doubling) · 호/こ | brackets
14719 | 予定 | 豫定 | 예정 | よてい | 예/よ · 정/てい | plans
9115 | 欽慕 | 欽慕 | 흠모 | きんぼ | 흠/きん · 모/ぼ | adoration
212 | 上下 | 上下 | 상하 | じょうげ | 상/じょう · 하/げ | top and bottom
5231 | 害虫 | 害蟲 | 해충 | がいちゅう | 해/がい · 충/ちゅう | harmful insect
13848 | 行進曲 | 行進曲 | 행진곡 | こうしんきょく | 행/こう · 진/しん · 곡/きょく | march
11149 | 病歴 | 病歷 | 병력 | びょうれき | 병/びょう · 력/れき | medical history
9105 | 次点 | 次點 | 차점 | じてん | 차/じ · 점/てん | runner-up
5094 | 宋学 | 宋學 | 송학 | そうがく | 송/そう · 학/がく | Song-dynasty neo-Confucianism (esp. the teachings of Zhu Xi)
7055 | 托葉 | 托葉 | 탁엽 | たくよう | 탁/たく · 엽/よう | stipule
11029 | 略表 | 略表 | 약표 | りゃくひょう | 약/りゃく (initial rule 략→약) · 표/ひょう | simplified list
3349 | 只今 | 只今 | 지금 | しこん | 지/し · 금/こん | just now
3039 | 博物学 | 博物學 | 박물학 | はくぶつがく | 박/はく · 물/ぶつ · 학/がく | natural history
12449 | 結果 | 結果 | 결과 | けっか | 결/けつ→けっ (doubling) · 과/か | result
3169 | 参事官 | 參事官 | 참사관 | さんじかん | 참/さん · 사/じ · 관/かん | councillor
11763 | 社長 | 社長 | 사장 | しゃちょう | 사/しゃ · 장/ちょう | company president
11270 | 発言権 | 發言權 | 발언권 | はつげんけん | 발/はつ · 언/げん · 권/けん | right to speak
8667 | 本格的 | 本格的 | 본격적 | ほんかくてき | 본/ほん · 격/かく · 적/てき | genuine
1423 | 修業 | 修業 | 수업 | しゅうぎょう | 수/しゅう · 업/ぎょう | pursuit of knowledge
15054 | 軍勢 | 軍勢 | 군세 | ぐんぜい | 군/ぐん · 세/せい→ぜい (voicing) | military forces
4090 | 地下室 | 地下室 | 지하실 | ちかしつ | 지/ち · 하/か · 실/しつ | cellar
12403 | 終了 | 終了 | 종료 | しゅうりょう | 종/しゅう · 료/りょう | end
2582 | 前夜祭 | 前夜祭 | 전야제 | ぜんやさい | 전/ぜん · 야/や · 제/さい | event held the night before another event
9606 | 河馬 | 河馬 | 하마 | かば | 하/か · 마/ば | hippopotamus (Hippopotamus amphibius)
11850 | 禁書 | 禁書 | 금서 | きんしょ | 금/きん · 서/しょ | banning of books
6300 | 後継 | 後繼 | 후계 | こうけい | 후/こう · 계/けい | succession
2279 | 凝視 | 凝視 | 응시 | ぎょうし | 응/ぎょう · 시/し | stare
1501 | 仮像 | 假像 | 가상 | かぞう | 가/か · 상/ぞう | pseudomorph
7467 | 摘出 | 摘出 | 적출 | てきしゅつ | 적/てき · 출/しゅつ | picking out
9482 | 水素 | 水素 | 수소 | すいそ | 수/すい · 소/そ | hydrogen (H)
2614 | 前面 | 前面 | 전면 | ぜんめん | 전/ぜん · 면/めん | front part
7628 | 放尿 | 放尿 | 방뇨 | ほうにょう | 방/ほう · 뇨/にょう | urination
