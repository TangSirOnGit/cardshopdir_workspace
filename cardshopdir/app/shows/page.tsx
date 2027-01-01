import type { Metadata } from "next"
import Link from "next/link"
import { CalendarPlus } from "lucide-react"
import { SectionTitle } from "@/components/section-title"
import { SearchBox } from "@/components/search-box"
import { ShowsDirectory } from "@/components/shows-directory"
import { AffiliateCard } from "@/components/affiliate-card"
import { CARD_SHOWS } from "@/lib/card-shows"
import { breadcrumbJsonLd, collectionPageJsonLd } from "@/lib/directory"
import { SITE_URL } from "@/config"

export const revalidate = 3600

const YEAR = new Date().getFullYear()

export const metadata: Metadata = {
  title: `Card Shows Near Me — Major US Sports & Trading Card Shows (${YEAR})`,
  description:
    "Discover major recurring US sports card shows, Pokémon & TCG conventions, and weekly marketplaces. Filter by region or focus, check official schedules, and find local card shops nearby.",
  alternates: { canonical: "/shows" },
  openGraph: {
    title: `Card Shows Near Me — Major US Sports & Trading Card Shows (${YEAR})`,
    description:
      "Curated guide to the biggest recurring US sports card shows, Pokémon conventions, and weekly collectibles marketplaces.",
    url: `${SITE_URL}/shows`,
    type: "website",
  },
}

const FAQS = [
  {
    question: "How do I find card shows near me?",
    answer:
      "Start with the curated major recurring shows above, filtered by your region. For smaller local weekend shows at hotels, malls, or community centers, check with local card shops in your area using our directory — many LCS owners set up tables at nearby shows and post weekend calendars in-store.",
  },
  {
    question: "Why don't all listings show exact dates?",
    answer:
      "Regional and national card shows frequently update dates, venues, and ticket tiers a few months before each event. Rather than publishing stale dates, we list verified recurring cadences and link straight to each organizer's official schedule page.",
  },
  {
    question: "What is the difference between a weekly card marketplace and a convention?",
    answer:
      "Permanent weekly marketplaces like Frank & Son Collectible Show in Southern California operate multiple days every week with consistent booths. Annual or seasonal conventions like The National (NSCC), Dallas Card Show, and Collect-A-Con run for 2–5 days and draw national dealers, grading companies, and autograph guests.",
  },
  {
    question: "What should I bring to a sports card or Pokémon show?",
    answer:
      "Bring cash (many dealers prefer cash or Venmo/Zelle for negotiation), a fully charged phone to check recent eBay sold comps, penny sleeves and toploaders for new pickups, and a trade binder if you plan to trade or sell singles.",
  },
]

export default function CardShowsPage() {
  const pageUrl = `${SITE_URL}/shows`

  const jsonLd = [
    collectionPageJsonLd({
      name: `Major US Trading & Sports Card Shows (${YEAR})`,
      description: `Curated directory of ${CARD_SHOWS.length} major recurring US sports card shows, Pokémon conventions, and weekly marketplaces.`,
      url: pageUrl,
      numberOfItems: CARD_SHOWS.length,
    }),
    breadcrumbJsonLd([
      { name: "Home", url: SITE_URL },
      { name: "Card Shows", url: pageUrl },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQS.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    },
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
          <span className="text-foreground">Card Shows</span>
        </nav>

        <header className="space-y-5">
          <h1 className="display text-[clamp(2.2rem,5vw,3.8rem)]">
            Major US Trading &amp; Sports Card Shows ({YEAR})
          </h1>
          <p className="max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
            Browse {CARD_SHOWS.length} flagship recurring sports card shows,
            Pokémon &amp; TCG conventions, and weekly collectibles marketplaces
            across the US. Every listing links to official organizer schedules
            plus nearby local card shops.
          </p>
          <SearchBox className="max-w-md" />
          <p className="text-[13px] text-muted-foreground">
            New to card shows? Read our{" "}
            <Link
              href="/blog/how-to-find-card-shows-near-me"
              className="font-medium underline underline-offset-4 hover:text-foreground"
            >
              card show finder &amp; prep guide
            </Link>{" "}
            or{" "}
            <Link
              href="/near-me"
              className="font-medium underline underline-offset-4 hover:text-foreground"
            >
              find local card shops near you
            </Link>
            .
          </p>
        </header>
      </div>

      <section>
        <SectionTitle
          index="01 / Directory"
          title="Curated Recurring Shows & Conventions"
          aside={
            <span className="text-[12px] text-muted-foreground">
              Verify exact dates on official sites
            </span>
          }
        />
        <ShowsDirectory shows={CARD_SHOWS} />
      </section>

      <section className="rounded-sm border-2 border-ink bg-card p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <p className="label-mono flex items-center gap-1.5 text-primary">
              <CalendarPlus className="h-3.5 w-3.5" />
              Free Show Submission
            </p>
            <h2 className="font-serif text-xl font-bold tracking-tight sm:text-2xl">
              Organize a Card Show? Get It Listed
            </h2>
            <p className="max-w-xl text-[14px] leading-relaxed text-muted-foreground">
              Send us your show name, city, venue, recurring schedule, and
              official website link. We feature verified recurring regional and
              local card shows for free.
            </p>
          </div>
          <Link
            href="/contact"
            className="inline-flex shrink-0 items-center justify-center border-2 border-ink bg-primary px-5 py-2.5 text-[13px] font-bold tracking-wide text-primary-foreground uppercase shadow-[3px_3px_0_0_#04150f] transition-transform hover:translate-x-px hover:translate-y-px hover:shadow-none"
          >
            Submit a Show →
          </Link>
        </div>
      </section>

      <AffiliateCard
        variant="banner"
        games={[
          { slug: "sports", displayName: "Sports Cards" },
          { slug: "pokemon", displayName: "Pokemon" },
        ]}
        contextId="shows-hub"
        heading="Prep for Your Next Card Show"
        description="Compare live eBay prices and PSA graded slabs before negotiating at a table, or stock up on sleeves, toploaders, and zippered binders on Amazon."
      />

      <section>
        <SectionTitle index="02 / Q&A" title="Frequently Asked Questions" />
        <div className="space-y-3">
          {FAQS.map((f) => (
            <details
              key={f.question}
              className="group border-2 border-ink bg-card"
            >
              <summary className="cursor-pointer list-none px-5 py-4 text-[15px] font-medium transition-colors hover:text-primary">
                <span className="inline-block">
                  <span className="mr-2 inline-block text-muted-foreground transition-transform group-open:rotate-90">
                    ›
                  </span>
                  {f.question}
                </span>
              </summary>
              <p className="px-5 pb-4 pl-10 text-[14px] leading-relaxed text-muted-foreground">
                {f.answer}
              </p>
            </details>
          ))}
        </div>
      </section>
    </div>
  )
}
