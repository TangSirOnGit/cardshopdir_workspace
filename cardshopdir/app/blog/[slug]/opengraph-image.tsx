import { db } from "@/lib/db"
import { posts } from "@/lib/db/schema"
import { eq } from "drizzle-orm"
import { renderBlogCover, COVER_SIZE } from "@/lib/blog-cover"

export const runtime = "nodejs"
export const alt = "Blog post"
export const size = COVER_SIZE
export const contentType = "image/png"

export default async function OGImage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const post = await db.query.posts.findFirst({
    where: eq(posts.slug, slug),
    columns: { slug: true, title: true },
  })
  return renderBlogCover(post ?? { slug, title: "Card Shop Guides" })
}
