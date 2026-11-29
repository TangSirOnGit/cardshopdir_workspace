import { ImageResponse } from "next/og"
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { SITE_DOMAIN } from "@/config"
import { stateName } from "@/lib/directory"

export const COVER_SIZE = { width: 1200, height: 630 }
export const COVER_ASPECT = "aspect-[1200/630]"

const INK = "#14110c"
const PAPER = "#f2e8cf"
const MARIGOLD = "#f5b82e"
const VERMILION = "#c8381a"

interface Theme {
  bg: string
  fg: string
  accent: string
  muted: string
  shadow: string
  hero: string
  back: [string, string]
}

const THEMES: Theme[] = [
  {
    bg: "#0c3a2c",
    fg: "#f2e9d2",
    accent: MARIGOLD,
    muted: "#a8c0b0",
    shadow: "#04150f",
    hero: MARIGOLD,
    back: ["#d9e07a", "#e8a78a"],
  },
  {
    bg: "#f2e8cf",
    fg: INK,
    accent: VERMILION,
    muted: "#5c5342",
    shadow: "#b9aa83",
    hero: "#0c3a2c",
    back: ["#f5b82e", "#e8a78a"],
  },
  {
    bg: "#c8381a",
    fg: "#f7efd8",
    accent: MARIGOLD,
    muted: "#f0c9b8",
    shadow: "#7d1f0b",
    hero: MARIGOLD,
    back: ["#d9e07a", "#f2e8cf"],
  },
]

const GAME_LABELS = [
  "Pokémon",
  "Magic",
  "Yu-Gi-Oh!",
  "Sports",
  "Lorcana",
  "One Piece",
]

export interface CoverFields {
  slug: string
  title: string
  kicker: string
  code: string | null
  place: string | null
  count: number | null
  theme: Theme
  labels: [string, string]
}

function hash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h
}

let stateByName: Map<string, string> | null = null
function findStateCode(name: string): string | null {
  if (!stateByName) {
    stateByName = new Map()
    const A = 65
    for (let i = 0; i < 26; i++)
      for (let j = 0; j < 26; j++) {
        const code = String.fromCharCode(A + i, A + j)
        const full = stateName(code)
        if (full !== code) stateByName.set(full.toLowerCase(), code)
      }
  }
  return stateByName.get(name.trim().toLowerCase()) ?? null
}

/** Derive cover fields (state code, shop count, theme, kicker) from the post itself. */
export function coverFields(post: {
  slug: string
  title: string
}): CoverFields {
  const h = hash(post.slug)
  const stateMatch = post.title.match(/Card Shops in ([A-Za-z .]+?)(?: \(|:|$)/)
  const code = stateMatch ? findStateCode(stateMatch[1]) : null
  const countMatch = post.title.match(
    /(\d[\d,]*)\s+(?:Local\s+)?(?:Stores|Shops|Card Shops)/i
  )
  const count = countMatch ? Number(countMatch[1].replace(/,/g, "")) : null
  const first = GAME_LABELS[h % GAME_LABELS.length]
  const second = GAME_LABELS[(h >> 3) % GAME_LABELS.length]
  return {
    slug: post.slug,
    title: post.title,
    kicker: code ? "State Guide" : "Collector Guide",
    code,
    place: code ? stateName(code) : null,
    count,
    theme: THEMES[h % THEMES.length],
    labels: [
      first,
      second === first ? GAME_LABELS[(h + 1) % GAME_LABELS.length] : second,
    ],
  }
}

let fontsPromise: Promise<
  {
    name: string
    data: Buffer
    style: "normal" | "italic"
    weight: 500 | 700
  }[]
> | null = null
function loadFonts() {
  fontsPromise ??= Promise.all([
    readFile(join(process.cwd(), "assets", "Fraunces-Bold.ttf")),
    readFile(join(process.cwd(), "assets", "Fraunces-BoldItalic.ttf")),
    readFile(join(process.cwd(), "assets", "JetBrainsMono-Medium.ttf")),
  ]).then(([bold, italic, mono]) => [
    {
      name: "Fraunces",
      data: bold,
      style: "normal" as const,
      weight: 700 as const,
    },
    {
      name: "Fraunces",
      data: italic,
      style: "italic" as const,
      weight: 700 as const,
    },
    {
      name: "JetBrains Mono",
      data: mono,
      style: "normal" as const,
      weight: 500 as const,
    },
  ])
  return fontsPromise
}

function titleSize(title: string) {
  const n = title.length
  return n <= 40 ? 76 : n <= 60 ? 64 : n <= 80 ? 56 : 48
}

function shortTitle(title: string) {
  // "Best Card Shops in Michigan (2026): A Guide to 214 Local Stores" -> keep headline before the colon
  const i = title.indexOf(":")
  return i > 20 ? title.slice(0, i) : title
}

function MiniCard({
  left,
  top,
  rotate,
  bg,
  label,
  accent,
  width = 250,
  height = 350,
}: {
  left: number
  top: number
  rotate: number
  bg: string
  label: string
  accent: string
  width?: number
  height?: number
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        position: "absolute",
        left,
        top,
        width,
        height,
        backgroundColor: PAPER,
        border: `4px solid ${INK}`,
        boxShadow: `8px 8px 0 ${accent}`,
        transform: `rotate(${rotate}deg)`,
        padding: 14,
      }}
    >
      <div
        style={{
          display: "flex",
          height: 190,
          backgroundColor: bg,
          border: `3px solid ${INK}`,
        }}
      />
      <div
        style={{
          display: "flex",
          marginTop: 14,
          fontFamily: "JetBrains Mono",
          fontSize: 15,
          letterSpacing: "0.14em",
          textTransform: "uppercase",
          color: INK,
        }}
      >
        {label}
      </div>
    </div>
  )
}

