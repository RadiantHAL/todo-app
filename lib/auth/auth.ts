import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcryptjs from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { loginSchema } from "@/lib/validations/auth";
import { authConfig } from "./auth.config";

async function generateUsername(email: string) {
  const base = email
    .split("@")[0]
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 20)
    .padEnd(3, "0");

  let candidate = base;
  while (true) {
    const [taken] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, candidate))
      .limit(1);
    if (!taken) return candidate;
    candidate = `${base}${Math.floor(1000 + Math.random() * 9000)}`;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  trustHost: true,

  providers: [
    ...authConfig.providers,
    Credentials({
      credentials: {
        identifier: {},
        password: {},
      },
      authorize: async (credentials) => {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { identifier, password } = parsed.data;
        const isEmail = identifier.includes("@");

        const [user] = await db
          .select()
          .from(users)
          .where(
            isEmail
              ? eq(users.email, identifier.toLowerCase())
              : eq(users.username, identifier)
          )
          .limit(1);

        if (!user || !user.password) return null;

        const valid = await bcryptjs.compare(password, user.password);
        if (!valid) return null;

        return {
          id: String(user.id),
          name: user.username,
          email: user.email,
        };
      },
    }),
  ],

  callbacks: {
    ...authConfig.callbacks,

    signIn({ account, profile }) {
      if (account?.provider === "google") {
        return profile?.email_verified === true;
      }
      return true;
    },

    async jwt({ token, user, account }) {
      // Google sign-in: find or create user in SQLite
      if (account?.provider === "google" && user?.email) {
        const email = user.email.toLowerCase();

        let [dbUser] = await db
          .select()
          .from(users)
          .where(eq(users.email, email))
          .limit(1);

        if (!dbUser) {
          [dbUser] = await db
            .insert(users)
            .values({
              username: await generateUsername(email),
              email,
              password: null,
              image: user.image ?? null,
            })
            .returning();
        }

        token.id = String(dbUser.id);
        token.name = dbUser.username;
      } else if (user) {
        // Credentials sign-in
        token.id = user.id;
      }

      return token;
    },
  },
});