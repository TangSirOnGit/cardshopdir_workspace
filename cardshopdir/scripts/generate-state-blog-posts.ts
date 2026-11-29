/**
 * Generate "Best Card Shops in {State}" blog posts from live directory data.
 *
 * Every post is built from state-specific signals (city concentration, signature
 * games vs. the national mix, hours patterns, qualified top shops, neighbouring
 * states) and its structure/wording varies by state "archetype", so posts are
 * not find-and-replace copies of one another. Optional human notes in
 * data/blog-notes/{CODE}.html are appended as a "Local notes" section.
 *
 * Usage:
 *   bun run scripts/generate-state-blog-posts.ts                       # dry-run, prints summary + similarity report
 *   bun run scripts/generate-state-blog-posts.ts --out=/tmp/preview    # also write HTML files for review
 *   bun run scripts/generate-state-blog-posts.ts --states=CA,TX        # limit states
 *   bun run scripts/generate-state-blog-posts.ts --apply               # insert NEW posts only
 *   bun run scripts/generate-state-blog-posts.ts --apply --update      # also overwrite content of EXISTING slugs
 *   bun run scripts/generate-state-blog-posts.ts --apply --force       # apply even if the similarity gate fails
 *
 * Existing slugs are never touched unless --update is given.
 */
/// <reference types="node" />
import { db } from "../lib/db"
import {
  shops,
  shopGames,
  shopHours,
  games,
  posts,
  user,
} from "../lib/db/schema"
import { eq, sql, inArray } from "drizzle-orm"
import { stateName, shopTypeLabel } from "../lib/directory"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const DEFAULT_STATES = [
  "CA",
  "IL",
  "FL",
  "TX",
  "NY",
  "OH",
  "IN",
  "VA",
  "AL",
  "NC",
  "PA",
  "MA",
  "OR",
  "NM",
  "AZ",
  "AR",
  "IA",
  "WI",
  "GA",
  "MO",
  "NJ",
  "MD",
  "WA",
  "CO",
  "TN",
  "KY",
  "SC",
  "MN",
  "LA",
  "CT",
  "NV",
  "UT",
  "KS",
  "OK",
  "MS",
  "DE",
  "WV",
  "ID",
]
const AUTHOR_ID = "admin-cardshopdir"
const YEAR = new Date().getFullYear()
const MAX_AVG_SIMILARITY = 0.4
const WARN_PAIR_SIMILARITY = 0.6

const arg = (name: string) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1]
const flag = (name: string) => process.argv.includes(`--${name}`)
const apply = flag("apply")
const update = flag("update")
const force = flag("force")
const outDir = arg("out")
const STATES = arg("states")
  ? arg("states")!
      .split(",")
      .map((s) => s.trim().toUpperCase())
  : DEFAULT_STATES

const NEIGHBORS: Record<string, string[]> = {
  AL: ["FL", "GA", "MS", "TN"],
  AZ: ["CA", "NM", "NV", "UT", "CO"],
  AR: ["LA", "MO", "MS", "OK", "TN", "TX"],
  CA: ["AZ", "NV", "OR"],
  CO: ["KS", "NM", "OK", "UT", "WY", "NE"],
  CT: ["MA", "NY", "RI"],
  DE: ["MD", "NJ", "PA"],
  FL: ["AL", "GA"],
  GA: ["AL", "FL", "NC", "SC", "TN"],
  ID: ["MT", "NV", "OR", "UT", "WA", "WY"],
  IL: ["IN", "IA", "KY", "MO", "WI"],
  IN: ["IL", "KY", "MI", "OH"],
  IA: ["IL", "MN", "MO", "NE", "SD", "WI"],
  KS: ["CO", "MO", "NE", "OK"],
  KY: ["IL", "IN", "MO", "OH", "TN", "VA", "WV"],
  LA: ["AR", "MS", "TX"],
  MD: ["DE", "PA", "VA", "WV"],
  MA: ["CT", "NH", "NY", "RI", "VT"],
  MN: ["IA", "ND", "SD", "WI"],
  MS: ["AL", "AR", "LA", "TN"],
  MO: ["AR", "IL", "IA", "KS", "KY", "NE", "OK", "TN"],
  NV: ["AZ", "CA", "ID", "OR", "UT"],
  NJ: ["DE", "NY", "PA"],
  NM: ["AZ", "CO", "OK", "TX", "UT"],
  NY: ["CT", "MA", "NJ", "PA", "VT"],
  NC: ["GA", "SC", "TN", "VA"],
  OH: ["IN", "KY", "MI", "PA", "WV"],
  OK: ["AR", "CO", "KS", "MO", "NM", "TX"],
  OR: ["CA", "ID", "NV", "WA"],
  PA: ["DE", "MD", "NJ", "NY", "OH", "WV"],
  SC: ["GA", "NC"],
  TN: ["AL", "AR", "GA", "KY", "MS", "MO", "NC", "VA"],
  TX: ["AR", "LA", "NM", "OK"],
  UT: ["AZ", "CO", "ID", "NM", "NV", "WY"],
  VA: ["KY", "MD", "NC", "TN", "WV"],
  WA: ["ID", "OR"],
  WV: ["KY", "MD", "OH", "PA", "VA"],
  WI: ["IL", "IA", "MI", "MN"],
}

