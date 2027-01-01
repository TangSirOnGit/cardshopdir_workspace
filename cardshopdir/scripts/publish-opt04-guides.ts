/**
 * Publish the 2 high-intent OPT-04 evergreen guides:
 *   - /blog/card-grading-near-me-guide
 *   - /blog/how-to-find-card-shows-near-me
 *
 * Usage:
 *   bun run scripts/publish-opt04-guides.ts                  # dry-run (default)
 *   bun run scripts/publish-opt04-guides.ts --apply          # insert new posts
 *   bun run scripts/publish-opt04-guides.ts --apply --update # overwrite existing slugs
 */
import { db } from "../lib/db"
import { posts, user } from "../lib/db/schema"
import { eq } from "drizzle-orm"

const AUTHOR_ID = "admin-cardshopdir"
const YEAR = new Date().getFullYear()

interface GuidePost {
  slug: string
  title: string
  excerpt: string
  content: string
}

const GUIDES: GuidePost[] = [
  {
    slug: "card-grading-near-me-guide",
    title: `Card Grading Near Me: PSA, SGC, BGS & CGC Drop-Off Guide (${YEAR})`,
    excerpt:
      "Learn how local card shop grading submissions work, compare PSA, SGC, CGC, and BGS, inspect cards before submitting, and locate verified drop-off shops near you.",
    content: `
<p>If you are searching for <strong>card grading near me</strong> or <strong>PSA drop-off near me</strong>, your easiest starting point is usually a local card shop (LCS) that runs authorized group submissions. Instead of paying for a grading membership, printing box labels, and insuring a single card yourself, you drop your cards off in person and let the shop handle packing, shipping, and tracking.</p>

<p>Browse verified US stores that explicitly advertise grading submissions on our <a href="/grading">Card Grading &amp; Drop-Off directory</a>, or search your city on the <a href="/near-me">card shops near me</a> page.</p>

<h2>PSA vs. SGC vs. CGC vs. BGS: Which Grader Should You Choose?</h2>
<table>
  <thead>
    <tr>
      <th>Company</th>
      <th>Best For</th>
      <th>Key Advantage</th>
      <th>Local Shop Availability</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>PSA</strong></td>
      <td>Pokémon, modern sports cards, maximum resale liquidity</td>
      <td>Largest buyer pool and strongest resale multiplier in most tiers</td>
      <td>Most widely offered LCS group submission</td>
    </tr>
    <tr>
      <td><strong>SGC</strong></td>
      <td>Vintage sports cards, collectors who prioritize turnaround speed</td>
      <td>Classic black tuxedo slab favored by vintage baseball collectors</td>
      <td>Common at dedicated sports card shops</td>
    </tr>
    <tr>
      <td><strong>CGC</strong></td>
      <td>Modern TCGs, Pokémon variants &amp; comic-crossover collections</td>
      <td>Clear slab optics and competitive bulk submission options</td>
      <td>Growing drop-off support at TCG stores</td>
    </tr>
    <tr>
      <td><strong>BGS (Beckett)</strong></td>
      <td>High-end patch autos, sub-grade collectors &amp; gem-mint chases</td>
      <td>Four sub-grades (Centering, Corners, Edges, Surface) and Black Label upside</td>
      <td>Select authorized hobby dealers</td>
    </tr>
  </tbody>
</table>

<h2>How Local Card Shop Group Submissions Work</h2>
<ol>
  <li><strong>Call ahead before visiting:</strong> Ask which grading companies the shop submits to, their next submission cut-off date, and whether you should bring cards in Card Savers or toploaders.</li>
  <li><strong>Pre-screen your cards:</strong> Many experienced shops will help point out obvious print lines, whitening, or off-center cuts so you do not waste submission fees on cards unlikely to gem.</li>
  <li><strong>Log every card and declared value:</strong> Take clear front-and-back photos of each card at the counter and keep your itemized drop-off receipt with contact info.</li>
  <li><strong>Pick up when graded:</strong> Turnaround varies by service tier and current grader backlog. Once the slab order returns, inspect your labels and verify cert numbers at pickup.</li>
</ol>

<h2>When Is Grading Actually Worth It?</h2>
<p>As a quick rule of thumb, compare recent <strong>raw</strong> sales against <strong>PSA 9</strong> and <strong>PSA 10</strong> (or equivalent) completed prices before paying grading fees. Grading usually makes sense when:</p>
<ul>
  <li>The card is already clean enough to have a realistic shot at a 9 or 10 (or is a high-value vintage key card you want authenticated).</li>
  <li>The price gap between graded and raw comfortably covers the submission fee, handling surcharge, and time cost.</li>
  <li>You plan to hold the card long term in protective storage rather than flipping it immediately.</li>
</ul>

<p>If you decide to keep your cards raw instead of grading, check our guides on <a href="/blog/where-to-sell-pokemon-cards-near-me">where to sell Pokémon cards near me</a> and <a href="/blog/where-to-sell-sports-cards-near-me">where to sell sports cards near me</a>.</p>

<h2>5-Point Pre-Submission Inspection Checklist</h2>
<ul>
  <li><strong>Centering:</strong> Check front and back border ratios evenly under neutral light.</li>
  <li><strong>Corners:</strong> Look for whitening, dings, or lifted foil tips on the back corners.</li>
  <li><strong>Edges:</strong> Tilt the card slowly to catch silvering, chipping, or rough factory cuts.</li>
  <li><strong>Surface:</strong> Check holos and chrome stock for micro-scratches, dimples, dents, and print lines.</li>
  <li><strong>Protection:</strong> Put each card into a fresh penny sleeve and semi-rigid holder before handing it over.</li>
</ul>

<h2>Notable US Grading Drop-Off Shops to Check</h2>
<p>Here are several established stores in our directory that explicitly highlight grading submission services (always call ahead for current schedules):</p>
<ul>
  <li><a href="/shop/gotbaseballcards-sports-card-store-psa-grading-services-loganville-ga">GotBaseballCards (Loganville, GA)</a> — PSA, BGS, SGC &amp; CGC submissions</li>
  <li><a href="/shop/kk-sportscards-largo-fl">KK Sportscards (Largo, FL)</a> — PSA &amp; SGC group submissions</li>
  <li><a href="/shop/nashcards-mt-juliet-tn">Nashcards (Mt. Juliet, TN)</a> — PSA grading submissions for Pokémon &amp; sports</li>
  <li><a href="/shop/lake-country-cards-oconomowoc-wi">Lake Country Cards (Oconomowoc, WI)</a> — Authorized PSA &amp; SGC submission center</li>
  <li><a href="/shop/legends-legacies-trading-card-company-murrieta-ca">Legends &amp; Legacies (Murrieta, CA)</a> — Local PSA grading submissions</li>
</ul>

<p>See the full state-by-state list on our <a href="/grading">Card Grading Near Me hub</a>.</p>
`,
  },
  {
    slug: "how-to-find-card-shows-near-me",
    title: `How to Find Card Shows Near Me: Sports & Pokémon Show Guide (${YEAR})`,
    excerpt:
      "Discover the best ways to find local weekend card shows, weekly marketplaces, and major US conventions for sports cards, Pokémon, and TCGs — plus what to bring before you go.",
    content: `
<p>Whether you collect vintage baseball, modern NFL rookies, Pokémon holos, or One Piece singles, nothing beats browsing dozens of dealer showcases under one roof. Start with our curated list of flagship recurring events on the <a href="/shows">Card Shows directory</a>, then use the tips below to track down smaller weekend shows near your city.</p>

<h2>The 3 Tiers of US Card Shows</h2>
<ul>
  <li><strong>National &amp; Regional Conventions:</strong> Multi-day destination events with hundreds to thousands of vendor tables, grading drop-offs, trade nights, and autograph guests — such as The National (NSCC), Collect-A-Con, Dallas Card Show, The Philly Show, and Chicago Sports Spectacular.</li>
  <li><strong>Permanent Weekly Marketplaces:</strong> Indoor warehouses open every week year-round, like Frank &amp; Son Collectible Show in <a href="/directory/ca/city-of-industry">City of Industry, CA</a>, giving collectors predictable booths without waiting for a seasonal convention.</li>
  <li><strong>Local Weekend &amp; Hotel Shows:</strong> Smaller 20–100 table shows held at malls, Elks lodges, fairgrounds, and suburban hotels. These are often the best spots for unpicked raw singles, vintage bargains, and friendly local trades.</li>
</ul>

<h2>4 Reliable Ways to Find Local Weekend Shows</h2>
<ol>
  <li><strong>Ask your local card shops:</strong> Shop owners and regular customers almost always know which nearby weekend shows are worth the drive. Browse stores in your area on <a href="/near-me">CardShopDir Near Me</a> and ask at the counter during your next visit.</li>
  <li><strong>Follow regional promoters:</strong> Most metro areas have 1–3 repeat organizers who rotate monthly between the same expo halls and hotels. Bookmark their official schedule pages so you never miss table announcements.</li>
  <li><strong>Attend in-store trade nights:</strong> Local trade nights often act as mini card shows and are the fastest way to hear about pop-up Pokémon and sports card shows weeks before flyers spread online.</li>
  <li><strong>Plan around flagship hubs:</strong> Traveling through <a href="/directory/tx/allen">Allen / DFW</a>, <a href="/directory/il/chicago">Chicago</a>, <a href="/directory/fl/orlando">Orlando</a>, or <a href="/directory/nv/las-vegas">Las Vegas</a>? Check our <a href="/shows">major recurring shows hub</a> to pair a convention weekend with nearby local shops.</li>
</ol>

<h2>What to Bring to a Card Show</h2>
<ul>
  <li><strong>Cash in small bills:</strong> While Venmo, Zelle, and PayPal are common, cash still gives you the smoothest negotiation experience and avoids payment hiccups inside crowded expo halls.</li>
  <li><strong>Charged phone + battery pack:</strong> You will want quick access to recent eBay sold comps before making offers on raw singles or graded slabs.</li>
  <li><strong>Sleeves, toploaders &amp; a sturdy bag:</strong> Dealers usually sleeve pickups, but bringing your own rigid holders and zippered carrying case protects higher-value slabs and cards on the walk back.</li>
  <li><strong>Trade binder with clear pricing:</strong> If you plan to trade or sell singles to dealers, sort your binder by game/sport and keep realistic trade values in mind. Check our <a href="/blog/where-to-sell-sports-cards-near-me">guide to selling sports cards</a> or <a href="/blog/where-to-sell-pokemon-cards-near-me">selling Pokémon cards</a> before negotiating.</li>
</ul>

<h2>Quick Show Etiquette Tips</h2>
<p>Ask politely before picking up cards from a showcase, double-check condition under overhead lighting before finalizing a deal, and expect dealers to buy at roughly 70%–85% of recent sold comps when they are paying cash for liquid inventory. Most importantly, give yourself time to walk the entire floor once before spending your budget — prices can vary noticeably from row to row.</p>

<p>Ready to plan your next weekend trip? Filter flagship conventions by region on our <a href="/shows">US Card Shows page</a>.</p>
`,
  },
]

