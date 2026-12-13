"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { accountReturnTo } from "@/lib/account";
import { getDb } from "@/lib/db";
import { hashPassword, parseCredentials } from "@/lib/password";
import { isRecord } from "@/lib/test";
import { cookies } from "next/headers";
import { guestCookie, isGuestId } from "@/lib/test-data";

export type AccountError = "invalid" | "credentials" | "duplicate" | "failed" | null;

export async function submitAccount(_state: AccountError, data: FormData): Promise<AccountError> {
  const input = parseCredentials(data.get("email"), data.get("password"));
  if (!input) return "invalid";

  if (data.get("mode") === "register") {
    const name = data.get("name");
    if (typeof name !== "string" || name.trim().length === 0 || name.trim().length > 80) return "invalid";
    try {
      const passwordHash = await hashPassword(input.password);
      const user = await getDb().user.create({ data: { email: input.email, name: name.trim(), passwordHash } });
      const guest = (await cookies()).get(guestCookie)?.value;
      if (isGuestId(guest)) await getDb().testAttempt.updateMany({ where: { guestSessionId: guest, userId: null }, data: { userId: user.id, guestSessionId: null } });
    } catch (error) {
      if (isRecord(error) && error.code === "P2002") return "duplicate";
      console.error("Registration failed", error);
      return "failed";
    }
  }

  try {
    await signIn("credentials", { ...input, redirectTo: accountReturnTo(data.get("returnTo")) });
  } catch (error) {
    if (error instanceof AuthError) return error.type === "CredentialsSignin" ? "credentials" : "failed";
    throw error;
  }
  return null;
}

export async function leaveAccount() {
  await signOut({ redirectTo: "/account" });
}
