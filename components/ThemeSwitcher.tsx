"use client";

import { useSettings } from "./SettingsProvider";
import type { Settings } from "@/lib/storage";

export const THEMES: { value: Settings["theme"]; label: string }[] = [
  { value: "dark", label: "Koyu" },
  { value: "light", label: "Açık" },
  { value: "sepia", label: "Sepya" },
  { value: "contrast", label: "Yüksek kontrast" },
];

export function ThemeSwitcher({ id = "theme-select" }: { id?: string }) {
  const { settings, update } = useSettings();
  return (
    <label htmlFor={id} className="flex items-center gap-2 text-sm text-sub">
      <span className="sr-only sm:not-sr-only">Tema</span>
      <select
        id={id}
        value={settings.theme}
        onChange={(e) => update({ theme: e.target.value as Settings["theme"] })}
        className="rounded-md bg-panel px-2 py-1 text-fg"
      >
        {THEMES.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </select>
    </label>
  );
}
