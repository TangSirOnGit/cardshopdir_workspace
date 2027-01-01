export interface AffiliateOffer {
  label: string
  sublabel: string
  href: string
  partner: "eBay" | "TCGplayer" | "Amazon"
  category: "cards" | "supplies"
}

const DEFAULT_EBAY_CAMPAIGN_ID = "5339273149"
const EBAY_US_ROTATION_ID = "711-53200-19255-0"
export const DEFAULT_AMAZON_TAG = "ewal-csd-20"

export function getEbayCampaignId(): string {
  return process.env.NEXT_PUBLIC_EBAY_CAMPAIGN_ID || DEFAULT_EBAY_CAMPAIGN_ID
}

export function getTcgplayerImpactBaseUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_TCGPLAYER_IMPACT_URL?.trim()
  return url ? url : null
}

/**
 * Resolve the Amazon Associates Tracking ID.
 * Returns null if explicitly disabled (empty string, "off", or "none").
 */
export function getAmazonTag(): string | null {
  const raw = process.env.NEXT_PUBLIC_AMAZON_TAG
  if (raw === undefined) return DEFAULT_AMAZON_TAG
  const trimmed = raw.trim()
  if (
    trimmed === "" ||
    trimmed.toLowerCase() === "off" ||
    trimmed.toLowerCase() === "none"
  ) {
    return null
  }
  return trimmed
}

/**
 * Build a standard eBay Partner Network (US) search link with customid tracking.
 */
export function buildEbaySearchUrl(
  query: string,
  customId: string,
  options?: { soldOnly?: boolean }
): string {
  const campId = getEbayCampaignId()
  const params = new URLSearchParams({
    _nkw: query,
    mkcid: "1",
    mkrid: EBAY_US_ROTATION_ID,
    siteid: "0",
    campid: campId,
    customid: customId.slice(0, 100),
    toolid: "10001",
    mkevt: "1",
  })
  if (options?.soldOnly) {
    params.set("LH_Sold", "1")
    params.set("LH_Complete", "1")
  }
  return `https://www.ebay.com/sch/i.html?${params.toString()}`
}

/**
 * Build an Impact.com TCGplayer deep link when NEXT_PUBLIC_TCGPLAYER_IMPACT_URL is configured.
 */
export function buildTcgplayerSearchUrl(
  query: string,
  subId: string
): string | null {
  const base = getTcgplayerImpactBaseUrl()
  if (!base) return null
  const target = `https://www.tcgplayer.com/search/all/product?q=${encodeURIComponent(query)}`
  const sep = base.includes("?") ? "&" : "?"
  return `${base}${sep}u=${encodeURIComponent(target)}&subId1=${encodeURIComponent(subId.slice(0, 64))}`
}

/**
 * Build a direct Amazon.com Associates search URL (no cloaking/redirects).
 */
export function buildAmazonSearchUrl(query: string): string | null {
  const tag = getAmazonTag()
  if (!tag) return null
  const params = new URLSearchParams({
    k: query,
    tag,
  })
  return `https://www.amazon.com/s?${params.toString()}`
}

interface GamePreset {
  label: string
  ebayQuery: string
  sublabel: string
  gradedQuery?: string
  soldQuery?: string
  vintageQuery?: string
}

const SPORTS_PRESET: GamePreset = {
  label: "Sports Cards & PSA Graded Slabs",
  ebayQuery: "PSA graded sports cards hobby box",
  sublabel: "Hobby boxes, rookies & graded cards",
  soldQuery: "PSA graded sports cards rookie auto",
  vintageQuery: "vintage PSA BGS sports cards singles",
}

const LORCANA_PRESET: GamePreset = {
  label: "Disney Lorcana Boxes & Enchanteds",
  ebayQuery: "Disney Lorcana booster box",
  sublabel: "Sealed boxes, troves & singles",
}

