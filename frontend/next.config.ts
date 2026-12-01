import type { NextConfig } from "next";

// GitHub Pages build. Local dev rewrites /api to FastAPI. On Vercel, vercel.json
// routes /api itself, so this proxy stays empty there.
const staticDemo = process.env.NEXT_PUBLIC_STATIC_DEMO === "1";
const api = process.env.DEMAND_OS_API ?? "http://127.0.0.1:8741";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  devIndicators: false,
  // The image optimizer is not available in a static export. Local and Vercel
  // builds keep the default optimizer; Pages serves the files from public/.
  ...(staticDemo ? { images: { unoptimized: true } } : {}),
  ...(staticDemo
    ? {
        output: "export",
        basePath: "/demandos",
        assetPrefix: "/demandos",
        trailingSlash: true,
      }
    : {
        cacheComponents: true,
        partialPrefetching: true,
      }),
  ...(staticDemo
    ? {}
    : {
        async rewrites() {
          // Vercel routes /api to FastAPI in vercel.json. This proxy is for next dev
          // and next start on a machine, where the API listens on port 8741.
          if (process.env.VERCEL) {
            return [];
          }
          return [{ source: "/api/:path*", destination: `${api}/api/:path*` }];
        },
      }),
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
