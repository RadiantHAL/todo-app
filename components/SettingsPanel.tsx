"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useAppDispatch } from "@/lib/store/hook";
import { clearUser } from "@/lib/store/features/authSlice";
import { apiFetch } from "@/lib/apiFetch";
import {
  FiArrowLeft,
  FiCheck,
  FiDownload,
  FiEye,
  FiEyeOff,
  FiLogOut,
  FiMaximize2,
  FiTrash2,
  FiUpload,
} from "react-icons/fi";
import {
  getServerTodoPreferences,
  loadTodoPreferences,
  saveTodoPreferences,
  subscribeToTodoPreferences,
  type DefaultFilter,
  type DefaultPriority,
  type DefaultSort,
  type TodoPreferences,
} from "@/lib/preferences";
import { ColorWheelPicker, type WheelColor } from "./ColorWheelPicker";
import {
  getServerThemeSnapshot,
  loadThemeFromBrowser,
  resetThemeInBrowser,
  saveThemeInBrowser,
  subscribeToBrowserTheme,
} from "@/lib/theme";

interface ExportBox {
  id: number;
  name: string;
  items: {
    id: number;
    title: string;
    description: string;
    priority: string;
    status: string;
    completed: boolean;
    dueDate: string | null;
    tags: string[];
  }[];
}

