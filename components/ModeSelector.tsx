"use client";

import type { Settings } from "@/lib/storage";

export const TIME_OPTIONS = [15, 30, 60, 120];
export const WORD_OPTIONS = [10, 25, 50, 100];

function Btn({ active, onClick, children, label }: { active: boolean; onClick: () => void; children: React.ReactNode; label?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={label}
      onClick={onClick}
      className={`rounded px-2 py-1 transition-colors ${active ? "text-main" : "text-sub hover:text-fg"}`}
    >
      {children}
    </button>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-0.5">
      {children}
    </div>
  );
}

const Sep = () => <span aria-hidden className="mx-1 h-5 w-px bg-sub/40" />;

export function ModeSelector({ settings, onChange }: { settings: Settings; onChange: (patch: Partial<Settings>) => void }) {
  return (
    <div className="fade-when-typing flex flex-wrap items-center justify-center gap-1 rounded-lg bg-panel px-3 py-2 text-sm">
      <Group label="Seçenekler">
        <Btn active={settings.punctuation} onClick={() => onChange({ punctuation: !settings.punctuation })}>
          @ noktalama
        </Btn>
        <Btn active={settings.numbers} onClick={() => onChange({ numbers: !settings.numbers })}>
          # sayılar
        </Btn>
      </Group>
      <Sep />
      <Group label="Mod">
        <Btn active={settings.mode === "time"} onClick={() => onChange({ mode: "time" })}>
          süre
        </Btn>
        <Btn active={settings.mode === "words"} onClick={() => onChange({ mode: "words" })}>
          kelime
        </Btn>
        <Btn active={settings.mode === "sentence"} onClick={() => onChange({ mode: "sentence" })}>
          cümle
        </Btn>
      </Group>
      {settings.mode !== "sentence" && <Sep />}
      {settings.mode === "time" && (
        <Group label="Süre (saniye)">
          {TIME_OPTIONS.map((t) => (
            <Btn key={t} active={settings.time === t} onClick={() => onChange({ time: t })} label={`${t} saniye`}>
              {t}
            </Btn>
          ))}
        </Group>
      )}
      {settings.mode === "words" && (
        <Group label="Kelime sayısı">
          {WORD_OPTIONS.map((w) => (
            <Btn key={w} active={settings.words === w} onClick={() => onChange({ words: w })} label={`${w} kelime`}>
              {w}
            </Btn>
          ))}
        </Group>
      )}
      <Sep />
      <Group label="Dil">
        <Btn active={settings.language === "tr"} onClick={() => onChange({ language: "tr" })} label="Türkçe">
          TR
        </Btn>
        <Btn active={settings.language === "en"} onClick={() => onChange({ language: "en" })} label="İngilizce">
          EN
        </Btn>
      </Group>
      <Sep />
      <Group label="Zorluk">
        <Btn active={settings.difficulty === "easy"} onClick={() => onChange({ difficulty: "easy" })}>
          kolay
        </Btn>
        <Btn active={settings.difficulty === "normal"} onClick={() => onChange({ difficulty: "normal" })}>
          normal
        </Btn>
        <Btn active={settings.difficulty === "hard"} onClick={() => onChange({ difficulty: "hard" })}>
          zor
        </Btn>
      </Group>
    </div>
  );
}
