import { auth } from "@/auth";
import { db } from "@/lib/db";
import { todo, todos, users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { ProfileForm } from "@/components/ProfileForm";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user) return null;

  const userId = session.user.id ? Number(session.user.id) : null;
  const email = session.user.email?.toLowerCase();

  const [dbUser] = userId
    ? await db
        .select({
          id: users.id,
          username: users.username,
          email: users.email,
          image: users.image,
          password: users.password,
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
            password: users.password,
          })
          .from(users)
          .where(eq(users.email, email))
          .limit(1)
      : [];

  if (!dbUser) {
    return (
      <div className="max-w-xl mx-auto border border-[var(--auth-border)] bg-[var(--auth-card)] rounded-md p-6 font-mono text-xs text-[var(--auth-ink)]/70">
        Unable to load profile for this session. Please sign out and sign in again.
      </div>
    );
  }

  const [userBoxes, userTodos] = await Promise.all([
    db.select({ id: todos.id }).from(todos).where(eq(todos.userId, dbUser.id)),
    db
      .select({
        id: todo.id,
        completed: todo.completed,
        status: todo.status,
        dueDate: todo.dueDate,
        tags: todo.tags,
      })
      .from(todo)
      .where(eq(todo.userId, dbUser.id)),
  ]);

  const today = new Date().toISOString().slice(0, 10);
  const completedCount = userTodos.filter((t) => t.completed).length;
  const inProgressCount = userTodos.filter(
    (t) => !t.completed && t.status === "in_progress"
  ).length;
  const overdueCount = userTodos.filter(
    (t) => !t.completed && Boolean(t.dueDate) && (t.dueDate ?? "") < today
  ).length;

  const tagCounts = new Map<string, number>();
  for (const item of userTodos) {
    for (const tag of item.tags ?? []) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }
  const topTags = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([tag, count]) => ({ tag, count }));

  return (
    <ProfileForm
      initialUsername={dbUser.username}
      initialImage={dbUser.image ?? ""}
      email={dbUser.email}
      authMethod={dbUser.password ? "Email & Password" : "Google OAuth"}
      boxCount={userBoxes.length}
      todoCount={userTodos.length}
      completedCount={completedCount}
      inProgressCount={inProgressCount}
      overdueCount={overdueCount}
      topTags={topTags}
    />
  );
}
