import type { Metadata } from "next"
import Link from "next/link"
import { ShieldCheck } from "lucide-react"
import { SectionTitle } from "@/components/section-title"
import { SearchBox } from "@/components/search-box"
import { ShopGrid } from "@/components/shop-card"
import { AffiliateCard } from "@/components/affiliate-card"
import {
  breadcrumbJsonLd,
  collectionPageJsonLd,
  getGradingShops,
  stateName,
} from "@/lib/directory"
import { SITE_URL } from "@/config"

export const revalidate = 3600

const YEAR = new Date().getFullYear()

export const metadata: Metadata = {
  title: `Card Grading Near Me — PSA, SGC, BGS & CGC Drop-Off Shops (${YEAR})`,
  description:
    "Find local card shops offering PSA, SGC, BGS, and CGC grading submissions and drop-off services. Compare major grading companies and prepare your Pokémon or sports cards before submitting.",
  alternates: { canonical: "/grading" },
  openGraph: {
    title: `Card Grading Near Me — PSA, SGC, BGS & CGC Drop-Off Shops (${YEAR})`,
    description:
      "Browse US trading card shops that explicitly advertise PSA, SGC, BGS, or CGC grading submissions and drop-off services.",
    url: `${SITE_URL}/grading`,
    type: "website",
  },
}

const GRADERS = [
  {
    name: "PSA",
    bestFor: "Maximum resale liquidity & modern Pokémon / sports cards",
    strength: "Industry standard market value multiplier and highest buyer pool.",
    availability: "Most common group-submission option at local card shops.",
  },
  {
    name: "SGC",
    bestFor: "Vintage sports cards & faster turnaround priorities",
    strength: "Iconic tuxedo slab favored by pre-war and vintage baseball collectors.",
    availability: "Widely offered by sports-focused LCS submission centers.",
  },
  {
    name: "CGC",
    bestFor: "Modern TCGs, Pokémon error cards & comic-cross collectors",
    strength: "Competitive bulk tiers and crystal-clear slab optics.",
    availability: "Growing drop-off support at TCG specialty stores.",
  },
  {
    name: "BGS (Beckett)",
    bestFor: "High-end thick patch autos & sub-grade hunters",
    strength: "Four sub-grades (Centering, Corners, Edges, Surface) and Black Label prestige.",
    availability: "Available via select authorized hobby shop submitters.",
  },
]

const FAQS = [
  {
    question: "Where can I get cards graded near me?",
    answer:
      "The listings below highlight US card shops whose profiles explicitly mention PSA, SGC, BGS, or CGC grading submissions or drop-off services. Always call ahead to confirm current drop-off days, accepted graders, and per-card handling fees.",
  },
  {
    question: "Is it better to submit through a local card shop or directly to PSA?",
    answer:
      "Submitting through an authorized local card shop saves you packing, insured shipping, and membership fees on small batches — and many shops pre-screen cards for visible flaws. Direct submissions make more sense if you submit large monthly volumes or want full order tracking under your own account.",
  },
  {
    question: "What does a PSA drop-off service typically charge?",
    answer:
      "Fees vary by grading service tier and shop handling policies. Most local shops pass through the grader's bulk or value tier fee plus a small per-card handling and insured shipping surcharge. Ask the store for their current pricing sheet before dropping off cards.",
  },
  {
    question: "How should I prepare my Pokémon or sports cards before grading?",
    answer:
      "Inspect centering, corners, edges, and surface under bright light first. Place each card in a clean penny sleeve and a semi-rigid Card Saver (unless the shop asks for a toploader for drop-off) — never drop off valuable cards loose in a binder or box.",
  },
]

