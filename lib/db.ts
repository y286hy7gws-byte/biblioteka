import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@prisma/client";

const globalDb = globalThis as typeof globalThis & { qadamPrisma?: PrismaClient };

export function getDb() {
  if (!globalDb.qadamPrisma) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is required.");
    const adapter = connectionString.startsWith("file:")
      ? new PrismaBetterSqlite3({ url: connectionString.slice(5) })
      : new PrismaPg({ connectionString });
    globalDb.qadamPrisma = new PrismaClient({ adapter });
  }
  return globalDb.qadamPrisma;
}
