"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FiArrowRight, FiPlus, FiX } from "react-icons/fi";
import { loadTodoPreferences } from "@/lib/preferences";
import { apiFetch } from "@/lib/apiFetch";
import type { BoxItem, TodoItem } from "@/lib/validations/todo";

const formSchema = z.object({
  todoId: z.string().min(1, "Create and select a list first"),
  title: z.string().trim().max(200),
  bulkText: z.string(),
  description: z.string().trim().max(1000),
  priority: z.enum(["low", "medium", "high"]),
  dueDate: z.string(),
  tagsText: z.string(),
});

type FormValues = z.infer<typeof formSchema>;

export function CreateTodoForm({
  boxes = [],
  onCreated,
  onBoxCreated,
}: {
  boxes?: BoxItem[];
  onCreated: (created: TodoItem[]) => void;
  onBoxCreated?: (box: BoxItem) => void;
}) {
  const [mode, setMode] = useState<"single" | "multiple">("single");
  const [expanded, setExpanded] = useState(false);
  const [creatingBox, setCreatingBox] = useState(false);
  const [newBoxName, setNewBoxName] = useState("");
  const [savingBox, setSavingBox] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    getValues,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      todoId: boxes[0] ? String(boxes[0].id) : "",
      title: "",
      bulkText: "",
      description: "",
      priority: "medium",
      dueDate: "",
      tagsText: "",
    },
  });

  // Apply user's default priority preference on mount
  useEffect(() => {
    const prefs = loadTodoPreferences();
    setValue("priority", prefs.defaultPriority);
  }, [setValue]);

  // Auto-select the first box only when no valid box is currently selected
  useEffect(() => {
    const currentId = getValues("todoId");
    const stillExists = boxes.some((b) => String(b.id) === currentId);
    if (!stillExists) {
      setValue("todoId", boxes[0] ? String(boxes[0].id) : "");
    }
  }, [boxes, getValues, setValue]);

  async function onSubmit(values: FormValues) {
    if (!values.todoId) {
      setError("title", { message: "Create a list first using + List (e.g. Office or Home)" });
      return;
    }

    const todoId = Number(values.todoId);
    const tags = values.tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    let payload: unknown;

    if (mode === "multiple") {
      const lines = values.bulkText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);

      if (lines.length === 0) {
        setError("title", { message: "Enter at least one task (one per line)" });
        return;
      }

      payload = {
        items: lines.map((line) => ({
          todoId,
          title: line,
          description: "",
          priority: values.priority,
          status: "pending",
          dueDate: values.dueDate || null,
          tags,
        })),
      };
    } else {
      if (!values.title.trim()) {
        setError("title", { message: "Title is required" });
        return;
      }

      payload = {
        todoId,
        title: values.title.trim(),
        description: values.description,
        priority: values.priority,
        status: "pending",
        dueDate: values.dueDate || null,
        tags,
      };
    }

    const res = await apiFetch("/api/todos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError("title", { message: data.error || "Failed to create todo" });
      return;
    }

    const boxName = boxes.find((b) => b.id === todoId)?.name ?? "";
    const createdItems: TodoItem[] = (data.todos ?? [data.todo]).map(
      (item: TodoItem) => ({ ...item, boxName })
    );

    onCreated(createdItems);
    reset({
      todoId: values.todoId,
      title: "",
      bulkText: "",
      description: "",
      priority: values.priority,
      dueDate: "",
      tagsText: "",
    });
    setExpanded(false);
  }

  async function handleCreateBox() {
    const trimmed = newBoxName.trim();
    if (!trimmed || savingBox) return;
    setSavingBox(true);
    try {
      const res = await apiFetch("/api/lists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.box) {
        const created: BoxItem = { id: data.box.id, name: data.box.name };
        onBoxCreated?.(created);
        setValue("todoId", String(created.id));
        setNewBoxName("");
        setCreatingBox(false);
      } else {
        setError("todoId", { message: data.error || "Failed to create list" });
      }
    } catch {
      setError("todoId", { message: "Network error while creating list" });
    } finally {
      setSavingBox(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="border border-[var(--auth-border)] bg-[var(--auth-card)] rounded-md p-3.5 shadow-[3px_3px_0px_0px_var(--auth-shadow)] space-y-3"
      noValidate
    >
      {/* Mode Switcher + Target Box Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--auth-border-soft)]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMode("single")}
            className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase tracking-wider cursor-pointer ${
              mode === "single"
                ? "bg-[var(--auth-ink)] text-[var(--auth-on-ink)]"
                : "text-[var(--auth-ink)]/60 hover:bg-[var(--auth-soft-hover)]"
            }`}
          >
            Todo (1)
          </button>
          <button
            type="button"
            onClick={() => setMode("multiple")}
            className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase tracking-wider cursor-pointer ${
              mode === "multiple"
                ? "bg-[var(--auth-ink)] text-[var(--auth-on-ink)]"
                : "text-[var(--auth-ink)]/60 hover:bg-[var(--auth-soft-hover)]"
            }`}
          >
            Todos (Multiple)
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {creatingBox ? (
            <>
              <input
                type="text"
                value={newBoxName}
                onChange={(e) => setNewBoxName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleCreateBox();
                  } else if (e.key === "Escape") {
                    setCreatingBox(false);
                    setNewBoxName("");
                  }
                }}
                placeholder="List name..."
                autoFocus
                className="w-28 px-2 py-0.5 text-xs font-mono bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded outline-none"
              />
              <button
                type="button"
                onClick={handleCreateBox}
                disabled={savingBox || !newBoxName.trim()}
                className="font-mono text-[10px] uppercase px-2 py-0.5 bg-[var(--auth-ink)] text-[var(--auth-on-ink)] rounded cursor-pointer disabled:opacity-40"
              >
                {savingBox ? "..." : "add"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCreatingBox(false);
                  setNewBoxName("");
                }}
                aria-label="Cancel new list"
                className="p-1 border border-[var(--auth-border)] rounded cursor-pointer"
              >
                <FiX className="w-3 h-3" />
              </button>
            </>
          ) : (
            <>
              <select
                {...register("todoId")}
                disabled={boxes.length === 0}
                className="font-mono text-[11px] uppercase px-2 py-0.5 border border-[var(--auth-border)] bg-[var(--auth-surface)] text-[var(--auth-ink)] rounded cursor-pointer disabled:opacity-50"
              >
                {boxes.length === 0 ? (
                  <option value="">No list yet</option>
                ) : (
                  boxes.map((b) => (
                    <option key={b.id} value={String(b.id)}>
                      {b.name}
                    </option>
                  ))
                )}
              </select>
              {onBoxCreated && (
                <button
                  type="button"
                  onClick={() => setCreatingBox(true)}
                  className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 border border-[var(--auth-border)] bg-[var(--auth-surface)] hover:bg-[var(--auth-soft-hover)] text-[var(--auth-ink)] rounded cursor-pointer"
                  title="Create a new list"
                >
                  <FiPlus className="w-3 h-3" />
                  <span>List</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Input Area */}
      {mode === "single" ? (
        <div className="flex items-center gap-2">
          <FiPlus className="w-3.5 h-3.5 text-[var(--auth-accent)] shrink-0" />
          <input
            id="new-todo-title"
            type="text"
            {...register("title")}
            placeholder="Write one todo and press Enter..."
            className="flex-1 bg-transparent text-sm text-[var(--auth-ink)] outline-none placeholder:text-[var(--auth-ink)]/40"
          />
          <button
            type="button"
            onClick={() => setExpanded((p) => !p)}
            className="font-mono text-[11px] px-2 py-1 border border-[var(--auth-border-soft)] rounded text-[var(--auth-ink)]/70 hover:bg-[var(--auth-soft-hover)] cursor-pointer"
          >
            {expanded ? "less" : "details"}
          </button>
          <button
            type="submit"
            disabled={isSubmitting || boxes.length === 0}
            className="font-mono text-[11px] uppercase tracking-wider px-3 py-1 bg-[var(--auth-ink)] text-[var(--auth-on-ink)] rounded disabled:opacity-40 cursor-pointer"
          >
            {isSubmitting ? "..." : "Add"}
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <textarea
            {...register("bulkText")}
            rows={4}
            placeholder={"Write one task per line:\nBuy groceries\nFinish report\nCall plumber"}
            className="w-full px-3 py-2 text-sm bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border-soft)] rounded outline-none focus:border-[var(--auth-ink)] placeholder:text-[var(--auth-ink)]/40"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting || boxes.length === 0}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider px-3 py-1.5 bg-[var(--auth-ink)] text-[var(--auth-on-ink)] rounded disabled:opacity-40 cursor-pointer"
            >
              <span>{isSubmitting ? "Adding..." : "Add All Todos"}</span>
              {!isSubmitting && <FiArrowRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      )}

      {/* Optional Details (Single Mode) */}
      {mode === "single" && expanded && (
        <div className="pt-2 border-t border-[var(--auth-border-soft)] grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <textarea
            {...register("description")}
            rows={2}
            placeholder="Description (optional)..."
            className="sm:col-span-3 px-2.5 py-1.5 text-xs bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border-soft)] rounded outline-none"
          />
          <select
            {...register("priority")}
            className="px-2.5 py-1.5 font-mono text-xs bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border-soft)] rounded"
          >
            <option value="low">Priority: Low</option>
            <option value="medium">Priority: Medium</option>
            <option value="high">Priority: High</option>
          </select>
          <input
            type="date"
            {...register("dueDate")}
            className="px-2.5 py-1.5 font-mono text-xs bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border-soft)] rounded"
          />
          <input
            type="text"
            {...register("tagsText")}
            placeholder="Tags: work, urgent"
            className="px-2.5 py-1.5 font-mono text-xs bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border-soft)] rounded outline-none"
          />
        </div>
      )}

      {(errors.title || errors.todoId) && (
        <p className="font-mono text-[11px] text-red-600">
          ! {errors.title?.message || errors.todoId?.message}
        </p>
      )}
    </form>
  );
}