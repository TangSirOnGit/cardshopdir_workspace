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

const DEFAULT_BASE_URL = "https://info.ewaltech.com"
const DEFAULT_WEBSITE_ID = "f07e2a7b-21d8-42de-9f66-037fb2806852"
const REQUEST_TIMEOUT_MS = 45_000
const DEFAULT_METRIC_LIMIT = 100
const METRIC_TYPES = [
  "referrer",
  "country",
  "path",
  "browser",
  "device",
  "event",
] as const
const GOOGLE_METRIC_TYPES = ["path", "country", "browser", "event"] as const

// Strict commercial / outbound conversion events tracked in CardShopDir.
// Passive impression events (home_nearby_result, near_me_ip_result) and
// failure/utility events (near_me_locate_failed, search, shop_share) are
// excluded from outboundClicks but still printed in Custom Events tables.
const OUTBOUND_EVENTS = new Set([
  "affiliate_click",
  "shop_outbound",
  "advertise_buy_click",
  "advertise_cta_click",
])

type MetricType = (typeof METRIC_TYPES)[number]

interface UmamiMetricEntry {
  x?: string | null
  y?: number | null
}

interface ParsedMetricEntry {
  x: string
  y: number
}

interface RawStatValue {
  value?: number
}

interface RawUmamiStatsResponse {
  pageviews?: number | RawStatValue
  visitors?: number | RawStatValue
  visits?: number | RawStatValue
  bounces?: number | RawStatValue
  totaltime?: number | RawStatValue
  data?: {
    pageviews?: number | RawStatValue
    visitors?: number | RawStatValue
    visits?: number | RawStatValue
    bounces?: number | RawStatValue
    totaltime?: number | RawStatValue
  }
}

interface UmamiStatsSummary {
  pageviews: number | null
  visitors: number | null
  visits: number | null
  bounces: number | null
  totaltime: number | null
  bounceRatePct: number | null
  avgVisitDurationSec: number | null
}

interface WindowMetrics {
  referrer: ParsedMetricEntry[]
  country: ParsedMetricEntry[]
  path: ParsedMetricEntry[]
  browser: ParsedMetricEntry[]
  device: ParsedMetricEntry[]
  event: ParsedMetricEntry[]
}

interface GoogleOrganicSlice {
  filterUsed: string | null
  stats: UmamiStatsSummary | null
  metrics: {
    path: ParsedMetricEntry[]
    country: ParsedMetricEntry[]
    browser: ParsedMetricEntry[]
    event: ParsedMetricEntry[]
  }
  outboundClicks: number
  warning?: string
}

interface EventDataBreakdown {
  affiliatePartner: ParsedMetricEntry[]
  affiliateCategory: ParsedMetricEntry[]
  affiliatePlacement: ParsedMetricEntry[]
  affiliateLabel: ParsedMetricEntry[]
  homeNearbyLocated: ParsedMetricEntry[]
  nearMeIpLocated: ParsedMetricEntry[]
  warning?: string
}

interface WindowSnapshot {
  window: string
  startAt: string
  endAt: string
  stats: UmamiStatsSummary
  metrics: WindowMetrics
  outboundClicks: number
  eventData: EventDataBreakdown
  googleOrganic: GoogleOrganicSlice
}

interface CliOptions {
  help: boolean
  windows: string[]
  days?: number
  start?: string
  end?: string
  unit?: string
  limit: number
  noSave: boolean
  date: string
}

