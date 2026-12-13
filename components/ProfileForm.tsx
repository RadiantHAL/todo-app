"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FiArrowLeft, FiCheck } from "react-icons/fi";
import { apiFetch } from "@/lib/apiFetch";

export function ProfileForm({
  initialUsername,
  initialImage,
  email,
  authMethod,
  boxCount,
  todoCount,
  completedCount,
  inProgressCount,
  overdueCount,
  topTags,
}: {
  initialUsername: string;
  initialImage: string;
  email: string;
  authMethod: "Google OAuth" | "Email & Password";
  boxCount: number;
  todoCount: number;
  completedCount: number;
  inProgressCount: number;
  overdueCount: number;
  topTags: { tag: string; count: number }[];
}) {
  const router = useRouter();
  const [username, setUsername] = useState(initialUsername);
  const [image, setImage] = useState(initialImage);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const completionPct =
    todoCount > 0 ? Math.round((completedCount / todoCount) * 100) : 0;
  const firstLetter = (username || email || "U").trim().charAt(0).toUpperCase();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!username.trim() || saving) return;

    setSaving(true);
    setMessage(null);
    try {
      const res = await apiFetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          image: image.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage({ type: "err", text: data.error || "Failed to update profile" });
        return;
      }
      setUsername(data.user.username);
      setImage(data.user.image ?? "");
      setMessage({ type: "ok", text: "Profile updated" });
      router.refresh();
    } catch {
      setMessage({ type: "err", text: "Network error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="flex items-end justify-between border-b border-[var(--auth-border-soft)] pb-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--auth-accent)]">
            account / profile
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--auth-ink)] mt-1">
            Profile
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

      {/* Identity Card */}
      <div className="flex items-center justify-between gap-4 border border-[var(--auth-border)] bg-[var(--auth-card)] rounded-md p-4 shadow-[3px_3px_0px_0px_var(--auth-shadow)]">
        <div className="flex items-center gap-3.5 min-w-0">
          {image ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={image}
              alt={username}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-md object-cover border border-[var(--auth-border)] shrink-0"
            />
          ) : (
            <span className="w-12 h-12 rounded-md bg-[var(--auth-ink)] text-[var(--auth-on-ink)] flex items-center justify-center font-mono text-lg font-semibold shrink-0">
              {firstLetter}
            </span>
          )}
          <div className="min-w-0">
            <p className="text-base font-semibold text-[var(--auth-ink)] truncate">
              {username || "User"}
            </p>
            <p className="font-mono text-xs text-[var(--auth-ink)]/60 truncate">
              {email}
            </p>
          </div>
        </div>

        <span className="font-mono text-[10px] uppercase tracking-wider px-2.5 py-1 border border-[var(--auth-border-soft)] bg-[var(--auth-surface)] text-[var(--auth-accent)] rounded shrink-0">
          {authMethod}
        </span>
      </div>

      {/* Workspace Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {[
          { label: "Lists", value: boxCount },
          { label: "Total Tasks", value: todoCount },
          { label: "Completed", value: completedCount },
          { label: "Completion", value: `${completionPct}%` },
          { label: "In Progress", value: inProgressCount },
          { label: "Overdue", value: overdueCount },
        ].map((stat) => (
          <div
            key={stat.label}
            className="border border-[var(--auth-border)] bg-[var(--auth-card)] rounded-md p-3.5 shadow-[2px_2px_0px_0px_var(--auth-shadow)]"
          >
            <p className="font-mono text-[10px] uppercase tracking-widest text-[var(--auth-ink)]/55">
              {stat.label}
            </p>
            <p className="text-xl font-semibold text-[var(--auth-ink)] mt-1">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Top Tags */}
      {topTags.length > 0 && (
        <div className="border border-[var(--auth-border)] bg-[var(--auth-card)] rounded-md p-4 space-y-2.5">
          <p className="font-mono text-[10px] uppercase tracking-widest text-[var(--auth-ink)]/55">
            Top Tags
          </p>
          <div className="flex flex-wrap gap-1.5">
            {topTags.map(({ tag, count }) => (
              <span
                key={tag}
                className="font-mono text-[11px] px-2 py-0.5 rounded bg-[var(--auth-soft-hover)] text-[var(--auth-accent)] border border-[var(--auth-border-soft)]"
              >
                #{tag} ({count})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Profile Form */}
      <form
        onSubmit={onSubmit}
        className="border border-[var(--auth-border)] bg-[var(--auth-card)] rounded-md p-5 shadow-[4px_4px_0px_0px_var(--auth-shadow)] space-y-4"
      >
        {message && (
          <div
            className={`flex items-center gap-1.5 px-3 py-2 rounded-md border font-mono text-xs ${
              message.type === "ok"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                : "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400"
            }`}
          >
            {message.type === "ok" ? <FiCheck className="w-3.5 h-3.5 shrink-0" /> : <span>!</span>}
            <span>{message.text}</span>
          </div>
        )}

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--auth-ink)]/60 mb-1.5">
            Email
          </label>
          <input
            type="email"
            value={email}
            disabled
            className="w-full px-3 py-2 text-sm bg-[var(--auth-soft-hover)] border border-[var(--auth-border-soft)] rounded-md text-[var(--auth-ink)]/60 cursor-not-allowed"
          />
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--auth-ink)]/60 mb-1.5">
            Username
          </label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded-md outline-none focus:border-[var(--auth-ink)]"
          />
        </div>

        <div>
          <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--auth-ink)]/60 mb-1.5">
            Avatar URL (optional)
          </label>
          <input
            type="url"
            value={image}
            onChange={(e) => setImage(e.target.value)}
            placeholder="https://example.com/avatar.png"
            className="w-full px-3 py-2 text-sm bg-[var(--auth-surface)] text-[var(--auth-ink)] border border-[var(--auth-border)] rounded-md outline-none focus:border-[var(--auth-ink)] placeholder:text-[var(--auth-ink)]/35"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || !username.trim()}
            className="px-4 py-2 bg-[var(--auth-ink)] text-[var(--auth-on-ink)] font-mono text-xs uppercase tracking-wider rounded-md disabled:opacity-40 cursor-pointer"
          >
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </div>
      </form>
    </div>
  );
}
