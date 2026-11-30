import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/client", "prisma"],
  outputFileTracingIncludes: {
    "/*": ["./prisma/**/*", "./node_modules/.prisma/client/**/*"],
    "/compare": ["./prisma/**/*", "./node_modules/.prisma/client/**/*"],
    "/phones/[slug]": ["./prisma/**/*", "./node_modules/.prisma/client/**/*"],
    "/admin/ingest": ["./prisma/**/*", "./node_modules/.prisma/client/**/*"],
    "/api/**/*": ["./prisma/**/*", "./node_modules/.prisma/client/**/*"],
  },
};

export default nextConfig;