const GAME_PRESETS: Record<string, GamePreset> = {
  pokemon: {
    label: "Pokémon Booster Boxes & Singles",
    ebayQuery: "Pokemon TCG booster box sealed",
    sublabel: "Sealed boxes, packs & PSA slabs",
    gradedQuery: "PSA 10 Pokemon card graded",
    soldQuery: "Pokemon card vintage holo PSA",
  },
  "magic-the-gathering": {
    label: "Magic: The Gathering Collector & Play Boosters",
    ebayQuery: "Magic The Gathering collector booster box",
    sublabel: "Collector boosters, Commander & staples",
    soldQuery: "Magic The Gathering reserve list foil",
  },
  "yu-gi-oh": {
    label: "Yu-Gi-Oh! Booster Boxes & Singles",
    ebayQuery: "Yu-Gi-Oh booster box TCG",
    sublabel: "Booster boxes, tins & rare singles",
    soldQuery: "Yu-Gi-Oh PSA graded vintage 1st edition",
  },
  sports: SPORTS_PRESET,
  "sports-cards": SPORTS_PRESET,
  "union-arena": {
    label: "Union Arena Booster Boxes & Decks",
    ebayQuery: "Union Arena TCG booster box",
    sublabel: "Hard-to-find boxes & starter decks",
  },
  riftbound: {
    label: "Riftbound Booster Boxes & Singles",
    ebayQuery: "Riftbound TCG booster box",
    sublabel: "Sealed booster boxes, decks & chase singles",
  },
  "one-piece": {
    label: "One Piece Card Game Boxes & Singles",
    ebayQuery: "One Piece Card Game booster box",
    sublabel: "Sealed displays, promos & alt arts",
  },
  "flesh-and-blood": {
    label: "Flesh and Blood Boxes & Singles",
    ebayQuery: "Flesh and Blood TCG booster box",
    sublabel: "Booster boxes, blitz decks & cold foils",
  },
  lorcana: LORCANA_PRESET,
  "disney-lorcana": LORCANA_PRESET,
  "dragon-ball-super": {
    label: "Dragon Ball Super Fusion World & Masters",
    ebayQuery: "Dragon Ball Super card game booster box",
    sublabel: "Booster boxes & SCR singles",
  },
  "star-wars-unlimited": {
    label: "Star Wars Unlimited Boxes & Singles",
    ebayQuery: "Star Wars Unlimited booster box",
    sublabel: "Sealed boxes & showcase leaders",
  },
  gundam: {
    label: "Gundam Card Game Boxes & Decks",
    ebayQuery: "Gundam Card Game booster box starter deck",
    sublabel: "Sealed boxes, starter decks & singles",
  },
}

export type AffiliateIntent = "buy" | "sell"

/**
 * Generate contextual card-focused affiliate offers (eBay + optional TCGplayer)
 * for a list of game slugs/names. Always reserves slots for cards/slabs/sealed
 * so collector supplies on Amazon never displace eBay conversions.
 */
