import "server-only";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { z } from "zod";
import { AdminStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { decoyHash, verifyPassword } from "@/lib/auth/password";
import { clientKey, rateLimit } from "@/lib/rate-limit";

const credentialsSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(128),
});

/** Sessions last a working day; every request still re-checks the admin in the database. */
const sessionSeconds = 8 * 60 * 60;

const toHeaders = (raw: Record<string, unknown> | undefined) => {
  const headers = new Headers();
  for (const [name, value] of Object.entries(raw ?? {})) {
    if (typeof value === "string") headers.set(name, value);
  }
  return headers;
};

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt", maxAge: sessionSeconds },
  jwt: { maxAge: sessionSeconds },
  pages: { signIn: "/admin/login", error: "/admin/login" },
  providers: [
    CredentialsProvider({
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;
        const email = parsed.data.email.trim().toLowerCase();

        const limit = await rateLimit(
          "admin-login",
          clientKey(toHeaders(request.headers)),
          10,
          900,
        );
        if (!limit.allowed) throw new Error("TooManyAttempts");

        const admin = await db.admin.findUnique({ where: { email } });
        const valid = await verifyPassword(parsed.data.password, admin?.passwordHash ?? decoyHash);
        if (!admin || !valid || admin.status !== AdminStatus.ACTIVE) return null;

        await db.admin.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
        return { id: admin.id, email: admin.email, name: admin.name, role: admin.role };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        session.user.role = token.role;
      }
      return session;
    },
  },
};