function formatLocalDate(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function printHelp(): void {
  console.log(`Usage: bun run growth:umami -- [options]

Pull Umami Analytics stats, Google organic slices, and conversion/outbound events
for CardShopDir.com growth check-ins.

Environment variables (loaded from .env.local, .env, ../.env.local, ../.env):
  UMAMI_BASE_URL       Umami server URL (default: ${DEFAULT_BASE_URL})
  UMAMI_WEBSITE_ID     Website UUID (default: NEXT_PUBLIC_UMAMI_WEBSITE_ID or ${DEFAULT_WEBSITE_ID})
  UMAMI_TOKEN          Bearer token (read-only/API token), OR set username/password below
  UMAMI_USERNAME       Optional login username (used when UMAMI_TOKEN is unset)
  UMAMI_PASSWORD       Optional login password (used when UMAMI_TOKEN is unset)

Options:
  --windows <list>     Comma-separated windows (default: 24h,7d,30d). Supports <N>h or <N>d.
  --days <N>           Pull a single <N>d window ending now (overrides --windows).
  --start <YYYY-MM-DD> Explicit start date (UTC start of day; used with --end).
  --end <YYYY-MM-DD>   Explicit end date (UTC end of day; defaults to today).
  --unit <unit>        Optional unit metadata hint (e.g. hour, day) for snapshot context.
  --limit <N>          Max rows per metric endpoint (1..500, default: ${DEFAULT_METRIC_LIMIT}).
  --date <YYYY-MM-DD>  Override export folder date under growth/exports/ (default: today).
  --no-save            Print summary to stdout without writing export files.
  --help, -h           Show this help message.

Examples:
  bun run growth:umami
  bun run growth:umami -- --windows 24h,7d,30d,90d
  bun run growth:umami -- --days 7
  bun run growth:umami -- --start 2026-12-01 --end 2026-12-31
  bun run growth:umami -- --no-save`)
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
    windows: ["24h", "7d", "30d"],
    limit: DEFAULT_METRIC_LIMIT,
    noSave: false,
    date: formatLocalDate(),
  }

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--help" || arg === "-h") {
      opts.help = true
    } else if (arg === "--no-save") {
      opts.noSave = true
    } else if (arg === "--windows") {
      const val = argv[++i]
      if (!val) throw new Error("Missing value for --windows")
      opts.windows = val
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    } else if (arg.startsWith("--windows=")) {
      opts.windows = arg
        .slice("--windows=".length)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    } else if (arg === "--days") {
      opts.days = parseIntRange("--days", argv[++i], 1, 365)
    } else if (arg.startsWith("--days=")) {
      opts.days = parseIntRange("--days", arg.slice("--days=".length), 1, 365)
    } else if (arg === "--start") {
      opts.start = parseDateArg("--start", argv[++i])
    } else if (arg.startsWith("--start=")) {
      opts.start = parseDateArg("--start", arg.slice("--start=".length))
    } else if (arg === "--end") {
      opts.end = parseDateArg("--end", argv[++i])
    } else if (arg.startsWith("--end=")) {
      opts.end = parseDateArg("--end", arg.slice("--end=".length))
    } else if (arg === "--unit") {
      const val = argv[++i]?.trim()
      if (!val) throw new Error("Missing value for --unit")
      opts.unit = val
    } else if (arg.startsWith("--unit=")) {
      const val = arg.slice("--unit=".length).trim()
      if (!val) throw new Error("Missing value for --unit")
      opts.unit = val
    } else if (arg === "--limit") {
      opts.limit = parseIntRange("--limit", argv[++i], 1, 500)
    } else if (arg.startsWith("--limit=")) {
      opts.limit = parseIntRange("--limit", arg.slice("--limit=".length), 1, 500)
    } else if (arg === "--date") {
      opts.date = parseDateArg("--date", argv[++i])
    } else if (arg.startsWith("--date=")) {
      opts.date = parseDateArg("--date", arg.slice("--date=".length))
    } else {
      throw new Error(`Unknown argument: ${arg}`)
    }
  }

  if (!opts.start && !opts.days && opts.windows.length === 0) {
    throw new Error("--windows must specify at least one window (e.g. 24h,7d,30d)")
  }

  return opts
}

function parseWindowDurationMs(label: string): number {
  const match = /^(\d+)([hd])$/i.exec(label.trim())
  if (!match) {
    throw new Error(
      `Invalid window "${label}". Expected format like 24h, 7d, or 30d.`
    )
  }
  const amount = Number(match[1])
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error(`Window "${label}" must be a positive number.`)
  }
  const unit = match[2].toLowerCase()
  return unit === "h" ? amount * 60 * 60 * 1000 : amount * 24 * 60 * 60 * 1000
}

