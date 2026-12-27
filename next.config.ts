import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  experimental: {
    // Enables forbidden()/unauthorized() for role guards (member → 403 on /admin).
    authInterrupts: true,
  },
};

export default nextConfig;