export function getAffiliateOffersForGames(
  gameItems: { slug: string; displayName: string }[],
  contextId: string,
  maxOffers = 3,
  intent: AffiliateIntent = "buy"
): AffiliateOffer[] {
  const offers: AffiliateOffer[] = []

  if (intent === "sell") {
    if (gameItems.length > 0) {
      const primary = gameItems[0]
      const preset = GAME_PRESETS[primary.slug]
      const soldQuery = preset?.soldQuery ?? `${primary.displayName} card singles`
      const gradedQuery = preset?.gradedQuery ?? `PSA ${primary.displayName} card`
      const liveQuery = preset?.ebayQuery ?? `${primary.displayName} TCG booster box cards`

      offers.push(
        {
          label: `Check Recently Sold ${primary.displayName} Prices`,
          sublabel: "Real eBay sold comps before visiting a shop",
          href: buildEbaySearchUrl(soldQuery, `${contextId}-${primary.slug}-sold`, {
            soldOnly: true,
          }),
          partner: "eBay",
          category: "cards",
        },
        {
          label: `PSA Graded ${primary.displayName} Sold Comps`,
          sublabel: "Compare graded slab values vs. raw singles",
          href: buildEbaySearchUrl(
            gradedQuery,
            `${contextId}-${primary.slug}-psa-sold`,
            { soldOnly: true }
          ),
          partner: "eBay",
          category: "cards",
        },
        {
          label: `Compare Live ${primary.displayName} Listings`,
          sublabel: "See current asking prices & demand",
          href: buildEbaySearchUrl(liveQuery, `${contextId}-${primary.slug}-live`),
          partner: "eBay",
          category: "cards",
        }
      )
      return offers.slice(0, maxOffers)
    }

    const sellFallback: AffiliateOffer[] = [
      {
        label: "Pokémon Cards Sold Comps",
        sublabel: "Real eBay sold prices for vintage & modern",
        href: buildEbaySearchUrl(
          "Pokemon card vintage holo PSA",
          `${contextId}-pokemon-sold`,
          { soldOnly: true }
        ),
        partner: "eBay",
        category: "cards",
      },
      {
        label: "Sports Cards Sold Comps",
        sublabel: "Recent rookie, auto & PSA slab sales",
        href: buildEbaySearchUrl(
          "PSA graded sports cards rookie auto",
          `${contextId}-sports-sold`,
          { soldOnly: true }
        ),
        partner: "eBay",
        category: "cards",
      },
      {
        label: "Magic: The Gathering Sold Comps",
        sublabel: "Recent singles & foil prices on eBay",
        href: buildEbaySearchUrl(
          "Magic The Gathering reserve list foil",
          `${contextId}-mtg-sold`,
          { soldOnly: true }
        ),
        partner: "eBay",
        category: "cards",
      },
    ]
    return sellFallback.slice(0, maxOffers)
  }

  const seen = new Set<string>()

  for (const g of gameItems) {
    if (offers.length >= maxOffers) break
    if (seen.has(g.slug)) continue
    seen.add(g.slug)

    const preset = GAME_PRESETS[g.slug]
    const query = preset?.ebayQuery ?? `${g.displayName} TCG booster box cards`
    const label = preset?.label ?? `${g.displayName} Boxes & Singles`
    const sublabel = preset?.sublabel ?? "Live listings & sealed product"

    offers.push({
      label,
      sublabel,
      href: buildEbaySearchUrl(query, `${contextId}-${g.slug}`),
      partner: "eBay",
      category: "cards",
    })

    // If TCGplayer Impact link is configured and this is a single-game page, also include TCGplayer
    const tcgUrl = buildTcgplayerSearchUrl(g.displayName, `${contextId}-${g.slug}`)
    if (tcgUrl && gameItems.length === 1 && offers.length < maxOffers) {
      offers.push({
        label: `Shop ${g.displayName} on TCGplayer`,
        sublabel: "Market prices for singles & sealed",
        href: tcgUrl,
        partner: "TCGplayer",
        category: "cards",
      })
    }
  }

  // Single-game pages: fill remaining slots with graded & vintage/rare singles angles
  if (gameItems.length === 1) {
    const g = gameItems[0]
    const preset = GAME_PRESETS[g.slug]
    if (offers.length < maxOffers) {
      const gradedQuery = preset?.gradedQuery ?? `PSA ${g.displayName} card`
      offers.push({
        label: `PSA Graded ${g.displayName} Cards`,
        sublabel: preset?.gradedQuery
          ? "PSA 10 slabs & verified collector singles"
          : "Verified slabs & collector singles",
        href: buildEbaySearchUrl(
          gradedQuery,
          `${contextId}-${g.slug}-graded`
        ),
        partner: "eBay",
        category: "cards",
      })
    }
    if (offers.length < maxOffers) {
      const vintageQuery =
        preset?.vintageQuery ?? `${g.displayName} vintage rare singles`
      offers.push({
        label: `Vintage & Rare ${g.displayName} Singles`,
        sublabel: "Out-of-print cards & grail hunts",
        href: buildEbaySearchUrl(
          vintageQuery,
          `${contextId}-${g.slug}-vintage`
        ),
        partner: "eBay",
        category: "cards",
      })
    }
  }

  // Fallback when no games are tagged
  if (offers.length === 0) {
    offers.push(
      {
        label: "Pokémon Booster Boxes & Singles",
        sublabel: "Sealed boxes, packs & PSA slabs",
        href: buildEbaySearchUrl(
          "Pokemon TCG booster box sealed",
          `${contextId}-pokemon`
        ),
        partner: "eBay",
        category: "cards",
      },
      {
        label: "PSA Graded Pokémon & Sports Slabs",
        sublabel: "Verified PSA 9–10 slabs & key rookies",
        href: buildEbaySearchUrl(
          "PSA 10 Pokemon card graded",
          `${contextId}-psa-graded`
        ),
        partner: "eBay",
        category: "cards",
      },
      {
        label: "Magic: The Gathering Collector & Play Boosters",
        sublabel: "Collector boosters, Commander & staples",
        href: buildEbaySearchUrl(
          "Magic The Gathering collector booster box",
          `${contextId}-mtg`
        ),
        partner: "eBay",
        category: "cards",
      }
    )
  }

  // Fill remaining slot (e.g., 2-game pages) with graded slabs on eBay
  if (offers.length < maxOffers) {
    offers.push({
      label: "PSA & BGS Graded Trading Cards",
      sublabel: "Authenticated slabs & rare singles",
      href: buildEbaySearchUrl(
        "PSA BGS graded trading cards",
        `${contextId}-graded`
      ),
      partner: "eBay",
      category: "cards",
    })
  }

  return offers.slice(0, maxOffers)
}