function escapeCsvCell(value: string) {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function SettingsPanel({ hasPassword }: { hasPassword: boolean }) {
  const dispatch = useAppDispatch();

  const color = useSyncExternalStore(
    (onStoreChange) => subscribeToBrowserTheme(() => onStoreChange()),
    loadThemeFromBrowser,
    getServerThemeSnapshot
  );
  const prefs = useSyncExternalStore(
    subscribeToTodoPreferences,
    loadTodoPreferences,
    getServerTodoPreferences
  );
  const [prefsSaved, setPrefsSaved] = useState(false);

  const [cleanupMsg, setCleanupMsg] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [clearingCompleted, setClearingCompleted] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  function updateColor(next: WheelColor) {
    saveThemeInBrowser(next);
  }

  function resetColor() {
    resetThemeInBrowser();
  }

  function updatePrefs(patch: Partial<TodoPreferences>) {
    const next = { ...prefs, ...patch };
    saveTodoPreferences(next);
    setPrefsSaved(true);
    setTimeout(() => setPrefsSaved(false), 1800);
  }

  async function handleExport(format: "json" | "csv") {
    if (exporting) return;
    setExporting(true);
    setCleanupMsg(null);
    try {
      const res = await apiFetch("/api/todos");
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !Array.isArray(data.boxes)) {
        setCleanupMsg("Failed to export todos");
        return;
      }
      const boxes: ExportBox[] = data.boxes;
      const dateStr = new Date().toISOString().slice(0, 10);

      if (format === "json") {
        triggerDownload(
          `todos-${dateStr}.json`,
          JSON.stringify(boxes, null, 2),
          "application/json"
        );
      } else {
        const header = [
          "List",
          "Title",
          "Description",
          "Priority",
          "Status",
          "Completed",
          "DueDate",
          "Tags",
        ].join(",");
        const rows = boxes.flatMap((box) =>
          box.items.map((item) =>
            [
              escapeCsvCell(box.name),
              escapeCsvCell(item.title),
              escapeCsvCell(item.description ?? ""),
              escapeCsvCell(item.priority),
              escapeCsvCell(item.status),
              String(item.completed),
              escapeCsvCell(item.dueDate ?? ""),
              escapeCsvCell((item.tags ?? []).join(";")),
            ].join(",")
          )
        );
        triggerDownload(
          `todos-${dateStr}.csv`,
          [header, ...rows].join("\n"),
          "text/csv;charset=utf-8"
        );
      }
      setCleanupMsg(`Exported ${format.toUpperCase()} backup`);
    } catch {
      setCleanupMsg("Network error while exporting");
    } finally {
      setExporting(false);
    }
  }

  async function handleClearAllCompleted() {
    if (clearingCompleted) return;
    setClearingCompleted(true);
    setCleanupMsg(null);
    try {
      const res = await apiFetch("/api/todos");
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !Array.isArray(data.boxes)) {
        setCleanupMsg("Failed to load tasks");
        return;
      }
      const completedIds: number[] = (data.boxes as ExportBox[]).flatMap((b) =>
        b.items.filter((i) => i.completed).map((i) => i.id)
      );
      if (completedIds.length === 0) {
        setCleanupMsg("No completed tasks to clear");
        return;
      }
      await Promise.all(
        completedIds.map((id) => apiFetch(`/api/todos/${id}`, { method: "DELETE" }))
      );
      setCleanupMsg(`Cleared ${completedIds.length} completed task(s)`);
    } catch {
      setCleanupMsg("Network error while clearing tasks");
    } finally {
      setClearingCompleted(false);
    }
  }

  function handleExpandAllBoxes() {
    localStorage.removeItem("workspace-collapsed-boxes");
    setCleanupMsg("All lists expanded");
  }

  async function handleImportJson(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || importing) return;

    setImporting(true);
    setCleanupMsg(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        setCleanupMsg("Invalid JSON format: expected an array of lists");
        return;
      }

      let importedBoxes = 0;
      let importedTasks = 0;

      for (const box of parsed as Partial<ExportBox>[]) {
        const boxName = typeof box?.name === "string" ? box.name.trim() : "";
        if (!boxName) continue;

        const boxRes = await apiFetch("/api/lists", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: boxName }),
        });
        const boxData = await boxRes.json().catch(() => ({}));
        if (!boxRes.ok || !boxData.box?.id) continue;

        importedBoxes += 1;
        const rawItems = Array.isArray(box.items) ? box.items : [];
        const validItems = rawItems
          .filter((item) => typeof item?.title === "string" && item.title.trim())
          .slice(0, 50)
          .map((item) => ({
            todoId: Number(boxData.box.id),
            title: item.title.trim(),
            description: typeof item.description === "string" ? item.description : "",
            priority:
              item.priority === "low" || item.priority === "high"
                ? item.priority
                : "medium",
            status:
              item.status === "completed" || item.status === "in_progress"
                ? item.status
                : item.completed
                  ? "completed"
                  : "pending",
            dueDate: typeof item.dueDate === "string" ? item.dueDate : null,
            tags: Array.isArray(item.tags)
              ? item.tags.filter((t): t is string => typeof t === "string" && Boolean(t.trim()))
              : [],
          }));

        if (validItems.length > 0) {
          const todoRes = await apiFetch("/api/todos", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items: validItems }),
          });
          if (todoRes.ok) {
            importedTasks += validItems.length;
          }
        }
      }

      setCleanupMsg(`Imported ${importedBoxes} list(s) and ${importedTasks} task(s)`);
    } catch {
      setCleanupMsg("Failed to parse JSON backup file");
    } finally {
      setImporting(false);
    }
  }

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function onChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    setMessage(null);
    try {
      const res = await apiFetch("/api/user/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage({ type: "err", text: data.error || "Failed to update password" });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setMessage({ type: "ok", text: "Password updated successfully" });
    } catch {
      setMessage({ type: "err", text: "Network error" });
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    dispatch(clearUser());
    await signOut({ redirectTo: "/login" });
  }

  async function onDeleteAccount() {
    if (deleting) return;
    setDeleting(true);
    try {
      const res = await apiFetch("/api/user/profile", { method: "DELETE" });
      if (res.ok) {
        dispatch(clearUser());
        await signOut({ redirectTo: "/login" });
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="flex items-end justify-between border-b border-[var(--auth-border-soft)] pb-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--auth-accent)]">
            account / settings
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--auth-ink)] mt-1">
            Settings
          </h1>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 font-mono text-xs px-3 py-1.5 border border-[var(--auth-border)] bg-[var(--auth-surface)] hover:bg-[var(--auth-soft-hover)] rounded-md"
        >
          <FiArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Todos</span>
        </Link>
      </div>

      {/* Appearance / Theme Section */}
      <div className="border border-[var(--auth-border)] bg-[var(--auth-card)] rounded-md p-5 shadow-[4px_4px_0px_0px_var(--auth-shadow)] space-y-4">
        <h2 className="font-mono text-xs uppercase tracking-widest text-[var(--auth-ink)] font-semibold">
          Appearance / Theme
        </h2>
        <ColorWheelPicker
          value={color}
          onChange={updateColor}
          onReset={resetColor}
        />
      </div>

      {/* Default Todo Preferences */}
      <div className="border border-[var(--auth-border)] bg-[var(--auth-card)] rounded-md p-5 shadow-[4px_4px_0px_0px_var(--auth-shadow)] space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-xs uppercase tracking-widest text-[var(--auth-ink)] font-semibold">
            Todo Defaults
          </h2>
          {prefsSaved && (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
              <FiCheck className="w-3 h-3" />
              <span>saved</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--auth-ink)]/60 mb-1">
              Default Priority
            </label>
            <select
              value={prefs.defaultPriority}
              onChange={(e) =>
                updatePrefs({ defaultPriority: e.target.value as DefaultPriority })
              }
              className="w-full px-2.5 py-1.5 font-mono text-xs bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded-md cursor-pointer"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--auth-ink)]/60 mb-1">
              Default Filter
            </label>
            <select
              value={prefs.defaultFilter}
              onChange={(e) =>
                updatePrefs({ defaultFilter: e.target.value as DefaultFilter })
              }
              className="w-full px-2.5 py-1.5 font-mono text-xs bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded-md cursor-pointer"
            >
              <option value="all">All</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--auth-ink)]/60 mb-1">
              Default Sort
            </label>
            <select
              value={prefs.defaultSort}
              onChange={(e) =>
                updatePrefs({ defaultSort: e.target.value as DefaultSort })
              }
              className="w-full px-2.5 py-1.5 font-mono text-xs bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded-md cursor-pointer"
            >
              <option value="newest">Newest</option>
              <option value="priority">Priority</option>
              <option value="dueDate">Due Date</option>
            </select>
          </div>
        </div>
      </div>

      {/* Data Export & Workspace Cleanup */}
      <div className="border border-[var(--auth-border)] bg-[var(--auth-card)] rounded-md p-5 shadow-[4px_4px_0px_0px_var(--auth-shadow)] space-y-4">
        <h2 className="font-mono text-xs uppercase tracking-widest text-[var(--auth-ink)] font-semibold">
          Data & Cleanup
        </h2>

        {cleanupMsg && (
          <p className="font-mono text-xs text-[var(--auth-accent)]">
            ✓ {cleanupMsg}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleExport("json")}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--auth-border)] bg-[var(--auth-surface)] hover:bg-[var(--auth-soft-hover)] font-mono text-xs text-[var(--auth-ink)] rounded-md cursor-pointer disabled:opacity-40"
          >
            <FiDownload className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport("csv")}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--auth-border)] bg-[var(--auth-surface)] hover:bg-[var(--auth-soft-hover)] font-mono text-xs text-[var(--auth-ink)] rounded-md cursor-pointer disabled:opacity-40"
          >
            <FiDownload className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportJson}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            disabled={importing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--auth-border)] bg-[var(--auth-surface)] hover:bg-[var(--auth-soft-hover)] font-mono text-xs text-[var(--auth-ink)] rounded-md cursor-pointer disabled:opacity-40"
          >
            <FiUpload className="w-3.5 h-3.5" />
            <span>{importing ? "Importing..." : "Import JSON"}</span>
          </button>
          <button
            type="button"
            onClick={handleClearAllCompleted}
            disabled={clearingCompleted}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--auth-border)] bg-[var(--auth-surface)] hover:bg-[var(--auth-soft-hover)] font-mono text-xs text-[var(--auth-ink)] rounded-md cursor-pointer disabled:opacity-40"
          >
            <FiTrash2 className="w-3.5 h-3.5" />
            <span>{clearingCompleted ? "Clearing..." : "Clear All Completed"}</span>
          </button>
          <button
            type="button"
            onClick={handleExpandAllBoxes}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--auth-border)] bg-[var(--auth-surface)] hover:bg-[var(--auth-soft-hover)] font-mono text-xs text-[var(--auth-ink)] rounded-md cursor-pointer"
          >
            <FiMaximize2 className="w-3.5 h-3.5" />
            <span>Expand All Lists</span>
          </button>
        </div>
      </div>

      {/* Password Section */}
      <div className="border border-[var(--auth-border)] bg-[var(--auth-card)] rounded-md p-5 shadow-[4px_4px_0px_0px_var(--auth-shadow)] space-y-4">
        <h2 className="font-mono text-xs uppercase tracking-widest text-[var(--auth-ink)] font-semibold">
          Security / Password
        </h2>

        {!hasPassword ? (
          <p className="font-mono text-xs text-[var(--auth-ink)]/60">
            Signed in with Google OAuth — password management is handled by Google.
          </p>
        ) : (
          <form onSubmit={onChangePassword} className="space-y-3">
            {message && (
              <div
                className={`px-3 py-2 rounded-md border font-mono text-xs ${
                  message.type === "ok"
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    : "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400"
                }`}
              >
                {message.type === "ok" ? "✓" : "!"} {message.text}
              </div>
            )}

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--auth-ink)]/60 mb-1">
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showCurrentPassword ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full pl-3 pr-10 py-2 text-sm bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded-md outline-none focus:border-[var(--auth-ink)]"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword((prev) => !prev)}
                  aria-label={showCurrentPassword ? "Hide current password" : "Show current password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--auth-ink)]/55 hover:text-[var(--auth-ink)] cursor-pointer"
                >
                  {showCurrentPassword ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--auth-ink)]/60 mb-1">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="min 8 characters"
                  className="w-full pl-3 pr-10 py-2 text-sm bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded-md outline-none focus:border-[var(--auth-ink)]"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--auth-ink)]/55 hover:text-[var(--auth-ink)] cursor-pointer"
                >
                  {showNewPassword ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving || !currentPassword || newPassword.length < 8}
                className="px-4 py-2 bg-[var(--auth-ink)] text-[var(--auth-on-ink)] font-mono text-xs uppercase tracking-wider rounded-md disabled:opacity-40 cursor-pointer"
              >
                {saving ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Session & Danger Zone */}
      <div className="border border-red-500/35 bg-[var(--auth-card)] rounded-md p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--auth-border-soft)] pb-3">
          <div>
            <h2 className="font-mono text-xs uppercase tracking-widest text-[var(--auth-ink)] font-semibold">
              Session
            </h2>
            <p className="text-xs text-[var(--auth-ink)]/60 mt-0.5">
              Sign out of your current session on this browser.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--auth-border)] bg-[var(--auth-surface)] hover:bg-[var(--auth-soft-hover)] font-mono text-xs text-[var(--auth-ink)] rounded-md cursor-pointer"
          >
            <span>Sign out</span>
            <FiLogOut className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-3">
          <h2 className="font-mono text-xs uppercase tracking-widest text-red-600 dark:text-red-400 font-semibold">
            Danger Zone
          </h2>
          <p className="text-xs text-[var(--auth-ink)]/65">
            Deleting your account permanently removes your profile, lists, and all tasks.
          </p>

          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onDeleteAccount}
                disabled={deleting}
                className="px-3 py-1.5 bg-red-600 text-white font-mono text-xs uppercase tracking-wider rounded-md cursor-pointer disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Confirm Delete Account"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-1.5 border border-[var(--auth-border)] font-mono text-xs rounded-md cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="px-3 py-1.5 border border-red-500/40 text-red-600 dark:text-red-400 hover:bg-red-500/10 font-mono text-xs uppercase tracking-wider rounded-md cursor-pointer"
            >
              Delete Account
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
