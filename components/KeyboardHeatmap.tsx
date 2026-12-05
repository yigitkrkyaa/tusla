"use client";

import { trLower, trUpper } from "@/lib/turkish";
import type { Settings } from "@/lib/storage";

export const LAYOUTS: Record<Settings["keyboardLayout"], string[][]> = {
  q: [
    ["q", "w", "e", "r", "t", "y", "u", "ı", "o", "p", "ğ", "ü"],
    ["a", "s", "d", "f", "g", "h", "j", "k", "l", "ş", "i"],
    ["z", "x", "c", "v", "b", "n", "m", "ö", "ç", "."],
  ],
  f: [
    ["f", "g", "ğ", "ı", "o", "d", "r", "n", "h", "p", "q", "w"],
    ["u", "i", "e", "a", "ü", "t", "k", "m", "l", "y", "ş", "x"],
    ["j", "ö", "v", "c", "ç", "z", "s", "b", ".", ","],
  ],
};

export function aggregateErrors(errorsByChar: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [ch, n] of Object.entries(errorsByChar)) {
    const key = trLower(ch);
    out[key] = (out[key] ?? 0) + n;
  }
  return out;
}

export function KeyboardHeatmap({
  errorsByChar,
  layout,
  onLayoutChange,
}: {
  errorsByChar: Record<string, number>;
  layout: Settings["keyboardLayout"];
  onLayoutChange?: (layout: Settings["keyboardLayout"]) => void;
}) {
  const errors = aggregateErrors(errorsByChar);
  const max = Math.max(0, ...Object.values(errors));
  const rows = LAYOUTS[layout];
  return (
    <div className="flex flex-col items-center gap-3">
      {onLayoutChange && (
        <div role="group" aria-label="Klavye düzeni" className="flex gap-2 text-xs">
          {(["q", "f"] as const).map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={layout === l}
              onClick={() => onLayoutChange(l)}
              className={`rounded px-2 py-0.5 ${layout === l ? "bg-main text-bg" : "bg-panel text-sub hover:text-fg"}`}
            >
              Türkçe {l.toUpperCase()}
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-col items-center gap-1.5" role="img" aria-label={heatmapLabel(errors)}>
        {rows.map((row, r) => (
          <div key={r} className="flex gap-1.5" style={{ marginLeft: r * 14 }}>
            {row.map((key) => {
              const n = errors[key] ?? 0;
              const ratio = max > 0 ? n / max : 0;
              return (
                <div
                  key={key}
                  title={`${trUpper(key)}: ${n} hata`}
                  className="relative flex size-8 items-center justify-center rounded-md text-sm sm:size-10"
                  style={{
                    background: n > 0 ? `color-mix(in srgb, var(--err) ${Math.round(20 + ratio * 80)}%, var(--panel))` : "var(--panel)",
                    color: ratio > 0.5 ? "var(--bg)" : "var(--fg)",
                  }}
                >
                  {trUpper(key)}
                  {n > 0 && <span className="absolute bottom-0 right-1 text-[9px] leading-tight">{n}</span>}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function heatmapLabel(errors: Record<string, number>): string {
  const top = Object.entries(errors)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([k, n]) => `${trUpper(k)} ${n}`);
  return top.length ? `Hata ısı haritası. En çok hata: ${top.join(", ")}` : "Hata ısı haritası. Hata yok.";
}
