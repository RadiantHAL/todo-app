"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  FiCheck,
  FiCheckSquare,
  FiChevronDown,
  FiChevronRight,
  FiEdit2,
  FiInbox,
  FiRotateCcw,
  FiTrash2,
} from "react-icons/fi";
import { CreateTodoForm } from "./CreateTodoForm";
import {
  getServerTodoPreferences,
  loadTodoPreferences,
  subscribeToTodoPreferences,
} from "@/lib/preferences";
import { apiFetch } from "@/lib/apiFetch";
import type { BoxItem, TodoItem } from "@/lib/validations/todo";

type FilterType = "all" | "pending" | "today" | "overdue" | "completed";
type SortType = "newest" | "priority" | "dueDate";

const COLLAPSED_STORAGE_KEY = "workspace-collapsed-boxes";
const COLLAPSED_CHANGE_EVENT = "workspace-collapsed-change";
const EMPTY_COLLAPSED: Record<number, boolean> = {};
let cachedCollapsedRaw: string | null | undefined;
let cachedCollapsedValue: Record<number, boolean> = EMPTY_COLLAPSED;

function getCollapsedBoxesSnapshot(): Record<number, boolean> {
  if (typeof window === "undefined") return EMPTY_COLLAPSED;
  try {
    const raw = localStorage.getItem(COLLAPSED_STORAGE_KEY);
    if (raw === cachedCollapsedRaw) return cachedCollapsedValue;
    cachedCollapsedRaw = raw;
    cachedCollapsedValue = raw ? JSON.parse(raw) : EMPTY_COLLAPSED;
    return cachedCollapsedValue;
  } catch {
    return EMPTY_COLLAPSED;
  }
}

function getServerCollapsedSnapshot(): Record<number, boolean> {
  return EMPTY_COLLAPSED;
}

