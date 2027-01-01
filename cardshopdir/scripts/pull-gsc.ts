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

const DEFAULT_PROPERTY_URL = "sc-domain:cardshopdir.com"
const DEFAULT_SITE_HOST = "cardshopdir.com"
const DEFAULT_ROW_LIMIT = 25_000
const MAX_ROW_LIMIT = 25_000
const MAX_QUERY_PAGE_ROWS = 5_000
const REQUEST_TIMEOUT_MS = 30_000
const TOKEN_URL = "https://oauth2.googleapis.com/token"
const WEBMASTERS_BASE = "https://www.googleapis.com/webmasters/v3"
const INSPECT_URL = "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect"

const TRUST_PATHS = new Set(["/about", "/contact", "/privacy", "/terms", "/advertise"])

const US_STATE_CODES = new Set([
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "DC", "FL",
  "GA", "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME",
  "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH",
  "NJ", "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI",
  "SC", "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI",
  "WY",
])

interface CliOptions {
  help: boolean
  listSites: boolean
  days: number
  startDate?: string
  endDate?: string
  property?: string
  suffix?: string
  rowLimit: number
  date: string
  inspectUrls: string[]
  noSave: boolean
}

interface GscSiteEntry {
  siteUrl: string
  permissionLevel: string
}

interface GscSitesResponse {
  siteEntry?: GscSiteEntry[]
}

interface GscSearchRow {
  keys?: string[]
  clicks?: number
  impressions?: number
  ctr?: number
  position?: number
}

interface GscSearchResponse {
  rows?: GscSearchRow[]
  responseAggregationType?: string
}

interface GscSitemapContent {
  type?: string
  submitted?: string
  indexed?: string
}

interface GscSitemapEntry {
  path: string
  lastSubmitted?: string
  isPending?: boolean
  isSitemapsIndex?: boolean
  type?: string
  lastDownloaded?: string
  warnings?: string
  errors?: string
  contents?: GscSitemapContent[]
}

interface GscSitemapsResponse {
  sitemap?: GscSitemapEntry[]
}

interface InspectResult {
  url: string
  indexed: boolean
  verdict: string | null
  coverageState: string
  lastCrawlTime: string | null
  error?: string
}

interface BucketSummary {
  pages: number
  clicks: number
  impressions: number
  avgPosition: number
}

interface QueryIntentSummary {
  totalQueries: number
  queryImpressionsSum: number
  clickedQueries: number
  top10Queries: number
  nearMeQueries: number
  nearMeImpressions: number
  sellOrBuyQueries: number
  sellOrBuyImpressions: number
  gradingOrAppraisalQueries: number
  gradingOrAppraisalImpressions: number
  pokemonQueries: number
  pokemonImpressions: number
  sportsQueries: number
  sportsImpressions: number
  mtgQueries: number
  mtgImpressions: number
  emergingTcgQueries: number
  emergingTcgImpressions: number
  reviewsOrHoursQueries: number
  reviewsOrHoursImpressions: number
  questionQueries: number
  questionImpressions: number
}

function formatLocalDate(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function addDays(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split("-").map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  dt.setUTCDate(dt.getUTCDate() + deltaDays)
  return dt.toISOString().slice(0, 10)
}

function printHelp(): void {
  console.log(`Usage: bun run growth:gsc -- [options]

Pull Google Search Console Search Analytics, Sitemaps, and optional URL Inspection
snapshots for CardShopDir.com growth check-ins.

Environment variables (loaded from .env.local, .env, ../.env.local, ../.env):
  GSC_OAUTH_CLIENT_ID      Required Google OAuth client ID
  GSC_OAUTH_CLIENT_SECRET  Required Google OAuth client secret
  GSC_REFRESH_TOKEN        Required Google OAuth refresh token (webmasters.readonly)
  GSC_PROPERTY_URL         Optional property URL (default: ${DEFAULT_PROPERTY_URL}; auto-matched if needed)

Options:
  --list-sites             List all GSC properties accessible to this token and exit.
  --days <N>               Number of days to query ending at --date (default: 28).
  --start <YYYY-MM-DD>     Explicit start date (overrides --days).
  --end <YYYY-MM-DD>       Explicit end date (defaults to --date).
  --property <url>         Override GSC_PROPERTY_URL for this run.
  --suffix <name>          Optional folder suffix (e.g. 7d -> YYYY-MM-DD-gsc-api-7d).
  --row-limit <N>          Max rows per query/page dimension (1..25000, default: 25000).
  --date <YYYY-MM-DD>      Override export folder date under growth/exports/ (default: today).
  --inspect <url1,url2>    Comma-separated URLs to check live via URL Inspection API.
  --no-save                Print summary to stdout without writing export files.
  --help, -h               Show this help message.

Examples:
  bun run growth:gsc -- --list-sites
  bun run growth:gsc
  bun run growth:gsc -- --days 7 --suffix 7d
  bun run growth:gsc -- --days 90 --suffix 90d
  bun run growth:gsc -- --inspect https://cardshopdir.com/near-me,https://cardshopdir.com/directory/games/union-arena`)
}

function parseDateArg(flag: string, value: string | undefined): string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`Invalid ${flag} value; expected YYYY-MM-DD`)
  }
  return value
}

