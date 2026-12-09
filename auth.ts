import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcryptjs from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { loginSchema } from "@/lib/validations/auth";

async function generateUsername(email: string) {
  const base =
    email.split("@")[0].replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 20).padEnd(3, "0");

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
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },

  providers: [
    Google,

    Credentials({
      credentials: { identifier: {}, password: {} },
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

        return { id: String(user.id), name: user.username, email: user.email };
      },
    }),
  ],

  callbacks: {
    // Only allow Google accounts with a verified email
    signIn({ account, profile }) {
      if (account?.provider === "google") {
        return profile?.email_verified === true;
      }
      return true;
    },

    async jwt({ token, user, account }) {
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
      }
      // Credentials sign-in
      else if (user) {
        token.id = user.id;
      }

      return token;
    },

    session({ session, token }) {
      session.user.id = token.id as string;
      return session;
    },
  },
});