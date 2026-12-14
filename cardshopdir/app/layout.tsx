import type { Metadata } from "next"
import Script from "next/script"
import { NuqsAdapter } from "nuqs/adapters/next/app"
import { ThemeProvider } from "next-themes"
import { Fraunces, Inter, JetBrains_Mono } from "next/font/google"

import "./globals.css"
import { SiteChrome } from "@/components/site-chrome"
import { Toaster } from "sileo"
import { SITE_URL } from "@/config"
import { getSettingsTyped } from "@/lib/settings"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
})
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  axes: ["WONK", "opsz"],
  preload: true,
  display: "swap",
})
const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono-label",
  weight: ["500"],
  display: "swap",
})

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettingsTyped()
  return {
    metadataBase: new URL(SITE_URL),
    title: `${settings.siteName} - A directory of trading card shops across the US`,
    description: settings.siteDescription,
    alternates: {
      canonical: "/",
    },
    openGraph: {
      title: `${settings.siteName} - A directory of trading card shops across the US`,
      description: settings.siteDescription,
      url: SITE_URL,
      siteName: settings.siteName,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
    },
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const settings = await getSettingsTyped()
  const gaMeasurementId =
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "G-ZKYCFRN3CP"

  return (
    <html
      lang="en"
      className={`${inter.variable} ${fraunces.variable} ${mono.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <meta
          name="impact-site-verification"
          {...({
            value: "fb5bad61-8080-4921-91a0-f2825252ef56",
          } as Record<string, string>)}
        />
        {process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID &&
        process.env.NODE_ENV === "production" ? (
          <>
            <link rel="preconnect" href="https://info.ewaltech.com" />
            <script
              defer
              src="https://info.ewaltech.com/script.js"
              data-website-id={process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID}
              data-exclude-search="true"
              data-auto-track="true"
            />
          </>
        ) : null}
      </head>
      <body className="flex min-h-svh flex-col overflow-x-clip bg-background font-sans text-foreground">
        {gaMeasurementId && process.env.NODE_ENV === "production" ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${gaMeasurementId}');`}
            </Script>
          </>
        ) : null}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "Organization",
                  name: settings.siteName,
                  url: SITE_URL,
                  logo: `${SITE_URL}/logo.png`,
                  contactPoint: {
                    "@type": "ContactPoint",
                    email: settings.contactEmail || undefined,
                    contactType: "customer support",
                  },
                },
                {
                  "@type": "WebSite",
                  name: settings.siteName,
                  url: SITE_URL,
                  description: settings.siteDescription,
                  publisher: {
                    "@type": "Organization",
                    name: settings.siteName,
                  },
                },
              ],
            }),
          }}
        />
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-100 focus:rounded-md focus:bg-foreground focus:px-4 focus:py-2 focus:text-sm focus:text-background"
          >
            Skip to content
          </a>
          <NuqsAdapter>
            <SiteChrome siteName={settings.siteName}>{children}</SiteChrome>
            <Toaster
              position="top-center"
              options={{
                fill: "#082a20",
                styles: { title: "text-white!", description: "text-white/75!" },
              }}
            />
          </NuqsAdapter>
        </ThemeProvider>
      </body>
    </html>
  )
}
