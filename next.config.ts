import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  /* config options here */
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Disable images remote patterns restriction for flexibility
  images: {
    domains: [],
    remotePatterns: [],
  },
  // Ensure trailing slash behavior works well on Cloudflare
  trailingSlash: false,
  // Experimental: optimize for edge runtime where possible
  experimental: {
    // Next.js 16 experimental options
  },
};

export default nextConfig;

initOpenNextCloudflareForDev();
