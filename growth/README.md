# CardShopDir.com 站点成长跟踪

本目录用于持续跟踪 `CardShopDir.com` 的 GSC 搜索表现、Umami 流量与商业化转化（联盟点击 / 广告位）、DataForSEO（Google Trends + Google Ads）关键词研究与定期复盘记录。

---

## 1. 站点概览

| 项目 | 信息 |
| :--- | :--- |
| **域名** | `https://cardshopdir.com` |
| **核心定位** | US Trading Card & Sports Card Shop Directory（覆盖 50 州 + DC 及 15 大 TCG / 球星卡品类，含附近店铺、城市/州/游戏聚合页与指南博客） |
| **上线日期** | `2026-08-31`（Day 0，首发 6,677 sitemap URLs） |
| **统计与监控** | Google Search Console (`sc-domain:cardshopdir.com`) + Umami (`https://info.ewaltech.com`, ID `f07e2a7b-21d8-42de-9f66-037fb2806852`) + GA4 + DataForSEO + IndexNow |
| **变现方式** | eBay Partner Network（卡牌封盒/评级卡）+ Amazon Associates（卡套/砖/卡册）+ TCGplayer Impact（可选）+ 付费置顶广告位（`/advertise`） |
| **最近一次更新** | `2027-01-01`（Day 123 / Month 4 全面审计 + DataForSEO Trends & Google Ads 调研） |

---

## 2. 当前阶段（Now）

- **阶段**：Phase 2 — 自然流量放量与商业化提效期（核心词已稳定进入首页第 6–9 位，从“扩收录”切换到“去噪 + 提 CTR + 切入高 CPC 意图 + 提升联盟转化”）。
- **核心北极星快照**（同步自 [metrics.csv](./metrics.csv) 最新行：`2027-01-01`）：

| 指标 | 最新值 | 备注 |
| :--- | :---: | :--- |
| 上线天数 | Day 123 | 首发 `2026-08-31` |
| Sitemap 提交 URLs | `7,147` | `errors=0, warnings=0`（`2026-12-31` 抓取） |
| GSC 近 7 天点击 / 曝光 | **`1,361` / `292,471`** | CTR `0.47%` / avgPos `10.35`（黑五周 `1,495` / `339,485`） |
| GSC 近 28 天点击 / 曝光 | **`5,300` / `1,193,878`** | CTR `0.44%` / avgPos `9.90`（US 占比 `96.7%`） |
| GSC 近 90 天点击 / 曝光 | **`12,420` / `2,770,335`** | 10 月日均 `55.4` → 11 月 `157.9` → 12 月 **`197.7`** 点击/天 |
| Umami 近 7 天 UV / PV | **`2,325` / `4,878`** | 跳出率 `62.3%`，停留 `1m 1s` |
| Umami 近 30 天 UV | **`9,186`** | Google 自然 **`6,044`（`65.8%`）**，US `8,283`（`90.2%`） |
| `affiliate_click`（7d / 30d） | **`75` / `274`** | 30d 全站点击率 **`2.98%` / UV**（Google 自然 `2.02%`） |
| `shop_outbound`（7d / 30d） | **`582` / `2,245`** | 官网/导航/电话出站点击 |
| `advertise_cta` / `buy_click` | 30d `14` / 90d `4` | 已有真实广告位购买点击信号 |

---

## 3. 目录结构

```text
growth/
├── README.md                                  # 活看板：当前阶段、核心指标、脚本说明、复盘索引
├── backlog.md                                 # SEO / 数据去噪 / 变现优化 Backlog（P0–P2）
├── metrics.csv                                # 时间序列 KPI 主表（未出数留空，不填 0）
├── checkins/
│   ├── TEMPLATE.md                            # 定期复盘标准模板
│   └── 2027-01-01-month4-audit.md             # Day 123 / Month 4 全面复盘报告
└── exports/
    ├── .gitkeep
    ├── YYYY-MM-DD-umami/                      # 自动拉取的 Umami JSON + Markdown 快照
    ├── YYYY-MM-DD-gsc-api{,-7d,-90d}/         # 自动拉取的 GSC API JSON + Markdown 快照
    └── 2027-01-01-trends/                     # DataForSEO Trends + Google Ads 调研数据与总结
```