export async function renderBlogCover(
  post: { slug: string; title: string },
  init?: { headers?: Record<string, string> }
) {
  const f = coverFields(post)
  const t = f.theme
  const fonts = await loadFonts()
  const headline = shortTitle(f.title)

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        backgroundColor: t.bg,
        color: t.fg,
        position: "relative",
      }}
    >
      <div
        style={{
          display: "flex",
          flex: 1,
          position: "relative",
          padding: "52px 64px 0 64px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 700 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              fontFamily: "JetBrains Mono",
              fontSize: 22,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
            }}
          >
            <div
              style={{
                width: 18,
                height: 18,
                backgroundColor: t.accent,
                marginRight: 16,
              }}
            />
            {f.kicker}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 30,
              fontFamily: "Fraunces",
              fontWeight: 700,
              fontSize: titleSize(headline),
              lineHeight: 1.02,
              letterSpacing: "-0.03em",
            }}
          >
            {headline}
          </div>
          {f.count !== null && f.place && (
            <div
              style={{
                display: "flex",
                marginTop: 28,
                fontFamily: "JetBrains Mono",
                fontSize: 22,
                letterSpacing: "0.04em",
                color: t.muted,
              }}
            >
              {`${f.count} shops · ${f.place}`}
            </div>
          )}
        </div>

        <div
          style={{
            display: "flex",
            position: "absolute",
            top: 40,
            left: 780,
            width: 360,
            height: 440,
          }}
        >
          <MiniCard
            left={0}
            top={56}
            rotate={-9}
            bg={t.back[0]}
            label={f.labels[0]}
            accent={t.shadow}
          />
          <MiniCard
            left={106}
            top={40}
            rotate={8}
            bg={t.back[1]}
            label={f.labels[1]}
            accent={t.shadow}
          />
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              position: "absolute",
              left: 40,
              top: 0,
              width: 280,
              height: 392,
              backgroundColor: PAPER,
              border: `4px solid ${INK}`,
              boxShadow: `10px 10px 0 ${t.shadow}`,
              transform: "rotate(-2deg)",
              padding: 18,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                borderBottom: `3px solid ${INK}`,
                paddingBottom: 10,
                fontFamily: "JetBrains Mono",
                fontSize: 16,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: INK,
              }}
            >
              <div style={{ display: "flex" }}>
                {f.code ? "State" : "Guide"}
              </div>
              <div style={{ display: "flex", color: VERMILION }}>
                {`No. ${String((hash(f.slug) % 900) + 100)}`}
              </div>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                flex: 1,
                marginTop: 14,
                backgroundColor: t.hero,
                border: `3px solid ${INK}`,
                color: t.hero === MARIGOLD ? INK : PAPER,
              }}
            >
              <div
                style={{
                  display: "flex",
                  fontFamily: "Fraunces",
                  fontWeight: 700,
                  fontSize: f.code ? 130 : 70,
                  letterSpacing: "-0.05em",
                  lineHeight: 1,
                }}
              >
                {f.code ?? "TCG"}
              </div>
              <div
                style={{
                  display: "flex",
                  marginTop: 12,
                  fontFamily: "JetBrains Mono",
                  fontSize: 16,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                }}
              >
                {f.count !== null ? `${f.count} Card Shops` : "Card Shops"}
              </div>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginTop: 14,
                fontFamily: "JetBrains Mono",
                fontSize: 16,
                color: INK,
              }}
            >
              <div style={{ display: "flex" }}>{f.place ?? "Local shops"}</div>
              <div style={{ display: "flex", color: VERMILION }}>Top rated</div>
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: 84,
          padding: "0 64px",
          backgroundColor: PAPER,
          borderTop: `5px solid ${INK}`,
          color: INK,
        }}
      >
        <div
          style={{
            display: "flex",
            fontFamily: "Fraunces",
            fontWeight: 700,
            fontSize: 38,
            letterSpacing: "-0.02em",
          }}
        >
          {SITE_DOMAIN}
        </div>
        <div
          style={{
            display: "flex",
            fontFamily: "JetBrains Mono",
            fontSize: 18,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
          }}
        >
          Blog
          <div
            style={{
              display: "flex",
              width: 8,
              height: 8,
              backgroundColor: VERMILION,
              margin: "7px 14px 0",
            }}
          />
          Card Shop Guides
        </div>
      </div>
    </div>,
    { ...COVER_SIZE, fonts, headers: init?.headers }
  )
}

/** Uploaded image if present, otherwise the generated cover route. */
export function blogCoverUrl(post: {
  slug: string
  imageUrl: string | null
}): string {
  return post.imageUrl ?? `/blog/${post.slug}/cover`
}