function parseIntRange(flag: string, raw: string | undefined, min: number, max: number): number {
  const val = Number(raw)
  if (!Number.isInteger(val) || val < min || val > max) {
    throw new Error(`Invalid ${flag} value; expected integer ${min}..${max}`)
  }
  return val
}

function parseArgs(argv: string[]): CliOptions {
  const opts: CliOptions = {
    help: false,
    listSites: false,
    days: 28,
    rowLimit: DEFAULT_ROW_LIMIT,
    date: formatLocalDate(),
    inspectUrls: [],
    noSave: false,
  }

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") {
      opts.help = true
    } else if (arg === "--list-sites") {
      opts.listSites = true
    } else if (arg === "--no-save") {
      opts.noSave = true
    } else if (arg === "--days") {
      opts.days = parseIntRange("--days", argv[++i], 1, 500)
    } else if (arg.startsWith("--days=")) {
      opts.days = parseIntRange("--days", arg.slice("--days=".length), 1, 500)
    } else if (arg === "--start") {
      opts.startDate = parseDateArg("--start", argv[++i])
    } else if (arg.startsWith("--start=")) {
      opts.startDate = parseDateArg("--start", arg.slice("--start=".length))
    } else if (arg === "--end") {
      opts.endDate = parseDateArg("--end", argv[++i])
    } else if (arg.startsWith("--end=")) {
      opts.endDate = parseDateArg("--end", arg.slice("--end=".length))
    } else if (arg === "--property") {
      const val = argv[++i]?.trim()
      if (!val) throw new Error("Missing value for --property")
      opts.property = val
    } else if (arg.startsWith("--property=")) {
      const val = arg.slice("--property=".length).trim()
      if (!val) throw new Error("Missing value for --property")
      opts.property = val
    } else if (arg === "--suffix") {
      const val = argv[++i]?.trim()
      if (!val || !/^[a-zA-Z0-9_-]+$/.test(val)) {
        throw new Error("Invalid --suffix value; expected alphanumeric, hyphen, or underscore")
      }
      opts.suffix = val
    } else if (arg.startsWith("--suffix=")) {
      const val = arg.slice("--suffix=".length).trim()
      if (!val || !/^[a-zA-Z0-9_-]+$/.test(val)) {
        throw new Error("Invalid --suffix value; expected alphanumeric, hyphen, or underscore")
      }
      opts.suffix = val
    } else if (arg === "--row-limit") {
      opts.rowLimit = parseIntRange("--row-limit", argv[++i], 1, MAX_ROW_LIMIT)
    } else if (arg.startsWith("--row-limit=")) {
      opts.rowLimit = parseIntRange("--row-limit", arg.slice("--row-limit=".length), 1, MAX_ROW_LIMIT)
    } else if (arg === "--date") {
      opts.date = parseDateArg("--date", argv[++i])
    } else if (arg.startsWith("--date=")) {
      opts.date = parseDateArg("--date", arg.slice("--date=".length))
    } else if (arg === "--inspect") {
      const val = argv[++i]
      if (!val) throw new Error("Missing value for --inspect")
      opts.inspectUrls.push(
        ...val
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      )
    } else if (arg.startsWith("--inspect=")) {
      const val = arg.slice("--inspect=".length)
      opts.inspectUrls.push(
        ...val
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      )
    } else {
      throw new Error(`Unknown argument: ${arg}`)
    }
  }

  return opts
}

function getMissingEnvMessage(missing: string[]): string {
  return [
    `Missing required GSC OAuth environment variable(s): ${missing.join(", ")}`,
    "Add the following to .env (gitignored) and re-run:",
    "  GSC_OAUTH_CLIENT_ID=<your-client-id>",
    "  GSC_OAUTH_CLIENT_SECRET=<your-client-secret>",
    "  GSC_REFRESH_TOKEN=<your-refresh-token>",
    `  GSC_PROPERTY_URL=${DEFAULT_PROPERTY_URL}`,
  ].join("\n")
}

async function fetchAccessToken(
  clientId: string,
  clientSecret: string,
  refreshToken: string
): Promise<string> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "refresh_token",
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })

  if (!res.ok) {
    const body = await res.text().catch(() => "")
    throw new Error(`GSC token refresh failed (${res.status}): ${body.slice(0, 200)}`)
  }

  const data = (await res.json()) as { access_token?: string }
  if (!data.access_token) {
    throw new Error("GSC token refresh succeeded but returned no access_token")
  }
  return data.access_token
}

async function gscFetchJson<T>(
  url: string,
  accessToken: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })

  if (!res.ok) {
    const body = await res.text().catch(() => "")
    throw new Error(`GSC API ${res.status} on ${new URL(url).pathname}: ${body.slice(0, 300)}`)
  }

  return (await res.json()) as T
}

async function listSites(accessToken: string): Promise<GscSiteEntry[]> {
  const data = await gscFetchJson<GscSitesResponse>(
    `${WEBMASTERS_BASE}/sites`,
    accessToken
  )
  return Array.isArray(data.siteEntry) ? data.siteEntry : []
}