> 说明：`metrics.csv` 中尚未获取或无历史记录的指标保持**留空**（而非填 `0`）。历史日志仍保留在 [docs/PROGRESS_LOG.md](../docs/PROGRESS_LOG.md) 与 [docs/SEO_GSC_LONGTAIL_PLAN.md](../docs/SEO_GSC_LONGTAIL_PLAN.md)。

---

## 4. 复盘节奏

| 频率 | 重点检查项 |
| :--- | :--- |
| **每周一** | 运行 `bun run growth:pull`（必要时加 `--days 7 --suffix 7d`）；跟踪 `affiliate_click` / `shop_outbound` / 曝光与 CTR 变化；更新 `metrics.csv` |
| **每双周 / 每月** | 检视 `backlog.md` 落地项效果（如卖卡指南索引、Riverton WY 去噪、核心城市页与游戏页 CTR） |
| **每季度** | 运行 `bun run growth:trends`（约 `\$0.21`/次），跟踪新兴 TCG 品类、季节性高峰与高 CPC 机会词 |

---

## 5. 历史 Check-in 索引

| 日期 | 上线天数 | GSC 7d 点击 / 曝光 | Umami 7d UV | 联盟 7d 点击 | 报告 |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `2027-01-01` | Day 123 | `1,361` / `292,471` | `2,325` | `75` | [2027-01-01-month4-audit.md](./checkins/2027-01-01-month4-audit.md) |
| `2027-01-01` | — | DataForSEO Trends + Ads 调研（`\$0.2110`） | — | — | [2027-01-01-trends-research-summary.md](./exports/2027-01-01-trends/2027-01-01-trends-research-summary.md) |

---

## 6. 高优先级优化 Backlog 摘要

完整列表与验收标准见 [backlog.md](./backlog.md)。

| ID | 优先级 | 优化项 | 状态 |
| :---: | :---: | :--- | :---: |
| **`OPT-01`** | P0 | 非卡牌噪声店铺 `noindex`（已处理 18 家；Riverton WY 已清） | 进行中 |
| **`OPT-02`** | P0 | 4 篇卖卡指南已入库发布（`posts` 21→25，待清 CF 缓存 / 提 IndexNow） | 进行中 |
| **`OPT-03`** | P0 | `7,588` 条 meta description + 5 店 override 已刷新；`one-piece` 诊断为内链分流 | 进行中 |
| **`OPT-04`** | P1 | `/shows`（20 场）+ `/grading`（37 店）+ 2 篇配套指南已完成（指南已入库，代码待部署） | 进行中 |
| **`OPT-05`** | P1 | 联盟位升级（代码已完成待部署）+ Umami 细粒度归因已打通（30d `eBay 273 / Amazon 1`） | 进行中 |
| **`OPT-06`** | P1 | 优化高曝光城市页（Las Vegas / Phoenix / Chicago / Houston / Dallas）+ Pokemon / Sports 总页 | 待开始 |
| **`OPT-07`** | P1 | 评估新增 **Gundam Card Game** 为第 16 个游戏品类（区分 Gunpla 与 TCG） | 待开始 |

---

## 7. 一键自动拉数（Umami + GSC API + DataForSEO）

在工作区根目录 `.env`（已被 `.gitignore` 忽略，占位符见 [cardshopdir/.env.example](../cardshopdir/.env.example)）配置好凭证后，进入 `cardshopdir/` 执行：

```bash
cd cardshopdir

# 一键拉取 Umami (24h,7d,30d) + GSC (28d) 快照
bun run growth:pull

# 单独拉取 Umami（支持 --windows 24h,7d,30d,90d / --start / --end / --no-save）
bun run growth:umami
bun run growth:umami -- --windows 24h,7d,30d,90d

# 单独拉取 GSC（支持 --days 7/28/90 / --suffix / --inspect / --list-sites / --no-save）
bun run growth:gsc
bun run growth:gsc -- --days 7 --suffix 7d
bun run growth:gsc -- --days 90 --suffix 90d
bun run growth:gsc -- --inspect https://cardshopdir.com/directory/games/one-piece

# 单独拉取 DataForSEO Google Trends + Google Ads（可先 --dry-run 预估成本）
bun run growth:trends -- --dry-run
bun run growth:trends
```
