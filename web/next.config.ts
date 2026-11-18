import type { NextConfig } from "next";

// Static export: the whole app is plain files served from a CDN (no server, no cold start).
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
