import { db } from "@/lib/db"
import { shops, shopGames, games, shopHours } from "@/lib/db/schema"
import {
  eq,
  and,
  sql,
  ilike,
  desc,
  or,
  ne,
  inArray,
  notInArray,
} from "drizzle-orm"
import type { ShopListItem, ShopGameTag } from "@/lib/shop-types"
import { getTodayHours, isOpenNow } from "@/lib/shop-hours"
import { boundingBox, type NearbyParams } from "@/lib/geo"

// Re-export shared types and helpers (safe for client/server)
export {
  type ShopListItem,
  type ShopGameTag,
  shopTypeLabel,
  isTopRated,
} from "@/lib/shop-types"

/** Paid placement that is currently active. */
export const featuredExpr = sql<boolean>`(${shops.isSponsored} and ${shops.sponsoredExpiresAt} > now())`

// ── Queries ────────────────────────────────────────────────────

/** Get all states with shop counts, sorted by count desc then state asc */
export async function getStatesWithCounts() {
  return db
    .select({
      state: shops.state,
      shopCount: sql<number>`count(*)::int`,
    })
    .from(shops)
    .where(sql`${shops.state} is not null and ${shops.state} != ''`)
    .groupBy(shops.state)
    .orderBy(desc(sql`count(*)`), sql`${shops.state} asc`)
}

/** Get all cities for a state with shop counts */
export async function getCitiesForState(state: string) {
  const statePattern = state.toUpperCase()
  return db
    .select({
      city: shops.city,
      shopCount: sql<number>`count(*)::int`,
    })
    .from(shops)
    .where(
      and(
        eq(shops.state, statePattern),
        sql`${shops.city} is not null and ${shops.city} != ''`
      )
    )
    .groupBy(shops.city)
    .orderBy(desc(sql`count(*)`), sql`${shops.city} asc`)
}

/** Get shops for a specific state */
export async function getShopsForState(
  state: string,
  limit = 50
): Promise<ShopListItem[]> {
  const statePattern = state.toUpperCase()
  return db
    .select({
      id: shops.id,
      slug: shops.slug,
      name: shops.name,
      city: shops.city,
      state: shops.state,
      street: shops.street,
      telephone: shops.telephone,
      imageUrl: shops.imageUrl,
      ratingValue: shops.ratingValue,
      reviewCount: shops.reviewCount,
      shopType: shops.shopType,
      description: shops.description,
      featured: featuredExpr,
    })
    .from(shops)
    .where(eq(shops.state, statePattern))
    .orderBy(
      desc(featuredExpr),
      desc(shops.shouldIndex),
      desc(shops.ratingValue),
      desc(shops.reviewCount)
    )
    .limit(limit)
}

/** Get shops for a specific state + city */
export async function getShopsForCity(
  state: string,
  city: string,
  limit = 50
): Promise<ShopListItem[]> {
  const statePattern = state.toUpperCase()
  // City slug to display name: "los-angeles" -> "Los Angeles"
  const cityName = city
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ")
  return db
    .select({
      id: shops.id,
      slug: shops.slug,
      name: shops.name,
      city: shops.city,
      state: shops.state,
      street: shops.street,
      telephone: shops.telephone,
      imageUrl: shops.imageUrl,
      ratingValue: shops.ratingValue,
      reviewCount: shops.reviewCount,
      shopType: shops.shopType,
      description: shops.description,
      featured: featuredExpr,
    })
    .from(shops)
    .where(and(eq(shops.state, statePattern), ilike(shops.city, cityName)))
    .orderBy(
      desc(featuredExpr),
      desc(shops.shouldIndex),
      desc(shops.ratingValue),
      desc(shops.reviewCount)
    )
    .limit(limit)
}

/** Count shops for a state + city (same matching rule as getShopsForCity) */
export async function getCityShopCount(state: string, city: string) {
  const cityName = city
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ")
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(shops)
    .where(and(eq(shops.state, state.toUpperCase()), ilike(shops.city, cityName)))
  return row?.n ?? 0
}

