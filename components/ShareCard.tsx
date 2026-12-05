"use client";

import { useState } from "react";
import { APP_NAME } from "@/lib/config";
import { modeLabel, type FinishedTest } from "@/lib/result-types";
import { levelLabel } from "@/lib/stats";
import { readThemeColors } from "./useThemeColors";

export async function createShareImage(test: FinishedTest): Promise<Blob> {
  const W = 1200;
  const H = 630;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  const c = readThemeColors();
  const font = getComputedStyle(document.body).fontFamily || "monospace";

  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = c.panel;
  ctx.fillRect(40, 40, W - 80, H - 80);

  ctx.fillStyle = c.main;
  ctx.font = `bold 44px ${font}`;
  ctx.fillText(APP_NAME, 90, 120);
  ctx.fillStyle = c.sub;
  ctx.font = `26px ${font}`;
  ctx.fillText(modeLabel(test.meta), 90, 165);

  ctx.fillStyle = c.sub;
  ctx.font = `28px ${font}`;
  ctx.fillText("WPM", 90, 260);
  ctx.fillText("Doğruluk", 560, 260);
  ctx.fillStyle = c.main;
  ctx.font = `bold 150px ${font}`;
  ctx.fillText(String(test.result.wpm), 84, 400);
  ctx.fillText(`%${test.result.accuracy}`, 554, 400);

  ctx.fillStyle = c.fg;
  ctx.font = `28px ${font}`;
  ctx.fillText(`${levelLabel(test.result.wpm)} · Ham ${test.result.raw} · Tutarlılık %${test.result.consistency}`, 90, 480);
  ctx.fillStyle = c.sub;
  ctx.font = `24px ${font}`;
  ctx.fillText(new Date(test.date).toLocaleString("tr-TR", { dateStyle: "long", timeStyle: "short" }), 90, 545);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob"))), "image/png"),
  );
}

export function ShareButton({ test }: { test: FinishedTest }) {
  const [status, setStatus] = useState<string>("");

  const fileName = `${APP_NAME.toLocaleLowerCase("tr-TR")}-${test.result.wpm}wpm.png`;

  const download = async () => {
    const blob = await createShareImage(test);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus("PNG indirildi.");
  };

  const share = async () => {
    try {
      const blob = await createShareImage(test);
      const file = new File([blob], fileName, { type: "image/png" });
      const text = `${APP_NAME}: ${test.result.wpm} WPM, %${test.result.accuracy} doğruluk (${modeLabel(test.meta)})`;
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: APP_NAME, text });
      } else if (navigator.share) {
        await navigator.share({ title: APP_NAME, text, url: window.location.origin });
      } else {
        await download();
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setStatus("Paylaşılamadı, PNG olarak indirebilirsin.");
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={share} className="rounded-md bg-panel px-4 py-2 text-sm hover:text-main">
        Sonucu paylaş
      </button>
      <button type="button" onClick={download} className="rounded-md bg-panel px-4 py-2 text-sm hover:text-main">
        PNG indir
      </button>
      <span role="status" className="text-xs text-sub">
        {status}
      </span>
    </div>
  );
}
