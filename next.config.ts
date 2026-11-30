import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components is off: every page here reads live, per user data from MySQL,
  // so classic dynamic rendering is simpler (no Suspense needed around each read).
  experimental: {
    // Enables forbidden() so a Seller opening an Admin page gets a real 403 page (spec 0004, AC-5).
    authInterrupts: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