/** Get US shops that explicitly mention grading submissions or PSA/SGC/CGC/BGS services */
export async function getGradingShops(limit = 60): Promise<ShopListItem[]> {
  return db
    .select({
      id: shops.id,
      slug: shops.slug,
      name: shops.name,
      city: shops.city,
      state: shops.state,
      street: shops.street,
      telephone: shops.telephone,
      imageUrl: shops.imageUrl,
      ratingValue: shops.ratingValue,
      reviewCount: shops.reviewCount,
      shopType: shops.shopType,
      description: shops.description,
      featured: featuredExpr,
    })
    .from(shops)
    .where(
      sql`${shops.country} = 'United States' AND (
        ${shops.description} ~* '(psa|cgc|bgs|sgc|beckett).{0,25}(submi|drop[- ]?off|grading service|authorized dealer|group sub)|(grading).{0,25}(submi|drop[- ]?off|service|psa|cgc|bgs|sgc)|submit.{0,20}(psa|cgc|bgs|sgc|grading)'
        OR ${shops.name} ~* 'grading'
      )`
    )
    .orderBy(
      desc(featuredExpr),
      desc(shops.shouldIndex),
      sql`${shops.ratingValue} DESC NULLS LAST`,
      sql`${shops.reviewCount} DESC NULLS LAST`
    )
    .limit(limit)
}

/** Get top games for a specific city + state with shop counts */
export async function getTopGamesForCity(
  stateCode: string,
  cityName: string,
  limit = 5
) {
  return db
    .select({
      slug: games.slug,
      displayName: games.displayName,
      shopCount: sql<number>`count(${shopGames.shopId})::int`,
    })
    .from(games)
    .innerJoin(shopGames, eq(games.id, shopGames.gameId))
    .innerJoin(shops, eq(shopGames.shopId, shops.id))
    .where(
      and(eq(shops.state, stateCode.toUpperCase()), ilike(shops.city, cityName))
    )
    .groupBy(games.id, games.slug, games.displayName)
    .orderBy(desc(sql`count(${shopGames.shopId})`))
    .limit(limit)
}

/** Get all games with shop counts */
export async function getGamesWithCounts() {
  return db
    .select({
      id: games.id,
      slug: games.slug,
      displayName: games.displayName,
      shopCount: sql<number>`count(${shopGames.shopId})::int`,
    })
    .from(games)
    .leftJoin(shopGames, eq(games.id, shopGames.gameId))
    .groupBy(games.id, games.slug, games.displayName)
    .orderBy(
      desc(sql`count(${shopGames.shopId})`),
      sql`${games.displayName} asc`
    )
}

/** Get top games for a specific state with shop counts */
export async function getTopGamesForState(stateCode: string, limit = 5) {
  return db
    .select({
      slug: games.slug,
      displayName: games.displayName,
      shopCount: sql<number>`count(${shopGames.shopId})::int`,
    })
    .from(games)
    .innerJoin(shopGames, eq(games.id, shopGames.gameId))
    .innerJoin(shops, eq(shopGames.shopId, shops.id))
    .where(eq(shops.state, stateCode.toUpperCase()))
    .groupBy(games.id, games.slug, games.displayName)
    .orderBy(desc(sql`count(${shopGames.shopId})`))
    .limit(limit)
}

/** Get shops for a specific game */
export async function getShopsForGame(
  gameSlug: string,
  limit = 50
): Promise<ShopListItem[]> {
  return db
    .select({
      id: shops.id,
      slug: shops.slug,
      name: shops.name,
      city: shops.city,
      state: shops.state,
      street: shops.street,
      telephone: shops.telephone,
      imageUrl: shops.imageUrl,
      ratingValue: shops.ratingValue,
      reviewCount: shops.reviewCount,
      shopType: shops.shopType,
      description: shops.description,
      featured: featuredExpr,
    })
    .from(shops)
    .innerJoin(shopGames, eq(shops.id, shopGames.shopId))
    .innerJoin(games, eq(shopGames.gameId, games.id))
    .where(eq(games.slug, gameSlug))
    .orderBy(
      desc(featuredExpr),
      desc(shops.shouldIndex),
      desc(shops.ratingValue),
      desc(shops.reviewCount)
    )
    .limit(limit)
}

