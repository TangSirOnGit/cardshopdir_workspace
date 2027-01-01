# Google Trends + Google Ads 实测调研总结（2027-01-01）

- **数据来源**：DataForSEO Google Trends Explore Live（11 次调用，`location_code=2840` US / Web Search，`\$0.1210`）+ Google Ads Search Volume Live（1 次调用，71 词，`\$0.0900`）。
- **总成本**：**`\$0.2110`**（`errors=0`）。
- **原始归档**：
  - [dataforseo_trends_batches.json](./dataforseo_trends_batches.json)
  - [dataforseo_google_ads_volume.json](./dataforseo_google_ads_volume.json)
- **交叉对比口径**：GSC `2026-12-05 → 2027-01-01`（28d，`5,300` 点击 / `1,193,878` 曝光）与 `2026-10-04 → 2027-01-01`（90d，`12,420` 点击 / `2,770,335` 曝光）。

> **重要口径提醒**：Google Ads 对部分近义词会返回**聚合簇估算值**（月搜索量与 CPC 完全相同），**不可直接相加**：
> - `card shops near me` / `card shop near me` / `card stores near me` / `card store near me` → 均为 `823,000`/月、`\$0.60`
> - `trading card shops near me` / `trading card stores near me` / `card trade shop near me` → 均为 `165,000`/月、`\$0.56`
> - `tcg stores near me` / `tcg shops near me` → 均为 `74,000`/月、`\$0.51`
> - `where to sell sports cards near me` / `where to sell baseball cards near me` → 均为 `4,400`/月、`\$2.83`

---

## 1. 核心 `near me` 需求与长期趋势（5y Trends + Google Ads）

| 关键词 | Google Ads 月搜索量 | CPC | 竞争度 | 5y Trends 均值 | 5y YoY（近 52w vs 前 52w） | 季节性高峰 |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **`card shops near me`**（同簇：`card shop/stores/store near me`） | **`823,000`** | `\$0.60` | LOW (25) | `48.07` | **`+35.6%`** | Trends: **M06–M08**（2026-12-20 单周创新高 `100`）｜Ads: `2026-08` (`1,000,000`) |
| **`pokemon cards near me`** | **`368,000`** | `\$0.44` | HIGH (100) | `33.00` | **`+43.6%`** | Trends: **M12 / M03 / M05**（2026-12-20 达 `100`）｜Ads: `2026-06` (`450,000`) |
| `game stores near me` | `301,000` | `\$0.68` | LOW (30) | — | — | Ads: `2025-12` (`368,000`) |
| **`trading card shops near me`**（同簇：`stores` / `card trade shop`） | **`165,000`** | `\$0.56` | LOW (32) | `5.80` | `+10.7%` | Trends: **M12 / M07 / M06**｜Ads: `2026-08` (`201,000`) |
| **`sports card shops near me`** | **`165,000`** | `\$0.72` | MEDIUM (34) | `7.89` | **`+27.0%`** | Trends: **M07 / M06 / M08**｜Ads: `2026-08` (`201,000`) |
| **`pokemon card shops near me`** | **`110,000`** | `\$0.59` | MEDIUM (55) | `5.64` | **`+25.2%`** | Trends: **M08 / M03 / M05**｜Ads: `2026-08` (`135,000`) |
| **`tcg stores near me`**（同簇：`tcg shops near me`） | **`74,000`** | `\$0.51` | LOW (30) | `1.61` | **`+73.8%`** | Trends: **M08 / M11 / M07**｜Ads: `2026-09` (`110,000`) |
| `baseball card shops near me` | `40,500` | `\$0.99` | MEDIUM (41) | `18.39`* | `+20.5%`* | Trends: **M07 / M06 / M12**（*`baseball card shop` 口径） |
| `magic the gathering stores near me` | `33,100` | `\$0.55` | LOW (33) | `7.32`* | `+35.5%`* | Trends: **M06 / M07 / M12**（*`magic the gathering store` 口径） |
| `mtg card shops near me` | `8,100` | `\$0.57` | LOW (32) | — | — | Ads: `2026-08` (`12,100`) |
| `local card shops` | `6,600` | `\$0.70` | LOW (30) | — | — | Ads: `2026-08` (`8,100`) |
| `yugioh card shops near me` | `5,400` | `\$0.57` | MEDIUM (49) | `2.72`* | `+58.1%`* | Trends: **M01 / M02 / M10**（*`yugioh card shop` 口径） |
| `football card shops near me` | `3,600` | `\$1.09` | HIGH (81) | — | — | Ads: `2026-03` (`4,400`) |
| `basketball card shops near me` | `1,300` | `\$1.34` | MEDIUM (56) | — | — | Ads: `2026-08` (`1,600`) |

