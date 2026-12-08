import type { Metadata } from "next"
import Link from "next/link"
import { SectionTitle } from "@/components/section-title"
import { notFound } from "next/navigation"
import {
  getShopsForStateGame,
  countShopsForStateGame,
  getTopGamesForState,
  getGamesWithCounts,
  stateName,
  gameDisplayName,
  collectionPageJsonLd,
  breadcrumbJsonLd,
} from "@/lib/directory"
import { ShopGrid } from "@/components/shop-card"
import { AffiliateCard } from "@/components/affiliate-card"
import { stateGameSeoTitle, stateGameSeoDescription } from "@/lib/seo"

export const revalidate = 3600

interface PageProps {
  params: Promise<{ state: string; game: string }>
}

function topCitiesOf(shopsList: { city: string | null }[]): string[] {
  const m = new Map<string, number>()
  for (const s of shopsList) if (s.city) m.set(s.city, (m.get(s.city) ?? 0) + 1)
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c)
}

const cityHref = (state: string, city: string) =>
  `/directory/${state}/${city.toLowerCase().replace(/\s+/g, "-")}`

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { state, game } = await params
  const stateCode = state.toUpperCase()
  const name = stateName(stateCode)
  const games = await getGamesWithCounts()
  const gameName = gameDisplayName(game, games)
  const [count, shopsList] = await Promise.all([
    countShopsForStateGame(stateCode, game),
    getShopsForStateGame(stateCode, game, 60),
  ])
  return {
    title: stateGameSeoTitle(count, gameName, name, stateCode),
    description: stateGameSeoDescription(count, gameName, name, topCitiesOf(shopsList)),
    alternates: { canonical: `/directory/${state}/games/${game}` },
  }
}

export default async function StateGamePage({ params }: PageProps) {
  const { state, game } = await params
  const stateCode = state.toUpperCase()
  const name = stateName(stateCode)
  const games = await getGamesWithCounts()
  const gameName = gameDisplayName(game, games)

  if (!games.find((g) => g.slug === game)) {
    notFound()
  }

  const [shopsList, count, stateGames] = await Promise.all([
    getShopsForStateGame(stateCode, game, 60),
    countShopsForStateGame(stateCode, game),
    getTopGamesForState(stateCode, 10),
  ])

  if (count === 0) notFound()

  const cityCounts = new Map<string, number>()
  for (const sh of shopsList) if (sh.city) cityCounts.set(sh.city, (cityCounts.get(sh.city) ?? 0) + 1)
  const cities = [...cityCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12)
  const otherGames = stateGames.filter((g) => g.slug !== game).slice(0, 6)
  const gameLabel = game === "sports" ? "sports card" : gameName
  const faqs = [
    {
      question: `Where can I find ${gameLabel} shops near me in ${name}?`,
      answer: `${count} shop${count === 1 ? "" : "s"} in ${name} carry ${gameName}${cities.length ? `, including stores in ${cities.slice(0, 3).map(([c]) => c).join(", ")}` : ""}. Pick your city below, then check each shop's hours and phone number before visiting.`,
    },
    {
      question: `How many ${gameLabel} shops are in ${name}?`,
      answer: `Our directory lists ${count} shop${count === 1 ? "" : "s"} in ${name} (${stateCode}) that carry ${gameName}.`,
    },
    {
      question: `Can I call ahead to check ${gameName} stock?`,
      answer: `Yes. Each listing shows the shop's phone number and opening hours, so you can confirm ${gameName} stock or upcoming events before you go.`,
    },
  ]
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  }

  const baseUrl = process.env.BETTER_AUTH_URL || "https://cardshopdir.com"
  const pageUrl = `${baseUrl}/directory/${state}/games/${game}`

  const jsonLd = [
    collectionPageJsonLd({
      name: `${gameName} Shops in ${name}`,
      description: `Directory of ${count} shops selling ${gameName} in ${name} (${stateCode}).`,
      url: pageUrl,
      numberOfItems: shopsList.length,
    }),
    faqJsonLd,
    breadcrumbJsonLd([
      { name: "Home", url: baseUrl },
      { name: "Directory", url: `${baseUrl}/directory` },
      { name, url: `${baseUrl}/directory/${state}` },
      { name: gameName, url: pageUrl },
    ]),
  ]

  return (
    <div className="space-y-14">
      {jsonLd.map((ld, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }}
        />
      ))}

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
          <Link
            href={`/directory/${state}`}
            className="link-draw transition-colors hover:text-primary"
          >
            {name}
          </Link>
          <span>/</span>
          <span className="text-foreground">{gameName}</span>
        </nav>

        <header className="space-y-4">
          <h1 className="display text-[clamp(2.2rem,5vw,3.6rem)]">
            {gameName} Shops in {name}
          </h1>
          <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
            {count} {gameName} shop{count === 1 ? "" : "s"} in {name} (
            {stateCode})
            {cities.length > 0 &&
              `, including ${cities
                .slice(0, 3)
                .map(([c]) => c)
                .join(", ")}`}
            . See hours, ratings and directions for singles, sealed product and
            events.{" "}
            <Link
              href={`/directory/games/${game}`}
              className="font-medium underline underline-offset-4 hover:text-foreground"
            >
              {gameName} shops in all states
            </Link>
            {" · "}
            <Link
              href="/near-me"
              className="font-medium underline underline-offset-4 hover:text-foreground"
            >
              Find shops near you
            </Link>
          </p>
        </header>
      </div>

      {cities.length > 0 && (
        <section>
          <SectionTitle index="01 / Cities" title={`${gameName} Shops by City in ${name}`} />
          <div className="flex flex-wrap gap-2">
            {cities.map(([c, n]) => (
              <Link
                key={c}
                href={cityHref(state, c)}
                className="vault-card group flex items-center gap-1.5 rounded-sm border-2 border-ink bg-card px-3 py-1.5 text-[13px]"
              >
                <span className="font-medium">{c}</span>
                <span className="label-mono tracking-normal tabular-nums">{n}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <AffiliateCard
        variant="banner"
        games={[{ slug: game, displayName: gameName }]}
        contextId={`st-game-${state}-${game}`}
        heading={`Shop ${gameName} Online`}
        description={`Local ${name} shop sold out? Compare live ${gameName} sealed boxes, singles, and PSA slabs online.`}
      />

      <section>
        <SectionTitle
          index="02 / Shops"
          title="All Shops"
          aside={
            <span className="text-[12px] text-muted-foreground tabular-nums">
              {count} shops
            </span>
          }
        />
        <ShopGrid shops={shopsList} />
      </section>

      {otherGames.length > 0 && (
        <section>
          <SectionTitle index="03 / Games" title={`More Card Shops in ${name} by Game`} />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {otherGames.map((g) => (
              <Link
                key={g.slug}
                href={`/directory/${state}/games/${g.slug}`}
                className="vault-card group flex items-center justify-between rounded-sm border-2 border-ink bg-card px-3.5 py-3 text-[13px]"
              >
                <span className="font-medium">{g.displayName}</span>
                <span className="text-[11px] text-muted-foreground tabular-nums">{g.shopCount}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionTitle index="04 / Q&A" title="Frequently Asked Questions" />
        <div className="space-y-3">
          {faqs.map((f) => (
            <details key={f.question} className="group border-2 border-ink bg-card">
              <summary className="cursor-pointer list-none px-5 py-4 text-[15px] font-medium transition-colors hover:text-primary">
                {f.question}
              </summary>
              <p className="px-5 pb-4 text-[14px] leading-relaxed text-muted-foreground">{f.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  )
}