/** Get shops for a specific state + game */
export async function getShopsForStateGame(
  state: string,
  gameSlug: string,
  limit = 50
): Promise<ShopListItem[]> {
  const statePattern = state.toUpperCase()
  return db
    .select({
      id: shops.id,
      slug: shops.slug,
      name: shops.name,
      city: shops.city,
      state: shops.state,
      street: shops.street,
      telephone: shops.telephone,
      imageUrl: shops.imageUrl,
      ratingValue: shops.ratingValue,
      reviewCount: shops.reviewCount,
      shopType: shops.shopType,
      description: shops.description,
      featured: featuredExpr,
    })
    .from(shops)
    .innerJoin(shopGames, eq(shops.id, shopGames.shopId))
    .innerJoin(games, eq(shopGames.gameId, games.id))
    .where(and(eq(shops.state, statePattern), eq(games.slug, gameSlug)))
    .orderBy(
      desc(featuredExpr),
      desc(shops.shouldIndex),
      desc(shops.ratingValue),
      desc(shops.reviewCount)
    )
    .limit(limit)
}

/** Number of shops in a state that carry a game */
export async function countShopsForStateGame(
  state: string,
  gameSlug: string
): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(shops)
    .innerJoin(shopGames, eq(shops.id, shopGames.shopId))
    .innerJoin(games, eq(shopGames.gameId, games.id))
    .where(and(eq(shops.state, state.toUpperCase()), eq(games.slug, gameSlug)))
  return row?.n ?? 0
}

/** State shop counts for a game (all states, not limited to a shop sample) */
export async function getStatesForGame(gameSlug: string) {
  return db
    .select({
      state: shops.state,
      shopCount: sql<number>`count(*)::int`,
    })
    .from(shops)
    .innerJoin(shopGames, eq(shops.id, shopGames.shopId))
    .innerJoin(games, eq(shopGames.gameId, games.id))
    .where(and(eq(games.slug, gameSlug), sql`${shops.state} is not null and ${shops.state} != ''`))
    .groupBy(shops.state)
    .orderBy(desc(sql`count(*)`))
}

/** Top state + game combinations by shop count (for internal linking) */
export async function getTopStateGameCombos(limit = 12, minShops = 5) {
  return db
    .select({
      state: shops.state,
      gameSlug: games.slug,
      gameName: games.displayName,
      shopCount: sql<number>`count(*)::int`,
    })
    .from(shops)
    .innerJoin(shopGames, eq(shops.id, shopGames.shopId))
    .innerJoin(games, eq(shopGames.gameId, games.id))
    .where(sql`${shops.state} is not null and ${shops.state} != ''`)
    .groupBy(shops.state, games.slug, games.displayName)
    .having(sql`count(*) >= ${minShops}`)
    .orderBy(desc(sql`count(*)`))
    .limit(limit)
}

/** Search shops by query string (name, city, state, street, zip) */
export async function searchShops(
  query: string,
  limit = 30
): Promise<ShopListItem[]> {
  const pattern = `%${query}%`

  // If the query matches a full state name (e.g. "California"),
  // also match the state code (e.g. "CA") stored in the database.
  const stateCode = STATE_CODE_BY_NAME[query.toLowerCase()]
  const statePattern = stateCode ? `%${stateCode}%` : pattern

  return db
    .select({
      id: shops.id,
      slug: shops.slug,
      name: shops.name,
      city: shops.city,
      state: shops.state,
      street: shops.street,
      telephone: shops.telephone,
      imageUrl: shops.imageUrl,
      ratingValue: shops.ratingValue,
      reviewCount: shops.reviewCount,
      shopType: shops.shopType,
      description: shops.description,
      featured: featuredExpr,
    })
    .from(shops)
    .where(
      or(
        ilike(shops.name, pattern),
        ilike(shops.city, pattern),
        ilike(shops.state, statePattern),
        ilike(shops.street, pattern),
        ilike(shops.postalCode, pattern)
      )
    )
    .orderBy(desc(shops.shouldIndex), desc(shops.ratingValue))
    .limit(limit)
}

// ── Popular cities (for homepage quick links) ───────────────────