**关键结论**：
- 全赛道处于**强扩张周期**（5y YoY 全部为正，`+20.5%` ~ `+73.8%`），`card shops near me` 与 `pokemon cards near me` 均在 **2026-12-20** 触及 5 年峰值 `100`。
- **双旺季规律**：全年最高峰在 **6–8 月暑期（M06–M08）**，第二高峰在 **11–12 月假日季（M11–M12）**。因此 Q1–Q2（1–5 月）正是内容布局、新页面索引与 CTR 优化的黄金窗口，用来吃透 2027 暑期大旺季。
- **GSC 交叉对比**：CardShopDir 在 `card shops near me`（28d `68,489` 曝光，pos `6.47`，CTR仅 **`0.30%`**）已稳定进首页中后段，但 `/near-me` 落地页仅 `641` 曝光（pos `15.89`），主流量仍分散在各州/城市页，**提升首页/目录 Title 与 `/near-me` 承接权重**仍是第一杠杆。

---

## 2. 高商业意图池：Sell / Buy / Grading / Card Shows（全场最高 CPC + 低竞争！）

| 关键词 | Google Ads 月搜索量 | CPC | 竞争度 | 5y Trends YoY | 站点现状 / 建议 |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **`card shows near me`** | **`110,000`** | **`\$2.03`** | **LOW (2)** | — | **全场最大未被开发的蓝海**（竞争度仅 `2`，Rising 含 `pokemon card shows near me +1,700%`） |
| **`sports card shows near me`** | **`18,100`** | **`\$2.76`** | **LOW (3)** | — | 可与 `card shows` 合并规划 `/shows` 目录或州级展会指南 |
| **`where to sell pokemon cards near me`** | **`8,100`** | **`\$3.03`** | **LOW (21)** | **`+55.1%`** | `scripts/publish-sell-guides.ts` 已有稿件，**但 GSC 28d 未见索引曝光**，需核查是否已 `--apply` 发布上线 |
| **`psa grading near me`** | **`5,400`** | **`\$2.20`** | **LOW (5)** | **`+18.0%`** | 当前无专属页面/指南；GSC 28d 已有 `39` 曝光（pos `9.92`） |
| **`where to sell sports cards near me`**（同簇：`baseball`） | **`4,400`** | **`\$2.83`** | MEDIUM (35) | **`+88.3%`** | 高速增长 + 高 CPC；`sell sports cards near me` 5y YoY 也达 `+50.8%` |
| **`card grading near me`** | **`2,900`** | **`\$2.82`** | **LOW (21)** | **`+26.7%`** | GSC 28d 已有 `105` 曝光（pos `11.49`，0 点击）——极近首页！ |
| **`who buys pokemon cards near me`** | **`2,900`** | **`\$2.77`** | **LOW (24)** | — | 与 sell 指南与未来 `buys_cards` 标签直接对应 |
| **`who buys sports cards near me`** | **`2,400`** | **`\$2.65`** | **LOW (18)** | — | 同上 |
| `pokemon tournaments near me` | `1,900` | `\$2.52` | LOW (2) | — | 高 CPC、极低竞争 |
| `friday night magic near me` | `880` | `\$1.62` | LOW (5) | — | 赛事/线下活动长尾 |
| `where to sell magic cards near me` | `720` | **`\$3.08`** | LOW (18) | — | GSC 28d `sell magic cards near me` 已有 `150` 曝光（pos `26.95`） |
| `where to sell yugioh cards near me` | `720` | `\$2.08` | LOW (19) | — | 同上，优先确认卖卡指南上线并强内链 |
| `where to sell trading cards near me` | `590` | **`\$3.43`** | MEDIUM (36) | **`+783.3%`** | 全场最高 CPC（*Trends 基数小 `0.3 → 3.1`*） |
| `sports card appraisal near me` | `320` | **`\$2.56`** | MEDIUM (38) | — | 可并入卖卡/评级指南 H2 小节 |
| `card shops near me that buy pokemon cards` | `320` | `\$1.36` | LOW (22) | — | GSC 28d `40` 曝光（pos `9.68`） |
| `psa drop off near me` | `210` | — | LOW (0) | — | 可并入评级指南小节 |

