import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";

let runtimeDatasourceUrl: string | undefined = undefined;

if (process.env.VERCEL) {
  const targetPath = "/tmp/speclens.db";
  const templatePath = path.join(process.cwd(), "prisma", "template.db");
  if (!fs.existsSync(targetPath) && fs.existsSync(templatePath)) {
    fs.copyFileSync(templatePath, targetPath);
  }
  if (fs.existsSync(targetPath)) {
    runtimeDatasourceUrl = `file:${targetPath}`;
  }
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(runtimeDatasourceUrl ? { datasourceUrl: runtimeDatasourceUrl } : {}),
    log: ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
