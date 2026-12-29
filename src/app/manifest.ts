import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Skulpply — Student Course Matching & Verified Opportunities",
    short_name: "Skulpply",
    description:
      "Dual-interface course matching and anti-scam verified opportunities basket for Ugandan and international students.",
    start_url: "/",
    display: "standalone",
    background_color: "#070D19",
    theme_color: "#0F2A4A",
    icons: [
      {
        src: "/logo.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
