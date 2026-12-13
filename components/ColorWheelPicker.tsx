"use client";

import { useRef, type CSSProperties } from "react";
import { FiMoon, FiRotateCcw, FiSun } from "react-icons/fi";

export const THEME_STORAGE_KEY = "workspace-wheel-color";
export const THEME_CHANGE_EVENT = "workspace-theme-change";

export interface WheelColor {
  h: number; // 0 - 360
  s: number; // 0 - 100
  b: number; // 0 - 100 (brightness/intensity)
  mode?: "light" | "dark";
}

export const DEFAULT_INK_COLOR: WheelColor = { h: 240, s: 4, b: 10, mode: "light" };

export function wheelToThemeVars({ h, s, b, mode = "light" }: WheelColor): CSSProperties {
  // When saturation is very low, keep neutral Ink palette
  const sat = s < 6 ? 0 : s;

  if (mode === "dark") {
    const accentLightness = Math.max(58, Math.min(78, Math.round(b * 0.78)));
    return {
      "--auth-bg": sat === 0 ? "#121215" : `hsl(${h}, ${Math.min(sat, 26)}%, 10%)`,
      "--auth-grid": `hsla(${h}, ${sat}%, 85%, 0.06)`,
      "--auth-card": sat === 0 ? "#18181b" : `hsl(${h}, ${Math.min(sat, 22)}%, 14%)`,
      "--auth-surface": sat === 0 ? "#222226" : `hsl(${h}, ${Math.min(sat, 20)}%, 18%)`,
      "--auth-ink": sat === 0 ? "#f4f4f5" : `hsl(${h}, ${Math.min(sat, 30)}%, 92%)`,
      "--auth-ink-hover": sat === 0 ? "#e4e4e7" : `hsl(${h}, ${Math.min(sat, 30)}%, 84%)`,
      "--auth-on-ink": "#121215",
      "--auth-accent": sat === 0 ? "#a1a1aa" : `hsl(${h}, ${Math.min(sat, 75)}%, ${accentLightness}%)`,
      "--auth-border": `hsla(${h}, ${sat}%, 88%, 0.22)`,
      "--auth-border-soft": `hsla(${h}, ${sat}%, 88%, 0.12)`,
      "--auth-shadow": "rgba(0, 0, 0, 0.45)",
      "--auth-soft-hover": sat === 0 ? "#27272a" : `hsl(${h}, ${Math.min(sat, 25)}%, 20%)`,
    } as CSSProperties;
  }

  const inkLightness = Math.max(8, Math.min(26, Math.round(b * 0.28)));
  const accentLightness = Math.max(25, Math.min(50, Math.round(b * 0.5)));

  return {
    "--auth-bg": sat === 0 ? "#F4F4F5" : `hsl(${h}, ${Math.min(sat, 38)}%, 95%)`,
    "--auth-grid": `hsla(${h}, ${sat}%, ${inkLightness}%, 0.06)`,
    "--auth-card": "#FAFAF9",
    "--auth-surface": "#FFFFFF",
    "--auth-ink": `hsl(${h}, ${sat}%, ${inkLightness}%)`,
    "--auth-ink-hover": `hsl(${h}, ${sat}%, ${Math.min(inkLightness + 8, 35)}%)`,
    "--auth-on-ink": "#FFFFFF",
    "--auth-accent": `hsl(${h}, ${sat}%, ${accentLightness}%)`,
    "--auth-border": `hsla(${h}, ${sat}%, ${inkLightness}%, 0.22)`,
    "--auth-border-soft": `hsla(${h}, ${sat}%, ${inkLightness}%, 0.12)`,
    "--auth-shadow": `hsla(${h}, ${sat}%, ${inkLightness}%, 0.12)`,
    "--auth-soft-hover": sat === 0 ? "#f4f4f5" : `hsl(${h}, ${Math.min(sat, 45)}%, 91%)`,
  } as CSSProperties;
}

export function ColorWheelPicker({
  value,
  onChange,
  onReset,
}: {
  value: WheelColor;
  onChange: (next: WheelColor) => void;
  onReset: () => void;
}) {
  const wheelRef = useRef<HTMLDivElement>(null);

  function pickFromPointer(clientX: number, clientY: number) {
    const el = wheelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const radius = rect.width / 2;
    const dx = clientX - (rect.left + radius);
    const dy = clientY - (rect.top + radius);

    const dist = Math.min(Math.hypot(dx, dy), radius);
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    const h = Math.round((angle + 360) % 360);
    const s = Math.round((dist / radius) * 100);

    onChange({ ...value, h, s });
  }

  // Convert (h, s) back to (x%, y%) for the ring indicator
  const rad = ((value.h - 90) * Math.PI) / 180;
  const r = (value.s / 100) * 50;
  const handleX = 50 + r * Math.cos(rad);
  const handleY = 50 + r * Math.sin(rad);

  const isDark = (value.mode ?? "light") === "dark";

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--auth-ink)]/55">
          theme color
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChange({ ...value, mode: isDark ? "light" : "dark" })}
            className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 border border-[var(--auth-border)] rounded text-[var(--auth-ink)] hover:bg-[var(--auth-soft-hover)] cursor-pointer"
          >
            {isDark ? <FiSun className="w-3 h-3" /> : <FiMoon className="w-3 h-3" />}
            <span>{isDark ? "light" : "dark"}</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--auth-accent)] hover:underline cursor-pointer"
          >
            <FiRotateCcw className="w-3 h-3" />
            <span>reset</span>
          </button>
        </div>
      </div>

      {/* Circular Hue / Saturation Wheel */}
      <div
        ref={wheelRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pickFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1) pickFromPointer(e.clientX, e.clientY);
        }}
        className="relative w-44 h-44 mx-auto rounded-full cursor-crosshair select-none touch-none border border-[var(--auth-border)]"
        style={{
          background:
            "radial-gradient(circle, #ffffff 0%, transparent 72%), conic-gradient(from 0deg, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)",
        }}
      >
        {/* Picker Ring */}
        <span
          className="absolute w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-zinc-700 bg-white/30 shadow-xs pointer-events-none"
          style={{ left: `${handleX}%`, top: `${handleY}%` }}
        />
      </div>

      {/* Brightness / Intensity Slider */}
      <div className="space-y-1">
        <div
          className="relative h-5 rounded-full border border-[var(--auth-border)] overflow-hidden"
          style={{
            background: `linear-gradient(to right, #09090b, hsl(${value.h}, ${value.s}%, 55%))`,
          }}
        >
          <input
            type="range"
            min={10}
            max={100}
            value={value.b}
            onChange={(e) => onChange({ ...value, b: Number(e.target.value) })}
            aria-label="Color brightness"
            className="w-full h-full opacity-0 cursor-pointer"
          />
          <span
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full border-2 border-white bg-zinc-900/60 pointer-events-none"
            style={{ left: `${((value.b - 10) / 90) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}