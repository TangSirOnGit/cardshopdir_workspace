import { existsSync, mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import dotenv from "dotenv"

// Load local env files without overriding already-set shell environment variables
for (const candidate of [".env.local", ".env", "../.env.local", "../.env"]) {
  const fullPath = resolve(process.cwd(), candidate)
  if (existsSync(fullPath)) {
    dotenv.config({ path: fullPath, override: false })
  }
}

const TRENDS_ENDPOINT =
  "https://api.dataforseo.com/v3/keywords_data/google_trends/explore/live"
const GOOGLE_ADS_ENDPOINT =
  "https://api.dataforseo.com/v3/keywords_data/google_ads/search_volume/live"
const LOCATION_CODE = 2840 // United States
const LANGUAGE_CODE = "en"
const REQUEST_TIMEOUT_MS = 60_000

interface TrendsJob {
  id: string
  time_range: "past_12_months" | "past_5_years"
  item_types: string[]
  keywords: string[]
}

const TRENDS_JOBS: TrendsJob[] = [
  {
    id: "batch0_core_near_me_5y",
    time_range: "past_5_years",
    item_types: ["google_trends_graph"],
    keywords: [
      "card shops near me",
      "trading card shops near me",
      "sports card shops near me",
      "pokemon card shops near me",
      "tcg stores near me",
    ],
  },
  {
    id: "batch1_commercial_intent_5y",
    time_range: "past_5_years",
    item_types: ["google_trends_graph"],
    keywords: [
      "where to sell pokemon cards",
      "where to sell sports cards",
      "sell trading cards near me",
      "card grading near me",
      "psa grading near me",
    ],
  },
  {
    id: "batch2_major_games_5y",
    time_range: "past_5_years",
    item_types: ["google_trends_graph"],
    keywords: [
      "pokemon card shop",
      "magic the gathering store",
      "yugioh card shop",
      "sports card shop",
      "baseball card shop",
    ],
  },
  {
    id: "batch3_emerging_tcg_a_12m",
    time_range: "past_12_months",
    item_types: ["google_trends_graph"],
    keywords: [
      "one piece card game",
      "disney lorcana",
      "star wars unlimited",
      "union arena tcg",
      "riftbound tcg",
    ],
  },
  {
    id: "batch4_emerging_tcg_b_12m",
    time_range: "past_12_months",
    item_types: ["google_trends_graph"],
    keywords: [
      "flesh and blood tcg",
      "weiss schwarz",
      "digimon card game",
      "gundam card game",
      "sorcery contested realm",
    ],
  },
  {
    id: "batch5_emerging_anchor_12m",
    time_range: "past_12_months",
    item_types: ["google_trends_graph"],
    keywords: [
      "pokemon tcg",
      "one piece card game",
      "riftbound",
      "gundam card game",
      "hololive card game",
    ],
  },
  {
    id: "batch6_card_shops_deep_5y",
    time_range: "past_5_years",
    item_types: [
      "google_trends_graph",
      "google_trends_queries_list",
      "google_trends_topics_list",
      "google_trends_map",
    ],
    keywords: ["card shops near me"],
  },
  {
    id: "batch7_sell_cards_deep_5y",
    time_range: "past_5_years",
    item_types: [
      "google_trends_graph",
      "google_trends_queries_list",
      "google_trends_map",
    ],
    keywords: ["sell sports cards near me"],
  },
  {
    id: "batch8_pokemon_near_me_deep_5y",
    time_range: "past_5_years",
    item_types: [
      "google_trends_graph",
      "google_trends_queries_list",
      "google_trends_map",
    ],
    keywords: ["pokemon cards near me"],
  },
  {
    id: "batch9_affiliate_sealed_12m",
    time_range: "past_12_months",
    item_types: ["google_trends_graph"],
    keywords: [
      "pokemon booster box",
      "one piece booster box",
      "sports card hobby box",
      "mtg collector booster",
      "riftbound booster box",
    ],
  },
  {
    id: "batch10_affiliate_supplies_12m",
    time_range: "past_12_months",
    item_types: ["google_trends_graph"],
    keywords: [
      "card sleeves",
      "toploaders",
      "magnetic card holder",
      "trading card binder",
      "graded card case",
    ],
  },
]

const GOOGLE_ADS_KEYWORDS: string[] = [
  // Core near-me
  "card shops near me",
  "card shop near me",
  "card stores near me",
  "card store near me",
  "trading card shops near me",
  "trading card stores near me",
  "local card shops",
  "tcg stores near me",
  "tcg shops near me",
  "game stores near me",
  "card trade shop near me",
  // Category / Game near-me
  "sports card shops near me",
  "baseball card shops near me",
  "basketball card shops near me",
  "football card shops near me",
  "pokemon card shops near me",
  "pokemon cards near me",
  "mtg card shops near me",
  "magic the gathering stores near me",
  "yugioh card shops near me",
  "lorcana cards near me",
  "one piece card game near me",
  "union arena near me",
  "riftbound near me",
  "star wars unlimited near me",
  "flesh and blood near me",
  "weiss schwarz near me",
  "digimon card game near me",
  "gundam card game near me",
  // High-intent Sell / Buy / Appraisal / Grading
  "where to sell pokemon cards near me",
  "where to sell sports cards near me",
  "where to sell baseball cards near me",
  "where to sell magic cards near me",
  "where to sell yugioh cards near me",
  "where to sell trading cards near me",
  "card shops near me that buy pokemon cards",
  "card shops near me that buy sports cards",
  "who buys sports cards near me",
  "who buys pokemon cards near me",
  "sports card appraisal near me",
  "psa grading near me",
  "card grading near me",
  "psa drop off near me",
  "where to grade pokemon cards near me",
  // Shows & Events
  "card shows near me",
  "sports card shows near me",
  "pokemon tournaments near me",
  "friday night magic near me",
  "where to play magic the gathering near me",
  "tcg trade night near me",
  // Affiliate / Sealed & Supplies
  "pokemon booster box",
  "one piece booster box",
  "sports card hobby box",
  "psa graded pokemon cards",
  "psa graded sports cards",
  "riftbound booster box",
  "union arena booster box",
  "disney lorcana booster box",
  "card toploaders",
  "penny sleeves",
  "trading card binder",
  "magnetic card holder",
  "graded card storage case",
  // Major city benchmarks
  "card shops in houston",
  "card shops in los angeles",
  "card shops in chicago",
  "card shops in phoenix",
  "card shops in nyc",
  "card shops in las vegas",
  "card shops in dallas",
  "card shops in miami",
]

interface CliOptions {
  help: boolean
  dryRun: boolean
  date: string
  skipTrends: boolean
  skipAds: boolean
}

function formatLocalDate(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function printHelp(): void {
  console.log(`Usage: bun run growth:trends -- [options]

Pull DataForSEO Google Trends Explore (US/Web) + Google Ads Search Volume Live
snapshots for CardShopDir.com keyword & seasonality research.

Environment variables (loaded from .env.local, .env, ../.env.local, ../.env):
  DATAFORSEO_LOGIN     Required DataForSEO API login
  DATAFORSEO_PASSWORD  Required DataForSEO API password

Options:
  --dry-run            Print planned API calls and estimated cost without spending credits.
  --date <YYYY-MM-DD>  Override export folder date under growth/exports/ (default: today).
  --skip-trends        Only pull Google Ads search volume.
  --skip-ads           Only pull Google Trends explore batches.
  --help, -h           Show this help message.`)
}

function parseArgs(argv: string[]): CliOptions {
  const opts: CliOptions = {
    help: false,
    dryRun: false,
    date: formatLocalDate(),
    skipTrends: false,
    skipAds: false,
  }

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") {
      opts.help = true
    } else if (arg === "--dry-run") {
      opts.dryRun = true
    } else if (arg === "--skip-trends") {
      opts.skipTrends = true
    } else if (arg === "--skip-ads") {
      opts.skipAds = true
    } else if (arg === "--date") {
      const val = argv[++i]
      if (!val || !/^\d{4}-\d{2}-\d{2}$/.test(val)) {
        throw new Error("Invalid --date value; expected YYYY-MM-DD")
      }
      opts.date = val
    } else if (arg.startsWith("--date=")) {
      const val = arg.slice("--date=".length)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) {
        throw new Error("Invalid --date value; expected YYYY-MM-DD")
      }
      opts.date = val
    } else {
      throw new Error(`Unknown argument: ${arg}`)
    }
  }

  return opts
}

