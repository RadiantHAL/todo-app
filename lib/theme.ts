import type { CSSProperties } from "react";
import {
  DEFAULT_INK_COLOR,
  THEME_CHANGE_EVENT,
  THEME_STORAGE_KEY,
  type WheelColor,
} from "@/components/ColorWheelPicker";

const ACTIVE_EMAIL_KEY = "workspace-active-theme-email";

function getEmailThemeKey(email?: string | null): string | null {
  const normalized = email?.trim().toLowerCase();
  return normalized ? `${THEME_STORAGE_KEY}:${normalized}` : null;
}

export function setActiveThemeEmail(email: string | null): void {
  if (typeof window === "undefined") return;
  try {
    const normalized = email?.trim().toLowerCase();
    if (normalized) {
      localStorage.setItem(ACTIVE_EMAIL_KEY, normalized);
    } else {
      localStorage.removeItem(ACTIVE_EMAIL_KEY);
    }
    window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT));
  } catch {
    // ignore storage errors
  }
}

let cachedThemeLookupKey: string | undefined;
let cachedThemeRaw: string | null | undefined;
let cachedThemeValue: WheelColor = DEFAULT_INK_COLOR;

export function loadThemeFromBrowser(email?: string | null): WheelColor {
  if (typeof window === "undefined") return DEFAULT_INK_COLOR;
  try {
    const targetEmail = email ?? localStorage.getItem(ACTIVE_EMAIL_KEY);
    const emailKey = getEmailThemeKey(targetEmail);
    const lookupKey = emailKey ?? THEME_STORAGE_KEY;

    const saved =
      (emailKey ? localStorage.getItem(emailKey) : null) ??
      localStorage.getItem(THEME_STORAGE_KEY);

    if (lookupKey === cachedThemeLookupKey && saved === cachedThemeRaw) {
      return cachedThemeValue;
    }

    cachedThemeLookupKey = lookupKey;
    cachedThemeRaw = saved;
    cachedThemeValue = saved
      ? { ...DEFAULT_INK_COLOR, ...JSON.parse(saved) }
      : DEFAULT_INK_COLOR;
    return cachedThemeValue;
  } catch {
    return DEFAULT_INK_COLOR;
  }
}

export function getServerThemeSnapshot(): WheelColor {
  return DEFAULT_INK_COLOR;
}

export function saveThemeInBrowser(
  color: WheelColor,
  email?: string | null
): void {
  if (typeof window === "undefined") return;
  try {
    const payload = JSON.stringify(color);
    localStorage.setItem(THEME_STORAGE_KEY, payload);

    const targetEmail = email ?? localStorage.getItem(ACTIVE_EMAIL_KEY);
    const emailKey = getEmailThemeKey(targetEmail);
    if (emailKey) {
      localStorage.setItem(emailKey, payload);
    }

    window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT, { detail: color }));
  } catch {
    // ignore storage quota errors
  }
}

export function resetThemeInBrowser(email?: string | null): WheelColor {
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(THEME_STORAGE_KEY);
      const targetEmail = email ?? localStorage.getItem(ACTIVE_EMAIL_KEY);
      const emailKey = getEmailThemeKey(targetEmail);
      if (emailKey) {
        localStorage.removeItem(emailKey);
      }
      window.dispatchEvent(
        new CustomEvent(THEME_CHANGE_EVENT, { detail: DEFAULT_INK_COLOR })
      );
    } catch {
      // ignore storage errors
    }
  }
  return DEFAULT_INK_COLOR;
}

export function subscribeToBrowserTheme(
  onChange: (color: WheelColor) => void
): () => void {
  if (typeof window === "undefined") return () => {};

  function handleCustom(e: Event) {
    const detail = (e as CustomEvent<WheelColor | undefined>).detail;
    if (detail) {
      onChange({ ...DEFAULT_INK_COLOR, ...detail });
    } else {
      onChange(loadThemeFromBrowser());
    }
  }

  function handleStorage(e: StorageEvent) {
    if (
      e.key === THEME_STORAGE_KEY ||
      e.key === ACTIVE_EMAIL_KEY ||
      e.key?.startsWith(`${THEME_STORAGE_KEY}:`)
    ) {
      onChange(loadThemeFromBrowser());
    }
  }

  window.addEventListener(THEME_CHANGE_EVENT, handleCustom);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, handleCustom);
    window.removeEventListener("storage", handleStorage);
  };
}

