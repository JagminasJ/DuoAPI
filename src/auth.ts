import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";
import { z } from "zod";

import { isInternalEmail } from "@/lib/auth/access";
import { verifyPassword } from "@/lib/auth/password";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(8),
});

const providers = [];

if (env.allowDevAuth) {
  providers.push(
    Credentials({
      name: "Development",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const user = await db.appUser.findUnique({
          where: { email: parsed.data.email.toLowerCase() },
        });

        if (!user || !user.active || !user.passwordHash) {
          return null;
        }

        const matches = await verifyPassword(parsed.data.password, user.passwordHash);
        if (!matches) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        };
      },
    }),
  );
}

if (env.entraClientId && env.entraClientSecret && env.entraIssuer) {
  providers.push(
    MicrosoftEntraID({
      clientId: env.entraClientId,
      clientSecret: env.entraClientSecret,
      issuer: env.entraIssuer,
    }),
  );
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  secret: env.authSecret,
  session: { strategy: "jwt" },
  trustHost: true,
  providers,
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "credentials") {
        return true;
      }

      return isInternalEmail(user.email);
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }

      const tokenEmail = typeof token.email === "string" ? token.email : undefined;
      const tokenRole = typeof token.role === "string" ? token.role : undefined;

      if (tokenEmail && accountlessInternalUserNeedsRole(tokenRole)) {
        const existing = await db.appUser.findUnique({
          where: { email: tokenEmail.toLowerCase() },
        });

        if (existing) {
          token.id = existing.id;
          token.role = existing.role;
        } else if (isInternalEmail(tokenEmail)) {
          token.id = typeof token.id === "string" ? token.id : `entra:${tokenEmail.toLowerCase()}`;
          token.role = tokenRole ?? "operator";
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = typeof token.id === "string" ? token.id : "";
        session.user.role = typeof token.role === "string" ? token.role : "operator";
      }

      return session;
    },
  },
});

function accountlessInternalUserNeedsRole(role?: string) {
  return !role;
}
