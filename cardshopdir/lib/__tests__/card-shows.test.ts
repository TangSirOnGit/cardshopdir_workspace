import { describe, expect, it } from "bun:test"
import { CARD_SHOWS, CARD_SHOW_REGIONS } from "../card-shows"

describe("CARD_SHOWS catalog", () => {
  it("contains at least 20 curated shows with unique slugs", () => {
    expect(CARD_SHOWS.length).toBeGreaterThanOrEqual(20)
    const slugs = new Set(CARD_SHOWS.map((s) => s.slug))
    expect(slugs.size).toBe(CARD_SHOWS.length)
  })

  it("covers every defined region", () => {
    const present = new Set(CARD_SHOWS.map((s) => s.region))
    for (const r of CARD_SHOW_REGIONS) {
      expect(present.has(r)).toBe(true)
    }
  })

  it("uses valid https official URLs and internal directory paths", () => {
    for (const show of CARD_SHOWS) {
      expect(show.directoryHref.startsWith("/directory")).toBe(true)
      expect(show.cadence.length).toBeGreaterThan(5)
      if (show.websiteUrl) {
        const parsed = new URL(show.websiteUrl)
        expect(parsed.protocol).toBe("https:")
      }
    }
  })
})