export async function getPopularCities(limit = 6) {
  return db
    .select({
      city: shops.city,
      state: shops.state,
      shopCount: sql<number>`count(*)::int`,
    })
    .from(shops)
    .where(
      sql`${shops.city} is not null and ${shops.city} != '' and ${shops.state} is not null`
    )
    .groupBy(shops.city, shops.state)
    .orderBy(desc(sql`count(*)`))
    .limit(limit)
}

// ── Card enrichment ─────────────────────────────────────────────

/**
 * Batch-enrich shop rows with their game tags + today's hours / open status.
 * Runs two extra queries (games, hours) for the whole batch and merges.
 */
export async function enrichShopsWithCardMeta(
  shopRows: ShopListItem[]
): Promise<ShopListItem[]> {
  if (shopRows.length === 0) return shopRows
  const ids = shopRows.map((s) => s.id)

  const [gameRows, hoursRows] = await Promise.all([
    db
      .select({
        shopId: shopGames.shopId,
        slug: games.slug,
        displayName: games.displayName,
        sortOrder: games.sortOrder,
      })
      .from(shopGames)
      .innerJoin(games, eq(shopGames.gameId, games.id))
      .where(inArray(shopGames.shopId, ids)),
    db
      .select({
        shopId: shopHours.shopId,
        days: shopHours.days,
        opens: shopHours.opens,
        closes: shopHours.closes,
      })
      .from(shopHours)
      .where(inArray(shopHours.shopId, ids)),
  ])

  const gamesByShop = new Map<number, ShopGameTag[]>()
  for (const g of gameRows) {
    const arr = gamesByShop.get(g.shopId) ?? []
    arr.push({ slug: g.slug, displayName: g.displayName })
    gamesByShop.set(g.shopId, arr)
  }

  const hoursByShop = new Map<
    number,
    { days: unknown; opens: string | null; closes: string | null }[]
  >()
  for (const h of hoursRows) {
    const arr = hoursByShop.get(h.shopId) ?? []
    arr.push({ days: h.days, opens: h.opens, closes: h.closes })
    hoursByShop.set(h.shopId, arr)
  }

  return shopRows.map((s) => {
    const hours = hoursByShop.get(s.id) ?? []
    return {
      ...s,
      games: gamesByShop.get(s.id),
      todayHours: getTodayHours(
        hours as {
          days: string[]
          opens: string | null
          closes: string | null
        }[]
      ),
      isOpenNow: isOpenNow(
        hours as {
          days: string[]
          opens: string | null
          closes: string | null
        }[]
      ),
    }
  })
}

// ── Nearby shops by coordinates (for /near-me) ──────────────────

export type NearbyShop = ShopListItem & { distanceMiles: number }

export async function getShopsNearCoordinates(
  { lat, lng, radius }: NearbyParams,
  limit = 24
): Promise<NearbyShop[]> {
  const box = boundingBox(lat, lng, radius)
  const slat = sql`${shops.latitude}::float8`
  const slng = sql`${shops.longitude}::float8`
  const distance = sql<number>`3958.8 * 2 * asin(least(1, sqrt(
    power(sin(radians(${slat} - ${lat}) / 2), 2) +
    cos(radians(${lat})) * cos(radians(${slat})) *
    power(sin(radians(${slng} - ${lng}) / 2), 2)
  )))`

  const rows = await db
    .select({
      id: shops.id,
      slug: shops.slug,
      name: shops.name,
      city: shops.city,
      state: shops.state,
      street: shops.street,
      telephone: shops.telephone,
      imageUrl: shops.imageUrl,
      ratingValue: shops.ratingValue,
      reviewCount: shops.reviewCount,
      shopType: shops.shopType,
      description: shops.description,
      distanceMiles: distance,
    })
    .from(shops)
    .where(
      and(
        sql`${shops.latitude} is not null and ${shops.longitude} is not null`,
        sql`${slat} between ${box.minLat} and ${box.maxLat}`,
        sql`${slng} between ${box.minLng} and ${box.maxLng}`,
        sql`${distance} <= ${radius}`
      )
    )
    .orderBy(distance)
    .limit(limit)

  const enriched = await enrichShopsWithCardMeta(rows)
  const byId = new Map(rows.map((r) => [r.id, r.distanceMiles]))
  return enriched.map((s) => ({
    ...s,
    todayHours: undefined,
    isOpenNow: undefined,
    distanceMiles: Number(byId.get(s.id)),
  }))
}