interface SupplyPreset {
  label: string
  sublabel: string
  query: string
}

const SPORTS_SUPPLIES: SupplyPreset[] = [
  {
    label: "35pt Toploaders & Penny Sleeves",
    sublabel: "Rigid protection for raw singles",
    query: "Ultra PRO 35pt toploaders penny sleeves",
  },
  {
    label: "One-Touch Magnetic Card Holders",
    sublabel: "UV display cases for hits & autos",
    query: "Ultra PRO 35pt One Touch magnetic card holder",
  },
  {
    label: "Graded Card Storage Case",
    sublabel: "Protective case for PSA & BGS slabs",
    query: "PSA graded card storage box case",
  },
]

const YUGIOH_SUPPLIES: SupplyPreset[] = [
  {
    label: "Japanese Size Card Sleeves",
    sublabel: "Small-size matte sleeves for Yu-Gi-Oh!",
    query: "Dragon Shield Japanese size matte card sleeves",
  },
  {
    label: "9-Pocket Zippered Card Binder",
    sublabel: "Side-loading archival trade binder",
    query: "Vault X 9 pocket zippered card binder",
  },
  {
    label: "Toploaders & Deck Storage",
    sublabel: "Rigid sleeves & tournament deck box",
    query: "Ultra PRO toploaders deck box trading cards",
  },
]

const MTG_SUPPLIES: SupplyPreset[] = [
  {
    label: "Dragon Shield Matte Sleeves",
    sublabel: "Standard-size sleeves for 100-card decks",
    query: "Dragon Shield matte standard size card sleeves",
  },
  {
    label: "Commander Deck Box (100+ Cards)",
    sublabel: "Protective box for EDH & play decks",
    query: "MTG commander deck box 100 double sleeved",
  },
  {
    label: "9-Pocket Zippered Card Binder",
    sublabel: "Side-loading binder for trade singles",
    query: "Vault X 9 pocket zippered card binder",
  },
]

const POKEMON_SUPPLIES: SupplyPreset[] = [
  {
    label: "Penny Sleeves & 35pt Toploaders",
    sublabel: "Essential protection for rare pulls",
    query: "Ultra PRO penny sleeves toploaders trading cards",
  },
  {
    label: "One-Touch Magnetic Card Holders",
    sublabel: "UV magnetic cases for chase hits & holos",
    query: "Ultra PRO 35pt One Touch magnetic card holder",
  },
  {
    label: "Graded Card Storage Case",
    sublabel: "Protective case for PSA & CGC slabs",
    query: "PSA graded card storage box case",
  },
]

const SELLER_SUPPLIES: SupplyPreset[] = [
  {
    label: "35pt Toploaders & Penny Sleeves",
    sublabel: "Rigid protection for trade-ins & shipping",
    query: "Ultra PRO 35pt toploaders penny sleeves",
  },
  {
    label: "Card Shipping Mailers & Team Bags",
    sublabel: "Bubble mailers & sleeves for safe delivery",
    query: "trading card shipping supplies team bags bubble mailers",
  },
  {
    label: "One-Touch Magnetic Card Holders",
    sublabel: "Showcase high-value hits before selling",
    query: "Ultra PRO 35pt One Touch magnetic card holder",
  },
]

const GENERAL_TCG_SUPPLIES: SupplyPreset[] = [
  {
    label: "Penny Sleeves & 35pt Toploaders",
    sublabel: "Essential protection for rare pulls",
    query: "Ultra PRO penny sleeves toploaders trading cards",
  },
  {
    label: "One-Touch Magnetic Card Holders",
    sublabel: "UV magnetic cases for hits & grails",
    query: "Ultra PRO 35pt One Touch magnetic card holder",
  },
  {
    label: "9-Pocket Zippered Card Binder",
    sublabel: "Side-loading archival collector binder",
    query: "Vault X 9 pocket zippered card binder",
  },
]