function extractMetricValue(
  raw: number | RawStatValue | undefined
): number | null {
  const value = typeof raw === "number" ? raw : raw?.value
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : null
}

function normalizeStats(raw: RawUmamiStatsResponse): UmamiStatsSummary {
  const source = raw.data ?? raw
  const pageviews = extractMetricValue(source.pageviews ?? raw.pageviews)
  const visitors = extractMetricValue(source.visitors ?? raw.visitors)
  const visits = extractMetricValue(source.visits ?? raw.visits)
  const bounces = extractMetricValue(source.bounces ?? raw.bounces)
  const totaltime = extractMetricValue(source.totaltime ?? raw.totaltime)

  const bounceRatePct =
    visits !== null && visits > 0 && bounces !== null
      ? Number(((bounces / visits) * 100).toFixed(1))
      : null
  const avgVisitDurationSec =
    visits !== null && visits > 0 && totaltime !== null
      ? Number((totaltime / visits).toFixed(1))
      : null

  return {
    pageviews,
    visitors,
    visits,
    bounces,
    totaltime,
    bounceRatePct,
    avgVisitDurationSec,
  }
}

function normalizeMetrics(raw: unknown): ParsedMetricEntry[] {
  if (!Array.isArray(raw)) return []
  const out: ParsedMetricEntry[] = []
  for (const item of raw as UmamiMetricEntry[]) {
    const x = typeof item?.x === "string" ? item.x : ""
    const y = typeof item?.y === "number" && Number.isFinite(item.y) ? item.y : 0
    if (y > 0) {
      out.push({ x: x || "(direct/none)", y })
    }
  }
  return out
}

function isOutboundEvent(name: string): boolean {
  return OUTBOUND_EVENTS.has(name.toLowerCase())
}

function countOutboundClicks(events: ParsedMetricEntry[]): number {
  return events.reduce(
    (sum, e) => (isOutboundEvent(e.x) ? sum + e.y : sum),
    0
  )
}

async function loginUmami(
  baseUrl: string,
  username: string,
  password: string
): Promise<string> {
  const url = new URL("/api/auth/login", baseUrl)
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ username, password }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  if (!res.ok) {
    throw new Error(`Umami login failed with status ${res.status}`)
  }
  const data = (await res.json()) as { token?: string }
  if (!data.token) {
    throw new Error("Umami login succeeded but returned no token")
  }
  return data.token
}

async function umamiGet<T>(
  baseUrl: string,
  path: string,
  token: string,
  params: Record<string, string>
): Promise<T> {
  const url = new URL(path, baseUrl)
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v)
  }

  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })

  if (!res.ok) {
    throw new Error(`Umami GET ${url.pathname} failed with status ${res.status}`)
  }

  return (await res.json()) as T
}

async function fetchStats(
  baseUrl: string,
  websiteId: string,
  token: string,
  startAt: number,
  endAt: number,
  extraParams: Record<string, string> = {}
): Promise<UmamiStatsSummary> {
  const raw = await umamiGet<RawUmamiStatsResponse>(
    baseUrl,
    `/api/websites/${encodeURIComponent(websiteId)}/stats`,
    token,
    {
      startAt: String(startAt),
      endAt: String(endAt),
      ...extraParams,
    }
  )
  return normalizeStats(raw)
}

async function fetchMetrics(
  baseUrl: string,
  websiteId: string,
  token: string,
  startAt: number,
  endAt: number,
  type: MetricType,
  limit: number,
  extraParams: Record<string, string> = {}
): Promise<ParsedMetricEntry[]> {
  const raw = await umamiGet<unknown>(
    baseUrl,
    `/api/websites/${encodeURIComponent(websiteId)}/metrics`,
    token,
    {
      startAt: String(startAt),
      endAt: String(endAt),
      type,
      limit: String(limit),
      ...extraParams,
    }
  )
  return normalizeMetrics(raw)
}

