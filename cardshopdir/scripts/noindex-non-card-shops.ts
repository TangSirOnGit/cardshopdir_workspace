/**
 * Audit and deindex non-card-shop big-box / general retail / military PX chains
 * that generate zero-click hours noise in GSC and dilute topical authority.
 *
 * Usage:
 *   bun run scripts/noindex-non-card-shops.ts          # dry-run (default)
 *   bun run scripts/noindex-non-card-shops.ts --apply  # set should_index = false
 */
import { db } from "../lib/db"
import { shops } from "../lib/db/schema"
import { eq, inArray } from "drizzle-orm"

interface ChainRule {
  label: string
  pattern: RegExp
}

const NON_CARD_CHAIN_RULES: ChainRule[] = [
  { label: "pOpshelf", pattern: /\bpopshelf\b/i },
  { label: "Dunham's Sports", pattern: /\bdunham'?s\s+sports\b/i },
  { label: "Vintage Stock", pattern: /\bvintage\s+stock\b/i },
  { label: "Game X Change", pattern: /\bgame\s*x\s*change\b/i },
  { label: "Military Exchange (PX/BX)", pattern: /\b(main|base|post)\s+exchange\b|\baafes\b/i },
  { label: "Dollar General / Tree / Family Dollar", pattern: /\b(dollar\s+general|dollar\s+tree|family\s+dollar)\b/i },
  { label: "Five Below", pattern: /\bfive\s+below\b/i },
  { label: "Walmart / Target / Costco / Sam's Club", pattern: /\b(walmart|target\b|costco|sam'?s\s+club)\b/i },
  { label: "Best Buy / Burlington / Walgreens / CVS", pattern: /\b(best\s+buy|burlington\b|walgreens|cvs\s+pharmacy)\b/i },
  { label: "Farm / Ranch / Hardware Supply", pattern: /\b(farm\s*&?\s*ranch\s+supply|ranch\s*&?\s*home|tractor\s+supply|home\s+depot|lowe'?s|ace\s+hardware|menards|fleet\s+farm|rural\s+king)\b/i },
  { label: "Disc Traders (Used Media Chain)", pattern: /\bdisc\s+traders\b/i },
  { label: "Gambling / Casino / Dispensary", pattern: /\b(games\s+of\s+chance|gaming\s+parlor|casino|lottery|dispensary)\b/i },
]

// Verified zero-click non-card outliers from GSC 28d audit
const NON_CARD_EXACT_SLUGS = new Set([
  "sioux-shop-at-ralph-engelstad-arena-grand-forks-nd",
  "off-the-wagon-kent-oh",
  "hooked-on-toys-sporting-goods-wenatchee-wa",
])

function matchChain(name: string, slug: string): string | null {
  if (NON_CARD_EXACT_SLUGS.has(slug)) return "Verified non-card outlier (GSC)"
  for (const rule of NON_CARD_CHAIN_RULES) {
    if (rule.pattern.test(name)) return rule.label
  }
  return null
}

async function main() {
  const apply = process.argv.includes("--apply")

  const indexed = await db
    .select({
      id: shops.id,
      slug: shops.slug,
      name: shops.name,
      city: shops.city,
      state: shops.state,
      shopType: shops.shopType,
    })
    .from(shops)
    .where(eq(shops.shouldIndex, true))

  const grouped = new Map<string, typeof indexed>()
  const matchedIds: number[] = []

  for (const row of indexed) {
    const label = matchChain(row.name, row.slug)
    if (!label) continue
    matchedIds.push(row.id)
    const list = grouped.get(label) ?? []
    list.push(row)
    grouped.set(label, list)
  }

  console.log(
    `Scanned ${indexed.length} indexed shops. Matched ${matchedIds.length} non-card-shop chain listings:`
  )
  for (const [label, list] of [...grouped.entries()].sort(
    (a, b) => b[1].length - a[1].length
  )) {
    const samples = list
      .slice(0, 5)
      .map((s) => s.slug)
      .join(", ")
    console.log(`  - ${label}: ${list.length} (e.g. ${samples})`)
  }

  if (matchedIds.length === 0) {
    console.log("Nothing to update.")
    process.exit(0)
  }

  if (!apply) {
    console.log(
      "\nDry run only. Re-run with --apply to set should_index = false."
    )
    process.exit(0)
  }

  await db
    .update(shops)
    .set({ shouldIndex: false })
    .where(inArray(shops.id, matchedIds))

  console.log(`\nApplied: set should_index = false on ${matchedIds.length} shops.`)
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