/**
 * Generate complementary Amazon Associates supply offers (sleeves, toploaders,
 * magnetic holders, binders, slab cases, mailers) without competing with eBay card offers.
 */
export function getAmazonSupplyOffersForGames(
  gameItems: { slug: string; displayName: string }[],
  maxOffers = 3,
  intent: AffiliateIntent = "buy"
): AffiliateOffer[] {
  const tag = getAmazonTag()
  if (!tag) return []

  const singleSlug = gameItems.length === 1 ? gameItems[0].slug : null
  let presets: SupplyPreset[]

  if (intent === "sell") {
    presets = SELLER_SUPPLIES
  } else if (singleSlug === "sports" || singleSlug === "sports-cards") {
    presets = SPORTS_SUPPLIES
  } else if (singleSlug === "pokemon") {
    presets = POKEMON_SUPPLIES
  } else if (singleSlug === "yu-gi-oh") {
    presets = YUGIOH_SUPPLIES
  } else if (singleSlug === "magic-the-gathering") {
    presets = MTG_SUPPLIES
  } else {
    presets = GENERAL_TCG_SUPPLIES
  }

  return presets
    .slice(0, maxOffers)
    .map((item): AffiliateOffer | null => {
      const href = buildAmazonSearchUrl(item.query)
      if (!href) return null
      return {
        label: item.label,
        sublabel: item.sublabel,
        href,
        partner: "Amazon",
        category: "supplies",
      }
    })
    .filter((item): item is AffiliateOffer => item !== null)
}

const TEXT_GAME_MATCHERS: {
  pattern: RegExp
  game: { slug: string; displayName: string }
}[] = [
  { pattern: /\bpok[eé]mon\b/i, game: { slug: "pokemon", displayName: "Pokemon" } },
  {
    pattern: /\b(magic|mtg|commander|edh)\b/i,
    game: { slug: "magic-the-gathering", displayName: "Magic: The Gathering" },
  },
  {
    pattern: /\b(yu-?gi-?oh)\b/i,
    game: { slug: "yu-gi-oh", displayName: "Yu-Gi-Oh!" },
  },
  {
    pattern: /\b(sports|baseball|basketball|football|soccer|hockey)\b/i,
    game: { slug: "sports", displayName: "Sports Cards" },
  },
  {
    pattern: /\blorcana\b/i,
    game: { slug: "lorcana", displayName: "Disney Lorcana" },
  },
  {
    pattern: /\bone[\s-]+piece\b/i,
    game: { slug: "one-piece", displayName: "One Piece" },
  },
  {
    pattern: /\bflesh[\s-]+and[\s-]+blood\b/i,
    game: { slug: "flesh-and-blood", displayName: "Flesh and Blood" },
  },
  {
    pattern: /\bunion[\s-]+arena\b/i,
    game: { slug: "union-arena", displayName: "Union Arena" },
  },
  {
    pattern: /\briftbound\b/i,
    game: { slug: "riftbound", displayName: "Riftbound" },
  },
  {
    pattern: /\bdragon[\s-]+ball\b/i,
    game: { slug: "dragon-ball-super", displayName: "Dragon Ball Super" },
  },
  {
    pattern: /\bstar[\s-]+wars[\s-]+unlimited\b/i,
    game: { slug: "star-wars-unlimited", displayName: "Star Wars Unlimited" },
  },
  {
    pattern: /\bgundam[\s-]+(card|tcg)\b/i,
    game: { slug: "gundam", displayName: "Gundam Card Game" },
  },
]

/**
 * Infer relevant games from article titles or slugs for contextual affiliate offers.
 */
export function inferGamesFromText(
  text: string
): { slug: string; displayName: string }[] {
  const matched: { slug: string; displayName: string }[] = []
  const seen = new Set<string>()
  for (const { pattern, game } of TEXT_GAME_MATCHERS) {
    if (pattern.test(text) && !seen.has(game.slug)) {
      seen.add(game.slug)
      matched.push(game)
    }
  }
  return matched
}