function resolvePropertyUrl(
  sites: GscSiteEntry[],
  configured: string
): { siteUrl: string; permissionLevel: string; autoMatched: boolean } {
  const exact = sites.find((s) => s.siteUrl === configured)
  if (exact) {
    return {
      siteUrl: exact.siteUrl,
      permissionLevel: exact.permissionLevel,
      autoMatched: false,
    }
  }

  const normalized = configured.replace(/\/+$/, "")
  const fallbackCandidates = [
    `sc-domain:${DEFAULT_SITE_HOST}`,
    `https://${DEFAULT_SITE_HOST}/`,
    `https://www.${DEFAULT_SITE_HOST}/`,
    normalized,
    `${normalized}/`,
  ]
  for (const candidate of fallbackCandidates) {
    const match = sites.find((s) => s.siteUrl === candidate)
    if (match) {
      return {
        siteUrl: match.siteUrl,
        permissionLevel: match.permissionLevel,
        autoMatched: true,
      }
    }
  }

  const partial = sites.find((s) =>
    s.siteUrl.toLowerCase().includes(DEFAULT_SITE_HOST)
  )
  if (partial) {
    return {
      siteUrl: partial.siteUrl,
      permissionLevel: partial.permissionLevel,
      autoMatched: true,
    }
  }

  const listText =
    sites.length > 0
      ? sites.map((s) => `  - ${s.siteUrl} (${s.permissionLevel})`).join("\n")
      : "  (none)"
  throw new Error(
    `No matching ${DEFAULT_SITE_HOST} property found for "${configured}".\nAccessible properties:\n${listText}`
  )
}

async function querySearchAnalytics(
  accessToken: string,
  siteUrl: string,
  startDate: string,
  endDate: string,
  dimensions: string[],
  rowLimit: number
): Promise<GscSearchRow[]> {
  const endpoint = `${WEBMASTERS_BASE}/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`
  const data = await gscFetchJson<GscSearchResponse>(endpoint, accessToken, {
    method: "POST",
    body: JSON.stringify({
      startDate,
      endDate,
      dimensions,
      type: "web",
      dataState: "all",
      rowLimit,
    }),
  })
  return Array.isArray(data.rows) ? data.rows : []
}

async function fetchSitemaps(
  accessToken: string,
  siteUrl: string
): Promise<{ sitemaps: GscSitemapEntry[]; warning?: string }> {
  try {
    const endpoint = `${WEBMASTERS_BASE}/sites/${encodeURIComponent(siteUrl)}/sitemaps`
    const data = await gscFetchJson<GscSitemapsResponse>(endpoint, accessToken)
    return { sitemaps: Array.isArray(data.sitemap) ? data.sitemap : [] }
  } catch (err) {
    return {
      sitemaps: [],
      warning: err instanceof Error ? err.message : String(err),
    }
  }
}

function isIndexedState(coverageState: string): boolean {
  const state = coverageState.toLowerCase()
  if (!state) return false
  if (state.includes("not indexed")) return false
  return state.includes("indexed")
}

async function inspectUrl(
  accessToken: string,
  siteUrl: string,
  url: string
): Promise<InspectResult> {
  try {
    const data = await gscFetchJson<{
      inspectionResult?: {
        indexStatusResult?: {
          coverageState?: string
          lastCrawlTime?: string
          verdict?: string
        }
      }
    }>(INSPECT_URL, accessToken, {
      method: "POST",
      body: JSON.stringify({
        inspectionUrl: url,
        siteUrl,
        languageCode: "en-US",
      }),
    })

    const res = data.inspectionResult?.indexStatusResult ?? {}
    const coverageState = res.coverageState ?? "UNKNOWN"
    return {
      url,
      indexed: isIndexedState(coverageState),
      verdict: res.verdict ?? null,
      coverageState,
      lastCrawlTime: res.lastCrawlTime ?? null,
    }
  } catch (err) {
    return {
      url,
      indexed: false,
      verdict: null,
      coverageState: "ERROR",
      lastCrawlTime: null,
      error: err instanceof Error ? err.message : String(err),
    }
  }
}

function classifyPage(rawUrl: string): { state: string; type: string } {
  let path = rawUrl
  try {
    path = new URL(rawUrl).pathname
  } catch {
    path = rawUrl.replace(/^https?:\/\/[^/]+/, "")
  }
  path = path.replace(/\/+$/, "") || "/"

  if (path === "/") return { state: "CORE", type: "home" }
  if (path === "/near-me") return { state: "CORE", type: "near_me" }
  if (TRUST_PATHS.has(path)) return { state: "CORE", type: "trust" }
  if (path === "/blog" || path.startsWith("/blog/")) {
    return { state: "CORE", type: "blog" }
  }
  if (path === "/directory") return { state: "CORE", type: "directory_hub" }
  if (path === "/directory/search") return { state: "CORE", type: "directory_search" }

  const seg = path.split("/").filter(Boolean)

  if (seg[0] === "directory") {
    if (seg[1] === "games" && seg.length === 3) {
      return { state: "CORE", type: "game" }
    }
    const maybeState = seg[1]?.toUpperCase()
    if (maybeState && US_STATE_CODES.has(maybeState)) {
      if (seg.length === 2) return { state: maybeState, type: "state" }
      if (seg[2] === "games" && seg.length === 4) {
        return { state: maybeState, type: "state_game" }
      }
      if (seg.length === 3) return { state: maybeState, type: "city" }
    }
    return { state: "OTHER", type: "directory_other" }
  }

  if (seg[0] === "shop" && seg.length === 2) {
    const slug = seg[1]
    const match = /-([a-z]{2})(?:-\d+)?$/i.exec(slug)
    const code = match ? match[1].toUpperCase() : ""
    return {
      state: US_STATE_CODES.has(code) ? code : "INTL",
      type: "shop",
    }
  }

  return { state: "OTHER", type: "other" }
}

