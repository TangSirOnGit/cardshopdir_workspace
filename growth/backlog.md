# SEO、数据质量与商业化优化 Backlog

本文件记录 `CardShopDir.com` 的高杠杆优化事项，结合 GSC（7d/28d/90d）、Umami（24h/7d/30d/90d）与 DataForSEO（Google Trends + Google Ads）数据按优先级排序。

**状态图例**：`待开始` · `进行中` · `已阻塞` · `已完成`

---

## 待办列表

| ID | 优先级 | 状态 | 优化项 | 数据依据 | 验收标准 |
| :---: | :---: | :---: | :--- | :--- | :--- |
| **`OPT-01`** | P0 | 进行中 | 清理非卡牌噪声店铺污染（已对 18 家新增 `noindex`；Riverton WY 已不在库内） | 11 Dunham's、3 Military Exchange、2 GSC 离群店、1 Game X Change、1 Ranch Supply 已设 `should_index=false` | 清 CF 缓存后观察 14–28 天废曝光下降 |
| **`OPT-02`** | P0 | 进行中 | 发布 4 篇卖卡指南（`publish-sell-guides.ts`） | Google Ads `sell` 词 CPC **`\$2.08–\$3.43`**、LOW 18–36；生产库已从 `21 → 25` 篇 | 清 CF 缓存 + 提交 IndexNow + 14 天内 GSC 出词 |
| **`OPT-03`** | P0 | 进行中 | 元描述刷新（`7,588` 条）+ 第二批 5 店 override + `one-piece` 总页诊断 | `one-piece` 总页已 `Submitted and indexed`（320 店/193 indexed），系被州页与官方店蚕食；meta 已全面刷新 | 清 CF 缓存后观察 28 天 `/shop/` CTR 变化 |
| **`OPT-04`** | P1 | 进行中 | **`/shows`（20 场头部卡展）+ `/grading`（37 店动态页）+ 2 篇配套指南已就绪**（代码待部署，指南已入库） | `card shows near me` **`110K`/月 `$2.03` LOW(2)**；`psa/card grading` **`8.3K`/月 `$2.20–$2.82` LOW(5–21)** | 部署上线 + 清 CF 缓存 + 提 IndexNow，14–28 天观察收录与点击 |
| **`OPT-05`** | P1 | 进行中 | 联盟位升级（代码已完成待部署）+ Umami 属性归因已打通；待验证 **Gundam Card Game** | 实测 30d 联盟 `eBay 273 / Amazon 1`、`sidebar 147 / banner 127`；IP 定位命中率首页 `95.6%` / near-me `100%` | 部署后 30d `affiliate_click` / UV 从 **`2.98%`** 提升至 ≥`3.5%` |
| **`OPT-06`** | P1 | 待开始 | 优化高曝光城市页（Las Vegas / Phoenix / Chicago / Houston / Dallas）+ `/directory/games/pokemon` & `sports` | `phoenix` 8.4K 曝光 pos 13.17；`las vegas` 3.6K/月 pos 11.37；`pokemon` 游戏页仅 107 曝光 pos 27.2 | 重点城市页进前 8，CTR 由 `0.14%–0.28%` 提升至 ≥`0.6%` |
| **`OPT-07`** | P1 | 待开始 | 评估新增 **Gundam Card Game** 为第 16 个游戏品类 | Trends avg `12.46`（远高于 Digimon `5.21` / FAB `2.42`）；Ads `260`/月 | 统计 DB 提及 Gundam 门店数；若 ≥20 家则加入 `seed-games.ts` 与目录页 |
| **`OPT-08`** | P2 | 待开始 | 在 Pokémon 指南/FAQ 覆盖 Rising 词（`pokemon vending machine near me`、`30th anniversary`、`prismatic evolution`） | 5y Rising 飙升 `+5,900% ~ +15,150%` | 更新 `/blog/pokemon-card-shops-near-me-guide` 与游戏页 FAQ |
| **`OPT-09`** | P2 | 待开始 | 规划 `buys_cards` 字段与收购专题页（衔接 `SEO_GSC_LONGTAIL_PLAN.md` P1-4） | `who buys pokemon/sports cards near me` 合计 `5.3K`/月 **`\$2.65–\$2.77` CPC** | 从门店描述提取 + 店主认领采集达标后上专题页 |
| **`OPT-10`** | P2 | 待开始 | 评估城市×游戏组合页（仅 `≥3` 家店阈值，如 Union Arena / Sports） | `state_game` CTR `0.65%` 全站最高，Union Arena 州页 `4.6%–18.5%` | 先验证高价值城市×热门游戏（≥3 家店）试点 |
| **`OPT-11`** | P2 | 待开始 | 拆分 Umami `located` 属性上报 / 检查 `/directory/mo/st.-louis` slug 点号问题 | 现有 API 难直接看 IP 定位命中率；`st.-louis` 已有 2.5K 曝光 | 记录规划；`st.-louis` 若改 slug 须 301 + IndexNow |
| **`OPT-12`** | P2 | 待开始 | 推进 UGC 评价系统（`shop_reviews` 已有表）与 `Review` 结构化数据 | 28d `reviews/hours/legit` 查询达 `50.6K` 曝光 | 支持登录提交 + 后台审核 + Turnstile 防垃圾 |

