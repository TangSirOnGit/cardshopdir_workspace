import { afterEach, describe, expect, it } from "bun:test"
import {
  DEFAULT_AMAZON_TAG,
  buildAmazonSearchUrl,
  getAffiliateOffersForGames,
  getAmazonSupplyOffersForGames,
  getAmazonTag,
  inferGamesFromText,
} from "../affiliate"

const originalAmazonTag = process.env.NEXT_PUBLIC_AMAZON_TAG
const originalTcgUrl = process.env.NEXT_PUBLIC_TCGPLAYER_IMPACT_URL

afterEach(() => {
  if (originalAmazonTag === undefined) {
    delete process.env.NEXT_PUBLIC_AMAZON_TAG
  } else {
    process.env.NEXT_PUBLIC_AMAZON_TAG = originalAmazonTag
  }
  if (originalTcgUrl === undefined) {
    delete process.env.NEXT_PUBLIC_TCGPLAYER_IMPACT_URL
  } else {
    process.env.NEXT_PUBLIC_TCGPLAYER_IMPACT_URL = originalTcgUrl
  }
})

describe("Amazon tag and URL builder", () => {
  it("falls back to DEFAULT_AMAZON_TAG when env is unset", () => {
    delete process.env.NEXT_PUBLIC_AMAZON_TAG
    expect(getAmazonTag()).toBe(DEFAULT_AMAZON_TAG)
    expect(DEFAULT_AMAZON_TAG).toBe("ewal-csd-20")
  })

  it("uses env override when provided", () => {
    process.env.NEXT_PUBLIC_AMAZON_TAG = "custom-tag-20"
    expect(getAmazonTag()).toBe("custom-tag-20")
  })

  it("returns null when explicitly disabled", () => {
    for (const disabledValue of ["", "   ", "off", "OFF", "none", "None"]) {
      process.env.NEXT_PUBLIC_AMAZON_TAG = disabledValue
      expect(getAmazonTag()).toBeNull()
      expect(buildAmazonSearchUrl("Ultra PRO toploaders")).toBeNull()
    }
  })

  it("builds a direct amazon.com search URL with k and tag", () => {
    process.env.NEXT_PUBLIC_AMAZON_TAG = "ewal-csd-20"
    const urlStr = buildAmazonSearchUrl("Ultra PRO 35pt toploaders")
    expect(urlStr).not.toBeNull()
    const url = new URL(urlStr!)
    expect(url.origin).toBe("https://www.amazon.com")
    expect(url.pathname).toBe("/s")
    expect(url.searchParams.get("k")).toBe("Ultra PRO 35pt toploaders")
    expect(url.searchParams.get("tag")).toBe("ewal-csd-20")
  })
})

describe("getAffiliateOffersForGames (cards only)", () => {
  it("always preserves 3 card-only offers for 0, 1, 2, and 4 games", () => {
    delete process.env.NEXT_PUBLIC_TCGPLAYER_IMPACT_URL

    const zero = getAffiliateOffersForGames([], "ctx-0")
    expect(zero).toHaveLength(3)
    expect(zero.every((o) => o.category === "cards" && o.partner === "eBay")).toBe(
      true
    )

    const one = getAffiliateOffersForGames(
      [{ slug: "pokemon", displayName: "Pokemon" }],
      "ctx-1"
    )
    expect(one).toHaveLength(3)
    expect(one.every((o) => o.category === "cards" && o.partner === "eBay")).toBe(
      true
    )
    expect(one[1].label).toContain("PSA Graded")
    expect(new URL(one[1].href).searchParams.get("_nkw")).toBe(
      "PSA 10 Pokemon card graded"
    )
    expect(one[2].label).toContain("Vintage & Rare")

    const two = getAffiliateOffersForGames(
      [
        { slug: "pokemon", displayName: "Pokemon" },
        { slug: "one-piece", displayName: "One Piece" },
      ],
      "ctx-2"
    )
    expect(two).toHaveLength(3)
    expect(two.every((o) => o.category === "cards" && o.partner === "eBay")).toBe(
      true
    )
    expect(two[2].label).toContain("PSA & BGS")

    const four = getAffiliateOffersForGames(
      [
        { slug: "pokemon", displayName: "Pokemon" },
        { slug: "magic-the-gathering", displayName: "Magic: The Gathering" },
        { slug: "yu-gi-oh", displayName: "Yu-Gi-Oh!" },
        { slug: "sports", displayName: "Sports Cards" },
      ],
      "ctx-4"
    )
    expect(four).toHaveLength(3)
    expect(four.every((o) => o.category === "cards" && o.partner === "eBay")).toBe(
      true
    )
  })

  it("matches DB slugs 'sports' and 'lorcana' accurately", () => {
    const sports = getAffiliateOffersForGames(
      [{ slug: "sports", displayName: "Sports Cards" }],
      "game-sports"
    )
    expect(sports[0].label).toBe("Sports Cards & PSA Graded Slabs")
    expect(new URL(sports[0].href).searchParams.get("_nkw")).toBe(
      "PSA graded sports cards hobby box"
    )
    expect(new URL(sports[2].href).searchParams.get("_nkw")).toBe(
      "vintage PSA BGS sports cards singles"
    )

    const lorcana = getAffiliateOffersForGames(
      [{ slug: "lorcana", displayName: "Disney Lorcana" }],
      "game-lorcana"
    )
    expect(lorcana[0].label).toBe("Disney Lorcana Boxes & Enchanteds")
    expect(new URL(lorcana[0].href).searchParams.get("_nkw")).toBe(
      "Disney Lorcana booster box"
    )

    const mtg = getAffiliateOffersForGames(
      [{ slug: "magic-the-gathering", displayName: "Magic: The Gathering" }],
      "game-mtg"
    )
    expect(new URL(mtg[0].href).searchParams.get("_nkw")).toBe(
      "Magic The Gathering collector booster box"
    )
  })

  it("supports sell intent with eBay sold comps (LH_Sold=1 & LH_Complete=1)", () => {
    const offers = getAffiliateOffersForGames(
      [{ slug: "pokemon", displayName: "Pokemon" }],
      "blog-where-to-sell-pokemon",
      3,
      "sell"
    )
    expect(offers).toHaveLength(3)
    const soldUrl = new URL(offers[0].href)
    expect(soldUrl.searchParams.get("LH_Sold")).toBe("1")
    expect(soldUrl.searchParams.get("LH_Complete")).toBe("1")
    expect(offers[0].label).toContain("Recently Sold")
    const psaSoldUrl = new URL(offers[1].href)
    expect(psaSoldUrl.searchParams.get("LH_Sold")).toBe("1")
    expect(offers[2].label).toContain("Live")
  })
})

