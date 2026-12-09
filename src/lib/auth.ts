import { NextAuthOptions } from "next-auth";
import type { Adapter } from "next-auth/adapters";
import { PrismaAdapter } from "@auth/prisma-adapter";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { googleSignInEnabled } from "@/lib/googleAuth";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

const providers: NextAuthOptions["providers"] = [
  CredentialsProvider({
    name: "credentials",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      if (!credentials?.email || !credentials?.password) return null;

      const user = await prisma.user.findUnique({
        where: { email: credentials.email },
      });

      if (!user || !user.passwordHash) return null;

      const isValid = await bcrypt.compare(credentials.password, user.passwordHash);
      if (!isValid) return null;

      return { id: user.id, email: user.email, name: user.name, role: user.role };
    },
  }),
];

// Only enable Google OAuth when credentials are configured
if (googleSignInEnabled()) {
  providers.unshift(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    })
  );
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as Adapter,
  session: { strategy: "jwt" },
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: "/login",
    newUser: "/signup",
  },
  providers,
  events: {
    // Auto-create LoyaltyAccount for users who sign up via Google OAuth
    async createUser({ user }) {
      const spaId = process.env.DEFAULT_SPA_ID ?? (await prisma.spa.findFirst())?.id;
      if (!spaId) return;

      const existing = await prisma.loyaltyAccount.findFirst({ where: { clientId: user.id } });
      if (!existing) {
        await prisma.loyaltyAccount.create({
          data: { clientId: user.id, spaId, balance: 0, lifetimeEarned: 0 },
        });
        // Set spaId on the user record too
        await prisma.user.update({ where: { id: user.id }, data: { spaId, role: "client" } });
      }
    },
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role ?? "client";
      }
      return session;
    },
  },
};
