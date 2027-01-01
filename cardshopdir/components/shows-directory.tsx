"use client"

import { useState } from "react"
import Link from "next/link"
import { Calendar, ExternalLink, MapPin, Store } from "lucide-react"
import {
  CARD_SHOW_FOCUSES,
  CARD_SHOW_REGIONS,
  type CardShow,
  type CardShowFocus,
  type CardShowRegion,
} from "@/lib/card-shows"
import { trackEvent } from "@/lib/analytics"

export function ShowsDirectory({ shows }: { shows: CardShow[] }) {
  const [region, setRegion] = useState<CardShowRegion | "All">("All")
  const [focus, setFocus] = useState<CardShowFocus | "All">("All")

  const filtered = shows.filter((show) => {
    if (region !== "All" && show.region !== region) return false
    if (focus !== "All" && show.focus !== focus) return false
    return true
  })

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="label-mono mr-1 text-muted-foreground">Region</span>
          {(["All", ...CARD_SHOW_REGIONS] as const).map((item) => {
            const active = region === item
            return (
              <button
                key={item}
                type="button"
                onClick={() => setRegion(item)}
                className={`cursor-pointer rounded-sm border-2 px-3 py-1.5 text-[12px] font-medium transition-colors ${
                  active
                    ? "border-ink bg-primary text-primary-foreground"
                    : "border-border bg-card text-foreground hover:border-ink"
                }`}
              >
                {item}
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="label-mono mr-1 text-muted-foreground">Focus</span>
          {(["All", ...CARD_SHOW_FOCUSES] as const).map((item) => {
            const active = focus === item
            return (
              <button
                key={item}
                type="button"
                onClick={() => setFocus(item)}
                className={`cursor-pointer rounded-sm border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                  active
                    ? "border-ink bg-foreground text-background"
                    : "border-border/80 bg-background text-muted-foreground hover:border-ink hover:text-foreground"
                }`}
              >
                {item}
              </button>
            )
          })}
        </div>
      </div>

      <p className="text-[13px] text-muted-foreground tabular-nums">
        Showing {filtered.length} of {shows.length} curated shows
      </p>

      {filtered.length === 0 ? (
        <div className="rounded-sm border-2 border-dashed border-border bg-card p-8 text-center">
          <p className="text-[14px] text-muted-foreground">
            No curated shows match that filter combination yet.
          </p>
          <button
            type="button"
            onClick={() => {
              setRegion("All")
              setFocus("All")
            }}
            className="mt-3 cursor-pointer text-[13px] font-semibold text-primary underline underline-offset-4"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((show) => (
            <article
              key={show.slug}
              className="vault-card flex flex-col justify-between rounded-sm border-2 border-ink bg-card p-5"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="label-mono rounded-sm border border-ink/20 bg-background px-2 py-0.5 text-[10px] text-primary">
                    {show.region}
                  </span>
                  <span className="label-mono rounded-sm border border-border px-2 py-0.5 text-[10px] text-muted-foreground">
                    {show.focus}
                  </span>
                </div>

                <div>
                  <h3 className="font-serif text-xl leading-snug font-bold tracking-tight">
                    {show.name}
                  </h3>
                  <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                    <span>
                      {show.city}
                      {show.state && show.state !== "US" ? `, ${show.state}` : ""}
                      {" · "}
                      {show.venue}
                    </span>
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-primary" />
                    <span>{show.cadence}</span>
                  </p>
                </div>

                <p className="text-[13.5px] leading-relaxed text-muted-foreground">
                  {show.summary}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border/60 pt-3.5 text-[12.5px] font-semibold">
                {show.websiteUrl && (
                  <a
                    href={show.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackEvent("show_outbound", {
                        slug: show.slug,
                        region: show.region,
                      })
                    }
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    Official Schedule
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {show.shopSlug && (
                  <Link
                    href={`/shop/${show.shopSlug}`}
                    className="inline-flex items-center gap-1 text-foreground hover:text-primary hover:underline"
                  >
                    <Store className="h-3.5 w-3.5" />
                    View Listing →
                  </Link>
                )}
                <Link
                  href={show.directoryHref}
                  className="text-muted-foreground hover:text-foreground hover:underline"
                >
                  Browse Local Shops →
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
