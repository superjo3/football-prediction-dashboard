# 五大聯賽足球預測 Dashboard v2.1

## 開啟
解壓縮整個資料夾，雙擊 index.html。無需安裝套件或啟動伺服器，所有字型、程式與資料皆可離線使用。請保留資料夾結構。
也可直接開啟 dashboard-standalone.html；它是本次資料的單檔快照，後續更新後須重新產生。

## 收錄範圍
| 聯賽 | 逐場輪次 |
| --- | --- |
| 英超 | GW6–9 |
| 德甲 | GW5、6、7、8、9 |
| 西甲 | GW8 |
| 義甲 | GW6–8 |
| 法甲 | GW6–9 |

共17輪、161筆預測（其中9筆為恢復紀錄）、136筆比分與1筆中止賽事。其他已明示的早期R位及全輪摘要獨立收錄。來源未保存的市場、輪次、比分與正式R3均不補造。
保留較大的內文字體。首頁五聯賽統計、獨立聯賽頁、每輪詳細、研究與跨聯賽比較皆已接入。

## 正式來源與歷史保存
唯一來源為 R1_R2_Master.md。source/保留v55及v56完整快照；v1的既有預測、更新、賽果與檢討均原樣保留。此次不查外部賽果、不重新回測模型。
德甲GW9的11/05二次審計、義甲GW8的10/23盤口更新可在預測版本選單切換。賽前R3補充以獨立事件保存。更新不覆蓋原始方向或順位。

## 資料分層
- predictions.json：原始預測及順位。
- updates.json：盤前快照、賽前補充、版本排序修訂。
- results.json：正式比分或中止狀態。
- reviews.json：賽後檢討與修正建議。
- rank_summaries.json、market_reports.json：來源明示的R位／全輪摘要。
- historical_totals.json：來源較長期累計，獨立對照，不與網站計算值相加。
- reported_predictions.json：僅在結算段落追述的方向，不冒充原始賽前紀錄。
- research.json、cross_league.json、cross_seasons.json：研究摘要，Exact與Proxy分開。
- source_sections.json、audit_notes.json：原文及審計說明。
- rounds.json、manifest.json：輪次與來源索引。
- dashboard.json、data.js：頁面投影。data.js避免本機檔案fetch限制。
- integrity.json：逐筆雜湊，偵測意外改動；不是防惡意竄改系統。

## 統計口徑
缺資料顯示「—」，不當成0%。有完整逐場資料時依正式方向與比分計算；若Master明示更完整的單輪摘要，該輪使用摘要，並標示範圍，不能與部分明細重複相加。法甲GW6為典型例子：全輪摘要7/9，已保存兩場比分為1/2。
R位只計正式選場；候補R3不計。預設累計基準為原始版加賽前R3補充，修訂版本另於輪次頁比較。跨歷代版本合計不等於單一模型勝率。
西甲目前僅有GW8完整逐場單雙表；其他市場未保存賽前方向，不能補算。研究頁是來源封存摘要，非本次執行的新回測。

## 之後如何更新
先在各聯賽分析中封存新一輪至Master，再交由網站匯入；網站不會自動連線同步。可要求：「讀取最新Master，將新預測／賽果追加到Dashboard，保留舊版，重新核對三市場和R1/R2/R3。」
新Master必須另存新版本快照；不可覆蓋source/內舊檔。每次更新先備份整個資料夾。
Python 3輔助工具可追加既有輪次的結果或檢討：

    python3 tools/append_event.py results new_result.json
    python3 tools/append_event.py reviews new_review.json

事件必須有id、record_id、recorded_at、source（file/version/start_line/end_line）；結果另需match_id和score，檢討另需text。工具拒絕重複ID、已存在比分和變動過的歷史。
工具僅支援上述有限追加及非方向性盤前快照；新輪次、排序修訂、來源版本索引須由匯入程式明確擴充後驗證。不要直接手改舊JSON。
append_event後index.html會使用新data.js；單檔版需執行 tools/package_offline.py 重新產生。

tools/build.py是v1匯入器；tools/expand_v2.py是本次v1到v2遷移腳本。兩者禁止在有鎖的既有資料上覆寫；重建需要原v1資料作基準，不能對持續追加資料重跑。

## 驗證
    python3 tools/verify_v2.py
    node --check app.js

已核對來源雜湊、全部分層資料、逐輪三市場命中、正式／候補R3、版本順位及研究分季加總。瀏覽器已檢查首頁、德甲與義甲版本切換、西甲／法甲頁面、研究及跨聯賽頁。未做手機實機測試。
verify_v2.py為本版固定基準；日後新增資料須新增相應驗證。verify.py保留為v1基準，不適用v2。

