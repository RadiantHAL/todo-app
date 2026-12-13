import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";

export async function getAuthenticatedUserId(): Promise<number | null> {
  const session = await auth();
  if (!session?.user) return null;

  const rawId = session.user.id ? Number(session.user.id) : null;
  if (rawId && Number.isInteger(rawId) && rawId > 0) {
    const [byId] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, rawId))
      .limit(1);
    if (byId) return byId.id;
  }

  const email = session.user.email?.toLowerCase();
  if (email) {
    const [byEmail] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (byEmail) return byEmail.id;
  }

  return null;
}

export async function getCurrentUser() {
  const session = await auth();
  if (!session?.user) return null;

  const userId = session.user.id ? Number(session.user.id) : null;
  const email = session.user.email?.toLowerCase();

  const [dbUser] =
    userId && Number.isInteger(userId) && userId > 0
      ? await db
          .select({
            id: users.id,
            username: users.username,
            email: users.email,
            image: users.image,
          })
          .from(users)
          .where(eq(users.id, userId))
          .limit(1)
      : email
        ? await db
            .select({
              id: users.id,
              username: users.username,
              email: users.email,
              image: users.image,
            })
            .from(users)
            .where(eq(users.email, email))
            .limit(1)
        : [];

  if (dbUser) {
    return {
      name: dbUser.username,
      email: dbUser.email,
      image: dbUser.image,
      isExpired: false,
    };
  }

  return {
    name: session.user.name ?? "User",
    email: session.user.email ?? "",
    image: session.user.image,
    isExpired: true,
  };
}
