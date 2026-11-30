import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";

if (process.env.VERCEL && process.env.DATABASE_URL?.startsWith("file:/tmp/")) {
  const targetPath = process.env.DATABASE_URL.replace("file:", "");
  const templatePath = path.join(process.cwd(), "prisma", "template.db");
  if (!fs.existsSync(targetPath) && fs.existsSync(templatePath)) {
    fs.copyFileSync(templatePath, targetPath);
  }
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
