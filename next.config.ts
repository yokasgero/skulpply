import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Cloudflare Pages compatibility
  output: "standalone",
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