const slugify = (s: string) => s.toLowerCase().trim().replace(/\s+/g, "-")
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
const pct = (n: number, total: number) =>
  total ? Math.round((n / total) * 100) : 0
const list = (xs: string[]) =>
  xs.length <= 1
    ? xs.join("")
    : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`
function hash(s: string) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h
}
const pick = <T>(xs: T[], seed: string, salt = 0) =>
  xs[(hash(seed) + salt) % xs.length]
const vary = <T>(seed: string, salt: number, ...xs: T[]) =>
  xs[hash(seed + "#" + salt) % xs.length]
const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"],
    v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

interface ShopRow {
  id: number
  slug: string
  name: string
  city: string | null
  type: string
  rating: number | null
  reviews: number
  index: boolean
}

interface Nationals {
  stateCounts: Map<string, number>
  gameShare: Map<string, number>
  totalShops: number
}

async function loadNationals(): Promise<Nationals> {
  const sc = await db
    .select({ state: shops.state, n: sql<number>`count(*)::int` })
    .from(shops)
    .where(sql`${shops.state} is not null and ${shops.state} != ''`)
    .groupBy(shops.state)
  const gc = await db
    .select({
      slug: games.slug,
      n: sql<number>`count(distinct ${shopGames.shopId})::int`,
    })
    .from(games)
    .innerJoin(shopGames, eq(games.id, shopGames.gameId))
    .groupBy(games.slug)
  const totalShops = sc.reduce((a, r) => a + r.n, 0)
  return {
    stateCounts: new Map(sc.map((r) => [r.state!, r.n])),
    gameShare: new Map(gc.map((r) => [r.slug, r.n / totalShops])),
    totalShops,
  }
}

async function buildPost(code: string, nat: Nationals) {
  const full = stateName(code)
  const stateSlug = code.toLowerCase()

  const rows: ShopRow[] = (
    await db
      .select({
        id: shops.id,
        slug: shops.slug,
        name: shops.name,
        city: shops.city,
        type: shops.shopType,
        rating: shops.ratingValue,
        reviews: shops.reviewCount,
        index: shops.shouldIndex,
      })
      .from(shops)
      .where(eq(shops.state, code))
  ).map((r) => ({
    ...r,
    rating: r.rating ? Number(r.rating) : null,
    reviews: r.reviews ?? 0,
  }))
  const total = rows.length
  if (total < 10) return null

  const ids = rows.map((r) => r.id)
  const gameRows = await db
    .select({
      shopId: shopGames.shopId,
      slug: games.slug,
      name: games.displayName,
    })
    .from(shopGames)
    .innerJoin(games, eq(games.id, shopGames.gameId))
    .where(inArray(shopGames.shopId, ids))
  const hourRows = await db
    .select()
    .from(shopHours)
    .where(inArray(shopHours.shopId, ids))

  const gamesByShop = new Map<number, { slug: string; name: string }[]>()
  for (const g of gameRows) {
    const a = gamesByShop.get(g.shopId) ?? []
    a.push({ slug: g.slug, name: g.name })
    gamesByShop.set(g.shopId, a)
  }
  const hoursByShop = new Map<number, typeof hourRows>()
  for (const h of hourRows) {
    const a = hoursByShop.get(h.shopId) ?? []
    a.push(h)
    hoursByShop.set(h.shopId, a)
  }

  // ── Cities ──────────────────────────────────────────────
  const cityMap = new Map<string, ShopRow[]>()
  for (const r of rows)
    if (r.city) cityMap.set(r.city, [...(cityMap.get(r.city) ?? []), r])
  const cities = [...cityMap.entries()]
    .map(([city, s]) => ({ city, n: s.length, shops: s }))
    .sort((a, b) => b.n - a.n || a.city.localeCompare(b.city))
  const cityCount = cities.length
  const topCity = cities[0]
  const top3Share = pct(
    cities.slice(0, 3).reduce((a, c) => a + c.n, 0),
    total
  )
  const singleCities = cities.filter((c) => c.n === 1).length
  const singleShare = pct(singleCities, cityCount)
  const archetype: "metro" | "spread" | "balanced" =
    top3Share >= 38 ? "metro" : singleShare >= 62 ? "spread" : "balanced"

  // ── Games vs. national mix ──────────────────────────────
  const stateGameCount = new Map<string, { name: string; n: number }>()
  for (const [, gs] of gamesByShop)
    for (const g of gs) {
      const e = stateGameCount.get(g.slug) ?? { name: g.name, n: 0 }
      e.n++
      stateGameCount.set(g.slug, e)
    }
  const gameStats = [...stateGameCount.entries()]
    .map(([slug, v]) => ({
      slug,
      name: v.name,
      n: v.n,
      share: v.n / total,
      lift: v.n / total / (nat.gameShare.get(slug) ?? 1e-9),
    }))
    .sort((a, b) => b.n - a.n)
  const topGames = gameStats.slice(0, 5)
  const signature = [...gameStats]
    .filter((g) => g.n >= 8 && g.share >= 0.05 && g.lift >= 1.35)
    .sort((a, b) => b.lift - a.lift)[0]
  const underserved = [...gameStats]
    .filter((g) => (nat.gameShare.get(g.slug) ?? 0) > 0.04 && g.lift <= 0.7)
    .sort((a, b) => a.lift - b.lift)[0]

  // ── Qualified highlights ────────────────────────────────
  const CARD_TYPES = new Set([
    "tcg_specialty",
    "sports_cards",
    "game_store",
    "comic_shop",
    "hobby_store",
    "collectibles",
  ])
  const qualified = rows.filter((r) => {
    const g = gamesByShop.get(r.id)?.length ?? 0
    return r.index && g > 0 && (CARD_TYPES.has(r.type) || g >= 2)
  })
  const qualifiedIds = new Set(qualified.map((r) => r.id))
  const ranked = qualified
    .filter((r) => r.rating !== null && r.rating >= 4.5 && r.reviews >= 8)
    .map((r) => ({ r, score: r.rating! * Math.log(1 + r.reviews) }))
    .sort((a, b) => b.score - a.score)
  const perCity = new Map<string, number>()
  const highlights: ShopRow[] = []
  for (const { r } of ranked) {
    const k = r.city ?? ""
    if ((perCity.get(k) ?? 0) >= 2) continue
    perCity.set(k, (perCity.get(k) ?? 0) + 1)
    highlights.push(r)
    if (highlights.length === 6) break
  }
  const mostReviewed = [...qualified]
    .filter((r) => (r.rating ?? 0) >= 4.3)
    .sort((a, b) => b.reviews - a.reviews)[0]

  // ── Hours patterns (qualified shops with hours) ─────────
  let withHours = 0,
    openSunday = 0,
    lateNight = 0
  for (const r of qualified) {
    const hs = hoursByShop.get(r.id)
    if (!hs?.length) continue
    withHours++
    const open = hs.filter((h) => Array.isArray(h.days) && h.opens && h.closes)
    if (open.some((h) => (h.days as string[]).includes("Sunday"))) openSunday++
    if (open.some((h) => h.closes! >= "20:00")) lateNight++
  }

  // ── Ratings ─────────────────────────────────────────────
  const rated = rows.filter((r) => r.rating !== null && r.reviews >= 5)
  const avgRating = rated.length
    ? rated.reduce((a, r) => a + r.rating!, 0) / rated.length
    : null
  const totalReviews = rows.reduce((a, r) => a + r.reviews, 0)

  // ── National context ────────────────────────────────────
  const rankList = [...nat.stateCounts.entries()].sort((a, b) => b[1] - a[1])
  const rank = rankList.findIndex(([s]) => s === code) + 1
  const neighbors = (NEIGHBORS[code] ?? [])
    .map((s) => ({ code: s, n: nat.stateCounts.get(s) ?? 0 }))
    .filter((s) => s.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, 4)

  const cityLink = (c: string) =>
    `<a href="/directory/${stateSlug}/${slugify(c)}">${esc(c)}</a>`
  const shopLink = (r: ShopRow) =>
    `<a href="/shop/${r.slug}">${esc(r.name)}</a>`
  const gamesOf = (r: ShopRow, k = 3) =>
    (gamesByShop.get(r.id) ?? []).slice(0, k).map((g) => g.name)
  const seed = code

  // ── Title / excerpt ─────────────────────────────────────
  const title = (
    {
      metro: `Best Card Shops in ${full} (${YEAR}): ${topCity.city}, ${cities[1]?.city ?? "and Beyond"} & ${Math.max(cityCount - 2, 0)} More Cities`,
      spread: `Best Card Shops in ${full} (${YEAR}): ${total} Stores Across ${cityCount} Cities & Small Towns`,
      balanced: `Best Card Shops in ${full} (${YEAR}): A Guide to ${total} Local Stores`,
    } as const
  )[archetype]
  const slug = `best-card-shops-in-${slugify(full)}`
  const excerpt = (
    {
      metro: `${topCity.city} leads ${full} with ${topCity.n} card shops, but ${cityCount} cities have stores. See top-rated shops, which games ${full} stocks most, and where to look outside the metro areas.`,
      spread: `${full}'s ${total} card shops are spread across ${cityCount} cities, and ${singleShare}% of those cities have just one. Here is how to find the right shop, the top rated stores and what each one carries.`,
      balanced: `${total} card shops across ${cityCount} ${full} cities, ranked ${ordinal(rank)} in the US by store count. Top-rated shops, popular games${signature ? `, and why ${signature.name} stands out here` : ""}.`,
    } as const
  )[archetype]

  // ── Sections (each returns html or null) ────────────────
  const rankTier = rank <= 8 ? "top" : rank <= 25 ? "mid" : "low"
  const intro = (): string => {
    const stat = `<a href="/directory/${stateSlug}">${total} card shops across ${cityCount} cities</a>`
    const rankText = vary(
      seed,
      10,
      `${full} ranks ${ordinal(rank)} of ${rankList.length} states in our directory by store count`,
      `By store count, ${full} sits ${ordinal(rank)} out of ${rankList.length} states we cover`,
      rankTier === "top"
        ? `Only ${rank - 1} state${rank === 2 ? "" : "s"} list more card shops than ${full}`
        : `${full} is number ${rank} of ${rankList.length} states for listed card shops`
    )
    const lead = (
      {
        metro: vary(
          seed,
          11,
          `Card shopping in ${full} is anchored by ${cityLink(topCity.city)}, where ${topCity.n} shops sit, and the top three cities hold ${top3Share}% of every store we list. ${rankText}, with ${stat} in total.`,
          `If you play or collect in ${full}, odds are you are driving to ${cityLink(topCity.city)} (${topCity.n} shops) or one of the next two biggest cities, which together account for ${top3Share}% of the ${total} stores we track. ${rankText}.`,
          `${total} stores, ${top3Share}% of them in just three cities: that is the shape of ${esc(full)}'s card scene, led by ${cityLink(topCity.city)} with ${topCity.n}. ${rankText}, across ${stat.replace(/^<a[^>]*>|<\/a>$/g, "")}.`
        ),
        spread: vary(
          seed,
          11,
          `${full} is a spread-out card state: our directory lists ${stat}, and ${singleCities} of those cities (${singleShare}%) have a single shop that serves the whole area. ${rankText}.`,
          `There is no single card capital in ${full}. ${stat.replace(/<[^>]+>/g, "")} are scattered so widely that ${singleShare}% of cities with a store have only one. ${rankText}.`,
          `Most ${esc(full)} card shops are the only one in town: ${singleCities} of ${cityCount} cities (${singleShare}%) have just one, and the largest, ${cityLink(topCity.city)}, has ${topCity.n}. ${rankText}.`
        ),
        balanced: vary(
          seed,
          11,
          `${full} has ${stat} in our directory, and the biggest city, ${cityLink(topCity.city)}, holds only ${pct(topCity.n, total)}% of them. ${rankText}.`,
          `Collectors in ${full} have real choice outside the capital: ${stat.replace(/<[^>]+>/g, "")}, with ${cityLink(topCity.city)} (${topCity.n}) leading but nowhere near dominating. ${rankText}.`,
          `${rankText}. Our ${full} listings cover ${stat.replace(/<[^>]+>/g, "")}, and ${cityLink(topCity.city)} is the largest hub at ${topCity.n} shops (${pct(topCity.n, total)}%).`
        ),
      } as const
    )[archetype]
    const gameLine = topGames.length
      ? " " +
        vary(
          seed,
          12,
          `${topGames[0].name} is the most widely stocked game (${topGames[0].n} shops${topGames[1] ? `, ahead of ${topGames[1].name} with ${topGames[1].n}` : ""}).`,
          `On the game side, ${topGames[0].name} leads with ${topGames[0].n} stores${topGames[1] ? ` and ${topGames[1].name} follows at ${topGames[1].n}` : ""}.`,
          `${topGames[0].name} shows up in ${pct(topGames[0].n, total)}% of listings${topGames[1] ? `, ${topGames[1].name} in ${pct(topGames[1].n, total)}%` : ""}.`
        )
      : ""
    const rating =
      avgRating && rated.length >= 10
        ? " " +
          vary(
            seed,
            13,
            `Across ${rated.length} shops with reviews, the average rating is ${avgRating.toFixed(1)} out of 5 (${totalReviews.toLocaleString()} reviews in total).`,
            `Shoppers have left ${totalReviews.toLocaleString()} reviews statewide; among the ${rated.length} shops with five or more, the average is ${avgRating.toFixed(1)}/5.`,
            `Customer ratings average ${avgRating.toFixed(1)} stars across ${rated.length} reviewed stores.`
          )
        : ""
    return `<p>${lead}${gameLine}${rating}</p>`
  }

  const citiesSection = (): string | null => {
    const head = pick(
      [
        `Where the Card Shops Are in ${full}`,
        `${full} Card Shops by City`,
        `Which ${full} Cities Have the Most Card Stores`,
      ],
      seed,
      1
    )
    const spot = cities.slice(0, 3).map((c, i) => {
      const best = [...c.shops]
        .filter(
          (s) => qualifiedIds.has(s.id) && s.rating !== null && s.reviews >= 5
        )
        .sort((a, b) => b.rating! - a.rating! || b.reviews - a.reviews)[0]
      const cg = new Map<string, { name: string; n: number }>()
      for (const s of c.shops)
        for (const g of gamesByShop.get(s.id) ?? [])
          cg.set(g.slug, { name: g.name, n: (cg.get(g.slug)?.n ?? 0) + 1 })
      const cgTop = [...cg.values()]
        .sort((a, b) => b.n - a.n)
        .slice(0, 2)
        .map((g) => g.name)
      const bits = [
        `<strong>${cityLink(c.city)}</strong> (${c.n} shops)`,
        cgTop.length ? `most carry ${list(cgTop)}` : null,
        best
          ? `best rated: ${shopLink(best)} (${best.rating!.toFixed(1)} from ${best.reviews} reviews)`
          : null,
      ].filter(Boolean)
      return `  <li>${bits.join("; ")}${i === 0 && archetype === "metro" ? " — the densest card scene in the state" : ""}.</li>`
    })
    const rest = cities.slice(3, 9).map((c) => `${cityLink(c.city)} (${c.n})`)
    const tail = rest.length
      ? `<p>${vary(seed, 20, "Next in line", "Also worth a look", "Smaller but active")}: ${rest.join(", ")}.</p>`
      : ""
    const multi = cities.filter((c) => c.n >= 3).length
    const fl = `<a href="/directory/${stateSlug}">full ${esc(full)} list</a>`
    const small =
      archetype === "spread"
        ? `<p>${vary(
            seed,
            21,
            `Because so many ${esc(full)} towns have only one store, a drive to the next county is often the difference between a shop that stocks your game and one that doesn't. Check the ${fl} before you commit to the trip.`,
            `Only ${multi} ${esc(full)} ${multi === 1 ? "city has" : "cities have"} three or more shops, so for most players the closest store is a one-off. Browse the ${fl} and call ahead.`,
            `With ${singleCities} single-shop towns, availability here depends on what one owner stocks. The ${fl} shows each shop's games.`
          )}</p>`
        : `<p>${vary(
            seed,
            21,
            `Outside these cities, ${singleCities} towns have exactly one shop; see the ${fl}.`,
            `${multi} ${esc(full)} cities have three or more stores, while ${singleCities} have just one. The ${fl} covers all ${cityCount}.`,
            `Looking elsewhere? ${singleCities} smaller ${esc(full)} towns each have a shop of their own. Start from the ${fl}.`
          )}</p>`
    return `<h2>${esc(head)}</h2>\n<ul>\n${spot.join("\n")}\n</ul>\n${tail}\n${small}`
  }

  const topShopsSection = (): string | null => {
    if (highlights.length < 3) return null
    const head = pick(
      [
        `Top-Rated Card Shops in ${full}`,
        `${full} Card Shops Worth the Trip`,
        `Standout ${full} Stores, by Reviews`,
      ],
      seed,
      2
    )
    const phr = [
      (r: ShopRow) =>
        `${shopLink(r)} in ${esc(r.city ?? full)} — ${r.rating!.toFixed(1)} stars from ${r.reviews} reviews${gamesOf(r).length ? `; stocks ${esc(list(gamesOf(r)))}` : ""}.`,
      (r: ShopRow) =>
        `${shopLink(r)} (${esc(r.city ?? full)}) is a ${esc(shopTypeLabel(r.type).toLowerCase())} rated ${r.rating!.toFixed(1)}/5 by ${r.reviews} reviewers${gamesOf(r).length ? `, known for ${esc(list(gamesOf(r)))}` : ""}.`,
      (r: ShopRow) =>
        `${esc(r.city ?? full)}: ${shopLink(r)}, ${r.reviews} reviews averaging ${r.rating!.toFixed(1)}${gamesOf(r).length ? ` and carrying ${esc(list(gamesOf(r)))}` : ""}.`,
    ]
    const items = highlights.map(
      (r, i) => `  <li>${phr[(hash(seed) + i) % phr.length](r)}</li>`
    )
    const tag = hash(seed + "t") % 2 ? "ol" : "ul"
    const mr =
      mostReviewed &&
      !highlights.includes(mostReviewed) &&
      mostReviewed.reviews >= 30
        ? `<p>By raw review volume, ${shopLink(mostReviewed)} in ${esc(mostReviewed.city ?? full)} has the most feedback in the state (${mostReviewed.reviews} reviews).</p>`
        : ""
    return `<h2>${esc(head)}</h2>\n<p>${vary(
      seed,
      30,
      `Shops below must be listed with the games they carry, have at least 8 reviews and a 4.5+ rating. Only ${qualified.length} of ${total} ${esc(full)} listings meet our completeness bar for featuring.`,
      `We only feature shops with a complete listing, 8+ reviews and a 4.5 rating or better; ${qualified.length} of the ${total} ${esc(full)} stores pass the completeness check.`,
      `To keep this list honest, a shop needs its games listed, at least 8 reviews and 4.5+ stars. ${qualified.length} ${esc(full)} stores are complete enough to be considered.`
    )}</p>\n<${tag}>\n${items.join("\n")}\n</${tag}>\n${mr}`
  }

  const gamesSection = (): string | null => {
    if (topGames.length < 2) return null
    const head = pick(
      [
        `What ${full} Card Shops Stock`,
        `Games You'll Find in ${full}`,
        `${full}'s Game Mix`,
      ],
      seed,
      3
    )
    const fmt = hash(seed + "g") % 3
    const link = (g: (typeof topGames)[number]) =>
      `<a href="/directory/${stateSlug}/games/${g.slug}">${esc(g.name)}</a>`
    const listing =
      fmt === 0
        ? `<ol>\n${topGames.map((g) => `  <li>${link(g)} — ${g.n} shops (${pct(g.n, total)}%)</li>`).join("\n")}\n</ol>`
        : fmt === 1
          ? `<p>${link(topGames[0])} leads with ${topGames[0].n} shops (${pct(topGames[0].n, total)}%). ${topGames
              .slice(1)
              .map((g) => `${link(g)} follows in ${g.n} (${pct(g.n, total)}%)`)
              .join("; ")
              .replace(
                /follows in/,
                vary(seed, 80, "follows in", "comes next in", "is stocked by")
              )}.</p>`
          : `<ul>\n${topGames.map((g) => `  <li><strong>${link(g)}</strong>: ${pct(g.n, total)}% of ${esc(full)} stores</li>`).join("\n")}\n</ul>`
    let extra = ""
    if (signature)
      extra += `<p><strong>What stands out:</strong> ${esc(signature.name)} is carried by ${pct(signature.n, total)}% of ${esc(full)} shops, about ${signature.lift.toFixed(1)}× the national rate, so the state is unusually well covered for ${esc(signature.name)} players.</p>\n`
    if (underserved)
      extra += `<p><strong>Thinner than average:</strong> ${esc(underserved.name)} support is lighter than the national mix (${underserved.n} shops here), so call ahead before driving out for it.</p>`
    return `<h2>${esc(head)}</h2>\n${listing}\n${extra}`
  }

  const hoursSection = (): string | null => {
    if (withHours < 8) return null
    const head = pick(
      [`When ${full} Card Shops Are Open`, `Hours to Know Before You Go`],
      seed,
      4
    )
    const sunPct = pct(openSunday, withHours),
      latePct = pct(lateNight, withHours)
    const sun = vary(
      seed,
      40,
      `${openSunday} of ${withHours} ${esc(full)} shops with posted hours (${sunPct}%) open on Sundays`,
      `${sunPct}% open on Sundays (${openSunday} of ${withHours} shops with hours listed)`,
      `Sunday hours are ${sunPct >= 60 ? "common" : sunPct >= 35 ? "mixed" : "uncommon"}: ${openSunday} of ${withHours} listed shops open`
    )
    const late =
      latePct >= 55
        ? vary(
            seed,
            41,
            `and ${latePct}% stay open until 8 PM or later on at least one day, so evening events are easy to plan around.`,
            `while ${latePct}% run until at least 8 PM on some night.`
          )
        : vary(
            seed,
            41,
            `but only ${latePct}% stay open until 8 PM, so check closing time before an after-work trip.`,
            `and just ${latePct}% keep lights on past 8 PM on any day.`
          )
    return `<h2>${esc(head)}</h2>\n<p>${sun}, ${late} Every shop page shows its current hours.</p>`
  }

  const neighborsSection = (): string | null => {
    if (!neighbors.length) return null
    const links = neighbors.map(
      (n) =>
        `<a href="/directory/${n.code.toLowerCase()}">${esc(stateName(n.code))}</a> (${n.n} shops)`
    )
    return `<h2>Near the ${esc(full)} Border</h2>\n<p>${vary(
      seed,
      50,
      `If your game isn't covered where you live, nearby states may be closer than the next ${esc(full)} city: ${links.join(", ")}.`,
      `Living near a state line? These neighbors have their own directories: ${links.join(", ")}.`,
      `Planning a longer card run? Bordering ${links.join(", ")} add more options beyond ${esc(full)}.`
    )}</p>`
  }

  const typeSection = (): string | null => {
    const tc = new Map<string, number>()
    for (const r of rows) tc.set(r.type, (tc.get(r.type) ?? 0) + 1)
    const named = [
      "tcg_specialty",
      "sports_cards",
      "game_store",
      "comic_shop",
      "hobby_store",
      "collectibles",
    ]
      .map((t) => ({ t, n: tc.get(t) ?? 0 }))
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n)
      .slice(0, 3)
    if (named.length < 2) return null
    const phrase = named.map(
      (x) =>
        `${x.n} ${esc(shopTypeLabel(x.t).toLowerCase())}${x.n === 1 ? "" : "s"}`
    )
    const spec = tc.get("tcg_specialty") ?? 0
    const head = vary(
      seed,
      70,
      `What Kinds of Stores Are in ${full}`,
      `${full}: Specialists vs. General Hobby Shops`
    )
    return `<h2>${esc(head)}</h2>\n<p>${vary(
      seed,
      71,
      `The mix in ${esc(full)} includes ${list(phrase)}. ${spec ? `The ${spec} dedicated TCG store${spec === 1 ? "" : "s"} usually have the deepest singles and run regular events.` : "There are no dedicated TCG specialty stores in our listings, so game stores and comic shops fill that role."}`,
      `${spec ? `${spec} ${esc(full)} stores are TCG specialists` : `No ${esc(full)} listing is a pure TCG specialist`}; the rest of the mix is ${list(phrase)}.`,
      `By type, ${esc(full)} lists ${list(phrase)}${spec ? `, plus ${spec} TCG specialist${spec === 1 ? "" : "s"} for deep singles inventory` : ""}.`
    )}</p>`
  }

  const notesPath = join(process.cwd(), "data", "blog-notes", `${code}.html`)
  const notes = existsSync(notesPath)
    ? readFileSync(notesPath, "utf8").trim()
    : ""
  const notesSection = () =>
    notes ? `<h2>Local Notes on ${esc(full)}</h2>\n${notes}` : null

  const closing = `<h2>${vary(seed, 60, "Find More Card Shops Near You", `Keep Exploring ${esc(full)}`, "Search the Directory")}</h2>\n<p>${vary(
    seed,
    61,
    `Use <a href="/near-me">card shops near me</a> to search by location, or open the <a href="/directory/${stateSlug}">${esc(full)} directory</a> to filter by city and game. Spot an outdated listing? Tell us through the shop page.`,
    `The <a href="/directory/${stateSlug}">${esc(full)} directory</a> lets you filter by city and game, and <a href="/near-me">near me</a> sorts by distance. If a listing is wrong, report it from the shop page.`,
    `Ready to go? Pick a city in the <a href="/directory/${stateSlug}">${esc(full)} directory</a> or try <a href="/near-me">card shops near me</a>. Found a mistake? Flag it on the shop's page.`
  )}</p>`

  // Section order is shuffled per state; the first two sections stay anchored for reading flow.
  const sections = [
    citiesSection,
    topShopsSection,
    gamesSection,
    hoursSection,
    typeSection,
    neighborsSection,
  ]
  const named = sections.map((f, i) => ({ f, k: hash(`${seed}:${i}`) }))
  const first =
    archetype === "spread"
      ? gamesSection
      : archetype === "metro"
        ? citiesSection
        : topShopsSection
  const rest = named
    .filter((x) => x.f !== first)
    .sort((a, b) => a.k - b.k)
    .map((x) => x.f)
  const body = [
    intro(),
    first(),
    ...rest.map((f) => f()),
    notesSection(),
    closing,
  ]
    .filter(Boolean)
    .join("\n\n")

  return { code, title, slug, excerpt, content: body, archetype }
}

// ── Similarity gate ────────────────────────────────────────
function shingles(html: string, n = 5) {
  const words = html
    .replace(/<[^>]+>/g, " ")
    .replace(/\d+(\.\d+)?/g, "#")
    .replace(/\b[A-Z][\w'’&.-]*(?:\s+[A-Z][\w'’&.-]*)*/g, "N")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
  const s = new Set<string>()
  for (let i = 0; i + n <= words.length; i++)
    s.add(words.slice(i, i + n).join(" "))
  return s
}
function jaccard(a: Set<string>, b: Set<string>) {
  let inter = 0
  for (const x of a) if (b.has(x)) inter++
  return inter / (a.size + b.size - inter)
}

async function main() {
  const [admin] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.id, AUTHOR_ID))
  if (!admin && apply)
    throw new Error(
      `Author user '${AUTHOR_ID}' not found. Run scripts/seed-blog-posts.sql first.`
    )

  const nat = await loadNationals()
  const built: NonNullable<Awaited<ReturnType<typeof buildPost>>>[] = []
  for (const code of STATES) {
    const p = await buildPost(code, nat)
    if (!p) console.log(`- ${code}: skipped (too few shops)`)
    else built.push(p)
  }

  if (outDir) mkdirSync(outDir, { recursive: true })
  for (const p of built) {
    if (outDir)
      writeFileSync(
        join(outDir, `${p.slug}.html`),
        `<!-- ${p.title} -->\n<!-- ${p.excerpt} -->\n${p.content}`
      )
    console.log(
      `  ${p.code} [${p.archetype}] ${p.content.length} chars  ${p.title}`
    )
  }

  const sh = built.map((p) => shingles(p.content))
  const pairs: { a: string; b: string; v: number }[] = []
  for (let i = 0; i < built.length; i++)
    for (let j = i + 1; j < built.length; j++)
      pairs.push({
        a: built[i].code,
        b: built[j].code,
        v: jaccard(sh[i], sh[j]),
      })
  const avg = pairs.length
    ? pairs.reduce((x, p) => x + p.v, 0) / pairs.length
    : 0
  const hot = pairs
    .filter((p) => p.v > WARN_PAIR_SIMILARITY)
    .sort((x, y) => y.v - x.v)
  console.log(
    `\nSimilarity (5-word shingles, numbers/names masked; old template posts scored ~0.93): avg ${avg.toFixed(2)} (gate ${MAX_AVG_SIMILARITY}), ${hot.length}/${pairs.length} pairs above ${WARN_PAIR_SIMILARITY}`
  )
  console.log(
    "Most similar pairs:",
    hot
      .slice(0, 8)
      .map((p) => `${p.a}-${p.b} ${p.v.toFixed(2)}`)
      .join(", ") || "none"
  )
  const gateOk = avg <= MAX_AVG_SIMILARITY

  if (!apply) {
    console.log(
      "Dry-run only. Re-run with --apply (and --update to overwrite existing posts)."
    )
    process.exit(0)
  }
  if (!gateOk && !force) {
    console.error(
      "Similarity gate failed; not writing. Use --force to override."
    )
    process.exit(1)
  }

  let created = 0,
    updated = 0
  for (const p of built) {
    const [exists] = await db
      .select({ id: posts.id })
      .from(posts)
      .where(eq(posts.slug, p.slug))
    if (exists && !update) {
      console.log(`- ${p.code}: exists, skipped (use --update)`)
      continue
    }
    if (exists) {
      await db
        .update(posts)
        .set({
          title: p.title,
          excerpt: p.excerpt,
          content: p.content,
          updatedAt: new Date(),
        })
        .where(eq(posts.id, exists.id))
      updated++
    } else {
      await db.insert(posts).values({
        title: p.title,
        slug: p.slug,
        excerpt: p.excerpt,
        content: p.content,
        status: "published",
        authorId: AUTHOR_ID,
        publishedAt: new Date(),
      })
      created++
    }
  }
  console.log(`Inserted ${created}, updated ${updated}.`)
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