## v2.1 德甲GW8補回
依Master v57追加RECOVERED紀錄，原預測10/30、結算11/03、恢復11/05。三市場為3/9、5/9、7/9；R1/R2/R3合計1/3、2/3、2/3。累計包含恢復紀錄，不冒充當時已凍結存檔。舊紀錄原樣保留。新版基準驗證使用tools/verify_v21.py。


## 我的單雙
每輪單雙旁可選單／雙與自己的R1／R2／R3；可只填部分場次。未填、待結算不算輸，腰斬排除；比分追加後自動計算全部自選與各順位命中率。首頁及「我的單雙」頁顯示累計。自選只存於目前瀏覽器localStorage，可匯出／匯入JSON備份；不跨裝置自動同步。已知開賽時間或已結算後禁止直接修改；缺開賽時間時以比分收錄為鎖定點。備份還原另有標示，個人紀錄與官方封存永遠分離。


## EPL 單雙雙版本（自 2026–27 GW11 起）

英超單雙自 GW11 起採 **Official**（沿用既有正式封存）與 **R90 Recovery Shadow**（Research／Shadow）兩條獨立模型線。雙方各記全輪、R1/R2/R3、賽前時間戳、OPEN/PRE-KICK、比分與命中率；PASS 排除，未實際執行顯示 `NOT_RUN`，不補造歷史。

- `data/epl_parity_dual_track.json` 為雙軌設定與未來 Shadow 賽前封存來源；`epl-parity-tracks.js` 是離線頁面讀取的產物。
- 修改 JSON 後使用 `python tools/build_epl_parity_dual.py --root .` 驗證並產生 JS，須同時提交兩檔。
- 最新雙軌狀態可在網站「英超單雙兩版本」頁查看（`#eplparity`）；Shadow 在取得真正賽前凍結預測前為 `NOT_RUN`，**不與 Official 統計合併**。
- 詳細規格與來源：`research/EPL_Parity_Dual_Track_Policy_20261109.md`。原 R90 Exact 權重尚未找到，歷史 73.7% 不等於新 Shadow 勝率。


## 五大聯賽賠率顯示／PRE-KICK 差異（2026-11-09）

所有聯賽輪次頁一致顯示 **每場 1X2、O/U2.5、亞洲讓球盤（AH）** 及賽前快照。主勝／和／客勝與大小球的「預測方向」若封存的比較價格 **嚴格大於 1.80**，以琥珀色標記，並於每輪獨立列表；等於 1.80 不觸發。**單雙沒有取得合法獨立賠率，不依機率換算價格。**

價源先保留 OPEN / OPENPROXY 原始身份，Bet365 首盤未核實時不能標為 Bet365 OPEN。PRE-KICK 只能由帶來源、莊家、截取時間、驗證旗標的獨立快照追加；不能用目前價冒充過去價。每個市場顯示預測方向的基準價 → PRE-KICK 價與算術差額，另可展開 1X2 三方向、大小球兩方向及 AH 讓球線差；不同莊家／混合比較盤不推定 Confirm/Against。缺價顯示 MISSING，尚未截取的未來 PRE-KICK 顯示 PENDING。

最新一輪資料覆蓋（封存初始市場比較價，非官方 Bet365 first tick）：

| 聯賽 | 輪次 | 1X2 | O/U2.5 | AH | 預測價 >1.80 | PRE-KICK |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| EPL | GW11 | 10/10 | 10/10 | 0/10 | 6 | PENDING |
| Bundesliga | GW10 | 9/9 | 9/9 | 9/9 | 3 | PENDING |
| LaLiga Research | GW13 | 10/10 | 10/10 | 0/10 | 6 | PENDING |
| Serie A Research | GW12 | 0/10 | 0/10 | 0/10 | 未知／缺賠率 | PENDING |
| Ligue 1 | GW11 | 0/9 | 0/9 | 0/9 | 未知／缺賠率 | PENDING |

西甲比較價取自原研究 Package 的 `matches[].market_1x2` 與 `market_ou25`，不是新查詢的官方初盤。主資料完整維持在 `data/packages/`；未來 PRE-KICK 獨立追加到 `data/market_prekick_snapshots.json` 並同步產生 `market-prekick.js`，不得改寫原賽前 Record。新增測試：`node tools/test_five_league_odds_ui_20261109.js`。


## EPL 固定單雙雙軌 V1（2026-11-12）

