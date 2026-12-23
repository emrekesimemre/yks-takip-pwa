import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { devLoginEnabled, devTeachers } from "@/lib/dev-login";
import GoogleProvider from "next-auth/providers/google";
import { assertServerEnv } from "@/lib/env";
import { ensureNextAuthUrl } from "@/lib/nextauth-url";
import { prepareAccount } from "@/lib/accounts";
import { resolveStaffAccess, safeResolveStaffAccess } from "@/lib/staff";

assertServerEnv();
ensureNextAuthUrl();

export async function isAdminEmail(email: string | null | undefined): Promise<boolean> {
  return (await resolveStaffAccess(email)).isAdmin;
}

export async function canSignIn(email: string | null | undefined): Promise<boolean> {
  const access = await resolveStaffAccess(email);
  return access.isAdmin || access.isTeacher;
}

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    ...(devLoginEnabled() ? [CredentialsProvider({
      id: "dev-teacher",
      name: "Test Öğretmeni",
      credentials: { teacher: { type: "text", label: "Öğretmen" } },
      async authorize(credentials) {
        if (!devLoginEnabled()) return null;
        const teacher = devTeachers.find(t => t.id === credentials?.teacher);
        if (!teacher) return null;
        const access = await resolveStaffAccess(teacher.email);
        return access.isTeacher && !access.isAdmin ? teacher : null;
      },
    })] : []),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    async signIn({ user, account, profile }) {
      const email = user.email?.trim().toLowerCase();
      if (!email) return false;
      const dev = devTeachers.some(t => t.email === email);
      if (account?.provider === "google") {
        if (dev || !profile || !("email_verified" in profile) || profile.email_verified !== true ||
            profile.email?.trim().toLowerCase() !== email || !account.providerAccountId) return false;
      } else if (account?.provider !== "dev-teacher" || !devLoginEnabled() || !dev) {
        return false;
      }
      const staffId = await prepareAccount({
        email, name: user.name,
        googleSubject: account.provider === "google" ? account.providerAccountId : undefined,
      });
      return !!staffId && await canSignIn(email);
    },
    async jwt({ token, user }) {
      const email = (user?.email ?? token.email)?.trim().toLowerCase();
      if (email) {
        // Recheck existing test sessions when the flag or roles change.
        const isTestTeacher = devTeachers.some(t => t.email === email);
        if (isTestTeacher && !devLoginEnabled()) {
          return {};
        }
        token.email = email;
        const access = await safeResolveStaffAccess(email);
        // Retain the signed identity for retry, but expose no usable session
        // credentials or permissions until MongoDB confirms it again.
        if (access.error) {
          return { ...token, staffLookupFailed: true, isAdmin: false, isTeacher: false };
        }
        if (!access.staffId || (!access.isTeacher && !access.isAdmin)) return {};
        if (isTestTeacher && (!access.isTeacher || access.isAdmin)) {
          return {};
        }
        if (token.staffId && token.staffId !== access.staffId) return {};
        delete token.staffLookupFailed;
        token.staffId = access.staffId;
        token.isAdmin = access.isAdmin;
        token.isTeacher = access.isTeacher;
      }
      return token;
    },
    async session({ session, token }) {
      if (token.staffLookupFailed) {
        return { ...session, staffLookupFailed: true, user: { isAdmin: false, isTeacher: false } };
      }
      if (session.user) {
        session.user.staffId = token.staffId;
        session.user.email = token.email as string;
        session.user.isAdmin = Boolean(token.isAdmin);
        session.user.isTeacher = Boolean(token.isTeacher);
      }
      return session;
    },
  },
};