describe("getAmazonSupplyOffersForGames", () => {
  it("returns empty array when Amazon tag is disabled", () => {
    process.env.NEXT_PUBLIC_AMAZON_TAG = "off"
    expect(
      getAmazonSupplyOffersForGames([{ slug: "pokemon", displayName: "Pokemon" }])
    ).toEqual([])
  })

  it("returns sports-specific supplies for single-game sports", () => {
    process.env.NEXT_PUBLIC_AMAZON_TAG = "ewal-csd-20"
    const offers = getAmazonSupplyOffersForGames([
      { slug: "sports", displayName: "Sports Cards" },
    ])
    expect(offers).toHaveLength(3)
    expect(
      offers.every((o) => o.partner === "Amazon" && o.category === "supplies")
    ).toBe(true)
    expect(offers[0].label).toContain("35pt Toploaders")
    expect(offers[1].label).toContain("One-Touch")
    expect(offers[2].label).toContain("Graded Card Storage")
  })

  it("returns Japanese-size sleeves for single-game Yu-Gi-Oh!", () => {
    process.env.NEXT_PUBLIC_AMAZON_TAG = "ewal-csd-20"
    const offers = getAmazonSupplyOffersForGames([
      { slug: "yu-gi-oh", displayName: "Yu-Gi-Oh!" },
    ])
    expect(offers[0].label).toContain("Japanese Size")
    expect(new URL(offers[0].href).searchParams.get("tag")).toBe("ewal-csd-20")
  })

  it("returns MTG Commander supplies for single-game MTG", () => {
    process.env.NEXT_PUBLIC_AMAZON_TAG = "ewal-csd-20"
    const offers = getAmazonSupplyOffersForGames([
      { slug: "magic-the-gathering", displayName: "Magic: The Gathering" },
    ])
    expect(offers[0].label).toContain("Dragon Shield")
    expect(offers[1].label).toContain("Commander Deck Box")
  })

  it("returns Pokemon slab-focused supplies and seller shipping supplies", () => {
    process.env.NEXT_PUBLIC_AMAZON_TAG = "ewal-csd-20"
    const pokemon = getAmazonSupplyOffersForGames(
      [{ slug: "pokemon", displayName: "Pokemon" }],
      3
    )
    expect(pokemon).toHaveLength(3)
    expect(pokemon[0].label).toContain("Penny Sleeves")
    expect(pokemon[1].label).toContain("One-Touch")
    expect(pokemon[2].label).toContain("Graded Card Storage")

    const seller = getAmazonSupplyOffersForGames(
      [{ slug: "pokemon", displayName: "Pokemon" }],
      3,
      "sell"
    )
    expect(seller).toHaveLength(3)
    expect(seller[1].label).toContain("Card Shipping Mailers")

    const multi = getAmazonSupplyOffersForGames([
      { slug: "sports", displayName: "Sports Cards" },
      { slug: "yu-gi-oh", displayName: "Yu-Gi-Oh!" },
    ])
    expect(multi).toHaveLength(3)
    expect(multi[0].label).toContain("Penny Sleeves")
  })
})

describe("inferGamesFromText", () => {
  it("extracts matching games from blog titles and slugs", () => {
    expect(
      inferGamesFromText("Where to Sell Pokémon Cards in Texas sell-pokemon-cards")
    ).toEqual([{ slug: "pokemon", displayName: "Pokemon" }])

    expect(
      inferGamesFromText("Best MTG Commander & Yu-Gi-Oh! Shops")
    ).toEqual([
      { slug: "magic-the-gathering", displayName: "Magic: The Gathering" },
      { slug: "yu-gi-oh", displayName: "Yu-Gi-Oh!" },
    ])

    expect(inferGamesFromText("How to Ship Baseball Cards Safely")).toEqual([
      { slug: "sports", displayName: "Sports Cards" },
    ])

    expect(inferGamesFromText("Disney Lorcana & One Piece Buying Guide")).toEqual([
      { slug: "one-piece", displayName: "One Piece" },
      { slug: "lorcana", displayName: "Disney Lorcana" },
    ].sort((a, b) => a.slug.localeCompare(b.slug)))

    expect(inferGamesFromText("General Local Game Store Tips")).toEqual([])
  })
})
