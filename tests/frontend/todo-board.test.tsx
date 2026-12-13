import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TodoBoard } from "@/components/TodoBoard";
import type { BoxItem, TodoItem } from "@/lib/validations/todo";

const boxes: BoxItem[] = [
  { id: 1, name: "Office" },
  { id: 2, name: "Home" },
];

const todos: TodoItem[] = [
  {
    id: 10,
    todoId: 1,
    boxName: "Office",
    title: "Finish quarterly report",
    description: "Send to manager",
    priority: "high",
    status: "pending",
    completed: false,
    dueDate: "2020-01-01",
    tags: ["work"],
  },
  {
    id: 11,
    todoId: 2,
    boxName: "Home",
    title: "Buy milk",
    description: "",
    priority: "low",
    status: "completed",
    completed: true,
    dueDate: null,
    tags: ["errands"],
  },
];

describe("TodoBoard", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("renders boxes and filters by search query", () => {
    render(<TodoBoard initialBoxes={boxes} initialTodos={todos} />);

    expect(screen.getByText("Finish quarterly report")).toBeInTheDocument();
    expect(screen.getByText("Buy milk")).toBeInTheDocument();

    const search = screen.getByLabelText("Search tasks");
    fireEvent.change(search, { target: { value: "milk" } });

    expect(screen.queryByText("Finish quarterly report")).not.toBeInTheDocument();
    expect(screen.getByText("Buy milk")).toBeInTheDocument();
  });

  it("filters by overdue status", () => {
    render(<TodoBoard initialBoxes={boxes} initialTodos={todos} />);

    fireEvent.click(screen.getByRole("button", { name: "overdue" }));

    expect(screen.getByText("Finish quarterly report")).toBeInTheDocument();
    expect(screen.queryByText("Buy milk")).not.toBeInTheDocument();
  });
});
