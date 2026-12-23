import type { Metadata } from "next";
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

export const metadata: Metadata = {
  title: "Skulpply — Student Course Matching & Verified Opportunities",
  description:
    "Dual-interface course matching and anti-scam verified opportunities basket for Ugandan and international students.",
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
        <ThemeProvider>
          <ProfileMenu />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