---

## 详细条目要点

### `OPT-01` [P0] [进行中] — 清理非卡牌噪声污染（已处理 18 家）
- DB 实查确认：**Riverton WY**（`games-of-chance-riverton-wy` 等）目前已不在生产库中，GSC 28d 出现的 `34K` 废曝光属于历史缓存衰减尾量。
- 已扩展 `cardshopdir/scripts/noindex-non-card-shops.ts`（新增 Farm/Ranch/Hardware Supply、Disc Traders、Gambling/Casino/Dispensary 规则与 2 个 GSC 离群店），执行 `--apply` 将 **18 家**明确非卡牌店设为 `should_index = false`（刻意保留有真实点击的 `Go! Toys & Games`）。

### `OPT-02` [P0] [进行中] — 4 篇卖卡指南已发布
- DB 实查确认此前 `posts` 表仅 21 篇（无任何卖卡指南），且 GSC URL Inspection 返回 `URL is unknown to Google`。
- 已执行 `scripts/publish-sell-guides.ts --apply`，成功入库 4 篇高 CPC（`\$2.08–\$3.43`）指南；需清理 Cloudflare HTML 缓存并提交 IndexNow / GSC 请求索引。

### `OPT-03` [P0] [进行中] — 元描述刷新与 `one-piece` 诊断
- 已执行 `update-seo-second-batch.ts --apply`（5 家重点店），并将这 5 家加入跳过保护列表（共跳过 31 家手写店）。
- 已将 `regenerate-shop-meta-descriptions.ts` 改造为 200 条/批批量写入并完成 `--apply`，刷新全库 **7,588 家**店铺的 `meta_description`（清除大量抓取评论与 `&#x27;` 实体）。
- **`/directory/games/one-piece` 诊断结论**：URL Inspection 显示 **`Submitted and indexed`**（DB 有 320 家店 / 193 家已索引 / 45 州），并不是索引故障，而是查询被 `/directory/{state}/games/one-piece` 与多家 `One Piece Card Game Official Shop` 详情页分流蚕食。后续需加强首页/高权重页指向 `/directory/games/one-piece` 的精确锚文本内链。

### `OPT-04` [P1] [待开始] — Card Shows（三阶段冷启动）与 Card Grading 方案
- **Card Grading（可立即做，已有数据）**：DB 已有 **73 家店**（51 家已索引）在描述中提及 `PSA / CGC / BGS / grading`。可直接上线 `/blog/card-grading-near-me-guide` 指南 + 为这些店铺加 `grading_dropoff` 标签，内嵌 **eBay PSA Graded** 高客单联盟位。
- **Card Shows（没有现成数据怎么破 — 3 阶段）**：
  1. **Phase A（零数据冷启动）**：写 `How to Find Trading Card & Sports Card Shows Near You` + 州级卡展日历入口说明；先录入 **30–60 场全美知名常驻/大型卡展**（如 Frank & Son、The National、Burbank、Dallas、Chantilly、Collect-A-Con 等，DB 已见 35 家店提及 `card show`）。
  2. **Phase B（低成本半自动获取）**：用 **DataForSEO Google SERP API** 按 Top 30 城市跑 `card show {city} 2027` 抽取高频展会官网与日期；仅入库验证后保留官方来源链接与日期（自动过期下线，不做空壳页）。
  3. **Phase C（UGC + 变现闭环）**：上线 `/shows` + `/shows/submit`（主办方免费提交卡展，Turnstile 防垃圾 + 后台审核），并复用 Stripe 出售卡展置顶位。