> **核心判断**：**Sell（卖卡）、Grading（评级）、Card Shows（展会）** 这三类词的 CPC 是普通 `card shops near me`（`\$0.60`）的 **3.4–5.7 倍**，竞争度极低（多数 `LOW 2–24`），且对站内 **eBay / PSA / 店铺广告位** 的转化价值最高。

---

## 3. 新兴 TCG 品类雷达（12m Trends + Ads + GSC 对比）

### 3.1 分批归一化热度对比（`past_12_months`）

- **Batch 3（5 款中大新兴 TCG 同框对比）**：
  - `one piece card game`：avg **`45.88`**（max `98`, 2026-06）｜H2/H1 `-40.8%`｜Ads `near me`: `480`/月
  - `disney lorcana`：avg **`34.00`**（max `100`, 2026-07）｜H2/H1 `-18.3%`｜Ads `near me`: **`1,900`/月**
  - `star wars unlimited`：avg **`28.40`**（max `47`, 2026-07）｜H2/H1 `-12.6%`｜Ads `near me`: `390`/月
  - `riftbound tcg`：avg **`15.38`**（max `25`, 2026-08）｜H2/H1 `-10.0%`｜Ads `near me`: **`2,900`/月**（peak `2026-08`: **`6,600`**!）
  - `union arena tcg`：avg **`3.67`**（max `7`, 2026-02）｜H2/H1 `-14.6%`｜Ads `near me`: `390`/月
- **Batch 4（第二梯队 + 新入榜黑马对比）**：
  - `weiss schwarz`：avg **`28.67`**（max `100`, 2026-06）｜Ads `near me`: `320`/月
  - **`gundam card game`（站点暂未收录）**：avg **`12.46`**（max `31`, 2026-07）｜Ads `near me`: **`260`/月**（peak `2026-08`: `390`）
  - `digimon card game`：avg `5.21`｜Ads `near me`: `30`/月
  - `sorcery contested realm`（暂未收录）：avg `3.63`｜H2/H1 `-35.7%`
  - `flesh and blood tcg`：avg `2.42`｜Ads `near me`: `140`/月
- **Batch 5（锚定 `pokemon tcg`）**：
  - `pokemon tcg`：avg `64.60`｜`riftbound`（无 `tcg` 后缀）：avg **`53.00`**（H2/H1 **`+46.3%`**，max `100` in 2026-08）｜`one piece card game`：`7.10`｜`gundam card game`：`1.98`｜`hololive card game`：**`0.02`**（北美几乎无量，**暂不做**）。

> **口径注意**：`riftbound` 不带 `tcg` 后缀可能含少量非卡牌讨论，但 `riftbound near me`（`2,900`/月）与 `riftbound booster box`（`12,100`/月，**H2/H1 `+16.2%`**）已充分证明它是当前**最强增长的新兴 TCG**。

### 3.2 GSC 交叉发现

1. **`/directory/games/riftbound` 已成全站曝光最高的游戏总页**（28d `1,177` 曝光 / `7` 点击，pos `11.12`），但需清理 `/directory/wy/games/riftbound`（`3,132` 曝光 / `0` 点击）的非卡牌污染。
2. **`/directory/games/union-arena` 及其州×游戏页是全场 CTR 之王**：总页 CTR `1.96%`（90d 曾达 `2.88%`），`FL/MI/IN/CA/TX` 州×游戏页 CTR 高达 **`4.6%–18.5%`**。
3. **`/directory/games/one-piece` 缺失异常**：州级 `/directory/{state}/games/one-piece` 有点击和曝光，但全国 `/directory/games/one-piece` 在 GSC 28d 未进入展示列表——需立即排查是否被 canonical / 索引 / 权重问题压制。
4. **`gundam card game` 值得评估新增第 16 个游戏品类**：体量（`260`/月，`12.46` Trends）远超站点已有的 `digimon`（`30`/月）和 `flesh-and-blood`（`140`/月），接近 `weiss-schwarz`（`320`/月）。先统计数据库 `shops` 中有多少门店文本提及 Gundam 再决定是否建页。

---

## 4. 联盟变现关键词验证（eBay + Amazon）