function subscribeCollapsedBoxes(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => onChange();
  window.addEventListener(COLLAPSED_CHANGE_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(COLLAPSED_CHANGE_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

const PRIORITY_RANK: Record<TodoItem["priority"], number> = {
  high: 0,
  medium: 1,
  low: 2,
};

const PRIORITY_STYLES: Record<TodoItem["priority"], string> = {
  high: "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400",
  medium: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  low: "border-[var(--auth-border-soft)] text-[var(--auth-ink)]/60",
};

const STATUS_STYLES: Record<TodoItem["status"], string> = {
  pending: "border-[var(--auth-border-soft)] text-[var(--auth-ink)]/65",
  in_progress: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  completed: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
};

function getDueBadgeState(dueDate: string | null, completed: boolean) {
  if (!dueDate || completed) return "normal";
  const today = new Date().toISOString().slice(0, 10);
  if (dueDate < today) return "overdue";
  if (dueDate === today) return "today";
  return "normal";
}

export function TodoBoard({
  initialBoxes = [],
  initialTodos = [],
}: {
  initialBoxes?: BoxItem[];
  initialTodos?: TodoItem[];
}) {
  const [boxes, setBoxes] = useState<BoxItem[]>(initialBoxes);
  const [todos, setTodos] = useState<TodoItem[]>(initialTodos);
  const prefs = useSyncExternalStore(
    subscribeToTodoPreferences,
    loadTodoPreferences,
    getServerTodoPreferences
  );
  const [filterOverride, setFilterOverride] = useState<FilterType | null>(null);
  const [sortOverride, setSortOverride] = useState<SortType | null>(null);
  const filter = filterOverride ?? prefs.defaultFilter;
  const sortBy = sortOverride ?? prefs.defaultSort;
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Collapsible boxes persisted in localStorage
  const collapsedBoxes = useSyncExternalStore(
    subscribeCollapsedBoxes,
    getCollapsedBoxesSnapshot,
    getServerCollapsedSnapshot
  );

  function toggleBoxCollapse(boxId: number) {
    const next = { ...collapsedBoxes, [boxId]: !collapsedBoxes[boxId] };
    try {
      localStorage.setItem(COLLAPSED_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(COLLAPSED_CHANGE_EVENT));
    } catch {
      // ignore storage errors
    }
  }

  // Undo toast state
  const [undoTodo, setUndoTodo] = useState<TodoItem | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Box rename & delete confirmation state
  const [renamingBoxId, setRenamingBoxId] = useState<number | null>(null);
  const [renameBoxText, setRenameBoxText] = useState("");
  const [confirmDeleteBoxId, setConfirmDeleteBoxId] = useState<number | null>(null);

  // Drag-and-drop state
  const [draggingTodoId, setDraggingTodoId] = useState<number | null>(null);
  const [dragOverBoxId, setDragOverBoxId] = useState<number | null>(null);

  // Todo inline edit state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editBoxId, setEditBoxId] = useState<number>(0);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editPriority, setEditPriority] = useState<TodoItem["priority"]>("medium");
  const [editStatus, setEditStatus] = useState<TodoItem["status"]>("pending");
  const [editDueDate, setEditDueDate] = useState("");
  const [editTagsText, setEditTagsText] = useState("");

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isTyping = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

      if (e.key === "Escape") {
        setEditingId(null);
        setRenamingBoxId(null);
        setConfirmDeleteBoxId(null);
        setShowShortcuts(false);
        return;
      }

      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        document.getElementById("new-todo-title")?.focus();
      } else if (e.key === "?") {
        e.preventDefault();
        setShowShortcuts((p) => !p);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function saveBoxRename(boxId: number) {
    const trimmed = renameBoxText.trim();
    if (!trimmed) return;

    setErrorBanner(null);
    try {
      const res = await apiFetch(`/api/lists/${boxId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.box) {
        setBoxes((prev) =>
          prev.map((b) => (b.id === boxId ? { ...b, name: data.box.name } : b))
        );
        setRenamingBoxId(null);
      } else {
        setErrorBanner(data.error || "Failed to rename list");
      }
    } catch {
      setErrorBanner("Network error while renaming list");
    }
  }

  async function deleteBox(boxId: number) {
    const prevBoxes = boxes;
    const prevTodos = todos;
    setConfirmDeleteBoxId(null);
    setErrorBanner(null);
    setBoxes((prev) => prev.filter((b) => b.id !== boxId));
    setTodos((prev) => prev.filter((t) => t.todoId !== boxId));
    try {
      const res = await apiFetch(`/api/lists/${boxId}`, { method: "DELETE" });
      if (!res.ok) {
        setBoxes(prevBoxes);
        setTodos(prevTodos);
        setErrorBanner("Failed to delete list");
      }
    } catch {
      setBoxes(prevBoxes);
      setTodos(prevTodos);
      setErrorBanner("Network error while deleting list");
    }
  }

  async function clearCompletedInBox(boxId: number) {
    const completedIds = todos
      .filter((t) => t.todoId === boxId && t.completed)
      .map((t) => t.id);
    if (completedIds.length === 0) return;

    const prevTodos = todos;
    setErrorBanner(null);
    setTodos((prev) => prev.filter((t) => !(t.todoId === boxId && t.completed)));
    try {
      const results = await Promise.all(
        completedIds.map((id) => apiFetch(`/api/todos/${id}`, { method: "DELETE" }))
      );
      if (results.some((r) => !r.ok)) {
        setTodos(prevTodos);
        setErrorBanner("Failed to clear some completed tasks");
      }
    } catch {
      setTodos(prevTodos);
      setErrorBanner("Network error while clearing completed tasks");
    }
  }

  async function toggleTodo(todo: TodoItem) {
    const prevTodos = todos;
    const nextCompleted = !todo.completed;
    const nextStatus = nextCompleted ? "completed" : "pending";
    setErrorBanner(null);

    setTodos((prev) =>
      prev.map((t) =>
        t.id === todo.id ? { ...t, completed: nextCompleted, status: nextStatus } : t
      )
    );

    try {
      const res = await apiFetch(`/api/todos/${todo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: nextCompleted, status: nextStatus }),
      });
      if (!res.ok) {
        setTodos(prevTodos);
        setErrorBanner("Failed to update todo");
      }
    } catch {
      setTodos(prevTodos);
      setErrorBanner("Network error while updating todo");
    }
  }

  function startEdit(todo: TodoItem) {
    setEditingId(todo.id);
    setEditBoxId(todo.todoId);
    setEditTitle(todo.title);
    setEditDesc(todo.description);
    setEditPriority(todo.priority);
    setEditStatus(todo.status);
    setEditDueDate(todo.dueDate ?? "");
    setEditTagsText((todo.tags ?? []).join(", "));
  }

  async function saveEdit(id: number) {
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      setErrorBanner("Todo title cannot be empty");
      return;
    }

    const tags = editTagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    setErrorBanner(null);
    try {
      const res = await apiFetch(`/api/todos/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          todoId: editBoxId,
          title: trimmedTitle,
          description: editDesc.trim(),
          priority: editPriority,
          status: editStatus,
          completed: editStatus === "completed",
          dueDate: editDueDate || null,
          tags,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.todo) {
        const boxName = boxes.find((b) => b.id === editBoxId)?.name ?? "";
        setTodos((prev) =>
          prev.map((t) => (t.id === id ? { ...t, ...data.todo, boxName } : t))
        );
        setEditingId(null);
      } else {
        setErrorBanner(data.error || "Failed to save changes");
      }
    } catch {
      setErrorBanner("Network error while saving changes");
    }
  }

  async function deleteTodo(target: TodoItem) {
    const prevTodos = todos;
    setErrorBanner(null);
    setTodos((prev) => prev.filter((t) => t.id !== target.id));

    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoTodo(target);
    undoTimerRef.current = setTimeout(() => setUndoTodo(null), 5000);

    try {
      const res = await apiFetch(`/api/todos/${target.id}`, { method: "DELETE" });
      if (!res.ok) {
        setTodos(prevTodos);
        setUndoTodo(null);
        setErrorBanner("Failed to delete todo");
      }
    } catch {
      setTodos(prevTodos);
      setUndoTodo(null);
      setErrorBanner("Network error while deleting todo");
    }
  }

  async function handleUndoDelete() {
    if (!undoTodo) return;
    const restored = undoTodo;
    setUndoTodo(null);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);

    try {
      const res = await apiFetch("/api/todos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          todoId: restored.todoId,
          title: restored.title,
          description: restored.description,
          priority: restored.priority,
          status: restored.status,
          dueDate: restored.dueDate,
          tags: restored.tags ?? [],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.todo) {
        const boxName = boxes.find((b) => b.id === restored.todoId)?.name ?? restored.boxName;
        setTodos((prev) => [{ ...data.todo, boxName }, ...prev]);
      } else {
        setErrorBanner("Could not restore deleted todo");
      }
    } catch {
      setErrorBanner("Network error while restoring todo");
    }
  }

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    for (const t of todos) {
      for (const tag of t.tags ?? []) {
        tagSet.add(tag);
      }
    }
    return Array.from(tagSet).sort();
  }, [todos]);

  const stats = useMemo(() => {
    const total = todos.length;
    const completed = todos.filter((t) => t.completed).length;
    const inProgress = todos.filter((t) => !t.completed && t.status === "in_progress").length;
    const overdue = todos.filter(
      (t) => getDueBadgeState(t.dueDate, t.completed) === "overdue"
    ).length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, inProgress, overdue, pct };
  }, [todos]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filtered = useMemo(() => {
    const list = todos.filter((t) => {
      if (filter === "completed" && !t.completed) return false;
      if (filter === "pending" && t.completed) return false;
      if (filter === "today" && getDueBadgeState(t.dueDate, t.completed) !== "today") {
        return false;
      }
      if (filter === "overdue" && getDueBadgeState(t.dueDate, t.completed) !== "overdue") {
        return false;
      }
      if (selectedTag && !(t.tags ?? []).includes(selectedTag)) return false;
      if (normalizedQuery) {
        const haystack = `${t.title} ${t.description} ${(t.tags ?? []).join(" ")}`.toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    });

    if (sortBy === "priority") {
      return [...list].sort(
        (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
      );
    }
    if (sortBy === "dueDate") {
      return [...list].sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    }
    return list;
  }, [todos, filter, selectedTag, normalizedQuery, sortBy]);

  async function moveTodoToBox(todoId: number, targetBoxId: number) {
    const target = todos.find((t) => t.id === todoId);
    if (!target || target.todoId === targetBoxId) return;

    const prevTodos = todos;
    const boxName = boxes.find((b) => b.id === targetBoxId)?.name ?? "";
    setErrorBanner(null);

    setTodos((prev) =>
      prev.map((t) =>
        t.id === todoId ? { ...t, todoId: targetBoxId, boxName } : t
      )
    );

    try {
      const res = await apiFetch(`/api/todos/${todoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ todoId: targetBoxId }),
      });
      if (!res.ok) {
        setTodos(prevTodos);
        setErrorBanner("Failed to move todo");
      }
    } catch {
      setTodos(prevTodos);
      setErrorBanner("Network error while moving todo");
    }
  }

  const hasActiveFilter =
    filter !== "all" || Boolean(normalizedQuery) || Boolean(selectedTag);

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header + Search + Sort + Filter Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--auth-border-soft)] pb-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--auth-accent)]">
            tasks / lists
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--auth-ink)] mt-1">
            Your Todos
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search (/)"
            aria-label="Search tasks"
            className="w-36 sm:w-44 px-2.5 py-1.5 text-xs border border-[var(--auth-border)] bg-[var(--auth-surface)] text-[var(--auth-ink)] rounded-md outline-none focus:border-[var(--auth-ink)] placeholder:text-[var(--auth-ink)]/40"
          />

          <select
            value={sortBy}
            onChange={(e) => setSortOverride(e.target.value as SortType)}
            aria-label="Sort tasks"
            className="px-2 py-1.5 font-mono text-[11px] uppercase border border-[var(--auth-border)] bg-[var(--auth-surface)] text-[var(--auth-ink)] rounded-md cursor-pointer"
          >
            <option value="newest">Sort: Newest</option>
            <option value="priority">Sort: Priority</option>
            <option value="dueDate">Sort: Due Date</option>
          </select>

          <div className="flex items-center gap-1 border border-[var(--auth-border)] bg-[var(--auth-card)] p-1 rounded-md">
            {(["all", "pending", "today", "overdue", "completed"] as FilterType[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilterOverride(f)}
                className={`px-2.5 py-1 rounded font-mono text-[11px] uppercase tracking-wider transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--auth-accent)] ${
                  filter === f
                    ? "bg-[var(--auth-ink)] text-[var(--auth-on-ink)]"
                    : "text-[var(--auth-ink)]/65 hover:bg-[var(--auth-soft-hover)]"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Summary Stats Strip */}
      {stats.total > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="border border-[var(--auth-border-soft)] bg-[var(--auth-card)] rounded-md px-3 py-2">
            <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--auth-ink)]/50">
              total
            </span>
            <p className="font-mono text-sm font-semibold text-[var(--auth-ink)]">
              {stats.total} tasks
            </p>
          </div>
          <div className="border border-[var(--auth-border-soft)] bg-[var(--auth-card)] rounded-md px-3 py-2">
            <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--auth-ink)]/50">
              in progress
            </span>
            <p className="font-mono text-sm font-semibold text-sky-700 dark:text-sky-400">
              {stats.inProgress}
            </p>
          </div>
          <div className="border border-[var(--auth-border-soft)] bg-[var(--auth-card)] rounded-md px-3 py-2">
            <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--auth-ink)]/50">
              overdue
            </span>
            <p
              className={`font-mono text-sm font-semibold ${
                stats.overdue > 0 ? "text-red-600 dark:text-red-400" : "text-[var(--auth-ink)]"
              }`}
            >
              {stats.overdue}
            </p>
          </div>
          <div className="border border-[var(--auth-border-soft)] bg-[var(--auth-card)] rounded-md px-3 py-2">
            <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--auth-ink)]/50">
              completion
            </span>
            <p className="font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              {stats.pct}% ({stats.completed}/{stats.total})
            </p>
          </div>
        </div>
      )}

      {/* Tag Filter Bar */}
      {allTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--auth-ink)]/50 mr-1">
            tags /
          </span>
          {allTags.map((tag) => {
            const active = selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(active ? null : tag)}
                className={`px-2 py-0.5 rounded font-mono text-[10px] border transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--auth-ink)] text-[var(--auth-on-ink)] border-[var(--auth-ink)]"
                    : "bg-[var(--auth-card)] text-[var(--auth-accent)] border-[var(--auth-border-soft)] hover:bg-[var(--auth-soft-hover)]"
                }`}
              >
                #{tag}
              </button>
            );
          })}
          {selectedTag && (
            <button
              type="button"
              onClick={() => setSelectedTag(null)}
              className="font-mono text-[10px] text-[var(--auth-ink)]/50 hover:underline ml-1 cursor-pointer"
            >
              clear
            </button>
          )}
        </div>
      )}

      {/* Error Banner */}
      {errorBanner && (
        <div className="flex items-center justify-between gap-2 px-3.5 py-2 border border-red-400/50 bg-red-500/10 rounded-md font-mono text-xs text-red-600 dark:text-red-400">
          <span>! {errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="text-[10px] uppercase tracking-wider hover:underline cursor-pointer"
          >
            dismiss
          </button>
        </div>
      )}

      {/* Add Todo (Single or Multiple) */}
      <CreateTodoForm
        boxes={boxes}
        onCreated={(created) => setTodos((prev) => [...created, ...prev])}
        onBoxCreated={(box) => setBoxes((prev) => [box, ...prev])}
      />

      {/* Empty State or Box Grid */}
      {boxes.length === 0 ? (
        <div className="border border-dashed border-[var(--auth-border)] bg-[var(--auth-card)]/70 rounded-md p-10 text-center space-y-2">
          <FiInbox className="w-8 h-8 mx-auto text-[var(--auth-accent)]/70" aria-hidden="true" />
          <p className="font-mono text-xs uppercase tracking-widest text-[var(--auth-accent)]">
            empty
          </p>
          <p className="text-sm font-medium text-[var(--auth-ink)]">
            No todos created yet
          </p>
          <p className="font-mono text-xs text-[var(--auth-ink)]/55">
            Create a list above using + List (e.g. Office or Home) to start adding tasks.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
          {boxes.map((box) => {
            const totalBoxTodos = todos.filter((t) => t.todoId === box.id);
            const completedCount = totalBoxTodos.filter((t) => t.completed).length;
            const progressPct =
              totalBoxTodos.length > 0
                ? Math.round((completedCount / totalBoxTodos.length) * 100)
                : 0;
            const boxTodos = filtered.filter((t) => t.todoId === box.id);
            const isCollapsed = Boolean(collapsedBoxes[box.id]);

            return (
              <section
                key={box.id}
                onDragOver={(e) => {
                  if (draggingTodoId !== null) {
                    e.preventDefault();
                    setDragOverBoxId(box.id);
                  }
                }}
                onDragLeave={() => {
                  if (dragOverBoxId === box.id) setDragOverBoxId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggingTodoId !== null) {
                    moveTodoToBox(draggingTodoId, box.id);
                  }
                  setDraggingTodoId(null);
                  setDragOverBoxId(null);
                }}
                className={`border bg-[var(--auth-card)] rounded-md shadow-[4px_4px_0px_0px_var(--auth-shadow)] flex flex-col transition-all ${
                  dragOverBoxId === box.id
                    ? "border-[var(--auth-accent)] ring-2 ring-[var(--auth-accent)]/30"
                    : "border-[var(--auth-border)]"
                }`}
              >
                {/* Box Header */}
                <div className="px-4 py-2.5 border-b border-[var(--auth-border-soft)] bg-[var(--auth-surface)]/70 rounded-t-md space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    {renamingBoxId === box.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          saveBoxRename(box.id);
                        }}
                        className="flex items-center gap-1.5 flex-1"
                      >
                        <input
                          value={renameBoxText}
                          onChange={(e) => setRenameBoxText(e.target.value)}
                          autoFocus
                          className="flex-1 px-2 py-0.5 text-xs font-mono bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded outline-none"
                        />
                        <button
                          type="submit"
                          className="font-mono text-[10px] px-2 py-1 bg-[var(--auth-ink)] text-[var(--auth-on-ink)] rounded cursor-pointer"
                        >
                          save
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingBoxId(null)}
                          className="font-mono text-[10px] px-2 py-1 border border-[var(--auth-border)] rounded cursor-pointer"
                        >
                          esc
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleBoxCollapse(box.id)}
                        className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest font-semibold text-[var(--auth-ink)] truncate cursor-pointer text-left"
                        title={isCollapsed ? "Expand list" : "Collapse list"}
                      >
                        <span className="text-[var(--auth-ink)]/55 shrink-0">
                          {isCollapsed ? (
                            <FiChevronRight className="w-3.5 h-3.5" />
                          ) : (
                            <FiChevronDown className="w-3.5 h-3.5" />
                          )}
                        </span>
                        <span className="truncate">list / {box.name}</span>
                      </button>
                    )}

                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                      <span className="font-mono text-[10px] text-[var(--auth-ink)]/55">
                        {totalBoxTodos.length > 0
                          ? `${completedCount}/${totalBoxTodos.length}`
                          : "0"}
                      </span>

                      {completedCount > 0 && (
                        <button
                          type="button"
                          onClick={() => clearCompletedInBox(box.id)}
                          className="font-mono text-[10px] px-1.5 py-1 sm:py-0.5 text-[var(--auth-ink)]/45 hover:text-[var(--auth-ink)] cursor-pointer"
                          title="Delete completed tasks in this list"
                        >
                          clear done
                        </button>
                      )}

                      {renamingBoxId !== box.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingBoxId(box.id);
                            setRenameBoxText(box.name);
                            setConfirmDeleteBoxId(null);
                          }}
                          className="font-mono text-[10px] px-1.5 py-1 sm:py-0.5 text-[var(--auth-ink)]/45 hover:text-[var(--auth-ink)] cursor-pointer"
                        >
                          rename
                        </button>
                      )}

                      {confirmDeleteBoxId === box.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => deleteBox(box.id)}
                            className="font-mono text-[10px] px-1.5 py-1 sm:py-0.5 text-red-600 dark:text-red-400 font-semibold hover:underline cursor-pointer"
                          >
                            confirm?
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteBoxId(null)}
                            className="font-mono text-[10px] px-1.5 py-1 sm:py-0.5 text-[var(--auth-ink)]/50 hover:underline cursor-pointer"
                          >
                            no
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteBoxId(box.id);
                            setRenamingBoxId(null);
                          }}
                          className="font-mono text-[10px] px-1.5 py-1 sm:py-0.5 text-[var(--auth-ink)]/40 hover:text-red-600 cursor-pointer"
                        >
                          del list
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Thin Progress Bar */}
                  {totalBoxTodos.length > 0 && (
                    <div className="w-full h-1 rounded-full bg-[var(--auth-border-soft)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--auth-accent)] transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  )}
                </div>

                {/* Box Tasks */}
                {!isCollapsed && (
                  <>
                    {boxTodos.length === 0 ? (
                      <div className="p-6 text-center space-y-1.5">
                        <FiCheckSquare
                          className="w-5 h-5 mx-auto text-[var(--auth-ink)]/30"
                          aria-hidden="true"
                        />
                        <p className="font-mono text-xs text-[var(--auth-ink)]/45">
                          {totalBoxTodos.length > 0 && hasActiveFilter
                            ? "No matching tasks in this list."
                            : "No tasks in this list."}
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y divide-[var(--auth-border-soft)]">
                        {boxTodos.map((todo) => {
                          const dueState = getDueBadgeState(todo.dueDate, todo.completed);

                          return (
                            <div
                              key={todo.id}
                              draggable={editingId !== todo.id}
                              onDragStart={() => setDraggingTodoId(todo.id)}
                              onDragEnd={() => {
                                setDraggingTodoId(null);
                                setDragOverBoxId(null);
                              }}
                              className={`p-4 space-y-2 hover:bg-[var(--auth-soft-hover)]/60 transition-colors ${
                                draggingTodoId === todo.id ? "opacity-50" : ""
                              }`}
                            >
                              {editingId === todo.id ? (
                                <div className="space-y-2">
                                  <input
                                    value={editTitle}
                                    onChange={(e) => setEditTitle(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        saveEdit(todo.id);
                                      }
                                    }}
                                    placeholder="Task title..."
                                    className="w-full px-2.5 py-1.5 text-sm bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded outline-none"
                                  />
                                  <textarea
                                    value={editDesc}
                                    onChange={(e) => setEditDesc(e.target.value)}
                                    rows={2}
                                    placeholder="Description..."
                                    className="w-full px-2.5 py-1.5 text-xs bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded outline-none"
                                  />
                                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                    <select
                                      value={editBoxId}
                                      onChange={(e) => setEditBoxId(Number(e.target.value))}
                                      aria-label="Move to list"
                                      className="px-2 py-1 font-mono text-xs bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded"
                                    >
                                      {boxes.map((b) => (
                                        <option key={b.id} value={b.id}>
                                          {b.name}
                                        </option>
                                      ))}
                                    </select>
                                    <select
                                      value={editPriority}
                                      onChange={(e) =>
                                        setEditPriority(e.target.value as TodoItem["priority"])
                                      }
                                      className="px-2 py-1 font-mono text-xs bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded"
                                    >
                                      <option value="low">low</option>
                                      <option value="medium">medium</option>
                                      <option value="high">high</option>
                                    </select>
                                    <select
                                      value={editStatus}
                                      onChange={(e) =>
                                        setEditStatus(e.target.value as TodoItem["status"])
                                      }
                                      className="px-2 py-1 font-mono text-xs bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded"
                                    >
                                      <option value="pending">pending</option>
                                      <option value="in_progress">in_progress</option>
                                      <option value="completed">completed</option>
                                    </select>
                                    <input
                                      type="date"
                                      value={editDueDate}
                                      onChange={(e) => setEditDueDate(e.target.value)}
                                      className="px-2 py-1 font-mono text-xs bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded"
                                    />
                                  </div>
                                  <input
                                    type="text"
                                    value={editTagsText}
                                    onChange={(e) => setEditTagsText(e.target.value)}
                                    placeholder="Tags: work, urgent"
                                    className="w-full px-2.5 py-1 font-mono text-xs bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded outline-none"
                                  />
                                  <div className="flex justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setEditingId(null)}
                                      className="font-mono text-[11px] px-2.5 py-1 border border-[var(--auth-border)] rounded cursor-pointer"
                                    >
                                      cancel
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => saveEdit(todo.id)}
                                      className="font-mono text-[11px] px-2.5 py-1 bg-[var(--auth-ink)] text-[var(--auth-on-ink)] rounded cursor-pointer"
                                    >
                                      save
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <div className="flex items-start justify-between gap-2">
                                    <button
                                      type="button"
                                      onClick={() => toggleTodo(todo)}
                                      className="flex items-start gap-3 flex-1 text-left cursor-pointer group focus-visible:outline-none"
                                    >
                                      <span
                                        className={`mt-0.5 w-4 h-4 rounded-[3px] border flex items-center justify-center shrink-0 transition-colors ${
                                          todo.completed
                                            ? "bg-[var(--auth-ink)] border-[var(--auth-ink)] text-[var(--auth-on-ink)]"
                                            : "border-[var(--auth-border)] bg-[var(--auth-surface)] group-hover:border-[var(--auth-ink)]"
                                        }`}
                                      >
                                        {todo.completed ? <FiCheck className="w-3 h-3" /> : null}
                                      </span>
                                      <div>
                                        <p
                                          className={`text-sm font-medium transition-colors ${
                                            todo.completed
                                              ? "line-through text-[var(--auth-ink)]/40"
                                              : "text-[var(--auth-ink)]"
                                          }`}
                                        >
                                          {todo.title}
                                        </p>
                                        {todo.description && (
                                          <p className="text-xs text-[var(--auth-ink)]/60 mt-0.5">
                                            {todo.description}
                                          </p>
                                        )}
                                      </div>
                                    </button>

                                    <div className="flex items-center gap-1 sm:gap-2 font-mono text-[11px]">
                                      <button
                                        type="button"
                                        onClick={() => startEdit(todo)}
                                        aria-label="Edit todo"
                                        className="inline-flex items-center gap-1 px-1.5 py-1 sm:py-0.5 text-[var(--auth-ink)]/50 hover:text-[var(--auth-ink)] cursor-pointer"
                                      >
                                        <FiEdit2 className="w-3 h-3" />
                                        <span>edit</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => deleteTodo(todo)}
                                        aria-label="Delete todo"
                                        className="inline-flex items-center gap-1 px-1.5 py-1 sm:py-0.5 text-[var(--auth-ink)]/50 hover:text-red-600 cursor-pointer"
                                      >
                                        <FiTrash2 className="w-3 h-3" />
                                        <span>del</span>
                                      </button>
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-1.5 pl-7 font-mono text-[10px]">
                                    <span
                                      className={`px-1.5 py-0.5 rounded border uppercase ${PRIORITY_STYLES[todo.priority]}`}
                                    >
                                      {todo.priority}
                                    </span>
                                    <span
                                      className={`px-1.5 py-0.5 rounded border uppercase ${STATUS_STYLES[todo.status]}`}
                                    >
                                      {todo.status.replace("_", " ")}
                                    </span>
                                    {todo.dueDate && (
                                      <span
                                        className={`px-1.5 py-0.5 rounded border ${
                                          dueState === "overdue"
                                            ? "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400"
                                            : dueState === "today"
                                              ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                                              : "border-[var(--auth-border-soft)] text-[var(--auth-ink)]/70"
                                        }`}
                                      >
                                        {dueState === "overdue"
                                          ? `overdue ${todo.dueDate}`
                                          : dueState === "today"
                                            ? "due today"
                                            : `due ${todo.dueDate}`}
                                      </span>
                                    )}
                                    {todo.tags?.map((tag) => (
                                      <button
                                        key={tag}
                                        type="button"
                                        onClick={() =>
                                          setSelectedTag((prev) =>
                                            prev === tag ? null : tag
                                          )
                                        }
                                        className="px-1.5 py-0.5 rounded bg-[var(--auth-soft-hover)] text-[var(--auth-accent)] hover:underline cursor-pointer"
                                      >
                                        #{tag}
                                      </button>
                                    ))}
                                  </div>
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Keyboard Shortcuts Footer */}
      <div className="pt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[var(--auth-ink)]/45">
        <button
          type="button"
          onClick={() => setShowShortcuts((p) => !p)}
          className="hover:text-[var(--auth-ink)] cursor-pointer"
        >
          ? shortcuts
        </button>
        {showShortcuts && (
          <div className="flex flex-wrap items-center gap-3">
            <span>`/` search</span>
            <span>`n` new todo</span>
            <span>`esc` cancel / close</span>
          </div>
        )}
      </div>

      {/* Undo Toast */}
      {undoTodo && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-2.5 border border-[var(--auth-border)] bg-[var(--auth-card)] text-[var(--auth-ink)] rounded-md shadow-[4px_4px_0px_0px_var(--auth-shadow)] font-mono text-xs">
          <span className="truncate max-w-48">Deleted &ldquo;{undoTodo.title}&rdquo;</span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="inline-flex items-center gap-1 px-2 py-0.5 bg-[var(--auth-ink)] text-[var(--auth-on-ink)] rounded uppercase text-[10px] tracking-wider cursor-pointer"
          >
            <FiRotateCcw className="w-3 h-3" />
            <span>Undo</span>
          </button>
        </div>
      )}
    </div>
  );
}
