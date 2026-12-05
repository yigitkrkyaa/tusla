import { describe, expect, it } from "vitest";
import {
  accuracy,
  buildTimeline,
  computeResult,
  consistency,
  cpm,
  isSuspicious,
  levelLabel,
  netWpm,
  rawWpm,
  type KeystrokeEvent,
} from "@/lib/stats";

describe("stats", () => {
  it("60 saniyede 250 doğru karakter = 50 WPM", () => {
    expect(netWpm(250, 60_000)).toBe(50);
    expect(rawWpm(250, 60_000)).toBe(50);
    expect(cpm(250, 60_000)).toBe(250);
  });

  it("süreyi doğru ölçekler", () => {
    expect(netWpm(125, 30_000)).toBe(50);
    expect(rawWpm(300, 30_000)).toBe(120);
  });

  it("sıfır süre ve sıfır vuruşta hata vermez", () => {
    expect(netWpm(100, 0)).toBe(0);
    expect(rawWpm(0, 0)).toBe(0);
    expect(cpm(10, 0)).toBe(0);
    expect(accuracy(0, 0)).toBe(0);
    expect(consistency([])).toBe(0);
    const r = computeResult({
      durationMs: 0,
      netChars: 0,
      typedChars: 0,
      correctKeystrokes: 0,
      totalKeystrokes: 0,
      chars: { correct: 0, incorrect: 0, missed: 0, extra: 0 },
      events: [],
    });
    expect(r.wpm).toBe(0);
    expect(r.accuracy).toBe(0);
    expect(Number.isNaN(r.consistency)).toBe(false);
  });

  it("doğruluk = doğru vuruş / toplam vuruş", () => {
    expect(accuracy(90, 100)).toBe(90);
    expect(accuracy(1, 3)).toBeCloseTo(33.333, 2);
  });

  it("tutarlılık = 100 - CV×100, 0 altına düşmez", () => {
    expect(consistency([50, 50, 50])).toBe(100);
    expect(consistency([40, 60])).toBeCloseTo(80, 6);
    expect(consistency([0, 0, 300])).toBe(0);
  });

  it("ara hesapta yuvarlama yapmaz, sonucu tam sayıya yuvarlar", () => {
    const r = computeResult({
      durationMs: 60_000,
      netChars: 252,
      typedChars: 262,
      correctKeystrokes: 199,
      totalKeystrokes: 200,
      chars: { correct: 252, incorrect: 1, missed: 0, extra: 0 },
      events: [],
    });
    expect(r.wpm).toBe(50);
    expect(r.raw).toBe(52);
    expect(r.accuracy).toBe(100);
    expect(r.cpm).toBe(252);
  });

  it("saniye bazlı zaman çizelgesi üretir", () => {
    const events: KeystrokeEvent[] = [
      { t: 100, kind: "char", correct: true, netChars: 1 },
      { t: 500, kind: "char", correct: false, netChars: 1 },
      { t: 1500, kind: "char", correct: true, netChars: 2 },
    ];
    const tl = buildTimeline(events, 2000);
    expect(tl).toHaveLength(2);
    expect(tl[0].errors).toBe(1);
    expect(tl[0].raw).toBe(24);
    expect(tl[1].wpm).toBe(netWpm(2, 2000));
  });

  it("şüpheli sonuçları işaretler", () => {
    expect(isSuspicious(301, 95, [])).toBe(true);
    const robot: KeystrokeEvent[] = Array.from({ length: 40 }, (_, i) => ({
      t: i * 100,
      kind: "char",
      correct: true,
      netChars: i,
    }));
    expect(isSuspicious(120, 100, robot)).toBe(true);
    const human = robot.map((e, i) => ({ ...e, t: i * 100 + (i % 3) * 45 }));
    expect(isSuspicious(120, 100, human)).toBe(false);
    expect(isSuspicious(120, 98, robot)).toBe(false);
  });

  it("seviye etiketleri", () => {
    expect(levelLabel(0)).toBe("Başlangıç");
    expect(levelLabel(19)).toBe("Başlangıç");
    expect(levelLabel(20)).toBe("Orta");
    expect(levelLabel(45)).toBe("İyi");
    expect(levelLabel(60)).toBe("Çok iyi");
    expect(levelLabel(99)).toBe("Uzman");
    expect(levelLabel(100)).toBe("Efsane");
  });
});