英超 2026–27 單雙 A（GW11 R90-style MARKETPROXY 代理）＋B（R90 Math5-Q Shadow）**固定推論引擎**位於 `tools/epl_fixed_runner_v1/`，包含實際 `.joblib` 權重、固定先驗、GW11 CSV 輸入、完整基準 CSV 與測試。每次 GitHub push 都由 `.github/workflows/verify-epl-fixed-runner.yml` 自動驗證 10 個反後視／可重播測試，以及原封存 GW11 CSV 完全相同的 SHA-256。模型不會因前端 Dashboard 更新而重新訓練，也沒有重寫原始 Official Record。真實 GW12 等輪次仍須有可稽核的賽前資料來源；本執行器**不**是舊 R90 Exact 的重建。完整可攜歷史／推論封存 ZIP 另存於 ChatGPT Library `/R1_R2 Master/EPL_Fixed_Runner_V1_20261112/`。


## 強制更新驗收：五大聯賽高賠率標示（2026-11-26）
每次賽前同步（包含新輪次 overlay、各聯賽輪次頁、五大聯賽最新總覽）必須保留：
1. 每場 1X2 / OU2.5 所選方向直接顯示封存價格；嚴格 >1.80 用既有琥珀底及標籤。等於 1.80 不觸發，門檻沿用原規格。
2. 每輪獨立列出所有符合門檻的預測（不只 R1/R2/R3），最新總覽亦列出各聯賽清單；精選 R 位同樣顯示價格與標記。
3. 逐場 1X2、OU2.5、AH 保留原始比較價；欠缺價格標 MISSING、PRE-KICK 尚未擷取標 PENDING，不推算單雙賠率、不回填終盤、不將混合盤口冒稱 Bet365。
4. 發布前逐聯賽驗證：所選方向的有效價格數、>1.80 筆數、畫面高亮數、獨立清單筆數須一致；不通過不得宣布同步完成。保存原始封存，禁止改預測或重新訓練。
5. 最新輪次 JS 使用共用 marketCell / highOddsSummary，切勿再用普通 cell 取代 1X2 / OU2.5。更新後更新 index.html 的 cache key；執行 `node tools/test_latest_high_odds.js`。


## 強制更新驗收：每條單雙預測線 R1／R2／R3（2026-11-26）
每個聯賽的每條已產生有效單雙方向的模型、研究版、敏感度研究都須有各自 R1/R2/R3，不能漏列。排序輸入缺失時先嘗試復原；仍缺則明確追加獨立、固定可重跑的替代排序研究（不可冒充原模型 Exact 或正式順位）。共振只選合規場次，不足3場須清楚標示缺額，不能把分歧場強行納入。賽前封存、固定排序與 tie-break、原始模型分開結算；不得使用賽果補造排名。GW11德甲補充紀錄：`data/packages/BUNDESLIGA_GW11_20261126_R123_RANK_ADDENDUM.json`；7線各3個順位，正式原始PASS保留在原始紀錄，補充順位不計正式累計。


## 德甲單雙高勝率精選固定專區（2026-11-27）
每輪必須列出 ULTRA S4（24/26）、PLUS 至少兩條（35/40）、Sparse S6（39/48），另保留 S1（27/32）和原 Phase30 P17×P18 組內多數（35/45）。歷史探索與前推分開，原R1/R2合格才保留，R3不適用；不得以補充順位或缺值代理冒充原模型。NOT_RUN 不等於 PASS；確認KEEP=0且未執行時合格數未知，不計命中分母。每輪追加獨立紀錄，不覆寫舊紀錄；更新最新輪次共用 sparseTierRecords 並核對逐場、順位、賽果、前推統計與高賠率標示。GW11來源 `data/packages/BUNDESLIGA_GW11_20261127_SPARSE_TIERS.json`。


## 返還投注比分追蹤（PROMO-SCORE-ANOMALY-V1）

左側研究選單「返還投注比分追蹤」 (`#promo-score`) 獨立保存使用者報告的活動指定場次，與正式預測、自選單雙的命中率分開。來源為歷史單場對話、使用者回報及可核對的賽事官方來源；活動條款尚未向博彩網站核實。

- `promo-score-data.js` 為可追加的獨立紀錄；`promo-score-view.js` 渲染比分、原主推、其他候選、狀態、日期、來源及樣本統計。
- 新增場次使用唯一 ID，保留 `reportedOn`、主客隊、當地比賽日期、原始賽前比分與回報證據；不可在賽果公布後補造賽前比分。追回舊資料須保留其來源與回顧標記。
- 賽後追加 90 分鐘比分及官方來源；若英超賽果已出現在 verified results ledger，頁面只在同季、同輪、同主客隊且唯一已核實 FT 時顯示其比分。超級盃延長賽及十二碼不混入 90 分鐘正比。
- 只有已記錄主推且有已確認比分的 SCORE 場次計入主推命中率，其他候選另列。正比市場或活動對應待確認者獨立顯示，不計入樣本；原樣保留未知值。小樣本不能證明網站預知賽果或提供未來命中優勢。
- 本頁維護不必重跑模型或覆寫舊聯賽封存。測試：`node tools/test_promo_score.js`。
