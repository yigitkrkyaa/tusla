import { describe, expect, it } from "vitest";
import {
  MAX_HISTORY,
  addResult,
  emptyHistory,
  importHistory,
  isPersonalBest,
  parseHistory,
  parseSettings,
  personalBests,
  type TestResult,
} from "@/lib/storage";

function result(i: number, extra: Partial<TestResult> = {}): TestResult {
  return {
    id: `r${i}`,
    date: new Date(2026, 0, 1, 0, 0, i).toISOString(),
    mode: "time",
    modeValue: 30,
    language: "tr",
    difficulty: "normal",
    punctuation: false,
    numbers: false,
    wpm: 40 + (i % 10),
    raw: 50,
    accuracy: 95,
    consistency: 80,
    cpm: 200,
    durationMs: 30000,
    chars: { correct: 100, incorrect: 2, missed: 0, extra: 1 },
    suspicious: false,
    errorsByChar: { a: 1 },
    ...extra,
  };
}

describe("storage", () => {
  it("bozuk JSON çökertmez, varsayılana döner", () => {
    expect(parseHistory("{bozuk")).toEqual(emptyHistory());
    expect(parseHistory(null)).toEqual(emptyHistory());
    expect(parseHistory('"metin"')).toEqual(emptyHistory());
    expect(parseHistory(JSON.stringify({ version: 1, results: "x" }))).toEqual(emptyHistory());
    expect(parseSettings("{bozuk").theme).toBe("dark");
  });

  it("geçersiz kayıtları atıp geçerlileri korur", () => {
    const raw = JSON.stringify({ version: 1, results: [result(1), { id: 5 }, result(2)] });
    expect(parseHistory(raw).results.map((r) => r.id)).toEqual(["r1", "r2"]);
  });

  it("eski sürüm (dizi) verisini taşır", () => {
    const raw = JSON.stringify([result(1), result(2)]);
    const h = parseHistory(raw);
    expect(h.version).toBe(1);
    expect(h.results).toHaveLength(2);
  });

  it("500 test sınırı: en eskiler silinir", () => {
    let h = emptyHistory();
    for (let i = 0; i < MAX_HISTORY + 20; i++) h = addResult(h, result(i));
    expect(h.results).toHaveLength(MAX_HISTORY);
    expect(h.results[0].id).toBe("r20");
    expect(h.results.at(-1)?.id).toBe(`r${MAX_HISTORY + 19}`);
  });

  it("ayarlarda tek bozuk alan diğerlerini sıfırlamaz", () => {
    const s = parseSettings(JSON.stringify({ theme: "sepia", fontSize: "devasa" }));
    expect(s.theme).toBe("sepia");
    expect(s.fontSize).toBe("medium");
  });

  it("kişisel rekorlar şüpheli sonuçları saymaz", () => {
    let h = emptyHistory();
    h = addResult(h, result(1, { wpm: 50 }));
    h = addResult(h, result(2, { wpm: 90, suspicious: true }));
    expect(personalBests(h).get("time:30:tr")?.wpm).toBe(50);
    expect(isPersonalBest(h, result(3, { wpm: 51 }))).toBe(true);
    expect(isPersonalBest(h, result(3, { wpm: 49 }))).toBe(false);
    expect(isPersonalBest(h, result(3, { wpm: 99, suspicious: true }))).toBe(false);
  });

  it("içe aktarma geçersiz veriyi reddeder", () => {
    expect(importHistory("{}")).toBeNull();
    expect(importHistory(JSON.stringify({ version: 1, results: [result(1)] }))?.results).toHaveLength(1);
  });
});
