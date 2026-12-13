import { fileURLToPath } from "node:url";

process.env.LOCALAPPDATA = fileURLToPath(new URL("../.localdata/", import.meta.url));
const { startPrismaDevServer } = await import("@prisma/dev");
const server = await startPrismaDevServer({ name: "qadam-local", persistenceMode: "stateful" });
console.log(`Qadam local database: ${server.database.connectionString}`);
console.log("Keep this process running while using the app.");

const shutdown = async () => {
  await server.close();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
await new Promise(() => {});
