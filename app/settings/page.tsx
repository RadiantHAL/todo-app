import { auth } from "@/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { SettingsPanel } from "@/components/SettingsPanel";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user) return null;

  const userId = session.user.id ? Number(session.user.id) : null;
  const email = session.user.email?.toLowerCase();

  const [dbUser] = userId
    ? await db
        .select({ password: users.password })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1)
    : email
      ? await db
          .select({ password: users.password })
          .from(users)
          .where(eq(users.email, email))
          .limit(1)
      : [];

  return <SettingsPanel hasPassword={Boolean(dbUser?.password)} />;
}
