import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";

if (existsSync(".env")) {
  console.error(".env already exists; leaving it unchanged.");
  process.exit(1);
}

writeFileSync(
  ".env",
  `DATABASE_URL="postgres://postgres:postgres@localhost:51214/template1?sslmode=disable"\nAUTH_SECRET="${randomBytes(32).toString("hex")}"\n`,
  { flag: "wx" },
);
