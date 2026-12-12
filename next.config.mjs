/** @type {import("next").NextConfig} */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

// DEPLOY_TARGET=server builds a Node app with API route handlers + Prisma
// (Vercel/Render). Anything else builds the static export for GitHub Pages,
// where the marketplace runs on the in-browser store.
const isServer = process.env.DEPLOY_TARGET === "server";

const nextConfig = {
    output: isServer ? undefined : "export",
    // Route handlers are named route.server.ts so they are only picked up in server builds.
    pageExtensions: isServer ? ["server.ts", "tsx", "ts", "jsx", "js"] : ["tsx", "ts", "jsx", "js"],
    trailingSlash: true,
    basePath,
    assetPrefix: basePath || undefined,
    images: { unoptimized: true },
    env: {
        NEXT_PUBLIC_DATA_MODE: isServer ? "server" : "local",
    },
};

export default nextConfig;