function finalizeBuckets(
  raw: Record<string, { pages: number; clicks: number; impressions: number; weightedPos: number }>
): Record<string, BucketSummary> {
  const entries = Object.entries(raw).sort((a, b) => b[1].impressions - a[1].impressions)
  const out: Record<string, BucketSummary> = {}
  for (const [key, val] of entries) {
    out[key] = {
      pages: val.pages,
      clicks: val.clicks,
      impressions: val.impressions,
      avgPosition:
        val.impressions > 0 ? Number((val.weightedPos / val.impressions).toFixed(2)) : 0,
    }
  }
  return out
}

function aggregatePages(pageRows: GscSearchRow[]): {
  byState: Record<string, BucketSummary>
  byType: Record<string, BucketSummary>
} {
  const rawState: Record<
    string,
    { pages: number; clicks: number; impressions: number; weightedPos: number }
  > = {}
  const rawType: Record<
    string,
    { pages: number; clicks: number; impressions: number; weightedPos: number }
  > = {}

  for (const row of pageRows) {
    const url = row.keys?.[0] ?? ""
    const clicks = row.clicks ?? 0
    const impr = row.impressions ?? 0
    const pos = row.position ?? 0
    const { state, type } = classifyPage(url)

    for (const [map, key] of [
      [rawState, state],
      [rawType, type],
    ] as const) {
      if (!map[key]) {
        map[key] = { pages: 0, clicks: 0, impressions: 0, weightedPos: 0 }
      }
      map[key].pages += 1
      map[key].clicks += clicks
      map[key].impressions += impr
      map[key].weightedPos += impr * pos
    }
  }

  return {
    byState: finalizeBuckets(rawState),
    byType: finalizeBuckets(rawType),
  }
}

function summarizeQueries(queryRows: GscSearchRow[]): QueryIntentSummary {
  let queryImpressionsSum = 0
  let clickedQueries = 0
  let top10Queries = 0
  let nearMeQueries = 0
  let nearMeImpressions = 0
  let sellOrBuyQueries = 0
  let sellOrBuyImpressions = 0
  let gradingOrAppraisalQueries = 0
  let gradingOrAppraisalImpressions = 0
  let pokemonQueries = 0
  let pokemonImpressions = 0
  let sportsQueries = 0
  let sportsImpressions = 0
  let mtgQueries = 0
  let mtgImpressions = 0
  let emergingTcgQueries = 0
  let emergingTcgImpressions = 0
  let reviewsOrHoursQueries = 0
  let reviewsOrHoursImpressions = 0
  let questionQueries = 0
  let questionImpressions = 0

  for (const row of queryRows) {
    const q = row.keys?.[0] ?? ""
    const clicks = row.clicks ?? 0
    const impr = row.impressions ?? 0
    const pos = row.position ?? 0

    queryImpressionsSum += impr
    if (clicks > 0) clickedQueries += 1
    if (pos > 0 && pos <= 10) top10Queries += 1
    if (/near me|around me|nearby|within \d+ mi/i.test(q)) {
      nearMeQueries += 1
      nearMeImpressions += impr
    }
    if (/(sell|who buys|that buy|buys .* cards|trade[- ]?in)/i.test(q)) {
      sellOrBuyQueries += 1
      sellOrBuyImpressions += impr
    }
    if (/(psa|bgs|cgc|grad(e|ing)|appraisal|worth)/i.test(q)) {
      gradingOrAppraisalQueries += 1
      gradingOrAppraisalImpressions += impr
    }
    if (/pok[eé]mon/i.test(q)) {
      pokemonQueries += 1
      pokemonImpressions += impr
    }
    if (/(sports|baseball|basketball|football|hockey|soccer|topps|panini)/i.test(q)) {
      sportsQueries += 1
      sportsImpressions += impr
    }
    if (/(magic the gathering|magic cards|\bmtg\b|commander)/i.test(q)) {
      mtgQueries += 1
      mtgImpressions += impr
    }
    if (/(union arena|riftbound|lorcana|one piece|yugioh|yu-gi-oh|weiss schwarz|digimon|star wars unlimited|flesh and blood|vanguard|gundam|sorcery)/i.test(q)) {
      emergingTcgQueries += 1
      emergingTcgImpressions += impr
    }
    if (/(reviews?|legit|open now|open today|hours|phone|address)/i.test(q)) {
      reviewsOrHoursQueries += 1
      reviewsOrHoursImpressions += impr
    }
    if (/^(how|what|why|when|where|which|who|can|should|is|are|does|do)\b/i.test(q)) {
      questionQueries += 1
      questionImpressions += impr
    }
  }

  return {
    totalQueries: queryRows.length,
    queryImpressionsSum,
    clickedQueries,
    top10Queries,
    nearMeQueries,
    nearMeImpressions,
    sellOrBuyQueries,
    sellOrBuyImpressions,
    gradingOrAppraisalQueries,
    gradingOrAppraisalImpressions,
    pokemonQueries,
    pokemonImpressions,
    sportsQueries,
    sportsImpressions,
    mtgQueries,
    mtgImpressions,
    emergingTcgQueries,
    emergingTcgImpressions,
    reviewsOrHoursQueries,
    reviewsOrHoursImpressions,
    questionQueries,
    questionImpressions,
  }
}

