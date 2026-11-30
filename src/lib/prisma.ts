import fs from "fs";
import { PrismaClient } from "@prisma/client";
import { TEMPLATE_DB_B64 } from "./template-db-b64";

let runtimeDbUrl: string | undefined = undefined;

if (process.env.VERCEL && TEMPLATE_DB_B64) {
  const targetPath = "/tmp/speclens.db";
  if (!fs.existsSync(targetPath)) {
    fs.writeFileSync(targetPath, Buffer.from(TEMPLATE_DB_B64, "base64"));
  }
  runtimeDbUrl = `file:${targetPath}`;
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
