"use client";

import { useEffect, useState } from "react";
import { useSettings } from "./SettingsProvider";

export interface ThemeColors {
  bg: string;
  panel: string;
  fg: string;
  sub: string;
  main: string;
  err: string;
}

const FALLBACK: ThemeColors = { bg: "#1f2228", panel: "#2a2e36", fg: "#e8e6e3", sub: "#6e7681", main: "#e2b714", err: "#f87171" };

export function readThemeColors(): ThemeColors {
  if (typeof window === "undefined") return FALLBACK;
  const s = getComputedStyle(document.documentElement);
  const get = (n: string, f: string) => s.getPropertyValue(n).trim() || f;
  return {
    bg: get("--bg", FALLBACK.bg),
    panel: get("--panel", FALLBACK.panel),
    fg: get("--fg", FALLBACK.fg),
    sub: get("--sub", FALLBACK.sub),
    main: get("--main", FALLBACK.main),
    err: get("--err", FALLBACK.err),
  };
}

export function useThemeColors(): ThemeColors {
  const { settings } = useSettings();
  const [colors, setColors] = useState<ThemeColors>(FALLBACK);
  useEffect(() => {
    setColors(readThemeColors());
  }, [settings.theme]);
  return colors;
}