interface DataForSeoTaskResult {
  id?: string
  status_code?: number
  status_message?: string
  cost?: number
  result?: Array<{
    check_url?: string
    items?: unknown[]
    [key: string]: unknown
  }>
  [key: string]: unknown
}

interface DataForSeoResponse {
  status_code?: number
  status_message?: string
  cost?: number
  tasks_error?: number
  tasks?: DataForSeoTaskResult[]
  [key: string]: unknown
}

async function postDataForSeo(
  url: string,
  authHeader: string,
  body: unknown
): Promise<DataForSeoResponse> {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: authHeader,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  if (!res.ok) {
    const text = await res.text().catch(() => "")
    throw new Error(`DataForSEO HTTP ${res.status} on ${new URL(url).pathname}: ${text.slice(0, 300)}`)
  }
  return (await res.json()) as DataForSeoResponse
}

async function main(): Promise<void> {
  const opts = parseArgs(process.argv.slice(2))
  if (opts.help) {
    printHelp()
    return
  }

  const estTrendsCost = opts.skipTrends ? 0 : TRENDS_JOBS.length * 0.011
  const estAdsCost = opts.skipAds ? 0 : 0.09
  const estTotal = estTrendsCost + estAdsCost

  if (opts.dryRun) {
    console.log("Dry run — planned DataForSEO requests (US / location_code=2840, en):")
    if (!opts.skipTrends) {
      console.log(`\nGoogle Trends Explore Live (${TRENDS_JOBS.length} calls, est ~$${estTrendsCost.toFixed(3)}):`)
      for (const job of TRENDS_JOBS) {
        console.log(
          `  - ${job.id} [${job.time_range}] items=${job.item_types.join(",")} kw=${JSON.stringify(job.keywords)}`
        )
      }
    }
    if (!opts.skipAds) {
      console.log(
        `\nGoogle Ads Search Volume Live (1 call, ${GOOGLE_ADS_KEYWORDS.length} keywords, est ~$${estAdsCost.toFixed(3)})`
      )
    }
    console.log(`\nEstimated total cost: ~$${estTotal.toFixed(3)}`)
    return
  }

  const login = process.env.DATAFORSEO_LOGIN?.trim()
  const password = process.env.DATAFORSEO_PASSWORD?.trim()
  if (!login || !password) {
    console.error(
      [
        "Missing DataForSEO credentials.",
        "Set DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD in .env (gitignored) and re-run.",
      ].join("\n")
    )
    process.exit(1)
  }

  const authHeader = `Basic ${Buffer.from(`${login}:${password}`).toString("base64")}`
  const outDir = resolve(process.cwd(), "..", "growth", "exports", `${opts.date}-trends`)
  mkdirSync(outDir, { recursive: true })

  let totalCost = 0
  let errorCount = 0

  if (!opts.skipTrends) {
    console.log(`Running ${TRENDS_JOBS.length} DataForSEO Google Trends Explore Live calls...`)
    const perCallCosts: Record<string, number> = {}
    const jobs: Record<string, unknown> = {}
    let trendsCost = 0

    for (const job of TRENDS_JOBS) {
      const payload = [
        {
          keywords: job.keywords,
          location_code: LOCATION_CODE,
          language_code: LANGUAGE_CODE,
          time_range: job.time_range,
          type: "web",
          item_types: job.item_types,
        },
      ]

      try {
        const resp = await postDataForSeo(TRENDS_ENDPOINT, authHeader, payload)
        const task = resp.tasks?.[0]
        const result0 = task?.result?.[0]
        const cost = Number(resp.cost ?? task?.cost ?? 0)
        perCallCosts[job.id] = cost
        trendsCost += cost

        const ok = resp.status_code === 20000 && task?.status_code === 20000
        if (!ok) errorCount++

        jobs[job.id] = {
          request: job,
          status_code: task?.status_code ?? resp.status_code,
          status_message: task?.status_message ?? resp.status_message,
          cost,
          check_url: result0?.check_url ?? null,
          items: result0?.items ?? [],
        }

        console.log(
          `  [${ok ? "OK" : "ERR"}] ${job.id}: status=${task?.status_code ?? resp.status_code} cost=$${cost.toFixed(4)} items=${Array.isArray(result0?.items) ? result0.items.length : 0}`
        )
      } catch (err) {
        errorCount++
        const msg = err instanceof Error ? err.message : String(err)
        jobs[job.id] = {
          request: job,
          status_code: -1,
          status_message: msg,
          cost: 0,
          check_url: null,
          items: [],
        }
        console.log(`  [ERR] ${job.id}: ${msg}`)
      }
    }

    totalCost += trendsCost
    const trendsPath = resolve(outDir, "dataforseo_trends_batches.json")
    writeFileSync(
      trendsPath,
      JSON.stringify(
        {
          generated_at: new Date().toISOString(),
          location_code: LOCATION_CODE,
          total_cost_usd: Number(trendsCost.toFixed(4)),
          per_call_costs: perCallCosts,
          jobs,
        },
        null,
        2
      ) + "\n",
      "utf8"
    )
    console.log(`Saved Trends batches -> ${trendsPath} (cost=$${trendsCost.toFixed(4)})`)
  }

  if (!opts.skipAds) {
    console.log(`\nRunning DataForSEO Google Ads Search Volume Live (${GOOGLE_ADS_KEYWORDS.length} keywords)...`)
    const payload = [
      {
        keywords: GOOGLE_ADS_KEYWORDS,
        location_code: LOCATION_CODE,
        language_code: LANGUAGE_CODE,
      },
    ]
    const resp = await postDataForSeo(GOOGLE_ADS_ENDPOINT, authHeader, payload)
    const task = resp.tasks?.[0]
    const cost = Number(resp.cost ?? task?.cost ?? 0)
    totalCost += cost
    const ok = resp.status_code === 20000 && task?.status_code === 20000
    if (!ok) errorCount++

    const adsPath = resolve(outDir, "dataforseo_google_ads_volume.json")
    writeFileSync(adsPath, JSON.stringify(resp, null, 2) + "\n", "utf8")
    console.log(
      `  [${ok ? "OK" : "ERR"}] google_ads/search_volume/live: status=${task?.status_code ?? resp.status_code} cost=$${cost.toFixed(4)} results=${Array.isArray(task?.result) ? task.result.length : 0}`
    )
    console.log(`Saved Google Ads volume -> ${adsPath}`)
  }

  console.log(`\nDone. Total spend=$${totalCost.toFixed(4)}, errors=${errorCount}`)
  if (errorCount > 0) {
    process.exitCode = 1
  }
}

main().catch((err) => {
  console.error("Failed to pull DataForSEO data:", err instanceof Error ? err.message : err)
  process.exit(1)
})
