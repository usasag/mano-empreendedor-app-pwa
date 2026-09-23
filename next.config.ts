import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
  // Route/script caching on front-end navigation is intentionally OFF.
  // `aggressiveFrontEndNavCaching` cached every <script> it saw, so returning
  // users kept running JS from an older build after a deploy. Server Action ids
  // are per-build hashes, so those stale chunks called ids the new server no
  // longer knows ("Server Action ... was not found on the server") and every
  // authenticated action failed until the user cleared their cache.
  // The workbox precache still covers static assets — it is revisioned per
  // build, so it updates correctly — and the app stays installable.
  // (workbox's skipWaiting already defaults to true, so a new service worker
  // takes over on the next load rather than waiting for every tab to close.)
  cacheOnFrontEndNav: false,
  aggressiveFrontEndNavCaching: false,
  reloadOnOnline: true,
  workboxOptions: {
    disableDevLogs: true,
  },
});

const nextConfig: NextConfig = {
  reactCompiler: true,
  turbopack: {},
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "firebasestorage.googleapis.com",
        pathname: "/v0/b/**",
      },
    ],
  },
  experimental: {
    // NOTE: "framer-motion" must NOT be listed here. optimizePackageImports
    // rewrites its barrel imports and strips the animation runtime, so
    // motion components render their `initial` state (e.g. opacity: 0) and the
    // `animate` transition never fires — content ends up invisible.
    optimizePackageImports: ["@chakra-ui/react", "react-icons"],
  },
};

export default withPWA(nextConfig);
