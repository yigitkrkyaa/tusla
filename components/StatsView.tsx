"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  clearHistory,
  emptyHistory,
  importHistory,
  loadHistory,
  personalBests,
  saveHistory,
  serializeHistory,
  type History,
} from "@/lib/storage";
import { modeLabel } from "@/lib/result-types";
import { mean } from "@/lib/stats";
import { KeyboardHeatmap } from "./KeyboardHeatmap";
import { useSettings } from "./SettingsProvider";
import { useThemeColors } from "./useThemeColors";

const MOVING_AVG_WINDOW = 10;

export function movingAverage(values: number[], window: number): number[] {
  return values.map((_, i) => mean(values.slice(Math.max(0, i - window + 1), i + 1)));
}

function formatDuration(ms: number): string {
  const totalMin = Math.round(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h} sa ${m} dk` : `${m} dk`;
}

export function StatsView() {
  const { settings, update } = useSettings();
  const c = useThemeColors();
  const [history, setHistory] = useState<History>(emptyHistory);
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setHistory(loadHistory());
    setLoaded(true);
  }, []);

  const results = history.results;
  const valid = results.filter((r) => !r.suspicious);
  const bests = useMemo(
    () => [...personalBests(history).values()].sort((a, b) => a.mode.localeCompare(b.mode) || a.modeValue - b.modeValue),
    [history],
  );
  const recent = valid.slice(-50);
  const avg = movingAverage(
    recent.map((r) => r.wpm),
    MOVING_AVG_WINDOW,
  );
  const chartData = recent.map((r, i) => ({ n: i + 1, wpm: r.wpm, avg: Math.round(avg[i] * 10) / 10 }));
  const allErrors = useMemo(() => {
    const out: Record<string, number> = {};
    for (const r of results) for (const [k, v] of Object.entries(r.errorsByChar)) out[k] = (out[k] ?? 0) + v;
    return out;
  }, [results]);

  const exportJson = () => {
    const blob = new Blob([serializeHistory(history)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tusla-gecmis-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importJson = async (file: File) => {
    const parsed = importHistory(await file.text());
    if (!parsed) {
      setMessage("Dosya geçersiz: içe aktarılamadı.");
      return;
    }
    if (!window.confirm(`${parsed.results.length} test içe aktarılacak ve mevcut geçmişin yerini alacak. Devam edilsin mi?`)) return;
    saveHistory(parsed);
    setHistory(parsed);
    setMessage(`${parsed.results.length} test içe aktarıldı.`);
  };

  const deleteAll = () => {
    if (!window.confirm("Tüm geçmiş kalıcı olarak silinecek. Emin misin?")) return;
    clearHistory();
    setHistory(emptyHistory());
    setMessage("Geçmiş silindi.");
  };

  return (
    <div className="mt-6 flex flex-col gap-10">
      <h1 className="text-2xl font-bold">İstatistikler</h1>

      {loaded && results.length === 0 && <p className="text-sub">Henüz test yok. Bir test bitirdiğinde sonuçların burada görünür.</p>}

      <section aria-labelledby="totals" className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <h2 id="totals" className="sr-only">
          Özet
        </h2>
        {[
          ["Toplam test", results.length],
          ["Toplam yazma süresi", formatDuration(results.reduce((a, r) => a + r.durationMs, 0))],
          ["Ortalama WPM", Math.round(mean(valid.map((r) => r.wpm)))],
          ["Ortalama doğruluk", `%${Math.round(mean(valid.map((r) => r.accuracy)))}`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg bg-panel p-4">
            <div className="text-xs text-sub">{label}</div>
            <div className="text-2xl tabular-nums">{value}</div>
          </div>
        ))}
      </section>

      <section aria-labelledby="pbs">
        <h2 id="pbs" className="mb-3 text-lg font-semibold">
          Kişisel rekorlar
        </h2>
        {bests.length === 0 ? (
          <p className="text-sm text-sub">Rekor yok.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-sub">
                <tr>
                  <th className="py-2 pr-4 font-normal">Mod</th>
                  <th className="py-2 pr-4 font-normal">WPM</th>
                  <th className="py-2 pr-4 font-normal">Ham</th>
                  <th className="py-2 pr-4 font-normal">Doğruluk</th>
                  <th className="py-2 font-normal">Tarih</th>
                </tr>
              </thead>
              <tbody>
                {bests.map((r) => (
                  <tr key={r.id} className="border-t border-sub/20">
                    <td className="py-2 pr-4">{modeLabel(r)}</td>
                    <td className="py-2 pr-4 text-main tabular-nums">{r.wpm}</td>
                    <td className="py-2 pr-4 tabular-nums">{r.raw}</td>
                    <td className="py-2 pr-4 tabular-nums">%{r.accuracy}</td>
                    <td className="py-2">{new Date(r.date).toLocaleDateString("tr-TR")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="progress">
        <h2 id="progress" className="mb-3 text-lg font-semibold">
          WPM gelişimi (son 50 test)
        </h2>
        {chartData.length > 1 ? (
          <figure className="h-64 w-full" aria-label="Son 50 testin WPM grafiği ve hareketli ortalama">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 10, bottom: 0, left: -10 }}>
                <CartesianGrid stroke={c.sub} strokeOpacity={0.2} vertical={false} />
                <XAxis dataKey="n" stroke={c.sub} tick={{ fontSize: 12 }} />
                <YAxis stroke={c.sub} tick={{ fontSize: 12 }} allowDecimals={false} />
                <Tooltip contentStyle={{ background: c.panel, border: "none", borderRadius: 8, color: c.fg }} labelFormatter={(n) => `${n}. test`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="wpm" name="WPM" stroke={c.sub} dot={{ r: 2 }} isAnimationActive={false} />
                <Line type="monotone" dataKey="avg" name={`Hareketli ortalama (${MOVING_AVG_WINDOW})`} stroke={c.main} strokeWidth={3} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </figure>
        ) : (
          <p className="text-sm text-sub">Grafik için en az 2 test gerekli.</p>
        )}
      </section>

      <section aria-labelledby="heat">
        <h2 id="heat" className="mb-3 text-lg font-semibold">
          En çok hata yapılan harfler (tüm zamanlar)
        </h2>
        <KeyboardHeatmap errorsByChar={allErrors} layout={settings.keyboardLayout} onLayoutChange={(keyboardLayout) => update({ keyboardLayout })} />
      </section>

      <section aria-labelledby="data" className="flex flex-col gap-3">
        <h2 id="data" className="text-lg font-semibold">
          Veriler
        </h2>
        <p className="text-sm text-sub">Sonuçların sadece senin tarayıcında saklanır, hiçbir sunucuya gönderilmez.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={exportJson} className="rounded-md bg-panel px-4 py-2 text-sm hover:text-main">
            Dışa aktar (JSON)
          </button>
          <button type="button" onClick={() => fileRef.current?.click()} className="rounded-md bg-panel px-4 py-2 text-sm hover:text-main">
            İçe aktar (JSON)
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            aria-label="İçe aktarılacak JSON dosyası"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void importJson(f);
              e.target.value = "";
            }}
          />
          <button type="button" onClick={deleteAll} className="rounded-md bg-panel px-4 py-2 text-sm text-err hover:bg-err hover:text-bg">
            Tüm geçmişi sil
          </button>
        </div>
        <p role="status" className="text-sm text-sub">
          {message}
        </p>
      </section>
    </div>
  );
}
