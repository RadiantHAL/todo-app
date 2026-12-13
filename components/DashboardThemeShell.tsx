"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  FiChevronDown,
  FiChevronUp,
  FiGrid,
  FiLogOut,
  FiSettings,
  FiUser,
} from "react-icons/fi";
import { useAppDispatch } from "@/lib/store/hook";
import { clearUser } from "@/lib/store/features/authSlice";
import { wheelToThemeVars } from "./ColorWheelPicker";
import {
  getServerThemeSnapshot,
  loadThemeFromBrowser,
  setActiveThemeEmail,
  subscribeToBrowserTheme,
} from "@/lib/theme";

interface DropdownUser {
  name: string;
  email: string;
  image?: string | null;
  isExpired?: boolean;
}

export function DashboardThemeShell({
  children,
  user,
}: {
  children: React.ReactNode;
  user: DropdownUser;
}) {
  const dispatch = useAppDispatch();
  const pathname = usePathname();
  const menuRef = useRef<HTMLDivElement>(null);

  const color = useSyncExternalStore(
    (onStoreChange) => subscribeToBrowserTheme(() => onStoreChange()),
    loadThemeFromBrowser,
    getServerThemeSnapshot
  );
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const open = openForPath === pathname;

  // Auto-logout if the session token is expired, or sync active user's email theme
  useEffect(() => {
    if (user.isExpired) {
      dispatch(clearUser());
      signOut({ redirectTo: "/login" });
      return;
    }
    if (user.email) {
      setActiveThemeEmail(user.email);
    }
  }, [user.isExpired, user.email, dispatch]);

  // Close dropdown when clicking outside or pressing Escape
  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenForPath(null);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenForPath(null);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  async function handleLogout() {
    dispatch(clearUser());
    await signOut({ redirectTo: "/login" });
  }

  // Default avatar: first letter of name
  const firstLetter = (user.name || user.email || "U").trim().charAt(0).toUpperCase();

  return (
    <div
      id="workspace-theme-shell"
      suppressHydrationWarning
      className="min-h-screen flex flex-col transition-colors duration-150"
      style={{
        ...wheelToThemeVars(color),
        backgroundColor: "var(--auth-bg)",
        color: "var(--auth-ink)",
        backgroundImage:
          "linear-gradient(to right, var(--auth-grid) 1px, transparent 1px), linear-gradient(to bottom, var(--auth-grid) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      {/* Top Bar */}
      <header className="relative z-40 w-full border-b border-[var(--auth-border-soft)] bg-[var(--auth-card)]/90 backdrop-blur-xs">
        <div className="max-w-4xl mx-auto px-4 py-2.5 flex items-center justify-between">
          <Link
            href="/dashboard"
            className="font-mono text-xs uppercase tracking-widest text-[var(--auth-accent)] hover:text-[var(--auth-ink)] transition-colors"
          >
            workspace / tasks
          </Link>

          {/* Profile Dropdown Trigger */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() =>
                setOpenForPath((prev) => (prev === pathname ? null : pathname))
              }
              aria-expanded={open}
              aria-haspopup="menu"
              className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 border border-[var(--auth-border)] bg-[var(--auth-surface)] hover:bg-[var(--auth-soft-hover)] rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--auth-accent)]"
            >
              {user.image ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={user.image}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded object-cover"
                />
              ) : (
                <span className="w-6 h-6 rounded bg-[var(--auth-ink)] text-[var(--auth-on-ink)] flex items-center justify-center font-mono text-xs font-medium">
                  {firstLetter}
                </span>
              )}
              <span className="text-xs font-medium text-[var(--auth-ink)] hidden sm:inline">
                {user.name}
              </span>
              <span className="text-[var(--auth-ink)]/60">
                {open ? <FiChevronUp className="w-3.5 h-3.5" /> : <FiChevronDown className="w-3.5 h-3.5" />}
              </span>
            </button>

            {/* Dropdown Menu */}
            {open && (
              <div className="absolute right-0 mt-2 w-64 border border-[var(--auth-border)] bg-[var(--auth-card)] rounded-md p-4 shadow-[4px_4px_0px_0px_var(--auth-shadow)] z-50 space-y-4">
                {/* User Info */}
                <div className="border-b border-[var(--auth-border-soft)] pb-3">
                  <p className="text-sm font-semibold truncate text-[var(--auth-ink)]">
                    {user.name}
                  </p>
                  <p className="font-mono text-[11px] truncate text-[var(--auth-ink)]/55">
                    {user.email}
                  </p>
                </div>

                {/* Navigation Links */}
                <div className="flex flex-col gap-1 font-mono text-xs">
                  <Link
                    href="/dashboard"
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded hover:bg-[var(--auth-soft-hover)] text-[var(--auth-ink)] transition-colors"
                  >
                    <FiGrid className="w-3.5 h-3.5 text-[var(--auth-accent)]" />
                    <span>Dashboard</span>
                  </Link>
                  <Link
                    href="/profile"
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded hover:bg-[var(--auth-soft-hover)] text-[var(--auth-ink)] transition-colors"
                  >
                    <FiUser className="w-3.5 h-3.5 text-[var(--auth-accent)]" />
                    <span>Profile</span>
                  </Link>
                  <Link
                    href="/settings"
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded hover:bg-[var(--auth-soft-hover)] text-[var(--auth-ink)] transition-colors"
                  >
                    <FiSettings className="w-3.5 h-3.5 text-[var(--auth-accent)]" />
                    <span>Settings</span>
                  </Link>
                </div>

                {/* Sign Out */}
                <div className="border-t border-[var(--auth-border-soft)] pt-3">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center justify-between px-3 py-2 border border-[var(--auth-border)] bg-[var(--auth-surface)] hover:bg-[var(--auth-soft-hover)] rounded-md font-mono text-xs text-[var(--auth-ink)] transition-colors cursor-pointer"
                  >
                    <span>Sign out</span>
                    <FiLogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  );
}