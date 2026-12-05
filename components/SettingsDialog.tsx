"use client";

import { useRef } from "react";
import { useSettings } from "./SettingsProvider";
import { ThemeSwitcher } from "./ThemeSwitcher";
import type { Settings } from "@/lib/storage";

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm text-sub">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={`rounded-md px-3 py-1 text-sm ${value === o.value ? "bg-main text-bg" : "bg-panel text-fg hover:text-main"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function SettingsDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const { settings, update } = useSettings();

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className="rounded-md px-2 py-1 text-sm text-sub hover:text-fg"
        aria-haspopup="dialog"
      >
        Ayarlar
      </button>
      <dialog
        ref={ref}
        aria-labelledby="settings-title"
        className="m-auto w-[min(92vw,28rem)] rounded-xl bg-bg p-6 text-fg shadow-2xl"
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close();
        }}
      >
        <h2 id="settings-title" className="mb-4 text-lg font-semibold">
          Ayarlar
        </h2>
        <div className="flex flex-col gap-5">
          <ThemeSwitcher id="theme-select-dialog" />
          <Segmented<Settings["fontSize"]>
            label="Yazı boyutu"
            value={settings.fontSize}
            onChange={(fontSize) => update({ fontSize })}
            options={[
              { value: "small", label: "Küçük" },
              { value: "medium", label: "Orta" },
              { value: "large", label: "Büyük" },
            ]}
          />
          <Segmented<Settings["keyboardLayout"]>
            label="Klavye düzeni (ısı haritası)"
            value={settings.keyboardLayout}
            onChange={(keyboardLayout) => update({ keyboardLayout })}
            options={[
              { value: "q", label: "Türkçe Q" },
              { value: "f", label: "Türkçe F" },
            ]}
          />
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={settings.sound}
              onChange={(e) => update({ sound: e.target.checked })}
              className="size-4 accent-[var(--main)]"
            />
            Tuş sesi
          </label>
        </div>
        <form method="dialog" className="mt-6 text-right">
          <button className="rounded-md bg-main px-4 py-1.5 text-sm font-semibold text-bg">Kapat</button>
        </form>
      </dialog>
    </>
  );
}
