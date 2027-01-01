import Link from "next/link"
import { ExternalLink, ShieldCheck, ShoppingBag, Store } from "lucide-react"
import {
  getAffiliateOffersForGames,
  getAmazonSupplyOffersForGames,
  type AffiliateOffer,
} from "@/lib/affiliate"

interface AffiliateCardProps {
  games: { slug: string; displayName: string }[]
  contextId: string
  variant: "sidebar" | "banner"
  heading?: string
  description?: string
  showSupplies?: boolean
}

export function AffiliateCard({
  games,
  contextId,
  variant,
  heading,
  description,
  showSupplies = true,
}: AffiliateCardProps) {
  const cardOffers = getAffiliateOffersForGames(games, contextId, 3)
  const supplyOffers = showSupplies
    ? getAmazonSupplyOffersForGames(games, variant === "sidebar" ? 2 : 3)
    : []

  if (cardOffers.length === 0 && supplyOffers.length === 0) return null

  const hasTcg = cardOffers.some((o) => o.partner === "TCGplayer")
  const hasAmazon = supplyOffers.length > 0
  const disclosure = hasAmazon
    ? `As an Amazon Associate, CardShopDir earns from qualifying purchases. We also earn from qualifying eBay${hasTcg ? " & TCGplayer" : ""} affiliate links.`
    : hasTcg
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
          {cardOffers.map((offer) => (
            <OfferRow
              key={offer.href}
              offer={offer}
              contextId={contextId}
            />
          ))}
        </div>
        {hasAmazon && (
          <div className="mt-3.5 border-t border-dashed border-border/60 pt-3.5">
            <p className="label-mono mb-2 flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              Card Supplies · Amazon
            </p>
            <div className="space-y-2">
              {supplyOffers.map((offer) => (
                <OfferRow
                  key={offer.href}
                  offer={offer}
                  contextId={contextId}
                />
              ))}
            </div>
          </div>
        )}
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
        {cardOffers.map((offer) => (
          <a
            key={offer.href}
            href={offer.href}
            target="_blank"
            rel="sponsored noopener noreferrer"
            data-umami-event="affiliate_click"
            data-umami-event-partner={offer.partner}
            data-umami-event-category={offer.category}
            data-umami-event-placement="banner"
            data-umami-event-context={contextId}
            data-umami-event-label={offer.label}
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

      {hasAmazon && (
        <div className="mt-5 border-t border-dashed border-border/60 pt-4">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <p className="label-mono flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              Collector Supplies · Amazon
            </p>
            <p className="text-[12px] text-muted-foreground">
              Sleeves, magnetic cases &amp; binders to protect your pulls
            </p>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {supplyOffers.map((offer) => (
              <a
                key={offer.href}
                href={offer.href}
                target="_blank"
                rel="sponsored noopener noreferrer"
                data-umami-event="affiliate_click"
                data-umami-event-partner={offer.partner}
                data-umami-event-category={offer.category}
                data-umami-event-placement="banner"
                data-umami-event-context={contextId}
                data-umami-event-label={offer.label}
                className="group flex flex-col justify-between rounded-sm border border-border bg-background/50 px-3.5 py-3 transition-colors hover:border-primary/60 hover:bg-background"
              >
                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="label-mono text-[10px] text-muted-foreground">
                      {offer.partner}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </div>
                  <p className="text-[13px] font-semibold leading-snug text-foreground group-hover:text-primary">
                    {offer.label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {offer.sublabel}
                  </p>
                </div>
                <span className="mt-2.5 text-[11px] font-semibold text-primary">
                  Shop on {offer.partner} →
                </span>
              </a>
            ))}
          </div>
        </div>
      )}

      <p className="mt-4 text-[11px] text-muted-foreground/80">{disclosure}</p>
    </section>
  )
}

function OfferRow({
  offer,
  contextId,
}: {
  offer: AffiliateOffer
  contextId: string
}) {
  return (
    <a
      href={offer.href}
      target="_blank"
      rel="sponsored noopener noreferrer"
      data-umami-event="affiliate_click"
      data-umami-event-partner={offer.partner}
      data-umami-event-category={offer.category}
      data-umami-event-placement="sidebar"
      data-umami-event-context={contextId}
      data-umami-event-label={offer.label}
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

export function ShopOwnerClaimCard({ shopName }: { shopName: string }) {
  return (
    <section className="rounded-sm border-2 border-ink bg-card p-6">
      <h2 className="mb-1.5 flex items-center gap-2 font-serif text-lg font-semibold">
        <Store className="h-4.5 w-4.5 text-primary" />
        Own {shopName}?
      </h2>
      <p className="mb-4 text-[13px] leading-relaxed text-muted-foreground">
        Stand out to local collectors searching for card shops in your area with
        top placement and a Featured badge.
      </p>
      <Link
        href="/advertise"
        data-umami-event="advertise_cta_click"
        data-umami-event-source="shop_sidebar"
        data-umami-event-shop={shopName}
        className="link-draw text-[13px] font-semibold text-primary"
      >
        Feature this shop →
      </Link>
    </section>
  )
}