function summarizeTotals(dateRows: GscSearchRow[]) {
  let clicks = 0
  let impressions = 0
  let weightedPos = 0
  for (const r of dateRows) {
    const c = r.clicks ?? 0
    const i = r.impressions ?? 0
    const p = r.position ?? 0
    clicks += c
    impressions += i
    weightedPos += i * p
  }
  return {
    clicks,
    impressions,
    ctrPct: impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0,
    avgPosition: impressions > 0 ? Number((weightedPos / impressions).toFixed(2)) : 0,
  }
}

function escMd(value: string): string {
  return value.replaceAll("|", "\\|").replace(/\s+/g, " ").trim()
}

function renderMarkdown(payload: {
  generatedAt: string
  siteUrl: string
  permissionLevel: string
  startDate: string
  endDate: string
  totals: ReturnType<typeof summarizeTotals>
  dateRows: GscSearchRow[]
  countryRows: GscSearchRow[]
  deviceRows: GscSearchRow[]
  pageRows: GscSearchRow[]
  queryRows: GscSearchRow[]
  byState: Record<string, BucketSummary>
  byType: Record<string, BucketSummary>
  querySummary: QueryIntentSummary
  sitemaps: GscSitemapEntry[]
  sitemapsWarning?: string
  inspections: InspectResult[]
}): string {
  const highImpLowCtr = payload.queryRows
    .filter((r) => {
      const impr = r.impressions ?? 0
      const pos = r.position ?? 99
      const ctr = r.ctr ?? 0
      return impr >= 300 && pos <= 12 && ctr < 0.01
    })
    .sort((a, b) => (b.impressions ?? 0) - (a.impressions ?? 0))
    .slice(0, 25)

  const blogAndNearMePages = payload.pageRows
    .filter((r) => {
      const u = r.keys?.[0] ?? ""
      return /\/(blog|near-me)(\/|$)/.test(u)
    })
    .sort((a, b) => (b.impressions ?? 0) - (a.impressions ?? 0))

  const lines: string[] = [
    `# CardShopDir.com — GSC API Snapshot (${payload.endDate})`,
    "",
    `- **Generated**: \`${payload.generatedAt}\``,
    `- **Property**: \`${payload.siteUrl}\` (\`${payload.permissionLevel}\`)`,
    `- **Range**: \`${payload.startDate}\` → \`${payload.endDate}\` (\`dataState: all\`)`,
    `- **Rows Pulled**: \`${payload.pageRows.length}\` pages · \`${payload.queryRows.length}\` queries`,
    "",
    "## Totals",
    "| Clicks | Impressions | CTR | Avg Position |",
    "| :---: | :---: | :---: | :---: |",
    `| ${payload.totals.clicks} | ${payload.totals.impressions} | ${payload.totals.ctrPct}% | ${payload.totals.avgPosition} |`,
    "",
    "## By Date (Recent 31 rows)",
    "| Date | Clicks | Impressions | CTR | Position |",
    "| :--- | :---: | :---: | :---: | :---: |",
    ...payload.dateRows.slice(-31).map((r) => {
      const ctr = `${((r.ctr ?? 0) * 100).toFixed(2)}%`
      return `| ${r.keys?.[0] ?? ""} | ${r.clicks ?? 0} | ${r.impressions ?? 0} | ${ctr} | ${(r.position ?? 0).toFixed(2)} |`
    }),
    "",
    "## By Device",
    "| Device | Clicks | Impressions | CTR | Position |",
    "| :--- | :---: | :---: | :---: | :---: |",
    ...payload.deviceRows.map((r) => {
      const ctr = `${((r.ctr ?? 0) * 100).toFixed(2)}%`
      return `| ${r.keys?.[0] ?? ""} | ${r.clicks ?? 0} | ${r.impressions ?? 0} | ${ctr} | ${(r.position ?? 0).toFixed(2)} |`
    }),
    "",
    "## Top Countries",
    "| Country | Clicks | Impressions | CTR | Position |",
    "| :--- | :---: | :---: | :---: | :---: |",
    ...payload.countryRows
      .slice()
      .sort((a, b) => (b.impressions ?? 0) - (a.impressions ?? 0))
      .slice(0, 10)
      .map((r) => {
        const ctr = `${((r.ctr ?? 0) * 100).toFixed(2)}%`
        return `| ${r.keys?.[0] ?? ""} | ${r.clicks ?? 0} | ${r.impressions ?? 0} | ${ctr} | ${(r.position ?? 0).toFixed(2)} |`
      }),
    "",
    "## By Page Type",
    "| Type | Pages | Clicks | Impressions | CTR | Avg Position |",
    "| :--- | :---: | :---: | :---: | :---: | :---: |",
    ...Object.entries(payload.byType).map(([type, b]) => {
      const ctr = b.impressions > 0 ? `${((b.clicks / b.impressions) * 100).toFixed(2)}%` : "0.00%"
      return `| \`${type}\` | ${b.pages} | ${b.clicks} | ${b.impressions} | ${ctr} | ${b.avgPosition} |`
    }),
    "",
    "## By State (Top 20)",
    "| State | Pages | Clicks | Impressions | Avg Position |",
    "| :---: | :---: | :---: | :---: | :---: |",
    ...Object.entries(payload.byState)
      .slice(0, 20)
      .map(
        ([state, b]) =>
          `| \`${state}\` | ${b.pages} | ${b.clicks} | ${b.impressions} | ${b.avgPosition} |`
      ),
    "",
    "## Query Intent Summary",
    "| Metric | Count | Impressions |",
    "| :--- | :---: | :---: |",
    `| Total Public Queries | ${payload.querySummary.totalQueries} | ${payload.querySummary.queryImpressionsSum} |`,
    `| Top 10 (Pos ≤ 10) | ${payload.querySummary.top10Queries} | — |`,
    `| Clicked Queries | ${payload.querySummary.clickedQueries} | — |`,
    `| \`near me\` / \`around me\` / \`within X mi\` | ${payload.querySummary.nearMeQueries} | ${payload.querySummary.nearMeImpressions} |`,
    `| \`sell / who buys / trade-in\` | ${payload.querySummary.sellOrBuyQueries} | ${payload.querySummary.sellOrBuyImpressions} |`,
    `| \`grading / psa / bgs / cgc / appraisal\` | ${payload.querySummary.gradingOrAppraisalQueries} | ${payload.querySummary.gradingOrAppraisalImpressions} |`,
    `| \`pokemon\` | ${payload.querySummary.pokemonQueries} | ${payload.querySummary.pokemonImpressions} |`,
    `| \`sports / baseball / basketball / football\` | ${payload.querySummary.sportsQueries} | ${payload.querySummary.sportsImpressions} |`,
    `| \`mtg / magic the gathering / commander\` | ${payload.querySummary.mtgQueries} | ${payload.querySummary.mtgImpressions} |`,
    `| \`emerging TCGs (union arena, riftbound, lorcana, one piece, ...)\` | ${payload.querySummary.emergingTcgQueries} | ${payload.querySummary.emergingTcgImpressions} |`,
    `| \`reviews / legit / open now / hours\` | ${payload.querySummary.reviewsOrHoursQueries} | ${payload.querySummary.reviewsOrHoursImpressions} |`,
    `| \`question queries (how/what/where/who/...)\` | ${payload.querySummary.questionQueries} | ${payload.querySummary.questionImpressions} |`,
    "",
    "## Sitemaps",
  ]

  if (payload.sitemapsWarning) {
    lines.push(`> Warning: ${payload.sitemapsWarning}`, "")
  } else if (payload.sitemaps.length === 0) {
    lines.push("_No sitemaps returned_", "")
  } else {
    lines.push(
      "| Path | Type | Submitted | Last Downloaded | Errors | Warnings |",
      "| :--- | :---: | :---: | :---: | :---: | :---: |"
    )
    for (const sm of payload.sitemaps) {
      const submitted =
        sm.contents?.reduce((acc, c) => acc + Number(c.submitted ?? 0), 0) ?? 0
      lines.push(
        `| \`${sm.path}\` | ${sm.isSitemapsIndex ? "index" : sm.type || "sitemap"} | ${submitted} | ${sm.lastDownloaded ?? "—"} | ${sm.errors ?? "0"} | ${sm.warnings ?? "0"} |`
      )
    }
    lines.push("")
  }

  lines.push(
    "## Top 25 Queries by Clicks",
    "| Query | Clicks | Impressions | CTR | Position |",
    "| :--- | :---: | :---: | :---: | :---: |",
    ...payload.queryRows
      .slice()
      .sort((a, b) => (b.clicks ?? 0) - (a.clicks ?? 0) || (b.impressions ?? 0) - (a.impressions ?? 0))
      .slice(0, 25)
      .map(
        (r) =>
          `| \`${escMd(r.keys?.[0] ?? "")}\` | ${r.clicks ?? 0} | ${r.impressions ?? 0} | ${((r.ctr ?? 0) * 100).toFixed(2)}% | ${(r.position ?? 0).toFixed(2)} |`
      ),
    "",
    "## Top 25 Queries by Impressions",
    "| Query | Clicks | Impressions | CTR | Position |",
    "| :--- | :---: | :---: | :---: | :---: |",
    ...payload.queryRows
      .slice()
      .sort((a, b) => (b.impressions ?? 0) - (a.impressions ?? 0))
      .slice(0, 25)
      .map(
        (r) =>
          `| \`${escMd(r.keys?.[0] ?? "")}\` | ${r.clicks ?? 0} | ${r.impressions ?? 0} | ${((r.ctr ?? 0) * 100).toFixed(2)}% | ${(r.position ?? 0).toFixed(2)} |`
      ),
    "",
    "## High-Impression Low-CTR Opportunities (Impr ≥ 300, Pos ≤ 12, CTR < 1%)",
    "| Query | Clicks | Impressions | CTR | Position |",
    "| :--- | :---: | :---: | :---: | :---: |",
    ...(highImpLowCtr.length > 0
      ? highImpLowCtr.map(
          (r) =>
            `| \`${escMd(r.keys?.[0] ?? "")}\` | ${r.clicks ?? 0} | ${r.impressions ?? 0} | ${((r.ctr ?? 0) * 100).toFixed(2)}% | ${(r.position ?? 0).toFixed(2)} |`
        )
      : ["_None_"]),
    "",
    "## Top 25 Pages by Clicks",
    "| Page | Clicks | Impressions | CTR | Position |",
    "| :--- | :---: | :---: | :---: | :---: |",
    ...payload.pageRows
      .slice()
      .sort((a, b) => (b.clicks ?? 0) - (a.clicks ?? 0) || (b.impressions ?? 0) - (a.impressions ?? 0))
      .slice(0, 25)
      .map(
        (r) =>
          `| \`${escMd((r.keys?.[0] ?? "").replace(/^https?:\/\/[^/]+/, ""))}\` | ${r.clicks ?? 0} | ${r.impressions ?? 0} | ${((r.ctr ?? 0) * 100).toFixed(2)}% | ${(r.position ?? 0).toFixed(2)} |`
      ),
    "",
    "## Top 25 Pages by Impressions",
    "| Page | Clicks | Impressions | CTR | Position |",
    "| :--- | :---: | :---: | :---: | :---: |",
    ...payload.pageRows
      .slice()
      .sort((a, b) => (b.impressions ?? 0) - (a.impressions ?? 0))
      .slice(0, 25)
      .map(
        (r) =>
          `| \`${escMd((r.keys?.[0] ?? "").replace(/^https?:\/\/[^/]+/, ""))}\` | ${r.clicks ?? 0} | ${r.impressions ?? 0} | ${((r.ctr ?? 0) * 100).toFixed(2)}% | ${(r.position ?? 0).toFixed(2)} |`
      ),
    "",
    "## Blog & `/near-me` Performance Slice",
    "| Page | Clicks | Impressions | CTR | Position |",
    "| :--- | :---: | :---: | :---: | :---: |",
    ...(blogAndNearMePages.length > 0
      ? blogAndNearMePages.map(
          (r) =>
            `| \`${escMd((r.keys?.[0] ?? "").replace(/^https?:\/\/[^/]+/, ""))}\` | ${r.clicks ?? 0} | ${r.impressions ?? 0} | ${((r.ctr ?? 0) * 100).toFixed(2)}% | ${(r.position ?? 0).toFixed(2)} |`
        )
      : ["_None_"]),
    ""
  )

  if (payload.inspections.length > 0) {
    lines.push(
      "## URL Inspection Results",
      "| URL | Indexed | Verdict | Coverage State | Last Crawl |",
      "| :--- | :---: | :---: | :--- | :--- |"
    )
    for (const item of payload.inspections) {
      lines.push(
        `| \`${escMd(item.url)}\` | ${item.indexed ? "yes" : "no"} | ${item.verdict ?? "—"} | ${escMd(item.error ? `${item.coverageState}: ${item.error}` : item.coverageState)} | ${item.lastCrawlTime ?? "—"} |`
      )
    }
    lines.push("")
  }

  return lines.join("\n").trimEnd() + "\n"
}