export const THEMES = {
  ink: {
    label: "Ink",
    dot: "#18181b",
    vars: {
      "--auth-bg": "#F4F4F5",
      "--auth-grid": "rgba(24, 24, 27, 0.06)",
      "--auth-card": "#FFFFFF",
      "--auth-ink": "#18181b",
      "--auth-ink-hover": "#27272a",
      "--auth-accent": "#52525b",
      "--auth-border": "rgba(24, 24, 27, 0.22)",
      "--auth-border-soft": "rgba(24, 24, 27, 0.12)",
      "--auth-shadow": "rgba(24, 24, 27, 0.1)",
      "--auth-soft-hover": "#f4f4f5",
    },
  },
  emerald: {
    label: "Emerald",
    dot: "#047857",
    vars: {
      "--auth-bg": "#EEF5F0",
      "--auth-grid": "rgba(2, 44, 34, 0.06)",
      "--auth-card": "#FAFAF9",
      "--auth-ink": "#022c22",
      "--auth-ink-hover": "#064e3b",
      "--auth-accent": "#047857",
      "--auth-border": "rgba(2, 44, 34, 0.22)",
      "--auth-border-soft": "rgba(2, 44, 34, 0.12)",
      "--auth-shadow": "rgba(6, 78, 59, 0.12)",
      "--auth-soft-hover": "#ecfdf5",
    },
  },
  blue: {
    label: "Blue",
    dot: "#1d4ed8",
    vars: {
      "--auth-bg": "#EEF3FA",
      "--auth-grid": "rgba(23, 37, 84, 0.06)",
      "--auth-card": "#FAFAF9",
      "--auth-ink": "#172554",
      "--auth-ink-hover": "#1e3a8a",
      "--auth-accent": "#1d4ed8",
      "--auth-border": "rgba(23, 37, 84, 0.22)",
      "--auth-border-soft": "rgba(23, 37, 84, 0.12)",
      "--auth-shadow": "rgba(30, 58, 138, 0.12)",
      "--auth-soft-hover": "#eff6ff",
    },
  },
  red: {
    label: "Red",
    dot: "#b91c1c",
    vars: {
      "--auth-bg": "#FAF0F0",
      "--auth-grid": "rgba(69, 10, 10, 0.06)",
      "--auth-card": "#FAFAF9",
      "--auth-ink": "#450a0a",
      "--auth-ink-hover": "#7f1d1d",
      "--auth-accent": "#b91c1c",
      "--auth-border": "rgba(69, 10, 10, 0.22)",
      "--auth-border-soft": "rgba(69, 10, 10, 0.12)",
      "--auth-shadow": "rgba(127, 29, 29, 0.12)",
      "--auth-soft-hover": "#fef2f2",
    },
  },
  amber: {
    label: "Amber",
    dot: "#b45309",
    vars: {
      "--auth-bg": "#FAF5EC",
      "--auth-grid": "rgba(69, 26, 3, 0.06)",
      "--auth-card": "#FAFAF9",
      "--auth-ink": "#451a03",
      "--auth-ink-hover": "#78350f",
      "--auth-accent": "#b45309",
      "--auth-border": "rgba(69, 26, 3, 0.22)",
      "--auth-border-soft": "rgba(69, 26, 3, 0.12)",
      "--auth-shadow": "rgba(120, 53, 15, 0.12)",
      "--auth-soft-hover": "#fffbeb",
    },
  },
  violet: {
    label: "Violet",
    dot: "#6d28d9",
    vars: {
      "--auth-bg": "#F4F1FA",
      "--auth-grid": "rgba(46, 16, 101, 0.06)",
      "--auth-card": "#FAFAF9",
      "--auth-ink": "#2e1065",
      "--auth-ink-hover": "#4c1d95",
      "--auth-accent": "#6d28d9",
      "--auth-border": "rgba(46, 16, 101, 0.22)",
      "--auth-border-soft": "rgba(46, 16, 101, 0.12)",
      "--auth-shadow": "rgba(76, 29, 149, 0.12)",
      "--auth-soft-hover": "#f5f3ff",
    },
  },
} as const;

export type ThemeKey = keyof typeof THEMES;
export const themeStyle = (key: ThemeKey) => THEMES[key].vars as CSSProperties;
