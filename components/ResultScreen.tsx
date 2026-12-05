"use client";

import { useEffect, useRef } from "react";
import { modeLabel, type FinishedTest } from "@/lib/result-types";
import { levelLabel } from "@/lib/stats";
import { hardestWords } from "@/lib/typing-engine";
import { Confetti } from "./Confetti";
import { KeyboardHeatmap } from "./KeyboardHeatmap";
import { ShareButton } from "./ShareCard";
import { useSettings } from "./SettingsProvider";
import { WpmChart } from "./WpmChart";

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="flex flex-col" title={hint}>
      <span className="text-xs text-sub">{label}</span>
      <span className="text-xl text-fg tabular-nums">{value}</span>
    </div>
  );
}

export function ResultScreen({ test, onRetry, onNew }: { test: FinishedTest; onRetry: () => void; onNew: () => void }) {
  const { settings, update } = useSettings();
  const { result, meta } = test;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const words = hardestWords(test.errorsByWord, 5);
  const seconds = Math.round(result.durationMs / 100) / 10;
  const level = levelLabel(result.wpm);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const summary = `Test bitti. ${result.wpm} WPM, yüzde ${result.accuracy} doğruluk. Seviye: ${level}.${
    test.isPersonalBest ? " Yeni kişisel rekor!" : ""
  }${result.suspicious ? " Sonuç şüpheli olarak işaretlendi." : ""}`;

  return (
    <section aria-labelledby="result-title" className="flex flex-col gap-8">
      {test.isPersonalBest && <Confetti />}
      <p aria-live="polite" className="sr-only">
        {summary}
      </p>
      <div className="flex flex-wrap items-end gap-10">
        <div>
          <h2 id="result-title" ref={headingRef} tabIndex={-1} className="text-sm text-sub outline-none">
            Net WPM
          </h2>
          <div className="text-7xl font-bold text-main tabular-nums">{result.wpm}</div>
        </div>
        <div>
          <div className="text-sm text-sub">Doğruluk</div>
          <div className="text-7xl font-bold text-main tabular-nums">%{result.accuracy}</div>
        </div>
        <div className="flex flex-col gap-1">
          <span className="rounded-md bg-panel px-3 py-1 text-sm text-fg">{level}</span>
          {test.isPersonalBest && <span className="text-sm font-semibold text-main">Yeni kişisel rekor!</span>}
          {result.suspicious && (
            <span className="text-sm text-err">Şüpheli sonuç: kişisel rekorlara eklenmedi.</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
        <Stat label="Ham WPM" value={result.raw} />
        <Stat label="CPM" value={result.cpm} hint="Dakikada doğru karakter" />
        <Stat label="Tutarlılık" value={`%${result.consistency}`} />
        <Stat label="Süre" value={`${seconds} sn`} />
        <Stat label="Doğru" value={result.chars.correct} />
        <Stat label="Yanlış" value={result.chars.incorrect} />
        <Stat label="Eksik" value={result.chars.missed} />
        <Stat label="Fazla" value={result.chars.extra} />
      </div>

      <p className="text-sm text-sub">{modeLabel(meta)}</p>

      <WpmChart timeline={result.timeline} />

      <div className="grid gap-8 md:grid-cols-[2fr_1fr]">
        <div>
          <h3 className="mb-3 text-sm text-sub">En çok hata yapılan harfler</h3>
          <KeyboardHeatmap
            errorsByChar={test.errorsByChar}
            layout={settings.keyboardLayout}
            onLayoutChange={(keyboardLayout) => update({ keyboardLayout })}
          />
        </div>
        <div>
          <h3 className="mb-3 text-sm text-sub">En çok zorlanılan kelimeler</h3>
          {words.length === 0 ? (
            <p className="text-sm text-sub">Hatasız! Zorlandığın kelime yok.</p>
          ) : (
            <ol className="flex flex-col gap-1">
              {words.map((w) => (
                <li key={w.word} className="flex justify-between gap-4 rounded bg-panel px-3 py-1">
                  <span>{w.word}</span>
                  <span className="text-err">{w.errors} hata</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onRetry} className="rounded-md bg-panel px-4 py-2 text-sm hover:text-main">
          Yeniden dene (aynı metin)
        </button>
        <button type="button" onClick={onNew} className="rounded-md bg-main px-4 py-2 text-sm font-semibold text-bg">
          Yeni test
        </button>
        <ShareButton test={test} />
      </div>
    </section>
  );
}
