import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  // Writes meet/index.html, so /meet works on GitHub Pages.
  trailingSlash: true,
  images: { unoptimized: true },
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