// ── Nearby shops (for shop detail page) ─────────────────────────

/** Same-city shops excluding the current one, limited. */
export async function getNearbyShopsInCity(
  state: string,
  city: string,
  excludeId: number,
  limit = 3
): Promise<ShopListItem[]> {
  const statePattern = state.toUpperCase()
  const rows = await db
    .select({
      id: shops.id,
      slug: shops.slug,
      name: shops.name,
      city: shops.city,
      state: shops.state,
      street: shops.street,
      telephone: shops.telephone,
      imageUrl: shops.imageUrl,
      ratingValue: shops.ratingValue,
      reviewCount: shops.reviewCount,
      shopType: shops.shopType,
      description: shops.description,
      featured: featuredExpr,
    })
    .from(shops)
    .where(
      and(
        eq(shops.state, statePattern),
        ilike(shops.city, city),
        ne(shops.id, excludeId)
      )
    )
    .orderBy(desc(shops.ratingValue), desc(shops.reviewCount))
    .limit(limit)
  return enrichShopsWithCardMeta(rows)
}

/** Same-state shops excluding the current one + already-shown nearby, limited. */
export async function getMoreShopsInState(
  state: string,
  excludeIds: number[],
  limit = 6
): Promise<ShopListItem[]> {
  const statePattern = state.toUpperCase()
  const rows = await db
    .select({
      id: shops.id,
      slug: shops.slug,
      name: shops.name,
      city: shops.city,
      state: shops.state,
      street: shops.street,
      telephone: shops.telephone,
      imageUrl: shops.imageUrl,
      ratingValue: shops.ratingValue,
      reviewCount: shops.reviewCount,
      shopType: shops.shopType,
      description: shops.description,
      featured: featuredExpr,
    })
    .from(shops)
    .where(
      and(
        eq(shops.state, statePattern),
        excludeIds.length > 0 ? notInArray(shops.id, excludeIds) : undefined
      )
    )
    .orderBy(desc(shops.ratingValue), desc(shops.reviewCount))
    .limit(limit)
  return enrichShopsWithCardMeta(rows)
}

// ── State-level aggregate stats ─────────────────────────────────

export interface StateStats {
  shopCount: number
  cityCount: number
  avgRating: number | null
  totalReviews: number
}

export async function getStateStats(state: string): Promise<StateStats> {
  const statePattern = state.toUpperCase()
  const row = await db
    .select({
      shopCount: sql<number>`count(*)::int`,
      cityCount: sql<number>`count(distinct ${shops.city})::int`,
      avgRating: sql<number>`round(avg(${shops.ratingValue})::numeric, 1)`,
      totalReviews: sql<number>`coalesce(sum(${shops.reviewCount}), 0)::int`,
    })
    .from(shops)
    .where(eq(shops.state, statePattern))
    .then((r) => r[0])
  return {
    shopCount: row?.shopCount ?? 0,
    cityCount: row?.cityCount ?? 0,
    avgRating: row?.avgRating ? Number(row.avgRating) : null,
    totalReviews: row?.totalReviews ?? 0,
  }
}

// ── JSON-LD Helpers ────────────────────────────────────────────

export function collectionPageJsonLd(opts: {
  name: string
  description: string
  url: string
  numberOfItems: number
}) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: opts.name,
    description: opts.description,
    url: opts.url,
    numberOfItems: opts.numberOfItems,
  }
}

export function breadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  }
}

// ── Display helpers ────────────────────────────────────────────