function hasGoogleReferrer(referrers: ParsedMetricEntry[]): boolean {
  return referrers.some(
    (entry) => entry.x.toLowerCase().includes("google") && entry.y > 0
  )
}

async function fetchGoogleSlice(
  baseUrl: string,
  websiteId: string,
  token: string,
  startAt: number,
  endAt: number,
  limit: number,
  referrers: ParsedMetricEntry[]
): Promise<GoogleOrganicSlice> {
  const candidates = ["eq.google.com", "google.com"]
  const expectGoogle = hasGoogleReferrer(referrers)
  let lastWarning: string | undefined

  for (const filterValue of candidates) {
    try {
      const extra = { referrer: filterValue }
      const [stats, path, country, browser, event] = await Promise.all([
        fetchStats(baseUrl, websiteId, token, startAt, endAt, extra),
        ...GOOGLE_METRIC_TYPES.map((type) =>
          fetchMetrics(baseUrl, websiteId, token, startAt, endAt, type, limit, extra)
        ),
      ])

      const slice: GoogleOrganicSlice = {
        filterUsed: filterValue,
        stats,
        metrics: { path, country, browser, event },
        outboundClicks: countOutboundClicks(event),
      }

      if ((stats.visits ?? 0) > 0 || !expectGoogle || filterValue === "google.com") {
        if (expectGoogle && (stats.visits ?? 0) === 0) {
          slice.warning =
            "Full-site referrers include Google, but both eq.google.com and google.com filters returned 0 visits."
        }
        return slice
      }
    } catch (err) {
      lastWarning = err instanceof Error ? err.message : String(err)
    }
  }

  return {
    filterUsed: null,
    stats: null,
    metrics: { path: [], country: [], browser: [], event: [] },
    outboundClicks: 0,
    warning: lastWarning ?? "Google referrer filter requests failed.",
  }
}

async function fetchEventDataValues(
  baseUrl: string,
  websiteId: string,
  token: string,
  startAt: number,
  endAt: number,
  eventName: string,
  propertyName: string
): Promise<ParsedMetricEntry[]> {
  const raw = await umamiGet<unknown>(
    baseUrl,
    `/api/websites/${encodeURIComponent(websiteId)}/event-data/values`,
    token,
    {
      startAt: String(startAt),
      endAt: String(endAt),
      event: eventName,
      propertyName,
    }
  )
  if (!Array.isArray(raw)) return []
  const out: ParsedMetricEntry[] = []
  for (const item of raw as Array<{
    value?: unknown
    total?: unknown
    x?: unknown
    y?: unknown
  }>) {
    const labelRaw = item?.value ?? item?.x
    const countRaw = item?.total ?? item?.y
    const x =
      labelRaw === null || labelRaw === undefined ? "" : String(labelRaw)
    const y = typeof countRaw === "number" && Number.isFinite(countRaw) ? countRaw : Number(countRaw)
    if (Number.isFinite(y) && y > 0) {
      out.push({ x: x || "(empty)", y })
    }
  }
  return out.sort((a, b) => b.y - a.y)
}

async function fetchEventDataBreakdown(
  baseUrl: string,
  websiteId: string,
  token: string,
  startAt: number,
  endAt: number
): Promise<EventDataBreakdown> {
  const warnings: string[] = []
  const safe = async (ev: string, prop: string) => {
    try {
      return await fetchEventDataValues(
        baseUrl,
        websiteId,
        token,
        startAt,
        endAt,
        ev,
        prop
      )
    } catch (err) {
      warnings.push(
        `${ev}.${prop}: ${err instanceof Error ? err.message : String(err)}`
      )
      return []
    }
  }

  const [
    affiliatePartner,
    affiliateCategory,
    affiliatePlacement,
    affiliateLabel,
    homeNearbyLocated,
    nearMeIpLocated,
  ] = await Promise.all([
    safe("affiliate_click", "partner"),
    safe("affiliate_click", "category"),
    safe("affiliate_click", "placement"),
    safe("affiliate_click", "label"),
    safe("home_nearby_result", "located"),
    safe("near_me_ip_result", "located"),
  ])

  return {
    affiliatePartner,
    affiliateCategory,
    affiliatePlacement,
    affiliateLabel,
    homeNearbyLocated,
    nearMeIpLocated,
    ...(warnings.length > 0 ? { warning: warnings.slice(0, 3).join("; ") } : {}),
  }
}

