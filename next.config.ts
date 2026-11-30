import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/client", "prisma"],
  outputFileTracingIncludes: {
    "/*": ["./prisma/**/*", "./node_modules/.prisma/client/**/*"],
    "/**": ["./prisma/**/*", "./node_modules/.prisma/client/**/*"],
  },
};

export default nextConfig;