export default async function CardGradingPage() {
  const gradingShops = await getGradingShops(60)
  const stateCounts = new Map<string, number>()
  for (const s of gradingShops) {
    if (!s.state) continue
    stateCounts.set(s.state, (stateCounts.get(s.state) ?? 0) + 1)
  }
  const topStates = [...stateCounts.entries()].sort((a, b) => b[1] - a[1])

  const pageUrl = `${SITE_URL}/grading`

  const jsonLd = [
    collectionPageJsonLd({
      name: `Card Grading & PSA Drop-Off Shops Near Me (${YEAR})`,
      description: `Directory of ${gradingShops.length} US trading card shops offering PSA, SGC, BGS, or CGC grading submissions and drop-off services.`,
      url: pageUrl,
      numberOfItems: gradingShops.length,
    }),
    breadcrumbJsonLd([
      { name: "Home", url: SITE_URL },
      { name: "Card Grading", url: pageUrl },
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
          <span className="text-foreground">Card Grading</span>
        </nav>

        <header className="space-y-5">
          <h1 className="display text-[clamp(2.2rem,5vw,3.8rem)]">
            Card Grading Near Me: PSA, SGC, BGS &amp; CGC Drop-Off ({YEAR})
          </h1>
          <p className="max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
            Browse {gradingShops.length} US card shops across{" "}
            {topStates.length} states that explicitly mention grading
            submissions or PSA, SGC, BGS, and CGC services. Call ahead to verify
            cut-off dates, accepted graders, and submission fees.
          </p>
          <SearchBox className="max-w-md" />
          <p className="text-[13px] text-muted-foreground">
            First time grading? Read our{" "}
            <Link
              href="/blog/card-grading-near-me-guide"
              className="font-medium underline underline-offset-4 hover:text-foreground"
            >
              complete card grading &amp; drop-off guide
            </Link>{" "}
            or{" "}
            <Link
              href="/near-me"
              className="font-medium underline underline-offset-4 hover:text-foreground"
            >
              search all card shops near you
            </Link>
            .
          </p>
        </header>
      </div>

      <section>
        <SectionTitle
          index="01 / Compare"
          title="PSA vs. SGC vs. CGC vs. BGS"
        />
        <div className="overflow-x-auto rounded-sm border-2 border-ink bg-card">
          <table className="w-full min-w-[600px] border-collapse text-left text-[13.5px]">
            <thead className="border-b-2 border-ink bg-background/70">
              <tr>
                <th className="px-4 py-3 font-semibold">Grader</th>
                <th className="px-4 py-3 font-semibold">Best For</th>
                <th className="px-4 py-3 font-semibold">Key Strength</th>
                <th className="px-4 py-3 font-semibold">Local Drop-Off</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {GRADERS.map((g) => (
                <tr key={g.name}>
                  <td className="px-4 py-3 font-serif text-[16px] font-bold text-primary">
                    {g.name}
                  </td>
                  <td className="px-4 py-3 text-foreground">{g.bestFor}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {g.strength}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {g.availability}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {topStates.length > 0 && (
        <section>
          <SectionTitle
            index="02 / States"
            title="States with Verified Grading Shops"
          />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
            {topStates.map(([st, n]) => (
              <Link
                key={st}
                href={`/directory/${st.toLowerCase()}`}
                className="vault-card flex items-center justify-between rounded-sm border-2 border-ink bg-card px-3.5 py-2.5 text-[13px]"
              >
                <span className="font-medium">{stateName(st)}</span>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {n}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionTitle
          index="03 / Shops"
          title="Shops Offering Grading Submissions & Drop-Off"
          aside={
            <span className="text-[12px] text-muted-foreground tabular-nums">
              {gradingShops.length} shops
            </span>
          }
        />
        <p className="mb-5 max-w-2xl text-[13.5px] leading-relaxed text-muted-foreground">
          Listings below explicitly mention grading submissions or
          PSA/SGC/CGC/BGS services in their profile. Always call ahead to
          confirm current cut-off dates, per-card fees, and accepted grading
          companies.
        </p>
        <ShopGrid shops={gradingShops} />
      </section>

      <AffiliateCard
        variant="banner"
        games={[
          { slug: "pokemon", displayName: "Pokemon" },
          { slug: "sports", displayName: "Sports Cards" },
        ]}
        contextId="grading-hub"
        heading="Compare PSA Graded Prices & Grading Prep Supplies"
        description="Check live PSA graded comps on eBay before submitting, or stock up on sleeves, toploaders, magnetic holders, and slab storage cases on Amazon."
      />

      <section className="rounded-sm border-2 border-ink bg-card p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <p className="label-mono flex items-center gap-1.5 text-primary">
              <ShieldCheck className="h-3.5 w-3.5" />
              Shop Owners
            </p>
            <h2 className="font-serif text-xl font-bold tracking-tight sm:text-2xl">
              Offer PSA, SGC, BGS, or CGC Drop-Off?
            </h2>
            <p className="max-w-xl text-[14px] leading-relaxed text-muted-foreground">
              If your store accepts grading submissions and isn&rsquo;t listed
              above yet, send us your shop page link and which grading companies
              you submit to.
            </p>
          </div>
          <Link
            href="/contact"
            className="inline-flex shrink-0 items-center justify-center border-2 border-ink bg-primary px-5 py-2.5 text-[13px] font-bold tracking-wide text-primary-foreground uppercase shadow-[3px_3px_0_0_#04150f] transition-transform hover:translate-x-px hover:translate-y-px hover:shadow-none"
          >
            Request Listing →
          </Link>
        </div>
      </section>

      <section>
        <SectionTitle index="04 / Q&A" title="Frequently Asked Questions" />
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
