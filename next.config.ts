import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/**/*": ["./prisma/template.db", "./node_modules/.prisma/client/**/*"],
  },
};

export default nextConfig;
