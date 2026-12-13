"use client";

import { useSyncExternalStore } from "react";
import { wheelToThemeVars } from "./ColorWheelPicker";
import {
  getServerThemeSnapshot,
  loadThemeFromBrowser,
  subscribeToBrowserTheme,
} from "@/lib/theme";

export function AuthThemeShell({ children }: { children: React.ReactNode }) {
  const color = useSyncExternalStore(
    (onStoreChange) => subscribeToBrowserTheme(() => onStoreChange()),
    loadThemeFromBrowser,
    getServerThemeSnapshot
  );

  return (
    <div
      id="workspace-theme-shell"
      suppressHydrationWarning
      className="min-h-screen flex items-center justify-center p-4 transition-colors duration-150"
      style={{
        ...wheelToThemeVars(color),
        backgroundColor: "var(--auth-bg)",
        color: "var(--auth-ink)",
        backgroundImage:
          "linear-gradient(to right, var(--auth-grid) 1px, transparent 1px), linear-gradient(to bottom, var(--auth-grid) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      {children}
    </div>
  );
}
