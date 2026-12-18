import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Keep `next dev` from writing editor rule files into the repository.
  agentRules: false,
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