async function pullRange(
  baseUrl: string,
  websiteId: string,
  token: string,
  windowLabel: string,
  startAt: number,
  endAt: number,
  limit: number
): Promise<WindowSnapshot> {
  const [stats, referrer, country, path, browser, device, event, eventData] =
    await Promise.all([
      fetchStats(baseUrl, websiteId, token, startAt, endAt),
      ...METRIC_TYPES.map((type) =>
        fetchMetrics(baseUrl, websiteId, token, startAt, endAt, type, limit)
      ),
      fetchEventDataBreakdown(baseUrl, websiteId, token, startAt, endAt),
    ])

  const googleOrganic = await fetchGoogleSlice(
    baseUrl,
    websiteId,
    token,
    startAt,
    endAt,
    limit,
    referrer
  )

  return {
    window: windowLabel,
    startAt: new Date(startAt).toISOString(),
    endAt: new Date(endAt).toISOString(),
    stats,
    metrics: { referrer, country, path, browser, device, event },
    outboundClicks: countOutboundClicks(event),
    eventData,
    googleOrganic,
  }
}

function fmtNum(val: number | null): string {
  return val === null ? "n/a" : String(val)
}

function fmtDuration(sec: number | null): string {
  if (sec === null) return "n/a"
  const rounded = Math.round(sec)
  const mins = Math.floor(rounded / 60)
  const rem = rounded % 60
  return mins > 0 ? `${mins}m ${rem}s` : `${rem}s`
}

function fmtPct(pct: number | null): string {
  return pct === null ? "n/a" : `${pct}%`
}

function renderMetricTable(title: string, items: ParsedMetricEntry[], limit = 15): string {
  const slice = items.slice(0, limit)
  if (slice.length === 0) return `#### ${title}\n_No data_\n`
  const rows = slice.map((e) => `| \`${e.x.replaceAll("|", "\\|")}\` | ${e.y} |`)
  return [`#### ${title}`, "| Key | Count |", "| :--- | :---: |", ...rows, ""].join("\n")
}

