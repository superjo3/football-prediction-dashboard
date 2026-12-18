'use strict';
/* Canonical append-only promo-score research records. */
window.PROMO_SCORE_CASES = {
  "schema": "PROMO_SCORE_ANOMALY_V1",
  "updated_on": "2026-12-18",
  "timezone": "Asia/Taipei",
  "description": "使用者報告的網站返還投注場次與原始主推比分；不作投注建議，不推定活動能預知比分。",
  "cases": [
    {
      "id": "PROMO-SCORE-ANOMALY-V1-001",
      "competition": "英超 GW15",
      "league": "EPL",
      "season": "2026-27",
      "gw": 15,
      "home": "曼城",
      "away": "切爾西",
      "homeKey": "Manchester City",
      "awayKey": "Chelsea",
      "matchDate": "2026-12-12",
      "kickoffUtc": "2026-12-12T17:30:00Z",
      "reportedOn": "2026-12-12",
      "evidence": "使用者於12/12明確要求記住此活動場次。",
      "promoScope": "SCORE",
      "primaryPrediction": [
        2,
        1
      ],
      "predictionProvenance": "歷史對話追回的賽前主推；非本次重跑",
      "otherPredictions": null,
      "result90": [
        3,
        3
      ],
      "resultSource": "https://www.mancity.com/news/mens/manchester-city-v-chelsea-match-report-12-december-2026-63932691",
      "note": "主推比分未中。原促銷網站賠率及返還細則未取得。"
    },
    {
      "id": "PROMO-SCORE-ANOMALY-V1-002",
      "competition": "英超 GW12",
      "league": "EPL",
      "season": "2026-27",
      "gw": 12,
      "home": "阿仙那",
      "away": "曼城",
      "homeKey": "Arsenal",
      "awayKey": "Manchester City",
      "matchDate": "2026-11-29",
      "kickoffUtc": null,
      "reportedOn": "2026-12-12",
      "evidence": "12/12回顧列出此場後，使用者說這些是網站挑選的正比未中返還場次；事後集體確認。",
      "promoScope": "SCORE",
      "primaryPrediction": [
        2,
        1
      ],
      "predictionProvenance": "歷史對話回顧追回，未重新預測",
      "otherPredictions": null,
      "result90": [
        2,
        2
      ],
      "resultSource": "https://www.premierleague.com/en/match/2645305/ensenal-vs-manchester-city/commentary",
      "note": "主推未中，實際為平局。"
    },
    {
      "id": "PROMO-SCORE-ANOMALY-V1-003",
      "competition": "法甲 GW12",
      "league": "LIGUE1",
      "season": "2026-27",
      "gw": 12,
      "home": "吐魯茲",
      "away": "雷恩",
      "homeKey": "Toulouse",
      "awayKey": "Rennes",
      "matchDate": "2026-11-29",
      "kickoffUtc": null,
      "reportedOn": "2026-12-12",
      "evidence": "12/12回顧列出此場後，使用者說這些是網站挑選的正比未中返還場次；事後集體確認。",
      "promoScope": "SCORE",
      "primaryPrediction": [
        2,
        1
      ],
      "predictionProvenance": "11/29歷史賽前分析追回",
      "otherPredictions": [
        [
          1,
          1
        ],
        [
          2,
          0
        ],
        [
          3,
          2
        ]
      ],
      "result90": [
        3,
        2
      ],
      "resultSource": "https://www.staderennais.com/matchs/2026-11-29-toulouse-vs-rennes",
      "note": "主推未中；3–2曾列為冷門候選，不能算主推命中，也不能說完全沒預測到。"
    },
    {
      "id": "PROMO-SCORE-ANOMALY-V1-004",
      "competition": "英超 GW14",
      "league": "EPL",
      "season": "2026-27",
      "gw": 14,
      "home": "切爾西",
      "away": "利物浦",
      "homeKey": "Chelsea",
      "awayKey": "Liverpool",
      "matchDate": "2026-12-05",
      "kickoffUtc": "2026-12-05T12:30:00Z",
      "reportedOn": "2026-12-12",
      "evidence": "12/12回顧列出此場後，使用者說這些是網站挑選的正比未中返還場次；事後集體確認。",
      "promoScope": "SCORE",
      "primaryPrediction": [
        1,
        2
      ],
      "predictionProvenance": "12/08歷史賽後對照追回原主推",
      "otherPredictions": [
        [
          3,
          2
        ],
        [
          2,
          0
        ]
      ],
      "result90": [
        3,
        0
      ],
      "resultSource": "https://www.chelseafc.com/en/news/article/match-report-chelsea-3-0-liverpool",
      "note": "主推與已追回爆冷候選皆未中。"
    },
    {
      "id": "PROMO-SCORE-ANOMALY-V1-005",
      "competition": "英超 GW16",
      "league": "EPL",
      "season": "2026-27",
      "gw": 16,
      "home": "阿仙那",
      "away": "曼聯",
      "homeKey": "Arsenal",
      "awayKey": "Manchester United",
      "matchDate": "2026-12-20",
      "kickoffUtc": "2026-12-20T16:30:00Z",
      "reportedOn": "2026-12-18",
      "evidence": "使用者於12/18列入網站返還投注場次。",
      "promoScope": "SCORE",
      "primaryPrediction": null,
      "predictionProvenance": null,
      "otherPredictions": null,
      "result90": null,
      "fixtureSource": "https://www.manutd.com/en/matches/mens-team/arsenal-fc-v-manchester-united-premier-league-20261220",
      "note": "待補單場賽前正比分；原 GW16 A/B R1 同向單、共用勝平負與大小球不等於正比預測。"
    },
    {
      "id": "PROMO-SCORE-ANOMALY-V1-006",
      "competition": "義大利超級盃",
      "league": "SUPERCOPPA",
      "season": "2026-27",
      "gw": null,
      "home": "國際米蘭",
      "away": "拉齊奧",
      "homeKey": "Inter",
      "awayKey": "Lazio",
      "matchDate": "2026-12-22",
      "kickoffUtc": "2026-12-22T20:00:00Z",
      "reportedOn": "2026-12-18",
      "evidence": "使用者於12/18列入網站返還投注場次。",
      "promoScope": "SCORE",
      "primaryPrediction": null,
      "predictionProvenance": null,
      "otherPredictions": null,
      "result90": null,
      "fixtureSource": "https://www.inter.it/en/news/tickets-supercoppa-inter-lazio-san-siro-2026-27",
      "note": "待補單場賽前正比分；90分鐘比分與延長賽、十二碼結果分開。活動結算規則尚未核實。"
    },
    {
      "id": "PROMO-OTHER-001",
      "competition": "歐國聯（候選對應）",
      "league": "NATIONS_LEAGUE",
      "season": "2026-27",
      "gw": null,
      "home": "英格蘭",
      "away": "西班牙",
      "homeKey": "England",
      "awayKey": "Spain",
      "matchDate": "2026-09-26",
      "kickoffUtc": "2026-09-26T18:45:00Z",
      "reportedOn": "2026-09-27",
      "evidence": "歷史對話記載指定對戰、預測未中最高返還100元；正比市場及確切賽事場次對應待確認。",
      "promoScope": "UNCONFIRMED",
      "primaryPrediction": null,
      "predictionProvenance": null,
      "otherPredictions": null,
      "result90": [
        2,
        3
      ],
      "resultSource": "https://www.englandfootball.com/england/mens-senior-team/fixtures-results/2026-27/nations-league/england-spain-uefa-nations-league-saturday-26-september-2026-match-centre",
      "note": "賽果已核對，但與活動對應及正比市場未確認；不計入正比樣本。"
    }
  ]
};
