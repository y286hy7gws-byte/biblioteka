import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { getDb } from "@/lib/db";
import { parseCredentials, verifyPassword } from "@/lib/password";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & { id: string };
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret:
    process.env.AUTH_SECRET ??
    (process.env.NODE_ENV === "development"
      ? "qadam-local-development-secret-change-before-deploy"
      : undefined),
  session: { strategy: "jwt" },
  pages: { signIn: "/account" },
  providers: [
    Credentials({
      credentials: { email: { type: "email" }, password: { type: "password" } },
      async authorize(credentials) {
        const input = parseCredentials(credentials.email, credentials.password);
        if (!input) return null;
        const user = await getDb().user.findUnique({
          where: { email: input.email },
          select: { id: true, email: true, name: true, passwordHash: true },
        });
        const valid = await verifyPassword(input.password, user?.passwordHash);
        return user && valid ? { id: user.id, email: user.email, name: user.name } : null;
      },
    }),
  ],
  callbacks: {
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
});
