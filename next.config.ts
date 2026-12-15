import type { NextConfig } from "next";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
    output: process.env.NODE_ENV === "production" ? "export" : undefined,
    trailingSlash: true,
    images: { unoptimized: true },
    basePath,
    assetPrefix: basePath || undefined,
    distDir: process.env.NEXT_DIST_DIR ?? ".next",
    agentRules: false,
    experimental: { agentUpgrade: false },
};

export default nextConfig;