const STATE_NAMES: Record<string, string> = {
  AL: "Alabama",
  AK: "Alaska",
  AZ: "Arizona",
  AR: "Arkansas",
  CA: "California",
  CO: "Colorado",
  CT: "Connecticut",
  DE: "Delaware",
  FL: "Florida",
  GA: "Georgia",
  HI: "Hawaii",
  ID: "Idaho",
  IL: "Illinois",
  IN: "Indiana",
  IA: "Iowa",
  KS: "Kansas",
  KY: "Kentucky",
  LA: "Louisiana",
  ME: "Maine",
  MD: "Maryland",
  MA: "Massachusetts",
  MI: "Michigan",
  MN: "Minnesota",
  MS: "Mississippi",
  MO: "Missouri",
  MT: "Montana",
  NE: "Nebraska",
  NV: "Nevada",
  NH: "New Hampshire",
  NJ: "New Jersey",
  NM: "New Mexico",
  NY: "New York",
  NC: "North Carolina",
  ND: "North Dakota",
  OH: "Ohio",
  OK: "Oklahoma",
  OR: "Oregon",
  PA: "Pennsylvania",
  RI: "Rhode Island",
  SC: "South Carolina",
  SD: "South Dakota",
  TN: "Tennessee",
  TX: "Texas",
  UT: "Utah",
  VT: "Vermont",
  VA: "Virginia",
  WA: "Washington",
  WV: "West Virginia",
  WI: "Wisconsin",
  WY: "Wyoming",
  DC: "District of Columbia",
}

// Reverse lookup: full state name → code (e.g. "California" → "CA")
const STATE_CODE_BY_NAME: Record<string, string> = Object.fromEntries(
  Object.entries(STATE_NAMES).map(([code, name]) => [name.toLowerCase(), code])
)

export function stateName(stateCode: string): string {
  return STATE_NAMES[stateCode?.toUpperCase()] || stateCode
}

// State nicknames / taglines for directory headers.
const STATE_TAGLINES: Record<string, string> = {
  AL: "Heart of Dixie, Hard-To-Find Hits",
  AK: "The Last Frontier of Card Collecting",
  AZ: "Desert Heat, Hot Pulls",
  AR: "The Natural State, Natural Pulls",
  CA: "Golden State, Golden Pulls",
  CO: "Centennial State, Centennial Slabs",
  CT: "Constitution State, Condition Kings",
  DE: "The First State, First Editions",
  FL: "Sunshine State, Shine Pulls",
  GA: "Peach State, Premium Pulls",
  HI: "Aloha State, Alt-Art Aloha",
  ID: "Gem State, Gem Mint",
  IL: "Land of Lincoln, Land of Legends",
  IN: "Hoosier State, Hobby Heroes",
  IA: "Hawkeye State, Hunted Hits",
  KS: "Sunflower State, Sealed Stacks",
  KY: "Bluegrass State, Box Breaks",
  LA: "Pelican State, Premium Wax",
  ME: "Pine Tree State, Pristine Packs",
  MD: "Old Line State, Old-School Wax",
  MA: "Bay State, Big Pulls",
  MI: "Great Lakes, Great Slabs",
  MN: "North Star State, Near-Mint Stars",
  MS: "Magnolia State, Mint Magnolias",
  MO: "Show-Me State, Show-Me Slabs",
  MT: "Treasure State, Treasure Pulls",
  NE: "Cornhusker State, Collector Corners",
  NV: "Silver State, Silver Slabs",
  NH: "Granite State, Graded Gems",
  NJ: "Garden State, Grail Cards",
  NM: "Land of Enchantment, Enchanted Pulls",
  NY: "Empire State, Empire Hits",
  NC: "Tar Heel State, Top-Tier TCG",
  ND: "Flickertail State, Fresh Packs",
  OH: "Buckeye State, Box-Break Bucks",
  OK: "Sooner State, Sooner Slabs",
  OR: "Beaver State, Binder Builders",
  PA: "Keystone State, Keystone Cards",
  RI: "Ocean State, Open Packs",
  SC: "Palmetto State, Premium Pulls",
  SD: "Mount Rushmore State, Mount Mint",
  TN: "Volunteer State, Vintage Vaults",
  TX: "Lone Star State, Legend Pulls",
  UT: "Beehive State, Binder Hives",
  VT: "Green Mountain State, Graded Mountains",
  VA: "Old Dominion, Dominion Drafts",
  WA: "Evergreen State, Eternal Pulls",
  WV: "Mountain State, Mint Mountains",
  WI: "Badger State, Binder Badgers",
  WY: "Equality State, Equal-Grade Slabs",
  DC: "The District, Draft Nights",
}