| 关键词 | 所属伙伴方向 | Google Ads 月搜索量 | CPC | 12m Trends H2/H1 | 高峰期 |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **`pokemon booster box`** | eBay 封盒 | **`74,000`** | `\$0.83` | `-38.4%` | Ads: `2026-11` (`90,500`) |
| **`psa graded pokemon cards`** | **eBay 评级卡** | **`33,100`** | **`\$2.09`** | — | Ads: `2026-01` (`60,500`) |
| **`one piece booster box`** | eBay 封盒 | **`22,200`** | `\$0.67` | `-55.3%` | Ads: `2026-01` (`33,100`) |
| **`penny sleeves`** | Amazon 耗材 | **`18,100`** | `\$0.63` | — | Ads: `2026-11` (`22,200`) |
| **`riftbound booster box`** | eBay 封盒 | **`12,100`** | **`\$1.08`** | **`+16.2%`** | Trends: `2026-08` |
| `trading card binder` | Amazon 耗材 | `9,900` | `\$0.69` | `-28.3%` | Ads: `2026-11` (`14,800`) |
| **`mtg collector booster`** | eBay 封盒 | — | — | **`+26.9%`** | Trends: `2026-08` |
| **`magnetic card holder`** | Amazon 耗材 | `5,400` | **`\$1.36`** | `-62.8%` | Ads: `2026-11` (`6,600`) |
| `card toploaders` | Amazon 耗材 | `4,400` | `\$0.93` | `-33.5%` | Ads: `2026-11` (`5,400`) |
| `disney lorcana booster box` | eBay 封盒 | `1,600` | `\$0.52` | — | Ads: `2026-07` (`5,400`) |
| `sports card hobby box` | eBay 封盒 | `1,300` | `\$0.99` | `-32.0%` | Ads: `2026-11` (`1,900`) |
| `union arena booster box` | eBay 封盒 | `1,300` | `\$0.80` | — | Ads: `2026-09` (`1,600`) |
| `psa graded sports cards` | eBay 评级卡 | `720` | **`\$1.95`** | — | Ads: `2026-02` (`1,600`) |
| `graded card storage case` | Amazon 耗材 | `110` | `\$1.34` | `-63.4%` | Ads: `2026-11` (`140`) |

**联盟策略启示**：
- **`psa graded pokemon cards`（`33,100`/月，`\$2.09` CPC）** 是极强的 eBay 客单价抓手（当前 `lib/affiliate.ts` 的 `pokemon` 主预设仅推 `booster box`，可在 Pokémon / 评级相关页面强化 **PSA Graded Pokémon** 入口）。
- **1 月季节性窗口**：`psa graded pokemon cards`、`one piece booster box` 与 `psa graded sports cards` 的历史 Ads 峰值均出现在 **1–2 月（Q1）**，当前正好踩中旺季。
- **增长中的封盒词**：`mtg collector booster`（`+26.9%`）与 `riftbound booster box`（`+16.2%`）处于上升通道，值得在 MTG / Riftbound 专区优先置顶。

---

## 5. 上升话题 / 城市基准 / 州级人均需求

- **`card shops near me` 上升关联词（5y Rising）**：
  - `pokemon 151` (`+21,500%`)、`one piece cards near me` (`+19,050%`)、`pokemon vending machine near me` (`+15,150%`!)、`prismatic evolution` (`+8,350%`)、`30th anniversary pokemon` (`+5,900%`)、`pokemon card shows near me` (`+1,700%`)。
  - 上升话题：`Pokémon`、`GameStop`、`TCGplayer`、`Disney Lorcana`、`Topps`、`Vending`。
  - **额外选题信号**：`pokemon vending machine near me`（`+15,150%`）是爆发性新需求，可在 Pokémon 指南或 FAQ 中自然覆盖"本地店 vs 自动售卡机"。
- **重点城市搜索量基准（Google Ads）**：
  - `card shops in las vegas` **`3,600`/月**（`\$0.70`）｜`chicago` `1,900`｜`nyc` `1,900`｜`houston` `1,600`｜`dallas` `1,300`｜`phoenix` `1,000`｜`los angeles` `720`｜`miami` `720`（`\$1.40` CPC）。
  - 注意：`las vegas`（3,600/月）在 GSC 28d 排 `11.37`（`2,307` 曝光 / 仅 `4` 点击），`phoenix` 排 `13.17`（`8,444` 曝光 / `12` 点击），都是极高回报的城市页优化靶标。
- **5y 州级人均热度 Top 15（`card shops near me`）**：
  - **Ohio (100)**、**Michigan (93)**、**Indiana (84)**、Rhode Island (83)、Minnesota (82)、**Wisconsin (82)**、West Virginia (82)、**Missouri (80)**、**Tennessee (77)**、**Illinois (74)**、Kentucky (74)、**Pennsylvania (73)**、**Arizona (72)**、Washington (72)、Oregon (72)。
  - 美国中西部（OH/MI/IN/WI/IL/MO/MN）是绝对高密度热情区，与站点 GSC 28d 主力贡献州高度吻合。
