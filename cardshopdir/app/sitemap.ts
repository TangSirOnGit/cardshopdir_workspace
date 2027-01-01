import type { MetadataRoute } from "next"
import { db } from "@/lib/db"
import { shops, games, shopGames, posts } from "@/lib/db/schema"
import { and, eq, sql } from "drizzle-orm"

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.BETTER_AUTH_URL || "https://cardshopdir.com"
  const now = new Date()

  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/near-me`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/shows`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/grading`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/directory`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/directory/games`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/advertise`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ]

  const validUsShop = sql`${shops.state} is not null and length(${shops.state}) = 2 and ${shops.country} = 'United States'`

  // State directory pages
  const states = await db
    .select({ state: shops.state })
    .from(shops)
    .where(validUsShop)
    .groupBy(shops.state)

  const statePages: MetadataRoute.Sitemap = states.map((s) => ({
    url: `${baseUrl}/directory/${s.state!.toLowerCase()}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }))

  // Game pages
  const allGames = await db.select().from(games)
  const gamePages: MetadataRoute.Sitemap = allGames.map((g) => ({
    url: `${baseUrl}/directory/games/${g.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.7,
  }))

  // State × Game directory pages (only combinations with at least 3 shops)
  const stateGames = await db
    .select({ state: shops.state, gameSlug: games.slug })
    .from(shopGames)
    .innerJoin(shops, eq(shopGames.shopId, shops.id))
    .innerJoin(games, eq(shopGames.gameId, games.id))
    .where(validUsShop)
    .groupBy(shops.state, games.slug)
    .having(sql`count(*) >= 3`)

  const stateGamePages: MetadataRoute.Sitemap = stateGames.map((sg) => ({
    url: `${baseUrl}/directory/${sg.state!.toLowerCase()}/games/${sg.gameSlug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.7,
  }))

  // City directory pages (state/city)
  const cities = await db
    .select({ state: shops.state, city: shops.city })
    .from(shops)
    .where(
      and(
        validUsShop,
        sql`${shops.city} is not null and ${shops.city} != ''`
      )
    )
    .groupBy(shops.state, shops.city)

  const cityPages: MetadataRoute.Sitemap = cities.map((c) => ({
    url: `${baseUrl}/directory/${c.state!.toLowerCase()}/${c.city!.toLowerCase().replace(/\s+/g, "-")}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.6,
  }))

  // Individual shop pages (only indexed US shops)
  const indexedShops = await db
    .select({ slug: shops.slug, updatedAt: shops.updatedAt })
    .from(shops)
    .where(and(eq(shops.shouldIndex, true), validUsShop))

  const shopPages: MetadataRoute.Sitemap = indexedShops.map((s) => ({
    url: `${baseUrl}/shop/${s.slug}`,
    lastModified: s.updatedAt,
    changeFrequency: "monthly",
    priority: 0.5,
  }))

  // Blog posts (published only)
  const blogPosts = await db
    .select({ slug: posts.slug, updatedAt: posts.updatedAt })
    .from(posts)
    .where(eq(posts.status, "published"))

  const blogPostPages: MetadataRoute.Sitemap = blogPosts.map((p) => ({
    url: `${baseUrl}/blog/${p.slug}`,
    lastModified: p.updatedAt,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }))

  return [
    ...staticPages,
    ...statePages,
    ...gamePages,
    ...stateGamePages,
    ...cityPages,
    ...shopPages,
    ...blogPostPages,
  ]
}
