export interface AffiliateOffer {
  label: string
  sublabel: string
  href: string
  partner: "eBay" | "TCGplayer"
}

const DEFAULT_EBAY_CAMPAIGN_ID = "5339273149"
const EBAY_US_ROTATION_ID = "711-53200-19255-0"

export function getEbayCampaignId(): string {
  return process.env.NEXT_PUBLIC_EBAY_CAMPAIGN_ID || DEFAULT_EBAY_CAMPAIGN_ID
}

export function getTcgplayerImpactBaseUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_TCGPLAYER_IMPACT_URL?.trim()
  return url ? url : null
}

/**
 * Build a standard eBay Partner Network (US) search link with customid tracking.
 */
export function buildEbaySearchUrl(query: string, customId: string): string {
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

interface GamePreset {
  label: string
  ebayQuery: string
  sublabel: string
}

const GAME_PRESETS: Record<string, GamePreset> = {
  pokemon: {
    label: "Pokémon Booster Boxes & Singles",
    ebayQuery: "Pokemon TCG booster box sealed",
    sublabel: "Sealed boxes, packs & PSA slabs",
  },
  "magic-the-gathering": {
    label: "Magic: The Gathering Sealed & Singles",
    ebayQuery: "Magic The Gathering booster box",
    sublabel: "Play boosters, Commander & staples",
  },
  "yu-gi-oh": {
    label: "Yu-Gi-Oh! Booster Boxes & Singles",
    ebayQuery: "Yu-Gi-Oh booster box TCG",
    sublabel: "Booster boxes, tins & rare singles",
  },
  "sports-cards": {
    label: "Sports Cards & PSA Graded Slabs",
    ebayQuery: "PSA graded sports cards hobby box",
    sublabel: "Hobby boxes, rookies & graded cards",
  },
  "union-arena": {
    label: "Union Arena Booster Boxes & Decks",
    ebayQuery: "Union Arena TCG booster box",
    sublabel: "Hard-to-find boxes & starter decks",
  },
  riftbound: {
    label: "Riftbound TCG Packs & Singles",
    ebayQuery: "Riftbound TCG booster box cards",
    sublabel: "Booster packs, decks & singles",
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
  "disney-lorcana": {
    label: "Disney Lorcana Boxes & Enchanteds",
    ebayQuery: "Disney Lorcana booster box",
    sublabel: "Sealed boxes, troves & singles",
  },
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
}

/**
 * Generate contextual affiliate offers for a list of game slugs/names.
 */
export function getAffiliateOffersForGames(
  gameItems: { slug: string; displayName: string }[],
  contextId: string,
  maxOffers = 3
): AffiliateOffer[] {
  const offers: AffiliateOffer[] = []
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
    })

    // If TCGplayer Impact link is configured and this is a single-game page, also include TCGplayer
    const tcgUrl = buildTcgplayerSearchUrl(g.displayName, `${contextId}-${g.slug}`)
    if (tcgUrl && gameItems.length === 1 && offers.length < maxOffers) {
      offers.push({
        label: `Shop ${g.displayName} on TCGplayer`,
        sublabel: "Market prices for singles & sealed",
        href: tcgUrl,
        partner: "TCGplayer",
      })
    }
  }

  // Fallback for single-game pages: add a second specific eBay angle (graded / singles)
  if (gameItems.length === 1 && offers.length < maxOffers) {
    const g = gameItems[0]
    offers.push({
      label: `PSA Graded ${g.displayName} Cards`,
      sublabel: "Verified slabs & collector singles",
      href: buildEbaySearchUrl(
        `PSA ${g.displayName} card`,
        `${contextId}-${g.slug}-graded`
      ),
      partner: "eBay",
    })
  }

  // Fallback when a shop has no tagged games
  if (offers.length === 0) {
    offers.push(
      {
        label: "Pokémon & TCG Booster Boxes",
        sublabel: "Sealed boxes, packs & singles",
        href: buildEbaySearchUrl("Pokemon TCG booster box", `${contextId}-pokemon`),
        partner: "eBay",
      },
      {
        label: "Sports Cards & PSA Graded Slabs",
        sublabel: "Hobby boxes & graded rookies",
        href: buildEbaySearchUrl(
          "PSA graded sports cards",
          `${contextId}-sports`
        ),
        partner: "eBay",
      }
    )
  }

  // Always helpful collector supplies option if there is room
  if (offers.length < maxOffers) {
    offers.push({
      label: "Card Sleeves, Toploaders & Binders",
      sublabel: "Collector protection supplies",
      href: buildEbaySearchUrl(
        "trading card toploaders sleeves binder",
        `${contextId}-supplies`
      ),
      partner: "eBay",
    })
  }

  return offers.slice(0, maxOffers)
}
