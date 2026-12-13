import { auth } from "@/auth";
import { db } from "@/lib/db";
import { todo, todos } from "@/lib/db/schema";
import { desc, eq } from "drizzle-orm";
import { TodoBoard } from "@/components/TodoBoard";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const boxes = await db.query.todos.findMany({
    where: eq(todos.userId, Number(session.user.id)),
    orderBy: [desc(todos.createdAt)],
    with: {
      items: {
        orderBy: [desc(todo.createdAt)],
      },
    },
  });

  const formattedBoxes = boxes.map((b) => ({
    id: b.id,
    name: b.name,
  }));

  const allTodos = boxes.flatMap((b) =>
    b.items.map((item) => ({
      id: item.id,
      todoId: item.todoId,
      boxName: b.name,
      title: item.title,
      description: item.description,
      priority: item.priority,
      status: item.status,
      completed: item.completed,
      dueDate: item.dueDate,
      tags: item.tags,
    }))
  );

  return <TodoBoard initialBoxes={formattedBoxes} initialTodos={allTodos} />;
}