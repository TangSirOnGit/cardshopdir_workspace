import Link from "next/link"
import { ExternalLink, ShoppingBag, Store } from "lucide-react"
import { getAffiliateOffersForGames, type AffiliateOffer } from "@/lib/affiliate"

interface AffiliateCardProps {
  games: { slug: string; displayName: string }[]
  contextId: string
  variant: "sidebar" | "banner"
  heading?: string
  description?: string
}

export function AffiliateCard({
  games,
  contextId,
  variant,
  heading,
  description,
}: AffiliateCardProps) {
  const offers = getAffiliateOffersForGames(
    games,
    contextId,
    variant === "sidebar" ? 3 : 3
  )
  if (offers.length === 0) return null

  const hasTcg = offers.some((o) => o.partner === "TCGplayer")
  const disclosure = hasTcg
    ? "Affiliate links · CardShopDir earns from qualifying eBay & TCGplayer purchases."
    : "Affiliate links · CardShopDir earns from qualifying eBay purchases."

  if (variant === "sidebar") {
    return (
      <section className="rounded-sm border-2 border-ink bg-card p-6">
        <h2 className="mb-1.5 flex items-center gap-2 font-serif text-lg font-semibold">
          <ShoppingBag className="h-4.5 w-4.5 text-primary" />
          {heading ?? "Shop Online"}
        </h2>
        <p className="mb-4 text-[13px] leading-relaxed text-muted-foreground">
          {description ??
            "Looking for hard-to-find boxes or singles? Compare live listings online."}
        </p>
        <div className="space-y-2">
          {offers.map((offer) => (
            <OfferRow key={offer.href} offer={offer} />
          ))}
        </div>
        <p className="mt-3 text-[11px] leading-normal text-muted-foreground/80">
          {disclosure}
        </p>
      </section>
    )
  }

  return (
    <section className="rounded-sm border-2 border-ink bg-card p-6 sm:p-7">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="label-mono mb-1 text-primary">Online Marketplace</p>
          <h2 className="font-serif text-xl font-semibold tracking-tight sm:text-2xl">
            {heading ?? "Can\u2019t Find It Locally? Shop Live Listings"}
          </h2>
          {description && (
            <p className="mt-1 text-[14px] text-muted-foreground">
              {description}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {offers.map((offer) => (
          <a
            key={offer.href}
            href={offer.href}
            target="_blank"
            rel="sponsored noopener noreferrer"
            className="vault-card group flex flex-col justify-between rounded-sm border-2 border-ink bg-background/60 p-4 transition-colors hover:border-primary"
          >
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="label-mono text-[10px] text-primary">
                  {offer.partner}
                </span>
                <ExternalLink className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </div>
              <p className="text-[14px] font-semibold leading-snug text-foreground group-hover:text-primary">
                {offer.label}
              </p>
              <p className="mt-1 text-[12px] text-muted-foreground">
                {offer.sublabel}
              </p>
            </div>
            <span className="mt-3 text-[12px] font-semibold text-primary">
              Browse on {offer.partner} →
            </span>
          </a>
        ))}
      </div>

      <p className="mt-4 text-[11px] text-muted-foreground/80">{disclosure}</p>
    </section>
  )
}

function OfferRow({ offer }: { offer: AffiliateOffer }) {
  return (
    <a
      href={offer.href}
      target="_blank"
      rel="sponsored noopener noreferrer"
      className="group flex items-start justify-between gap-3 rounded-sm border border-border bg-background/50 px-3.5 py-2.5 transition-colors hover:border-primary/60 hover:bg-background"
    >
      <div className="min-w-0">
        <p className="truncate text-[13px] font-medium text-foreground group-hover:text-primary">
          {offer.label}
        </p>
        <p className="truncate text-[11px] text-muted-foreground">
          {offer.sublabel} · {offer.partner}
        </p>
      </div>
      <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-primary" />
    </a>
  )
}

export function ShopOwnerClaimCard({
  shopName,
  location,
  contactEmail,
}: {
  shopName: string
  location: string
  contactEmail?: string | null
}) {
  const subject = encodeURIComponent(
    `Claim listing: ${shopName}${location ? ` (${location})` : ""}`
  )
  const body = encodeURIComponent(
    `Hi CardShopDir team,\n\nI own/manage ${shopName}${location ? ` in ${location}` : ""} and would like to claim our free listing to update our hours, events, or buylist info.\n`
  )
  const claimHref = contactEmail
    ? `mailto:${contactEmail}?subject=${subject}&body=${body}`
    : "/contact"

  return (
    <section className="rounded-sm border-2 border-ink bg-card p-6">
      <h2 className="mb-1.5 flex items-center gap-2 font-serif text-lg font-semibold">
        <Store className="h-4.5 w-4.5 text-primary" />
        Own {shopName}?
      </h2>
      <p className="mb-4 text-[13px] leading-relaxed text-muted-foreground">
        Claim this listing for free to update store hours, highlight your
        buylist, or post weekly tournaments.
      </p>
      <div className="flex flex-wrap items-center gap-3 text-[13px] font-semibold">
        <a href={claimHref} className="link-draw text-primary">
          Claim for free →
        </a>
        <span className="text-muted-foreground/50">·</span>
        <Link
          href="/advertise"
          className="text-muted-foreground transition-colors hover:text-foreground"
        >
          Feature this shop
        </Link>
      </div>
    </section>
  )
}
