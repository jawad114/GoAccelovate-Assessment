import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Keep `next dev` from writing editor rule files into the repository.
  agentRules: false,
  async headers() {
    return [
      {
        // The service worker must always be re-checked so updates reach visitors.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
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
