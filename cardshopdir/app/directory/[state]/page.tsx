import type { Metadata } from "next"
import Link from "next/link"
import { SectionTitle } from "@/components/section-title"
import { Collapsible } from "@/components/collapsible"
import { notFound } from "next/navigation"
import {
  getStatesWithCounts,
  getCitiesForState,
  getShopsForState,
  getTopGamesForState,
  getStateStats,
  enrichShopsWithCardMeta,
  stateName,
  stateTagline,
  stateIntro,
  collectionPageJsonLd,
  breadcrumbJsonLd,
} from "@/lib/directory"
import { stateSeoTitle, stateSeoDescription } from "@/lib/seo"
import { ShopListWithFilters } from "@/components/shop-list-with-filters"
import { AffiliateCard } from "@/components/affiliate-card"

export const revalidate = 3600

interface PageProps {
  params: Promise<{ state: string }>
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { state } = await params
  const stateCode = state.toUpperCase()
  const name = stateName(stateCode)
  const [stats, cities] = await Promise.all([
    getStateStats(stateCode),
    getCitiesForState(stateCode),
  ])
  return {
    title: stateSeoTitle(stats.shopCount, name, stateCode),
    description: stateSeoDescription(
      stats.shopCount,
      stats.cityCount,
      name,
      cities.map((c) => c.city!).filter(Boolean)
    ),
    alternates: { canonical: `/directory/${state}` },
  }
}

export async function generateStaticParams() {
  const states = await getStatesWithCounts()
  return states.map((s) => ({ state: s.state!.toLowerCase() }))
}

// Emoji/label map shared with the card for specialty chips.
const SPECIALTY_LABELS: Record<string, string> = {
  pokemon: "Pokémon",
  "magic-the-gathering": "MTG",
  "yu-gi-oh": "Yu-Gi-Oh!",
  sports: "Sports",
  lorcana: "Lorcana",
  "flesh-and-blood": "Flesh & Blood",
  "one-piece": "One Piece",
  "dragon-ball-super": "DBS",
  "star-wars-unlimited": "Star Wars",
  digimon: "Digimon",
  "final-fantasy": "Final Fantasy",
  "weiss-schwarz": "Weiss Schwarz",
  "cardfight-vanguard": "Vanguard",
  "union-arena": "Union Arena",
  riftbound: "Riftbound",
}

