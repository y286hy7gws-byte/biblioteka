import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);

export function parseCredentials(email: unknown, password: unknown) {
  if (typeof email !== "string" || typeof password !== "string") return null;
  const normalized = email.trim().toLowerCase();
  if (normalized.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return null;
  if (password.length < 12 || password.length > 128) return null;
  return { email: normalized, password };
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = (await derive(password, salt, 64)) as Buffer;
  return `${salt}:${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string | null | undefined) {
  const [salt, hash] = stored?.split(":") ?? [];
  const valid = !!salt && /^[a-f0-9]{32}$/.test(salt) && !!hash && /^[a-f0-9]{128}$/.test(hash);
  const actual = (await derive(password, valid ? salt : "0".repeat(32), 64)) as Buffer;
  const expected = Buffer.from(valid ? hash : "0".repeat(128), "hex");
  return timingSafeEqual(actual, expected) && valid;
}