async function main(): Promise<void> {
  const opts = parseArgs(process.argv.slice(2))
  if (opts.help) {
    printHelp()
    return
  }

  const clientId = process.env.GSC_OAUTH_CLIENT_ID?.trim()
  const clientSecret = process.env.GSC_OAUTH_CLIENT_SECRET?.trim()
  const refreshToken = process.env.GSC_REFRESH_TOKEN?.trim()
  const configuredProperty =
    opts.property || process.env.GSC_PROPERTY_URL?.trim() || DEFAULT_PROPERTY_URL

  const missing: string[] = []
  if (!clientId) missing.push("GSC_OAUTH_CLIENT_ID")
  if (!clientSecret) missing.push("GSC_OAUTH_CLIENT_SECRET")
  if (!refreshToken) missing.push("GSC_REFRESH_TOKEN")
  if (missing.length > 0) {
    console.error(getMissingEnvMessage(missing))
    process.exit(1)
  }

  const accessToken = await fetchAccessToken(clientId!, clientSecret!, refreshToken!)
  const sites = await listSites(accessToken)

  if (opts.listSites) {
    console.log("Accessible GSC properties:")
    if (sites.length === 0) {
      console.log("  (none)")
    } else {
      for (const s of sites) {
        console.log(`  - ${s.siteUrl} (${s.permissionLevel})`)
      }
    }
    return
  }

  const resolved = resolvePropertyUrl(sites, configuredProperty)
  if (resolved.autoMatched) {
    console.log(
      `Property "${configuredProperty}" not found verbatim; auto-matched "${resolved.siteUrl}" (${resolved.permissionLevel}).`
    )
  } else {
    console.log(`Verified GSC property: ${resolved.siteUrl} (${resolved.permissionLevel})`)
  }

  const endDate = opts.endDate ?? opts.date
  const startDate = opts.startDate ?? addDays(endDate, -(opts.days - 1))
  if (startDate > endDate) {
    throw new Error(`Invalid date range: start (${startDate}) must be <= end (${endDate})`)
  }

  const [
    dateRows,
    countryRows,
    deviceRows,
    pageRows,
    queryRows,
    queryPageRows,
    sitemapsResult,
  ] = await Promise.all([
    querySearchAnalytics(accessToken, resolved.siteUrl, startDate, endDate, ["date"], 500),
    querySearchAnalytics(accessToken, resolved.siteUrl, startDate, endDate, ["country"], 250),
    querySearchAnalytics(accessToken, resolved.siteUrl, startDate, endDate, ["device"], 10),
    querySearchAnalytics(
      accessToken,
      resolved.siteUrl,
      startDate,
      endDate,
      ["page"],
      opts.rowLimit
    ),
    querySearchAnalytics(
      accessToken,
      resolved.siteUrl,
      startDate,
      endDate,
      ["query"],
      opts.rowLimit
    ),
    querySearchAnalytics(
      accessToken,
      resolved.siteUrl,
      startDate,
      endDate,
      ["query", "page"],
      Math.min(opts.rowLimit, MAX_QUERY_PAGE_ROWS)
    ),
    fetchSitemaps(accessToken, resolved.siteUrl),
  ])

  const inspections: InspectResult[] = []
  for (const url of opts.inspectUrls) {
    inspections.push(await inspectUrl(accessToken, resolved.siteUrl, url))
  }

  const totals = summarizeTotals(dateRows)
  const { byState, byType } = aggregatePages(pageRows)
  const querySummary = summarizeQueries(queryRows)
  const generatedAt = new Date().toISOString()

  const usRow = countryRows.find((r) => r.keys?.[0]?.toLowerCase() === "usa")
  const usSummary = usRow
    ? `US: ${usRow.impressions ?? 0} impr / ${usRow.clicks ?? 0} clicks / pos ${(usRow.position ?? 0).toFixed(2)}`
    : "US: n/a"

  console.log(`\n=== GSC [${startDate} -> ${endDate}] (${resolved.siteUrl}) ===`)
  console.log(
    `Totals   : clicks=${totals.clicks} impressions=${totals.impressions} ctr=${totals.ctrPct}% avgPos=${totals.avgPosition} (${usSummary})`
  )
  console.log(
    `Scale    : pages=${pageRows.length} queries=${queryRows.length} queryPages=${queryPageRows.length} top10Queries=${querySummary.top10Queries}`
  )
  console.log(
    `By Type  : ${Object.entries(byType)
      .map(([k, v]) => `${k}(p=${v.pages},c=${v.clicks},i=${v.impressions},pos=${v.avgPosition})`)
      .join(" | ")}`
  )
  console.log(
    `Sitemaps : ${
      sitemapsResult.warning
        ? `warning (${sitemapsResult.warning})`
        : `${sitemapsResult.sitemaps.length} entries`
    }`
  )
  for (const sm of sitemapsResult.sitemaps) {
    const submitted =
      sm.contents?.reduce((acc, c) => acc + Number(c.submitted ?? 0), 0) ?? 0
    console.log(
      `  - ${sm.path} | submitted=${submitted} | lastDownloaded=${sm.lastDownloaded ?? "—"} | errors=${sm.errors ?? "0"} | warnings=${sm.warnings ?? "0"}`
    )
  }
  if (inspections.length > 0) {
    console.log("URL Inspections:")
    for (const item of inspections) {
      console.log(
        `  - ${item.url} | indexed=${item.indexed} | state=${item.coverageState}${item.error ? ` (${item.error})` : ""}`
      )
    }
  }

  if (!opts.noSave) {
    const folderName = opts.suffix
      ? `${opts.date}-gsc-api-${opts.suffix}`
      : `${opts.date}-gsc-api`
    const outDir = resolve(process.cwd(), "..", "growth", "exports", folderName)
    mkdirSync(outDir, { recursive: true })

    const payload = {
      generatedAt,
      siteUrl: resolved.siteUrl,
      permissionLevel: resolved.permissionLevel,
      startDate,
      endDate,
      totals,
      byState,
      byType,
      querySummary,
      sitemaps: sitemapsResult.sitemaps,
      sitemapsWarning: sitemapsResult.warning,
      inspections,
      dateRows,
      countryRows,
      deviceRows,
      pageRows,
      queryRows,
      queryPageRows,
    }
    const jsonPath = resolve(outDir, "gsc-snapshot.json")
    const mdPath = resolve(outDir, "summary.md")
    writeFileSync(jsonPath, JSON.stringify(payload, null, 2) + "\n", "utf8")
    writeFileSync(mdPath, renderMarkdown(payload), "utf8")

    console.log(`\nSaved GSC snapshot to:`)
    console.log(`  - ${jsonPath}`)
    console.log(`  - ${mdPath}`)
  }
}

main().catch((err) => {
  console.error("Failed to pull GSC analytics:", err instanceof Error ? err.message : err)
  process.exit(1)
})
