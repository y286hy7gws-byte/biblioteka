import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const globalDb = globalThis as typeof globalThis & { qadamPrisma?: PrismaClient };

export function getDb() {
  if (!globalDb.qadamPrisma) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is required.");
    globalDb.qadamPrisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  }
  return globalDb.qadamPrisma;
}