export function stateTagline(stateCode: string): string {
  return (
    STATE_TAGLINES[stateCode?.toUpperCase()] || "Local Card Shops, Local Pulls"
  )
}

/**
 * Data-driven state intro paragraph.
 * Incorporates actual shop counts, top cities, and top games to make
 * each state's intro unique and informative for SEO.
 */
export function stateIntro(
  stateCode: string,
  topCities: string[] = [],
  opts?: {
    shopCount?: number
    cityCount?: number
    avgRating?: number | null
    totalReviews?: number
    topGames?: { displayName: string; shopCount: number }[]
  }
): string {
  const name = stateName(stateCode)
  const tagline = stateTagline(stateCode)
  const shopCount = opts?.shopCount
  const cityCount = opts?.cityCount
  const avgRating = opts?.avgRating
  const totalReviews = opts?.totalReviews
  const topGames = opts?.topGames ?? []

  // Build city phrase with shop counts if available
  const cityList = topCities.slice(0, 3)
  const cityPhrase =
    cityList.length > 0
      ? ` Major hubs include ${cityList.join(", ")}${
          cityList.length === 1 ? "" : cityList.length === 2 ? " and" : ", and"
        } their surrounding suburbs, each with its own mix of TCG specialty stores, sports card vaults, and comic shops.`
      : ""

  // Build data phrase with actual stats
  const dataParts: string[] = []
  if (shopCount) {
    dataParts.push(`${shopCount.toLocaleString()} listed shops`)
  }
  if (cityCount) {
    dataParts.push(`${cityCount} cities`)
  }
  if (avgRating) {
    dataParts.push(`an average rating of ${avgRating} stars`)
  }
  if (totalReviews && totalReviews > 0) {
    dataParts.push(`${totalReviews.toLocaleString()}+ collector reviews`)
  }
  const dataPhrase =
    dataParts.length > 0 ? ` Our directory covers ${dataParts.join(", ")}.` : ""

  // Build games phrase with actual top games
  const gamesPhrase =
    topGames.length > 0
      ? ` The most popular games among ${name}'s shops are ${topGames
          .slice(0, 3)
          .map((g) => `${g.displayName} (${g.shopCount} shops)`)
          .join(", ")}, reflecting the state's diverse collector community.`
      : ""

  return `${name}'s trading card scene spans Pokémon leagues, Magic: The Gathering tournaments, Yu-Gi-Oh! events, and a deep sports card culture. ${tagline.replace(/,.*/, "")} collectors will find everything from the latest sealed product and singles to vintage wax, PSA grading drop-offs, and Japanese imports.${dataPhrase}${gamesPhrase}${cityPhrase} Whether you're chasing a rookie card, hunting alt-art Pokémon, or building your first Commander deck, ${name}'s card shops deliver knowledgeable staff, fair pricing, and a welcoming community for collectors at every level.`
}

export function cityDisplayName(citySlug: string): string {
  return citySlug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ")
}

export function gameDisplayName(
  slug: string,
  games: { slug: string; displayName: string }[]
): string {
  return games.find((g) => g.slug === slug)?.displayName || slug
}

/**
 * Data-driven city intro paragraph for SEO.
 * Incorporates shop count, state, and top games to make each city page unique.
 */
export function cityIntro(
  cityName: string,
  stateCode: string,
  opts?: {
    shopCount?: number
    topGames?: { displayName: string; shopCount: number }[]
  }
): string {
  const stateNameFull = stateName(stateCode)
  const shopCount = opts?.shopCount ?? 0
  const topGames = opts?.topGames ?? []

  const gamesPhrase =
    topGames.length > 0
      ? ` The most popular games among ${cityName}'s shops are ${topGames
          .slice(0, 3)
          .map((g) => `${g.displayName} (${g.shopCount} shops)`)
          .join(", ")}.`
      : ""

  return `${cityName}, ${stateNameFull} (${stateCode}) is home to ${shopCount} trading card shops listed in our directory, ranging from dedicated TCG specialists to comic and game stores that carry a wide range of collectible products.${gamesPhrase} Use our directory to find local card stores near you in ${cityName}, with hours, ratings, directions, and the games they carry — including Pokémon, Magic: The Gathering, Yu-Gi-Oh!, and sports cards.`
}