async function main() {
  const apply = process.argv.includes("--apply")
  const update = process.argv.includes("--update")

  console.log(`Prepared ${GUIDES.length} OPT-04 blog guides:`)
  for (const g of GUIDES) {
    const words = g.content.replace(/<[^>]+>/g, " ").trim().split(/\s+/).length
    console.log(`  - /blog/${g.slug} (~${words} words)`)
  }

  if (!apply) {
    console.log(
      "\nDry run only. Re-run with --apply (and --update to overwrite existing slugs)."
    )
    process.exit(0)
  }

  const [author] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.id, AUTHOR_ID))

  if (!author) {
    console.error(
      `Author "${AUTHOR_ID}" not found in user table. Create the admin user first or update AUTHOR_ID.`
    )
    process.exit(1)
  }

  let created = 0
  let updated = 0

  for (const g of GUIDES) {
    const [exists] = await db
      .select({ id: posts.id })
      .from(posts)
      .where(eq(posts.slug, g.slug))

    if (exists && !update) {
      console.log(`SKIP (exists): ${g.slug}`)
      continue
    }

    if (exists) {
      await db
        .update(posts)
        .set({
          title: g.title,
          excerpt: g.excerpt,
          content: g.content,
          updatedAt: new Date(),
        })
        .where(eq(posts.id, exists.id))
      updated++
      console.log(`UPDATED: ${g.slug}`)
    } else {
      await db.insert(posts).values({
        title: g.title,
        slug: g.slug,
        excerpt: g.excerpt,
        content: g.content,
        status: "published",
        authorId: AUTHOR_ID,
        publishedAt: new Date(),
      })
      created++
      console.log(`INSERTED: ${g.slug}`)
    }
  }

  console.log(`\nDone: inserted ${created}, updated ${updated}.`)
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
