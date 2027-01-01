export type CardShowRegion =
  | "National Tour"
  | "West"
  | "Southwest"
  | "Midwest"
  | "South"
  | "Northeast"

export type CardShowFocus =
  | "Sports & TCG"
  | "Sports & Vintage"
  | "Pokémon & TCG"
  | "Weekly Marketplace"

export interface CardShow {
  slug: string
  name: string
  city: string
  state: string
  region: CardShowRegion
  focus: CardShowFocus
  cadence: string
  venue: string
  summary: string
  websiteUrl?: string
  directoryHref: string
  shopSlug?: string
}

export const CARD_SHOW_REGIONS: CardShowRegion[] = [
  "National Tour",
  "West",
  "Southwest",
  "Midwest",
  "South",
  "Northeast",
]

export const CARD_SHOW_FOCUSES: CardShowFocus[] = [
  "Sports & TCG",
  "Sports & Vintage",
  "Pokémon & TCG",
  "Weekly Marketplace",
]

/**
 * Curated list of major recurring and permanent US trading card & sports card shows.
 * Intentionally stores verified recurring cadences and official links rather than
 * unverified one-off calendar dates.
 */
export const CARD_SHOWS: CardShow[] = [
  {
    slug: "the-national-nscc",
    name: "The National Sports Collectors Convention (NSCC)",
    city: "Rotating US Cities",
    state: "US",
    region: "National Tour",
    focus: "Sports & Vintage",
    cadence: "Annual (Late July / Early August)",
    venue: "Major US Convention Centers (rotates annually)",
    summary:
      "The largest annual sports card and collectibles convention in the country, featuring thousands of dealer tables, auction houses, grading companies, and autograph guests.",
    websiteUrl: "https://nsccshow.com",
    directoryHref: "/directory",
  },
  {
    slug: "collect-a-con",
    name: "Collect-A-Con",
    city: "Major US Cities",
    state: "US",
    region: "National Tour",
    focus: "Pokémon & TCG",
    cadence: "Multi-city tour (year-round)",
    venue: "Orlando, Dallas, Chicago, LA, NJ & additional stops",
    summary:
      "The nation's largest trading card, anime, and pop-culture festival tour, heavily centered on Pokémon, One Piece, Yu-Gi-Oh!, TCG vendors, and sports cards.",
    websiteUrl: "https://collectaconusa.com",
    directoryHref: "/directory/games/pokemon",
  },
  {
    slug: "front-row-card-show",
    name: "Front Row Card Show",
    city: "Las Vegas & West Coast",
    state: "US",
    region: "National Tour",
    focus: "Sports & TCG",
    cadence: "Multi-city tour (year-round)",
    venue: "Las Vegas, Pasadena, Tacoma, Phoenix & regional hubs",
    summary:
      "Premier multi-city trading card expo bringing large dealer floors for sports cards, Pokémon, TCG singles, and on-site grading/authentication drop-offs.",
    websiteUrl: "https://www.frontrowcardshow.com",
    directoryHref: "/directory/nv/las-vegas",
  },
  {
    slug: "fanatics-fest",
    name: "Fanatics Fest",
    city: "New York",
    state: "NY",
    region: "Northeast",
    focus: "Sports & Vintage",
    cadence: "Annual (Summer)",
    venue: "Javits Center",
    summary:
      "Large-scale sports culture and trading card festival combining major hobby dealers, brand activations, memorabilia displays, and pro athlete appearances.",
    websiteUrl: "https://fanaticsevents.com",
    directoryHref: "/directory/ny/new-york",
  },
  {
    slug: "frank-and-son-collectible-show",
    name: "Frank & Son Collectible Show",
    city: "City of Industry",
    state: "CA",
    region: "West",
    focus: "Weekly Marketplace",
    cadence: "Twice weekly year-round (Wednesdays & Saturdays)",
    venue: "17835 Gale Ave, City of Industry",
    summary:
      "SoCal's legendary permanent indoor collectibles warehouse with hundreds of independent booths for Pokémon, sports cards, MTG, comics, anime, and toys.",
    directoryHref: "/directory/ca/city-of-industry",
    shopSlug: "frank-son-collectible-show-city-of-industry-ca",
  },
  {
    slug: "west-coast-card-show",
    name: "West Coast Card Show (formerly Burbank Card Show)",
    city: "Ontario & Anaheim",
    state: "CA",
    region: "West",
    focus: "Sports & TCG",
    cadence: "Multiple multi-day shows per year (Feb, May, Jul, Oct)",
    venue: "Ontario & Anaheim Convention Centers",
    summary:
      "One of the West Coast's flagship sports card and TCG shows, hosting hundreds of dealers, trade nights, and major hobby brands across Southern California.",
    websiteUrl: "https://westcoastcardshow.com",
    directoryHref: "/directory/ca/anaheim",
  },
  {
    slug: "pnw-cardshow",
    name: "Pacific Northwest Card Show (PNW Cardshow)",
    city: "Spokane",
    state: "WA",
    region: "West",
    focus: "Sports & TCG",
    cadence: "Recurring regional multi-day expos",
    venue: "Spokane Convention Center",
    summary:
      "Flagship Pacific Northwest trading card expo featuring sports cards, Pokémon, TCG singles, graded slabs, and collector vendors from across the region.",
    websiteUrl: "https://www.pnwcardshow.com",
    directoryHref: "/directory/wa/spokane",
  },
  {
    slug: "denver-card-shows",
    name: "Denver Card Shows",
    city: "Denver",
    state: "CO",
    region: "West",
    focus: "Sports & TCG",
    cadence: "Recurring regional expos throughout the year",
    venue: "National Western Complex",
    summary:
      "Major Mountain West card show circuit bringing hundreds of vendor tables for sports cards, Pokémon, TCG sealed boxes, and collectibles to Denver.",
    websiteUrl: "https://denvercardshows.com",
    directoryHref: "/directory/co/denver",
  },
  {
    slug: "dallas-card-show",
    name: "Dallas Card Show",
    city: "Allen",
    state: "TX",
    region: "Southwest",
    focus: "Sports & TCG",
    cadence: "6× per year (multi-day flagship shows)",
    venue: "Watters Creek Convention Center & DFW venues",
    summary:
      "One of the largest recurring sports card and collectibles shows in the US, drawing national dealers, high-end graded slabs, and active trade nights.",
    websiteUrl: "https://dallascardshow.com",
    directoryHref: "/directory/tx/allen",
    shopSlug: "sports-collectors-hub-allen-tx",
  },
  {
    slug: "tristar-houston",
    name: "TRISTAR Houston Collectors Show",
    city: "Houston",
    state: "TX",
    region: "Southwest",
    focus: "Sports & Vintage",
    cadence: "Annual flagship show (typically February)",
    venue: "NRG Arena / NRG Park",
    summary:
      "Long-running Houston collector show anchored by sports card dealers, vintage memorabilia, grading partners, and a major athlete autograph lineup.",
    websiteUrl: "https://tristarproductions.com",
    directoryHref: "/directory/tx/houston",
  },
  {
    slug: "chicago-sports-spectacular",
    name: "Chicago Sports Spectacular",
    city: "Rosemont",
    state: "IL",
    region: "Midwest",
    focus: "Sports & Vintage",
    cadence: "Biannual (typically March & November)",
    venue: "Donald E. Stephens Convention Center",
    summary:
      "Major Chicagoland card and autograph convention featuring hundreds of sports card and memorabilia tables, trade nights, and athlete signings.",
    websiteUrl: "https://chicagosportsspectacular.com",
    directoryHref: "/directory/il/chicago",
  },
  {
    slug: "midwest-monster",
    name: "Midwest Monster Card Show",
    city: "Fishers",
    state: "IN",
    region: "Midwest",
    focus: "Sports & TCG",
    cadence: "Biannual flagship show (typically June & October)",
    venue: "Best Choice Fieldhouse (Indianapolis Metro)",
    summary:
      "Large Midwest regional card show with 500+ vendor tables covering modern & vintage sports cards, TCGs, supplies, and athlete autograph guests.",
    websiteUrl: "https://jjallstarsportscards.com",
    directoryHref: "/directory/in/indianapolis",
  },
  {
    slug: "strongsville-sports-collectors",
    name: "Strongsville Sports Collectors Convention",
    city: "Columbus",
    state: "OH",
    region: "Midwest",
    focus: "Sports & Vintage",
    cadence: "Annual vintage flagship (established 1978)",
    venue: "Ohio Expo Center (Lausche Building)",
    summary:
      "The longest-running vintage sports card and memorabilia convention in America, now hosted at the Ohio Expo Center in Columbus.",
    websiteUrl: "https://strongsvillesports.com",
    directoryHref: "/directory/oh/columbus",
  },
  {
    slug: "detroit-sports-spectacular",
    name: "Detroit Sports Spectacular",
    city: "Novi",
    state: "MI",
    region: "Midwest",
    focus: "Sports & Vintage",
    cadence: "Recurring seasonal conventions",
    venue: "Vibe Credit Union / Suburban Collection Showplace",
    summary:
      "Michigan's flagship sports card and autograph show combining dealer tables, memorabilia authenticators, and regional collector meetups.",
    websiteUrl: "https://detroitsportsspectacular.com",
    directoryHref: "/directory/mi",
  },
  {
    slug: "the-philly-show",
    name: "The Philly Show (Philadelphia Sports Collectors Show)",
    city: "Oaks",
    state: "PA",
    region: "Northeast",
    focus: "Sports & TCG",
    cadence: "3× per year (March, September & December)",
    venue: "Greater Philadelphia Expo Center",
    summary:
      "Premier East Coast sports collectors show featuring vintage & modern sports cards, a growing Pokémon/TCG section, and major autograph guests.",
    websiteUrl: "https://phillyshow.com",
    directoryHref: "/directory/pa",
  },
  {
    slug: "east-coast-national",
    name: "East Coast National",
    city: "White Plains",
    state: "NY",
    region: "Northeast",
    focus: "Sports & Vintage",
    cadence: "Annual flagship (mid-August) + Spring Showcase",
    venue: "Westchester County Center",
    summary:
      "Historic New York metro sports card and memorabilia show hosting high-end vintage dealers and on-site authentication partners.",
    websiteUrl: "https://luckycardshows.com",
    directoryHref: "/directory/ny",
  },
  {
    slug: "shriners-wilmington-boston",
    name: "Greater Boston Sports Collectors Show",
    city: "Wilmington",
    state: "MA",
    region: "Northeast",
    focus: "Sports & Vintage",
    cadence: "Recurring seasonal weekend shows",
    venue: "Aleppo Shriners Auditorium",
    summary:
      "New England's classic sports card and memorabilia show series drawing vintage collectors, graded slab dealers, and Boston sports fans.",
    websiteUrl:
      "https://auditorium.alepposhriners.com/series/sports-card-and-memorabilia-show/",
    directoryHref: "/directory/ma",
  },
  {
    slug: "csa-shows-chantilly",
    name: "CSA Shows (Chantilly)",
    city: "Chantilly",
    state: "VA",
    region: "South",
    focus: "Sports & Vintage",
    cadence: "Multiple seasonal multi-day shows per year",
    venue: "Dulles Expo Center",
    summary:
      "Premier Mid-Atlantic sports card and autograph convention serving the DC, Maryland, and Virginia collecting community with national dealers.",
    websiteUrl: "https://csashows.com",
    directoryHref: "/directory/va",
  },
  {
    slug: "card-party-orlando",
    name: "Card Party",
    city: "Orlando",
    state: "FL",
    region: "South",
    focus: "Pokémon & TCG",
    cadence: "Annual flagship convention",
    venue: "Orlando, FL (check official site for venue updates)",
    summary:
      "Major Pokémon and trading card creator/collector convention featuring huge TCG vendor halls, trade zones, live breaks, and community events.",
    websiteUrl: "https://www.card.party",
    directoryHref: "/directory/fl/orlando",
  },
  {
    slug: "tampa-bay-card-show",
    name: "Tampa Bay Sports Card Show",
    city: "Tampa",
    state: "FL",
    region: "South",
    focus: "Sports & TCG",
    cadence: "Recurring regional multi-day shows",
    venue: "Tampa Bay area event venues",
    summary:
      "Well-established Florida regional card show circuit featuring sports cards, graded slabs, Pokémon/TCG singles, and local hobby dealers.",
    websiteUrl: "https://tampacardshow.com",
    directoryHref: "/directory/fl/tampa",
  },
]
