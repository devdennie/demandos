import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  devIndicators: false,
  async rewrites() {
    // Vercel routes /api to FastAPI in vercel.json. This proxy is for next dev
    // and next start on a machine, where the API listens on port 8741.
    if (process.env.VERCEL) {
      return [];
    }
    const api = process.env.DEMAND_OS_API ?? "http://127.0.0.1:8741";
    return [{ source: "/api/:path*", destination: `${api}/api/:path*` }];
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