function renderMarkdown(
  dateLabel: string,
  baseUrl: string,
  websiteId: string,
  snapshots: WindowSnapshot[]
): string {
  const sections: string[] = [
    `# CardShopDir.com — Umami Snapshot (${dateLabel})`,
    "",
    `- **Generated**: \`${new Date().toISOString()}\``,
    `- **Instance**: \`${baseUrl}\``,
    `- **Website ID**: \`${websiteId}\``,
    "",
  ]

  for (const snap of snapshots) {
    sections.push(`## Window: \`${snap.window}\``)
    sections.push(`> \`${snap.startAt}\` → \`${snap.endAt}\``)
    sections.push("")
    sections.push("### Full-Site Overview")
    sections.push("| Visitors | Visits | Pageviews | Bounce Rate | Avg Duration | Outbound/Affiliate Clicks |")
    sections.push("| :---: | :---: | :---: | :---: | :---: | :---: |")
    sections.push(
      `| ${fmtNum(snap.stats.visitors)} | ${fmtNum(snap.stats.visits)} | ${fmtNum(snap.stats.pageviews)} | ${fmtPct(snap.stats.bounceRatePct)} | ${fmtDuration(snap.stats.avgVisitDurationSec)} | ${snap.outboundClicks} |`
    )
    sections.push("")

    sections.push(
      `### Google Organic Slice${snap.googleOrganic.filterUsed ? ` (\`referrer=${snap.googleOrganic.filterUsed}\`)` : ""}`
    )
    if (snap.googleOrganic.warning) {
      sections.push(`> Warning: ${snap.googleOrganic.warning}`)
      sections.push("")
    }
    if (snap.googleOrganic.stats) {
      const gs = snap.googleOrganic.stats
      sections.push("| Visitors | Visits | Pageviews | Bounce Rate | Avg Duration | Outbound/Affiliate Clicks |")
      sections.push("| :---: | :---: | :---: | :---: | :---: | :---: |")
      sections.push(
        `| ${fmtNum(gs.visitors)} | ${fmtNum(gs.visits)} | ${fmtNum(gs.pageviews)} | ${fmtPct(gs.bounceRatePct)} | ${fmtDuration(gs.avgVisitDurationSec)} | ${snap.googleOrganic.outboundClicks} |`
      )
      sections.push("")
    }

    sections.push(renderMetricTable("Top Countries (All)", snap.metrics.country, 10))
    sections.push(renderMetricTable("Top Referrers (All)", snap.metrics.referrer, 10))
    sections.push(renderMetricTable("Custom Events (All)", snap.metrics.event, 30))
    if (snap.eventData.warning) {
      sections.push(`> Event data note: ${snap.eventData.warning}\n`)
    }
    sections.push(renderMetricTable("Affiliate Clicks by Partner", snap.eventData.affiliatePartner, 10))
    sections.push(renderMetricTable("Affiliate Clicks by Category", snap.eventData.affiliateCategory, 10))
    sections.push(renderMetricTable("Affiliate Clicks by Placement", snap.eventData.affiliatePlacement, 10))
    sections.push(renderMetricTable("Affiliate Clicks by Label (Top 15)", snap.eventData.affiliateLabel, 15))
    sections.push(renderMetricTable("Home Nearby IP Located", snap.eventData.homeNearbyLocated, 5))
    sections.push(renderMetricTable("Near Me IP Located", snap.eventData.nearMeIpLocated, 5))
    sections.push(renderMetricTable("Devices (All)", snap.metrics.device, 10))
    sections.push(renderMetricTable("Top Paths (All)", snap.metrics.path, 25))
    sections.push(renderMetricTable("Top Google Landing Paths", snap.googleOrganic.metrics.path, 25))
    sections.push(renderMetricTable("Google Organic Browsers", snap.googleOrganic.metrics.browser, 10))
    sections.push(renderMetricTable("Google Organic Events", snap.googleOrganic.metrics.event, 30))
  }

  return sections.join("\n").trimEnd() + "\n"
}

function printConsoleSummary(snapshots: WindowSnapshot[]): void {
  for (const snap of snapshots) {
    console.log(`\n=== Umami [${snap.window}] (${snap.startAt} -> ${snap.endAt}) ===`)
    console.log(
      `All Site : visitors=${fmtNum(snap.stats.visitors)} visits=${fmtNum(snap.stats.visits)} pageviews=${fmtNum(snap.stats.pageviews)} bounce=${fmtPct(snap.stats.bounceRatePct)} avg=${fmtDuration(snap.stats.avgVisitDurationSec)} outbound=${snap.outboundClicks}`
    )
    if (snap.googleOrganic.stats) {
      const gs = snap.googleOrganic.stats
      console.log(
        `Google   : visitors=${fmtNum(gs.visitors)} visits=${fmtNum(gs.visits)} pageviews=${fmtNum(gs.pageviews)} bounce=${fmtPct(gs.bounceRatePct)} avg=${fmtDuration(gs.avgVisitDurationSec)} outbound=${snap.googleOrganic.outboundClicks} (filter=${snap.googleOrganic.filterUsed})`
      )
    } else {
      console.log("Google   : unavailable")
    }
    if (snap.googleOrganic.warning) {
      console.log(`Warning  : ${snap.googleOrganic.warning}`)
    }
    const fmtTop = (list: ParsedMetricEntry[], n = 5) =>
      list.length > 0 ? list.slice(0, n).map((e) => `${e.x}(${e.y})`).join(", ") : "none"
    console.log(`Countries: ${fmtTop(snap.metrics.country)}`)
    console.log(`Referrers: ${fmtTop(snap.metrics.referrer)}`)
    console.log(`Events   : ${fmtTop(snap.metrics.event, 12)}`)
    console.log(
      `Affil    : partner=[${fmtTop(snap.eventData.affiliatePartner)}] cat=[${fmtTop(snap.eventData.affiliateCategory)}] place=[${fmtTop(snap.eventData.affiliatePlacement)}]`
    )
    console.log(
      `Located  : home=[${fmtTop(snap.eventData.homeNearbyLocated)}] near-me=[${fmtTop(snap.eventData.nearMeIpLocated)}]`
    )
    if (snap.eventData.warning) {
      console.log(`EvWarn   : ${snap.eventData.warning}`)
    }
    console.log(`G-Paths  : ${fmtTop(snap.googleOrganic.metrics.path, 10)}`)
  }
}

async function main(): Promise<void> {
  const opts = parseArgs(process.argv.slice(2))
  if (opts.help) {
    printHelp()
    return
  }

  const baseUrl = (process.env.UMAMI_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(
    /\/+$/,
    ""
  )
  const websiteId =
    process.env.UMAMI_WEBSITE_ID?.trim() ||
    process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID?.trim() ||
    DEFAULT_WEBSITE_ID

  let token = process.env.UMAMI_TOKEN?.trim()
  if (!token) {
    const username = process.env.UMAMI_USERNAME?.trim()
    const password = process.env.UMAMI_PASSWORD?.trim()
    if (username && password) {
      token = await loginUmami(baseUrl, username, password)
    }
  }

  if (!token) {
    console.error(
      [
        "Missing Umami authentication environment variable(s).",
        "Set UMAMI_TOKEN (or both UMAMI_USERNAME and UMAMI_PASSWORD) in .env (gitignored) and re-run:",
        `  UMAMI_BASE_URL=${baseUrl}`,
        `  UMAMI_WEBSITE_ID=${websiteId}`,
        "  UMAMI_TOKEN=<your-umami-bearer-token>",
      ].join("\n")
    )
    process.exit(1)
  }

  const snapshots: WindowSnapshot[] = []
  if (opts.start) {
    const endDateStr = opts.end ?? opts.date
    const startAt = Date.parse(`${opts.start}T00:00:00.000Z`)
    const endAt = Date.parse(`${endDateStr}T23:59:59.999Z`)
    if (startAt > endAt) {
      throw new Error(`Invalid date range: start (${opts.start}) must be <= end (${endDateStr})`)
    }
    const label = `${opts.start}..${endDateStr}`
    snapshots.push(await pullRange(baseUrl, websiteId, token, label, startAt, endAt, opts.limit))
  } else {
    const windows = opts.days ? [`${opts.days}d`] : opts.windows
    const endAt = Date.now()
    for (const windowLabel of windows) {
      const startAt = endAt - parseWindowDurationMs(windowLabel)
      snapshots.push(
        await pullRange(baseUrl, websiteId, token, windowLabel, startAt, endAt, opts.limit)
      )
    }
  }

  printConsoleSummary(snapshots)

  if (!opts.noSave) {
    const outDir = resolve(process.cwd(), "..", "growth", "exports", `${opts.date}-umami`)
    mkdirSync(outDir, { recursive: true })

    const payload = {
      generatedAt: new Date().toISOString(),
      baseUrl,
      websiteId,
      ...(opts.unit ? { unit: opts.unit } : {}),
      windows: snapshots,
    }
    const jsonPath = resolve(outDir, "umami-snapshot.json")
    const mdPath = resolve(outDir, "summary.md")
    writeFileSync(jsonPath, JSON.stringify(payload, null, 2) + "\n", "utf8")
    writeFileSync(mdPath, renderMarkdown(opts.date, baseUrl, websiteId, snapshots), "utf8")

    console.log(`\nSaved Umami snapshot to:`)
    console.log(`  - ${jsonPath}`)
    console.log(`  - ${mdPath}`)
  }
}

main().catch((err) => {
  console.error("Failed to pull Umami analytics:", err instanceof Error ? err.message : err)
  process.exit(1)
})
