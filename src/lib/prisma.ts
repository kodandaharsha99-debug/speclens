import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";

let runtimeDbUrl: string | undefined = undefined;

if (process.env.VERCEL) {
  const targetPath = "/tmp/speclens.db";
  const candidates = [
    path.join(process.cwd(), "prisma", "template.db"),
    path.resolve("prisma", "template.db"),
  ];
  const templatePath = candidates.find((p) => fs.existsSync(p));

  if (!fs.existsSync(targetPath) && templatePath) {
    fs.copyFileSync(templatePath, targetPath);
  }
  if (fs.existsSync(targetPath)) {
    runtimeDbUrl = `file:${targetPath}`;
  }
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(runtimeDbUrl ? { datasources: { db: { url: runtimeDbUrl } } } : {}),
    log: ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
