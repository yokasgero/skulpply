import type { Metadata, Viewport } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import ProfileMenu from "@/components/auth/ProfileMenu";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  weight: ["400", "500", "700"],
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const APP_URL = (
  process.env.NEXT_PUBLIC_APP_URL ?? "https://skulpply.geroyokas.workers.dev"
).replace(/\/$/, "");

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8FAFC" },
    { media: "(prefers-color-scheme: dark)", color: "#070D19" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "Skulpply — Student Course Matching & Verified Opportunities",
    template: "%s | Skulpply",
  },
  description:
    "Dual-interface course matching and anti-scam verified opportunities basket for Ugandan and international students.",
  applicationName: "Skulpply",
  authors: [{ name: "Skulpply" }],
  creator: "Skulpply",
  publisher: "Skulpply",
  keywords: [
    "Skulpply",
    "Uganda university course matching",
    "PUJAB weight calculator",
    "NCHE universities",
    "verified scholarships",
    "master's matching",
  ],
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: [{ url: "/logo.svg", type: "image/svg+xml" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    url: APP_URL,
    siteName: "Skulpply",
    title: "Skulpply — Student Course Matching & Verified Opportunities",
    description:
      "Match official exam grades to qualifying Ugandan universities and browse anti-scam verified scholarships, fellowships, and boot camps.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Skulpply — Student Course Matching & Anti-Scam Verified Opportunities",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Skulpply — Student Course Matching & Verified Opportunities",
    description:
      "Match official exam grades to qualifying Ugandan universities and browse anti-scam verified scholarships, fellowships, and boot camps.",
    images: ["/og-image.png"],
  },
};

const BRAND_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "Skulpply",
      url: APP_URL,
      logo: `${APP_URL}/icon-512.png`,
      description:
        "Education technology platform for Ugandan PUJAB course matching and anti-scam verified student opportunities.",
    },
    {
      "@type": "WebSite",
      name: "Skulpply",
      url: APP_URL,
    },
  ],
};

export default function RootLayout({
  children,
}: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(BRAND_JSON_LD) }}
        />
        <ThemeProvider>
          <ProfileMenu />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