export default async function StateDirectoryPage({ params }: PageProps) {
  const { state } = await params
  const stateCode = state.toUpperCase()
  const name = stateName(stateCode)

  // Invalid state code (not in our stateName map)
  if (name === stateCode) {
    notFound()
  }

  const [cities, shopsRaw, stats, allStates, topGamesForState] =
    await Promise.all([
      getCitiesForState(stateCode),
      getShopsForState(stateCode, 60),
      getStateStats(stateCode),
      getStatesWithCounts(),
      getTopGamesForState(stateCode, 10),
    ])

  if (shopsRaw.length === 0) {
    notFound()
  }

  const shopsList = await enrichShopsWithCardMeta(shopsRaw)

  // Derive specialty filters from the shops on this page.
  const specialtyCounts = new Map<string, number>()
  for (const s of shopsList) {
    for (const g of s.games ?? []) {
      specialtyCounts.set(g.slug, (specialtyCounts.get(g.slug) ?? 0) + 1)
    }
  }
  const specialties = [...specialtyCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([slug, count]) => ({
      slug,
      label: SPECIALTY_LABELS[slug] ?? slug,
      count,
    }))

  const baseUrl = process.env.BETTER_AUTH_URL || "https://cardshopdir.com"
  const pageUrl = `${baseUrl}/directory/${state}`

  const pokemonShops = topGamesForState.find((g) => g.slug === "pokemon")?.shopCount
  const sportsShops = topGamesForState.find((g) => g.slug === "sports")?.shopCount
  const pokemonAnswer = `${pokemonShops ? `${pokemonShops} shops in ${name} carry Pokémon cards. ` : ""}Open the Pokémon page for ${name} to see stores with booster packs, singles and sealed product, or pick a city above to find the closest shop and check its hours before you go.`
  const sportsAnswer = `${sportsShops ? `${sportsShops} shops in ${name} carry sports cards. ` : ""}Open the sports cards page for ${name} to see baseball, basketball and football card shops, or pick a city above to find one near you.`

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `How many card shops are in ${name}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `${name} has ${stats.shopCount} trading card shops listed in our directory across ${stats.cityCount} cities${stats.avgRating ? `, with an average rating of ${stats.avgRating} stars` : ""}.`,
        },
      },
      {
        "@type": "Question",
        name: `What types of card shops are in ${name}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `${name}'s card shops carry a wide range of TCG and sports card products${
            topGamesForState.length > 0
              ? `, with the most popular being ${topGamesForState
                  .slice(0, 3)
                  .map((g) => g.displayName)
                  .join(", ")}`
              : ""
          }. You'll find stores specializing in Pokémon, Magic: The Gathering, Yu-Gi-Oh!, sports cards, and more.`,
        },
      },
      {
        "@type": "Question",
        name: `Which cities in ${name} have the most card shops?`,
        acceptedAnswer: {
          "@type": "Answer",
          text:
            cities.length > 0
              ? `The cities with the most card shops in ${name} are ${cities
                  .slice(0, 3)
                  .map((c) => `${c.city} (${c.shopCount})`)
                  .join(", ")}.`
              : `Card shops in ${name} are spread across ${stats.cityCount} cities.`,
        },
      },
      {
        "@type": "Question",
        name: `How do I find card shops near me in ${name}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `Browse our directory by city above, or use the search bar to find card shops in your area. Each listing includes store hours, ratings, directions, and the games they carry.`,
        },
      },
      {
        "@type": "Question",
        name: `Where can I find Pokémon cards near me in ${name}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: pokemonAnswer,
        },
      },
      {
        "@type": "Question",
        name: `Where can I find sports card shops near me in ${name}?`,
        acceptedAnswer: { "@type": "Answer", text: sportsAnswer },
      },
    ],
  }

  const jsonLd = [
    collectionPageJsonLd({
      name: `Trading Card Shops in ${name}`,
      description: `Directory of ${shopsList.length} trading card shops in ${name} (${stateCode}).`,
      url: pageUrl,
      numberOfItems: shopsList.length,
    }),
    breadcrumbJsonLd([
      { name: "Home", url: baseUrl },
      { name: "Directory", url: `${baseUrl}/directory` },
      { name, url: pageUrl },
    ]),
    faqJsonLd,
  ]

  const otherStates = allStates.filter((s) => s.state !== stateCode)

  return (
    <div className="space-y-14">
      {jsonLd.map((ld, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }}
        />
      ))}

      {/* Breadcrumb */}
      <div className="bleed band-paper -mt-1 space-y-8 border-b-2 border-ink pt-8 pb-10 sm:pb-14">
        <nav className="label-mono flex flex-wrap items-center gap-2 tracking-[0.08em] normal-case [--muted-foreground:var(--ink-muted)] [--primary:var(--vermilion)]">
          <Link
            href="/"
            className="link-draw transition-colors hover:text-primary"
          >
            Home
          </Link>
          <span>/</span>
          <Link
            href="/directory"
            className="link-draw transition-colors hover:text-primary"
          >
            Directory
          </Link>
          <span>/</span>
          <span className="text-foreground">{name}</span>
        </nav>

        {/* Header with tagline */}
        <header className="space-y-5">
          <p className="label-mono text-primary">
            {stateCode} Card Shop Directory
          </p>
          <h1 className="display text-[clamp(2.2rem,5vw,3.6rem)]">
            Card Shops in {name}
          </h1>
          <p className="text-[14px] font-medium text-muted-foreground">
            {stateTagline(stateCode)}
          </p>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-0.5 border-2 border-ink bg-ink sm:grid-cols-4">
            <Stat label="Shops Listed" value={stats.shopCount} />
            <Stat label="Cities" value={stats.cityCount} />
            <Stat
              label="Avg Rating"
              value={stats.avgRating ? `${stats.avgRating}★` : "—"}
            />
            <Stat
              label="Total Reviews"
              value={stats.totalReviews.toLocaleString()}
            />
          </div>
        </header>
      </div>

      {/* State intro */}
      <section className="max-w-3xl">
        <p className="text-[15px] leading-[1.8] text-muted-foreground">
          {stateIntro(stateCode, cities.map((c) => c.city!).filter(Boolean), {
            shopCount: stats.shopCount,
            cityCount: stats.cityCount,
            avgRating: stats.avgRating,
            totalReviews: stats.totalReviews,
            topGames: topGamesForState.slice(0, 5).map((g) => ({
              displayName: g.displayName,
              shopCount: g.shopCount,
            })),
          })}
        </p>
      </section>

      <p className="text-[13px] text-muted-foreground">
        Need a card shop in another area?{" "}
        <Link
          href="/near-me"
          className="font-medium underline underline-offset-4 hover:text-foreground"
        >
          Find card shops near you
        </Link>
        .
      </p>

      {/* Cities with jump-to anchors */}
      {cities.length > 0 && (
        <section id="cities">
          <SectionTitle
            index="01 / Cities"
            title={`Cities in ${name}`}
            aside={
              <span className="label-mono tabular-nums">
                {cities.length} cities
              </span>
            }
          />
          <Collapsible
            collapsedClass="max-h-40"
            label={`Show all ${cities.length} cities`}
          >
            <div className="flex flex-wrap gap-2 pb-1">
              {cities.map((c) => (
                <Link
                  key={c.city}
                  href={`/directory/${state}/${c.city!.toLowerCase().replace(/\s+/g, "-")}`}
                  className="vault-card group flex items-center gap-1.5 rounded-sm border-2 border-ink bg-card px-3 py-1.5 text-[13px]"
                >
                  <span className="font-medium">{c.city}</span>
                  <span className="label-mono tracking-normal tabular-nums">
                    {c.shopCount}
                  </span>
                </Link>
              ))}
            </div>
          </Collapsible>
        </section>
      )}

      {/* All shops in state with filters */}
      <AffiliateCard
        variant="banner"
        games={topGamesForState.slice(0, 3).map((g) => ({
          slug: g.slug,
          displayName: g.displayName,
        }))}
        contextId={`state-${state}`}
        heading={`Shop Trading Cards & Supplies in ${name}`}
        description="Compare live sealed boxes, singles, and graded cards on eBay, or stock up on sleeves and binders on Amazon."
      />

      <section id="all-shops">
        <SectionTitle index="02 / Shops" title={`All Shops in ${name}`} />
        <ShopListWithFilters
          shops={shopsList}
          specialties={specialties}
          scopeLabel={name}
        />
      </section>

      {/* Cross-links to games */}
      {topGamesForState.length > 0 && (
        <section>
          <SectionTitle
            index="03 / Games"
            title={`Card Shops in ${name} by Game`}
          />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {topGamesForState.map((g) => (
              <Link
                key={g.slug}
                href={`/directory/${state}/games/${g.slug}`}
                className="vault-card group flex items-center justify-between rounded-sm border-2 border-ink bg-card px-3.5 py-3 text-[13px]"
              >
                <span className="font-medium">
                  {g.displayName} in {stateCode}
                </span>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {g.shopCount}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Other states cross-links */}
      {otherStates.length > 0 && (
        <section>
          <SectionTitle index="04 / Places" title="Other States" />
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
            {otherStates.map((s) => (
              <Link
                key={s.state}
                href={`/directory/${s.state!.toLowerCase()}`}
                className="vault-card group flex items-center justify-between rounded-sm border-2 border-ink bg-card px-2.5 py-2 text-[12px]"
              >
                <span className="font-medium">{s.state}</span>
                <span className="text-[10px] text-muted-foreground tabular-nums">
                  {s.shopCount}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FAQ */}
      <section>
        <SectionTitle index="05 / Q&A" title="Frequently Asked Questions" />
        <div className="space-y-3">
          <FaqItem
            question={`How many card shops are in ${name}?`}
            answer={`${name} has ${stats.shopCount} trading card shops listed in our directory across ${stats.cityCount} cities${stats.avgRating ? `, with an average rating of ${stats.avgRating} stars` : ""}.`}
          />
          <FaqItem
            question={`What types of card shops are in ${name}?`}
            answer={`${name}'s card shops carry a wide range of TCG and sports card products${
              topGamesForState.length > 0
                ? `, with the most popular being ${topGamesForState
                    .slice(0, 3)
                    .map((g) => g.displayName)
                    .join(", ")}`
                : ""
            }. You'll find stores specializing in Pokémon, Magic: The Gathering, Yu-Gi-Oh!, sports cards, and more.`}
          />
          <FaqItem
            question={`Which cities in ${name} have the most card shops?`}
            answer={
              cities.length > 0
                ? `The cities with the most card shops in ${name} are ${cities
                    .slice(0, 3)
                    .map((c) => `${c.city} (${c.shopCount})`)
                    .join(", ")}.`
                : `Card shops in ${name} are spread across ${stats.cityCount} cities.`
            }
          />
          <FaqItem
            question={`Where can I find Pokémon cards near me in ${name}?`}
            answer={pokemonAnswer}
          />
          <FaqItem
            question={`Where can I find sports card shops near me in ${name}?`}
            answer={sportsAnswer}
          />
          <FaqItem
            question={`How do I find card shops near me in ${name}?`}
            answer={`Browse our directory by city above, or use the search bar to find card shops in your area. Each listing includes store hours, ratings, directions, and the games they carry.`}
          />
        </div>
      </section>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-card px-4 py-4 sm:px-5 sm:py-5">
      <p className="holo-text font-serif text-3xl font-semibold tracking-tight tabular-nums">
        {value}
      </p>
      <p className="label-mono mt-1.5">{label}</p>
    </div>
  )
}

function FaqItem({ question, answer }: { question: string; answer: string }) {
  return (
    <details className="group border-2 border-ink bg-card">
      <summary className="cursor-pointer list-none px-5 py-4 text-[15px] font-medium transition-colors hover:text-primary">
        <span className="inline-block">
          <span className="mr-2 inline-block text-muted-foreground transition-transform group-open:rotate-90">
            ›
          </span>
          {question}
        </span>
      </summary>
      <p className="px-5 pb-4 pl-10 text-[14px] leading-relaxed text-muted-foreground">
        {answer}
      </p>
    </details>
  )
}
