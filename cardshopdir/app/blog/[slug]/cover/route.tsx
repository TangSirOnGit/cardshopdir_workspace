import { db } from "@/lib/db"
import { posts } from "@/lib/db/schema"
import { eq } from "drizzle-orm"
import { renderBlogCover } from "@/lib/blog-cover"

export const runtime = "nodejs"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params
  const post = await db.query.posts.findFirst({
    where: eq(posts.slug, slug),
    columns: { slug: true, title: true, status: true },
  })
  if (!post || post.status !== "published")
    return new Response("Not found", { status: 404 })
  return renderBlogCover(post, {
    headers: {
      "Cache-Control":
        "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    },
  })
}