### `OPT-05` [P1] [待开始] — 联盟位升级与新品类（Gundam Card Game）验证
- **联盟位调整**（`lib/affiliate.ts`）：Pokémon 专区新增 **`PSA Graded Pokémon Cards`** 专属位（`33.1K`/月、`\$2.09` CPC、1–2 月旺季）；Riftbound 与 MTG 页面置顶 **Riftbound Booster Box**（`+16.2%`）与 **MTG Collector Booster**（`+26.9%`）；在 4 篇卖卡指南与未来的评级指南内嵌 **Supplies + PSA Graded** 双组件。
- **Umami 归因强化**：将 `affiliate_click` / `home_nearby_result` 关键维度拆出或通过事件属性导出，直接看 `eBay vs Amazon` 点击占比及 IP 定位命中率。
- **Gundam Card Game 验证方案**（DB 已有 **32 家**提及 `gundam`，其中已索引中 **4 家**明确提及 `gundam card/tcg`）：**严格区分 Gunpla 模型店与 Bandai Gundam TCG 授权店**，先用网站关键词二次校验（`gundam card game` / `bandai` / `starter deck`）或 DataForSEO SERP 验证，确认全美 ≥20 家真实 TCG 店后再入库 `seed-games.ts`（第 16 个游戏页）。

---

## 已完成记录（Archive）

| ID | 完成日期 | 内容摘要 |
| :---: | :---: | :--- |
| **`DONE-01`** | `2026-08-31` | 站点上线：Next.js + Postgres + VPS + Cloudflare + sitemap（6,677 URLs），提交 GSC / Bing。 |
| **`DONE-02`** | `2026-09-01` | 性能优化：ISR + CF Edge Cache + 图片 sizes 优化，Mobile PSI 79 → 94 / Desktop 100。 |
| **`DONE-03`** | `2026-09-03` | 修复 `www.` 301 重定向、清除 `keepupcards.com` 1,785 条投毒官网、修复空 state BreadcrumbList 报错。 |
| **`DONE-04`** | `2026-09-13` | 州目录数据驱动 `stateIntro` + FAQPage schema + 上线首批 3 篇博客并修复内链 dofollow。 |
| **`DONE-05`** | `2026-09-26` | 新增 `shops.meta_title` 迁移 + 第一批 7 家店铺与首批目录页 SEO override。 |
| **`DONE-06`** | `2026-11-04` | GSC 长尾优化（`shopSeoTitle` 加 Reviews、Quick Facts、FAQPage schema、`/near-me` 扩 FAQ 与州×游戏内链）。 |
| **`DONE-07`** | `2026-11-05` | `/near-me` 默认 IP 近似位置展示 + 首页轻量化附近店铺模块 + Redis 1h 网格缓存 + Umami 埋点。 |
| **`DONE-08`** | `2026-11-29` | 批量上线州级博客指南（`generate-state-blog-posts.ts`），28d 已开始产生 `1.0%–3.0%` 高 CTR 点击。 |
| **`DONE-09`** | `2026-12-10` | 接入 eBay / Amazon 联盟卡（30d 已产出 `274` 次点击），提交第二批 SEO override / noindex / 卖卡指南脚本（待核查线上执行态）。 |
| **`DONE-10`** | `2027-01-01` | 建立 `growth/` 成长跟踪体系，接入自动化 `growth:umami` / `growth:gsc` / `growth:trends` 脚本并完成首轮 Month-4 审计与 DataForSEO 调研（`\$0.2110`）。 |
| **`DONE-11`** | `2027-01-01` | 执行 P0 生产库修复：`noindex-non-card-shops.ts --apply`（18 家非卡牌店）、`publish-sell-guides.ts --apply`（发布 4 篇卖卡指南，`posts` 21→25）、`update-seo-second-batch.ts --apply`（5 家重点店）、`regenerate-shop-meta-descriptions.ts --apply`（刷新 7,588 家店元描述，跳过 31 家手写店）。 |
| **`DONE-12`** | `2027-01-01` | 联盟位与运维升级（代码就绪待部署）：`app/sitemap.ts` 加 `revalidate = 3600`；`lib/affiliate.ts` 升级 Pokémon PSA 10 / MTG Collector Booster / Riftbound 词、新增 `intent="sell"`（eBay `LH_Sold=1` 已售行情 + 卖家邮寄耗材）及 `POKEMON_SUPPLIES` 砖/卡盒；`app/blog/[slug]/page.tsx` 卖卡指南自动切换卖家模式；`pull-umami.ts` 打通 `event-data/values` 细粒度归因（实测 30d `eBay 273 / Amazon 1`、`sidebar 147 / banner 127`、IP 定位命中率 `95.6%–100%`）。 |
| **`DONE-13`** | `2027-01-01` | `OPT-04` Phase A + Grading 落地（零 DB 迁移）：新建 `/shows` 常青目录（20 场核实头部卡展，零假日期，含区域/类型筛选与免费提交入口）、`/grading` 动态页（严格匹配 37 家明确提供 PSA/SGC/CGC/BGS 送评服务的美国门店）、接通 `sitemap.ts` / Header / Footer / Contact，并发布 2 篇配套指南（`card-grading-near-me-guide`、`how-to-find-card-shows-near-me`）。 |
